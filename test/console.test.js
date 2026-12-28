import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import { UI, buildConsole } from '../src/console.js';
import { scanTree } from '../src/scan.js';
import { NCS2, against } from '../src/ncs2.js';
import { CORF } from '../src/corf.js';
import { POLICIES } from '../src/policies.js';
import { DATES, buildPlan } from '../src/plan.js';
import { measureGoals, readGoals } from '../src/goals.js';
import { historyText, readHistory } from '../src/history.js';
import { scoreEstate } from '../src/risk.js';

const ROOT = path.join(import.meta.dirname, '..');
const scan = scanTree(path.join(ROOT, 'examples', 'sample-estate'));
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'console', 'sample.json'), 'utf8'));
const copy = (value) => JSON.parse(JSON.stringify(value));

// jsdom is a development convenience rather than a dependency, so the suite
// still runs without it and simply reports these as skipped.
async function loadJsdom() {
  for (const specifier of ['jsdom', '/tmp/node_modules/jsdom/lib/api.js']) {
    try {
      const module = await import(specifier);
      return module.JSDOM || module.default?.JSDOM;
    } catch {
      // try the next location
    }
  }
  try {
    const require = createRequire(import.meta.url);
    return require('jsdom').JSDOM;
  } catch {
    return null;
  }
}

const JSDOM = await loadJsdom();
const LIVE = { skip: !JSDOM && 'jsdom is not installed' };
const pause = (ms = 25) => new Promise((resolve) => setTimeout(resolve, ms));

// A page that runs, with the few things that a test does to it
async function start(t, given = null, { options = {}, hash = '' } = {}) {
  const { VirtualConsole } = await import('jsdom').catch(() => createRequire(import.meta.url)('jsdom'));
  const problems = [];
  const virtualConsole = new VirtualConsole();
  // jsdom has no window to scroll, and says so each time.
  virtualConsole.on('jsdomError', (error) => { if (!/Not implemented/.test(error.message)) problems.push(error.message); });
  const dom = new JSDOM(buildConsole(given, options), { runScripts: 'dangerously', pretendToBeVisual: true, url: `https://console.example/${hash}`, virtualConsole });
  const { window } = dom;
  const { document: page } = window;
  await pause();
  const downloads = [];
  window.URL.createObjectURL = (blob) => {
    downloads.push(blob);
    return 'blob:x';
  };
  window.URL.revokeObjectURL = () => {};
  t.after(() => window.close());
  const find = (selector) => {
    const found = page.querySelector(selector);
    assert.ok(found, `nothing on the page is ${selector}`);
    return found;
  };
  return {
    window,
    page,
    find,
    problems,
    state: window.miftah.state,
    model: () => window.miftah.model(),
    text: (selector = '#main') => find(selector).textContent.replace(/\s+/g, ' '),
    async go(route) {
      window.location.hash = `#${route}`;
      await pause();
    },
    click: (selector) => find(selector).dispatchEvent(new window.Event('click', { bubbles: true, cancelable: true })),
    set(selector, value) {
      const field = find(selector);
      if (field.type === 'checkbox' || field.type === 'radio') field.checked = value === undefined ? true : value;
      else field.value = value;
      if (field.tagName !== 'SELECT' && field.type !== 'checkbox' && field.type !== 'radio') field.dispatchEvent(new window.Event('input', { bubbles: true }));
      else field.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
    submit: (selector) => find(selector).dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true })),
    async drop(...files) {
      const event = new window.Event('drop');
      event.dataTransfer = { files: files.map(([name, text]) => new window.File([text], name)) };
      page.dispatchEvent(event);
      await pause(80);
    },
    async saved(act) {
      this.click(act);
      const blob = downloads[downloads.length - 1];
      return new Promise((resolve) => {
        const reader = new window.FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsText(blob);
      });
    }
  };
}

const ROUTES = ['goals', 'goals/new', 'goals/traffic', 'goals/nist/edit', 'discover', 'discover/cryptography', 'discover/findings', 'discover/certificates', 'discover/gaps', 'assess', 'assess/readiness',
  'assess/standard', 'assess/corf', 'remediate', 'remediate/tasks', 'remediate/tasks/none', 'remediate/how', 'remediate/waves', 'govern', 'govern/exceptions', 'govern/history', 'govern/dates', 'govern/pipeline'];

// ----------------------------------------------------------------- the file

test('the console page is a complete standalone document', () => {
  const html = buildConsole(scan);
  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.trimEnd().endsWith('</html>'));
  // Standalone means the page never reaches the network. The absolute URLs allowed are
  // the SVG namespace, which is an identifier, and the documents that a policy or a date
  // comes from, which a person has to open.
  assert.ok(!html.includes('<script src='), 'the console must not load external script');
  assert.ok(!/<link[^>]+href="https?:/.test(html), 'the console must not load external style');
  assert.ok(!/@import|url\(\s*['"]?https?:/.test(html), 'the stylesheet must not load anything');
  assert.ok(!/\bfetch\s*\(/.test(html), 'the console must not call fetch');
  assert.ok(!html.includes('XMLHttpRequest'), 'the console must not call XMLHttpRequest');
  const known = ['http://www.w3.org/2000/svg', ...Object.values(NCS2.page), NCS2.circular.page, CORF.url, ...Object.values(DATES).map((one) => one.url),
    ...POLICIES.flatMap((policy) => policy.refs.map((ref) => ref.url))];
  for (const url of html.match(/https?:\/\/[^"'\s)`<]+/g) || []) {
    assert.ok(known.includes(url), `unexpected absolute URL in the console: ${url}`);
  }
  assert.ok(!html.includes('localStorage'), 'the console must not depend on browser storage');
});

test('the console carries its fonts and the words of both languages', () => {
  const html = buildConsole(null);
  assert.equal((html.match(/@font-face/g) || []).length, 2);
  assert.ok(html.includes('data:font/woff2;base64,'));
  for (const locale of ['en', 'ar']) assert.ok(html.includes(UI[locale].goals.add));
});

test('the console embeds the scan it was built with, and is empty without one', () => {
  assert.ok(buildConsole(scan).includes('"findings"'));
  const html = buildConsole(null);
  assert.ok(html.includes('var seeded = null;'));
  assert.ok(html.includes('Drop a scan result here'));
});

test('a line of code that closes a script does not close the script of the page', () => {
  const html = buildConsole({ findings: [{ rule: 'MFT-H001', title: 'MD5 in use', severity: 'high', file: 'a.js', line: 1, evidence: "md5('</script><b>')" }], assets: [] });
  assert.ok(!html.includes("md5('</script>"));
  assert.equal(html.match(/<\/script>/g).length, 2);
});

test('both languages have every word of the console', () => {
  const leaves = (value, at = '') => (value && typeof value === 'object' ? Object.entries(value).flatMap(([key, one]) => leaves(one, `${at}.${key}`)) : [`${at}:${typeof value}`]);
  assert.deepEqual(leaves(UI.ar), leaves(UI.en));
  const texts = JSON.stringify(UI.ar);
  assert.doesNotMatch(texts, /[\u064b-\u0652]/, 'marks over the letters');
});

// ---------------------------------------------------------------- every view

test('every view draws in both languages, with a title and nothing missing', LIVE, async (t) => {
  const page = await start(t, sample.scan, { options: { sample: true } });
  for (const prefix of ['', 'ar/']) {
    for (const route of ROUTES) {
      await page.go(`${prefix}${route}`);
      assert.ok(page.text('#main h1').trim(), `${prefix}${route} has no title`);
      const html = page.find('#main').innerHTML;
      assert.doesNotMatch(html, /undefined|NaN|\[object|>null</, `${prefix}${route}`);
      assert.equal(page.page.documentElement.lang, prefix ? 'ar' : 'en');
      if (!prefix) continue;
      const left = page.find('#main').cloneNode(true);
      for (const item of left.querySelectorAll('code, bdi, pre, input, select, [dir="ltr"]')) item.remove();
      // The name of a command stays as it is typed
      assert.doesNotMatch(left.textContent.replace(/miftah [a-z]+/g, ''), /\b[a-z]{3,} [a-z]{3,}\b/, `English is left in ${route}`);
    }
  }
  assert.deepEqual(page.problems, []);
});

test('an empty scan and a single project draw too', LIVE, async (t) => {
  for (const given of [{ findings: [], assets: [] }, scan]) {
    const page = await start(t, copy(given));
    for (const route of ROUTES.filter((one) => !/traffic|nist/.test(one))) {
      await page.go(route);
      assert.ok(page.text('#main h1').trim(), route);
      assert.doesNotMatch(page.find('#main').innerHTML, /undefined|NaN|\[object|>null</, route);
    }
    assert.deepEqual(page.problems, []);
  }
});

test('a link opens the view and the language that are in it', LIVE, async (t) => {
  const arabic = await start(t, sample.scan, { options: { sample: true }, hash: '#ar/govern/history' });
  assert.equal(arabic.page.documentElement.dir, 'rtl');
  assert.match(arabic.text('.tabs [aria-current]'), /السجل/);
  // The address that the website has always linked to
  const old = await start(t, sample.scan, { options: { sample: true }, hash: '#ar' });
  assert.equal(old.page.documentElement.lang, 'ar');
  const own = await start(t, null, { options: { locale: 'ar' } });
  assert.equal(own.page.documentElement.lang, 'ar');
  own.click('#language');
  assert.equal(own.page.documentElement.lang, 'en');
  assert.match(own.window.location.hash, /^#en\//);
});

test('the console changes its language and keeps its numbers', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#assess' });
  const before = page.text('#deficit');
  const goals = page.model().result.goals.map((goal) => goal.closed);
  page.click('#language');
  assert.equal(page.page.documentElement.dir, 'rtl');
  assert.equal(page.text('#deficit'), before);
  assert.deepEqual(page.model().result.goals.map((goal) => goal.closed), goals);
  await page.go('ar/goals');
  assert.match(page.text(), /المدفوعات الفورية/, 'the names of the sample stayed in English');
  page.click('#language');
  assert.equal(page.page.documentElement.dir, 'ltr');
  assert.match(page.text(), /Instant payments/);
});

// ------------------------------------------------------------------ the goals

test('the goals on the page are those of the command line', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true } });
  const now = new Date(sample.scan.startedAt);
  const { goals, closed, total } = measureGoals(sample.scan, { now, history: readHistory(sample.history), profile: sample.scan.profile });
  const rows = [...page.page.querySelectorAll('table.goals tbody tr')];
  assert.equal(rows.length, goals.length);
  goals.forEach((goal, index) => assert.ok(rows[index].textContent.includes(`${goal.closed} of ${goal.total}`), goal.id));
  assert.ok(page.text().includes(`${closed} of ${total} violations`));
  assert.equal(page.page.querySelectorAll('table.goals svg.key').length, goals.length);
  assert.equal(page.page.querySelectorAll('.rail-goals li').length, goals.length);
});

test('a goal shows its key, its line and what is open, and can set one thing aside', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#goals/traffic' });
  const goal = page.model().result.goals.find((one) => one.id === 'traffic');
  assert.equal(page.page.querySelectorAll('.big-key li').length, goal.rows.length);
  assert.equal(page.page.querySelectorAll('table.open tbody tr').length, goal.open);
  assert.ok(page.find('[data-chart="burn"] svg polyline'));

  page.click('table.open [data-act="aside"]');
  page.submit('[data-form="aside"]');
  assert.ok(page.text('#aside-problem').trim(), 'an exception without a reason was taken');
  page.set('#aside-reason', 'Replaced in spring');
  page.submit('[data-form="aside"]');
  const after = page.model().result.goals.find((one) => one.id === 'traffic');
  assert.equal(after.open, goal.open - 1);
  assert.equal(after.waived, 1);
  await page.go('govern/exceptions');
  assert.match(page.text(), /Replaced in spring/);
});

test('a goal is made from a template, a scope and a date, and it goes to a file that the command line reads', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#goals/new' });
  const before = page.state.strategy.goals.length;
  page.set('[name="template"][value="signatures"]');
  page.set('[name="kind"][value="services"]');
  assert.match(page.text('.preview'), /No system fits/);
  assert.equal(page.find('.preview [type="submit"]').disabled, true);
  page.set('[name="scope-services"][value="Loans and contracts"]');
  assert.match(page.text('.preview'), /violations? open in/);
  // The date follows what the plan can reach until somebody sets another one.
  const reach = page.state.draft.target;
  assert.match(page.text('[data-region="reach"]'), /The plan gets there in/);
  page.set('#target-year', String(Number(reach.slice(0, 4)) - 1));
  assert.match(page.text('[data-region="reach"]'), /does not get there by this date/);
  page.click('[data-act="use-reach"]');
  assert.equal(page.state.draft.target, reach);
  page.set('#goal-owner', 'Legal office');
  page.submit('[data-form="goal"]');
  await pause();

  assert.equal(page.state.strategy.goals.length, before + 1);
  assert.equal(page.window.location.hash, '#goals/signatures');
  assert.match(page.text(), /Signatures cannot be forged/);
  const file = JSON.parse(await page.saved('#save-goals'));
  assert.equal(file.kind, 'goals');
  const errors = [];
  const read = readGoals(Object.fromEntries(['services', 'goals', 'exceptions', 'policiesOff'].map((key) => [key, file[key]])), sample.scan.estate.systems, errors);
  assert.deepEqual(errors, []);
  assert.deepEqual(read.goals[read.goals.length - 1], { id: 'signatures', template: 'signatures', scope: { services: ['Loans and contracts'] }, target: reach, from: '2026-12', owner: 'Legal office' });
  const now = new Date(sample.scan.startedAt);
  const inNode = measureGoals(sample.scan, { now, history: readHistory(sample.history), profile: sample.scan.profile, ...read }).goals.find((goal) => goal.id === 'signatures');
  const onPage = page.model().result.goals.find((goal) => goal.id === 'signatures');
  assert.deepEqual([onPage.open, onPage.closed, onPage.state, onPage.planEnd], [inNode.open, inNode.closed, inNode.state, inNode.planEnd]);
});

test('a goal is changed, removed and taken back', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#goals/long/edit' });
  page.set('#goal-name', 'Loan files stay closed');
  page.set('#target-year', '2029');
  page.submit('[data-form="goal"]');
  await pause();
  assert.match(page.text('#main h1'), /Loan files stay closed/);
  page.click('[data-act="remove-goal"]');
  await pause();
  assert.ok(!page.state.strategy.goals.some((goal) => goal.id === 'long'));
  page.click('[data-act="undo"]');
  assert.equal(page.state.strategy.goals.findIndex((goal) => goal.id === 'long'), 4, 'it came back to another place');
});

test('without goals the page suggests them, and one press adds them all', LIVE, async (t) => {
  const page = await start(t, copy(scan));
  assert.match(page.text('#main h1'), /No goals yet/);
  const ideas = page.model().suggested.length;
  assert.ok(ideas > 2);
  page.click('[data-act="take-all"]');
  assert.equal(page.model().result.goals.length, ideas);
  assert.match(page.text('#main h1'), /goals are set/);
});

test('a service that no goal covers leads to the form with its name in it', LIVE, async (t) => {
  const bare = copy(sample.scan);
  bare.estate.goals = [];
  const page = await start(t, bare);
  page.click('[data-act="new-for"]');
  await pause();
  assert.deepEqual(copy(page.state.draft.scope), { services: ['Instant payments'] });
  assert.equal(page.find('[name="scope-services"][value="Instant payments"]').checked, true);
});

// ---------------------------------------------------------- the four stages

test('the inventory is there with its filter, its verdicts and its bars', LIVE, async (t) => {
  const page = await start(t, scan, { hash: '#discover/cryptography' });
  const rows = () => page.page.querySelectorAll('table.inventory tbody tr');
  assert.ok(rows().length >= 10, 'the inventory table is empty');
  assert.match(page.text('table.inventory'), /SHA-1/);
  for (const note of page.page.querySelectorAll('.asset-note')) assert.equal(note.previousElementSibling.className, 'asset-name', 'a note has no name beside it');
  assert.match(buildConsole(scan), /\.note\s*\{[^}]*display:\s*block/, 'the note is not on its own line');
  const fills = [...page.page.querySelectorAll('.inventory .risk b')];
  assert.ok(fills.length > 0 && fills.every((fill) => /width:\s*\d+%;\s*background:\s*#/.test(fill.getAttribute('style'))));
  assert.ok(new Set(fills.map((fill) => fill.getAttribute('style').split('background:')[1])).size > 1, 'every risk bar is the same colour');
  assert.equal(page.page.querySelectorAll('.inventory col').length, page.page.querySelectorAll('.inventory th').length);
  const words = [...page.page.querySelectorAll('.inventory td:nth-child(4) strong')];
  assert.ok(words.length && words.every((word) => word.textContent.trim() && word.className));

  const all = rows().length;
  page.set('#search', 'SHA-1');
  assert.ok(rows().length < all && rows().length >= 1, 'the filter did not narrow the inventory');
  assert.equal(page.find('#search').value, 'SHA-1');
  page.set('#search', 'no such thing');
  assert.match(page.text('#found'), /Nothing matches/);
});

test('the filter by system reaches every list', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#discover/findings' });
  const all = page.page.querySelectorAll('table.findings tbody tr').length;
  page.set('#system', 'branch-gateway');
  const rows = [...page.page.querySelectorAll('table.findings tbody tr')];
  assert.ok(rows.length > 0 && rows.length < all);
  assert.ok(rows.every((row) => row.textContent.includes('branch-gateway/')));
});

test('the years exposed move with the assumptions, and the field that moves stays in place', LIVE, async (t) => {
  const page = await start(t, scan, { hash: '#assess' });
  const before = page.model().risk('').peakRisk;
  const slider = page.find('#horizon');
  page.set('#horizon', '2045');
  assert.equal(page.text('#horizonOut'), '2045');
  assert.equal(page.find('#horizon'), slider, 'the slider was drawn again under the hand that moves it');
  assert.ok(page.model().risk('').peakRisk < before, 'pushing the horizon out must lower the peak risk');
  assert.match(page.text('#verdict'), /.{20}/);
  assert.ok(page.find('[data-chart="horizon"] svg'));
});

test('the scoring of the console is the scoring of the command line', LIVE, async (t) => {
  const page = await start(t, scan);
  const profile = { shelfLife: 10, migrationYears: 5, crqcYear: 2033, exposure: 'internet' };
  const inNode = scoreEstate(scan.assets, profile);
  const inBrowser = page.window.miftah.scoreEstate(scan.assets, profile);
  assert.equal(inBrowser.readiness, inNode.readiness);
  assert.equal(inBrowser.peakRisk, inNode.peakRisk);
  await page.go('assess/readiness');
  assert.equal(page.page.querySelectorAll('#figures .figure').length, 5);
});

test('every system stands against every policy, with the same count as the goals', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#assess/readiness' });
  const { result } = page.model();
  const cells = [...page.page.querySelectorAll('.matrix td.open')].reduce((sum, cell) => sum + Number(cell.textContent), 0);
  assert.equal(cells, result.violations.filter((one) => !one.carried).length);
  assert.equal(page.page.querySelectorAll('.matrix tbody tr').length, sample.scan.estate.systems.length);
});

test('the console judges by the Saudi standard as the command line does', LIVE, async (t) => {
  const page = await start(t, scan, { hash: '#assess/standard' });
  for (const level of NCS2.levels) {
    page.click(`[data-level="${level}"]`);
    const { counts, total, rows } = against(scan, level);
    assert.ok(page.text().includes(`does not accept ${counts.refused} of the ${total} things found`), level);
    assert.equal(page.page.querySelectorAll('.by-use tbody tr').length, rows.filter((row) => row.verdict !== 'accepted').length);
    assert.equal(page.find('.choice[aria-pressed="true"]').dataset.level, level);
  }
  page.click('[data-act="new-from"]');
  await pause();
  assert.equal(page.find('[name="template"][value="ncs2"]').checked, true);
  assert.equal(page.find('#draft-level').value, 'advanced');
  assert.match(page.text('.preview'), /violations open/);
});

test('another team changes the plan on the page as it does on the command line', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#remediate' });
  const now = new Date(sample.scan.startedAt);
  assert.equal(page.text('#teams'), '2');
  page.click('[data-act="teams"][data-by="1"]');
  assert.equal(page.text('#teams'), '3');
  const plan = buildPlan(sample.scan, { now, profile: sample.scan.profile, plan: { teams: 3 } });
  assert.equal(page.model().plan.end, plan.end);
  assert.equal(page.page.querySelectorAll('.bar-step').length, plan.packages.length);
  await page.go('remediate/tasks');
  assert.equal(page.page.querySelectorAll('table.tasks tbody tr').length, plan.packages.length);
  page.set('#task-goal', 'traffic');
  await pause();
  const rows = page.page.querySelectorAll('table.tasks tbody tr');
  assert.ok(rows.length && rows.length < plan.packages.length);
  await page.go('remediate/waves');
  assert.match(page.text(), /Fix what is broken today/);
  assert.match(await (async () => {
    await page.go('remediate/tasks');
    return page.saved('[data-act="csv"]');
  })(), /customer-portal/);
});

test('a policy that is switched off leaves the goals', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true }, hash: '#govern' });
  const before = page.model().result.open;
  page.set('#policy-key-exchange', false);
  assert.ok(page.model().result.open < before);
  assert.ok(!page.model().result.goals.find((goal) => goal.id === 'traffic').policies.includes('key-exchange'));
  page.set('#policy-key-exchange', true);
  assert.equal(page.model().result.open, before);
});

// ------------------------------------------------------- what is opened and saved

test('a file that is not a scan says so, also after a scan is open', LIVE, async (t) => {
  const page = await start(t, scan);
  await page.drop(['notes.txt', 'not json']);
  const error = page.find('#error');
  assert.match(error.textContent, /^notes\.txt is not a scan result\./);
  for (let box = error; box; box = box.parentElement) assert.ok(!box.hidden, 'the message sits in a hidden part of the page');
  await page.drop(['list.json', '[1, 2]']);
  assert.match(error.textContent, /^list\.json is not a scan result\. That does not look like/);
});

test('a history and goals can be dropped with the scan, in any order', LIVE, async (t) => {
  const bare = copy(sample.scan);
  const { goals } = bare.estate;
  bare.estate.goals = [];
  const page = await start(t);
  await page.drop(['history.json', historyText(readHistory(sample.history))], ['goals.json', JSON.stringify({ kind: 'goals', goals: goals.slice(0, 2) })], ['scan.json', JSON.stringify(bare)]);
  assert.equal(page.find('#error').hidden, true, page.find('#error').textContent);
  assert.equal(page.model().result.readings, 6);
  assert.equal(page.model().result.goals.length, 2);
  await page.drop(['bad.json', JSON.stringify({ kind: 'goals', goals: [{ template: 'traffic', target: '2028-01', scope: { services: ['Nobody'] } }] })]);
  assert.match(page.find('#error').textContent, /bad\.json do not fit this scan\. goal traffic, scope names the service Nobody/);
  assert.equal(page.model().result.goals.length, 2, 'the goals were lost to a file with a mistake');
});

test('what is saved opens again as it was', LIVE, async (t) => {
  const page = await start(t, copy(sample.scan), { options: { sample: true } });
  page.click('[data-act="take"]');
  const goals = page.model().result.goals.map((goal) => [goal.id, goal.closed, goal.total]);
  const report = await page.saved('#download');
  const history = await page.saved('#save-history');
  assert.equal(readHistory(history).readings.length, 6);
  const again = await start(t);
  await again.drop(['miftah-report.json', report]);
  assert.deepEqual(copy(again.model().result.goals.map((goal) => [goal.id, goal.closed, goal.total])), copy(goals));
});

test('the sample opens from the empty page and says that it is one', LIVE, async (t) => {
  const page = await start(t);
  assert.equal(page.find('#demo').hidden, true);
  page.click('#sample');
  assert.equal(page.find('#demo').hidden, false);
  assert.match(page.text('#demo'), /fictional/);
  assert.equal(page.model().result.goals.length, sample.scan.estate.goals.length);
});

test('names from a file are text on the page', LIVE, async (t) => {
  const bad = '<img src=x onerror=boom>';
  const own = copy(sample.scan);
  own.estate.organisation = bad;
  own.estate.services[0].name = bad;
  own.estate.services[0].why = bad;
  own.estate.goals = [{ id: 'x', template: 'traffic', name: bad, owner: bad, scope: { services: [bad] }, target: '2028-01' }];
  own.estate.exceptions[0].reason = bad;
  own.estate.systems.find((system) => system.name === 'payments-api').owner = bad;
  own.findings[0].title = bad;
  own.findings[0].file = `payments-api/${bad}`;
  const page = await start(t, own);
  for (const route of ['goals', 'goals/x', 'goals/x/edit', 'discover', 'discover/findings', 'assess', 'remediate', 'remediate/tasks', 'govern', 'govern/exceptions']) {
    await page.go(route);
    assert.equal(page.page.querySelectorAll('img').length, 0, route);
  }
});
