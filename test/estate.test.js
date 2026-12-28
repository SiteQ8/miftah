import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

import { parseKeystore, readKeystore, keystoreFindings, STORE_VARIABLE } from '../src/keystore.js';
import { parseEstate, estateFromPaths, scanEstate, summariseEstate } from '../src/estate.js';
import { BRIEF, asksOf, toBrief } from '../src/brief.js';
import { CONTROLS, corfRows } from '../src/corf.js';
import { assemble, toHtml } from '../src/report.js';
import { toRegister } from '../src/register.js';
import { buildCbom, validateCbom } from '../src/cbom.js';
import { createBaseline } from '../src/baseline.js';
import { scanTree } from '../src/scan.js';
import { arabic } from '../src/arabic.js';
import { DEFAULT_PROFILE } from '../src/risk.js';

const ROOT = path.join(import.meta.dirname, '..');
const BIN = path.join(ROOT, 'bin', 'miftah.js');
const SAMPLE = path.join(ROOT, 'examples', 'estate');
const NOW = new Date('2026-12-28T00:00:00Z');

const temp = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-estate-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const openssl = (...args) => execFileSync('openssl', args, { stdio: ['ignore', 'pipe', 'ignore'] });
const makeCertificate = (dir, bits = 2048) => {
  openssl('req', '-x509', '-newkey', `rsa:${bits}`, '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-subj', '/CN=store.example', '-days', '400');
  return new crypto.X509Certificate(fs.readFileSync(path.join(dir, 'c.pem'))).raw;
};

// --------------------------------------------------------------- keystores

// Writes the layout of a Java keystore by hand, so the test needs no Java.
function javaStore(magic, entries) {
  const int = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const word = (s) => { const b = Buffer.alloc(2); b.writeUInt16BE(Buffer.byteLength(s)); return Buffer.concat([b, Buffer.from(s)]); };
  const cert = (der) => Buffer.concat([word('X.509'), int(der.length), der]);
  const body = entries.map(({ tag, der, key = Buffer.from('sealed') }) => Buffer.concat([
    int(tag), word('alias'), Buffer.alloc(8),
    ...(tag === 1 ? [int(key.length), key, int(1), cert(der)] : tag === 2 ? [cert(der)] : [Buffer.from('aced0005', 'hex')])
  ]));
  return Buffer.concat([int(magic), int(2), int(entries.length), ...body, Buffer.alloc(20)]);
}

test('a Java keystore gives its certificates without a password', (t) => {
  const der = makeCertificate(temp(t));
  const store = parseKeystore(javaStore(0xfeedfeed, [{ tag: 1, der }, { tag: 2, der }]));
  assert.equal(store.format, 'JKS');
  assert.equal(store.privateKeys, 1);
  assert.equal(store.certificates.length, 2);
  assert.ok(store.certificates[0].equals(der));
  assert.equal(store.locked, false);
});

test('what follows a secret key in JCEKS is reported as not read', (t) => {
  const der = makeCertificate(temp(t));
  const store = parseKeystore(javaStore(0xcececece, [{ tag: 2, der }, { tag: 3 }, { tag: 2, der }]));
  assert.equal(store.certificates.length, 1);
  assert.equal(store.secretKeys, 1);
  assert.equal(store.locked, true);
  assert.match(store.reason, /^1 entries after a secret key/);
});

test('PKCS#12 opens with the right password and says so without it', (t) => {
  const dir = temp(t);
  const der = makeCertificate(dir);
  const make = (name, ...scheme) => {
    openssl('pkcs12', '-export', '-in', path.join(dir, 'c.pem'), '-inkey', path.join(dir, 'k.pem'), '-out', path.join(dir, name), '-passout', 'pass:right one', ...scheme);
    return path.join(dir, name);
  };
  const files = [
    [make('new.p12', '-certpbe', 'AES-256-CBC', '-keypbe', 'AES-256-CBC', '-macalg', 'sha256'), 'AES-256'],
    [make('old.pfx', '-certpbe', 'PBE-SHA1-3DES', '-keypbe', 'PBE-SHA1-3DES', '-macalg', 'sha1'), '3DES']
  ];
  for (const [file, name] of files) {
    const shut = readKeystore(file, []);
    assert.equal(shut.locked, true);
    assert.equal(shut.certificates.length, 0);
    assert.ok(shut.protection.some((item) => item.use === 'certificates' && item.name === name), `${file} does not say ${name}`);
    assert.equal(readKeystore(file, ['wrong']).locked, true);

    const open = readKeystore(file, ['wrong', 'right one']);
    assert.equal(open.locked, false, open.reason);
    assert.ok(open.certificates[0].equals(der));
    assert.equal(open.privateKeys, 1);
  }
  assert.ok(keystoreFindings(readKeystore(files[1][0], []), 'old.pfx').some((finding) => finding.rule === 'MFT-K011'));
  assert.ok(!keystoreFindings(readKeystore(files[0][0], ['right one']), 'new.p12').length, 'a sound store is not a finding');
});

test('a broken store never throws and never passes in silence', (t) => {
  const dir = temp(t);
  const der = makeCertificate(dir);
  const whole = javaStore(0xfeedfeed, [{ tag: 2, der }]);
  for (const raw of [Buffer.alloc(0), Buffer.from('not a store at all'), whole.subarray(0, 60), Buffer.from('3084ffffffff020103', 'hex'), crypto.randomBytes(400)]) {
    const file = path.join(dir, 'x.p12');
    fs.writeFileSync(file, raw);
    const store = readKeystore(file, []);
    assert.equal(store.locked, true);
    assert.ok(store.reason);
    assert.ok(keystoreFindings(store, 'x.p12').some((finding) => finding.rule === 'MFT-K012'));
  }
});

test('a scan reads keystores and DER, and honours the ignore file', (t) => {
  const dir = temp(t);
  const der = makeCertificate(dir);
  fs.rmSync(path.join(dir, 'k.pem'));
  fs.rmSync(path.join(dir, 'c.pem'));
  fs.writeFileSync(path.join(dir, 'a.jks'), javaStore(0xfeedfeed, [{ tag: 2, der }]));
  fs.writeFileSync(path.join(dir, 'b.der'), der);
  const scan = scanTree(dir);
  assert.deepEqual(scan.certificates.map((cert) => cert.source).sort(), ['a.jks', 'b.der']);
  assert.equal(scan.keystores.length, 1);
  assert.ok(!JSON.stringify(scan.keystores).includes('"type":"Buffer"'), 'the saved scan carries raw certificates');

  fs.writeFileSync(path.join(dir, '.miftahignore'), '*.jks\n*.der\n');
  assert.equal(scanTree(dir).certificates.length, 0);
});

test('the password comes from the environment', (t) => {
  const dir = temp(t);
  makeCertificate(dir);
  const file = path.join(dir, 's.p12');
  openssl('pkcs12', '-export', '-in', path.join(dir, 'c.pem'), '-inkey', path.join(dir, 'k.pem'), '-out', file, '-passout', 'pass:abc');
  const run = (env) => spawnSync(process.execPath, [BIN, 'cert', file], { encoding: 'utf8', env: { ...process.env, ...env } }).stdout;
  assert.match(run({ [STORE_VARIABLE]: 'abc' }), /store\.example/);
  assert.match(run({ [STORE_VARIABLE]: '' }), /unreadable/);
});

// --------------------------------------------------------------- the file

const parse = (value) => parseEstate(JSON.stringify(value), 'estate.json');

test('a mistake in the estate file stops the run and is named', () => {
  const wrong = [
    [{ systems: [] }, /at least one system/],
    [{ systems: [{ name: 'a', onwer: 'x' }] }, /unknown key onwer/],
    [{ systems: [{ name: 'a' }, { name: 'a' }] }, /there twice/],
    [{ systems: [{ name: 'a/b' }] }, /slash/],
    [{ systems: [{ path: '.' }] }, /no name/],
    [{ systems: [{ name: 'a', due: 'June 2028' }] }, /2028-06/],
    [{ systems: [{ name: 'a', due: '2028-13' }] }, /2028-06/],
    [{ systems: [{ name: 'a', endpoints: 'x:443' }] }, /list of texts/],
    [{ systems: [{ name: 'a', shelfLife: '10' }] }, /number from 0 to 100/],
    [{ systems: [{ name: 'a', exposure: 'public' }] }, /exposure/],
    [{ systems: [{ name: 'a', critical: 'yes' }] }, /true or false/],
    [{ profile: { horizon: 2033 }, systems: [{ name: 'a' }] }, /unknown key horizon/]
  ];
  for (const [value, message] of wrong) assert.throws(() => parse(value), message, JSON.stringify(value));
  assert.throws(() => parseEstate('{', 'estate.json'), /not valid JSON/);
});

test('two folders with one name stay two systems', () => {
  assert.deepEqual(estateFromPaths(['x/api', 'y/api', 'z/web.json']).systems, [
    { name: 'api', path: 'x/api' }, { name: 'api-2', path: 'y/api' }, { name: 'web', scan: 'z/web.json' }
  ]);
});

// --------------------------------------------------------------- the picture

const sample = async () => {
  const estate = parseEstate(fs.readFileSync(path.join(SAMPLE, 'estate.json'), 'utf8'));
  const scan = await scanEstate(estate, { base: SAMPLE });
  return { scan, summary: summariseEstate(scan, { ...DEFAULT_PROFILE, ...estate.profile }, NOW) };
};

test('the parts add up to the whole, and each item knows its system', async () => {
  const { scan } = await sample();
  let findings = 0;
  for (const name of ['payments-api', 'customer-portal', 'branch-gateway', 'records-archive']) {
    const own = scanTree(path.join(SAMPLE, name));
    findings += own.findings.length;
    assert.equal(scan.findings.filter((finding) => finding.system === name).length, own.findings.length);
  }
  assert.equal(scan.findings.length, findings);
  assert.ok(scan.findings.every((finding) => finding.file.startsWith(`${finding.system}/`)));
  assert.ok(validateCbom(buildCbom(scan)).valid);
  assert.ok(toHtml(assemble(scan, DEFAULT_PROFILE, NOW), 'ar').length > 1000);
});

test('each system is judged by its own years', async () => {
  const { summary } = await sample();
  const by = Object.fromEntries(summary.systems.map((system) => [system.name, system]));
  // The margin is the years of secrecy plus the migration, less what is left.
  const left = summary.mosca.yearsToHorizon;
  assert.equal(by['records-archive'].mosca.deficit, Number((25 + 3 - left).toFixed(2)));
  assert.equal(by['customer-portal'].mosca.deficit, Number((7 + 5 - left).toFixed(2)));
  assert.equal(summary.longest.name, 'records-archive');
  assert.equal(by['customer-portal'].steps.keys, true, 'its hybrid group was not seen');
  assert.equal(by['payments-api'].steps.keys, false);
});

test('a system that was not read is a gap and never a clean result', async () => {
  const { summary } = await sample();
  const missing = summary.systems.find((system) => system.name === 'card-switch');
  assert.deepEqual(missing.gaps, [{ kind: 'missing', detail: 'card-switch.json' }]);
  assert.equal(missing.readiness, null);
  assert.equal(missing.steps.seen, false);
  assert.ok(asksOf(summary).some((ask) => ask.key === 'gaps' && ask.names.includes('card-switch')));
  assert.match(toBrief(summary, 'en'), /not read/i);
});

test('a signature alone does not expose recorded traffic, and an exchange of keys does', async (t) => {
  const dir = temp(t);
  for (const [name, line] of [['signs', 'KeyPairGenerator.getInstance("Ed25519"); Signature.getInstance("SHA256withECDSA");'], ['agrees', 'KeyAgreement.getInstance("ECDH");']]) {
    fs.mkdirSync(path.join(dir, name));
    fs.writeFileSync(path.join(dir, name, 'A.java'), `class A { void a() throws Exception {\n    ${line}\n} }\n`);
  }
  const scan = await scanEstate(estateFromPaths([path.join(dir, 'signs'), path.join(dir, 'agrees')]));
  const { systems } = summariseEstate(scan, DEFAULT_PROFILE, NOW);
  const by = Object.fromEntries(systems.map((system) => [system.name, system.exposed]));
  assert.deepEqual(by, { agrees: true, signs: false });
});

test('an endpoint that does not answer is reported', async () => {
  const estate = parse({ systems: [{ name: 'down', endpoints: ['127.0.0.1:1'], ssh: ['127.0.0.1:1'] }] });
  const scan = await scanEstate(estate, { probe: { timeout: 500 } });
  const [system] = summariseEstate(scan, DEFAULT_PROFILE, NOW).systems;
  assert.deepEqual(system.gaps.map((gap) => gap.kind), ['endpoint', 'endpoint']);
});

test('one certificate in two systems is one certificate that is shared', async (t) => {
  const dir = temp(t);
  makeCertificate(dir);
  for (const name of ['a', 'b']) {
    fs.mkdirSync(path.join(dir, name));
    fs.copyFileSync(path.join(dir, 'c.pem'), path.join(dir, name, 'c.pem'));
  }
  const scan = await scanEstate(estateFromPaths([path.join(dir, 'a'), path.join(dir, 'b')]));
  const { certificates } = summariseEstate(scan, DEFAULT_PROFILE, NOW);
  assert.equal(certificates.total, 1);
  assert.equal(certificates.shared, 1);
});

test('the register takes the owner and the date from the estate file', async () => {
  const { scan } = await sample();
  const lines = toRegister(assemble(scan, DEFAULT_PROFILE, NOW), 'en').split('\r\n');
  const row = lines.find((line) => line.includes('3DES') && line.includes('payments-api'));
  for (const word of ['Payments team', 'Payment instructions', '2028-06']) assert.ok(row.includes(word), `${word} is missing: ${row}`);
});

test('a saved estate gives the same brief', async (t) => {
  const dir = temp(t);
  const saved = path.join(dir, 's.json');
  execFileSync(process.execPath, [BIN, 'estate', path.join(SAMPLE, 'estate.json'), '--json', saved, '--brief', path.join(dir, 'a.html'), '--quiet']);
  execFileSync(process.execPath, [BIN, 'brief', saved, '--out', path.join(dir, 'b.html'), '--quiet']);
  assert.equal(fs.readFileSync(path.join(dir, 'b.html'), 'utf8'), fs.readFileSync(path.join(dir, 'a.html'), 'utf8'));
});

test('an option that an estate cannot honour is refused', () => {
  const run = (...args) => spawnSync(process.execPath, [BIN, 'estate', path.join(SAMPLE, 'estate.json'), ...args], { encoding: 'utf8' });
  assert.equal(run('--baseline', 'x.json').status, 2);
  assert.equal(run('--endpoint', 'x:443').status, 2);
  assert.equal(run('--quiet', '--fail-on', 'high').status, 1);
});

// --------------------------------------------------------------- the brief

test('the brief escapes what the estate file says', async () => {
  const { summary } = await sample();
  const bad = '<img src=x onerror=1>$&';
  const text = JSON.parse(JSON.stringify(summary).replaceAll('branch-gateway', () => bad).replaceAll('Loan files', () => bad));
  for (const locale of ['en', 'ar']) {
    const html = toBrief(text, locale);
    assert.ok(!html.includes('<img'));
    assert.ok(!/[\u0001\u0002]/.test(html), 'a mark was left in the text');
    assert.ok(html.includes('$&amp;'), 'the name was changed on its way');
  }
});

test('the two languages of the brief hold the same words', async () => {
  const keys = (table, at = '') => Object.entries(table).flatMap(([key, value]) => (
    value && typeof value === 'object' && !Array.isArray(value) ? keys(value, `${at}${key}.`) : [`${at}${key}:${typeof value}`]
  ));
  assert.deepEqual(keys(BRIEF.ar), keys(BRIEF.en));

  const { summary } = await sample();
  const page = toBrief(summary, 'ar').replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, '\n');
  assert.doesNotMatch(page, /[\u064b-\u0652]|؛/);
  assert.doesNotMatch(page, /[\u0621-\u064a]\. ?[\u0621-\u064a]/, 'a full stop inside a sentence');
  for (const word of ['critical', 'not set', 'undefined', 'NaN', 'null']) assert.ok(!page.includes(word), `${word} stands in the Arabic brief`);
});

test('every control has its words, and none is called met', async () => {
  const { summary } = await sample();
  const rows = corfRows(summary);
  assert.equal(rows.length, CONTROLS.length);
  for (const locale of ['en', 'ar']) {
    for (const { key, state, numbers } of rows) {
      const [asks, gives] = BRIEF[locale].control[key];
      assert.ok(asks && gives(numbers));
      assert.doesNotMatch(gives(numbers), /undefined|NaN/);
      assert.ok(BRIEF[locale].state[state]);
    }
  }
  assert.doesNotMatch(toBrief(summary, 'en'), /compliant|complies|is met/i);
});

test('what a keystore says has its Arabic', () => {
  const stores = [
    { format: 'JKS', protection: [{ use: 'keys', name: 'SHA-1', algorithm: 'SHA-1' }] },
    { format: 'JCEKS', protection: [{ use: 'keys', name: '3DES with MD5', algorithm: '3DES' }], locked: true, reason: '3 entries after a secret key could not be read' },
    ...['RC4', 'RC4 with a 40 bit key', '3DES', '3DES with two keys', 'RC2 with a 40 bit key'].map((name) => ({
      format: 'PKCS#12', protection: [{ use: 'certificates', name, algorithm: name.split(' ')[0] }], locked: true, reason: `its certificates are encrypted with ${name}, which this reader does not open`
    })),
    ...['its certificates are encrypted and no password was given', 'no password that was given opens it', 'part of it is encrypted to a certificate', 'the file is cut short', 'not a PKCS#12 file'].map((reason) => ({ format: null, protection: [], locked: true, reason }))
  ];
  for (const store of stores) {
    for (const finding of keystoreFindings({ certificates: [], privateKeys: 1, ...store }, 'x')) {
      for (const text of [finding.title, finding.advice, finding.detail]) assert.match(arabic(text) || '', /[\u0600-\u06ff]/, `no Arabic: ${text}`);
    }
  }
});

test('a reason stays with its entry when the baseline is written again', () => {
  const scan = { findings: [{ rule: 'A', file: 'a', title: 'a', severity: 'high' }] };
  const first = createBaseline(scan, { reason: 'replaced in June' });
  scan.findings.push({ rule: 'B', file: 'b', title: 'b', severity: 'high' });
  const second = createBaseline(scan, { reason: 'bought product', previous: first });
  assert.deepEqual(second.accepted.map((entry) => entry.reason), ['replaced in June', 'bought product']);
});
