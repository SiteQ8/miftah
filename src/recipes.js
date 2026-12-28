// How the change is made in the products that a scan can recognise, and how to see that
// it worked. Each step was read in the documents of the product on 28 December 2026.

const PRESENT = [
  ['nginx', (file, text) => /nginx/i.test(file) || /\bssl_(?:ciphers|protocols|ecdh_curve)\b/.test(text)],
  ['ssh', (file, text) => /sshd?_config/i.test(file) || /\b(?:KexAlgorithms|HostKeyAlgorithms)\b/.test(text)],
  ['java', (file) => /\.(?:java|kt|scala|jks|jceks|keystore)$/i.test(file)],
  ['go', (file) => /\.go$/i.test(file)]
];

// The groups that a level of NCS-2 accepts. Without the standard it is what browsers use.
const TLS_GROUP = { any: 'X25519MLKEM768', moderate: 'SecP384r1MLKEM1024', advanced: 'SecP384r1MLKEM1024' };
const TLS_REST = { any: 'X25519', moderate: 'secp384r1', advanced: 'secp384r1' };
const SSH_KEX = { any: 'mlkem768x25519-sha256', moderate: 'mlkem768x25519-sha256', advanced: 'mlkem1024nistp384-sha384' };
const SIGNATURE = { any: 'ML-DSA-65', moderate: 'ML-DSA-87', advanced: 'ML-DSA-87' };

export function recipesFor(kind, items, scan, system, level = null) {
  const findings = (scan.findings || []).filter((finding) => finding.system === system);
  const has = (name) => {
    const [, test] = PRESENT.find(([key]) => key === name);
    return findings.some((finding) => test(String(finding.file || ''), String(finding.evidence || '')));
  };
  const endpoints = (scan.endpoints || []).filter((one) => one.system === system && one.reachable).map((one) => one.endpoint);
  const at = level || 'any';
  const steps = [];
  const add = (key, code = '', check = '') => steps.push({ key, code, check });
  const probe = `openssl s_client -connect ${endpoints[0] || 'HOST:443'} -tls1_3 -groups ${TLS_GROUP[at]} </dev/null`;

  if (kind === 'weak') {
    if (items.some((item) => item.id === 'keystore')) add('store', 'keytool -importkeystore -srckeystore old.jks -destkeystore new.p12 -deststoretype pkcs12', 'keytool -list -keystore new.p12');
    if (items.some((item) => /key|secret/i.test(item.name) && item.id !== 'keystore')) add('rotate');
    if (has('ssh')) add('sshWeak', '', 'sshd -T | grep -iE "kexalgorithms|ciphers|macs|hostkeyalgorithms"');
    add('weak');
  }
  if (kind === 'keys') {
    if (has('nginx') || endpoints.length) add('nginx', `ssl_protocols TLSv1.2 TLSv1.3;\nssl_ecdh_curve ${TLS_GROUP[at]}:${TLS_REST[at]};`, probe);
    if (has('ssh')) add(at === 'advanced' ? 'sshAdvanced' : 'ssh', `KexAlgorithms ${SSH_KEX[at]},${at === 'any' ? 'sntrup761x25519-sha512@openssh.com,curve25519-sha256' : 'ecdh-sha2-nistp384'}`, 'ssh -Q kex | grep mlkem');
    if (has('java')) add('java', at === 'any' ? '' : `-Djdk.tls.namedGroups=${TLS_GROUP[at]},secp384r1`, '');
    if (has('go')) add(at === 'any' ? 'go' : 'goLevel');
    add('front');
    add('wrap');
  }
  if (kind === 'rest') {
    add('aes');
    add('order');
  }
  if (kind === 'signatures') {
    add('short');
    add('pilot', `openssl req -x509 -newkey ${SIGNATURE[at]} -keyout pilot.key -out pilot.crt -subj "/CN=pilot" -days 365`, 'openssl x509 -in pilot.crt -noout -text | grep "Signature Algorithm"');
    add('public');
  }
  return steps;
}

export default recipesFor;
