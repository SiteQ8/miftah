import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { NCS2, REQUIREMENTS, VERDICTS, adviceOf, against, canonicalCurve, canonicalGroup, insteadOf, insteadOfAsset, insteadOfUse, judge, judgeCertificate, standardSuite, useOf } from '../src/ncs2.js';
import { curveOnLine, namesOnLine } from '../src/named.js';
import { scanText, scanTree } from '../src/scan.js';
import { assemble, toHtml, toMarkdown } from '../src/report.js';
import { registerRows, toRegister } from '../src/register.js';
import { arabic } from '../src/arabic.js';
import { STRINGS } from '../src/i18n.js';
import { parseConfig } from '../src/config.js';

const ROOT = path.join(import.meta.dirname, '..');
const SAMPLE = path.join(ROOT, 'examples', 'sample-estate');
const NOW = new Date('2026-12-24T09:00:00Z');
const scan = scanTree(SAMPLE);

// What the standard says of a name, as [section, at MODERATE, at ADVANCED].
const TEXT = {
  hash: {
    'SHA-256': ['2-3-1', 'accepted', 'refused'], 'SHA-512/256': ['2-3-1', 'accepted', 'refused'], 'SHA-384': ['2-3-1', 'accepted', 'case'], 'SHA-512': ['2-3-1', 'accepted', 'accepted'],
    'SHA3-256': ['2-3-2', 'accepted', 'refused'], 'SHA3-384': ['2-3-2', 'accepted', 'case'], 'SHA3-512': ['2-3-2', 'accepted', 'accepted'],
    SHAKE128: ['2-3-3', 'accepted', 'refused'], SHAKE256: ['2-3-3', 'accepted', 'accepted'],
    MD5: ['2-3', 'refused', 'refused'], 'SHA-1': ['2-3', 'refused', 'refused'], 'SHA-224': ['2-3', 'refused', 'refused']
  },
  cipher: {
    'AES-128': ['2-2-1', 'accepted', 'refused'], 'AES-192': ['2-2-1', 'accepted', 'refused'], 'AES-256': ['2-2-1', 'accepted', 'accepted'],
    ChaCha20: ['2-1-3', 'accepted', 'accepted'], '3DES': ['2-2', 'refused', 'refused'], RC4: ['2-1', 'refused', 'refused'], Blowfish: ['2-2', 'refused', 'refused']
  },
  mode: {
    CTR: ['3-1-1', 'accepted', 'accepted'], CBC: ['3-1-2', 'accepted', 'refused'], OFB: ['3-1-3', 'accepted', 'accepted'], CFB: ['3-1-4', 'accepted', 'accepted'],
    XTS: ['3-1-6', 'case', 'case'], GCM: ['3-2-1', 'accepted', 'accepted'], CCM: ['3-2-2', 'accepted', 'accepted'], ECB: ['3-1', 'refused', 'refused']
  },
  pq: {
    'ML-KEM-512': ['2-5-4', 'case', 'case'], 'ML-KEM-768': ['2-5-4', 'beside', 'refused'], 'ML-KEM-1024': ['2-5-4', 'beside', 'beside'],
    'ML-DSA-44': ['2-5-6', 'case', 'case'], 'ML-DSA-65': ['2-5-6', 'beside', 'refused'], 'ML-DSA-87': ['2-5-6', 'beside', 'beside'],
    'SLH-DSA-128': ['2-5-7', 'beside', 'refused'], 'SLH-DSA-256': ['2-5-7', 'beside', 'beside'], XMSS: ['3-8-3', 'accepted', 'accepted'], LMS: ['3-8-3', 'accepted', 'accepted'],
    Kyber768: ['2-5', 'refused', 'refused'], 'FN-DSA': ['2-5', 'refused', 'refused']
  },
  group: {
    X25519MLKEM768: ['2-5-2', 'refused', 'refused'], SecP256r1MLKEM768: ['2-5-2', 'refused', 'refused'], SecP384r1MLKEM1024: ['2-5-2', 'accepted', 'accepted'],
    x25519: ['2-4-3', 'refused', 'refused'], secp256r1: ['2-4-3', 'refused', 'refused'], secp384r1: ['2-4-3', 'beside', 'beside'], secp521r1: ['2-4-3', 'beside', 'beside'],
    x448: ['2-4-3', 'beside', 'beside'], brainpoolP384r1: ['2-4-3', 'beside', 'refused'], secp256k1: ['2-4-3', 'refused', 'refused'],
    ffdhe2048: ['2-4-2', 'refused', 'refused'], ffdhe3072: ['2-4-2', 'beside', 'refused'], MLKEM1024: ['2-5-4', 'beside', 'beside']
  },
  'ssh-kex': {
    'mlkem768x25519-sha256': ['4-5-3', 'accepted', 'refused'], 'mlkem768nistp256-sha256': ['4-5-3', 'accepted', 'refused'], 'mlkem1024nistp384-sha384': ['4-5-3', 'accepted', 'accepted'],
    'ecdh-sha2-nistp384': ['4-5-3', 'beside', 'refused'], 'curve448-sha512': ['4-5-3', 'beside', 'beside'], 'curve25519-sha256': ['4-5-3', 'refused', 'refused'],
    'sntrup761x25519-sha512@openssh.com': ['4-5-3', 'refused', 'refused'], 'ecdh-sha2-nistp256': ['4-5-3', 'refused', 'refused']
  },
  'ssh-key': {
    'ecdsa-sha2-nistp384': ['4-5-2', 'accepted', 'refused'], 'ecdsa-sha2-nistp521': ['4-5-2', 'accepted', 'accepted'], 'ssh-ed448': ['4-5-2', 'accepted', 'accepted'],
    'ssh-ed25519': ['4-5-2', 'refused', 'refused'], 'rsa-sha2-512': ['4-5-2', 'refused', 'refused'], 'ecdsa-sha2-nistp384-cert-v01@openssh.com': ['4-5-2', 'accepted', 'refused']
  },
  'ssh-cipher': {
    'aes128-gcm@openssh.com': ['4-5-4', 'accepted', 'refused'], 'aes256-gcm@openssh.com': ['4-5-4', 'accepted', 'accepted'],
    'chacha20-poly1305@openssh.com': ['4-5-4', 'accepted', 'accepted'], 'aes256-ctr': ['4-5-4', 'refused', 'refused'], 'aes128-cbc': ['4-5-4', 'refused', 'refused']
  }
};

test('each name gets the verdict and the section of the text at both levels', () => {
  for (const [kind, names] of Object.entries(TEXT)) {
    for (const [name, [at, moderate, advanced]] of Object.entries(names)) {
      for (const [level, verdict] of [['moderate', moderate], ['advanced', advanced]]) {
        const word = judge({ kind, id: name, name }, level);
        assert.equal(word.verdict, verdict, `${name} at ${level}`);
        assert.equal(word.at, at, `the section of ${name}`);
      }
    }
  }
});

test('the suites of TLS are the ones on the lists and no others', () => {
  const at = (level, name) => judge({ kind: 'suite', name }, level);
  const lists = {
    '4-3-3': ['TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256', 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA384', 'TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256', 'TLS_ECDHE_ECDSA_WITH_AES_128_CCM', 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256', 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA384', 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256'],
    '4-3-4': ['TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384', 'TLS_ECDHE_ECDSA_WITH_AES_256_CCM', 'TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256', 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384', 'TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256'],
    '4-3-5': ['TLS_AES_128_GCM_SHA256'],
    '4-3-6': ['TLS_AES_256_GCM_SHA384', 'TLS_CHACHA20_POLY1305_SHA256']
  };
  for (const name of [...lists['4-3-3'], ...lists['4-3-5']]) {
    // CBC is accepted with the encrypt_then_mac extension, which is a case of its own.
    assert.equal(at('moderate', name).verdict, /_CBC_/.test(name) ? 'case' : 'accepted', name);
    assert.equal(at('advanced', name).verdict, 'refused', name);
  }
  for (const section of ['4-3-4', '4-3-6']) {
    for (const name of lists[section]) {
      assert.deepEqual([at('moderate', name).verdict, at('advanced', name).verdict, at('advanced', name).at], ['accepted', 'accepted', section], name);
    }
  }
  for (const name of ['TLS_RSA_WITH_AES_256_GCM_SHA384', 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA', 'TLS_AES_128_CCM_8_SHA256', 'DES-CBC3-SHA', 'RC4-MD5', 'AES128-SHA', 'DHE-RSA-AES256-GCM-SHA384']) {
    assert.equal(at('moderate', name).verdict, 'refused', name);
  }
});

test('a suite of OpenSSL is read under the name of the standard', () => {
  assert.equal(standardSuite('ECDHE-RSA-AES128-GCM-SHA256'), 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256');
  assert.equal(standardSuite('ECDHE-RSA-AES256-SHA384'), 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA384');
  assert.equal(standardSuite('ECDHE-ECDSA-AES256-CCM'), 'TLS_ECDHE_ECDSA_WITH_AES_256_CCM');
  assert.equal(standardSuite('ECDHE-ECDSA-CHACHA20-POLY1305'), 'TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256');
  assert.equal(standardSuite('AES128-SHA'), null, 'a suite without key exchange has no name on the lists');
});

test('a length is judged where it is known, and asked for where it is not', () => {
  const rsa = (bits, level = 'moderate') => judge({ kind: 'rsa', bits }, level).verdict;
  assert.deepEqual([rsa(2048), rsa(3071), rsa(3072), rsa(4096), rsa(null)], ['refused', 'refused', 'beside', 'beside', 'look']);
  assert.equal(rsa(4096, 'advanced'), 'refused', 'RSA is not accepted at ADVANCED at any length');
  const kdf = (use, level) => judge({ kind: 'kdf', ...use }, level).verdict;
  assert.equal(kdf({ name: 'PBKDF2 with 599999 iterations', iterations: 599999 }, 'moderate'), 'refused');
  assert.equal(kdf({ name: 'PBKDF2 with 600000 iterations', iterations: 600000 }, 'moderate'), 'accepted');
  assert.equal(kdf({ name: 'PBKDF2 with 900000 iterations', iterations: 900000 }, 'advanced'), 'refused');
  assert.equal(kdf({ name: 'bcrypt' }, 'moderate'), 'refused');
  assert.equal(kdf({ name: 'scrypt' }, 'moderate'), 'look');
});

test('curves and groups are known under each of their names', () => {
  for (const name of ['secp256r1', 'prime256v1', 'nistp256', 'P-256', 'P256', 'NIST P-256']) assert.equal(canonicalCurve(name.replace('NIST ', '')), 'P-256', name);
  assert.equal(canonicalCurve('brainpoolP384r1'), 'BrainpoolP384r1');
  assert.equal(canonicalCurve('ed448'), 'Curve448');
  assert.equal(canonicalGroup('X25519'), 'x25519');
  assert.equal(canonicalGroup('p384_mlkem1024'), 'SecP384r1MLKEM1024');
  assert.equal(canonicalGroup('x25519_kyber768'), 'X25519Kyber768');
});

test('the curve of a key is taken from its line, however it is written', () => {
  const lines = {
    "crypto.generateKeyPairSync('ec', { namedCurve: 'P-521' })": 'P-521',
    'new ECGenParameterSpec("secp384r1")': 'P-384',
    'ec.generate_private_key(ec.SECP256R1())': 'P-256',
    'ecdsa.GenerateKey(elliptic.P384(), rand.Reader)': 'P-384',
    'ECDsa.Create(ECCurve.NamedCurves.nistP521)': 'P-521',
    'openssl ecparam -name prime256v1 -genkey': 'P-256',
    'jwt.sign(claims, key, { algorithm: "ES384" })': 'P-384',
    'HostKeyAlgorithms ecdsa-sha2-nistp384': 'P-384'
  };
  for (const [line, curve] of Object.entries(lines)) assert.equal(curveOnLine(line), curve, line);
  assert.equal(curveOnLine('const total = 256;'), null);
});

const names = (line) => namesOnLine(line).map((item) => `${item.kind} ${item.name}`);

test('the names of a server configuration are read as lists', () => {
  assert.deepEqual(names('ssl_ecdh_curve SecP384r1MLKEM1024:secp384r1;'), ['group SecP384r1MLKEM1024', 'group secp384r1']);
  assert.deepEqual(names('SSLOpenSSLConfCmd Groups X25519MLKEM768:X25519'), ['group X25519MLKEM768', 'group x25519']);
  assert.deepEqual(names('Groups = ?*X25519MLKEM768 / *X25519 : -secp256r1'), ['group X25519MLKEM768', 'group x25519'], 'a dash takes a group out');
  assert.deepEqual(names('CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.CurveP256},'), ['group X25519MLKEM768', 'group secp256r1']);
  assert.deepEqual(names('ssl_protocols TLSv1.2 TLSv1.3;'), ['version TLS 1.2']);
  assert.deepEqual(names('ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:AES128-SHA;'), ['suite TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256', 'suite AES128-SHA']);
  assert.deepEqual(names('tls.TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,'), ['suite TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384']);
  assert.deepEqual(names('KexAlgorithms +mlkem768x25519-sha256,ecdh-sha2-nistp384'), ['ssh-kex mlkem768x25519-sha256', 'ssh-kex ecdh-sha2-nistp384']);
  assert.deepEqual(names('Ciphers aes256-gcm@openssh.com,aes*-ctr'), ['ssh-cipher aes256-gcm@openssh.com'], 'a pattern names nothing');
  assert.deepEqual(names('ssh -o MACs=hmac-sha2-256 host.example'), ['ssh-mac hmac-sha2-256']);
});

test('the mode of a cipher is read in each language', () => {
  for (const [line, mode] of [
    ["createCipheriv('aes-256-cbc', key, iv)", 'CBC'], ['Cipher.getInstance("AES/GCM/NoPadding")', 'GCM'], ['AES.new(key, AES.MODE_CTR)', 'CTR'],
    ['Cipher(algorithms.AES(key), modes.XTS(tweak))', 'XTS'], ['aes.Mode = CipherMode.CBC;', 'CBC'], ['gcm, err := cipher.NewGCM(block)', 'GCM'],
    ['EVP_aes_128_ofb()', 'OFB'], ['{ name: "AES-GCM", iv }', 'GCM'], ['using var a = new AesCcm(key);', 'CCM']
  ]) assert.deepEqual(names(line), [`mode ${mode}`], line);
  assert.deepEqual(names('const description = "describes a mode";'), []);
});

test('the scanner tells the members of a family apart', () => {
  const seen = (line) => scanText(line, 'a.js').map((f) => [f.algorithm, f.exact || f.curve || f.bits || f.iterations || null]);
  assert.deepEqual(seen("createHash('sha512')"), [['SHA-512', null]]);
  assert.deepEqual(seen("createHash('sha384')"), [['SHA-384', null]]);
  assert.deepEqual(seen("createHash('sha3-512')"), [['SHA3-512', null]]);
  assert.deepEqual(seen("kem('ML-KEM-1024')"), [['ML-KEM-1024', null]]);
  assert.deepEqual(seen("kem('kyber768')"), [['ML-KEM-768', 'Kyber768']]);
  assert.deepEqual(seen("sign('ml-dsa-87')"), [['ML-DSA-87', null]]);
  assert.deepEqual(seen("sign('ed448')"), [['ED448', 'Ed448']]);
  assert.deepEqual(seen('rsa.GenerateKey(rand.Reader, 3072)'), [['RSA', 3072]]);
  assert.deepEqual(seen('openssl dhparam -out dh.pem 3072'), [['DH', 3072]]);
  assert.deepEqual(seen('bcrypt.hash(password, 12)'), [['BCRYPT', null]]);
  assert.deepEqual(seen('#include <bcrypt.h>'), [], 'the interface of Windows is not the hash');
  assert.deepEqual(seen('const LMS = "https://lms.example"'), [], 'a learning system is not a signature');
});

test('the hybrid names of TLS and SSH are found, and not as their classical half', () => {
  const rules = (line) => scanText(line, 'a.conf').map((f) => f.rule);
  for (const name of ['X25519MLKEM768', 'x25519-mlkem768', 'SecP256r1MLKEM768', 'SecP384r1MLKEM1024', 'mlkem768x25519-sha256', 'mlkem1024nistp384-sha384', 'sntrup761x25519-sha512@openssh.com']) {
    assert.ok(rules(name).includes('MFT-P004'), `${name} was not found`);
    assert.ok(!rules(name).includes('MFT-A006'), `${name} was read as X25519 on its own`);
  }
});

test('a key on an elliptic curve is found where nothing says ECDSA', () => {
  const python = 'key = ec.generate_private_key(\n    ec.SECP256R1()\n)';
  const found = scanText(python, 'a.py').filter((f) => f.rule === 'MFT-A009');
  assert.equal(found.length, 1, 'one key over two lines is one key');
  assert.equal(found[0].curve, 'P-256');
  assert.equal(scanText("crypto.createECDH('prime256v1')", 'a.js').filter((f) => f.rule === 'MFT-A009').length, 0, 'the rule for ECDH speaks for that line');
});

// ------------------------------------------------------------- certificates

const certificate = (over = {}) => ({
  subject: 'CN=pay.example', source: 'pay.pem', validFrom: '2026-01-01T00:00:00Z', validTo: '2026-12-31T23:59:59Z', ca: false, selfSigned: false,
  signatureAlgorithm: 'ML-DSA-65', publicKey: { name: 'EC secp384r1', algorithm: 'ECDSA', curve: 'secp384r1' }, ...over
});
const faults = (over, level = 'moderate') => judgeCertificate(certificate(over), level).faults.map((fault) => fault.at);

test('a certificate is judged by its kind, key, signature and life', () => {
  assert.deepEqual(faults({}), []);
  assert.deepEqual(faults({ publicKey: { algorithm: 'RSA', bits: 2048 } }), ['5-1-4']);
  assert.deepEqual(faults({ ca: true, selfSigned: true, publicKey: { algorithm: 'RSA', bits: 3072 } }), ['5-1-1'], 'a root needs 4096 bits');
  assert.deepEqual(faults({ publicKey: { algorithm: 'ECDSA', curve: 'prime256v1' } }), ['5-1-5']);
  assert.deepEqual(faults({ publicKey: { algorithm: 'ED25519' } }), ['5-1-5']);
  assert.deepEqual(faults({ signatureAlgorithm: 'ecdsa-with-SHA384' }), ['5-1-7'], 'the authority has to sign with a post quantum algorithm');
  assert.deepEqual(faults({ signatureAlgorithm: 'sha1WithRSAEncryption' }), ['5-1-9', '2-4-1-7', '5-1-7']);
  assert.deepEqual(faults({ signatureAlgorithm: 'ecdsa-with-SHA256' }, 'advanced'), ['5-1-9', '5-1-7']);
});

test('the life of a certificate is counted to the day', () => {
  const life = (validTo, over = {}, level = 'moderate') => faults({ validTo, ...over }, level);
  assert.deepEqual(life('2028-01-01T00:00:00Z'), [], 'two years for an end user');
  assert.deepEqual(life('2028-01-03T00:00:00Z'), ['5-2-3']);
  assert.deepEqual(life('2027-02-01T00:00:00Z', {}, 'advanced'), ['5-2-4'], 'one year at ADVANCED');
  assert.deepEqual(life('2031-01-01T00:00:00Z', { ca: true }), [], 'five years for an intermediate one');
  assert.deepEqual(life('2032-01-01T00:00:00Z', { ca: true }), ['5-2-2']);
  assert.deepEqual(life('2046-01-01T00:00:00Z', { ca: true, selfSigned: true }), [], 'twenty years for a root');
  assert.deepEqual(life('2047-01-01T00:00:00Z', { ca: true, selfSigned: true }), ['5-2-1']);
});

// ---------------------------------------------------------------- the whole

const of = (files, level = 'moderate') => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-ncs2-'));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
  const result = against(scanTree(dir), level);
  fs.rmSync(dir, { recursive: true, force: true });
  return result;
};
const state = (result, id) => result.requirements.find((item) => item.id === id).state;

test('a server set up by the standard passes it', () => {
  const result = of({
    'nginx.conf': 'ssl_protocols TLSv1.3;\nssl_ecdh_curve SecP384r1MLKEM1024;\nssl_conf_command Ciphersuites TLS_AES_256_GCM_SHA384;\n',
    sshd_config: 'KexAlgorithms mlkem1024nistp384-sha384\nHostKeyAlgorithms ecdsa-sha2-nistp521\nCiphers aes256-gcm@openssh.com\n'
  }, 'advanced');
  assert.equal(result.counts.refused, 0, JSON.stringify(result.rows.filter((row) => row.verdict === 'refused')));
  assert.equal(state(result, 'tls'), 'met');
  assert.equal(state(result, 'ssh'), 'met');
});

test('a line with a list is judged by its names and not a second time by their parts', () => {
  const result = of({ 'nginx.conf': 'ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256;\n' });
  assert.deepEqual(result.rows.map((row) => row.name), ['TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256']);
});

test('what stands only in a test or in prose is named and not judged', () => {
  const result = of({ 'README.md': 'We removed MD5 last year.\n', 'src/a.js': "createHash('sha256')\n" });
  assert.deepEqual(result.aside, ['MD5']);
  assert.deepEqual(result.rows.map((row) => row.name), ['SHA-256']);
  assert.equal(result.counts.refused, 0);
});

test('classical algorithms with nothing post quantum beside them leave 2-5 unmet', () => {
  const alone = of({ 'a.js': "crypto.generateKeyPairSync('ec', { namedCurve: 'P-384' });\n" });
  assert.equal(state(alone, 'pq'), 'unmet');
  assert.ok(alone.requirements.find((item) => item.id === 'pq').missing);
  const begun = of({ 'a.js': "crypto.generateKeyPairSync('ec', { namedCurve: 'P-384' });\n\n\n\nkem.generate('ML-KEM-768');\n" });
  assert.equal(state(begun, 'pq'), 'open', 'both halves are there, and a person has to see that they work together');
  assert.equal(state(of({ 'a.js': "createHash('sha512')\n" }), 'pq'), 'none');
});

test('every requirement has a state, and the counts add up', () => {
  for (const level of NCS2.levels) {
    const result = against(scan, level);
    assert.deepEqual(result.requirements.map((item) => item.id), REQUIREMENTS.map((item) => item.id));
    assert.equal(VERDICTS.reduce((sum, word) => sum + result.counts[word], 0), result.total);
    for (const row of result.rows) {
      assert.ok(/^\d(?:-\d+)+$/.test(row.at), `${row.name} has no section`);
      if (row.verdict !== 'accepted') assert.ok(row.why.length, `${row.name} has no reason`);
    }
  }
});

test('an endpoint is judged by what it agreed to', () => {
  const result = against({
    findings: [], endpoints: [{
      endpoint: 'pay.example:443',
      versions: [
        { version: 'TLSv1', supported: false },
        { version: 'TLSv1.2', supported: true, cipher: 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256', group: 'DH 2048' },
        { version: 'TLSv1.3', supported: true, cipher: 'TLS_AES_128_GCM_SHA256', group: 'ECDH X25519' }
      ]
    }],
    sshEndpoints: [{ endpoint: 'pay.example:22', algorithms: { kex: ['curve25519-sha256', 'ext-info-s'], hostKey: ['ssh-ed25519'], cipherServerToClient: ['aes256-gcm@openssh.com'], macServerToClient: [] } }]
  }, 'moderate');
  const verdict = Object.fromEntries(result.rows.map((row) => [row.name, row.verdict]));
  assert.deepEqual(verdict, {
    'TLS 1.2': 'case', 'TLS 1.3': 'accepted', TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256: 'accepted', TLS_AES_128_GCM_SHA256: 'accepted',
    'DH 2048': 'refused', x25519: 'refused', 'curve25519-sha256': 'refused', 'ssh-ed25519': 'refused', 'aes256-gcm@openssh.com': 'accepted'
  });
});

// --------------------------------------------------------------- the report

// What the standard refuses has no place in its own advice.
test('with the standard on, no advice names what the level refuses', () => {
  const REFUSED = {
    moderate: /X25519MLKEM768|sntrup761|ssh-ed25519|rsa-sha2/,
    advanced: /X25519MLKEM768|sntrup761|ssh-ed25519|rsa-sha2|ML-KEM-768|ML-DSA-65|mlkem768|P-256|(?<![\w-])SHA-256/
  };
  for (const level of NCS2.levels) {
    const model = assemble(scan, {}, NOW, { level });
    const said = model.roadmap.actions.flatMap((action) => [action.action, action.detail])
      .concat(model.roadmap.waves.flatMap((wave) => wave.items.map((item) => item.to)))
      .concat(model.standard.rows.map((row) => row.instead))
      .concat(scan.findings.filter((finding) => !finding.contextNote).map((finding) => adviceOf(finding, level)))
      .filter(Boolean);
    assert.ok(said.length > 40);
    for (const text of said) assert.doesNotMatch(text, REFUSED[level], `at ${level}: ${text}`);
  }
});

test('what is offered in the place of a use is accepted at the same level', () => {
  for (const level of NCS2.levels) {
    const suite = insteadOf('suite', level);
    assert.equal(judge({ kind: 'suite', name: suite }, level).verdict, 'accepted');
    assert.equal(judge({ kind: 'group', name: insteadOf('group', level) }, level).verdict, 'accepted');
    for (const kind of ['ssh-kex', 'ssh-key', 'ssh-cipher']) {
      for (const name of insteadOf(kind, level).split(' or ')) assert.equal(judge({ kind, name }, level).verdict, 'accepted', `${name} at ${level}`);
    }
    const [, kem, on] = /^(\S+) beside ECDH on (\S+)$/.exec(insteadOf('agree', level));
    assert.equal(judge({ kind: 'pq', name: kem }, level).verdict, 'beside');
    assert.equal(judge({ kind: 'curve', curve: on }, level).verdict, 'beside');
  }
});

test('without the standard the report stays as it was', () => {
  const model = assemble(scan, {}, NOW);
  assert.equal(model.standard, null);
  assert.ok(!toHtml(model).includes('id="standard"'));
  assert.ok(!toMarkdown(model).includes('NCS-2'));
  assert.ok(model.roadmap.actions.some((action) => action.action.includes('X25519MLKEM768')));
  assert.equal(insteadOfAsset({ algorithm: 'AES-256' }, 'advanced'), null, 'the standard has nothing against it');
});

test('a saved scan remembers the level it was judged at', () => {
  const saved = { ...scan, standard: against(scan, 'advanced') };
  assert.equal(assemble(saved, {}, NOW).standard.level, 'advanced');
  assert.equal(assemble(saved, {}, NOW, { level: 'moderate' }).standard.level, 'moderate');
});

test('both reports carry the standard and the circular in both languages', () => {
  for (const level of NCS2.levels) {
    const model = assemble(scan, {}, NOW, { level });
    for (const locale of ['en', 'ar']) {
      const words = STRINGS[locale];
      for (const text of [toHtml(model, locale), toMarkdown(model, locale)]) {
        for (const part of [words.sectionStandard, words.level[level], words.standardUnseen, words.sectionCircular, '482021280', words.circular.inventory.due, words.circular.assessment.due]) {
          assert.ok(text.includes(part), `${locale} at ${level} has no ${part}`);
        }
        assert.ok(text.includes(NCS2.page[locale]) && text.includes(NCS2.circular.page), 'the sources are linked');
      }
    }
  }
});

test('everything the standard says has its Arabic, with one full stop at the end', () => {
  const said = new Set(REQUIREMENTS.map((item) => item.name));
  const uses = Object.entries(TEXT).flatMap(([kind, list]) => Object.keys(list).map((name) => ({ kind, id: name, name })))
    .concat(['X25519', 'P-256', 'P-384', 'BrainpoolP384r1', null].map((curve) => ({ kind: 'curve', curve, name: 'x', job: 'both' })))
    .concat([2048, 4096, null].flatMap((bits) => [{ kind: 'rsa', bits }, { kind: 'dh', bits }]))
    .concat(['PBKDF2', 'scrypt', 'Argon2', 'bcrypt'].map((name) => ({ kind: 'kdf', name })), { kind: 'kdf', name: 'PBKDF2', iterations: 1000 })
    .concat(['ML-KEM', 'ML-DSA', 'SLH-DSA'].map((name) => ({ kind: 'pq', name })))
    .concat(['iv', 'key', 'random', 'padding', 'dsa', 'mac'].map((kind) => ({ kind, id: kind, name: kind })))
    .concat(['TLS 1.2', 'TLS 1.3', 'old'].map((name) => ({ kind: 'version', name })), { kind: 'ssh-mac', name: 'hmac-sha2-256' }, { kind: 'cipher', name: 'XChaCha20' })
    .concat({ kind: 'suite', name: 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256' });
  for (const level of NCS2.levels) {
    for (const use of uses) {
      for (const why of judge(use, level).why) said.add(why);
      said.add(insteadOfUse(use, level));
    }
    for (const kind of ['tls', 'ssh', 'version']) said.add(insteadOf(kind, level));
    for (const over of [{ publicKey: { algorithm: 'RSA', bits: 1024 }, signatureAlgorithm: 'md5WithRSAEncryption', validTo: '2060-01-01T00:00:00Z' }, { signatureAlgorithm: 'ecdsa-with-SHA256' }, { ca: true, validTo: '2060-01-01T00:00:00Z' }, { ca: true, selfSigned: true, publicKey: { algorithm: 'DSA' }, validTo: '2060-01-01T00:00:00Z' }]) {
      for (const fault of judgeCertificate(certificate(over), level).faults) said.add(fault.why);
    }
    for (const row of against(scan, level).rows) said.add(row.name).add(row.instead);
  }
  for (const finding of [{ algorithm: 'RSA' }, { algorithm: 'DH' }, { algorithm: 'ECDSA' }, { algorithm: 'ECDH' }, { algorithm: 'EC' }, { algorithm: 'EC', curve: 'P-384' }, { algorithm: 'PBKDF2' }, { rule: 'MFT-T003' }, { materialType: 'private-key' }, { materialType: 'initialization-vector' }]) {
    said.add(useOf(finding).name);
  }
  said.delete('');

  assert.deepEqual([...said].filter((text) => arabic(text) === null), [], 'these have no Arabic in src/arabic.js');
  for (const text of said) {
    const written = arabic(text);
    if (text.endsWith('.')) assert.ok(written.endsWith('.'), `no full stop at the end: ${written}`);
    assert.doesNotMatch(written, /[\u0621-\u064a]\. /, `a full stop inside: ${written}`);
    assert.doesNotMatch(written, /[\u064b-\u0652]|؛|,/, `a mark that does not belong: ${written}`);
  }
});

// ------------------------------------------------------------- the register

test('the register has a row for each asset and empty columns for the people', () => {
  const model = assemble(scan, {}, NOW, { level: 'moderate' });
  const rows = registerRows(model);
  assert.equal(rows.filter((row) => row.type === 'protocol' && row.found === 'config/sshd_config').length, 1, 'the settings of SSH in one file are one asset');
  assert.ok(rows.some((row) => row.name === 'ECDH on P-256' && row.uses === 3 && row.verdict === 'refused'));
  assert.ok(!rows.some((row) => /X25519MLKEM768/.test(row.name)), 'a name in a list is not an asset');

  for (const locale of ['en', 'ar']) {
    const text = toRegister(model, locale);
    assert.ok(text.startsWith('\ufeff'), 'a spreadsheet needs the mark to read Arabic');
    const [head, ...lines] = text.trim().split('\r\n');
    for (const name of ['system', 'data', 'sensitivity', 'owner', 'supplier', 'due']) assert.ok(head.includes(STRINGS[locale].register[name]));
    assert.equal(lines.length, rows.length);
    const cells = (line) => line.match(/(?:^|,)(?:"(?:[^"]|"")*"|[^,]*)/g).length;
    for (const line of lines) assert.equal(cells(line), cells(head), line);
  }
  assert.ok(!toRegister(assemble(scan, {}, NOW)).includes('NCS-2'), 'no column for a standard nobody asked for');
});

test('a cell of the register never runs as a formula', () => {
  const hostile = { findings: [{ rule: 'MFT-H001', algorithm: 'MD5', severity: 'high', classical: 'broken', quantum: 'broken', file: '=cmd|calc/a.js', line: 1 }], assets: [] };
  const text = toRegister(assemble(hostile, {}, NOW));
  assert.ok(text.includes(",'=cmd|calc,"), text);
});

// --------------------------------------------------------- the command line

const run = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'bin', 'miftah.js'), ...args], { encoding: 'utf8', cwd: ROOT });

test('the command line judges, writes and fails by the standard', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-ncs2-'));
  const file = (name) => path.join(dir, name);
  const first = run('scan', SAMPLE, '--standard', 'ncs2', '--level', 'advanced', '--json', file('scan.json'), '--register', file('assets.csv'), '--fail-on', 'standard');
  assert.equal(first.status, 1, first.stderr);
  assert.match(first.stdout, /NCS-2:2026 {2}ADVANCED level/);
  assert.equal(JSON.parse(fs.readFileSync(file('scan.json'), 'utf8')).standard.level, 'advanced');
  assert.ok(fs.readFileSync(file('assets.csv'), 'utf8').includes('Owner'));

  // A baseline accepts what is there, so only what comes after it can fail the build.
  const tree = path.join(dir, 'tree');
  fs.mkdirSync(tree);
  fs.writeFileSync(path.join(tree, 'a.js'), "createHash('md5')\n");
  run('baseline', tree, '--baseline', file('base.json'));
  const gate = () => run('scan', tree, '--standard', 'ncs2', '--fail-on', 'standard', '--baseline', file('base.json'), '--quiet').status;
  assert.equal(gate(), 0);
  fs.writeFileSync(path.join(tree, 'b.js'), "createHash('sha1')\n");
  assert.equal(gate(), 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a wrong option says what it takes', () => {
  for (const [args, message] of [
    [['--standard', 'abc'], /--standard takes ncs2, got abc/], [['--standard', 'ncs2', '--level', 'high'], /--level takes moderate or advanced, got high/],
    [['--level', 'advanced'], /--level belongs to --standard ncs2/], [['--fail-on', 'standard'], /needs --standard ncs2/]
  ]) {
    const { status, stderr } = run('scan', SAMPLE, '--quiet', ...args);
    assert.equal(status, 2, args.join(' '));
    assert.match(stderr, message);
  }
});

test('the committed settings can name the standard and its level', () => {
  const good = parseConfig('{ "standard": "ncs2", "level": "advanced", "failOn": "standard" }');
  assert.deepEqual([good.standard, good.level, good.failOn, good.errors], ['ncs2', 'advanced', 'standard', []]);
  const bad = parseConfig('{ "standard": "ncs9", "level": "top" }');
  assert.equal(bad.errors.length, 2);
  assert.deepEqual([bad.standard, bad.level], [null, null]);
});
