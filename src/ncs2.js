// The National Cryptographic Standards of Saudi Arabia, NCS-2:2026, as far as a scan can
// judge by them. A number such as 2-4-3 is a section of the standard, so every verdict here
// can be read against its text.
//
// Nothing is imported here, because the console carries this file inside its page.

export const NCS2 = {
  id: 'ncs2',
  name: 'NCS-2:2026',
  authority: 'National Cybersecurity Authority',
  published: '2026-12-13',
  levels: ['moderate', 'advanced'],
  page: {
    en: 'https://nca.gov.sa/en/regulatory-documents/frameworks-and-standard-list/ncs/',
    ar: 'https://nca.gov.sa/ar/regulatory-documents/frameworks-and-standard-list/ncs/'
  },
  // The circular of the Saudi Central Bank on quantum computing, for the institutions it supervises.
  circular: {
    number: '482021280',
    page: 'https://rulebook.sama.gov.sa/en/enhancement-operational-resilience-address-quantum-computing-risks'
  }
};

// What can be said of a use, from the worst to the best.
//   refused   the level does not accept it
//   look      the scan cannot tell, a person has to look
//   beside    accepted, but only in a hybrid: a classical algorithm beside a post quantum one
//   case      accepted in a case the standard names, and not in general
//   accepted  accepted as it is
export const VERDICTS = ['refused', 'look', 'beside', 'case', 'accepted'];

const LIST = 'It is not on the list of the standard.';
const LEFT = 'This curve left the standard with this version.';
const LOWER = 'It is accepted at MODERATE only.';
const NEEDS_PQ = 'A classical algorithm needs a post quantum one beside it.';
const NEEDS_CLASSICAL = 'A post quantum algorithm needs an accepted classical one beside it.';
const SMALL = 'It is accepted only for devices with few resources.';
const UNREAD = 'The settings are not read here.';
const CURVE_384 = 'ADVANCED takes this curve only where no stronger one can be used, as in TLS.';
const HASH_384 = 'ADVANCED takes this hash only where no stronger one can be used, as in TLS.';

const say = (verdict, at, ...why) => ({ verdict, at, why });
const byLevel = (level, moderate, advanced) => (level === 'advanced' ? advanced : moderate);

// ------------------------------------------------------------------ primitives

const HASHES = {
  'SHA-256': ['2-3-1', 'moderate'],
  'SHA-512/256': ['2-3-1', 'moderate'],
  'SHA-384': ['2-3-1', 'case'],
  'SHA-512': ['2-3-1', 'both'],
  'SHA3-256': ['2-3-2', 'moderate'],
  'SHA3-384': ['2-3-2', 'case'],
  'SHA3-512': ['2-3-2', 'both'],
  SHAKE128: ['2-3-3', 'moderate'],
  SHAKE256: ['2-3-3', 'both']
};

function hash(name, level) {
  const known = HASHES[name];
  if (!known) return say('refused', '2-3', LIST);
  const [at, reach] = known;
  if (level !== 'advanced' || reach === 'both') return say('accepted', at);
  return reach === 'case' ? say('case', at, HASH_384) : say('refused', at, LOWER);
}

function cipher(name, level) {
  if (name === 'ChaCha20') return say('accepted', '2-1-3');
  if (name === 'XChaCha20') return say('look', '2-1-3', 'The standard names ChaCha20 as in RFC 8439, and this is a variant with a longer nonce.');
  const block = /^(AES|Camellia|Serpent)-(\d+)$/.exec(name);
  if (block) {
    const at = { AES: '2-2-1', Camellia: '2-2-2', Serpent: '2-2-3' }[block[1]];
    return Number(block[2]) >= 256 || level !== 'advanced' ? say('accepted', at) : say('refused', at, 'ADVANCED asks for a key of 256 bits.');
  }
  return say('refused', name === 'RC4' ? '2-1' : '2-2', LIST);
}

const MODES = { CTR: '3-1-1', CBC: '3-1-2', OFB: '3-1-3', CFB: '3-1-4', XTS: '3-1-6', GCM: '3-2-1', CCM: '3-2-2' };

function mode(name, level) {
  const at = MODES[name];
  if (!at) return say('refused', '3-1', LIST);
  if (name === 'CBC' && level === 'advanced') return say('refused', at, LOWER);
  if (name === 'XTS') return say('case', at, 'It is accepted for data at rest, to encrypt disks.');
  return say('accepted', at);
}

// A curve on its own, before anything is said about what stands beside it.
const CURVES = {
  'P-384': 'case', BrainpoolP384r1: 'moderate', 'P-521': 'both', Curve448: 'both', BrainpoolP512r1: 'both',
  'P-256': 'left', BrainpoolP256r1: 'left', Curve25519: 'left'
};

function curve(name, level) {
  if (!name) return say('look', '2-4-3', 'The curve is not stated here.', 'P-256 and Curve25519 are no longer accepted.');
  const reach = CURVES[name];
  if (!reach) return say('refused', '2-4-3', LIST);
  if (reach === 'left') return say('refused', '2-4-3', LEFT);
  if (level === 'advanced' && reach === 'moderate') return say('refused', '2-4-3', LOWER);
  return say('beside', '2-4-3', ...(level === 'advanced' && reach === 'case' ? [CURVE_384] : []), NEEDS_PQ);
}

// RSA and Diffie-Hellman over a finite field stand under the same rule.
function modulus(at, bits, level) {
  if (level === 'advanced') return say('refused', at, LOWER);
  if (!bits) return say('look', at, 'The length of the key is not stated here, and it has to be 3072 bits or more.');
  if (bits < 3072) return say('refused', at, 'The key has to be 3072 bits or more.');
  return say('beside', at, NEEDS_PQ, 'A later version of the standard will not accept it.');
}

// name: [section, the verdict at MODERATE, the verdict at ADVANCED]
const POST_QUANTUM = {
  'ML-KEM-512': ['2-5-4', 'small', 'small'], 'ML-KEM-768': ['2-5-4', 'yes', 'ML-KEM-1024'], 'ML-KEM-1024': ['2-5-4', 'yes', 'yes'],
  'ML-DSA-44': ['2-5-6', 'small', 'small'], 'ML-DSA-65': ['2-5-6', 'yes', 'ML-DSA-87'], 'ML-DSA-87': ['2-5-6', 'yes', 'yes'],
  'FrodoKEM-976': ['2-5-5', 'yes', 'FrodoKEM-1344'], 'FrodoKEM-1344': ['2-5-5', 'yes', 'yes'],
  'SLH-DSA-128': ['2-5-7', 'yes', 'SLH-DSA-256'], 'SLH-DSA-192': ['2-5-7', 'yes', 'SLH-DSA-256'], 'SLH-DSA-256': ['2-5-7', 'yes', 'yes']
};

function postQuantum(name, level) {
  const open = { 'ML-KEM': ['2-5-4', 'ML-KEM-768', 'ML-KEM-1024'], 'ML-DSA': ['2-5-6', 'ML-DSA-65', 'ML-DSA-87'], 'SLH-DSA': ['2-5-7', 'SLH-DSA-128', 'SLH-DSA-256'] }[name];
  if (open) return say('look', open[0], `The size is not stated here, and the least is ${byLevel(level, open[1], open[2])}.`);
  if (name === 'XMSS' || name === 'LMS') return say('accepted', '3-8-3');
  if (/^(?:Kyber|Dilithium|SPHINCS)/.test(name)) return say('refused', '2-5', 'The standard names the published algorithm, and this is the draft that came before it.');
  const known = POST_QUANTUM[name];
  if (!known) return say('refused', '2-5', LIST);
  const word = byLevel(level, known[1], known[2]);
  if (word === 'small') return say('case', known[0], SMALL);
  if (word !== 'yes') return say('refused', known[0], `ADVANCED asks for ${word}.`);
  return say('beside', known[0], NEEDS_CLASSICAL);
}

// The groups of TLS that hold a classical and a post quantum half.
const HYBRIDS = { X25519MLKEM768: 'Curve25519', SecP256r1MLKEM768: 'P-256', X25519Kyber768: 'Curve25519', SecP384r1MLKEM1024: null };

function hybrid(name) {
  if (!(name in HYBRIDS)) return say('refused', '2-5', LIST);
  const half = HYBRIDS[name];
  // The standard lists no groups for TLS, so its rule for a hybrid decides.
  return half
    ? say('refused', '2-5-2', `Its classical half is ${half}, which left the standard with this version.`, 'The standard lists no groups for TLS, so this verdict follows from its rule for a hybrid.')
    : say('accepted', '2-5-2');
}

function derivation(name, data, level) {
  if (/^PBKDF2/.test(name)) {
    if (level === 'advanced') return say('refused', '3-5-7', LOWER);
    if (!data.iterations) return say('look', '3-5-7', 'The number of iterations is not stated here, and it has to be 600000 or more.');
    return data.iterations >= 600000 ? say('accepted', '3-5-7') : say('refused', '3-5-7', 'It has to run 600000 iterations or more.');
  }
  if (name === 'Argon2') {
    return say('look', '3-5-9', UNREAD, byLevel(level, 'The least is 64 MB of memory, 3 passes and 4 lanes.', 'The least is 1 GB of memory, 4 passes and 4 lanes.'));
  }
  if (name === 'scrypt') {
    return say('look', '3-5-8', UNREAD, byLevel(level, 'The least is N of 32768 with r of 8 and p of 1.', 'The least is N of 131072 with r of 8 and p of 1.'));
  }
  return say('refused', '3-5', LIST);
}

// ------------------------------------------------------------------- protocols

const NEEDS_SAFE = 'It is on the list for SSH, but every protocol has to be safe against a quantum computer, so use one of the mlkem names.';

const SSH = {
  'ssh-kex': ['4-5-3',
    ['mlkem768nistp256-sha256', 'mlkem768x25519-sha256', 'mlkem512-sha256', 'mlkem768-sha256', 'ecdh-sha2-nistp384'],
    ['mlkem1024nistp384-sha384', 'mlkem1024-sha384', 'curve448-sha512', 'ecdh-sha2-nistp521']],
  'ssh-key': ['4-5-2', ['ecdsa-sha2-nistp384'], ['ecdsa-sha2-nistp521', 'ssh-ed448']],
  'ssh-cipher': ['4-5-4', ['aes128-gcm', 'aead_aes_128_gcm'], ['aes256-gcm', 'aead_aes_256_gcm', 'chacha20-poly1305']]
};

function ssh(kind, name, level) {
  const plain = name.toLowerCase().replace(/@.*$/, '').replace(/-cert-v\d+$/, '');
  if (kind === 'ssh-mac') {
    if (/md5|sha1|umac|ripemd/.test(plain)) return say('refused', '4-5-4', LIST);
    return say('look', '4-5-4', 'The list for SSH holds only ciphers that authenticate the message themselves, so this name has no use beside them.');
  }
  const [at, moderate, advanced] = SSH[kind];
  if (advanced.includes(plain) || (level !== 'advanced' && moderate.includes(plain))) {
    return kind === 'ssh-kex' && !/mlkem/.test(plain) ? say('beside', at, NEEDS_SAFE) : say('accepted', at);
  }
  return say('refused', at, moderate.includes(plain) ? LOWER : LIST);
}

const SUITES = {
  moderate: [
    'TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256', 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA384', 'TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256',
    'TLS_ECDHE_ECDSA_WITH_AES_128_CCM', 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256', 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA384',
    'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256', 'TLS_AES_128_GCM_SHA256'
  ],
  advanced: [
    'TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384', 'TLS_ECDHE_ECDSA_WITH_AES_256_CCM', 'TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256',
    'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384', 'TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256', 'TLS_AES_256_GCM_SHA384', 'TLS_CHACHA20_POLY1305_SHA256'
  ]
};

// ECDHE-RSA-AES128-SHA256 of OpenSSL is TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256 in the standard.
export function standardSuite(name) {
  const text = String(name).replace(/-/g, '_').toUpperCase();
  if (/^TLS_/.test(text)) return text;
  const parts = /^(ECDHE|DHE|EDH)_(RSA|ECDSA|DSS)_(.+)$/.exec(text);
  if (!parts) return null;
  const rest = /^AES(128|256)(?:_(GCM|CCM))?(?:_(SHA256|SHA384|SHA))?$/.exec(parts[3]);
  if (/^CHACHA20_POLY1305/.test(parts[3])) return `TLS_${parts[1]}_${parts[2]}_WITH_CHACHA20_POLY1305_SHA256`;
  if (!rest) return null;
  return `TLS_${parts[1]}_${parts[2]}_WITH_AES_${rest[1]}_${rest[2] || 'CBC'}${rest[3] ? `_${rest[3]}` : ''}`;
}

function suite(name, level) {
  const full = standardSuite(name);
  const at = /^TLS_(?:AES|CHACHA20)/.test(full || '') ? byLevel(level, '4-3-5', '4-3-6') : byLevel(level, '4-3-3', '4-3-4');
  if (SUITES.advanced.includes(full)) return say('accepted', at);
  if (!SUITES.moderate.includes(full)) return say('refused', '4-3', LIST);
  if (level === 'advanced') return say('refused', '4-3', LOWER);
  return /_CBC_/.test(full) ? say('case', at, 'It is accepted together with the encrypt_then_mac extension.') : say('accepted', at);
}

function group(name, level) {
  if (name in HYBRIDS) return hybrid(name);
  if (/^MLKEM/.test(name)) return postQuantum(name.replace('MLKEM', 'ML-KEM-'), level);
  if (/^ffdhe/.test(name)) return modulus('2-4-2', Number(name.slice(5)), level);
  return curve(canonicalCurve(name), level);
}

const VERSIONS = {
  'TLS 1.3': () => say('accepted', '4-3-1'),
  'TLS 1.2': () => say('case', '4-3-1', 'It is accepted for old clients with the suites of the list, and it has no post quantum key exchange.')
};

// ------------------------------------------------------------------- one use

// What a use is judged under, and the requirement its row counts for.
const JUDGES = {
  hash: ['hash', (use, level) => hash(use.name, level)],
  cipher: ['cipher', (use, level) => cipher(use.name, level)],
  mode: ['mode', (use, level) => mode(use.name, level)],
  curve: ['classical', (use, level) => curve(use.curve, level)],
  rsa: ['classical', (use, level) => modulus('2-4-1', use.bits, level)],
  dh: ['classical', (use, level) => modulus('2-4-2', use.bits, level)],
  padding: ['classical', () => say('refused', '2-4-1-7', 'The standard accepts OAEP for encryption and PSS for signatures.')],
  dsa: ['classical', () => say('refused', '3-8', 'DSA left the standard with this version.')],
  pq: ['pq', (use, level) => postQuantum(use.name, level)],
  hybrid: ['pq', (use) => hybrid(use.name)],
  mac: ['mac', () => say('refused', '3-3-1', 'HMAC needs a hash function that the standard accepts.')],
  kdf: ['kdf', (use, level) => derivation(use.name, use, level)],
  iv: ['mode', () => say('refused', '3-1-5', 'The vector has to be new and unpredictable for every message.')],
  key: ['key', () => say('refused', '6-2-5', 'A stored key has to stay confidential.')],
  random: ['random', () => say('refused', '7-2-1', 'A generator that can be predicted must never be used.')],
  version: ['tls', (use) => (VERSIONS[use.name] || (() => say('refused', '4-3-2', 'Older versions of TLS and SSL have to be switched off.')))()],
  suite: ['tls', (use, level) => suite(use.name, level)],
  group: ['tls', (use, level) => group(use.name, level)],
  'ssh-kex': ['ssh', (use, level) => ssh('ssh-kex', use.name, level)],
  'ssh-key': ['ssh', (use, level) => ssh('ssh-key', use.name, level)],
  'ssh-cipher': ['ssh', (use, level) => ssh('ssh-cipher', use.name, level)],
  'ssh-mac': ['ssh', (use, level) => ssh('ssh-mac', use.name, level)]
};

export function judge(use, level) {
  return JUDGES[use.kind][1](use, level);
}

// What the level accepts in its place.
const INSTEAD = {
  moderate: {
    agree: 'ML-KEM-768 beside ECDH on P-384',
    sign: 'ML-DSA-65 beside ECDSA on P-384',
    rsa: 'ML-KEM-768 for keys and ML-DSA-65 for signatures, each in a hybrid with P-384',
    hash: 'SHA-256 or SHA-384',
    mac: 'HMAC with SHA-256',
    kdf: 'Argon2id with 64 MB of memory, 3 passes and 4 lanes',
    padding: 'PSS for signatures and OAEP for encryption',
    'ssh-kex': 'mlkem768x25519-sha256',
    'ssh-key': 'ecdsa-sha2-nistp384',
    'ssh-cipher': 'aes128-gcm@openssh.com or aes256-gcm@openssh.com',
    ssh: 'ecdsa-sha2-nistp384 host keys with mlkem768x25519-sha256 key exchange'
  },
  advanced: {
    agree: 'ML-KEM-1024 beside ECDH on P-521',
    sign: 'ML-DSA-87 beside ECDSA on P-521',
    rsa: 'ML-KEM-1024 for keys and ML-DSA-87 for signatures, each in a hybrid with P-521',
    hash: 'SHA-512',
    mac: 'HMAC with SHA-512',
    kdf: 'Argon2id with 1 GB of memory, 4 passes and 4 lanes',
    'ssh-kex': 'mlkem1024nistp384-sha384',
    'ssh-key': 'ecdsa-sha2-nistp521 or ssh-ed448',
    'ssh-cipher': 'aes256-gcm@openssh.com or chacha20-poly1305@openssh.com',
    ssh: 'ecdsa-sha2-nistp521 host keys with mlkem1024nistp384-sha384 key exchange'
  },
  both: {
    cipher: 'AES-256-GCM',
    mode: 'GCM',
    group: 'SecP384r1MLKEM1024',
    suite: 'TLS_AES_256_GCM_SHA384',
    version: 'TLS 1.3',
    tls: 'TLS 1.3 with the SecP384r1MLKEM1024 group',
    iv: 'a fresh random IV per message',
    key: 'a key management service or a hardware module, with a new key',
    random: 'the secure generator of the platform'
  }
};

export function insteadOf(what, level) {
  return INSTEAD[level][what] || INSTEAD.both[what] || '';
}

function insteadFor(use, verdict, level) {
  if (verdict === 'accepted' || use.kind === 'ssh-mac') return '';
  if (verdict === 'look' && use.kind !== 'curve' && use.kind !== 'rsa' && use.kind !== 'dh') return '';
  if (use.kind === 'curve') return insteadOf(use.job === 'sign' ? 'sign' : use.job === 'agree' ? 'agree' : 'rsa', level);
  if (use.kind === 'padding') return insteadOf(level === 'moderate' ? 'padding' : 'rsa', level);
  if (use.kind === 'rsa') return insteadOf('rsa', level);
  if (use.kind === 'dh') return insteadOf('agree', level);
  if (use.kind === 'dsa') return insteadOf('sign', level);
  if (use.kind === 'hybrid') return insteadOf('group', level);
  if (use.kind === 'pq') return insteadOf(/DSA|Dilithium|SPHINCS/.test(use.name) ? 'sign' : 'agree', level);
  return insteadOf(use.kind, level);
}

// ------------------------------------------------------- from the scan to its uses

const HASH_NAMES = ['MD2', 'MD4', 'MD5', 'SHA-1', 'SHA-224', 'SHA-256', 'SHA-384', 'SHA-512', 'SHA-512/256', 'RIPEMD-160', 'BLAKE2', 'BLAKE3', 'SM3'];
const CIPHER_NAMES = { '3DES': '3DES', DES: 'DES', RC4: 'RC4', RC2: 'RC2', BLOWFISH: 'Blowfish', IDEA: 'IDEA', SM4: 'SM4' };

// The use a finding stands for, or null when the standard has nothing to say about it.
export function useOf(finding) {
  const { algorithm, exact, curve: on, bits, rule } = finding;
  if (finding.materialType === 'initialization-vector') return { kind: 'iv', id: 'iv', name: 'Fixed initialisation vector' };
  if (finding.materialType) return { kind: 'key', id: finding.materialType, name: finding.materialType === 'private-key' ? 'Private key kept in a file' : 'Secret kept in a file' };
  if (rule === 'MFT-K004') return { kind: 'random', id: 'random', name: 'Random numbers that can be predicted' };
  if (rule === 'MFT-T001') return { kind: 'version', id: 'old', name: 'TLS 1.1 or older' };
  if (rule === 'MFT-T004') return { kind: 'version', id: 'TLS 1.3', name: 'TLS 1.3' };
  if (rule === 'MFT-T003') return { kind: 'suite', id: 'null', name: 'NULL, EXPORT or anonymous suites' };
  if (rule === 'MFT-A008') return { kind: 'padding', id: 'padding', name: 'RSA with PKCS#1 v1.5 padding' };
  if (finding.mode) return { kind: 'mode', id: finding.mode, name: finding.mode };
  if (!algorithm) return null;

  if (algorithm === 'RSA') return { kind: 'rsa', id: `RSA-${bits || ''}`, name: bits ? `RSA ${bits}` : 'RSA, length not stated', bits };
  if (algorithm === 'DH') return { kind: 'dh', id: `DH-${bits || ''}`, name: bits ? `DH ${bits}` : 'DH, length not stated', bits };
  if (algorithm === 'DSA') return { kind: 'dsa', id: 'DSA', name: 'DSA' };
  if (algorithm === 'ECDSA' || algorithm === 'ECDH') {
    return { kind: 'curve', id: `${algorithm}-${on || ''}`, name: on ? `${algorithm} on ${on}` : `${algorithm}, curve not stated`, curve: on, job: algorithm === 'ECDH' ? 'agree' : 'sign' };
  }
  if (algorithm === 'EC') {
    return { kind: 'curve', id: `EC-${on || ''}`, name: on ? `Elliptic curve key on ${on}` : 'Elliptic curve key, curve not stated', curve: on, job: 'both' };
  }
  // The same pair is a group in TLS and a key exchange in SSH, and each has its own list.
  if (/^(?:mlkem|sntrup)\w*-sha\d+/.test(exact || '')) return { kind: 'ssh-kex', id: exact, name: exact };
  if (/MLKEM\d+$/.test(algorithm)) return { kind: 'hybrid', id: exact || canonicalGroup(algorithm), name: exact || canonicalGroup(algorithm) };
  if (algorithm === 'ED25519' || algorithm === 'ED448') {
    const name = exact || (algorithm === 'ED448' ? 'Curve448' : 'Curve25519');
    return { kind: 'curve', id: name, name, curve: algorithm === 'ED448' ? 'Curve448' : 'Curve25519', job: /^Ed/.test(name) ? 'sign' : /^X/.test(name) ? 'agree' : 'both' };
  }
  const name = exact || algorithm;
  if (HASH_NAMES.includes(algorithm) || /^(?:SHA3|SHAKE)/.test(name)) return { kind: 'hash', id: name, name };
  if (/^AES-\d+$/.test(algorithm)) return { kind: 'cipher', id: algorithm, name: algorithm };
  if (algorithm === 'CHACHA20') return { kind: 'cipher', id: exact || 'ChaCha20', name: exact || 'ChaCha20' };
  if (CIPHER_NAMES[algorithm]) return { kind: 'cipher', id: algorithm, name: CIPHER_NAMES[algorithm] };
  if (/^HMAC-(?:SHA-?1|MD5)$/.test(algorithm)) return { kind: 'mac', id: algorithm, name: algorithm };
  if (algorithm === 'PBKDF2') {
    const iterations = finding.iterations || Number((/^(\d+) iterations/.exec(finding.detail || '') || [])[1]) || null;
    return { kind: 'kdf', id: `PBKDF2-${iterations || ''}`, name: iterations ? `PBKDF2 with ${iterations} iterations` : 'PBKDF2, iterations not stated', iterations };
  }
  if (algorithm === 'ARGON2ID' || algorithm === 'SCRYPT' || algorithm === 'BCRYPT') {
    const word = exact || { ARGON2ID: 'Argon2', SCRYPT: 'scrypt', BCRYPT: 'bcrypt' }[algorithm];
    return { kind: 'kdf', id: word, name: word };
  }
  if (/^(?:ML-|SLH-|FN-DSA|XMSS|LMS|HQC|Kyber|Dilithium|SPHINCS|Frodo|Classic)/i.test(name)) return { kind: 'pq', id: name, name };
  return null;
}

// ----------------------------------------------------------------- certificates

const addYears = (date, years) => new Date(Date.UTC(date.getUTCFullYear() + years, date.getUTCMonth(), date.getUTCDate() + 1));

export function judgeCertificate(cert, level) {
  const role = cert.ca ? (cert.selfSigned ? 'root' : 'intermediate') : 'end';
  const key = cert.publicKey || {};
  const signature = String(cert.signatureAlgorithm || '');
  const faults = [];
  const add = (at, why) => faults.push({ at, why });

  if (key.algorithm === 'RSA') {
    const least = role === 'root' ? 4096 : 3072;
    if (key.bits < least) add(role === 'root' ? '5-1-1' : '5-1-4', `The key has to be ${least} bits or more.`);
  } else if (key.algorithm === 'DSA') {
    add('3-8', 'DSA left the standard with this version.');
  } else {
    const on = key.algorithm === 'ED25519' ? 'Curve25519' : key.algorithm === 'ED448' ? 'Curve448' : canonicalCurve(key.curve);
    if (on && !['case', 'moderate', 'both'].includes(CURVES[on])) add(role === 'root' ? '5-1-2' : '5-1-5', CURVES[on] === 'left' ? LEFT : LIST);
  }

  const digest = /md5/i.test(signature) ? 'MD5' : /sha-?1(?!\d)/i.test(signature) ? 'SHA-1' : (/sha-?(256|384|512)/i.exec(signature) || [])[1];
  if (digest) {
    const word = hash(/^\d/.test(digest) ? `SHA-${digest}` : digest, level);
    if (word.verdict === 'refused') add('5-1-9', /^\d/.test(digest) ? 'ADVANCED asks for SHA-512, and for SHA-384 where that cannot be used.' : 'The hash of the signature is not accepted.');
  }
  if (/RSAEncryption$/i.test(signature)) add('2-4-1-7', 'An RSA signature has to use PSS.');
  if (!/ml-?dsa|slh-?dsa/i.test(signature)) add('5-1-7', 'The authority has to sign with a post quantum algorithm.');

  const from = new Date(cert.validFrom);
  const to = new Date(cert.validTo);
  const [at, most] = { root: ['5-2-1', 20], intermediate: ['5-2-2', 5], end: level === 'advanced' ? ['5-2-4', 1] : ['5-2-3', 2] }[role];
  if (from.getTime() && to.getTime() && to > addYears(from, most)) add(at, most === 1 ? 'It may be valid for 1 year at most.' : `It may be valid for ${most} years at most.`);

  return { subject: String(cert.subject || '').split('\n')[0], source: cert.source || '', role, key: key.name || '', signature, verdict: faults.length ? 'refused' : 'accepted', faults };
}

export function canonicalCurve(name) {
  const text = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/^(?:secp256r1|prime256v1|nistp256|p256|curvep256)$/.test(text)) return 'P-256';
  if (/^(?:secp384r1|nistp384|p384|curvep384)$/.test(text)) return 'P-384';
  if (/^(?:secp521r1|nistp521|p521|curvep521)$/.test(text)) return 'P-521';
  if (/^(?:secp192r1|prime192v1|nistp192|p192)$/.test(text)) return 'P-192';
  if (/^(?:secp224r1|nistp224|p224)$/.test(text)) return 'P-224';
  if (/^(?:x25519|ed25519|curve25519)$/.test(text)) return 'Curve25519';
  if (/^(?:x448|ed448|curve448)$/.test(text)) return 'Curve448';
  const brainpool = /^brainpoolp(\d+)r1/.exec(text);
  if (brainpool) return `BrainpoolP${brainpool[1]}r1`;
  return text ? String(name) : null;
}

// ------------------------------------------------------------ the whole of a scan

// The requirements a scan can see something of, in the order of the standard.
export const REQUIREMENTS = [
  { id: 'cipher', at: '2-1, 2-2', name: 'Ciphers and the length of their keys' },
  { id: 'hash', at: '2-3', name: 'Hash functions' },
  { id: 'classical', at: '2-4', name: 'RSA, Diffie-Hellman and elliptic curves' },
  { id: 'pq', at: '2-5', name: 'Safe against a quantum computer, in a hybrid' },
  { id: 'mode', at: '3-1, 3-2', name: 'Modes of a cipher and its vectors' },
  { id: 'mac', at: '3-3', name: 'Message authentication' },
  { id: 'kdf', at: '3-5', name: 'Keys derived from passwords' },
  { id: 'tls', at: '4-3', name: 'TLS' },
  { id: 'ssh', at: '4-5', name: 'SSH' },
  { id: 'certificate', at: '5-1, 5-2', name: 'Certificates and how long they are valid' },
  { id: 'key', at: '6-2-5', name: 'Where keys are stored' },
  { id: 'random', at: '7-2', name: 'Random numbers' }
];

const STATE = { refused: 'unmet', look: 'open', beside: 'open', case: 'open', accepted: 'met' };

function collect(scan) {
  const uses = new Map();
  const put = (use, place, aside) => {
    const id = `${use.kind}|${use.id}`;
    if (!uses.has(id)) uses.set(id, Object.assign({ uses: 0, aside: 0, places: [] }, use));
    const row = uses.get(id);
    row.uses += 1;
    if (aside) row.aside += 1;
    if (place && row.places.length < 3 && !row.places.includes(place)) row.places.push(place);
  };
  const where = (item) => (item.line ? `${item.file}:${item.line}` : item.file);

  // A list of suites, groups or SSH names is judged by its names, so what the rules found
  // on the same line is not counted a second time.
  const listed = new Set();
  for (const item of scan.named || []) {
    if (item.kind !== 'mode' && item.kind !== 'version') listed.add(where(item));
    put({ kind: item.kind, id: item.name, name: item.name }, where(item), Boolean(item.context));
  }
  const padded = new Set((scan.findings || []).filter((finding) => finding.rule === 'MFT-A008').map(where));
  for (const finding of scan.findings || []) {
    const use = useOf(finding);
    // Certificates are judged as a whole, further down.
    if (!use || /^MFT-X/.test(finding.rule)) continue;
    if (listed.has(where(finding)) && use.kind !== 'version' && use.kind !== 'key') continue;
    // The name of a padding holds the name of RSA.
    if (use.kind === 'rsa' && !use.bits && padded.has(where(finding))) continue;
    put(use, where(finding), Boolean(finding.contextNote));
  }
  for (const endpoint of scan.endpoints || []) {
    for (const item of endpoint.versions || []) {
      if (!item.supported) continue;
      const version = item.version.replace(/^TLSv1$/, 'TLSv1.0').replace('TLSv', 'TLS ');
      put({ kind: 'version', id: version, name: version }, endpoint.endpoint);
      if (item.cipher) put({ kind: 'suite', id: item.cipher, name: item.cipher }, endpoint.endpoint);
      const [kind, last] = String(item.group || '').split(' ');
      if (kind === 'DH' && Number(last)) put({ kind: 'dh', id: `DH-${last}`, name: `DH ${last}`, bits: Number(last) }, endpoint.endpoint);
      else if (/[A-Za-z]/.test(last || kind)) put({ kind: 'group', id: canonicalGroup(last || kind), name: canonicalGroup(last || kind) }, endpoint.endpoint);
    }
  }
  for (const endpoint of scan.sshEndpoints || []) {
    const offered = endpoint.algorithms || {};
    const lists = { 'ssh-kex': offered.kex, 'ssh-key': offered.hostKey, 'ssh-cipher': [...(offered.cipherServerToClient || []), ...(offered.cipherClientToServer || [])], 'ssh-mac': [...(offered.macServerToClient || []), ...(offered.macClientToServer || [])] };
    for (const [kind, names] of Object.entries(lists)) {
      for (const name of new Set(names || [])) {
        if (!/^(?:ext-info-|kex-strict-)/.test(name)) put({ kind, id: name, name }, endpoint.endpoint);
      }
    }
  }
  return [...uses.values()];
}

const TLS_CURVE = { 'P-192': 'secp192r1', 'P-224': 'secp224r1', 'P-256': 'secp256r1', 'P-384': 'secp384r1', 'P-521': 'secp521r1', Curve25519: 'x25519', Curve448: 'x448' };
const TLS_HYBRID = {
  x25519mlkem768: 'X25519MLKEM768', secp256r1mlkem768: 'SecP256r1MLKEM768', p256mlkem768: 'SecP256r1MLKEM768',
  secp384r1mlkem1024: 'SecP384r1MLKEM1024', p384mlkem1024: 'SecP384r1MLKEM1024'
};

// A group under the name that TLS has for it
export function canonicalGroup(name) {
  const text = String(name).replace(/[-_]/g, '').toLowerCase();
  if (TLS_HYBRID[text]) return TLS_HYBRID[text];
  if (/^x25519kyber768/.test(text)) return 'X25519Kyber768';
  if (/^(?:mlkem|ffdhe)\d+$/.test(text)) return text.replace('mlkem', 'MLKEM');
  const on = canonicalCurve(name);
  return TLS_CURVE[on] || (on ? on.replace(/^Brainpool/, 'brainpool') : String(name));
}

export function against(scan, level = 'moderate') {
  const chosen = NCS2.levels.includes(level) ? level : 'moderate';
  // What stands only in tests, comments, prose and lists is not in use, so it is named and
  // not judged.
  const uses = collect(scan);
  const aside = uses.filter((use) => use.aside === use.uses).map((use) => use.name).sort();
  const rows = uses.filter((use) => use.aside < use.uses).map((use) => {
    const word = judge(use, chosen);
    return Object.assign(use, word, { requirement: JUDGES[use.kind][0], instead: insteadFor(use, word.verdict, chosen) });
  });
  const certificates = (scan.certificates || []).filter((cert) => cert && !cert.error).map((cert) => judgeCertificate(cert, chosen));

  const order = (row) => VERDICTS.indexOf(row.verdict) * 100 + REQUIREMENTS.findIndex((requirement) => requirement.id === row.requirement);
  rows.sort((a, b) => order(a) - order(b) || b.uses - a.uses || (a.name < b.name ? -1 : 1));

  const counts = Object.fromEntries(VERDICTS.map((word) => [word, 0]));
  for (const row of rows) counts[row.verdict] += 1;
  for (const cert of certificates) counts[cert.verdict] += 1;

  const requirements = REQUIREMENTS.map((requirement) => {
    const under = requirement.id === 'certificate' ? certificates : rows.filter((row) => row.requirement === requirement.id);
    let state = 'none';
    if (under.length) {
      const states = under.map((row) => STATE[row.verdict]);
      state = states.includes('unmet') ? 'unmet' : states.includes('open') ? 'open' : 'met';
    }
    const names = (words) => under.filter((row) => words.includes(row.verdict)).map((row) => row.name || row.subject);
    const entry = { id: requirement.id, at: requirement.at, name: requirement.name, state, refused: names(['refused']), open: names(['look', 'beside', 'case']), accepted: names(['accepted']) };
    // Whoever has classical algorithms and nothing post quantum has not begun with 2-5.
    const classical = (row) => ['curve', 'rsa', 'dh', 'dsa', 'suite', 'group', 'ssh-kex'].includes(row.kind);
    if (requirement.id === 'pq' && (rows.some(classical) || certificates.length)) {
      const begun = rows.some((row) => row.verdict !== 'refused' && (row.requirement === 'pq' || /mlkem/i.test(row.name)));
      if (!begun) entry.state = 'unmet';
      else if (entry.state === 'met' || entry.state === 'none') entry.state = 'open';
      entry.missing = !begun;
    }
    return entry;
  });

  return { standard: NCS2.id, name: NCS2.name, level: chosen, counts, total: rows.length + certificates.length, requirements, rows, certificates, aside };
}

export const insteadOfUse = (use, level) => insteadFor(use, judge(use, level).verdict, level);

// What the level accepts in place of an asset of the inventory. Null leaves the advice of
// the tool, which holds where the standard has nothing against the asset.
export function insteadOfAsset(asset, level) {
  if (asset.materialType) return null;
  if (asset.protocol && !asset.algorithm) return insteadOf(asset.protocol, level) || null;
  const use = useOf({ algorithm: asset.algorithm, bits: asset.bits, mode: asset.mode });
  if (!use) return null;
  // One row of the inventory holds an algorithm on every curve and in every setting.
  const { verdict } = judge(use, level);
  const open = verdict === 'look' && ['curve', 'rsa', 'dh'].includes(use.kind);
  if (verdict === 'accepted' || (verdict === 'look' && !open) || (use.kind === 'pq' && verdict !== 'refused')) return null;
  return insteadFor(use, open ? 'refused' : verdict, level) || null;
}

// The advice on a finding where the general advice would name what the level refuses.
export function adviceOf(finding, level) {
  if (/^MFT-S0(?:01|10|11|14)$/.test(finding.rule)) return `Use ${insteadOf('ssh', level)}.`;
  const use = useOf(finding);
  if (!use || /^MFT-X/.test(finding.rule)) return null;
  const kinds = ['curve', 'rsa', 'dh', 'dsa', 'hybrid', 'pq', 'ssh-kex'].concat(level === 'advanced' ? ['hash', 'cipher', 'mac', 'kdf'] : []);
  const instead = kinds.includes(use.kind) ? insteadFor(use, judge(use, level).verdict, level) : '';
  return instead ? `Use ${instead}.` : null;
}
