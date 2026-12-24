// The names a line gives to a protocol, a key or a cipher, as they are written there:
// the suites and groups of TLS, what SSH may use, the curve of a key and the mode of a
// cipher. The rules say what a line does wrong. This says what it asks for, which is what
// a standard with a list of accepted names is read against.

import { canonicalCurve, canonicalGroup, standardSuite } from './ncs2.js';

const EDGE = '(?<![A-Za-z0-9])';
const END = '(?![A-Za-z0-9])';

// ECDHE-RSA-AES128-GCM-SHA256 of OpenSSL, AES256-SHA, DES-CBC3-SHA
const OPENSSL_SUITE = new RegExp(
  `(?<![A-Za-z0-9_-])(?:(?:ECDHE|DHE|EDH|ECDH|ADH|AECDH|PSK|SRP)-)?(?:(?:RSA|ECDSA|DSS)-)?`
  + '(?:(?:AES|CAMELLIA|ARIA)-?(?:128|256)|CHACHA20|DES-CBC3?|RC4(?:-\\d+)?|SEED|IDEA-CBC|NULL)'
  + '(?:-(?:GCM|CBC))?-(?:SHA(?:256|384)?|MD5|CCM8?|POLY1305(?:-SHA256)?)(?![A-Za-z0-9_-])', 'g');
const STANDARD_SUITE = /(?<![A-Za-z0-9])TLS[_-](?:(?:[A-Z0-9]+[_-])+WITH[_-]|AES[_-]|CHACHA20[_-])[A-Z0-9_-]*[A-Z0-9](?![A-Za-z0-9])/g;

// ssl_ecdh_curve X25519:secp384r1, Groups = ..., ecdhCurve: '...', CurvePreferences: ...
const GROUPS = /(?:ssl_ecdh_curve|ssl_groups|SSLOpenSSLConfCmd\s+(?:Curves|Groups|ECDHParameters)|^\s*(?:Curves|Groups)(?=\s*=)|ssl-default-(?:bind|server)-curves|^\s*bind\s.*\scurves|tls_eecdh_(?:auto_curves|strong_curve|ultra_curve)|ecdhCurve|jdk\.tls\.namedGroups|CurvePreferences|set1_(?:groups|curves)(?:_list)?|ecdh_curves)(?![A-Za-z0-9_])([^;#]*)/i;
const KNOWN_GROUP = /^(?:secp(?:192|224|256|384|521)r1|secp256k1|x25519|x448|brainpoolP\d+r1|ffdhe\d+|MLKEM\d+|X25519MLKEM768|SecP256r1MLKEM768|SecP384r1MLKEM1024|X448MLKEM1024|X25519Kyber768)$/;

// The lists of sshd_config and ssh_config, and the same given to ssh with -o
const SSH = /(?:^\s*|-o\s*["']?)(KexAlgorithms|HostKeyAlgorithms|PubkeyAccepted(?:KeyTypes|Algorithms)|HostbasedAccepted(?:KeyTypes|Algorithms)|CASignatureAlgorithms|Ciphers|MACs)(?:\s*=\s*|\s+)["']?[+^]?([^\s"'#]+)/i;
const SSH_KIND = { kexalgorithms: 'ssh-kex', ciphers: 'ssh-cipher', macs: 'ssh-mac' };
const SSH_NAME = {
  'ssh-kex': /^(?:curve25519-|curve448-|ecdh-sha2-|diffie-hellman-|mlkem|sntrup|kexguess|rsa\d+-sha)/i,
  'ssh-key': /^(?:ssh-|ecdsa-sha2-|rsa-sha2-|sk-|x509v3-|webauthn-sk-)/i,
  'ssh-cipher': /^(?:aes\d+-|aead_aes_|chacha20-poly1305|3des-|arcfour|blowfish-|cast128-|rijndael-|camellia\d+-)/i,
  'ssh-mac': /^(?:hmac-|umac-|aead_)/i
};

// aes-256-cbc, AES/GCM/NoPadding, AES.MODE_CTR, modes.XTS(, CipherMode.CBC, cipher.NewGCM(.
// ECB has a rule of its own, so it is not read a second time.
const MODES = [
  new RegExp(`${EDGE}(?:aes|camellia|aria|sm4|des[-_]?ede3?|3des)[-_]?(?:128|192|256)?[-_](cbc|ctr|gcm|ccm|cfb|ofb|xts|siv|ocb)\\d*${END}`, 'gi'),
  new RegExp(`${EDGE}(?:AES|DESede|Camellia)(?:_\\d{3})?/(CBC|CTR|GCM|CCM|CFB|OFB|XTS|SIV)\\d*/`, 'gi'),
  /\b(?:MODE_|modes\.)(CBC|CTR|GCM|CCM|CFB|OFB|XTS|SIV|OCB|EAX)\b/g,
  /\bCipherMode\.(CBC|CFB|OFB|CTS)\b/g,
  /\bAes(Gcm|Ccm)\b/g,
  /\bcipher\.New(CBC|GCM|CTR|OFB|CFB)/g,
  /\bAES\.(GCM)\b/g
];

const TLS12 = /TLSv?1[._]2(?![0-9])|VersionTLS12(?![0-9])|SecurityProtocolType\.Tls12(?![0-9])/;

const CURVE = new RegExp(
  `${EDGE}(?:secp(?:192|224|256|384|521)r1|secp256k1|prime(?:192|256)v1|brainpoolP(?:160|192|224|256|320|384|512)[rt]1`
  + `|nistp-?(?:192|224|256|384|521)|P-(?:192|224|256|384|521)|Curve\\.?P(?:256|384|521)|elliptic\\.P(?:224|256|384|521)|ES(?:256|384|512))${END}`, 'i');
const JWT_CURVE = { es256: 'P-256', es384: 'P-384', es512: 'P-521' };

// The curve a line names, or null.
export function curveOnLine(line) {
  const match = CURVE.exec(line);
  if (!match) return null;
  const word = match[0];
  return JWT_CURVE[word.toLowerCase()] || canonicalCurve(word.replace(/^(?:Curve\.?|elliptic\.)/i, ''));
}

// Most lines of a tree name nothing of the kind, and one look tells.
const WORTH = /aes|tls|curve|group|cipher|macs|algorithms|mode|des|camellia|aria|sm4|rc4|seed|idea|null|chacha/i;

// `used` is the line without what it switches off, as long as the line itself, so a name
// found there is taken from the line as the author wrote it.
export function namesOnLine(line, used = line) {
  if (!WORTH.test(line)) return [];
  const names = [];
  let rest = used;
  const put = (kind, name) => {
    if (!names.some((item) => item.kind === kind && item.name === name)) names.push({ kind, name });
  };
  const takeOut = (index, length) => {
    rest = rest.slice(0, index) + ' '.repeat(length) + rest.slice(index + length);
  };

  for (const pattern of [STANDARD_SUITE, OPENSSL_SUITE]) {
    for (const match of rest.matchAll(pattern)) {
      const written = line.slice(match.index, match.index + match[0].length);
      put('suite', standardSuite(written) || written);
      takeOut(match.index, match[0].length);
    }
  }

  const groups = GROUPS.exec(rest);
  if (groups) {
    for (const word of groups[1].split(/[\s:,/|"'`[\]{}()=]+/)) {
      // OpenSSL 3.5 puts signs before a name, and a dash takes the group out.
      const name = canonicalGroup(word.replace(/^[*?]+/, '').replace(/^(?:tls\.)?(?:Curve(?=P\d))?/, ''));
      if (!word.startsWith('-') && KNOWN_GROUP.test(name)) put('group', name);
    }
    takeOut(groups.index, groups[0].length);
  }

  const ssh = SSH.exec(rest);
  if (ssh) {
    const kind = SSH_KIND[ssh[1].toLowerCase()] || 'ssh-key';
    const found = ssh[2].split(',').map((word) => word.replace(/^[+^]/, '')).filter((word) => SSH_NAME[kind].test(word) && !/[*?]/.test(word));
    for (const name of found) put(kind, name);
    if (found.length) takeOut(ssh.index, ssh[0].length);
  }

  for (const pattern of MODES) {
    for (const match of rest.matchAll(pattern)) put('mode', match[1].toUpperCase());
  }
  if (TLS12.test(rest)) put('version', 'TLS 1.2');
  return names;
}
