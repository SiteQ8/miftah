import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { parseEstate, scanEstate } from '../src/estate.js';
import { POLICIES, POLICY_IDS, checkPolicies } from '../src/policies.js';
import { TEMPLATES, goalToFile, measureGoals, readGoals, suggestGoals, systemsIn, servicesOf } from '../src/goals.js';
import { emptyHistory, historyText, readHistory, readingOf, record } from '../src/history.js';
import { GOAL_WORDS, goalStory, goalsHeadline, goalWords, scopeText } from '../src/goal-words.js';
import { goalsToCsv, goalsToHtml } from '../src/pages.js';
import { choiceLines, goalLines, makePainter, suggestionLines } from '../src/terminal.js';
import { keySvg } from '../src/key.js';
import { bundle } from '../src/bundle.js';
import { opensTraffic } from '../src/summary.js';
import { scanText } from '../src/scan.js';
import { together } from '../src/text.js';

const ROOT = path.join(import.meta.dirname, '..');
const BIN = path.join(ROOT, 'bin', 'miftah.js');
const STRATEGY = path.join(ROOT, 'examples', 'strategy');
const day = (text) => new Date(`${text}T08:00:00Z`);

const finding = (system, algorithm, more = {}) => ({
  rule: 'MFT-A001', title: algorithm, severity: 'high', algorithm, file: `${system}/a.c`, line: 1, system, ...more
});
const BROKEN = { classical: 'broken', quantum: 'broken', rule: 'MFT-C001' };
const OPENS = { classical: 'strong', quantum: 'broken', rule: 'MFT-A003' };
const SIGNS = { classical: 'strong', quantum: 'broken', rule: 'MFT-A002' };

// An estate with no files behind it, so each test says all that matters to it
function estate(systems, findings = [], more = {}) {
  const { at = '2027-01-10', certificates = [], keystores = [], ...rest } = more;
  return {
    target: 'x', startedAt: day(at).toISOString(), findings, certificates, keystores, endpoints: [], sshEndpoints: [], assets: [],
    estate: {
      organisation: 'Test', profile: {}, plan: {}, services: [], goals: [], exceptions: [], policiesOff: [], ...rest,
      systems: systems.map((system) => ({ gaps: [], owner: 'A', data: 'B', shelfLife: 5, due: '2028-01', ...system }))
    }
  };
}
const cert = (name, validTo, quantum = 'broken') => ({ system: 'a', subject: `CN=${name}`, serialNumber: name, validTo, quantum, classical: 'strong', source: `a/${name}.crt`, publicKey: { name: 'RSA-2048' } });
const cells = (scan, options = {}) => Object.fromEntries(checkPolicies(scan, { now: new Date(scan.startedAt), ...options }).map((system) => [system.name, system.cells]));
const items = (cell) => cell.violations.map((one) => one.item);
const readingFrom = (scan) => readingOf(checkPolicies(scan, { now: new Date(scan.startedAt) }), { at: scan.startedAt });
const historyOf = (...scans) => scans.reduce((history, scan) => record(history, readingFrom(scan)), emptyHistory());
const measure = (scan, options = {}) => measureGoals(scan, { now: new Date(scan.startedAt), ...options });
const GOAL = { id: 'traffic', template: 'traffic', scope: {}, target: '2027-12' };

async function strategy() {
  const read = parseEstate(fs.readFileSync(path.join(STRATEGY, 'estate.json'), 'utf8'));
  const scan = await scanEstate(read, { base: STRATEGY });
  scan.startedAt = day('2026-12-20').toISOString();
  const history = readHistory(fs.readFileSync(path.join(STRATEGY, 'history.json'), 'utf8'));
  return { scan, history, profile: read.profile, result: measure(scan, { history, profile: read.profile }) };
}

// ------------------------------------------------------------- the policies

test('each open item goes against the policy that is about it', () => {
  const { a } = cells(estate([{ name: 'a', shelfLife: 12 }], [
    finding('a', '3DES', BROKEN),
    finding('a', null, { rule: 'MFT-T001', protocol: 'tls', classical: 'broken', quantum: 'unknown' }),
    finding('a', null, { rule: 'MFT-T002', title: 'Certificate verification disabled', classical: 'broken', quantum: 'unknown', line: 4 }),
    finding('a', null, { rule: 'MFT-K001', materialType: 'secret-key', classical: 'broken', quantum: 'unknown' }),
    finding('a', 'ECDH', OPENS),
    finding('a', 'ECDSA', SIGNS),
    finding('a', 'AES-128', { rule: 'MFT-C007', classical: 'strong', quantum: 'weakened' })
  ]));
  assert.deepEqual(items(a.weak), ['3DES']);
  assert.equal(items(a.tls).length, 2);
  assert.deepEqual(items(a.secrets), ['secret-key']);
  assert.deepEqual(items(a['key-exchange']), ['ECDH']);
  assert.deepEqual(items(a.signatures), ['ECDSA']);
  assert.deepEqual(items(a['stored-data']), ['AES-128']);
});

test('256 bit keys are asked only for data that stays secret for ten years', () => {
  const found = [finding('a', 'AES-128', { rule: 'MFT-C007', classical: 'strong', quantum: 'weakened' })];
  assert.equal(cells(estate([{ name: 'a', shelfLife: 9 }], found)).a['stored-data'].applies, false);
  assert.equal(cells(estate([{ name: 'a', shelfLife: 10 }], found)).a['stored-data'].violations.length, 1);
});

test('what nobody has written down is a violation for each fact, and a folder is asked for none', () => {
  const scan = estate([{ name: 'a', owner: '', data: '', shelfLife: undefined, due: undefined, supplier: 'Maker' }]);
  const { a } = cells(scan);
  assert.deepEqual(items(a.owners), ['owner', 'data', 'secrecy']);
  assert.deepEqual(items(a.dates), ['none']);
  assert.deepEqual(items(a.suppliers), ['Maker']);
  scan.estate.organisation = '';
  assert.equal(cells(scan).a.owners.applies, false);
  assert.equal(cells(estate([{ name: 'a', due: '2033-02' }])).a.dates.violations[0].item, 'late');
});

test('a system that nobody read is not judged, and its missing file is', () => {
  const { a } = cells(estate([{ name: 'a', gaps: [{ kind: 'missing', detail: 'a.json' }] }]));
  assert.equal(a.weak.known, false);
  assert.equal(a.owners.known, true);
  assert.deepEqual(items(a.inventory), ['missing|a.json']);
});

test('certificates are asked to renew in time and to end before the assumed year', () => {
  const { a } = cells(estate([{ name: 'a' }], [], { certificates: [cert('soon', '2027-02-01'), cert('long', '2034-01-01'), cert('safe', '2040-01-01', 'resistant'), cert('fine', '2028-01-01')] }));
  assert.deepEqual(a.renewal.violations.map((one) => one.name), ['soon']);
  assert.deepEqual(a.certificates.violations.map((one) => one.name), ['long']);
});

test('RSA that only signs is no key exchange', () => {
  const rsa = (evidence, more = {}) => opensTraffic({ rule: 'MFT-A001', algorithm: 'RSA', quantum: 'broken', evidence, ...more });
  assert.equal(rsa('ssl_ciphers ECDHE-RSA-AES256-GCM-SHA384;'), false);
  assert.equal(rsa('ssl_ciphers ECDHE-RSA-AES256-GCM-SHA384:RSA-AES128;'), true);
  assert.equal(rsa('HostKeyAlgorithms rsa-sha2-512'), false);
  assert.equal(rsa('key_wrapping: RSA-OAEP'), true);
  assert.equal(rsa('rsa.generate_private_key()', { use: 'signature' }), false);
  const use = (text) => scanText(text, 'a.py').find((one) => one.algorithm === 'RSA').use;
  assert.equal(use('key = rsa.generate_private_key(65537, 3072)\nkey.sign(data, padding.PSS(m, 32), h)'), 'signature');
  assert.equal(use('key = rsa.generate_private_key(65537, 3072)\nkey.public_key().encrypt(data, padding.OAEP(m))'), undefined);
});

test('a call to a crypto interface is a use, also with others on the lines around it', () => {
  const found = scanText('KeyPairGenerator.getInstance("RSA");\nKeyAgreement.getInstance("ECDH");\nCipher.getInstance("DESede/CBC/PKCS5Padding");', 'A.java');
  assert.ok(found.length >= 3);
  assert.ok(found.every((one) => !one.context), 'three calls in three lines were taken for a list');
});

test('every policy says who asks for it, with a link', () => {
  for (const policy of POLICIES) {
    assert.ok(policy.refs.length, policy.id);
    for (const ref of policy.refs) assert.match(ref.url, /^https:\/\//);
  }
});

// --------------------------------------------------------- what is written

test('a mistake in the goals is named, and nothing is passed over', () => {
  const systems = [{ name: 'a' }];
  const say = (raw) => {
    const errors = [];
    readGoals(raw, systems, errors);
    return errors.join('\n');
  };
  assert.equal(say({ services: [{ name: 'Pay', value: 'high', systems: ['a'] }], goals: [{ template: 'traffic', scope: { services: ['Pay'] }, target: '2028-01' }] }), '');
  assert.match(say({ goals: [{ template: 'trafic', target: '2028-01' }] }), /template has to be one of/);
  assert.match(say({ goals: [{ template: 'traffic', target: '2028' }] }), /target has to be a month/);
  assert.match(say({ goals: [{ template: 'traffic', target: '2028-01', scope: { services: ['Pay'] } }] }), /names the service Pay, which is not in the file/);
  assert.match(say({ goals: [{ template: 'traffic', target: '2028-01', scope: { system: ['a'] } }] }), /unknown key system/);
  assert.match(say({ goals: [{ target: '2028-01' }] }), /needs a template or a list of policies/);
  assert.match(say({ goals: [{ policies: ['speed'], target: '2028-01' }] }), /names the policy speed/);
  assert.match(say({ services: [{ name: 'Pay', systems: ['b'] }] }), /names the system b/);
  assert.match(say({ exceptions: [{ policy: 'weak', system: 'a', reason: 'later' }] }), /until has to be a month/);
  assert.match(say({ exceptions: [{ policy: 'weak', system: 'a', until: '2028-01' }] }), /reason has to say why/);
  assert.match(say({ policiesOff: ['x'] }), /policiesOff names x/);
  assert.throws(() => parseEstate(JSON.stringify({ systems, goals: [{ template: 'traffic' }] })), /target has to be a month/);
});

test('two goals of one template get two names of their own', () => {
  const { goals } = readGoals({ goals: [{ template: 'traffic', target: '2028-01' }, { template: 'traffic', target: '2029-01' }] }, [{ name: 'a' }]);
  assert.deepEqual(goals.map((goal) => goal.id), ['traffic', 'traffic-2']);
  assert.deepEqual(goals[0].scope, { value: ['high'] });
});

test('a goal goes to a file and comes back the same', () => {
  const [goal] = readGoals({ goals: [{ template: 'long', scope: { shelfLife: 12 }, target: '2028-01', owner: 'Data office' }] }, [{ name: 'a' }]).goals;
  assert.deepEqual(readGoals({ goals: [goalToFile(goal)] }, [{ name: 'a' }]).goals[0], goal);
});

test('a scope names systems and services, and the rest of it narrows them', () => {
  const systems = [
    { name: 'a', critical: true, exposure: 'internet', shelfLife: 5, supplier: '' }, { name: 'b', exposure: 'internal', shelfLife: 20, supplier: 'Maker' },
    { name: 'c', exposure: 'internet', shelfLife: 20, supplier: '' }
  ];
  const services = servicesOf([{ name: 'Pay', value: 'high', systems: ['a', 'b'] }, { name: 'Rest', value: 'low', systems: ['b', 'c'] }], systems);
  const names = (scope) => systemsIn(scope, systems, services).map((system) => system.name).join('');
  assert.equal(names({}), 'abc');
  assert.equal(names({ services: ['Pay'] }), 'ab');
  assert.equal(names({ services: ['Pay'], systems: ['c'], exposure: ['internet'] }), 'ac');
  assert.equal(names({ value: ['high'] }), 'ab', 'a system has the value of its best service');
  assert.equal(names({ shelfLife: 20 }), 'bc');
  assert.equal(names({ critical: true }), 'a');
  assert.equal(names({ supplier: true }), 'b');
  assert.equal(names({ services: [] }), '');
});

// ------------------------------------------------------------- the measure

const TWO = [finding('a', 'ECDH', OPENS), finding('a', 'DH', { ...OPENS, rule: 'MFT-A004', line: 2 })];

test('a goal is measured by what was open and is not there any more', () => {
  const history = historyOf(estate([{ name: 'a' }], TWO, { at: '2027-01-10' }));
  const { goals: [goal] } = measure(estate([{ name: 'a' }], [TWO[1]], { at: '2027-03-10', goals: [GOAL] }), { history });
  assert.deepEqual([goal.first, goal.closed, goal.open, goal.total, goal.share], [2, 1, 1, 2, 50]);
  assert.deepEqual(goal.points.map((point) => point.open), [2, 1]);
  assert.equal(goal.resolved[0].name, 'ECDH');
});

test('what is found later joins the total and is not a step back in the count of what is done', () => {
  const history = historyOf(estate([{ name: 'a' }], [TWO[0]], { at: '2027-01-10' }));
  const { goals: [goal] } = measure(estate([{ name: 'a' }], [TWO[1]], { at: '2027-03-10', goals: [GOAL] }), { history });
  assert.deepEqual([goal.first, goal.found, goal.closed, goal.open], [1, 1, 1, 1]);
});

test('a system that could not be read this time closes nothing', () => {
  const history = historyOf(estate([{ name: 'a' }], TWO, { at: '2027-01-10' }));
  const gone = estate([{ name: 'a', gaps: [{ kind: 'missing', detail: 'a' }] }], [], { at: '2027-03-10', goals: [GOAL] });
  const { goals: [goal] } = measure(gone, { history });
  assert.equal(goal.open, 2);
  assert.equal(goal.closed, 0);
  assert.ok(goal.violations.every((one) => one.carried && one.name), 'what is carried on lost its name');
});

test('what the estate file says closes without a reading', () => {
  const goals = [{ id: 'know', template: 'know', scope: {}, target: '2027-12' }];
  const gap = { gaps: [{ kind: 'missing', detail: 'a' }] };
  const history = historyOf(estate([{ name: 'a', owner: '', ...gap }], [], { at: '2027-01-10' }));
  const { goals: [goal] } = measure(estate([{ name: 'a', ...gap }], [], { at: '2027-03-10', goals }), { history });
  assert.deepEqual([goal.closed, goal.open], [1, 1]);
});

test('each state of a goal is what it says', () => {
  const state = (now, findings, { before = TWO, target = '2027-12', systems = [{ name: 'a' }] } = {}) => {
    const history = historyOf(estate(systems, before, { at: '2027-01-10' }));
    return measure(estate(systems, findings, { at: now, goals: [{ ...GOAL, target }] }), { history }).goals[0].state;
  };
  assert.equal(state('2027-01-20', TWO), 'started');
  assert.equal(state('2027-04-10', TWO), 'on-track', 'nothing is due in the first quarter of the way');
  assert.equal(state('2027-04-10', [TWO[1]]), 'on-track');
  assert.equal(state('2027-09-10', [TWO[1]]), 'behind');
  assert.equal(state('2027-08-10', TWO), 'behind');
  assert.equal(state('2028-01-02', [TWO[1]]), 'late');
  assert.equal(state('2027-06-10', []), 'done');
  const unread = [{ name: 'a' }, { name: 'b', gaps: [{ kind: 'missing', detail: 'b' }] }];
  assert.equal(state('2027-06-10', [], { systems: unread }), 'blind');
  const [none] = measure(estate([{ name: 'a' }], TWO, { goals: [{ ...GOAL, scope: { critical: true } }] })).goals;
  assert.equal(none.state, 'empty');
  assert.deepEqual([none.met, ...none.rows.map((row) => row.cut)], [0, ...none.rows.map(() => 0)], 'a goal that covers nothing is drawn as a finished key');
});

test('a goal is behind exactly when its pace ends after its target', () => {
  const many = Array.from({ length: 12 }, (_, index) => finding('a', 'ECDH', { ...OPENS, bits: 200 + index, line: index + 1 }));
  for (let closed = 1; closed < 12; closed += 1) {
    for (const month of ['2027-03', '2027-06', '2027-10']) {
      const history = historyOf(estate([{ name: 'a' }], many, { at: '2027-01-10' }));
      const { goals: [goal] } = measure(estate([{ name: 'a' }], many.slice(closed), { at: `${month}-15`, goals: [GOAL] }), { history });
      if (goal.state === 'behind') assert.ok(goal.finish >= goal.target, `${closed} in ${month}: ${goal.finish}`);
      else assert.ok(goal.state === 'on-track' && goal.finish <= goal.target, `${closed} in ${month}: ${goal.state} ${goal.finish}`);
    }
  }
});

test('an exception sets one thing aside until its month, and then it counts again', () => {
  const exceptions = [{ policy: 'key-exchange', system: 'a', item: 'ECDH', until: '2027-06', reason: 'Replaced in summer' }];
  const at = (now) => measure(estate([{ name: 'a' }], TWO, { at: now, goals: [GOAL], exceptions }));
  const [before] = at('2027-06-30').goals;
  assert.deepEqual([before.open, before.waived, before.total], [1, 1, 1]);
  assert.equal(before.exceptions[0].reason, 'Replaced in summer');
  const after = at('2027-07-01');
  assert.deepEqual([after.goals[0].open, after.goals[0].waived], [2, 0]);
  assert.equal(after.exceptions[0].active, false);
  const whole = measure(estate([{ name: 'a' }], TWO, { goals: [GOAL], exceptions: [{ ...exceptions[0], item: undefined }] }));
  assert.equal(whole.goals[0].open, 0);
});

test('a policy that is off counts nowhere', () => {
  const result = measure(estate([{ name: 'a' }], TWO, { goals: [GOAL], policiesOff: ['key-exchange'] }));
  assert.deepEqual(result.goals[0].policies, ['tls']);
  assert.equal(result.open, 0);
  assert.equal(result.policies.find((policy) => policy.id === 'key-exchange').on, false);
});

test('a goal that began later is measured from its own month', () => {
  const history = historyOf(estate([{ name: 'a' }], [...TWO, finding('a', 'X448', { ...OPENS, line: 3 })], { at: '2027-01-10' }), estate([{ name: 'a' }], TWO, { at: '2027-05-10' }));
  const { goals: [goal] } = measure(estate([{ name: 'a' }], [TWO[1]], { at: '2027-08-10', goals: [{ ...GOAL, from: '2027-05' }] }), { history });
  assert.deepEqual([goal.first, goal.closed], [2, 1]);
  assert.equal(goal.from, '2027-05-10');
});

test('a goal that is set today is not behind because of the scans before it', () => {
  const history = historyOf(estate([{ name: 'a' }], TWO, { at: '2026-01-10' }), estate([{ name: 'a' }], TWO, { at: '2027-01-02' }));
  const now = estate([{ name: 'a' }], TWO, { at: '2027-01-20' });
  const [idea] = suggestGoals(now, { now: day('2027-01-20') }).filter((goal) => goal.template === 'traffic');
  assert.equal(idea.from, '2027-01');
  const { goals: [fresh, old] } = measure(now, { history, goals: [{ ...idea, target: '2027-06' }, { ...idea, id: 'old', from: undefined, target: '2027-06' }] });
  assert.deepEqual([fresh.state, fresh.from], ['started', '2027-01-02']);
  assert.equal(old.state, 'behind');
});

test('the services come in the order that a person can follow', async () => {
  const { result } = await strategy();
  const order = ['high', 'medium', 'low'];
  for (let i = 1; i < result.services.length; i += 1) {
    const [a, b] = [result.services[i - 1], result.services[i]];
    assert.ok(order.indexOf(a.value) < order.indexOf(b.value) || (a.value === b.value && a.exposed >= b.exposed), `${a.name} before ${b.name}`);
  }
  for (const service of result.services) assert.ok(service.covered <= service.open);
});

test('the goals, the plan and the whole estate count the same things', async () => {
  const { result } = await strategy();
  assert.equal(result.total, result.closed + result.open);
  assert.equal(result.open, result.violations.length);
  assert.equal(result.loose, result.violations.filter((one) => !one.goals.length).length);
  assert.equal(result.points[result.points.length - 1].open.total, result.open);
  for (const goal of result.goals) {
    assert.equal(goal.total, goal.closed + goal.open, goal.id);
    assert.equal(goal.points[goal.points.length - 1].open, goal.open, goal.id);
    for (const one of goal.violations) assert.ok(goal.systems.includes(one.system) && goal.policies.includes(one.policy));
  }
});

test('the level of the Saudi standard is part of the question, and another level is another one', () => {
  const at = (now, level) => {
    const scan = estate([{ name: 'a' }], [finding('a', '3DES', BROKEN)], { at: now, goals: [{ id: 'ncs2', template: 'ncs2', scope: {}, target: '2028-01' }] });
    return { scan, checks: checkPolicies(scan, { level, now: new Date(scan.startedAt) }) };
  };
  const first = at('2027-01-10', 'moderate');
  const history = record(emptyHistory(), readingOf(first.checks, { at: first.scan.startedAt, level: 'moderate' }));
  const later = at('2027-04-10', 'advanced');
  const { goals: [goal] } = measure(later.scan, { history, level: 'advanced' });
  assert.equal(goal.closed, 0, 'what another level refused counted as resolved');
  assert.ok(goal.open >= 1);
});

// ------------------------------------------------------------- the history

test('the history keeps one reading a day and thins out what is old', () => {
  let history = emptyHistory();
  for (let week = 0; week < 60; week += 1) {
    const at = new Date(day('2026-01-04').getTime() + week * 7 * 86400000).toISOString().slice(0, 10);
    history = record(history, readingFrom(estate([{ name: 'a' }], TWO, { at })));
  }
  history = record(history, readingFrom(estate([{ name: 'a' }], [], { at: history.readings[history.readings.length - 1].at })));
  const { readings } = history;
  assert.equal(readings[0].at, '2026-01-04', 'the first reading is what everything is measured from');
  assert.deepEqual(readings[readings.length - 1].systems.a.open, []);
  assert.ok(readings.length < 30, `${readings.length} readings`);
  const months = readings.slice(1, -14).map((one) => one.at.slice(0, 7));
  assert.equal(new Set(months).size, months.length, 'an old month is there twice');
});

test('the history reads back as it was written, with one line for each system and no code', async () => {
  const { scan } = await strategy();
  const text = historyText(historyOf(scan));
  assert.deepEqual(historyText(readHistory(text)), text);
  assert.equal(text.split('\n').filter((line) => line.includes('"full"')).length, scan.estate.systems.length);
  assert.ok(!text.includes('generate_private_key') && !text.includes('.py'));
  assert.throws(() => readHistory('{"kind":"goals"}', 'x.json'), /x\.json is not a history/);
  assert.throws(() => readHistory('{"kind":"history","readings":[{"at":"2027-01-10","systems":{"a":{}}}]}', 'x.json'), /not complete: 2027-01-10/);
});

test('what appeared since the reading before is told, and a new system is not news', () => {
  const history = historyOf(estate([{ name: 'a' }], [TWO[0]], { at: '2027-01-10' }));
  const result = measure(estate([{ name: 'a' }, { name: 'b' }], [...TWO, finding('b', 'ECDH', OPENS)], { at: '2027-02-10' }), { history });
  assert.equal(result.fresh, 1);
});

// --------------------------------------------------------- the suggestions

test('the goals that are suggested can be kept, and none is there twice', async () => {
  const { scan, profile } = await strategy();
  const now = new Date(scan.startedAt);
  const all = suggestGoals(scan, { profile, now, goals: [] });
  assert.ok(all.length >= 5);
  for (const goal of all) {
    assert.match(goal.target, /^\d{4}-\d{2}$/);
    assert.ok(goal.violations > 0);
    assert.ok(goal.late || goal.reach <= goal.target, `${goal.id} asks for more than the plan reaches`);
  }
  assert.equal(new Set(all.map((goal) => goal.id)).size, all.length);
  const errors = [];
  readGoals({ goals: all.map(goalToFile) }, scan.estate.systems, errors);
  assert.deepEqual(errors, []);
  const left = suggestGoals(scan, { profile, now });
  assert.ok(left.every((goal) => !scan.estate.goals.some((one) => one.template === goal.template)));
  assert.deepEqual(suggestGoals(estate([{ name: 'a' }]), { now }), []);
});

test('a goal and its suggestion agree on what is open', async () => {
  const { scan, profile } = await strategy();
  const now = new Date(scan.startedAt);
  const all = suggestGoals(scan, { profile, now, goals: [] });
  const { goals } = measure(scan, { profile, goals: all });
  for (const goal of goals) {
    const idea = all.find((one) => one.id === goal.id);
    assert.equal(goal.open + goal.waived, idea.violations, goal.id);
  }
});

// --------------------------------------------------------------- the words

const leaves = (value, at = '') => (typeof value === 'object' && !Array.isArray(value) ? Object.entries(value).flatMap(([key, one]) => leaves(one, `${at}.${key}`)) : [[at, value]]);

test('both languages say the same things', () => {
  assert.deepEqual(leaves(GOAL_WORDS.ar).map(([at]) => at), leaves(GOAL_WORDS.en).map(([at]) => at));
  for (const locale of ['en', 'ar']) {
    const text = goalWords(locale);
    for (const id of POLICY_IDS) assert.equal(text.policy[id].length, 3, id);
    for (const template of TEMPLATES) assert.equal(text.template[template.id].length, 2, template.id);
  }
});

test('the Arabic is written as Arabic is', () => {
  const texts = leaves(GOAL_WORDS.ar).flatMap(([at, value]) => [].concat(value).filter((one) => typeof one === 'string').map((one) => [at, one]));
  for (const [at, text] of texts) {
    assert.doesNotMatch(text, /[\u064b-\u0652]/, `${at} has marks over its letters`);
    assert.doesNotMatch(text, /\.\s+\S/, `${at} has a full stop in the middle`);
  }
  assert.equal(together(['واحد.', 'اثنان.'], 'ar'), 'واحد، واثنان.');
  assert.equal(together(['One.', 'Two.'], 'en'), 'One. Two.');
});

test('a noun follows its number in both languages', () => {
  const { count } = goalWords('ar');
  assert.deepEqual([1, 2, 3, 11, 100].map(count.goals), ['هدف واحد', 'هدفان', '3 أهداف', '11 هدفا', '100 هدف']);
  assert.deepEqual([1, 2].map(goalWords('en').count.policies), ['1 policy', '2 policies']);
});

test('the headline claims no more than is true', () => {
  const text = goalWords('en');
  const say = (...states) => goalsHeadline({ goals: states.map((state) => ({ state })) }, text);
  assert.equal(say(), 'No goals yet');
  assert.equal(say('done', 'behind', 'late'), '2 of 3 goals are behind');
  assert.equal(say('done', 'on-track'), '1 of 2 goals is done, and the rest is on track');
  assert.equal(say('done', 'started'), '1 of 2 goals is done');
  assert.equal(say('started', 'started'), '2 goals are set, and a month of scans shows their pace');
  assert.equal(say('blind', 'on-track'), 'None of the 2 goals is done yet');
  assert.equal(say('done'), 'The goal is done');
});

test('a scope is told in words', () => {
  assert.equal(scopeText({}, goalWords('en')), 'All systems');
  assert.equal(scopeText({ value: ['high', 'medium'], exposure: ['internet'] }, goalWords('en')), 'High and medium value services, Systems reached from the internet');
  assert.equal(scopeText({ value: ['high'] }, goalWords('ar')), 'الخدمات ذات القيمة العالية');
  assert.equal(scopeText({ services: ['Pay', 'Cards'] }, goalWords('en')), 'Pay and Cards');
});

// ---------------------------------------------------------------- the pages

test('the page of the goals is complete in both languages', async () => {
  const { result } = await strategy();
  for (const locale of ['en', 'ar']) {
    const html = goalsToHtml(result, locale);
    assert.doesNotMatch(html, /undefined|NaN|\[object|null</);
    assert.equal((html.match(/<svg class="key/g) || []).length, result.goals.length * 2);
    assert.match(html, new RegExp(`<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">`));
    if (locale === 'ar') {
      const text = html.replace(/<style>[\s\S]*?<\/style>|<bdi[\s\S]*?<\/bdi>|<code[\s\S]*?<\/code>|<title>.*?<\/title>/g, ' ').replace(/<[^>]*>/g, ' ');
      assert.doesNotMatch(text, /\b[a-z]{3,} [a-z]{3,}\b/, 'English is left in the Arabic page');
    }
  }
});

test('a date is told in words on a page and stays a date in a table', () => {
  const goals = [{ id: 'certificates', template: 'certificates', scope: {}, target: '2027-12' }];
  const result = measure(estate([{ name: 'a' }], [], { certificates: [cert('soon', '2027-02-01')], goals }));
  assert.match(goalsToHtml(result), /1 February 2027/);
  assert.match(goalsToHtml(result, 'ar'), /1 فبراير 2027/);
  assert.match(goalsToCsv(result), /2027-02-01/);
});

test('names from the file are text in the page and in the table', () => {
  const services = [{ name: '<b>Pay</b>', value: 'high', why: '"now"', owner: '', systems: ['a'] }];
  const result = measure(estate([{ name: 'a' }], TWO, { services, goals: [{ ...GOAL, name: '=1+1<i>', owner: '<u>' }] }));
  const html = goalsToHtml(result);
  for (const raw of ['<b>Pay', '=1+1<i>', '<u>']) assert.ok(!html.includes(raw), `${raw} is markup in the page`);
  assert.ok(html.includes('&lt;b&gt;Pay&lt;/b&gt;') && html.includes('=1+1&lt;i&gt;'));
  assert.match(goalsToCsv(result), /'=1\+1<i>/);
});

test('the terminal tells the goals in both languages', async () => {
  const { scan, result } = await strategy();
  const paint = makePainter(false);
  assert.match(goalLines(result, 'en', paint), /2 of 6 goals are behind/);
  assert.match(goalLines(result, 'ar', paint), /تأخر هدفان من أصل 6/);
  for (const locale of ['en', 'ar']) {
    const all = goalLines(result, locale, paint) + suggestionLines(suggestGoals(scan, { now: new Date(scan.startedAt) }), locale, paint, 'miftah goals x') + choiceLines(locale, paint);
    assert.doesNotMatch(all, /undefined|NaN|\[object/);
  }
});

test('the story of a goal names its dates', () => {
  const text = goalWords('en');
  const said = goalStory({ state: 'behind', finish: '2029-03', target: '2028-01', open: 3, blind: [], planEnd: '2028-04', planLate: true, stuck: ['a'] }, text, { when: (month) => month, names: (list) => list.join() });
  const early = goalStory({ state: 'on-track', finish: null, due: '2027-05', target: '2028-01', open: 3, blind: [], planEnd: null, stuck: [] }, text, { when: (month) => month, names: (list) => list.join() });
  assert.deepEqual(early, ['Nothing is resolved yet, and the first one is due by 2027-05.']);
  assert.deepEqual(said, ['At the pace so far it ends in 2029-03, and the target is 2028-01.', 'The plan needs until 2028-04, which is after the target.', 'a cannot move yet, so the plan does not close it.']);
});

test('a key is finished when every cut is, and it turns around in Arabic', () => {
  assert.match(keySvg([1, 1]), /key-done/);
  assert.doesNotMatch(keySvg([1, 0.99]), /key-done/);
  assert.doesNotMatch(keySvg([]), /key-done/);
  assert.match(keySvg([1], { rtl: true }), /matrix\(-1 0 0 1/);
  assert.match(keySvg([1], { label: '1 of 1' }), /role="img" aria-label="1 of 1"/);
  assert.doesNotMatch(keySvg([0.2, 0.4, 0.6, 1, 0, 0.1, 0.7, 0.9]), /NaN/);
});

// ---------------------------------------------------------- the command line

const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', env: { ...process.env, MIFTAH_LANG: '' } });

test('goals are suggested, written, read back and gated', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-goals-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(ROOT, 'examples', 'estate', 'estate.json');
  const goals = path.join(dir, 'goals.json');
  const first = run('goals', file, '--write', goals);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /No goals yet[\s\S]*Goals that this scan suggests/);
  assert.equal(JSON.parse(fs.readFileSync(goals, 'utf8')).kind, 'goals');
  const second = run('goals', file, '--goals', goals, '--html', path.join(dir, 'g.html'), '--csv', path.join(dir, 'g.csv'), '--json', path.join(dir, 'g.json'), '--fail-on', 'behind');
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /goals are set/);
  assert.ok(JSON.parse(fs.readFileSync(path.join(dir, 'g.json'), 'utf8')).goals.length > 3);
  fs.writeFileSync(goals, '{"kind":"goals","goals":[{"template":"traffic","target":"soon"}]}');
  assert.match(run('goals', file, '--goals', goals).stderr, /goals\.json needs fixing:\n {2}goal traffic: target has to be a month/);
});

test('govern adds to the history and stops the build for a late goal', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-govern-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'a'));
  fs.writeFileSync(path.join(dir, 'a', 'site.conf'), 'ssl_protocols TLSv1;\n');
  const estateFile = path.join(dir, 'estate.json');
  const set = (target) => fs.writeFileSync(estateFile, JSON.stringify({ organisation: 'Test', systems: [{ name: 'a', path: 'a' }], goals: [{ template: 'today', target }] }));
  set('2099-01');
  const first = run('govern', estateFile, '--fail-on', 'late');
  assert.equal(first.status, 0, first.stderr);
  const kept = path.join(dir, 'miftah-history.json');
  assert.equal(readHistory(fs.readFileSync(kept, 'utf8')).readings.length, 1);
  assert.match(first.stdout, /which now holds 1 scan\./);
  set('2020-01');
  assert.equal(run('govern', estateFile, '--fail-on', 'late').status, 1);
  assert.equal(readHistory(fs.readFileSync(kept, 'utf8')).readings.length, 1, 'the same day was added twice');
  assert.equal(run('goals', estateFile, '--fail-on', 'high').status, 2);
  assert.match(run('goals', estateFile, '--fail-on', 'high').stderr, /It takes late, behind, new/);
  assert.match(run('govern').stderr, /Give an estate file/);
  assert.match(run('govern', '--lang', 'ar').stderr, /اذكر ملف الأنظمة/);
  assert.match(run('goals', 'list').stdout, /key-exchange: Keys are exchanged/);
});

// ------------------------------------------------------------- the bundler

test('the bundle runs, and says so when it cannot', () => {
  const code = bundle(pathToFileURL(path.join(ROOT, 'src', 'goals.js')));
  assert.doesNotThrow(() => new Function(code)());
  assert.ok(!/^\s*(?:import|export)\b/m.test(code));
  assert.throws(() => bundle(pathToFileURL(path.join(ROOT, 'src', 'estate.js'))), /a page has no such module/);
});
