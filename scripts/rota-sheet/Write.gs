/**
 * KAMA Spa: lets the site's maintainer fill in the sheet from the client's messages (a rota
 * picture, "Zara left"), so nobody has to pick names by hand: the Drive connector can read the
 * sheet, not edit it.
 *
 * A second file in the same Apps Script project as Code.gs (Files > + > Script, name "Write"),
 * live after Deploy > Manage deployments > edit > New version. It answers POSTs to the same
 * Web App URL (/exec) as the feed:
 *
 *   { "key": "<WRITE_KEY>",
 *     "days": { "2026-12-28": { "d8": ["Pamela", "Duda"], "d2": ["Mari", "Alice", "Lola"],
 *                               "dia": "Segunda" } },        // dia: optional, the free Dia column
 *     "team": [ { "name": "Zara", "active": false },           // left: unticks Ativa
 *               { "name": "Nina", "spa": "d2" } ] }           // new: added, active ("both" default)
 *
 * Each day listed replaces that row's names (an empty list clears the spa). Team changes edit
 * the Equipe tab. The whole sheet, with the changes, goes through buildFeed() first: any error
 * = nothing is written (so someone still on a coming day cannot be switched off). Then the
 * dropdowns are put back and the site is asked for a new build, as KAMA > Publicar does.
 */

/**
 * Write key: anyone with it can change the rota. Empty in git = writing switched off; it is
 * filled only in the copy pasted into the sheet and in the maintainer's .env.local.
 */
const WRITE_KEY = '';

/** Longest text accepted for the free Dia column. */
const DIA_MAX = 40;

/** "d8", "D2", "both", "As duas" or a full label -> the Equipe tab's value; null if unknown. */
function spaValue(value) {
  const text = cleanName(value).toLowerCase();
  if (text === 'both' || text === BOTH.toLowerCase()) return BOTH;
  const spa = SPAS.filter((s) => s.id === text || s.label.toLowerCase() === text)[0];
  return spa ? spa.label : null;
}

/**
 * Pure (tested in Node): checks a write request against the sheet as read by readSheet_().
 * Returns { errors, rows: [{ row, values, dia }], team: [{ row, name, spa, active }] }.
 */
function planWrite(input, request) {
  const errors = [];
  const days = request && request.days;
  const changes = request && request.team;
  const hasDays = !!days && typeof days === 'object' && !Array.isArray(days) && Object.keys(days).length > 0;
  const hasTeam = Array.isArray(changes) && changes.length > 0;
  if (!hasDays && !hasTeam) return { errors: ['Nada para escrever.'], rows: [], team: [] };

  // Equipe tab.
  const team = input.team.map((member) => Object.assign({}, member));
  const touched = [];
  (hasTeam ? changes : []).forEach((change) => {
    const name = cleanName(change && change.name);
    if (!NAME_RULE.test(name)) {
      errors.push('Equipe: "' + name + '" não é um nome válido (só letras, até 30).');
      return;
    }
    const spa = change.spa == null ? null : spaValue(change.spa);
    if (change.spa != null && !spa) {
      errors.push('Equipe, ' + name + ': a unidade "' + change.spa + '" não existe.');
      return;
    }
    let member = team.filter((m) => cleanName(m.name).toLowerCase() === name.toLowerCase())[0];
    if (member) {
      if (change.active != null) member.active = change.active === true;
      if (spa) member.spa = spa;
    } else if (change.active === false) {
      errors.push('Equipe: ' + name + ' não está na aba Equipe.');
      return;
    } else {
      // A new therapist takes the first empty row (the tab keeps blank rows with checkboxes).
      member = team.filter((m) => !cleanName(m.name))[0];
      if (!member) {
        member = { row: team.reduce((last, m) => Math.max(last, m.row), 1) + 1 };
        team.push(member);
      }
      Object.assign(member, { name: name, spa: spa || BOTH, active: true });
    }
    if (touched.indexOf(member) < 0) touched.push(member);
  });

  // Escala tab.
  const rows = [];
  const first = addDaysIso(input.today, -1);
  const rota = input.rota.map((row) => Object.assign({}, row, { names: Object.assign({}, row.names) }));
  Object.keys(hasDays ? days : {}).sort().forEach((iso) => {
    const day = days[iso];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !day || typeof day !== 'object') {
      errors.push(iso + ': dia inválido.');
      return;
    }
    const target = rota.filter((row) => row.date === iso)[0];
    if (!target) {
      errors.push(dayLabel(iso) + ': este dia não está na aba ' + ROTA_TAB + '.');
      return;
    }
    if (iso < first) {
      errors.push(dayLabel(iso) + ': dia que já passou, não foi alterado.');
      return;
    }

    const values = [];
    let fits = true;
    SPAS.forEach((spa) => {
      const given = day[spa.id] == null ? [] : day[spa.id];
      const list = (Array.isArray(given) ? given : [given]).map(cleanName).filter(Boolean);
      if (list.length > spa.slots) {
        errors.push(dayLabel(iso) + ', ' + spa.label + ': ' + list.length + ' nomes, mas cabem ' + spa.slots + '.');
        fits = false;
      }
      const slots = list.slice(0, spa.slots);
      while (slots.length < spa.slots) slots.push('');
      target.names[spa.id] = slots;
      slots.forEach((name) => values.push(name));
    });

    let dia = null;
    if (day.dia != null) {
      dia = cleanName(day.dia);
      if (!dia || dia.length > DIA_MAX || /[0-9@]/.test(dia)) {
        errors.push(dayLabel(iso) + ': texto da coluna Dia inválido (até ' + DIA_MAX + ' letras, sem números).');
        dia = null;
      }
    }
    if (fits) rows.push({ row: target.row, values: values, dia: dia });
  });

  // Same checks as publishing, on the sheet as it would stand.
  if (!errors.length) {
    buildFeed(Object.assign({}, input, { team: team, rota: rota })).errors.forEach((e) => errors.push(e));
  }
  if (errors.length) return { errors: errors, rows: [], team: [] };
  return {
    errors: [],
    rows: rows,
    team: touched.map((m) => ({ row: m.row, name: m.name, spa: m.spa, active: m.active })),
  };
}

function doPost(e) {
  let body;
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const request = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!WRITE_KEY || WRITE_KEY.length < 32 || request.key !== WRITE_KEY) {
      body = { ok: false, errors: ['Sem permissão.'] };
    } else {
      lock.waitLock(20000);
      locked = true;
      body = write_(SpreadsheetApp.getActiveSpreadsheet(), request);
    }
  } catch (error) {
    body = { ok: false, errors: [String((error && error.message) || error)] };
  } finally {
    if (locked) lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function write_(ss, request) {
  const plan = planWrite(readSheet_(ss), request);
  if (plan.errors.length) return { ok: false, errors: plan.errors };

  const equipe = ss.getSheetByName(TEAM_TAB);
  plan.team.forEach((m) => equipe.getRange(m.row, 1, 1, 3).setValues([[m.name, m.spa, m.active]]));
  // The Listas tab follows Equipe by formula: let it recalculate before the dropdowns use it.
  SpreadsheetApp.flush();

  const sheet = ss.getSheetByName(ROTA_TAB);
  plan.rows.forEach((r) => {
    // Google refuses names typed by a script while a dropdown reloads: clear, write, then
    // maintain_() puts the dropdowns back (as setup does for the starting rota).
    const range = sheet.getRange(r.row, FIRST_SLOT_COLUMN, 1, SLOT_COUNT);
    range.clearDataValidations();
    range.setValues([r.values]);
    if (r.dia) sheet.getRange(r.row, 2).setValue(r.dia);
  });
  maintain_(ss);
  SpreadsheetApp.flush();

  const published = publish_(ss, false);
  return {
    ok: published.ok,
    written: plan.rows.length,
    team: plan.team.map((m) => m.name + (m.active ? '' : ' (inativa)')),
    published: !!published.changed,
    errors: published.errors || [],
  };
}
