import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { scanText, scanTree, inventory, countBySeverity, isScannable } from '../src/scan.js';
import { lookup, gradeModulus, CLASSICAL, QUANTUM } from '../src/catalog.js';
import { RULES } from '../src/rules.js';
import { scoreAsset } from '../src/risk.js';
import { buildRoadmap } from '../src/roadmap.js';

test('every rule has a unique id, a pattern, a severity and advice', () => {
  const seen = new Set();
  for (const rule of RULES) {
    assert.match(rule.id, /^MFT-[A-Z]\d{3}$/, `${rule.id} is not a well formed id`);
    assert.ok(!seen.has(rule.id), `${rule.id} is duplicated`);
    seen.add(rule.id);
    assert.ok(rule.pattern instanceof RegExp, `${rule.id} has no pattern`);
    assert.ok(['critical', 'high', 'medium', 'low', 'info'].includes(rule.severity), `${rule.id} has a bad severity`);
    assert.ok(rule.advice && rule.advice.length > 10, `${rule.id} has no useful advice`);
  }
});

test('every rule that names an algorithm names one the catalogue knows', () => {
  for (const rule of RULES) {
    if (!rule.algorithm) continue;
    assert.ok(lookup(rule.algorithm), `${rule.id} refers to unknown algorithm ${rule.algorithm}`);
  }
});

test('broken hashes are found', () => {
  const findings = scanText("crypto.createHash('md5')", 'a.js');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].rule, 'MFT-H001');
  assert.equal(findings[0].severity, 'high');
});

test('SHA-1 is found under several spellings', () => {
  for (const source of ['hashlib.sha1(x)', 'SHA1WithRSA', 'hmac-sha1', 'sha-1']) {
    const findings = scanText(source, 'a.js').filter((f) => f.rule === 'MFT-H002');
    assert.equal(findings.length, 1, `missed SHA-1 in ${source}`);
  }
});

test('ML-DSA is not mistaken for DSA', () => {
  const findings = scanText("const suite = 'ML-DSA-65';", 'a.js');
  assert.equal(findings.filter((f) => f.rule === 'MFT-A005').length, 0, 'ML-DSA-65 flagged as DSA');
  assert.equal(findings.filter((f) => f.rule === 'MFT-P002').length, 1, 'ML-DSA-65 not recognised');
});

test('ECDSA is not mistaken for DSA', () => {
  const findings = scanText("sign('ecdsa', payload)", 'a.js');
  assert.equal(findings.filter((f) => f.rule === 'MFT-A005').length, 0);
  assert.equal(findings.filter((f) => f.rule === 'MFT-A002').length, 1);
});

test('3DES is found under both the library and the suite spelling', () => {
  assert.equal(scanText("createCipheriv('des-ede3-cbc', k, iv)", 'a.js').filter((f) => f.rule === 'MFT-C001').length, 1);
  assert.equal(scanText('ciphers: "DES-CBC3-SHA"', 'a.yaml').filter((f) => f.rule === 'MFT-C001').length, 1);
});

test('3DES is not reported as single DES as well', () => {
  const single = (source, file) => scanText(source, file).filter((f) => f.rule === 'MFT-C002').length;
  assert.equal(single('ciphers: "ECDHE-RSA-AES128-SHA:DES-CBC3-SHA"', 'a.yaml'), 0, 'the OpenSSL name');
  assert.equal(single('Ciphers 3des-cbc,aes256-ctr', 'sshd_config'), 0, 'the SSH name');
  assert.equal(single('Cipher.getInstance("TripleDES/CBC/PKCS5Padding")', 'A.java'), 0, 'the Java name');
  assert.equal(single('Algorithm="http://www.w3.org/2001/04/xmlenc#tripledes-cbc"', 'a.xml'), 0, 'the XML name');
  assert.equal(single('ciphers: "DES-CBC-SHA"', 'a.yaml'), 1, 'single DES in a cipher list');
  assert.equal(single("createCipheriv('des-cbc', k, iv)", 'a.js'), 1, 'single DES in code');
  assert.equal(single('Cipher.getInstance("DES/ECB/PKCS5Padding")', 'A.java'), 1, 'single DES in Java');
});

const algorithms = (line, file = 'nginx.conf') => scanText(line, file).map((f) => f.algorithm || f.rule).sort();

test('what a server configuration switches off is not in use', () => {
  for (const [line, file] of [
    ['ssl_ciphers HIGH:!aNULL:!MD5;', 'nginx.conf'],
    ['SSLCipherSuite "HIGH:!aNULL:!MD5:!3DES:!RC4"', 'httpd.conf'],
    ['SSLProtocol all -SSLv2 -SSLv3 -TLSv1 -TLSv1.1', 'httpd.conf'],
    ['smtpd_tls_mandatory_protocols = !SSLv2, !SSLv3, !TLSv1, !TLSv1.1', 'main.cnf'],
    ['Ciphers -3des-cbc,arcfour', 'sshd_config'],
    ['MACs -hmac-sha1*,hmac-md5', 'sshd_config'],
    ['context.options |= ssl.OP_NO_SSLv3 | ssl.OP_NO_TLSv1', 'a.py'],
    ['SSL_CTX_set_options(ctx, SSL_OP_NO_SSLv3);', 'a.c'],
    ['ServicePointManager.SecurityProtocol &= ~SecurityProtocolType.Ssl3;', 'a.cs'],
    ['jdk.tls.disabledAlgorithms=SSLv3, TLSv1, RC4, DES, MD5withRSA, \\\n    DH keySize < 1024, 3DES_EDE_CBC, NULL', 'java.properties']
  ]) {
    assert.deepEqual(algorithms(line, file), [], line);
  }
});

test('what stays on in the same line is still found', () => {
  assert.deepEqual(algorithms('ssl_ciphers "RC4-MD5:!aNULL";'), ['MD5', 'RC4']);
  assert.deepEqual(algorithms('SSLProtocol all -SSLv3 +TLSv1', 'httpd.conf'), ['MFT-T001']);
  assert.deepEqual(algorithms('Ciphers 3des-cbc', 'sshd_config'), ['3DES']);
  assert.deepEqual(algorithms('jdk.tls.disabledAlgorithms=SSLv3\nother=RC4', 'java.properties'), ['RC4']);
});

test('a sign before a name means "off" only in a list', () => {
  assert.deepEqual(algorithms('if (!md5 && ready) return;', 'a.js'), ['MD5']);
  assert.deepEqual(algorithms('openssl dgst -md5 file', 'a.sh'), ['MD5']);
  assert.deepEqual(algorithms('HASH=${HASH:-md5}', 'a.sh'), ['MD5']);
});

test('a column still points at the name after what was switched off', () => {
  const line = 'ssl_ciphers "!aNULL:!MD5:RC4-SHA";';
  const [found] = scanText(line, 'nginx.conf').filter((f) => f.algorithm === 'RC4');
  assert.equal(found.column, line.indexOf('RC4') + 1);
  assert.equal(found.evidence, line);
});

test('a suite is read under the name of the standard as well', () => {
  assert.deepEqual(algorithms('TLS_RSA_WITH_AES_128_CBC_SHA', 'a.txt'), ['AES-128', 'HMAC-SHA1', 'RSA']);
  assert.deepEqual(algorithms('tls.TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,', 'a.go'), ['AES-256', 'ECDH', 'ECDSA', 'SHA-384']);
  assert.deepEqual(algorithms('MBEDTLS_TLS_RSA_WITH_3DES_EDE_CBC_SHA', 'a.c'), ['3DES', 'HMAC-SHA1', 'RSA']);
  assert.deepEqual(algorithms('TLS_CHACHA20_POLY1305_SHA256', 'a.txt'), ['CHACHA20', 'SHA-256']);
});

test('a suite that ends with SHA and no number uses SHA-1', () => {
  for (const suite of ['ECDHE-RSA-AES256-SHA', 'AES128-SHA', 'DES-CBC3-SHA', 'CAMELLIA128-SHA', 'PSK-AES128-CBC-SHA']) {
    assert.ok(algorithms(suite).includes('HMAC-SHA1'), suite);
  }
  for (const other of ['AES128-SHA256', 'GITHUB_SHA', 'commit-SHA', 'image-sha']) {
    assert.ok(!algorithms(other).includes('HMAC-SHA1'), other);
  }
});

test('Triple DES is found as DES3 and as OpenSSL spells it in C', () => {
  for (const line of ['from Crypto.Cipher import DES3', 'openssl enc -des3 -in x', 'EVP_des_ede3_cbc()']) {
    assert.deepEqual(algorithms(line, 'a.txt'), ['3DES'], line);
  }
  assert.deepEqual(algorithms('const nodes3 = codes3;', 'a.js'), []);
});

test('RSA modulus size changes the severity', () => {
  const weak = scanText('rsa.generate_private_key(key_size=1024)', 'a.py').find((f) => f.rule === 'MFT-A001');
  const sound = scanText('rsa.generate_private_key(key_size=4096)', 'a.py').find((f) => f.rule === 'MFT-A001');
  assert.equal(weak.severity, 'high');
  assert.equal(weak.bits, 1024);
  assert.equal(sound.severity, 'low');
  assert.equal(sound.bits, 4096);
});

test('RSA modulus size changes the verdict of today', () => {
  const verdict = (source) => scanText(source, 'a.py').find((f) => f.rule === 'MFT-A001').classical;
  assert.equal(verdict('rsa.generate_private_key(key_size=1024)'), 'broken');
  assert.equal(verdict('rsa.generate_private_key(key_size=2048)'), 'acceptable');
  assert.equal(verdict('rsa.generate_private_key(key_size=4096)'), 'strong');
  assert.equal(verdict('from cryptography.hazmat.primitives.asymmetric import rsa'), 'acceptable', 'no size, no other verdict');
});

test('the body of a certificate does not name an algorithm', () => {
  const pem = [
    '-----BEGIN CERTIFICATE-----',
    'lousgneErI1N1QuLL25gLvX8JkhQyqt8BW4aYi6dm/rC49C0zCEl/RC4/ojBndU7',
    'MIICDDCCAXWgAwIBAgIUeCK3GadzV+3DES+UxewuLhtdeakwDQYJKoZIhvcNAQEL',
    '-----END CERTIFICATE-----'
  ].join('\n');
  assert.deepEqual(scanText(pem, 'service.pem').map((f) => f.title), []);
  assert.equal(scanText('ssl_ciphers RC4:3DES;', 'nginx.conf').length, 2);
});

test('a hard coded secret is caught but an environment reference is not', () => {
  const literal = scanText('const apiKey = "aVeryLongLookingSecretValue123";', 'a.js');
  assert.equal(literal.filter((f) => f.rule === 'MFT-K001').length, 1);

  const fromEnv = scanText('const apiKey = process.env.API_KEY;', 'a.js');
  assert.equal(fromEnv.filter((f) => f.rule === 'MFT-K001').length, 0);

  const placeholder = scanText('api_key: "${API_KEY_PLACEHOLDER}"', 'a.yaml');
  assert.equal(placeholder.filter((f) => f.rule === 'MFT-K001').length, 0);
});

test('a hard coded secret is redacted in the evidence', () => {
  const source = 'const signingKey = "abcdefghijklmnopqrstuvwxyz0123456789";';
  const finding = scanText(source, 'a.js').find((f) => f.rule === 'MFT-K001');
  assert.ok(finding);
  assert.ok(!finding.evidence.includes('abcdefghijklmnopqrstuvwxyz0123456789'), 'the secret leaked into the evidence');
  assert.ok(!finding.detail.includes('klmnopqrstuvwxyz'), 'the secret leaked into the detail');
});

test('weak randomness is only flagged in a cryptographic context', () => {
  assert.equal(scanText('const token = Math.random();', 'a.js').filter((f) => f.rule === 'MFT-K004').length, 1);
  assert.equal(scanText('const jitter = Math.random();', 'a.js').filter((f) => f.rule === 'MFT-K004').length, 0);
});

test('PBKDF2 iteration counts are graded, not merely detected', () => {
  const low = scanText('pbkdf2Sync(p, s, 10000, 32, "sha256")', 'a.js').find((f) => f.rule === 'MFT-K005');
  const good = scanText('pbkdf2Sync(p, s, 600000, 32, "sha256")', 'a.js').find((f) => f.rule === 'MFT-K005');
  assert.equal(low.severity, 'medium');
  assert.equal(good.severity, 'info');
  assert.match(good.title, /meets guidance/);
});

test('deprecated TLS versions are flagged but TLS 1.2 and 1.3 are not', () => {
  assert.equal(scanText('minimum_version: TLSv1.1', 'a.yaml').filter((f) => f.rule === 'MFT-T001').length, 1);
  assert.equal(scanText('ssl.PROTOCOL_TLSv1_2', 'a.py').filter((f) => f.rule === 'MFT-T001').length, 0);
  assert.equal(scanText("minVersion: 'TLSv1.3'", 'a.js').filter((f) => f.rule === 'MFT-T001').length, 0);
});

test('disabled certificate verification is caught across languages', () => {
  for (const source of ['requests.get(u, verify=False)', 'rejectUnauthorized: false', 'InsecureSkipVerify: true']) {
    assert.equal(scanText(source, 'a.txt').filter((f) => f.rule === 'MFT-T002').length, 1, `missed ${source}`);
  }
});

test('post quantum algorithms are recorded as informational, not as problems', () => {
  const findings = scanText("kex = ['X25519MLKEM768']; sig = 'ML-KEM-768';", 'a.js');
  const pq = findings.filter((f) => f.rule.startsWith('MFT-P'));
  assert.ok(pq.length >= 2);
  for (const finding of pq) {
    assert.equal(finding.severity, 'info');
    assert.equal(finding.quantum, QUANTUM.RESISTANT);
  }
});

test('the inventory holds cryptographic assets only', () => {
  const findings = scanText("requests.get(u, verify=False)\ncrypto.createHash('md5')", 'a.py');
  const assets = inventory(findings);
  assert.ok(assets.some((a) => a.name === 'MD5'));
  assert.ok(!assets.some((a) => a.id === 'unclassified'), 'a non cryptographic finding reached the inventory');
});

test('the inventory keeps the highest severity per asset', () => {
  const findings = scanText('rsa_keygen_bits = 1024\nrsa_keygen_bits = 4096', 'a.cnf');
  const assets = inventory(findings);
  const weak = assets.find((a) => a.id === 'RSA-1024');
  assert.equal(weak.severity, 'high');
});

test('a short RSA key is work for today and scores above a sound one', () => {
  const assets = inventory(scanText('rsa_keygen_bits = 1024\n\n\nrsa_keygen_bits = 2048', 'a.cnf'));
  const [short, sound] = ['RSA-1024', 'RSA-2048'].map((id) => assets.find((a) => a.id === id));
  assert.equal(short.classical, 'broken');
  assert.equal(sound.classical, 'acceptable');
  assert.ok(scoreAsset(short).score > scoreAsset(sound).score, 'both sizes carry the same risk');

  const [now] = buildRoadmap({ assets, findings: [] }).waves;
  assert.deepEqual(now.items.map((item) => item.id), ['RSA-1024'], 'only the short key belongs in wave 0');
});

test('the modulus grader matches NIST thresholds', () => {
  assert.equal(gradeModulus(512).classical, CLASSICAL.BROKEN);
  assert.equal(gradeModulus(1024).severity, 'high');
  assert.equal(gradeModulus(2048).classical, CLASSICAL.ACCEPTABLE);
  assert.equal(gradeModulus(4096).classical, CLASSICAL.STRONG);
});

test('only scannable files are opened', () => {
  assert.ok(isScannable('server.js'));
  assert.ok(isScannable('sshd_config'));
  assert.ok(isScannable('Dockerfile'));
  assert.ok(!isScannable('logo.png'));
  assert.ok(!isScannable('archive.tar.gz'));
});

test('scanning the sample estate finds the expected shape', () => {
  const root = path.join(import.meta.dirname, '..', 'examples', 'sample-estate');
  const scan = scanTree(root);
  assert.ok(scan.filesScanned >= 6, 'too few files read');
  assert.ok(scan.findings.length >= 30, 'too few findings');

  const counts = countBySeverity(scan.findings);
  assert.ok(counts.critical >= 1);
  assert.ok(counts.high >= 5);

  const names = scan.assets.map((a) => a.name);
  for (const expected of ['MD5', 'SHA-1', '3DES', 'RC4', 'ECDH', 'AES-256', 'ML-DSA-65', 'X25519MLKEM768']) {
    assert.ok(names.includes(expected), `expected ${expected} in the inventory`);
  }
});

test('binary and oversized files are skipped rather than parsed', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-'));
  fs.writeFileSync(path.join(dir, 'blob.json'), Buffer.from([0x7b, 0x00, 0x01, 0x7d]));
  fs.writeFileSync(path.join(dir, 'fine.js'), "createHash('md5')");
  const scan = scanTree(dir);
  assert.equal(scan.filesSkipped, 1);
  assert.equal(scan.filesScanned, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('excluded directories are never entered', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-'));
  fs.mkdirSync(path.join(dir, 'node_modules'));
  fs.writeFileSync(path.join(dir, 'node_modules', 'bad.js'), "createHash('md5')");
  fs.writeFileSync(path.join(dir, 'good.js'), "createHash('sha256')");
  const scan = scanTree(dir);
  assert.equal(scan.filesScanned, 1);
  assert.equal(scan.findings.filter((f) => f.rule === 'MFT-H001').length, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

// The rule originally anchored the keyword to the start of the identifier and
// restricted the value to alphanumerics, which missed API_SECRET, db_password
// and every password containing punctuation. These are the spellings that
// actually appear in source, so they are pinned here.
test('embedded secrets are caught across the spellings people really use', () => {
  const caught = [
    'const API_SECRET = "Zx9Kq2Lm4Np7Rt5Vw8Yb1Dc3Fg6Hj0Ks";',
    'JWT_SECRET="hunter2hunter2hunter2hunter2"',
    'db_password: "S3cur3P@ssw0rdLong123"',
    'const stripeApiKey = "Qw4Er7Ty2Ui9Op5As8Df3Gh6";',
    'const MASTER_KEY = "0123456789abcdef0123456789abcdef";',
    'signing_key = "aB3!kQ9#zX2$mN7&pL4%"',
    'ENCRYPTION_KEY = "aVeryLongEncryptionKeyValue123"'
  ];
  for (const line of caught) {
    const findings = scanText(line, 'a.js').filter((f) => f.rule === 'MFT-K001');
    assert.equal(findings.length, 1, `missed an embedded secret: ${line}`);
  }
});

test('things that merely look like secrets are left alone', () => {
  const clean = [
    'const apiKey = process.env.API_KEY;',
    'signing_key: "${SIGNING_KEY}"',
    'password: "changeme"',
    'const publicKey = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8A";',
    'api_key_url = "https://api.example.com/v1/keys"',
    'password_hint = "the name of your first pet"',
    'const PASSWORD_MIN_MESSAGE = "Password must be 12 characters";',
    'aes_key = "your-key-here-placeholder"'
  ];
  for (const line of clean) {
    const findings = scanText(line, 'a.js').filter((f) => f.rule === 'MFT-K001');
    assert.equal(findings.length, 0, `false positive on: ${line}`);
  }
});

test('a caught secret is never echoed back in full', () => {
  const secret = 'Zx9Kq2Lm4Np7Rt5Vw8Yb1Dc3Fg6Hj0Ks';
  const [finding] = scanText(`const API_SECRET = "${secret}";`, 'a.js').filter((f) => f.rule === 'MFT-K001');
  assert.ok(finding);
  assert.ok(!finding.evidence.includes(secret), 'the secret survived into the evidence');
  assert.ok(!JSON.stringify(finding).includes(secret), 'the secret survived somewhere in the finding');
});
