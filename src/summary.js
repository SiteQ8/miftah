// The picture of an estate: what each system holds, what it exposes and how far its move
// has come. It is worked out from a merged scan alone, so a saved one gives the same.
//
// Nothing here reads a file or opens a connection, and the console uses it as it is.

import { lookup } from './catalog.js';
import { classifyGroup } from './groups.js';
import { inventory } from './inventory.js';
import { scoreAsset, scoreEstate, moscaDeficit, band, DEFAULT_PROFILE } from './risk.js';
import { buildRoadmap } from './roadmap.js';

// The five kinds of work of a plan, in the order they are done in one system
export const WORK = ['find', 'weak', 'keys', 'rest', 'signatures'];

export const STEPS = ['seen', 'owned', 'dated', 'planned', 'keys', 'signatures'];

const KEY_EXCHANGE = new Set(['key-agree', 'kem', 'combiner']);
const KEEPS_SECRET = new Set([...KEY_EXCHANGE, 'pke', 'block-cipher', 'stream-cipher', 'ae']);

// Where RSA only signs: the keys of an SSH server or user, and the suites whose key comes
// from ECDHE or DHE. The key of the traffic is not in its hands there.
const SIGNS = /^\s*(?:HostKeyAlgorithms|PubkeyAccepted\w*|HostbasedAccepted\w*|CASignatureAlgorithms)\b/i;
const BESIDE_DHE = /DHE[-_]RSA/gi;
function onlySigns(finding) {
  const line = String(finding.evidence || '');
  if (finding.algorithm !== 'RSA') return false;
  return finding.use === 'signature' || SIGNS.test(line) || (line.match(BESIDE_DHE) !== null && !/RSA/i.test(line.replace(BESIDE_DHE, '')));
}

// Recording today to read later works on what keeps data secret. A broken signature or
// hash is a problem of its own, and it does not open yesterday's traffic. A certificate
// proves a name, and a library is not in use for being installed.
export function opensTraffic(finding) {
  if (finding.quantum !== 'broken' || /^MFT-[XD]/.test(finding.rule)) return false;
  if (/^MFT-(?:T012|S010|S014)$/.test(finding.rule)) return true;
  if (onlySigns(finding)) return false;
  if (/^(?:X|Curve)\d+$/.test(finding.exact || '')) return true;
  const primitive = finding.assetPrimitive || (lookup(finding.algorithm) || {}).primitive;
  return KEEPS_SECRET.has(primitive);
}

// A live endpoint is judged by its verdicts, because what it negotiates is not an
// algorithm of the inventory.
function worstVerdict(findings, profile, now) {
  const pairs = new Map();
  for (const { classical, quantum } of findings) if (classical || quantum) pairs.set(`${classical}|${quantum}`, { classical, quantum, occurrences: [0] });
  return [...pairs.values()].reduce((max, pair) => Math.max(max, scoreAsset(pair, profile, now).score), 0);
}

const month = (date) => date.toISOString().slice(0, 7);
const addMonths = (date, n) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1));

// The last month of each wave of the plan
const WAVE_ENDS = [3, 6, 12, 24, 36];

// Everything the brief and the summary say, worked out from the merged scan alone, so a
// saved one gives the same picture.
export function summariseEstate(scan, profile = DEFAULT_PROFILE, now = new Date()) {
  if (!scan.estate) throw new Error('This scan is not of an estate. Write one with miftah estate <file> --json estate-scan.json');
  const systems = scan.estate.systems.map((system) => {
    const mine = (list) => (list || []).filter((item) => item.system === system.name);
    // A name in a test or in a list of weak ciphers is not in use.
    const findings = mine(scan.findings);
    const inUse = findings.filter((finding) => !finding.contextNote);
    const assets = inventory(inUse);
    const own = { ...profile };
    for (const key of ['shelfLife', 'migrationYears', 'exposure']) if (system[key] !== undefined) own[key] = system[key];
    const scored = scoreEstate(assets, own, now);
    const certificates = mine(scan.certificates);
    const resistant = assets.filter((asset) => asset.quantum === 'resistant');
    const broken = assets.filter((asset) => asset.quantum === 'broken');
    const live = mine(scan.endpoints).filter((endpoint) => endpoint.reachable);
    const risk = Math.max(scored.peakRisk, worstVerdict(inUse.filter((finding) => finding.rule !== 'MFT-D001'), own, now));
    const weakToday = assets.filter((asset) => asset.classical === 'broken' || asset.classical === 'weak');

    return {
      name: system.name,
      owner: system.owner || '',
      data: system.data || '',
      supplier: system.supplier || '',
      critical: system.critical === true,
      due: system.due || '',
      exposure: scored.profile.exposure,
      shelfLife: scored.profile.shelfLife,
      migrationYears: scored.profile.migrationYears,
      mosca: scored.mosca,
      exposed: scored.mosca.breached && inUse.some(opensTraffic),
      assets: assets.length,
      broken: broken.length,
      weakToday: weakToday.length,
      risk,
      band: band(risk),
      readiness: assets.length ? scored.readiness : null,
      worst: scored.assets.slice(0, 3).map((asset) => asset.name),
      certificates: certificates.length,
      gaps: system.gaps || [],
      steps: {
        seen: !(system.gaps || []).length,
        owned: Boolean(system.owner && system.data),
        dated: system.shelfLife !== undefined,
        planned: Boolean(system.due),
        keys: resistant.some((asset) => KEY_EXCHANGE.has(asset.primitive))
          || live.some((endpoint) => (endpoint.versions || []).some((one) => one.supported && classifyGroup(one.group).quantum === 'resistant'))
          || inUse.some((finding) => finding.rule === 'MFT-S015'),
        signatures: resistant.some((asset) => asset.primitive === 'signature')
      },
      late: Boolean(system.due) && system.due.slice(0, 4) >= String(scored.profile.crqcYear)
    };
  });

  systems.sort((a, b) => Number(b.critical) - Number(a.critical) || b.risk - a.risk || b.mosca.deficit - a.mosca.deficit || (a.name < b.name ? -1 : 1));

  const certificates = new Map();
  for (const cert of scan.certificates || []) {
    const key = cert.fingerprint256 || `${cert.subject}|${cert.serialNumber}`;
    if (!certificates.has(key)) certificates.set(key, { cert, systems: new Set() });
    certificates.get(key).systems.add(cert.system);
  }
  const all = [...certificates.values()];
  const daysLeft = (cert) => Math.floor((new Date(cert.validTo).getTime() - now.getTime()) / 86400000);

  const roadmap = buildRoadmap(scan, profile, now);
  const systemsOf = new Map((scan.assets || []).map((asset) => [asset.id, new Set((asset.occurrences || []).map((one) => String(one.file).split('/')[0]))]));
  const exposed = systems.filter((system) => system.exposed);

  return {
    organisation: scan.estate.organisation || '',
    generatedAt: now.toISOString(),
    profile: roadmap.profile,
    mosca: moscaDeficit(profile, now),
    readiness: roadmap.readiness,
    systems,
    exposed: exposed.length,
    longest: exposed.reduce((max, system) => (!max || system.mosca.deficit > max.mosca.deficit ? system : max), null),
    critical: systems.filter((system) => system.critical).length,
    weakToday: systems.filter((system) => system.weakToday).length,
    steps: Object.fromEntries(STEPS.map((step) => [step, systems.filter((system) => system.steps[step]).length])),
    late: systems.filter((system) => system.late).map((system) => system.name),
    suppliers: [...new Set(systems.map((system) => system.supplier).filter(Boolean))],
    certificates: {
      total: all.length,
      broken: all.filter(({ cert }) => cert.quantum === 'broken').length,
      shortKey: all.filter(({ cert }) => cert.classical === 'broken' || cert.classical === 'weak').length,
      expired: all.filter(({ cert }) => daysLeft(cert) < 0).length,
      soon: all.filter(({ cert }) => daysLeft(cert) >= 0 && daysLeft(cert) < 90).length,
      beyond: all.filter(({ cert }) => cert.quantum === 'broken' && new Date(cert.validTo).getUTCFullYear() >= roadmap.profile.crqcYear).length,
      shared: all.filter((item) => item.systems.size > 1).length
    },
    keystores: {
      total: (scan.keystores || []).length,
      locked: (scan.keystores || []).filter((store) => store.locked).length,
      old: new Set((scan.findings || []).filter((finding) => finding.rule === 'MFT-K010' || finding.rule === 'MFT-K011').map((finding) => finding.file)).size
    },
    plan: roadmap.waves.map((wave, index) => {
      // What is resistant already is in the inventory wave and is no work.
      const items = wave.items.filter((item) => item.to !== 'no change needed');
      return {
        id: wave.id,
        key: wave.key,
        name: wave.name,
        by: month(addMonths(now, WAVE_ENDS[index])),
        items: items.length,
        systems: new Set(items.flatMap((item) => [...(systemsOf.get(item.id) || [])])).size
      };
    })
  };
}

export default summariseEstate;
