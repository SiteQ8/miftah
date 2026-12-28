// Keystores: JKS, JCEKS and PKCS#12.
//
// A Java keystore leaves its certificates in the clear and encrypts only the private
// keys, so they are read without a password. A PKCS#12 file usually encrypts its
// certificates too. Without the password this still says how the file is protected,
// and it says that the certificates were not read.
//
// Private keys are counted and never decrypted.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { lookup } from './catalog.js';

const EXTENSIONS = new Set(['.jks', '.jceks', '.keystore', '.truststore', '.ks', '.p12', '.pfx', '.bks', '.bcfks']);

// One password per line. They come from the environment, because an option on the
// command line can be read by everyone on the machine.
export const STORE_VARIABLE = 'MIFTAH_STORE_PASSWORD';

export function isKeystore(name) {
  return EXTENSIONS.has(path.extname(String(name)).toLowerCase());
}

export function storePasswords(env = process.env) {
  const given = env[STORE_VARIABLE];
  return given ? given.split(/\r?\n/).filter(Boolean) : [];
}

const JKS_MAGIC = 0xfeedfeed;
const JCEKS_MAGIC = 0xcececece;

// ---------------------------------------------------------------- JKS and JCEKS

function readJava(raw, format) {
  let at = 4;
  const need = (n) => {
    if (n < 0 || at + n > raw.length) throw new Error('the file ends in the middle of an entry');
  };
  const int = () => { need(4); at += 4; return raw.readUInt32BE(at - 4); };
  const bytes = (n) => { need(n); at += n; return raw.subarray(at - n, at); };
  const word = () => { need(2); const n = raw.readUInt16BE(at); at += 2; return bytes(n).toString('utf8'); };

  const store = { format, certificates: [], privateKeys: 0, secretKeys: 0, protection: [], locked: false, reason: null };
  const version = int();
  const count = int();
  const certificate = () => {
    if (version >= 2) word();
    store.certificates.push(Buffer.from(bytes(int())));
  };

  for (let i = 0; i < count; i += 1) {
    const tag = int();
    word();
    bytes(8);
    if (tag === 1) {
      store.privateKeys += 1;
      bytes(int());
      const chain = int();
      for (let n = 0; n < chain; n += 1) certificate();
    } else if (tag === 2) {
      certificate();
    } else if (tag === 3) {
      // A secret key is a serialised Java object with no length in front of it, so
      // nothing after it can be found.
      store.secretKeys += 1;
      if (i < count - 1) {
        store.locked = true;
        store.reason = `${count - i - 1} entries after a secret key could not be read`;
      }
      break;
    } else {
      throw new Error(`entry of unknown type ${tag}`);
    }
  }

  store.protection = format === 'JKS'
    ? [{ use: 'keys', name: 'SHA-1', algorithm: 'SHA-1' }]
    : [{ use: 'keys', name: '3DES with MD5', algorithm: '3DES' }];
  return store;
}

// ------------------------------------------------------------------- PKCS#12

// Just enough DER for this format.
function element(buffer, start = 0) {
  if (start + 2 > buffer.length) throw new Error('not a PKCS#12 file');
  const tag = buffer[start];
  let length = buffer[start + 1];
  let head = 2;
  if (length === 0x80) throw new Error('written with indefinite lengths, which this reader does not follow');
  if (length > 0x80) {
    const n = length - 0x80;
    if (n > 4 || start + 2 + n > buffer.length) throw new Error('not a PKCS#12 file');
    length = buffer.readUIntBE(start + 2, n);
    head += n;
  }
  const end = start + head + length;
  if (end > buffer.length) throw new Error('the file is cut short');
  return { tag, body: buffer.subarray(start + head, end), end };
}

function children(buffer) {
  const list = [];
  for (let at = 0; at < buffer.length;) {
    const item = element(buffer, at);
    list.push(item);
    at = item.end;
  }
  return list;
}

function oid(body) {
  const parts = [];
  let value = 0;
  for (const byte of body) {
    value = value * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) {
      if (parts.length) parts.push(value);
      else {
        const first = Math.min(2, Math.floor(value / 40));
        parts.push(first, value - first * 40);
      }
      value = 0;
    }
  }
  return parts.join('.');
}

const integer = (body) => body.reduce((sum, byte) => sum * 256 + byte, 0);

const DATA = '1.2.840.113549.1.7.1';
const ENCRYPTED = '1.2.840.113549.1.7.6';
const BAG = { '1.2.840.113549.1.12.10.1.1': 'key', '1.2.840.113549.1.12.10.1.2': 'key', '1.2.840.113549.1.12.10.1.3': 'certificate' };
const PBES2 = '1.2.840.113549.1.5.13';
const OLD_PBE = {
  '1.2.840.113549.1.12.1.1': { name: 'RC4', algorithm: 'RC4' },
  '1.2.840.113549.1.12.1.2': { name: 'RC4 with a 40 bit key', algorithm: 'RC4' },
  '1.2.840.113549.1.12.1.3': { name: '3DES', algorithm: '3DES', cipher: 'des-ede3-cbc', key: 24, iv: 8 },
  '1.2.840.113549.1.12.1.4': { name: '3DES with two keys', algorithm: '3DES' },
  '1.2.840.113549.1.12.1.5': { name: 'RC2', algorithm: 'RC2' },
  '1.2.840.113549.1.12.1.6': { name: 'RC2 with a 40 bit key', algorithm: 'RC2' }
};
const CIPHER = {
  '2.16.840.1.101.3.4.1.2': { name: 'AES-128', algorithm: 'AES-128', cipher: 'aes-128-cbc', key: 16 },
  '2.16.840.1.101.3.4.1.22': { name: 'AES-192', algorithm: 'AES-192', cipher: 'aes-192-cbc', key: 24 },
  '2.16.840.1.101.3.4.1.42': { name: 'AES-256', algorithm: 'AES-256', cipher: 'aes-256-cbc', key: 32 },
  '1.2.840.113549.3.7': { name: '3DES', algorithm: '3DES', cipher: 'des-ede3-cbc', key: 24 }
};
const PRF = {
  '1.2.840.113549.2.7': 'sha1', '1.2.840.113549.2.8': 'sha224', '1.2.840.113549.2.9': 'sha256',
  '1.2.840.113549.2.10': 'sha384', '1.2.840.113549.2.11': 'sha512'
};
const DIGEST = {
  '1.2.840.113549.2.5': 'MD5', '1.3.14.3.2.26': 'SHA-1', '2.16.840.1.101.3.4.2.1': 'SHA-256',
  '2.16.840.1.101.3.4.2.2': 'SHA-384', '2.16.840.1.101.3.4.2.3': 'SHA-512'
};

function readScheme(body) {
  const [id, parameters] = children(body);
  const name = oid(id.body);
  if (OLD_PBE[name]) {
    const [salt, rounds] = children(parameters.body);
    return { ...OLD_PBE[name], old: true, salt: salt.body, rounds: integer(rounds.body) };
  }
  if (name !== PBES2) return { name: `scheme ${name}`, algorithm: null };
  const [kdf, encryption] = children(parameters.body);
  const [kdfId, kdfParameters] = children(kdf.body);
  const [cipherId, iv] = children(encryption.body);
  const found = CIPHER[oid(cipherId.body)] || { name: `cipher ${oid(cipherId.body)}`, algorithm: null };
  if (oid(kdfId.body) !== '1.2.840.113549.1.5.12') return { name: found.name, algorithm: found.algorithm };
  const [salt, rounds, ...rest] = children(kdfParameters.body);
  const prf = rest.find((item) => item.tag === 0x30);
  return { ...found, salt: salt.body, rounds: integer(rounds.body), ivBytes: iv.body, prf: prf ? PRF[oid(children(prf.body)[0].body)] : 'sha1' };
}

// The key derivation of RFC 7292, appendix B.2, with SHA-1. The older schemes use it.
function deriveOld(password, salt, rounds, id, size) {
  const block = 64;
  const text = Buffer.from(`${password}\0`, 'utf16le').swap16();
  const fill = (source) => {
    const out = Buffer.alloc(source.length ? block * Math.ceil(source.length / block) : 0);
    for (let i = 0; i < out.length; i += 1) out[i] = source[i % source.length];
    return out;
  };
  const input = Buffer.concat([fill(salt), fill(text)]);
  const parts = [];
  for (let have = 0; have < size; have += 20) {
    let hash = crypto.createHash('sha1').update(Buffer.alloc(block, id)).update(input).digest();
    for (let i = 1; i < rounds; i += 1) hash = crypto.createHash('sha1').update(hash).digest();
    parts.push(hash);
    const add = fill(hash).subarray(0, block);
    for (let at = 0; at < input.length; at += block) {
      let carry = 1;
      for (let i = block - 1; i >= 0; i -= 1) {
        carry += input[at + i] + add[i];
        input[at + i] = carry & 0xff;
        carry >>= 8;
      }
    }
  }
  return Buffer.concat(parts).subarray(0, size);
}

// A file can ask for any number of rounds, and it should not be able to hold up a scan.
const MOST_ROUNDS = 5000000;

function decrypt(scheme, data, password) {
  if (!scheme.cipher || !scheme.salt || !(scheme.rounds > 0) || scheme.rounds > MOST_ROUNDS) return null;
  try {
    const key = scheme.old
      ? deriveOld(password, scheme.salt, scheme.rounds, 1, scheme.key)
      : crypto.pbkdf2Sync(password, scheme.salt, scheme.rounds, scheme.key, scheme.prf);
    const iv = scheme.old ? deriveOld(password, scheme.salt, scheme.rounds, 2, scheme.iv) : scheme.ivBytes;
    const cipher = crypto.createDecipheriv(scheme.cipher, key, iv);
    const plain = Buffer.concat([cipher.update(data), cipher.final()]);
    children(element(plain).body);
    return plain;
  } catch {
    return null;
  }
}

function readPkcs12(raw, passwords) {
  const store = { format: 'PKCS#12', certificates: [], privateKeys: 0, secretKeys: 0, protection: [], locked: false, reason: null };
  const outer = element(raw);
  if (outer.tag !== 0x30) throw new Error('not a PKCS#12 file');
  const [version, authenticated, mac] = children(outer.body);
  if (!version || version.tag !== 0x02 || !authenticated) throw new Error('not a PKCS#12 file');
  const [kind, wrapped] = children(authenticated.body);
  if (oid(kind.body) !== DATA) throw new Error('signed in place of protected by a password, which this reader does not follow');

  const protect = (use, scheme) => {
    if (!store.protection.some((item) => item.use === use && item.name === scheme.name)) {
      store.protection.push({ use, name: scheme.name, algorithm: scheme.algorithm });
    }
  };

  const bags = (contents) => {
    for (const bag of children(element(contents).body)) {
      const [id, value] = children(bag.body);
      const type = BAG[oid(id.body)];
      if (type === 'key') {
        store.privateKeys += 1;
        if (oid(id.body).endsWith('.1.2')) protect('keys', readScheme(children(element(value.body).body)[0].body));
      } else if (type === 'certificate') {
        const [, content] = children(element(value.body).body);
        store.certificates.push(Buffer.from(element(content.body).body));
      }
    }
  };

  for (const part of children(element(element(wrapped.body).body).body)) {
    const [id, content] = children(part.body);
    if (oid(id.body) === DATA) {
      bags(element(content.body).body);
    } else if (oid(id.body) === ENCRYPTED) {
      const [, info] = children(element(content.body).body);
      const [, algorithm, data] = children(info.body);
      const scheme = readScheme(algorithm.body);
      protect('certificates', scheme);
      let plain = null;
      for (const password of passwords) {
        plain = decrypt(scheme, data.body, password);
        if (plain) break;
      }
      if (plain) bags(plain);
      else {
        store.locked = true;
        store.reason = !passwords.length ? 'its certificates are encrypted and no password was given'
          : scheme.cipher ? 'no password that was given opens it'
            : `its certificates are encrypted with ${scheme.name}, which this reader does not open`;
      }
    } else {
      store.locked = true;
      store.reason = 'part of it is encrypted to a certificate';
    }
  }

  if (mac) {
    const [digest] = children(mac.body);
    const name = DIGEST[oid(children(children(digest.body)[0].body)[0].body)];
    if (name) store.protection.push({ use: 'integrity', name, algorithm: name });
  }
  return store;
}

export function parseKeystore(raw, passwords = []) {
  const magic = raw.length >= 12 ? raw.readUInt32BE(0) : 0;
  if (magic === JKS_MAGIC) return readJava(raw, 'JKS');
  if (magic === JCEKS_MAGIC) return readJava(raw, 'JCEKS');
  return readPkcs12(raw, passwords);
}

// Never throws. A store that cannot be read is a gap in the inventory, and it has to
// show up as one.
export function readKeystore(file, passwords = storePasswords()) {
  try {
    return parseKeystore(fs.readFileSync(file), passwords);
  } catch (error) {
    return { format: null, certificates: [], privateKeys: 0, secretKeys: 0, protection: [], locked: true, reason: error.message };
  }
}

// ------------------------------------------------------------------- findings

const WEAK = new Set(['RC4', 'RC2', '3DES', 'MD5']);

export const STORE_ADVICE = {
  java: 'Convert it to PKCS#12 with keytool -importkeystore -deststoretype pkcs12. The old Java formats protect the private keys with SHA-1 or 3DES.',
  weak: 'Export it again with AES-256 and SHA-256, which OpenSSL 3 and keytool from Java 17 use on their own.',
  locked: 'Its certificates are missing from this inventory. Give the password in MIFTAH_STORE_PASSWORD, or list them another way.'
};

// The two verdicts of the catalogue, so a keystore says what the code says.
const verdicts = (algorithm) => {
  const { classical, quantum } = lookup(algorithm);
  return { algorithm, classical, quantum };
};

export function keystoreFindings(store, file) {
  const findings = [];
  const at = { file, line: 1, column: 1 };
  const held = store.locked
    ? `private keys ${store.privateKeys}, certificates not all read`
    : `private keys ${store.privateKeys}, certificates ${store.certificates.length}`;

  if (store.format === 'JKS' || store.format === 'JCEKS') {
    findings.push({
      rule: 'MFT-K010', title: `Keystore in the old ${store.format} format`, severity: 'medium',
      ...verdicts(store.protection[0].algorithm),
      advice: STORE_ADVICE.java, detail: held, evidence: store.format, ...at
    });
  } else {
    const weak = store.protection.filter((item) => WEAK.has(item.algorithm));
    for (const item of weak) {
      if (weak.findIndex((other) => other.algorithm === item.algorithm) !== weak.indexOf(item)) continue;
      const short = /40 bit|RC4/.test(item.name);
      findings.push({
        rule: 'MFT-K011', title: `Keystore protected with ${item.name}`, severity: short ? 'high' : 'medium',
        ...verdicts(item.algorithm),
        advice: STORE_ADVICE.weak, detail: held, evidence: item.name, ...at
      });
    }
  }
  if (store.locked) {
    findings.push({
      rule: 'MFT-K012', title: 'Keystore not read in full', severity: 'low',
      advice: STORE_ADVICE.locked, detail: store.reason, evidence: store.format || 'unknown format', ...at
    });
  }
  return findings;
}

export default readKeystore;
