// Detection rules.
// Each rule turns a line of source or config into a finding. A rule names the
// algorithm it saw where it can, so the CBOM writer has something concrete to
// emit, and carries its own severity so the risk model can weight it.

import { CLASSICAL, QUANTUM } from './catalog.js';

export { SEVERITY, SEVERITY_WEIGHT } from './severity.js';

// A token surrounded by anything that is not an identifier character. Written
// out rather than using \b so that names containing digits and dashes behave.
function tok(source, flags = 'i') {
  return new RegExp(`(?<![A-Za-z0-9_])(?:${source})(?![A-Za-z0-9_])`, flags);
}

// A name distinctive enough to need no boundary at all. No ordinary identifier
// contains "tripledes" or "md5" by accident, and demanding a trailing boundary
// is exactly what made MD5CryptoServiceProvider and MCRYPT_3DES invisible.
function anywhere(source, flags = 'i') {
  return new RegExp(`(?:${source})`, flags);
}

// A short name that could sit inside an unrelated word, so the left edge is
// guarded and the right is not. Catches SHA1Managed without reading src4 as rc4.
function prefix(source, flags = 'i') {
  return new RegExp(`(?<![A-Za-z0-9])(?:${source})`, flags);
}

// A PEM header whose body is a placeholder is a manifest waiting to be filled
// in. The marker is always on a line after the header, so this is checked
// against the block rather than the matched line.
const PEM_TEMPLATE = /(?:<[A-Za-z_ .-]{2,}>|\{\{|\$\{|YOUR[-_ ]|PASTE[-_ ]?|REPLACE[-_ ]?|INSERT[-_ ]?|xxxx|\.\.\.\.)/i;

const SECRET_REJECT = /(process\.env|os\.environ|getenv|System\.getenv|ENV\[|\$\{|\{\{|<[a-z_]+>|xxxx|changeme|placeholder|example|your[-_ ](?:[a-z]+[-_ ]){0,2}(?:key|password|secret|token|api)|change[-_ ]?me|<[A-Z_]+>|<your|replace[-_ ]?me|test[-_]?(?:key|token)|not[-_ ]?a[-_ ]?real|dummy|sample|redacted|FIXME|TODO|https?:\/\/|BEGIN [A-Z ]*PRIVATE KEY)/i;

// Where one rule stands for a family, this names the member that the line holds. The
// second name, `exact`, is for a member that has no entry of its own in the catalogue.
const digits = (text) => (/\d{2,4}(?!.*\d)/.exec(text) || [])[0];

const nameKem = (text) => {
  const size = digits(text);
  if (/kyber/i.test(text)) return { algorithm: `ML-KEM-${size || 768}`, exact: `Kyber${size || ''}` };
  return size ? { algorithm: `ML-KEM-${size}` } : { exact: 'ML-KEM' };
};

const DILITHIUM = { 2: 44, 3: 65, 5: 87 };
const DSA_SIZES = new Set(['44', '65', '87']);
const nameDsa = (text) => {
  const draft = /dilithium(\d?)/i.exec(text);
  if (draft) return { algorithm: `ML-DSA-${DILITHIUM[draft[1]] || 65}`, exact: `Dilithium${draft[1]}` };
  const size = digits(text);
  return DSA_SIZES.has(size) ? { algorithm: `ML-DSA-${size}` } : { exact: 'ML-DSA' };
};

const nameHashSignature = (text) => {
  if (/xmss/i.test(text)) return { algorithm: 'XMSS' };
  if (/lms|ots/i.test(text)) return { algorithm: 'LMS' };
  if (/sphincs/i.test(text)) return { exact: 'SPHINCS+' };
  const size = (/(128|192|256)[sf]?$/i.exec(text) || [])[1];
  return size ? { exact: `SLH-DSA-${size}` } : {};
};

// The group of TLS is X25519MLKEM768 and SSH calls the same pair mlkem768x25519-sha256.
const nameHybrid = (text) => {
  const plain = text.toLowerCase().replace(/[-_]/g, '');
  if (/^sntrup/.test(plain)) return { algorithm: 'SNTRUP761X25519', exact: 'sntrup761x25519-sha512' };
  const nist = /p256|p384/.exec(plain);
  const algorithm = !nist ? 'X25519MLKEM768' : nist[0] === 'p256' ? 'SECP256R1MLKEM768' : 'SECP384R1MLKEM1024';
  if (/kyber/.test(plain)) return { algorithm, exact: 'X25519Kyber768' };
  if (!/^mlkem/.test(plain)) return { algorithm };
  return { algorithm, exact: { X25519MLKEM768: 'mlkem768x25519-sha256', SECP256R1MLKEM768: 'mlkem768nistp256-sha256', SECP384R1MLKEM1024: 'mlkem1024nistp384-sha384' }[algorithm] };
};

export const RULES = [
  // ----- broken hashes -------------------------------------------------
  {
    id: 'MFT-H001',
    title: 'MD5 in use',
    algorithm: 'MD5',
    pattern: prefix('md5'),
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with SHA-256. For passwords move to Argon2id.'
  },
  {
    id: 'MFT-H002',
    title: 'SHA-1 in use',
    algorithm: 'SHA-1',
    pattern: prefix('sha-?1(?![0-9])'),
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with SHA-256, or SHA-384 where the artefact must outlive 2035.'
  },
  {
    id: 'MFT-H003',
    title: 'MD4 or MD2 in use',
    algorithm: 'MD4',
    pattern: tok('md4|md2'),
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Remove. There is no setting in which these are acceptable.'
  },
  {
    id: 'MFT-H004',
    title: 'SHA-256 recorded',
    algorithm: 'SHA-256',
    pattern: tok('sha-?256|sha256sum|SHA256WithRSA'),
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.WEAKENED,
    advice: 'Sound today. Move long-lived artefacts to SHA-384.'
  },
  {
    id: 'MFT-H005',
    title: 'SHA-384 or SHA-512 recorded',
    algorithm: 'SHA-384',
    pattern: tok('sha-?384|sha-?512(?:[-/_]256)?'),
    name: (text) => ({ algorithm: /384/.test(text) ? 'SHA-384' : /512\W?_?256/.test(text) ? 'SHA-512/256' : 'SHA-512' }),
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'No action. Both digests keep a comfortable margin against Grover.'
  },
  {
    id: 'MFT-H006',
    title: 'SHA-3 or SHAKE recorded',
    algorithm: 'SHA3-256',
    pattern: tok('sha-?3[-_](?:256|384|512)|shake[-_]?(?:128|256)'),
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    name: (text) => ({ algorithm: `${/shake/i.test(text) ? 'SHAKE' : 'SHA3-'}${digits(text)}` }),
    advice: 'Sound today. Prefer the 384 bit and 512 bit sizes for long-lived artefacts.'
  },

  // ----- broken and weak ciphers ---------------------------------------
  {
    id: 'MFT-C001',
    title: 'Triple DES in use',
    algorithm: '3DES',
    pattern: anywhere('3des(?!ign)|triple-?des(?!ign)|des[-_]?ede3?|des-cbc3|(?<![a-z0-9])des3(?![a-z0-9])|tdea|NewTripleDESCipher'),
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with AES-256-GCM. Disallowed by NIST SP 800-131A.'
  },
  {
    id: 'MFT-C002',
    title: 'Single DES in use',
    algorithm: 'DES',
    // OpenSSL calls 3DES "DES-CBC3" and SSH calls it "3des-cbc", so the plain name
    // counts only when neither edge says triple.
    pattern: /(?:(?<!3|triple|triple-)des-(?:cbc(?!3)|ecb)|(?<!3|triple)DES\/(?:CBC|ECB)|crypto\/des|\bdes\.New(?!TripleDES)|DESKeySpec|(?<!Triple)DESCryptoServiceProvider|kCCAlgorithmDES(?!3)|MCRYPT_DES(?!EDE)|["']DES["'])/i,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with AES-256-GCM. A 56-bit key falls in hours.'
  },
  {
    id: 'MFT-C003',
    title: 'RC4 in use',
    algorithm: 'RC4',
    pattern: prefix('rc4|arcfour'),
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Remove. Prohibited in TLS by RFC 7465.'
  },
  {
    id: 'MFT-C004',
    title: 'RC2 in use',
    algorithm: 'RC2',
    pattern: tok('rc2'),
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with AES-256-GCM.'
  },
  {
    id: 'MFT-C005',
    title: 'Blowfish in use',
    algorithm: 'BLOWFISH',
    pattern: tok('blowfish|bf-cbc|bf-ecb'),
    severity: 'medium',
    classical: CLASSICAL.WEAK,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with AES-256-GCM. The 64-bit block is exposed to Sweet32.'
  },
  {
    id: 'MFT-C006',
    title: 'ECB mode',
    algorithm: null,
    mode: 'ECB',
    assetLabel: 'ECB mode',
    assetPrimitive: 'block-cipher',
    pattern: /(?:(?<![A-Za-z0-9])ECB(?![A-Za-z0-9])|MODE_ECB|aes-\d{3}-ecb|AES\/ECB|kCCOptionECBMode)/,
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'Move to GCM. ECB leaks plaintext structure whatever the cipher.'
  },
  {
    id: 'MFT-C007',
    title: 'AES-128 recorded',
    algorithm: 'AES-128',
    pattern: tok('aes-?128|AES_128|aes128'),
    severity: 'low',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.WEAKENED,
    advice: 'Move to AES-256 for anything with a secrecy horizon past 2035.'
  },
  {
    id: 'MFT-C011',
    title: 'AES-192 recorded',
    algorithm: 'AES-192',
    pattern: tok('aes-?192|AES_192|aes192'),
    severity: 'low',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.WEAKENED,
    advice: 'Move to AES-256 for anything with a secrecy horizon past 2035.'
  },
  {
    id: 'MFT-C008',
    title: 'AES-256 recorded',
    algorithm: 'AES-256',
    pattern: tok('aes-?256|AES_256|aes256'),
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'No action. AES-256 survives Grover.'
  },
  {
    id: 'MFT-C009',
    title: 'ChaCha20 recorded',
    algorithm: 'CHACHA20',
    pattern: tok('chacha20|chacha20-poly1305|xchacha20'),
    name: (text) => (/^x/i.test(text) ? { exact: 'XChaCha20' } : {}),
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'No action. The 256-bit key leaves 128 bits against Grover.'
  },
  {
    id: 'MFT-C010',
    title: 'HMAC-SHA1 in a cipher suite',
    algorithm: 'HMAC-SHA1',
    // the suites that end with SHA and no number, AES128-SHA
    pattern: /(?<![A-Za-z0-9])(?:(?:AES|CAMELLIA|RC4|ARIA)-?(?:128|256)|(?:DES-)?CBC3?|RC4|SEED|IDEA|NULL)-SHA(?![-_A-Za-z0-9])/,
    severity: 'low',
    classical: CLASSICAL.LEGACY,
    quantum: QUANTUM.WEAKENED,
    advice: 'Prefer the suites with GCM or POLY1305 in their name. No attack on this use is known, but it keeps SHA-1 in your systems.'
  },

  // ----- asymmetric, all of it quantum exposed --------------------------
  {
    id: 'MFT-A001',
    title: 'RSA in use',
    algorithm: 'RSA',
    pattern: /(?<![A-Za-z0-9_])(?:rsa(?![A-Za-z0-9])|RSAPrivateKey|RSAPublicKey|rsassa)/i,
    severity: 'medium',
    classical: CLASSICAL.ACCEPTABLE,
    quantum: QUANTUM.BROKEN,
    sizeAware: true,
    advice: 'Plan a move to ML-KEM-768 for key establishment and ML-DSA-65 for signatures.'
  },
  {
    id: 'MFT-A002',
    title: 'ECDSA in use',
    algorithm: 'ECDSA',
    pattern: tok('ecdsa|EC_KEY|SHA(?:256|384|512)withECDSA|es256|es384|es512'),
    onCurve: true,
    severity: 'medium',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.BROKEN,
    advice: 'Plan a move to ML-DSA-65.'
  },
  {
    id: 'MFT-A003',
    title: 'ECDH or ECDHE key agreement',
    algorithm: 'ECDH',
    pattern: tok('ecdhe?|ECDH_KEY|ecdh_key_agreement|createECDH'),
    onCurve: true,
    severity: 'high',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.BROKEN,
    advice: 'Move to the X25519MLKEM768 hybrid group. Session keys are what an attacker records today to decrypt later.'
  },
  {
    id: 'MFT-A004',
    title: 'Finite field Diffie-Hellman',
    algorithm: 'DH',
    pattern: tok('dhe?-rsa|diffie-?hellman|DHParameter|dhparam'),
    modulus: 'dh',
    severity: 'high',
    classical: CLASSICAL.ACCEPTABLE,
    quantum: QUANTUM.BROKEN,
    advice: 'Move to the X25519MLKEM768 hybrid group.'
  },
  {
    id: 'MFT-A005',
    title: 'DSA in use',
    algorithm: 'DSA',
    pattern: /(?<![A-Za-z0-9_-])(?:dsa|DSAPrivateKey|SHA1withDSA|ssh-dss)(?![A-Za-z0-9_-])/i,
    severity: 'high',
    classical: CLASSICAL.LEGACY,
    quantum: QUANTUM.BROKEN,
    advice: 'Replace with ML-DSA-65. NIST withdrew DSA for new signatures.'
  },
  {
    id: 'MFT-A006',
    title: 'Ed25519 or X25519 in use',
    algorithm: 'ED25519',
    assetLabel: 'Curve25519 family',
    // The curve inside the name of a hybrid group is not used on its own.
    pattern: tok('(?:ed25519|x25519|curve25519)(?![-_]?(?:mlkem|kyber))'),
    name: (text) => ({ exact: { ed: 'Ed25519', x2: 'X25519', cu: 'Curve25519' }[text.slice(0, 2).toLowerCase()] }),
    severity: 'medium',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.BROKEN,
    advice: 'Keep it as the classical half of a hybrid, then add ML-KEM-768 or ML-DSA-65 alongside.'
  },
  {
    id: 'MFT-A007',
    title: 'Weak elliptic curve',
    algorithm: 'ECDSA',
    pattern: tok('secp192r1|secp224r1|prime192v1|P-192|P-224'),
    onCurve: true,
    severity: 'high',
    classical: CLASSICAL.WEAK,
    quantum: QUANTUM.BROKEN,
    advice: 'Move to secp384r1 now and to ML-DSA-65 on the migration path.'
  },
  {
    id: 'MFT-A008',
    title: 'RSA PKCS#1 v1.5 encryption padding',
    algorithm: 'RSA',
    pattern: /(?:PKCS1v15|PKCS1Padding|RSA_PKCS1_PADDING|RSA\/ECB\/PKCS1Padding|rsa_pkcs1_padding)/i,
    severity: 'high',
    classical: CLASSICAL.WEAK,
    quantum: QUANTUM.BROKEN,
    advice: 'Use OAEP for encryption and PSS for signatures. Bleichenbacher oracles keep resurfacing.'
  },
  {
    id: 'MFT-A009',
    title: 'Elliptic curve key in use',
    algorithm: 'EC',
    pattern: /generateKeyPair(?:Sync)?\s*\(\s*["']ec["']|KeyPairGenerator\.getInstance\s*\(\s*"EC"|(?<![A-Za-z0-9_])ec\.generate_private_key|EVP_EC_gen|(?<![A-Za-z0-9_])ecparam(?![A-Za-z0-9_])|ECGenParameterSpec|(?<![A-Za-z0-9])(?:secp(?:256|384|521)r1|secp256k1|prime256v1|brainpoolP\d+[rt]1|nistP(?:256|384|521))(?![A-Za-z0-9])|["']P-(?:256|384|521)["']|(?<![A-Za-z0-9])P(?:256|384|521)\.(?:Signing|KeyAgreement)/i,
    severity: 'medium',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.BROKEN,
    onCurve: true,
    // The call and the name of the curve often stand on two lines and are one key.
    // Where the lines beside it say ECDSA or ECDH, that rule speaks for it.
    onceNear: true,
    rejectInContext: true,
    reject: /ecdsa|ecdh|es256|es384|es512|ssl_groups|["'\s](?:curves|groups)["'\s]*[:=]|x25519|mlkem/i,
    advice: 'Find out whether the key signs or agrees on a secret, then plan a move to ML-DSA-65 or to a hybrid key exchange.'
  },
  {
    id: 'MFT-A010',
    title: 'Ed448 or X448 in use',
    algorithm: 'ED448',
    assetLabel: 'Curve448 family',
    pattern: tok('(?:ed448|x448|curve448)(?![-_]?mlkem)'),
    severity: 'medium',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.BROKEN,
    name: (text) => ({ exact: { ed: 'Ed448', x4: 'X448', cu: 'Curve448' }[text.slice(0, 2).toLowerCase()] }),
    advice: 'Keep it as the classical half of a hybrid, then add ML-KEM-1024 or ML-DSA-87 alongside.'
  },

  // ----- post quantum, the good news ------------------------------------
  {
    id: 'MFT-P001',
    title: 'ML-KEM in use',
    algorithm: 'ML-KEM-768',
    pattern: tok('ml-?kem(-?\\d{3,4})?|kyber-?(512|768|1024)?'),
    name: nameKem,
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'Already on the destination. Confirm it is deployed as a hybrid.'
  },
  {
    id: 'MFT-P002',
    title: 'ML-DSA in use',
    algorithm: 'ML-DSA-65',
    pattern: tok('ml-?dsa(-?\\d{2})?|dilithium\\d?'),
    name: nameDsa,
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'Already on the destination.'
  },
  {
    id: 'MFT-P003',
    title: 'SLH-DSA or hash-based signature in use',
    algorithm: 'SLH-DSA',
    // Three letters alone are more often a learning system than a signature.
    pattern: tok('slh-?dsa(?:[-_](?:sha2|shake))?(?:[-_](?:128|192|256)[sf]?)?|sphincs\\+?|xmss(mt)?|hss[-_/]?lms|lms[-_](?:sha\\w*|ots\\w*|hss)|lm-?ots'),
    name: nameHashSignature,
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'Already on the destination.'
  },
  {
    id: 'MFT-P004',
    title: 'Hybrid key exchange group in use',
    algorithm: 'X25519MLKEM768',
    pattern: tok('x25519[-_]?mlkem768|x25519[-_]?kyber768(?:draft\\d+)?|(?:secp256r1|p256)[-_]?mlkem768|(?:secp384r1|p384)[-_]?mlkem1024|mlkem768x25519(?:-sha256)?|mlkem768nistp256(?:-sha256)?|mlkem1024nistp384(?:-sha384)?|sntrup761x25519(?:-sha512)?'),
    name: nameHybrid,
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'This is the right shape. Widen it to the rest of the estate.'
  },

  // ----- key management and randomness ---------------------------------
  {
    id: 'MFT-K001',
    title: 'Hardcoded secret',
    algorithm: null,
    // The keyword is matched anywhere inside the identifier, because the common
    // real spellings are API_SECRET, JWT_SECRET, db_password and stripeApiKey,
    // none of which begin with the keyword.
    pattern: /[A-Za-z0-9_]{0,40}(?:secret|api_?key|private_?key|passwd|password|passphrase|aes_?key|hmac_?key|signing_?key|encryption_?key|master_?key|auth_?token|access_?token)[A-Za-z0-9_]*\s*[:=]\s*["'`]([^\s"'`]{16,})["'`]/i,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    materialType: 'secret-key',
    assetLabel: 'Embedded secret key material',
    reject: SECRET_REJECT,
    advice: 'Move to a KMS or an HSM and rotate the exposed value. A key in source is a key in every clone.'
  },
  {
    id: 'MFT-K002',
    rejectInContext: true,
    reject: PEM_TEMPLATE,
    title: 'Private key material in the tree',
    algorithm: null,
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    materialType: 'private-key',
    assetLabel: 'Embedded private key material',
    advice: 'Remove from the repository, rotate the key, and purge it from history.'
  },
  {
    id: 'MFT-K003',
    title: 'Static or all-zero initialisation vector',
    algorithm: null,
    // The two letters end other words too, as in http-equiv="..." and div = "...", so they
    // have to begin a word or stand as its last part, as in aesIv.
    pattern: /(?:new\s+IvParameterSpec\s*\(\s*new\s+byte\s*\[\s*\d+\s*\]|(?:(?<![A-Za-z])[Ii][Vv]|[a-z]I[Vv])\s*(?:[:=]\s*(?:b?["'`](?:\\x00|0){8,}["'`]|new\s+Uint8Array\s*\(\s*\d+\s*\)|Buffer\.alloc\s*\(\s*\d+\s*\))|=\s*["'`][^"'`]{8,}["'`]))/,
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    materialType: 'initialization-vector',
    assetLabel: 'Static initialisation vector',
    advice: 'Generate a fresh IV per message from a cryptographic random source.'
  },
  {
    id: 'MFT-K004',
    title: 'Non-cryptographic randomness in a cryptographic context',
    algorithm: null,
    pattern: /(?:Math\.random\s*\(\)|random\.random\s*\(\)|random\.randint|mt_rand\s*\(|new\s+Random\s*\(|math\/rand|rand\.(?:Int|Intn|Float64|Read)\b|(?<![A-Za-z0-9_])rand\s*\(\s*\))/,
    require: /(key|token|iv|nonce|salt|secret|password|session|otp|csrf|uuid)/i,
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'Use crypto.randomBytes, secrets.token_bytes, or the platform CSPRNG.'
  },
  {
    id: 'MFT-K005',
    title: 'PBKDF2 iteration count below guidance',
    algorithm: 'PBKDF2',
    pattern: /pbkdf2/i,
    severity: 'medium',
    classical: CLASSICAL.WEAK,
    quantum: QUANTUM.WEAKENED,
    iterationAware: true,
    advice: 'Raise to at least 600000 with SHA-256, or move to Argon2id.'
  },
  {
    id: 'MFT-K006',
    title: 'Argon2id or scrypt in use',
    algorithm: 'ARGON2ID',
    pattern: tok('argon2i?d?|scrypt(?:Sync)?'),
    name: (text) => (/scrypt/i.test(text) ? { algorithm: 'SCRYPT' } : {}),
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.RESISTANT,
    advice: 'No action. Memory-hard derivation is the right choice for passwords.'
  },
  {
    id: 'MFT-K007',
    title: 'bcrypt in use',
    algorithm: 'BCRYPT',
    // bcrypt.h and bcrypt.dll are the cryptography interface of Windows, which is another thing
    pattern: /(?<![A-Za-z0-9_])bcrypt(?:js)?(?![A-Za-z0-9_]|\.(?:h|lib|dll)(?![a-z]))|PASSWORD_BCRYPT|BCryptPasswordEncoder|\$2[aby]\$\d\d\$/i,
    severity: 'info',
    classical: CLASSICAL.ACCEPTABLE,
    quantum: QUANTUM.WEAKENED,
    advice: 'Keep the cost at 12 or above, and prefer Argon2id for new systems.'
  },

  // ----- library and platform level findings ----------------------------

  {
    id: 'MFT-L001',
    title: 'mcrypt in use',
    algorithm: null,
    assetLabel: 'mcrypt library',
    assetPrimitive: 'unknown',
    pattern: /\bmcrypt_(?:encrypt|decrypt|module_open|generic|create_iv|list_algorithms)\b/i,
    severity: 'high',
    classical: CLASSICAL.LEGACY,
    quantum: QUANTUM.UNKNOWN,
    advice: 'mcrypt was deprecated in PHP 7.1 and removed in 7.2. It defaults to zero padding and ECB. Move to openssl_encrypt or libsodium.'
  },
  {
    id: 'MFT-L002',
    title: 'Legacy .NET crypto service provider',
    algorithm: null,
    assetLabel: 'Legacy .NET provider',
    assetPrimitive: 'unknown',
    pattern: /\b(?:RijndaelManaged|RNGCryptoServiceProvider|SHA1Managed|MD5CryptoServiceProvider|SHA1CryptoServiceProvider)\b/,
    severity: 'medium',
    classical: CLASSICAL.LEGACY,
    quantum: QUANTUM.UNKNOWN,
    advice: 'These types are obsolete in modern .NET. Use Aes.Create, SHA256.Create and RandomNumberGenerator.'
  },
  {
    id: 'MFT-L003',
    title: 'Certificate validation callback always succeeds',
    algorithm: null,
    pattern: /(?:ServerCertificateValidationCallback\s*(?:\+?=)|ServerCertificateCustomValidationCallback\s*=)[^;\n]*(?:=>\s*true|return\s+true)/,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'A callback that returns true accepts every certificate, including one an attacker minted. Validate the chain or pin the expected certificate.'
  },
  {
    id: 'MFT-L004',
    title: 'Trust manager accepts every certificate',
    algorithm: null,
    pattern: /(?:TrustAll(?:Certs|Certificates|X509|Hosts|SSL|TrustManager)|NoopHostnameVerifier|ALLOW_ALL_HOSTNAME_VERIFIER|X509TrustManager\s*\(\s*\)\s*\{[^}]*checkServerTrusted[^}]*\{\s*\}|checkServerTrusted\s*\([^)]*\)\s*(?:throws[^{]*)?\{\s*\})/i,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'An empty checkServerTrusted trusts anyone who answers. Remove it and let the default trust manager do its job.'
  },
  // ----- transport ------------------------------------------------------
  {
    id: 'MFT-T001',
    title: 'Deprecated TLS version permitted',
    algorithm: null,
    protocol: 'tls',
    assetLabel: 'TLS configuration',
    pattern: /(?:TLSv1(?:[._]?[01])?(?![._]?[23])|SSLv[23]|PROTOCOL_TLSv1(?:_1)?(?![._]?[23])|SecurityProtocolType\.(?:Ssl3|Tls|Tls11)(?![A-Za-z0-9_])|VersionTLS1[01](?![0-9])|VersionSSL30|ssl_protocols[^;\n]*TLSv1(?:\.1)?(?!\.[23]))/,
    severity: 'high',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'Require TLS 1.2 as a floor and TLS 1.3 wherever the peer supports it.'
  },
  {
    id: 'MFT-T002',
    title: 'Certificate verification disabled',
    algorithm: null,
    pattern: /(?:verify\s*=\s*False|rejectUnauthorized\s*:\s*false|InsecureSkipVerify\s*:\s*true|CURLOPT_SSL_VERIFYPEER\s*,\s*(?:0|false)|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0|check_hostname\s*=\s*False|--insecure|ssl\._create_unverified_context)/i,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'Verification off means any interception succeeds. Pin a trust store instead.'
  },
  {
    id: 'MFT-T003',
    title: 'Null, export or anonymous cipher suite permitted',
    algorithm: null,
    pattern: /(?:(?<![A-Za-z0-9_])(?:NULL|EXP(?:ORT)?\d{0,3}|aNULL|eNULL|ADH|AECDH)(?![A-Za-z0-9_])[^;\n]{0,40}(?:cipher|CIPHER|suite)|(?:cipher|CIPHER|suite)[^;\n]{0,40}(?<![A-Za-z0-9_])(?:NULL|EXPORT|aNULL|eNULL|ADH|AECDH)(?![A-Za-z0-9_]))/,
    severity: 'critical',
    classical: CLASSICAL.BROKEN,
    quantum: QUANTUM.UNKNOWN,
    advice: 'Remove. These suites offer no confidentiality or no authentication.'
  },
  {
    id: 'MFT-T004',
    title: 'TLS 1.3 required',
    algorithm: null,
    protocol: 'tls',
    assetLabel: 'TLS configuration',
    pattern: /(?:TLSv1\.3|PROTOCOL_TLS(?:_CLIENT)?[^;\n]{0,40}TLSv1_3|minVersion\s*:\s*['"]TLSv1\.3['"])/,
    severity: 'info',
    classical: CLASSICAL.STRONG,
    quantum: QUANTUM.UNKNOWN,
    advice: 'Good floor. Add a hybrid key exchange group next.'
  },

  // ----- SSH ------------------------------------------------------------
  {
    id: 'MFT-S001',
    title: 'Weak SSH algorithm permitted',
    algorithm: null,
    protocol: 'ssh',
    assetLabel: 'SSH configuration',
    pattern: /(?:ssh-rsa(?!-sha2)|ssh-dss|diffie-hellman-group1-sha1|diffie-hellman-group14-sha1|hmac-sha1(?!-etm)|hmac-md5|umac-64(?![-a-z])|arcfour)/,
    severity: 'high',
    classical: CLASSICAL.WEAK,
    quantum: QUANTUM.BROKEN,
    advice: 'Restrict to rsa-sha2-512, ssh-ed25519 and sntrup761x25519-sha512 in sshd_config.'
  }
];

// Files worth reading. Anything else is skipped before it is opened.
export const SCANNABLE = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.java', '.go', '.rb',
  '.php', '.cs', '.c', '.cc', '.cpp', '.h', '.hpp', '.rs', '.swift', '.kt',
  '.kts', '.scala', '.sh', '.bash', '.zsh', '.ps1', '.pl', '.lua', '.dart',
  '.ex', '.exs', '.erl', '.groovy', '.gradle', '.sql', '.tf', '.tfvars',
  '.yaml', '.yml', '.json', '.toml', '.ini', '.conf', '.cnf', '.cfg',
  '.properties', '.xml', '.env', '.pem', '.crt', '.cer', '.key', '.pub',
  '.md', '.txt'
]);

export const SCANNABLE_NAMES = new Set([
  'Dockerfile', 'Makefile', 'nginx.conf', 'httpd.conf', 'openssl.cnf',
  'sshd_config', 'ssh_config', 'Jenkinsfile', 'Vagrantfile', '.env'
]);

export const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'target', 'vendor',
  '__pycache__', '.venv', 'venv', '.next', '.nuxt', 'coverage', '.cache',
  '.terraform', 'bower_components', '.gradle', '.idea', '.vscode'
]);

export default RULES;
