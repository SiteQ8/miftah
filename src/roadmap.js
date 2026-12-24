// Migration roadmap.
// Sequences the estate into waves. The ordering principle is that anything an
// adversary can record today comes before anything they would have to break in
// real time, because only the first category is losing ground while you plan.

import { QUANTUM, CLASSICAL } from './catalog.js';
import { scoreEstate } from './risk.js';
import { insteadOfAsset } from './ncs2.js';

export const WAVES = [
  {
    id: 0,
    key: 'stop',
    name: 'Fix what is broken today',
    window: 'now',
    goal: 'Remove cryptography that is already broken against a classical attacker. None of this needs a quantum computer to hurt you.'
  },
  {
    id: 1,
    key: 'inventory',
    name: 'Keep an inventory',
    window: 'months 0 to 6',
    goal: 'Hold a complete inventory, put crypto agility in place, and make the CBOM a build artefact rather than a one-off report.'
  },
  {
    id: 2,
    key: 'transport',
    name: 'Protect traffic in flight',
    window: 'months 3 to 12',
    goal: 'Deploy hybrid key establishment everywhere a session key is negotiated. This is the only wave that protects what is recorded today and decrypted later.'
  },
  {
    id: 3,
    key: 'rest',
    name: 'Protect data at rest',
    window: 'months 9 to 24',
    goal: 'Raise symmetric keys to 256 bits, and wrap the keys of long-lived data again with a post quantum algorithm.'
  },
  {
    id: 4,
    key: 'identity',
    name: 'Move identity and signing',
    window: 'months 18 to 36',
    goal: 'Move certificates, code signing and firmware roots of trust to ML-DSA or a hash-based signature. This is the slowest wave, because a new root of trust takes years to reach every device.'
  }
];

const TARGETS = {
  'key-agree': 'X25519MLKEM768 hybrid key exchange',
  kem: 'ML-KEM-768',
  pke: 'ML-KEM-768 for transport, AES-256-GCM under a wrapped key for storage',
  signature: 'ML-DSA-65, or SLH-DSA where the signer can tolerate large signatures',
  'block-cipher': 'AES-256-GCM',
  'stream-cipher': 'ChaCha20-Poly1305',
  hash: 'SHA-384',
  mac: 'HMAC-SHA-256',
  kdf: 'Argon2id for passwords, HKDF-SHA-384 for key separation',
  combiner: 'already hybrid, widen the deployment'
};

function assignWave(asset) {
  if (asset.materialType) return 0;
  if (asset.classical === CLASSICAL.BROKEN || asset.classical === CLASSICAL.WEAK) return 0;
  if (asset.quantum === QUANTUM.RESISTANT) return 1;

  const primitive = asset.primitive;
  if (primitive === 'key-agree' || primitive === 'kem' || asset.protocol === 'tls' || asset.protocol === 'ssh') return 2;
  if (primitive === 'block-cipher' || primitive === 'stream-cipher' || primitive === 'kdf' || primitive === 'ae') return 3;
  if (primitive === 'signature') return 4;
  if (primitive === 'pke') return 2;
  return 3;
}

const MATERIAL_TARGETS = {
  'secret-key': 'a key management service, with the exposed value rotated',
  'private-key': 'a hardware security module, with the exposed key rotated and purged from history',
  'initialization-vector': 'a fresh random IV per message'
};

const PROTOCOL_TARGETS = {
  tls: 'TLS 1.3 with the X25519MLKEM768 group',
  ssh: 'rsa-sha2-512 and ssh-ed25519 host keys with sntrup761x25519-sha512 key exchange'
};

// The console names the same targets, so it gets the tables and this function.
export const TARGET = { material: MATERIAL_TARGETS, protocol: PROTOCOL_TARGETS, primitive: TARGETS };

export function targetFor(asset, target = TARGET) {
  if (asset.quantum === 'resistant') return 'no change needed';
  if (asset.materialType && target.material[asset.materialType]) return target.material[asset.materialType];
  if (asset.protocol && !asset.algorithm && target.protocol[asset.protocol]) return target.protocol[asset.protocol];
  return asset.replacement || target.primitive[asset.primitive] || 'review by hand';
}

function effort(asset) {
  const count = asset.occurrences ? asset.occurrences.length : 1;
  if (asset.primitive === 'signature' || asset.materialType === 'private-key') return 'high';
  if (count > 20) return 'high';
  if (count > 5) return 'medium';
  return 'low';
}

// With a level of the Saudi standard, what replaces an asset is what that level accepts.
export function buildRoadmap(scan, profile = {}, now = new Date(), level = null) {
  const assets = scan.assets || [];
  const estate = scoreEstate(assets, profile, now);
  const scoreById = new Map(estate.assets.map((item) => [item.id, item]));

  const waves = WAVES.map((wave) => Object.assign({}, wave, { items: [], assets: 0, occurrences: 0 }));

  for (const asset of assets) {
    const index = assignWave(asset);
    const wave = waves[index];
    const scored = scoreById.get(asset.id) || { score: 0, band: 'none' };
    const count = asset.occurrences ? asset.occurrences.length : 0;

    wave.items.push({
      asset: asset.name,
      id: asset.id,
      from: asset.name,
      to: (level && insteadOfAsset(asset, level)) || targetFor(asset),
      risk: scored.score,
      band: scored.band,
      severity: asset.severity,
      occurrences: count,
      effort: effort(asset),
      firstSeen: (asset.occurrences || []).slice(0, 3).map((o) => `${o.file}:${o.line}`),
      why: asset.note || ''
    });
    wave.assets += 1;
    wave.occurrences += count;
  }

  for (const wave of waves) {
    wave.items.sort((a, b) => b.risk - a.risk || b.occurrences - a.occurrences);
  }

  const actions = deriveActions(scan, estate, waves, level);

  return {
    generatedAt: now.toISOString(),
    profile: estate.profile,
    mosca: estate.mosca,
    readiness: estate.readiness,
    waves,
    actions,
    summary: {
      totalAssets: assets.length,
      needsMigration: estate.counts.needsMigration,
      alreadyResistant: estate.counts.quantumResistant,
      firstWaveItems: waves[0].items.length,
      criticalItems: estate.assets.filter((a) => a.band === 'critical').length
    }
  };
}

// The steps that name an algorithm, for everyone and at the two levels of the standard
const STEPS = {
  any: {
    gate: 'miftah scan . --cbom cbom.json --fail-on high',
    tls: ['Enable X25519MLKEM768 on every TLS terminator that faces the internet', 'Hybrid, so a flaw in either half is survivable. Supported by OpenSSL 3.5, BoringSSL, Go 1.24 and current browsers.'],
    ssh: ['Add sntrup761x25519-sha512 or mlkem768x25519-sha256 to SSH', 'Administrative sessions carry the credentials for everything else.'],
    sign: ['Pilot ML-DSA-65 in an internal certificate authority before touching the public chain', 'Signature sizes change assumptions in protocols, embedded devices and hardware security modules.']
  }
};
STEPS.moderate = {
  gate: 'miftah scan . --cbom cbom.json --standard ncs2 --level moderate --fail-on high',
  tls: ['Enable SecP384r1MLKEM1024 on every TLS terminator that faces the internet', 'Of the three hybrid groups in RFC 10024 it is the one whose two halves the standard accepts. OpenSSL has it from version 3.5.'],
  ssh: ['Put mlkem768x25519-sha256 first in the key exchange list of SSH', 'Administrative sessions carry the credentials for everything else.'],
  sign: ['Pilot ML-DSA-87 in an internal certificate authority before touching the public chain', 'The standard asks the root for ADVANCED algorithms at both levels, and signature sizes change assumptions in protocols, devices and hardware modules.']
};
STEPS.advanced = {
  ...STEPS.moderate,
  gate: 'miftah scan . --cbom cbom.json --standard ncs2 --level advanced --fail-on high',
  ssh: ['Put mlkem1024nistp384-sha384 first in the key exchange list of SSH', 'Not every build of OpenSSH has it, so check the version on each server first.']
};

function deriveActions(scan, estate, waves, level) {
  const steps = STEPS[level] || STEPS.any;
  const actions = [];
  const findings = scan.findings || [];
  const has = (id) => findings.some((f) => f.rule === id);

  const first = waves[0].items.map((i) => i.asset);
  if (first.length) {
    const more = first.length - 5;
    actions.push({
      wave: 0,
      priority: 1,
      action: `Deal with what is broken or weak today before anything else, ${first.length} in all`,
      detail: first.slice(0, 5).join(', ') + (more > 0 ? ` and ${more} more` : '')
    });
  }
  if (has('MFT-K001') || has('MFT-K002')) {
    actions.push({
      wave: 0,
      priority: 1,
      action: 'Rotate every key found in the tree and purge it from history',
      detail: 'A key in a repository is a key in every clone, every fork and every backup.'
    });
  }
  if (has('MFT-T002')) {
    actions.push({
      wave: 0,
      priority: 1,
      action: 'Turn certificate verification back on',
      detail: 'Disabled verification defeats the transport layer entirely, quantum computers not required.'
    });
  }
  actions.push({
    wave: 1,
    priority: 2,
    action: 'Generate the CBOM in CI and fail the build on new cryptography that a quantum computer breaks',
    detail: steps.gate
  });
  actions.push({
    wave: 1,
    priority: 2,
    action: 'Put every algorithm choice behind configuration rather than a literal',
    detail: 'The next migration then costs a setting and a test, where this one costs a rebuild.'
  });
  if (estate.counts.quantumBroken > 0) {
    actions.push({
      wave: 2,
      priority: 3,
      action: steps.tls[0],
      detail: steps.tls[1]
    });
    actions.push({
      wave: 2,
      priority: 3,
      action: steps.ssh[0],
      detail: steps.ssh[1]
    });
  }
  if (estate.counts.quantumWeakened > 0) {
    actions.push({
      wave: 3,
      priority: 4,
      action: 'Raise AES-128 to AES-256 for anything with a long secrecy horizon',
      detail: 'Doubling the key is the whole answer to Grover, and it is cheap.'
    });
  }
  actions.push({
    wave: 4,
    priority: 5,
    action: steps.sign[0],
    detail: steps.sign[1]
  });

  return actions.sort((a, b) => a.priority - b.priority);
}

export default buildRoadmap;
