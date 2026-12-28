import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

import { parseEstate, scanEstate, WORK } from '../src/estate.js';
import { buildPlan, workOf, toIndex, MONTHS } from '../src/plan.js';
import { measureProgress } from '../src/progress.js';
import { planToHtml, planToCsv, progressToHtml } from '../src/pages.js';
import { WORDS } from '../src/words.js';
import { UI, buildConsole } from '../src/console.js';
import { arabicTerminal, makePainter, planLines, progressLines } from '../src/terminal.js';
import { scanTree } from '../src/scan.js';

const ROOT = path.join(import.meta.dirname, '..');
const BIN = path.join(ROOT, 'bin', 'miftah.js');
const SAMPLE = path.join(ROOT, 'examples', 'estate');
const NOW = new Date('2026-12-28T00:00:00Z');

const finding = (system, algorithm, more = {}) => ({
  rule: 'MFT-A001', title: algorithm, severity: 'high', algorithm, file: `${system}/a.c`, line: 1, system, ...more
});
const RSA = { classical: 'acceptable', quantum: 'broken' };
const WEAK = { classical: 'broken', quantum: 'weakened' };

// An estate with no files behind it, so each test says all that matters to it
function estate(systems, findings, plan = {}, organisation = '') {
  return {
    target: 'x', startedAt: NOW.toISOString(), findings, certificates: [], keystores: [], endpoints: [], sshEndpoints: [], assets: [],
    estate: { organisation, profile: {}, plan, systems: systems.map((system) => ({ gaps: [], ...system })) }
  };
}
const step = (plan, system, kind) => plan.packages.find((item) => item.system === system && item.kind === kind);

// --------------------------------------------------------------- what is work

test('a hash of 256 bits is no work, and a name in a test is none either', () => {
  assert.equal(workOf(finding('a', 'SHA-256', { classical: 'strong', quantum: 'weakened' })), null);
  assert.equal(workOf(finding('a', 'AES-128', { classical: 'strong', quantum: 'weakened' })), 'rest');
  assert.equal(workOf(finding('a', 'RSA', RSA)), 'keys');
  assert.equal(workOf(finding('a', 'ECDSA', { classical: 'strong', quantum: 'broken' })), 'signatures');
  assert.equal(workOf(finding('a', '3DES', WEAK)), 'weak');
  assert.equal(workOf(finding('a', 'RSA', { ...RSA, contextNote: 'in a test' })), null);
});

test('RSA of a certificate is a signature to move, and not a key exchange', () => {
  assert.equal(workOf(finding('a', 'RSA', { ...RSA, rule: 'MFT-X002' })), 'signatures');
});

// --------------------------------------------------------------- the schedule

test('each step has its months, one after the other in a system', () => {
  const plan = buildPlan(estate([{ name: 'a' }], [finding('a', '3DES', WEAK), finding('a', 'RSA', RSA)]), { now: NOW });
  assert.deepEqual([step(plan, 'a', 'weak').start, step(plan, 'a', 'weak').end], ['2027-01', '2027-02']);
  assert.deepEqual([step(plan, 'a', 'keys').start, step(plan, 'a', 'keys').end], ['2027-03', '2027-05']);
});

test('one team does one thing at a time, and two do two', () => {
  const scan = estate([{ name: 'a' }, { name: 'b' }], [finding('a', 'RSA', RSA), finding('b', 'RSA', RSA)]);
  const one = buildPlan(scan, { now: NOW });
  assert.equal(one.end, '2027-06');
  assert.equal(step(one, 'b', 'keys').cause, 'teams');
  assert.equal(buildPlan(scan, { now: NOW, plan: { teams: 2 } }).end, '2027-03');
});

test('at no month are more teams at work than there are', async () => {
  const { scan, profile } = await sample();
  for (const teams of [1, 2, 3]) {
    const plan = buildPlan(scan, { now: NOW, profile, plan: { teams } });
    for (let month = toIndex(plan.start); month <= toIndex(plan.end); month += 1) {
      const busy = plan.packages.filter((item) => toIndex(item.start) <= month && toIndex(item.end) >= month);
      assert.ok(busy.length <= teams, `${busy.length} at work with ${teams} teams`);
      assert.equal(new Set(busy.map((item) => item.system)).size, busy.length, 'a system does two steps at once');
    }
  }
});

test('work stands still in a freeze and is not lost', () => {
  const plan = buildPlan(estate([{ name: 'a' }], [finding('a', 'RSA', RSA)], { freeze: ['2027-02/2027-03'] }), { now: NOW });
  assert.deepEqual([step(plan, 'a', 'keys').start, step(plan, 'a', 'keys').end], ['2027-01', '2027-05']);
  assert.equal(step(plan, 'a', 'keys').waits.freeze, 2);
});

test('a supplier holds the key exchange and never what is weak today', () => {
  const plan = buildPlan(estate([{ name: 'a', vendorReady: '2028-01' }], [finding('a', '3DES', WEAK), finding('a', 'RSA', RSA)]), { now: NOW });
  assert.equal(step(plan, 'a', 'weak').start, '2027-01');
  assert.equal(step(plan, 'a', 'keys').start, '2028-01');
  assert.equal(step(plan, 'a', 'keys').cause, 'supplier');
});

test('a system waits for the same step of another, and not with what is weak', () => {
  const plan = buildPlan(estate(
    [{ name: 'a', after: ['b'] }, { name: 'b' }],
    [finding('a', '3DES', WEAK), finding('a', 'RSA', RSA), finding('b', '3DES', WEAK), finding('b', 'RSA', RSA)],
    { teams: 5 }
  ), { now: NOW });
  assert.equal(step(plan, 'a', 'weak').start, step(plan, 'b', 'weak').start);
  assert.ok(toIndex(step(plan, 'a', 'keys').start) > toIndex(step(plan, 'b', 'keys').end));
});

test('lateness is counted against the date, with what held it', () => {
  const plan = buildPlan(estate([{ name: 'a', due: '2027-12', vendorReady: '2028-01' }], [finding('a', 'RSA', RSA)]), { now: NOW });
  const [system] = plan.systems;
  assert.equal(system.end, '2028-03');
  assert.equal(system.late, 3);
  assert.equal(system.cause, 'supplier');
  assert.equal(system.protectedFrom, '2028-04');
});

test('a system that cannot move leaves the schedule and is not forgotten', () => {
  const plan = buildPlan(estate([{ name: 'a', blocked: 'no maker' }], [finding('a', 'RSA', RSA)]), { now: NOW });
  assert.equal(plan.packages.length, 0);
  assert.equal(plan.exceptions[0].reason, 'no maker');
  assert.equal(plan.dates.find((row) => row.year === 2035 && row.by === 'nist').met, false);
});

test('a system that was not read is named and meets no date', () => {
  const plan = buildPlan(estate([{ name: 'a', gaps: [{ kind: 'missing', detail: 'x' }] }], []), { now: NOW });
  assert.deepEqual(plan.unread, ['a']);
  assert.equal(step(plan, 'a', 'find').months, MONTHS.find);
  const html = planToHtml(plan, 'en').replace(/<style>[\s\S]*?<\/style>/, '');
  assert.ok(!html.includes('class="good"'), 'a date is called met while a system was not read');
});

test('more teams never end later', async () => {
  const { scan, profile } = await sample();
  const { options } = buildPlan(scan, { now: NOW, profile });
  assert.ok(options.length > 1);
  for (let i = 1; i < options.length; i += 1) assert.ok(options[i].end <= options[i - 1].end);
});

test('a scan of one project has a plan too', () => {
  const plan = buildPlan(scanTree(path.join(ROOT, 'examples', 'sample-estate')), { now: NOW });
  assert.deepEqual(plan.packages.map((item) => item.kind), ['weak', 'keys', 'rest', 'signatures']);
});

// --------------------------------------------------------------- the file

test('a mistake in the constraints stops the run', () => {
  const parse = (value) => parseEstate(JSON.stringify(value), 'e.json');
  const one = (more) => ({ systems: [{ name: 'a', ...more }] });
  const wrong = [
    [one({ after: ['z'] }), /not in the file/], [one({ after: ['a'] }), /wait for each other/], [one({ vendorReady: 'soon' }), /2028-06/],
    [one({ freeze: ['2028-01/2027-11'] }), /freeze/], [one({ blocked: true }), /why/], [one({ months: { key: 3 } }), /not key/], [one({ months: { keys: 0 } }), /whole number/],
    [{ plan: { team: 2 }, ...one({}) }, /unknown key team/], [{ plan: { teams: 0 }, ...one({}) }, /teams/], [{ plan: { start: '2027' }, ...one({}) }, /start/],
    [{ systems: [{ name: 'a', after: ['b'] }, { name: 'b', after: ['c'] }, { name: 'c', after: ['a'] }] }, /a, b, c, a/]
  ];
  for (const [value, message] of wrong) assert.throws(() => parse(value), message, JSON.stringify(value));
});

// --------------------------------------------------------------- progress

const at = (scan, date) => ({ ...scan, startedAt: `${date}T00:00:00Z` });

test('what a full scan no longer finds is closed, and what is new is added', () => {
  const before = at(estate([{ name: 'a' }], [finding('a', '3DES', WEAK), finding('a', 'RSA', RSA)]), '2027-01-01');
  const after = at(estate([{ name: 'a' }], [finding('a', 'RSA', RSA), finding('a', 'ECDSA', { classical: 'strong', quantum: 'broken' })]), '2027-07-01');
  const { total, finish, pace } = measureProgress([after, before]);
  assert.deepEqual(total, { first: 2, found: 1, closed: 1, open: 2, share: 33 });
  assert.ok(pace > 0.16 && pace < 0.18);
  assert.equal(finish, '2028-07');
});

test('a system that nobody read keeps what was open', () => {
  const before = at(estate([{ name: 'a' }], [finding('a', 'RSA', RSA)]), '2027-01-01');
  const after = at(estate([{ name: 'a', gaps: [{ kind: 'missing', detail: 'a' }] }], []), '2027-07-01');
  const progress = measureProgress([before, after]);
  assert.equal(progress.total.closed, 0);
  assert.equal(progress.total.open, 1);
  assert.deepEqual(progress.unread, ['a']);
});

test('a system that left the file is named and adds nothing', () => {
  const before = at(estate([{ name: 'a' }, { name: 'b' }], [finding('a', 'RSA', RSA), finding('b', 'RSA', RSA)]), '2027-01-01');
  const after = at(estate([{ name: 'a' }], [finding('a', 'RSA', RSA)]), '2027-07-01');
  const progress = measureProgress([before, after]);
  assert.deepEqual(progress.gone, ['b']);
  assert.equal(progress.total.closed, 0);
});

test('what should be finished by now and is open is behind the plan', () => {
  const before = at(estate([{ name: 'a' }], [finding('a', 'RSA', RSA)]), '2027-01-01');
  const { behind } = measureProgress([before, at(before, '2027-07-01')]);
  assert.deepEqual(behind.map((item) => [item.system, item.kind, item.end]), [['a', 'keys', '2027-04']]);
  assert.equal(measureProgress([before, at(before, '2027-03-01')]).behind.length, 0);
});

test('two days say nothing about a pace', () => {
  const before = at(estate([{ name: 'a' }], [finding('a', '3DES', WEAK), finding('a', 'RSA', RSA)]), '2027-01-01');
  const progress = measureProgress([before, at(estate([{ name: 'a' }], [finding('a', 'RSA', RSA)]), '2027-01-03')]);
  assert.equal(progress.pace, null);
  assert.match(progressToHtml(progress, 'en'), /too short/);
});

test('one scan is no progress, and a scan with no date cannot be placed', () => {
  assert.throws(() => measureProgress([estate([{ name: 'a' }], [])]), /two scans/);
  assert.throws(() => measureProgress([{ ...estate([{ name: 'a' }], []), startedAt: null }, estate([{ name: 'a' }], [])]), /no date/);
});

// --------------------------------------------------------------- the pages

async function sample() {
  const read = parseEstate(fs.readFileSync(path.join(SAMPLE, 'estate.json'), 'utf8'));
  return { scan: await scanEstate(read, { base: SAMPLE }), profile: read.profile };
}
const textOf = (html) => html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<[^>]+>/g, '\n');
const clean = (page) => {
  assert.doesNotMatch(page, /[\u064b-\u0652]|؛/, 'a diacritic or a semicolon');
  assert.doesNotMatch(page, /[\u0621-\u064a]\. ?[\u0621-\u064a]/, 'a full stop inside a sentence');
  assert.doesNotMatch(page, /undefined|NaN|\bnull\b|\[object/);
  // Names of systems and algorithms stay as they are. A run of plain words does not.
  assert.doesNotMatch(page, /\b(?:the|and|with|for|not|months?|waited|done|open)\b/i);
};

test('the Arabic pages are Arabic to the last line', async () => {
  const { scan, profile } = await sample();
  for (const item of scan.estate.systems) for (const key of ['owner', 'data', 'supplier']) if (item[key]) item[key] = 'x';
  scan.estate.systems.push({ name: 'old', gaps: [], blocked: 'x' });
  scan.findings.push(finding('old', 'RSA', RSA));
  const plan = buildPlan(scan, { now: NOW, profile });
  clean(textOf(planToHtml(plan, 'ar')));
  clean(planToCsv(plan, 'ar'));
  const paint = makePainter(false);
  clean(planLines(plan, 'ar', paint));
  const progress = measureProgress([at(scan, '2027-01-01'), at({ ...scan, findings: scan.findings.slice(4) }, '2027-09-01')], { profile });
  clean(textOf(progressToHtml(progress, 'ar')));
  clean(progressLines(progress, 'ar', paint));
});

test('the pages escape what the estate file says', () => {
  const bad = '<img src=x onerror=1>$&';
  const scan = estate([{ name: bad, due: '2027-01', gaps: [{ kind: 'missing', detail: bad }] }, { name: 'b', blocked: bad }], [finding(bad, 'RSA', RSA), finding('b', 'RSA', RSA)], {}, bad);
  for (const locale of ['en', 'ar']) {
    for (const html of [planToHtml(buildPlan(scan, { now: NOW }), locale), progressToHtml(measureProgress([at(scan, '2027-01-01'), at(scan, '2028-01-01')]), locale)]) {
      assert.ok(!html.includes('<img'));
      assert.ok(!/[\u0001-\u0008]/.test(html), 'a mark was left in the text');
      assert.ok(html.includes('$&amp;'));
    }
  }
});

test('a cell of the plan cannot run as a formula', () => {
  const plan = buildPlan(estate([{ name: '=HYPERLINK("x")' }], [finding('=HYPERLINK("x")', 'RSA', RSA)]), { now: NOW });
  assert.doesNotMatch(planToCsv(plan, 'en'), /(?:^|,|")=HYPERLINK/m);
});

const keys = (table, before = '') => Object.entries(table).flatMap(([key, value]) => (
  value && typeof value === 'object' && !Array.isArray(value) ? keys(value, `${before}${key}.`) : [`${before}${key}:${Array.isArray(value) ? value.length : typeof value}`]
));

test('both languages hold the same words', () => {
  assert.deepEqual(keys(WORDS.ar), keys(WORDS.en));
  assert.deepEqual(keys(UI.ar), keys(UI.en));
  for (const kind of WORK) assert.ok(WORDS.en.work[kind]);
});

test('an Arabic noun follows its number', () => {
  const { months, systems } = WORDS.ar.count;
  assert.deepEqual([1, 2, 3, 10, 11, 26, 100, 103].map(months), ['شهر واحد', 'شهران', '3 أشهر', '10 أشهر', '11 شهرا', '26 شهرا', '100 شهر', '103 أشهر']);
  assert.equal(systems(12), '12 نظاما');
});

// --------------------------------------------------------------- the command line

const run = (args, env = {}) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', cwd: ROOT, env: { ...process.env, ...env } });

test('every screen has its Arabic', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-plan-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const saved = path.join(dir, 's.json');
  run(['scan', 'examples/sample-estate', '--quiet', '--json', saved]);
  const commands = [
    ['scan', 'examples/sample-estate', '--standard', 'ncs2'], ['estate', 'examples/estate/estate.json'], ['plan', 'examples/estate/estate.json'], ['plan', saved],
    ['roadmap', saved], ['checklist', saved], ['risk', saved], ['diff', saved, saved], ['progress', saved, saved], ['cert', 'examples/estate/payments-api'], ['--help']
  ];
  for (const args of commands) {
    const { stdout, stderr } = run([...args, '--lang', 'ar']);
    assert.equal(stderr, '', args.join(' '));
    // What stands between two marks is a path, a command or a name.
    const said = stdout.replace(/\u200e[^\u200e\n]*\u200e/g, '').replace(/miftah [^\n]+/g, '');
    assert.match(said, /[\u0600-\u06ff]/, args.join(' '));
    assert.doesNotMatch(said, /\b[a-z]{3,} [a-z]{3,}\b/, args.join(' '));
    assert.doesNotMatch(said, /undefined|NaN|\[object/, args.join(' '));
  }
  assert.match(run(['--help'], { MIFTAH_LANG: 'ar' }).stdout, /الأوامر/);
});

test('an option with a mistake in it stops the run', () => {
  assert.equal(run(['scan', 'src', '--quiet', '--fail-on', 'hihg']).status, 2);
  assert.equal(run(['scan', 'src', '--quiet', '--lang', 'fr']).status, 2);
  assert.equal(run(['plan', 'examples/estate/estate.json', '--teams', '1.5']).status, 2);
  assert.equal(run(['plan', 'examples/estate/estate.json', '--start', 'soon']).status, 2);
  assert.equal(run(['plan', 'examples/estate']).status, 2);
  assert.equal(run(['plan', 'examples/estate/estate.json', '--quiet', '--fail-on', 'late']).status, 1);
  assert.match(run(['plan', 'nowhere.json', '--lang', 'ar']).stderr, /لا يوجد ملف/);
});

test('an unreachable server says so in Arabic', () => {
  const screen = arabicTerminal(makePainter(false), '0');
  assert.match(screen.tls({ endpoint: 'x:1', reachable: false }), /لم يكتمل/);
  assert.match(screen.ssh({ endpoint: 'x:1', reachable: false }), /لم يرد/);
});

// --------------------------------------------------------------- the console

let JSDOM = null;
try {
  JSDOM = createRequire(import.meta.url)('jsdom').JSDOM;
} catch {
  // a development convenience, as in console.test.js
}

test('the console changes its language and keeps its numbers', { skip: !JSDOM && 'jsdom is not installed' }, async () => {
  const scan = scanTree(path.join(ROOT, 'examples', 'sample-estate'));
  const { window } = new JSDOM(buildConsole(scan), { runScripts: 'dangerously', pretendToBeVisual: true });
  await new Promise((resolve) => setTimeout(resolve, 30));
  const page = window.document;
  const deficit = page.getElementById('deficit').textContent;

  page.getElementById('language').click();
  assert.equal(page.documentElement.dir, 'rtl');
  assert.equal(page.getElementById('deficit').textContent, deficit);
  for (const panel of ['inventory', 'debt', 'roadmap', 'standard']) {
    const copy = page.getElementById(panel).cloneNode(true);
    for (const item of copy.querySelectorAll('code')) item.remove();
    assert.doesNotMatch(copy.textContent, /\b[a-z]{3,} [a-z]{3,}\b/, `English is left in ${panel}`);
  }
  for (const item of page.querySelectorAll('[data-t]')) assert.ok(item.textContent !== item.dataset.t, `no words for ${item.dataset.t}`);

  page.getElementById('language').click();
  assert.equal(page.documentElement.dir, 'ltr');
  assert.match(page.getElementById('roadmap').textContent, /Fix what is broken today/);
  window.close();
});

test('a link or an option opens the console in Arabic', { skip: !JSDOM && 'jsdom is not installed' }, async () => {
  for (const [options, url] of [[{ locale: 'ar' }, 'https://x.example/'], [{}, 'https://x.example/#ar']]) {
    const { window } = new JSDOM(buildConsole(null, options), { runScripts: 'dangerously', url });
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(window.document.documentElement.lang, 'ar');
    window.close();
  }
});
