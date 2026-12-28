// Checks the rota sheet's logic without Google: `node scripts/rota-sheet/test.mjs`.
// Runs Code.gs and Write.gs in a sandbox and tests buildFeed(), the starting rota, the date
// helpers and planWrite().
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const here = new URL('.', import.meta.url);
const code = readFileSync(new URL('Code.gs', here), 'utf8');
const writeCode = readFileSync(new URL('Write.gs', here), 'utf8');
const sandbox = {};
vm.createContext(sandbox);
// One Apps Script project: both files share one global scope.
vm.runInContext(code, sandbox);
vm.runInContext(writeCode, sandbox);
const { buildFeed, startingValues, addDaysIso, isoToSerial, mondayOf, dayLabel, weekdayName, spaColumn, planWrite } =
  sandbox;

const plain = (value) => JSON.parse(JSON.stringify(value)); // vm objects -> this realm
let passed = 0;
const test = (name, fn) => {
  fn();
  passed++;
  console.log(`ok  ${name}`);
};

const D8 = 'D8 · Portobello';
const D2 = "D2 · Stephen's Green";
const today = '2026-12-17'; // a Thursday
const team = [
  { row: 2, name: 'Eva', spa: D8, active: true },
  { row: 3, name: 'Bella', spa: D2, active: true },
  { row: 4, name: ' Mari ', spa: 'As duas', active: true },
  { row: 5, name: 'Lola', spa: D8, active: false },
  { row: 6, name: 'Ivy', spa: '', active: true },
  { row: 7, name: '', spa: '', active: true },
];
/** One row of the Escala tab: up to 2 names at D8 and 3 at D2. */
const day = (row, date, d8 = [], d2 = []) => ({
  row,
  date,
  badDate: false,
  names: { d8: [...d8, '', ''].slice(0, 2), d2: [...d2, '', '', ''].slice(0, 3) },
});
const input = (rota, extraTeam = []) => ({ today, now: '2026-12-17T10:00:00Z', team: [...team, ...extraTeam], rota });

test('date helpers and columns', () => {
  assert.equal(addDaysIso('2026-12-31', 1), '2027-01-01');
  assert.equal(addDaysIso('2027-03-28', -1), '2027-03-27'); // clocks change in Dublin
  assert.equal(isoToSerial('1899-12-31'), 1);
  assert.equal(isoToSerial('2026-12-17'), 46373);
  assert.equal(mondayOf('2026-12-17'), '2026-12-14');
  assert.equal(mondayOf('2026-12-14'), '2026-12-14');
  assert.equal(mondayOf('2026-12-20'), '2026-12-14');
  assert.equal(dayLabel('2026-12-18'), 'sex 18/12');
  assert.equal(weekdayName('2026-12-20'), 'Domingo');
  assert.equal(spaColumn(0), 3); // D8 from column C
  assert.equal(spaColumn(1), 5); // D2 from column E
});

test('a valid rota: teams per spa, "As duas" in both, inactive and spa-less left out', () => {
  const result = plain(
    buildFeed(
      input([
        day(2, '2026-12-14', ['Lola']),
        day(3, '2026-12-16', ['Eva']),
        day(4, '2026-12-17', ['Eva', 'Mari'], ['Bella']),
        day(5, '2026-12-18'),
        day(6, '2026-12-19', [], ['Bella', 'Mari']),
      ]),
    ),
  );
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.feed.spas.d8.team, ['Eva', 'Mari']);
  assert.deepEqual(result.feed.spas.d2.team, ['Bella', 'Mari']);
  // Yesterday and today kept; an empty day dropped; last week (with a former therapist) ignored.
  assert.deepEqual(result.feed.spas.d8.days, [
    { date: '2026-12-16', therapists: ['Eva'] },
    { date: '2026-12-17', therapists: ['Eva', 'Mari'] },
  ]);
  assert.deepEqual(result.feed.spas.d2.days, [
    { date: '2026-12-17', therapists: ['Bella'] },
    { date: '2026-12-19', therapists: ['Bella', 'Mari'] },
  ]);
  assert.ok(result.notes.some((n) => n.startsWith('Ivy')));
});

test('a name from the other spa, an inactive one or a repeat is refused', () => {
  const result = plain(
    buildFeed(input([day(3, '2026-12-17', ['Bella']), day(4, '2026-12-18', ['Lola']), day(5, '2026-12-19', [], ['Mari', 'Mari'])])),
  );
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0], /qui 17\/12, D8 · Portobello: Bella não está ativa/);
  assert.match(result.errors[1], /Lola não está ativa/);
  assert.match(result.errors[2], /D2 · Stephen's Green: Mari está marcada duas vezes/);
});

test('the same therapist at both spas on one day is refused', () => {
  const result = plain(buildFeed(input([day(2, '2026-12-18', ['Mari'], ['Bella', 'Mari'])])));
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /sex 18\/12: Mari está nas duas unidades no mesmo dia/);
});

test('phone numbers, emails and duplicate names never pass as names', () => {
  const result = plain(
    buildFeed(
      input([], [
        { row: 8, name: 'Eva 0831234567', spa: D8, active: true },
        { row: 9, name: 'eva', spa: D8, active: true },
        { row: 10, name: 'zara@mail.com', spa: D8, active: true },
      ]),
    ),
  );
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[1], /já está na linha 2/);
});

test('a day twice, a bad date or names without a date are refused (once, not per spa)', () => {
  const result = plain(
    buildFeed(
      input([
        day(2, '2026-12-17', ['Eva']),
        day(3, '2026-12-17', ['Mari']),
        { row: 4, date: '', badDate: true, names: { d8: ['Eva'], d2: [] } },
        { row: 5, date: '', badDate: false, names: { d8: [], d2: ['Bella'] } },
      ]),
    ),
  );
  assert.equal(result.errors.length, 3);
});

test('days beyond 90 are not sent', () => {
  const result = plain(buildFeed(input([day(2, addDaysIso(today, 91), ['Eva'])])));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.feed.spas.d8.days, []);
});

test('the starting rota fills only the dates it has, in the right columns', () => {
  const rows = plain(
    startingValues(['2026-12-23', '2026-12-24', '', '2026-12-25'], {
      '2026-12-24': { d8: ['Lola', 'Alice'], d2: ['April', 'Pamela'], dia: 'Quinta · Véspera' },
      '2026-12-25': { d2: ['April'] },
    }),
  );
  assert.deepEqual(rows, [
    null,
    ['Quinta · Véspera', 'Lola', 'Alice', 'April', 'Pamela', ''],
    null,
    ['Sexta', '', '', 'April', '', ''],
  ]);
});

test('writing a fortnight: names in sheet order, empty slots cleared, Dia text kept', () => {
  const sheet = input([day(2, '2026-12-17', ['Eva']), day(3, '2026-12-18'), day(4, '2026-12-19', ['Eva'], ['Bella'])]);
  const plan = plain(
    planWrite(sheet, {
      days: {
        '2026-12-18': { d8: ['Eva', ' Mari '], d2: ['Bella'], dia: 'Sexta · facultativo' },
        '2026-12-19': { d2: ['Mari'] }, // D8 emptied
      },
    }),
  );
  assert.deepEqual(plan.errors, []);
  assert.deepEqual(plan.rows, [
    { row: 3, values: ['Eva', 'Mari', 'Bella', '', ''], dia: 'Sexta · facultativo' },
    { row: 4, values: ['', '', 'Mari', '', ''], dia: null },
  ]);
});

test('writing is refused whole: unknown day, past day, too many names, a bad rota, no key words', () => {
  const sheet = input([day(2, '2026-12-15'), day(3, '2026-12-18'), day(4, '2026-12-19')]);
  const refused = (days) => plain(planWrite(sheet, { days }));

  assert.match(refused({ '2027-01-30': { d8: ['Eva'] } }).errors[0], /não está na aba Escala/);
  assert.match(refused({ '2026-12-15': { d8: ['Eva'] } }).errors[0], /já passou/);
  assert.match(refused({ '2026-12-18': { d8: ['Eva', 'Mari', 'Lola'] } }).errors[0], /3 nomes, mas cabem 2/);
  // The other spa's therapist, and one person at both spas: buildFeed's own checks.
  const bad = refused({ '2026-12-18': { d8: ['Bella'] }, '2026-12-19': { d8: ['Mari'], d2: ['Mari'] } });
  assert.equal(bad.errors.length, 2);
  assert.deepEqual(bad.rows, []);
  assert.match(refused({ '2026-12-18': { d8: ['Eva'], dia: 'ligar 0831234567' } }).errors[0], /coluna Dia/);
  assert.match(refused({}).errors[0], /Nada para escrever/);
  assert.match(refused(null).errors[0], /Nada para escrever/);
});

test('team changes: one leaves, one comes back, a new one takes the first empty row', () => {
  const sheet = input([day(2, '2026-12-18', ['Eva'])]);
  const plan = plain(
    planWrite(sheet, {
      team: [
        { name: 'mari', active: false }, // not on any coming day
        { name: 'Lola', active: true },
        { name: 'Nina', spa: 'd2' },
      ],
    }),
  );
  assert.deepEqual(plan.errors, []);
  assert.deepEqual(plan.team, [
    { row: 4, name: ' Mari ', spa: 'As duas', active: false },
    { row: 5, name: 'Lola', spa: D8, active: true },
    { row: 7, name: 'Nina', spa: D2, active: true },
  ]);
  assert.deepEqual(plan.rows, []);
});

test('team changes are refused when they would break the rota or are not names', () => {
  const sheet = input([day(2, '2026-12-18', ['Eva'])]);
  const refused = (team) => plain(planWrite(sheet, { team }));
  // Eva is on a coming day: switching her off would leave a name the site refuses.
  assert.match(refused([{ name: 'Eva', active: false }]).errors[0], /Eva não está ativa/);
  assert.match(refused([{ name: 'Zara', active: false }]).errors[0], /não está na aba Equipe/);
  assert.match(refused([{ name: 'Nina', spa: 'd5' }]).errors[0], /não existe/);
  assert.match(refused([{ name: 'Nina 0831234567' }]).errors[0], /não é um nome válido/);
  // A rota and team change together: the new therapist can be put on the rota at once.
  const both = plain(planWrite(sheet, { team: [{ name: 'Nina' }], days: { '2026-12-18': { d8: ['Eva'], d2: ['Nina'] } } }));
  assert.deepEqual(both.errors, []);
});

test('writing is switched off in git (the key lives only in the sheet and .env.local)', () => {
  assert.match(writeCode, /^const WRITE_KEY = '';$/m);
});

test('the name rule is the same in the sheet and on the website', () => {
  const site = readFileSync(new URL('../../src/lib/rota.ts', here), 'utf8');
  const onSite = site.match(/THERAPIST_NAME = (\/.+\/);/)[1];
  const inSheet = code.match(/NAME_RULE = (\/.+\/);/)[1];
  assert.equal(inSheet, onSite);
});

console.log(`\n${passed} passed`);
