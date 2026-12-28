import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { scanTree, scanText } from '../src/scan.js';
import {
  fingerprint, createBaseline, applyBaseline, pruneBaseline,
  readBaseline, writeBaseline, BASELINE_VERSION
} from '../src/baseline.js';
import { buildSarif, validateSarif, SARIF_VERSION } from '../src/sarif.js';

const ROOT = path.join(import.meta.dirname, '..', 'examples', 'sample-estate');
const scan = scanTree(ROOT);

// --------------------------------------------------------------- baseline

test('a fingerprint survives the code moving down the file', () => {
  // A baseline that expires on every refactor teaches people to regenerate it
  // without reading the diff, which defeats the point of having one.
  const before = scanText("crypto.createHash('md5')", 'a.js')[0];
  const after = scanText("// a new comment\n// and another\ncrypto.createHash('md5')", 'a.js')[0];
  assert.notEqual(before.line, after.line);
  assert.equal(fingerprint(before), fingerprint(after));
});

test('a fingerprint changes when the finding really changes', () => {
  const weak = scanText('rsa.generate_private_key(key_size=1024)', 'a.py')
    .find((f) => f.rule === 'MFT-A001');
  const strong = scanText('rsa.generate_private_key(key_size=4096)', 'a.py')
    .find((f) => f.rule === 'MFT-A001');
  assert.notEqual(fingerprint(weak), fingerprint(strong));

  const moved = scanText("crypto.createHash('md5')", 'b.js')[0];
  const original = scanText("crypto.createHash('md5')", 'a.js')[0];
  assert.notEqual(fingerprint(moved), fingerprint(original), 'the same code in a new file is a new finding');
});

test('a baseline accepts everything present when it is written', () => {
  const baseline = createBaseline(scan);
  assert.equal(baseline.version, BASELINE_VERSION);
  assert.ok(baseline.accepted.length > 0);
  const split = applyBaseline(scan, baseline);
  assert.equal(split.introduced.length, 0, 'the scan that produced the baseline still had new findings');
  assert.equal(split.resolved.length, 0);
});

test('a baseline entry is readable without running the tool', () => {
  // A baseline nobody can review in a pull request is a rubber stamp.
  const [entry] = createBaseline(scan).accepted;
  for (const key of ['id', 'rule', 'file', 'title', 'severity']) {
    assert.ok(entry[key] !== undefined, `a baseline entry has no ${key}`);
  }
});

test('a new finding is not absorbed by the baseline', () => {
  const baseline = createBaseline(scan);
  const extra = scanText("const h = crypto.createHash('md5').update(k);", 'src/brand-new.js');
  const withNew = { findings: [...scan.findings, ...extra] };
  const split = applyBaseline(withNew, baseline);
  assert.equal(split.introduced.length, extra.length);
  assert.ok(split.introduced.every((f) => f.baselined === false));
});

test('findings are marked rather than removed', () => {
  const baseline = createBaseline(scan);
  const copy = { findings: scan.findings.map((f) => ({ ...f })) };
  const split = applyBaseline(copy, baseline);
  assert.equal(copy.findings.length, scan.findings.length, 'the scan lost findings to the baseline');
  assert.ok(split.suppressed.every((f) => f.baselined === true));
});

test('a baseline reports what has been fixed since', () => {
  const baseline = createBaseline(scan);
  const half = { findings: scan.findings.slice(0, 3) };
  const split = applyBaseline(half, baseline);
  assert.equal(split.resolved.length, baseline.accepted.length - new Set(half.findings.map(fingerprint)).size);
  assert.ok(split.resolved.length > 0);
});

test('pruning drops what is fixed and adopts nothing new', () => {
  const baseline = createBaseline(scan);
  const half = { findings: scan.findings.slice(0, 4) };
  const { baseline: pruned, removed } = pruneBaseline(baseline, half);
  assert.ok(removed > 0);
  assert.equal(pruned.accepted.length, baseline.accepted.length - removed);

  const extra = scanText("crypto.createHash('md5')", 'src/unseen.js');
  const { baseline: again } = pruneBaseline(baseline, { findings: [...scan.findings, ...extra] });
  assert.equal(again.accepted.length, baseline.accepted.length, 'pruning silently adopted a new finding');
});

test('a baseline from a future version is refused rather than misread', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-bl-'));
  const file = path.join(dir, 'b.json');
  writeBaseline(file, Object.assign(createBaseline(scan), { version: 99 }));
  assert.throws(() => readBaseline(file), /not supported/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the tool does not scan its own output', () => {
  // The baseline file is JSON full of rule titles and algorithm names, so
  // scanning it reports the tool's own output as the estate's problem.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-own-'));
  writeBaseline(path.join(dir, '.miftah-baseline.json'), createBaseline(scan));
  fs.writeFileSync(path.join(dir, 'miftah.sarif'), JSON.stringify(buildSarif(scan)));
  const rescan = scanTree(dir);
  assert.equal(rescan.findings.length, 0, 'Miftah reported its own artefacts as findings');
  fs.rmSync(dir, { recursive: true, force: true });
});

// ------------------------------------------------------------------ sarif

test('SARIF is structurally valid and self consistent', () => {
  const sarif = buildSarif(scan);
  const check = validateSarif(sarif);
  assert.equal(check.valid, true, check.errors.join('; '));
  assert.equal(sarif.version, SARIF_VERSION);
  assert.equal(sarif.runs.length, 1);
  assert.equal(sarif.runs[0].tool.driver.name, 'Miftah');
});

test('every SARIF result points at a rule that is declared', () => {
  const run = buildSarif(scan).runs[0];
  const declared = new Set(run.tool.driver.rules.map((r) => r.id));
  assert.ok(run.results.length > 0);
  for (const result of run.results) {
    assert.ok(declared.has(result.ruleId), `${result.ruleId} used but never declared`);
  }
});

test('only rules that fired are declared', () => {
  const run = buildSarif(scan).runs[0];
  const fired = new Set(scan.findings.map((f) => f.rule));
  assert.equal(run.tool.driver.rules.length, fired.size);
});

test('severity survives the trip into SARIF', () => {
  // Results are emitted in finding order, so compare by index rather than by
  // rule and line, which collide across files.
  const run = buildSarif(scan).runs[0];
  const expected = { critical: 'error', high: 'error', medium: 'warning', low: 'note', info: 'note' };
  assert.equal(run.results.length, scan.findings.length);
  run.results.forEach((result, i) => {
    const finding = scan.findings[i];
    assert.equal(result.ruleId, finding.rule);
    assert.equal(result.level, expected[finding.severity], `${finding.rule} at ${finding.severity} became ${result.level}`);
  });
  // GitHub reads the numeric property rather than the level.
  for (const rule of run.tool.driver.rules) {
    assert.ok(Number(rule.properties['security-severity']) > 0, `${rule.id} has no security severity`);
  }
});

test('SARIF locations are one based, as the format requires', () => {
  for (const result of buildSarif(scan).runs[0].results) {
    const region = result.locations[0].physicalLocation.region;
    assert.ok(region.startLine >= 1, 'a zero line number would be rejected on upload');
    assert.ok(region.startColumn >= 1);
  }
});

test('a fingerprint travels into SARIF so alerts survive a refactor', () => {
  const baseline = createBaseline(scan);
  const copy = { findings: scan.findings.map((f) => ({ ...f })), target: scan.target };
  applyBaseline(copy, baseline);
  const run = buildSarif(copy).runs[0];
  assert.ok(run.results.every((r) => r.partialFingerprints?.miftahFindingV1));
});

test('the validator catches a malformed run', () => {
  const sarif = buildSarif(scan);
  sarif.runs[0].results[0].ruleId = 'MFT-NOT-A-RULE';
  sarif.runs[0].results[1].level = 'catastrophe';
  const check = validateSarif(sarif);
  assert.equal(check.valid, false);
  assert.ok(check.errors.length >= 2);
});

test('SARIF carries the context so a downgraded finding explains itself', () => {
  const test1 = scanText('self.assertTrue(is_weak_cipher("RC4"))', 'tests/test_a.py');
  const run = buildSarif({ findings: test1 }).runs[0];
  assert.ok(run.results[0].properties.context);
  assert.match(run.results[0].message.text, /test code/i);
});

// --------------------------------------------------------------------- ci

test('the shipped CI configurations record a baseline before gating', () => {
  // The gate is useless without this step, and the usual outcome of skipping it
  // is that somebody deletes the workflow.
  const dir = path.join(import.meta.dirname, '..', 'examples', 'ci');
  for (const file of ['github-actions.yml', 'gitlab-ci.yml', 'pre-commit.sh']) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.match(text, /miftah baseline/, `${file} never mentions recording a baseline`);
    assert.match(text, /--baseline/, `${file} gates without a baseline`);
  }
});

// --------------------------------------------------------- the start page

test('the getting started page is built from the real CI files', () => {
  // The page and the files people copy must not drift apart.
  const page = path.join(import.meta.dirname, '..', 'docs', 'start.html');
  if (!fs.existsSync(page)) return; // docs are generated; nothing to check yet
  const html = fs.readFileSync(page, 'utf8');
  const ciDir = path.join(import.meta.dirname, '..', 'examples', 'ci');

  for (const file of ['github-actions.yml', 'gitlab-ci.yml']) {
    const source = fs.readFileSync(path.join(ciDir, file), 'utf8');
    const marker = source.split('\n').find((l) => l.includes('--fail-on'));
    assert.ok(marker && html.includes(marker.trim().replace(/&/g, '&amp;')),
      `${file} and the page have drifted apart`);
  }

  assert.match(html, /miftah baseline/, 'the page never tells anyone to record a baseline');
  for (const url of html.match(/https?:\/\/[^"'\s)]+/g) || []) {
    assert.ok(/^https:\/\/(github\.com\/SiteQ8|siteq8\.github\.io\/miftah\/|nca\.gov\.sa\/|(github\.)?3li\.info)/.test(url), `unexpected outbound link: ${url}`);
  }
});

test('the weekly workflow keeps the history when a goal is late, and the guide shows it whole', () => {
  const source = fs.readFileSync(path.join(import.meta.dirname, '..', 'examples', 'ci', 'goals.yml'), 'utf8').trim();
  assert.match(source, /miftah govern estate\.json/);
  assert.match(source, /--fail-on late/);
  const keep = source.slice(source.indexOf('- name: Keep the history'));
  assert.match(keep.slice(0, 80), /if: always\(\)/, 'a late goal would leave a gap in the history');
  for (const page of ['start.html', 'ar/start.html']) {
    const html = fs.readFileSync(path.join(import.meta.dirname, '..', 'docs', page), 'utf8');
    assert.ok(html.includes(source.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')), `${page} and the workflow have drifted apart`);
  }
});

// ---------------------------------------------------------------------------
// Sweeping ninety one repositories turned these up. Each was a real finding
// reported against something that was not a problem.
// ---------------------------------------------------------------------------

test('a PEM template is not a committed key, but a real one is', async () => {
  const { scanText } = await import('../src/scan.js');
  const block = (body) => [
    '    key: |',
    '      -----BEGIN RSA PRIVATE KEY-----',
    `      ${body}`,
    '      -----END RSA PRIVATE KEY-----'
  ].join('\n');

  for (const placeholder of ['<PRIVATE_KEY>', '{{ tls_key }}', '${TLS_KEY}', 'YOUR_KEY_HERE']) {
    const hits = scanText(block(placeholder), 'ingress.yaml').filter((f) => f.rule === 'MFT-K002');
    assert.equal(hits.length, 0, `template body reported as a key: ${placeholder}`);
  }

  const real = scanText(block('MIIEowIBAAKCAQEAvT7Xk9Qm2Nf8pLzR3JhW1cYbA6dGtEuVoIsKpM0nZxCqHrLy'), 'ingress.yaml');
  assert.equal(real.filter((f) => f.rule === 'MFT-K002').length, 1, 'a real key stopped being reported');
});

test('common placeholder secrets are not reported', async () => {
  const { scanText } = await import('../src/scan.js');
  for (const line of [
    'secret_key: "change-me-in-production"',
    '$env:M365_CLIENT_SECRET = "your-client-secret"',
    'api_key = "your-api-key-here"'
  ]) {
    const hits = scanText(line, 'config.yaml').filter((f) => f.rule === 'MFT-K001');
    assert.equal(hits.length, 0, `placeholder reported as a secret: ${line}`);
  }
});

test('a password containing a common word is still a secret', async () => {
  // Rejecting on a substring would hide real secrets, which is the worse
  // failure of the two.
  const { scanText } = await import('../src/scan.js');
  const hits = scanText('db_password: "S3cur3P@ssw0rdLong123"', 'config.yaml')
    .filter((f) => f.rule === 'MFT-K001');
  assert.equal(hits.length, 1);
});

test('a probe that offers weak ciphers is not configured with them', async () => {
  const { scanText } = await import('../src/scan.js');
  const findings = scanText(
    `openssl s_client -connect "\${target}:\${port}" -cipher 'NULL:EXPORT:LOW:DES:RC4:MD5'`,
    'modules/net_tls.sh'
  );
  assert.ok(findings.length > 0, 'the algorithms should still be recorded');
  assert.ok(findings.every((f) => f.context === 'catalogue'), 'a probe was read as configuration');
});

test('a grep alternation is a detector', async () => {
  const { scanText } = await import('../src/scan.js');
  const findings = scanText('if grep -qiE "(RC4|DES|EXPORT|NULL|anon|MD5)" "$conf"; then', 'harden.sh');
  assert.ok(findings.every((f) => f.context), 'a grep pattern was read as usage');
});

test('a registry value named TrustAllUsers is not a trust manager', async () => {
  const { scanText } = await import('../src/scan.js');
  const hits = scanText('winreg.SetValueEx(key, "TrustAllUsers", 0, winreg.REG_DWORD, 1)', 'harden.py')
    .filter((f) => f.rule === 'MFT-L004');
  assert.equal(hits.length, 0);

  const real = scanText('TrustManager[] trustAllCerts = new TrustManager[] {', 'App.java')
    .filter((f) => f.rule === 'MFT-L004');
  assert.equal(real.length, 1, 'a real trust all manager stopped being caught');
});

// ------------------------------------------------------------ dependencies

test('every manifest format is parsed', async () => {
  const { parseManifest } = await import('../src/deps.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-man-'));
  const write = (name, body) => { fs.writeFileSync(path.join(dir, name), body); return path.join(dir, name); };

  const cases = [
    ['package.json', '{"dependencies":{"node-forge":"^1.3.1"}}', 'npm', 'node-forge'],
    ['requirements.txt', 'pycrypto==2.6.1\nrequests\n', 'pypi', 'pycrypto'],
    ['go.mod', 'module x\nrequire (\n\tgithub.com/cloudflare/circl v1.3.7\n)\n', 'go', 'github.com/cloudflare/circl'],
    ['pom.xml', '<project><dependencies><dependency><groupId>org.bouncycastle</groupId><artifactId>bcprov-jdk18on</artifactId><version>1.77</version></dependency></dependencies></project>', 'maven', 'org.bouncycastle'],
    ['Gemfile', "gem 'bcrypt'\n", 'rubygems', 'bcrypt'],
    ['Cargo.toml', '[dependencies]\nring = "0.17"\n', 'cargo', 'ring'],
    ['composer.json', '{"require":{"firebase/php-jwt":"^6.0"}}', 'composer', 'firebase/php-jwt'],
    ['app.csproj', '<Project><PackageReference Include="BouncyCastle.Cryptography" Version="2.2.1" /></Project>', 'nuget', 'BouncyCastle.Cryptography']
  ];

  for (const [name, body, ecosystem, expected] of cases) {
    const parsed = parseManifest(write(name, body));
    assert.ok(parsed.some((d) => d.name === expected && d.ecosystem === ecosystem),
      `${name} did not yield ${expected}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a manifest that will not parse is not a finding', async () => {
  const { parseManifest } = await import('../src/deps.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-bad-'));
  const file = path.join(dir, 'package.json');
  fs.writeFileSync(file, '{ this is not json');
  assert.deepEqual(parseManifest(file), [], 'a broken manifest threw or reported');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('abandoned crypto libraries are flagged and current ones are not', async () => {
  const { evaluateDependencies } = await import('../src/deps.js');
  const { findings } = evaluateDependencies([
    { ecosystem: 'pypi', name: 'pycrypto', version: '2.6.1' },
    { ecosystem: 'pypi', name: 'cryptography', version: '41.0' },
    { ecosystem: 'go', name: 'github.com/dgrijalva/jwt-go', version: 'v3.2.0' },
    { ecosystem: 'npm', name: 'express', version: '4.18.0' }
  ]);
  const bySeverity = new Map(findings.map((f) => [f.evidence.split(' ')[0], f.severity]));
  assert.equal(bySeverity.get('pycrypto'), 'high', 'an unmaintained crypto library was not flagged');
  assert.equal(bySeverity.get('github.com/dgrijalva/jwt-go'), 'high', 'a deprecated JWT library was not flagged');
  assert.equal(bySeverity.get('cryptography'), 'info');
  assert.ok(!bySeverity.has('express'), 'a library with no cryptography was reported');
});

test('post quantum libraries are recorded as good news', async () => {
  const { evaluateDependencies } = await import('../src/deps.js');
  const { dependencies } = evaluateDependencies([
    { ecosystem: 'go', name: 'github.com/cloudflare/circl', version: 'v1.3.7' }
  ]);
  assert.equal(dependencies[0].quantum, 'resistant');
  assert.equal(dependencies[0].severity, 'info');
});

test('a hierarchical package name matches its group', async () => {
  const { evaluateDependencies } = await import('../src/deps.js');
  const { dependencies } = evaluateDependencies([
    { ecosystem: 'go', name: 'golang.org/x/crypto/ssh', version: 'v0.17.0' },
    { ecosystem: 'maven', name: 'org.bouncycastle', artifact: 'bcprov-jdk18on', version: '1.77' }
  ]);
  assert.equal(dependencies.length, 2, 'a nested package path did not match its group');
});

test('dependencies become library components with a package URL', async () => {
  const { buildCbom, validateCbom } = await import('../src/cbom.js');
  const bom = buildCbom({
    assets: [],
    findings: [],
    dependencies: [
      { ecosystem: 'npm', name: 'node-forge', version: '^1.3.1', provides: ['RSA'], classical: 'strong', quantum: 'broken', severity: 'info', manifest: 'package.json' },
      { ecosystem: 'maven', name: 'org.bouncycastle', artifact: 'bcprov-jdk18on', version: '1.77', provides: ['RSA'], classical: 'strong', quantum: 'broken', severity: 'info' }
    ]
  });
  const libs = bom.components.filter((c) => c.type === 'library');
  assert.equal(libs.length, 2);
  assert.equal(libs[0].purl, 'pkg:npm/node-forge@1.3.1');
  assert.equal(libs[1].purl, 'pkg:maven/org.bouncycastle/bcprov-jdk18on@1.77');
  // A library has no cryptoProperties, and the validator used to insist on them.
  assert.equal(validateCbom(bom).valid, true, validateCbom(bom).errors.join('; '));
});

test('a tree with no manifests reports no dependencies rather than failing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-nodep-'));
  fs.writeFileSync(path.join(dir, 'a.js'), "crypto.createHash('md5')");
  const result = scanTree(dir);
  assert.deepEqual(result.dependencies, []);
  assert.equal(result.manifestsRead, 0);
  assert.equal(result.findings.length, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

// ------------------------------------------------ certificates and vendors

test('a certificate in the tree is graded, not merely walked past', async () => {
  const { execFileSync } = await import('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-ct-'));
  execFileSync('openssl', [
    'req', '-x509', '-nodes', '-newkey', 'rsa:1024', '-keyout', path.join(dir, 'k.key'),
    '-out', path.join(dir, 'legacy.pem'), '-days', '20', '-subj', '/CN=legacy.test', '-sha1'
  ], { stdio: 'ignore' });

  const scan = scanTree(dir);
  assert.equal(scan.certificatesRead, 1, 'the certificate was walked past without being graded');
  const [cert] = scan.findings.filter((f) => f.rule === 'MFT-X002');
  assert.ok(cert, 'no certificate finding was produced');
  assert.equal(cert.severity, 'high');
  assert.match(cert.evidence, /RSA-1024/);
  assert.match(cert.evidence, /sha1WithRSAEncryption/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a short key in a certificate is broken today, whatever signed it', async () => {
  const { execFileSync } = await import('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-short-'));
  const keys = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-short-keys-'));
  for (const bits of [1024, 2048]) {
    execFileSync('openssl', [
      'req', '-x509', '-nodes', '-newkey', `rsa:${bits}`, '-keyout', path.join(keys, `${bits}.key`),
      '-out', path.join(dir, `cert${bits}.pem`), '-days', '365', '-subj', `/CN=cert${bits}.test`, '-sha256'
    ], { stdio: 'ignore' });
  }
  fs.writeFileSync(path.join(dir, 'keys.py'), 'from cryptography.hazmat.primitives.asymmetric import rsa\n');

  const scan = scanTree(dir);
  const verdicts = Object.fromEntries(scan.findings.filter((f) => f.rule === 'MFT-X002').map((f) => [f.file, f]));
  assert.equal(verdicts['cert1024.pem'].classical, 'broken');
  assert.match(verdicts['cert1024.pem'].advice, /floor of 2048 bits/);
  assert.equal(verdicts['cert2048.pem'].classical, 'acceptable');

  // The size is part of the asset, so the short key is not hidden among the others.
  const assets = Object.fromEntries(scan.assets.map((a) => [a.name, a.classical]));
  assert.deepEqual(assets, { RSA: 'acceptable', 'RSA 1024': 'broken', 'RSA 2048': 'acceptable' });

  // The command reads them from another folder with --certs, and says the same.
  const out = path.join(keys, 'scan.json');
  execFileSync(process.execPath, [
    path.join(import.meta.dirname, '..', 'bin', 'miftah.js'), 'scan', keys, '--certs', dir, '--json', out, '--quiet'
  ], { stdio: 'ignore' });
  const read = JSON.parse(fs.readFileSync(out, 'utf8')).findings.filter((f) => f.rule === 'MFT-X002');
  assert.deepEqual(read.map((f) => [f.file, f.classical]), [['cert1024.pem', 'broken'], ['cert2048.pem', 'acceptable']]);
  assert.deepEqual(read.map((f) => f.expiry), ['info', 'info'], 'nothing but the days to tell two scans apart by');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(keys, { recursive: true, force: true });
});

// One certificate file and a clock that can be set to any day after today. The clock is
// moved and the file is not, as in a pipeline that runs every morning.
async function certificateOnDays(days) {
  const { execFileSync } = await import('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-days-'));
  const key = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-days-key-')), 'service.key');
  const sign = (length) => execFileSync('openssl', [
    'req', '-x509', '-nodes', '-newkey', 'rsa:2048', '-keyout', key,
    '-out', path.join(dir, 'service.pem'), '-subj', '/CN=service.test', '-sha256', '-days', String(length)
  ], { stdio: 'ignore' });
  sign(days + 1);
  const real = Date.now;
  return {
    scanOn(day) {
      Date.now = () => real() + day * 86400000 + 3600000;
      try { return scanTree(dir); } finally { Date.now = real; }
    },
    renew: () => sign(366),
    done: () => [dir, path.dirname(key)].forEach((d) => fs.rmSync(d, { recursive: true, force: true }))
  };
}

const daysLeft = (scan) => Number(scan.findings[0].evidence.match(/(-?\d+) days left/)[1]);

test('an accepted certificate is still accepted the next day', async () => {
  const cert = await certificateOnDays(120);
  const baseline = createBaseline(cert.scanOn(0));
  const tomorrow = cert.scanOn(1);
  assert.equal(daysLeft(tomorrow), 119);
  const split = applyBaseline(tomorrow, baseline);
  assert.equal(split.introduced.length, 0, 'a day that passed made the certificate new');
  assert.equal(split.suppressed.length, 1);
  assert.equal(split.resolved.length, 0);
  cert.done();
});

test('an accepted certificate is new again each time its end comes near', async () => {
  const cert = await certificateOnDays(120);
  let accepted = cert.scanOn(0);
  assert.equal(daysLeft(accepted), 120);
  // under 90 days, under 30, and past the end
  for (const [day, left] of [[31, 89], [91, 29], [121, -1]]) {
    const scan = cert.scanOn(day);
    assert.equal(daysLeft(scan), left);
    const split = applyBaseline(scan, createBaseline(accepted));
    assert.equal(split.introduced.length, 1, `accepted once and silent at ${left} days`);
    assert.equal(split.resolved.length, 0, 'a certificate nearer to its end was counted as fixed');
    assert.equal(applyBaseline(cert.scanOn(day), createBaseline(scan)).introduced.length, 0, 'it could not be accepted again');
    accepted = scan;
  }
  cert.done();
});

test('a renewed certificate does not ask to be accepted again', async () => {
  const cert = await certificateOnDays(20);
  const baseline = createBaseline(cert.scanOn(0));
  cert.renew();
  const split = applyBaseline(cert.scanOn(0), baseline);
  assert.equal(split.introduced.length, 0);
  assert.equal(pruneBaseline(baseline, cert.scanOn(0)).removed, 0);
  cert.done();
});

test('a comparison of two scans does not count the days of a certificate', async () => {
  const { diffScans } = await import('../src/diff.js');
  const cert = await certificateOnDays(120);
  const counts = (before, after) => {
    const { introduced, resolved } = diffScans(before, after).findings;
    return [introduced.length, resolved.length];
  };
  assert.deepEqual(counts(cert.scanOn(0), cert.scanOn(1)), [0, 0]);
  assert.deepEqual(counts(cert.scanOn(0), cert.scanOn(31)), [1, 0], 'nearer to its end: new, and nothing fixed');
  const before = cert.scanOn(91);
  cert.renew();
  assert.deepEqual(counts(before, cert.scanOn(91)), [0, 1], 'renewed: fixed, and nothing new');
  cert.done();
});

test('only certificates changed their fingerprint, so the rest of a baseline holds', () => {
  // Both were taken with 0.10.3.
  assert.equal(fingerprint({
    rule: 'MFT-H001', file: 'src/legacy.js', detail: '', evidence: "return crypto.createHash('md5').update(input).digest('hex');"
  }), 'b9eb8fa7d0aa0b39');
  assert.equal(fingerprint({ rule: 'MFT-A001', file: 'src/keys.js', detail: 'modulus 1024 bits', evidence: 'x' }), 'bc75a43621740ebd');
});

test('a key only PEM is not reported twice', async () => {
  const { execFileSync } = await import('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-key-'));
  execFileSync('openssl', ['genrsa', '-out', path.join(dir, 'only.pem'), '2048'], { stdio: 'ignore' });
  const scan = scanTree(dir);
  assert.equal(scan.findings.filter((f) => f.rule === 'MFT-X002').length, 0,
    'a private key was reported as a certificate');
  assert.ok(scan.findings.some((f) => f.rule === 'MFT-K002'), 'the private key itself went unreported');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a vendor list reads both shapes', async () => {
  const { parseVendors } = await import('../src/deps.js');
  const plain = parseVendors('Acme HSM | committed | 2027\nRegional CA | asked\nCore banking\n# comment');
  assert.equal(plain.length, 3);
  assert.deepEqual(plain.map((v) => v.status), ['committed', 'asked', 'unknown']);

  const json = parseVendors('[{"name":"Delta","target":"2028"},{"name":"Epsilon","status":"asked"}]');
  assert.equal(json[0].status, 'committed', 'a published target should imply a commitment');
  assert.equal(json[1].status, 'asked');
});

test('the supplier check grades the list rather than counting it', async () => {
  const { runChecklist } = await import('../src/agility.js');
  const base = { findings: [], assets: [], signals: {} };
  const of = (vendors) => runChecklist({ ...base, vendors }).results.find((c) => c.id === 'AGL-12');

  assert.equal(of([]).status, 'manual');
  assert.equal(of([{ status: 'unknown' }, { status: 'unknown' }]).status, 'fail');
  assert.equal(of([{ status: 'committed' }, { status: 'asked' }]).status, 'partial');
  assert.equal(of([{ status: 'committed' }]).status, 'pass');
});

test('repository signals answer checks that used to be manual', async () => {
  const { runChecklist } = await import('../src/agility.js');
  const base = { findings: [], assets: [] };
  const at = (id, signals) => runChecklist({ ...base, signals }).results.find((c) => c.id === id);

  assert.equal(at('AGL-02', { ci: true, ciCryptoInventory: true }).status, 'pass');
  assert.equal(at('AGL-02', { ci: true, baseline: true }).status, 'partial');
  assert.equal(at('AGL-02', {}).status, 'fail');
  assert.equal(at('AGL-11', { codeowners: true, securityPolicy: true }).status, 'partial');
  assert.equal(at('AGL-11', {}).status, 'manual');
});

test('the agility score never claims more checks than it answered', async () => {
  const { runChecklist } = await import('../src/agility.js');
  const result = runChecklist(scan);
  assert.ok(result.scorable < result.results.length, 'this estate should have unanswerable checks');
  assert.ok(result.scorable >= 8, `only ${result.scorable} checks could be answered`);
  const manual = result.results.filter((c) => c.status === 'manual').length;
  assert.equal(result.scorable + manual, result.results.length,
    'the scorable count and the manual count do not add up to the checklist');
});
