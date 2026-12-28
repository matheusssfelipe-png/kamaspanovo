/**
 * KAMA Spa: lets the site's maintainer fill in the Escala tab from the client's rota picture,
 * so nobody has to pick 70 names by hand (the Drive connector can read the sheet, not edit it).
 *
 * A second file in the same Apps Script project as Code.gs (Files > + > Script, name "Write"),
 * live after Deploy > Manage deployments > edit > New version. It answers POSTs to the same
 * Web App URL (/exec) as the feed:
 *
 *   { "key": "<WRITE_KEY>",
 *     "days": { "2026-12-28": { "d8": ["Pamela", "Duda"], "d2": ["Mari", "Alice", "Lola"],
 *                               "dia": "Segunda" } } }   // dia: optional, the free Dia column
 *
 * Each day listed replaces that row's names (an empty list clears the spa). The whole rota,
 * with the change, goes through buildFeed() first: any error = nothing is written. Then the
 * dropdowns are put back and the site is asked for a new build, as KAMA > Publicar does.
 */

/**
 * Write key: anyone with it can change the rota. Empty in git = writing switched off; it is
 * filled only in the copy pasted into the sheet and in the maintainer's .env.local.
 */
const WRITE_KEY = '';

/** Longest text accepted for the free Dia column. */
const DIA_MAX = 40;

/**
 * Pure (tested in Node): checks a write request against the sheet as read by readSheet_().
 * Returns { errors, rows: [{ row, values: [names in sheet order], dia }] }.
 */
function planRotaWrite(input, days) {
  const errors = [];
  const rows = [];
  if (!days || typeof days !== 'object' || Array.isArray(days) || !Object.keys(days).length) {
    return { errors: ['Nenhum dia para escrever.'], rows: rows };
  }

  const first = addDaysIso(input.today, -1);
  const merged = input.rota.map((row) => Object.assign({}, row, { names: Object.assign({}, row.names) }));

  Object.keys(days).sort().forEach((iso) => {
    const day = days[iso];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !day || typeof day !== 'object') {
      errors.push(iso + ': dia inválido.');
      return;
    }
    const target = merged.filter((row) => row.date === iso)[0];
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

  // Same checks as publishing, on the rota as it would stand.
  if (!errors.length) {
    buildFeed(Object.assign({}, input, { rota: merged })).errors.forEach((e) => errors.push(e));
  }
  return { errors: errors, rows: errors.length ? [] : rows };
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
      body = writeRota_(SpreadsheetApp.getActiveSpreadsheet(), request.days);
    }
  } catch (error) {
    body = { ok: false, errors: [String((error && error.message) || error)] };
  } finally {
    if (locked) lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function writeRota_(ss, days) {
  const plan = planRotaWrite(readSheet_(ss), days);
  if (plan.errors.length) return { ok: false, errors: plan.errors };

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
    published: !!published.changed,
    errors: published.errors || [],
  };
}
