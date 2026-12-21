/**
 * KAMA Spa: therapist rota sheet -> website.
 *
 * Paste this file into Extensions > Apps Script of the rota sheet (README, "Escala das
 * terapeutas"). It:
 *   - builds the tabs: Escala (one row per day, both spas side by side, as the client drew
 *     it), Equipe (team), Site (status and how-to), Listas (hidden);
 *   - serves the rota to the website as JSON (doGet, deployed as a Web App);
 *   - every 10 minutes, if anything changed, checks the rota and asks Vercel for a new build
 *     (deploy hook). Works for edits made on the phone, where custom menus do not exist;
 *   - keeps 8 weeks of dates ready and hides rows older than a week.
 *
 * Fail closed: a rota with an error is not published, the site keeps the last good one and
 * the Site tab says what to fix. The website checks everything again at build time.
 *
 * Sheet text is in Portuguese (the client's team); the website is in English.
 */

// ---------------------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------------------

/**
 * Vercel deploy hook (Project > Settings > Git > Deploy Hooks). Anyone with it can start a
 * build, so it never goes into git: paste it here only in the copy inside the sheet, or set
 * it with KAMA > "Endereço da Vercel".
 */
const DEPLOY_HOOK = '';

const TZ = 'Europe/Dublin';
/**
 * The spas' columns on the Escala tab, in this order, after Data and Dia (the client's
 * layout: 2 therapists at D8, 3 at D2). Changing a slot count moves every column after it,
 * so only do it on an empty sheet or after moving the names.
 */
const SPAS = [
  { id: 'd8', label: 'D8 · Portobello', slots: 2, listColumn: 'A', header: '#E69138', fill: '#FCE5CD' },
  { id: 'd2', label: "D2 · Stephen's Green", slots: 3, listColumn: 'B', header: '#F1C232', fill: '#FFF2CC' },
];
const BOTH = 'As duas';
const ROTA_TAB = 'Escala';
const TEAM_TAB = 'Equipe';
const LISTS_TAB = 'Listas';
const INFO_TAB = 'Site';
/** Column C: the first therapist column (A = Data, B = Dia). */
const FIRST_SLOT_COLUMN = 3;
const SLOT_COUNT = SPAS.reduce((total, spa) => total + spa.slots, 0);
/** Dates kept ready ahead on the Escala tab. */
const WEEKS_AHEAD = 8;
/** Days sent to the website. */
const DAYS_PUBLISHED = 90;
/** Same rule as THERAPIST_NAME in src/lib/rota.ts: letters only, so no phone number slips out. */
const NAME_RULE = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'’-]{0,29}$/;
/** The client's list (December 2026). Setup fills it in once, all at both spas. */
const STARTING_TEAM = ['Eva', 'Pamela', 'Bella', 'Duda', 'Lola', 'Alice', 'Ivy', 'Mari', 'Bruna', 'Suzy', 'Zara', 'Megan', 'April'];
/**
 * A first rota typed in by setup, only while the Escala tab has no names at all:
 * { 'YYYY-MM-DD': { d8: [names], d2: [names], dia: 'optional text for the Dia column' } }.
 * Empty in git; the copy pasted into the sheet may carry the client's first fortnight.
 */
const STARTING_ROTA = {};
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const NAVY = '#142536';
const IVORY = '#F1E9DC';
const GOLD_LIGHT = '#F3E6C8';
const ROSE = '#F4C7C3';
const PROTECTION = 'kama';
/** Site tab: where the list of warnings starts. */
const NOTES_ROW = 18;

// ---------------------------------------------------------------------------------------
// Pure helpers (no Google services: tested in Node by scripts/rota-sheet/test.mjs)
// ---------------------------------------------------------------------------------------

function addDaysIso(iso, n) {
  const p = iso.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
}

/** Sheets stores a date as days since 30/12/1899: writing the number avoids time-zone shifts. */
function isoToSerial(iso) {
  const p = iso.split('-').map(Number);
  return Date.UTC(p[0], p[1] - 1, p[2]) / 86400000 + 25569;
}

function weekday(iso) {
  const p = iso.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); // 0 = Sunday
}

/** Monday of the week that holds this day. */
function mondayOf(iso) {
  return addDaysIso(iso, -((weekday(iso) + 6) % 7));
}

/** "Quinta", for the Dia column. */
function weekdayName(iso) {
  return WEEKDAYS[weekday(iso)];
}

/** "qui 18/12", for messages. */
function dayLabel(iso) {
  return ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][weekday(iso)] + ' ' + iso.slice(8, 10) + '/' + iso.slice(5, 7);
}

/** First column (1 = A) of a spa's names on the Escala tab. */
function spaColumn(index) {
  return FIRST_SLOT_COLUMN + SPAS.slice(0, index).reduce((total, spa) => total + spa.slots, 0);
}

const columnLetter = (n) => String.fromCharCode(64 + n);

const cleanName = (value) => String(value == null ? '' : value).trim().replace(/\s+/g, ' ');

/**
 * Checks the sheet and builds what the website reads.
 *   input.today  'YYYY-MM-DD' in Dublin
 *   input.now    ISO timestamp
 *   input.team   [{ row, name, spa, active }]
 *   input.rota   [{ row, date, badDate, names: { d8: [...], d2: [...] } }]
 * Returns { feed, errors, notes }. Any error = nothing is published.
 */
function buildFeed(input) {
  const errors = [];
  const notes = [];
  const team = {};
  const days = {};
  SPAS.forEach((spa) => {
    team[spa.id] = [];
    days[spa.id] = [];
  });

  const seen = {};
  input.team.forEach((member) => {
    const name = cleanName(member.name);
    if (!name) return;
    const where = TEAM_TAB + ', linha ' + member.row;
    if (!NAME_RULE.test(name)) {
      errors.push(where + ': "' + name + '" não pode ir para o site. Use só o nome profissional, sem números (até 30 letras).');
      return;
    }
    const key = name.toLowerCase();
    if (seen[key]) {
      errors.push(where + ': "' + name + '" já está na linha ' + seen[key] + '.');
      return;
    }
    seen[key] = member.row;
    if (!member.active) return;

    const spa = cleanName(member.spa);
    if (!spa) {
      notes.push(name + ' está sem unidade na aba Equipe e não aparece no site.');
      return;
    }
    const ids = spa === BOTH ? SPAS.map((s) => s.id) : SPAS.filter((s) => s.label === spa).map((s) => s.id);
    if (!ids.length) {
      errors.push(where + ': a unidade "' + spa + '" não existe.');
      return;
    }
    ids.forEach((id) => team[id].push(name));
  });

  const first = addDaysIso(input.today, -1);
  const last = addDaysIso(input.today, DAYS_PUBLISHED);
  const dates = {};

  input.rota.forEach((row) => {
    const names = {};
    let anyone = false;
    SPAS.forEach((spa) => {
      names[spa.id] = (row.names[spa.id] || []).map(cleanName).filter(Boolean);
      if (names[spa.id].length) anyone = true;
    });

    if (row.badDate) {
      errors.push(ROTA_TAB + ', linha ' + row.row + ': a coluna Data não tem uma data válida.');
      return;
    }
    if (!row.date) {
      if (anyone) errors.push(ROTA_TAB + ', linha ' + row.row + ': há nomes, mas falta a data.');
      return;
    }
    const where = ROTA_TAB + ', ' + dayLabel(row.date);
    if (dates[row.date]) {
      errors.push(where + ': este dia aparece duas vezes (linhas ' + dates[row.date] + ' e ' + row.row + ').');
      return;
    }
    dates[row.date] = row.row;
    // Past days may name someone who has since left: they never reach the site.
    if (row.date < first || row.date > last || !anyone) return;

    SPAS.forEach((spa) => {
      const list = names[spa.id];
      const at = where + ', ' + spa.label + ': ';
      const twice = list.filter((n, i) => list.indexOf(n) !== i);
      if (twice.length) errors.push(at + twice[0] + ' está marcada duas vezes.');
      list
        .filter((n, i) => list.indexOf(n) === i && team[spa.id].indexOf(n) < 0)
        .forEach((n) => errors.push(at + n + ' não está ativa na equipe desta unidade (aba Equipe).'));
      if (list.length) days[spa.id].push({ date: row.date, therapists: list });
    });

    // One person cannot be in two places on the same day.
    SPAS.forEach((spa, i) =>
      SPAS.slice(i + 1).forEach((other) =>
        names[spa.id]
          .filter((n, k) => names[spa.id].indexOf(n) === k && names[other.id].indexOf(n) >= 0)
          .forEach((n) => errors.push(where + ': ' + n + ' está nas duas unidades no mesmo dia.')),
      ),
    );
  });

  const spas = {};
  SPAS.forEach((spa) => {
    days[spa.id].sort((a, b) => (a.date < b.date ? -1 : 1));
    spas[spa.id] = { team: team[spa.id], days: days[spa.id] };
    if (!team[spa.id].length) notes.push(spa.label + ': ninguém na equipe ainda. O site mostra a equipe provisória.');
  });

  return { feed: { version: 1, updated: input.now, spas: spas }, errors: errors, notes: notes };
}

/**
 * The Escala rows (Dia + every therapist column) that STARTING_ROTA fills, for the dates the
 * tab already has. null = leave that row alone.
 */
function startingValues(dates, startingRota) {
  return dates.map((iso) => {
    const day = iso && startingRota[iso];
    if (!day) return null;
    const row = [day.dia || weekdayName(iso)];
    SPAS.forEach((spa) => {
      const list = day[spa.id] || [];
      for (let i = 0; i < spa.slots; i++) row.push(list[i] || '');
    });
    return row;
  });
}

// ---------------------------------------------------------------------------------------
// Website feed (Deploy > Web App: execute as me, anyone can access)
// ---------------------------------------------------------------------------------------

function doGet() {
  let body;
  try {
    const result = buildFeed(readSheet_(SpreadsheetApp.getActiveSpreadsheet()));
    body = result.errors.length ? { ok: false, errors: result.errors } : Object.assign({ ok: true }, result.feed);
  } catch (error) {
    body = { ok: false, errors: [String((error && error.message) || error)] };
  }
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------------------------------
// Menu and triggers
// ---------------------------------------------------------------------------------------

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('KAMA')
    .addItem('Publicar no site agora', 'publishNow')
    .addSeparator()
    .addItem('Configurar planilha (primeira vez)', 'setup')
    .addItem('Endereço da Vercel (Deploy Hook)', 'setDeployHook')
    .addToUi();
}

/** Every 10 minutes (installed by setup): publish if something changed. */
function autoPublish() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    maintainDaily_(ss);
    publish_(ss, false);
  } finally {
    lock.releaseLock();
  }
}

function publishNow() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const result = publish_(ss, true);
    notify_(
      result.ok
        ? 'Enviado. O site atualiza em cerca de 1 minuto.'
        : 'Não publicado. Corrija o que aparece na aba ' + INFO_TAB + ':\n\n' + result.errors.join('\n'),
    );
  } finally {
    lock.releaseLock();
  }
}

function setDeployHook() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.prompt('Endereço da Vercel', 'Cole o Deploy Hook (começa com https://api.vercel.com/):', ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const url = answer.getResponseText().trim();
  if (!/^https:\/\/api\.vercel\.com\//.test(url)) return ui.alert('Esse endereço não é um Deploy Hook da Vercel.');
  PropertiesService.getScriptProperties().setProperty('deployHook', url);
  ui.alert('Guardado.');
}

// ---------------------------------------------------------------------------------------
// Setup (safe to run again: it never erases what was typed)
// ---------------------------------------------------------------------------------------

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TZ);
  ss.setSpreadsheetLocale('pt_BR'); // dd/mm in Portuguese

  buildTeamTab_(ss);
  buildListsTab_(ss);
  buildRotaTab_(ss);
  buildInfoTab_(ss);

  // Tab order: Escala, Equipe, Site. Listas stays hidden.
  [ROTA_TAB, TEAM_TAB, INFO_TAB].forEach((name, i) => {
    ss.setActiveSheet(ss.getSheetByName(name));
    ss.moveActiveSheet(i + 1);
  });
  const ours = [ROTA_TAB, TEAM_TAB, LISTS_TAB, INFO_TAB];
  ss.getSheets().forEach((sheet) => {
    if (ours.indexOf(sheet.getName()) < 0 && sheet.getLastRow() === 0) ss.deleteSheet(sheet);
  });
  ss.setActiveSheet(ss.getSheetByName(ROTA_TAB));

  maintain_(ss);
  const filled = fillStartingRota_(ss);
  if (filled) maintain_(ss); // puts the dropdowns back
  PropertiesService.getScriptProperties().setProperty('maintainedOn', todayIso_());

  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'autoPublish')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoPublish').timeBased().everyMinutes(10).create();

  notify_(
    'Planilha pronta.\n\n' +
      (hookUrl_() ? '' : 'Falta o endereço da Vercel: menu KAMA > "Endereço da Vercel".\n\n') +
      (filled ? 'A escala inicial (' + filled + ' dias) já está na aba Escala.\n\n' : '') +
      'Na aba Equipe, todas começam em "As duas". Troque a unidade de quem trabalha só em uma.',
  );
}

function buildTeamTab_(ss) {
  let sheet = ss.getSheetByName(TEAM_TAB);
  const created = !sheet;
  if (created) sheet = ss.insertSheet(TEAM_TAB);

  styleHeader_(sheet.getRange('A1:C1').setValues([['Nome profissional', 'Unidade', 'Ativa']]));
  sheet
    .getRange('A1')
    .setNote('Aparece no site. Só o nome profissional: sem sobrenome, telefone ou observações.');
  const options = SPAS.map((s) => s.label).concat([BOTH]);
  sheet
    .getRange('B2:B200')
    .setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(options, true).setAllowInvalid(false).build(),
    );
  // A checkbox rule, not insertCheckboxes(): that one would untick everyone on a second run.
  sheet.getRange('C2:C200').setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  if (created) {
    const rows = STARTING_TEAM.map((name) => [name, BOTH, true]);
    sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  }
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 180);
  sheet.setColumnWidth(2, 180);
  sheet.setColumnWidth(3, 70);
}

function buildListsTab_(ss) {
  const sheet = ss.getSheetByName(LISTS_TAB) || ss.insertSheet(LISTS_TAB);
  SPAS.forEach((spa) => {
    const col = spa.listColumn;
    sheet.getRange(col + '1').setValue(spa.label);
    // Active members of this spa or of both, in the order of the Equipe tab.
    setFormula_(sheet.getRange(col + '2'), (sep) =>
      '=IFERROR(FILTER(' + [
        TEAM_TAB + '!A2:A',
        TEAM_TAB + '!A2:A<>""',
        TEAM_TAB + '!C2:C=TRUE',
        '(' + TEAM_TAB + '!B2:B="' + spa.label + '")+(' + TEAM_TAB + '!B2:B="' + BOTH + '")',
      ].join(sep) + ')' + sep + '"")',
    );
  });
  protect_(sheet.getRange('A:B'), 'Listas automáticas: não editar.');
  sheet.hideSheet();
}

/** Formulas separate arguments with ; or , depending on the sheet's language: keep the one that works. */
function setFormula_(cell, formula) {
  const works = [';', ','].some((sep) => {
    try {
      cell.setFormula(formula(sep));
      SpreadsheetApp.flush();
      return cell.getDisplayValue().charAt(0) !== '#';
    } catch (error) {
      return false;
    }
  });
  if (!works) throw new Error('A lista de nomes não foi criada (aba ' + LISTS_TAB + ', ' + cell.getA1Notation() + '). Mande um print para quem cuida do site.');
}

function buildRotaTab_(ss) {
  let sheet = ss.getSheetByName(ROTA_TAB);
  const created = !sheet;
  if (created) sheet = ss.insertSheet(ROTA_TAB);
  const width = 2 + SLOT_COUNT;

  styleHeader_(sheet.getRange('A1:B1').setValues([['Data', 'Dia']]));
  SPAS.forEach((spa, i) => {
    const labels = [];
    for (let k = 0; k < spa.slots; k++) labels.push(spa.label);
    sheet
      .getRange(1, spaColumn(i), 1, spa.slots)
      .setValues([labels])
      .setBackground(spa.header)
      .setFontColor('#FFFFFF')
      .setFontWeight('bold');
  });
  sheet.getRange(1, 1, 1, width).setWrap(true).setVerticalAlignment('middle');
  sheet.setRowHeight(1, 44);
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(2);
  sheet.setColumnWidth(1, 60);
  sheet.setColumnWidth(2, 130);
  for (let c = FIRST_SLOT_COLUMN; c <= width; c++) sheet.setColumnWidth(c, 120);
  // Fewer empty columns to scroll past on a phone.
  if (created && sheet.getMaxColumns() > width) sheet.deleteColumns(width + 1, sheet.getMaxColumns() - width);
  sheet.getRange('B1').setNote('Livre: pode escrever, por exemplo, "Quinta · Natal". O site não lê esta coluna.');
  protect_(sheet.getRange('A:A'), 'As datas se criam sozinhas.');
}

function buildInfoTab_(ss) {
  const sheet = ss.getSheetByName(INFO_TAB) || ss.insertSheet(INFO_TAB);
  const limits = SPAS.map((spa) => 'até ' + spa.slots + ' no ' + spa.id.toUpperCase()).join(' e ');
  sheet.getRange('A1').setValue('KAMA Spa · escala do site').setFontSize(14).setFontWeight('bold');
  sheet.getRange('A3:A4').setValues([['Situação'], ['Última publicação']]).setFontWeight('bold');
  sheet.getRange('A6').setValue('Como usar').setFontWeight('bold');
  sheet.getRange('A7:A15').setValues([
    ['1. Aba Escala: em cada dia, escolha quem trabalha em cada unidade (' + limits + '). Dia sem ninguém aparece no site como "a confirmar".'],
    ['2. A mesma menina não pode estar nas duas unidades no mesmo dia: a célula fica rosa e a escala não vai para o site.'],
    ['3. A coluna Dia é livre (por exemplo, "Quinta · Natal"). O site não lê essa coluna.'],
    ['4. Aba Equipe: o nome profissional de cada menina, a unidade (ou "As duas") e "Ativa" marcada. Desmarque quem saiu: some do site e das listas.'],
    ['5. O site se atualiza sozinho em até 15 minutos depois da última mudança, também quando a edição é pelo celular.'],
    ['6. No computador, para publicar na hora: menu KAMA > Publicar no site agora.'],
    ['7. Tudo o que está nas listas aparece no site: só nome profissional, nada de sobrenome, telefone ou observação.'],
    ['8. As próximas semanas aparecem sozinhas; as passadas ficam escondidas (setinhas ao lado do número da linha).'],
    ['9. Menina nova: a foto (sem rosto) vai para quem cuida do site. Até chegar, o site mostra uma silhueta.'],
  ]);
  sheet.getRange('A' + (NOTES_ROW - 1)).setValue('Avisos').setFontWeight('bold');
  sheet.setColumnWidth(1, 160);
  sheet.setColumnWidth(2, 520);
  sheet.getRange('A7:A15').setWrap(false);
}

/** Types STARTING_ROTA in, only while the Escala tab has no names. Returns the days filled. */
function fillStartingRota_(ss) {
  const sheet = ss.getSheetByName(ROTA_TAB);
  if (!sheet || sheet.getLastRow() < 2 || !Object.keys(STARTING_ROTA).length) return 0;
  const rows = sheet.getLastRow() - 1;
  const typed = sheet.getRange(2, FIRST_SLOT_COLUMN, rows, SLOT_COUNT).getValues();
  if (typed.some((r) => r.some((v) => cleanName(v)))) return 0;

  // Google refuses names typed by a script while a dropdown is still loading its list.
  sheet.getRange(2, FIRST_SLOT_COLUMN, rows, SLOT_COUNT).clearDataValidations();
  let filled = 0;
  startingValues(readDates_(ss, sheet), STARTING_ROTA).forEach((values, i) => {
    if (!values) return;
    sheet.getRange(i + 2, 2, 1, values.length).setValues([values]);
    filled++;
  });
  return filled;
}

// ---------------------------------------------------------------------------------------
// Dates, formats and old rows
// ---------------------------------------------------------------------------------------

function maintainDaily_(ss) {
  const props = PropertiesService.getScriptProperties();
  const today = todayIso_();
  if (props.getProperty('maintainedOn') === today) return;
  maintain_(ss);
  props.setProperty('maintainedOn', today);
}

/** Keeps 8 weeks of dates, the dropdowns, colours and week lines on every row, hides old rows. */
function maintain_(ss) {
  const today = todayIso_();
  const sheet = ss.getSheetByName(ROTA_TAB);
  const lists = ss.getSheetByName(LISTS_TAB);
  if (!sheet || !lists) return;
  const width = 2 + SLOT_COUNT;

  const existing = sheet.getLastRow() >= 2 ? readDates_(ss, sheet) : [];
  const lastDate = existing.filter(Boolean).pop();
  let next = lastDate ? addDaysIso(lastDate, 1) : mondayOf(today);
  const until = addDaysIso(today, WEEKS_AHEAD * 7);
  const add = [];
  while (next <= until) {
    add.push([isoToSerial(next), weekdayName(next)]);
    next = addDaysIso(next, 1);
  }
  if (add.length) {
    const start = sheet.getLastRow() + 1;
    if (start + add.length > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), start + add.length - sheet.getMaxRows());
    sheet.getRange(start, 1, add.length, 2).setValues(add);
  }

  const rows = sheet.getLastRow() - 1;
  if (rows < 1) return;
  sheet.getRange(2, 1, rows, 1).setNumberFormat('dd/mm');

  SPAS.forEach((spa, i) => {
    sheet
      .getRange(2, spaColumn(i), rows, spa.slots)
      .setBackground(spa.fill)
      .setDataValidation(
        SpreadsheetApp.newDataValidation()
          .requireValueInRange(lists.getRange(spa.listColumn + '2:' + spa.listColumn), true)
          .setAllowInvalid(false)
          .setHelpText('Escolha uma terapeuta desta unidade (aba Equipe).')
          .build(),
      );
  });

  // A line under each Sunday, as in the client's drawing.
  const dates = readDates_(ss, sheet);
  const all = sheet.getRange(2, 1, rows, width);
  all.setBorder(false, false, false, false, false, false);
  const sundays = [];
  dates.forEach((iso, i) => {
    if (iso && weekday(iso) === 0) sundays.push('A' + (i + 2) + ':' + columnLetter(width) + (i + 2));
  });
  if (sundays.length) {
    sheet.getRangeList(sundays).setBorder(null, null, true, null, null, null, NAVY, SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  }

  // Rose: a name twice on the same day, in one spa or in both.
  // (Formulas with a single argument each, so the sheet's language does not matter.)
  const first = columnLetter(FIRST_SLOT_COLUMN);
  const last = columnLetter(width);
  sheet.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=SUMPRODUCT(($' + first + '2:$' + last + '2=' + first + '2)*(' + first + '2<>""))>1')
      .setBackground(ROSE)
      .setRanges([sheet.getRange(2, FIRST_SLOT_COLUMN, rows, SLOT_COUNT)])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$A2=TODAY()')
      .setBackground(GOLD_LIGHT)
      .setBold(true)
      .setRanges([all])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=(($A2<>"")*($A2<TODAY()))>0')
      .setFontColor('#9A9A9A')
      .setRanges([all])
      .build(),
  ]);

  // Hide rows more than a week old (dates are in order, so they are the first ones).
  const old = dates.filter((d) => d && d < addDaysIso(today, -7)).length;
  if (old) sheet.hideRows(2, old);
}

function readDates_(ss, sheet) {
  const tz = ss.getSpreadsheetTimeZone();
  return sheet
    .getRange(2, 1, sheet.getLastRow() - 1, 1)
    .getValues()
    .map((r) => (r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd') : ''));
}

// ---------------------------------------------------------------------------------------
// Reading and publishing
// ---------------------------------------------------------------------------------------

function readSheet_(ss) {
  const tz = ss.getSpreadsheetTimeZone();
  const missing = [TEAM_TAB, ROTA_TAB].filter((name) => !ss.getSheetByName(name));
  if (missing.length) throw new Error('Faltam as abas ' + missing.join(', ') + '. Rode KAMA > Configurar planilha.');

  const teamSheet = ss.getSheetByName(TEAM_TAB);
  const teamRows = teamSheet.getLastRow() < 2 ? [] : teamSheet.getRange(2, 1, teamSheet.getLastRow() - 1, 3).getValues();

  const sheet = ss.getSheetByName(ROTA_TAB);
  const values = sheet.getLastRow() < 2 ? [] : sheet.getRange(2, 1, sheet.getLastRow() - 1, 2 + SLOT_COUNT).getValues();
  const rota = values.map((r, i) => {
    const names = {};
    SPAS.forEach((spa, s) => {
      const from = spaColumn(s) - 1;
      names[spa.id] = r.slice(from, from + spa.slots);
    });
    return {
      row: i + 2,
      date: r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'yyyy-MM-dd') : '',
      badDate: !(r[0] instanceof Date) && String(r[0]).trim() !== '',
      names: names,
    };
  });

  return {
    today: todayIso_(),
    now: new Date().toISOString(),
    team: teamRows.map((r, i) => ({ row: i + 2, name: r[0], spa: r[1], active: r[2] === true })),
    rota: rota,
  };
}

/** Publishes if the rota is valid and (unless forced) different from the last one sent. */
function publish_(ss, force) {
  const props = PropertiesService.getScriptProperties();
  const result = buildFeed(readSheet_(ss));
  if (result.errors.length) {
    setStatus_(ss, false, result.errors, result.notes);
    return { ok: false, errors: result.errors };
  }

  const hash = digest_(JSON.stringify(result.feed.spas));
  if (!force && hash === props.getProperty('publishedHash')) {
    setStatus_(ss, true, [], result.notes);
    return { ok: true, changed: false };
  }

  const hook = hookUrl_();
  if (!hook) {
    const errors = ['Falta o endereço da Vercel: menu KAMA > "Endereço da Vercel" (no computador).'];
    setStatus_(ss, false, errors, result.notes);
    return { ok: false, errors: errors };
  }
  const response = UrlFetchApp.fetch(hook, { method: 'post', muteHttpExceptions: true });
  if (response.getResponseCode() >= 300) {
    const errors = ['A Vercel não aceitou o pedido (código ' + response.getResponseCode() + '). Tente de novo em alguns minutos.'];
    setStatus_(ss, false, errors, result.notes);
    return { ok: false, errors: errors };
  }

  props.setProperty('publishedHash', hash);
  props.setProperty('publishedAt', Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm'));
  setStatus_(ss, true, [], result.notes);
  return { ok: true, changed: true };
}

/** Writes the Site tab only when the message changes, so the version history stays clean. */
function setStatus_(ss, ok, errors, notes) {
  const sheet = ss.getSheetByName(INFO_TAB);
  if (!sheet) return;
  const props = PropertiesService.getScriptProperties();
  const publishedAt = props.getProperty('publishedAt') || 'ainda não publicada';
  const signature = [ok, publishedAt].concat(errors, notes).join('|');
  if (props.getProperty('statusSignature') === signature) return;

  sheet
    .getRange('B3')
    .setValue(ok ? 'No site ✓' : 'NÃO publicada: corrija os avisos abaixo. O site continua com a escala anterior.')
    .setFontColor(ok ? '#1E7B34' : '#B3261E')
    .setFontWeight('bold');
  sheet.getRange('B4').setValue(publishedAt);
  sheet.getRange('A' + NOTES_ROW + ':B' + (NOTES_ROW + 45)).clearContent();
  const lines = errors.map((e) => ['Corrigir', e]).concat(notes.map((n) => ['Aviso', n]));
  if (lines.length) sheet.getRange(NOTES_ROW, 1, Math.min(lines.length, 45), 2).setValues(lines.slice(0, 45));
  props.setProperty('statusSignature', signature);
}

// ---------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------

function todayIso_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
}

function hookUrl_() {
  return DEPLOY_HOOK || PropertiesService.getScriptProperties().getProperty('deployHook') || '';
}

function digest_(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
}

function styleHeader_(range) {
  return range.setBackground(NAVY).setFontColor(IVORY).setFontWeight('bold');
}

/** A warning (not a lock) when someone edits a range the script manages. Added once. */
function protect_(range, description) {
  const sheet = range.getSheet();
  const label = PROTECTION + ':' + range.getA1Notation();
  const exists = sheet
    .getProtections(SpreadsheetApp.ProtectionType.RANGE)
    .some((p) => p.getDescription().indexOf(label) === 0);
  if (!exists) range.protect().setDescription(label + ' ' + description).setWarningOnly(true);
}

/** An alert when someone is looking (menu), a log line when run from the editor or a trigger. */
function notify_(message) {
  try {
    SpreadsheetApp.getUi().alert(message);
  } catch (error) {
    Logger.log(message);
  }
}
