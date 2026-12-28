// An estate: every system of an organisation, scanned and joined into one inventory.
//
// A scan answers for one folder. An organisation has many systems, each with its own
// owner, its own data and its own years of secrecy, and it needs one picture of them.
// The estate file names the systems, and the result is a scan like any other, so the
// CBOM, the report, the register and the console work on it as they are.

import fs from 'node:fs';
import path from 'node:path';

import { scanTree, inventory, GENERATOR } from './scan.js';
import { inspectPath, certificateIdentity } from './certs.js';
import { probe as probeTls, classifyGroup } from './tls.js';
import { lookup } from './catalog.js';
import { probeSsh } from './ssh.js';
import { scoreAsset, scoreEstate, moscaDeficit, band, DEFAULT_PROFILE } from './risk.js';
import { buildRoadmap } from './roadmap.js';

const EXPOSURES = ['internet', 'partner', 'internal', 'airgapped'];
const SYSTEM_KEYS = [
  'name', 'path', 'scan', 'certs', 'endpoints', 'ssh', 'exclude',
  'owner', 'data', 'critical', 'supplier', 'due', 'shelfLife', 'migrationYears', 'exposure',
  'after', 'vendorReady', 'freeze', 'blocked', 'months'
];
// The five kinds of work of a plan, in the order they are done in one system
export const WORK = ['find', 'weak', 'keys', 'rest', 'signatures'];
const ESTATE_KEYS = ['_comment', 'organisation', 'profile', 'systems', 'vendors', 'plan'];
const PLAN_KEYS = ['start', 'teams', 'freeze', 'months'];
const PROFILE_KEYS = ['shelfLife', 'migrationYears', 'crqcYear', 'exposure'];

// Probes at the same time, so a hundred endpoints do not take an hour.
const AT_ONCE = 8;

const isMonth = (text) => typeof text === 'string' && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(text);
const isDate = (text) => /^\d{4}-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/.test(text);

// Reads the estate file and refuses one with a mistake in it. A misspelt key that is
// passed over would drop a system or an owner without a word.
export function parseEstate(text, source = 'the estate file') {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new Error(`${source} is not valid JSON: ${error.message}`);
  }
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`${source} has to be an object with a list called systems.`);
  for (const key of Object.keys(raw)) if (!ESTATE_KEYS.includes(key)) errors.push(`unknown key ${key}`);

  const profile = checkProfile(raw.profile || {}, 'profile', errors);
  const plan = checkPlan(raw.plan || {}, errors);
  const names = new Set();
  const systems = [];
  if (!Array.isArray(raw.systems) || !raw.systems.length) errors.push('systems has to be a list with at least one system');
  for (const [index, item] of (Array.isArray(raw.systems) ? raw.systems : []).entries()) {
    const label = item && item.name ? `system ${item.name}` : `system ${index + 1}`;
    if (!item || typeof item !== 'object') {
      errors.push(`${label} is not an object`);
      continue;
    }
    for (const key of Object.keys(item)) if (!SYSTEM_KEYS.includes(key)) errors.push(`${label}: unknown key ${key}`);
    if (typeof item.name !== 'string' || !item.name.trim()) errors.push(`${label} has no name`);
    else if (/[\\/]/.test(item.name)) errors.push(`${label}: a name cannot hold a slash`);
    else if (names.has(item.name)) errors.push(`${label} is there twice`);
    names.add(item.name);
    for (const key of ['path', 'scan', 'certs', 'owner', 'data', 'supplier', 'due']) {
      if (item[key] !== undefined && typeof item[key] !== 'string') errors.push(`${label}: ${key} has to be text`);
    }
    for (const key of ['endpoints', 'ssh', 'exclude']) {
      if (item[key] !== undefined && !(Array.isArray(item[key]) && item[key].every((one) => typeof one === 'string'))) errors.push(`${label}: ${key} has to be a list of texts`);
    }
    if (item.critical !== undefined && typeof item.critical !== 'boolean') errors.push(`${label}: critical has to be true or false`);
    if (typeof item.due === 'string' && !isDate(item.due)) errors.push(`${label}: due has to be a month such as 2028-06`);
    if (item.after !== undefined && !(Array.isArray(item.after) && item.after.every((one) => typeof one === 'string'))) errors.push(`${label}: after has to be a list of system names`);
    if (item.vendorReady !== undefined && !isMonth(item.vendorReady)) errors.push(`${label}: vendorReady has to be a month such as 2028-06`);
    if (item.blocked !== undefined && (typeof item.blocked !== 'string' || !item.blocked.trim())) errors.push(`${label}: blocked has to say why, in text`);
    checkFreeze(item.freeze, label, errors);
    checkMonths(item.months, label, errors);
    checkProfile(item, label, errors);
    systems.push({ ...item });
  }
  checkOrder(systems, errors);
  if (errors.length) throw new Error(`${source} needs fixing:\n${errors.map((line) => `  ${line}`).join('\n')}`);
  return { organisation: raw.organisation || '', profile, systems, vendors: raw.vendors || null, plan };
}

function checkFreeze(list, label, errors) {
  if (list === undefined) return;
  const right = Array.isArray(list) && list.every((span) => {
    const [from, to, more] = String(span).split('/');
    return more === undefined && isMonth(from) && (to === undefined || (isMonth(to) && to >= from));
  });
  if (!right) errors.push(`${label}: freeze has to be a list of months such as 2027-11/2028-01`);
}

function checkMonths(months, label, errors) {
  if (months === undefined) return;
  if (!months || typeof months !== 'object' || Array.isArray(months)) {
    errors.push(`${label}: months has to be an object such as {"keys": 4}`);
    return;
  }
  for (const [kind, n] of Object.entries(months)) {
    if (!WORK.includes(kind)) errors.push(`${label}: months knows ${WORK.join(', ')} and not ${kind}`);
    else if (!Number.isInteger(n) || n < 1 || n > 60) errors.push(`${label}: months.${kind} has to be a whole number from 1 to 60`);
  }
}

function checkPlan(raw, errors) {
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push('plan has to be an object');
    return {};
  }
  for (const key of Object.keys(raw)) if (!PLAN_KEYS.includes(key)) errors.push(`plan: unknown key ${key}`);
  if (raw.start !== undefined && !isMonth(raw.start)) errors.push('plan: start has to be a month such as 2027-01');
  if (raw.teams !== undefined && (!Number.isInteger(raw.teams) || raw.teams < 1 || raw.teams > 100)) errors.push('plan: teams has to be a whole number from 1 to 100');
  checkFreeze(raw.freeze, 'plan', errors);
  checkMonths(raw.months, 'plan', errors);
  return { ...raw };
}

// A system can wait for another, and two that wait for each other would never start.
function checkOrder(systems, errors) {
  const by = new Map(systems.map((system) => [system.name, system]));
  const list = (system) => (Array.isArray(system.after) ? system.after : []);
  for (const system of systems) {
    for (const name of list(system)) if (!by.has(name)) errors.push(`system ${system.name}: after names ${name}, which is not in the file`);
  }
  const done = new Set();
  const walk = (name, path) => {
    if (path.includes(name)) {
      errors.push(`these systems wait for each other: ${[...path.slice(path.indexOf(name)), name].join(', ')}`);
      return true;
    }
    if (done.has(name) || !by.has(name)) return false;
    const found = list(by.get(name)).some((next) => walk(next, [...path, name]));
    done.add(name);
    return found;
  };
  systems.some((system) => walk(system.name, []));
}

function checkProfile(raw, label, errors) {
  const profile = {};
  const range = { shelfLife: [0, 100], migrationYears: [0, 50], crqcYear: [2025, 2100] };
  for (const key of PROFILE_KEYS) {
    if (raw[key] === undefined) continue;
    if (key === 'exposure') {
      if (!EXPOSURES.includes(raw[key])) errors.push(`${label}: exposure has to be one of ${EXPOSURES.join(', ')}`);
    } else if (typeof raw[key] !== 'number' || raw[key] < range[key][0] || raw[key] > range[key][1]) {
      errors.push(`${label}: ${key} has to be a number from ${range[key][0]} to ${range[key][1]}`);
    }
    profile[key] = raw[key];
  }
  if (label === 'profile') for (const key of Object.keys(raw)) if (!PROFILE_KEYS.includes(key)) errors.push(`profile: unknown key ${key}`);
  return profile;
}

// Folders or saved scans given on the command line, with no estate file
export function estateFromPaths(paths) {
  const names = new Set();
  const systems = paths.map((target) => {
    const base = path.basename(path.resolve(target)).replace(/\.json$/i, '') || 'root';
    let name = base;
    for (let n = 2; names.has(name); n += 1) name = `${base}-${n}`;
    names.add(name);
    return /\.json$/i.test(target) ? { name, scan: target } : { name, path: target };
  });
  return { organisation: '', profile: {}, systems, vendors: null, plan: {} };
}

async function pool(jobs) {
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      next += 1;
      await jobs[next - 1]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, worker));
}

const empty = () => ({ findings: [], named: [], dependencies: [], certificates: [], keystores: [], endpoints: [], sshEndpoints: [], filesScanned: 0 });

// What stopped the scan from seeing a system in full. Each one is a kind and a detail,
// because the brief says them in two languages.
function gapsOf(system, scan) {
  const gaps = [];
  if (scan.missing) gaps.push({ kind: 'missing', detail: scan.missing });
  if (scan.truncated) gaps.push({ kind: 'truncated', detail: '' });
  for (const store of scan.keystores) if (store.locked) gaps.push({ kind: 'keystore', detail: store.file });
  for (const endpoint of [...scan.endpoints, ...scan.sshEndpoints]) if (!endpoint.reachable) gaps.push({ kind: 'endpoint', detail: endpoint.endpoint });
  const looked = scan.filesScanned || scan.certificates.length || scan.endpoints.length || scan.sshEndpoints.length;
  if (!gaps.length && !looked) gaps.push({ kind: 'nothing', detail: '' });
  return gaps;
}

export async function scanEstate(estate, options = {}) {
  const base = options.base || '.';
  const from = (file) => path.resolve(base, file);
  const started = Date.now();
  const parts = [];
  const jobs = [];

  for (const system of estate.systems) {
    const scan = empty();
    parts.push({ system, scan });

    if (system.scan) {
      const file = from(system.scan);
      if (!fs.existsSync(file)) scan.missing = system.scan;
      else {
        const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!Array.isArray(saved.findings)) throw new Error(`${system.scan} is not a saved scan. Write one with miftah scan <path> --json ${system.scan}`);
        if (saved.estate) throw new Error(`${system.scan} is a scan of an estate, and an estate cannot hold another.`);
        for (const [key, value] of Object.entries(saved)) if (value !== null && value !== undefined) scan[key] = value;
      }
    }
    if (system.path) {
      const root = from(system.path);
      if (!fs.existsSync(root)) scan.missing = system.path;
      else {
        const read = scanTree(root, { ...options.scan, exclude: [...(options.scan?.exclude || []), ...(system.exclude || [])] });
        for (const key of ['findings', 'named', 'dependencies', 'certificates', 'keystores']) scan[key] = scan[key].concat(read[key]);
        scan.filesScanned += read.filesScanned;
        scan.truncated = scan.truncated || read.truncated;
        scan.signals = read.signals;
      }
    }
    if (system.certs) {
      if (!fs.existsSync(from(system.certs))) scan.missing = system.certs;
      else addCertificates(scan, inspectPath(from(system.certs)));
    }
    for (const endpoint of system.endpoints || []) {
      jobs.push(async () => {
        const result = await probeTls(endpoint, options.probe);
        scan.endpoints.push(result);
        scan.findings.push(...result.findings);
        scan.certificates.push(...result.chain.filter((cert) => cert && !cert.error).map((cert) => ({ ...cert, source: result.endpoint })));
      });
    }
    for (const endpoint of system.ssh || []) {
      jobs.push(async () => {
        const result = await probeSsh(endpoint, options.probe);
        scan.sshEndpoints.push(result);
        scan.findings.push(...(result.findings || []));
      });
    }
  }
  await pool(jobs);
  return mergeScans(estate, parts, started);
}

function addCertificates(scan, list) {
  for (const cert of list) {
    if (cert.error) {
      scan.keystores.push({ file: cert.source, format: null, locked: true, reason: cert.error, certificates: 0, privateKeys: 0 });
      continue;
    }
    scan.certificates.push(cert);
    scan.findings.push({
      rule: 'MFT-X002',
      title: `Certificate ${cert.publicKey.name} signed with ${cert.signatureAlgorithm}`,
      severity: cert.severity,
      algorithm: cert.publicKey.algorithm || null,
      assetLabel: cert.publicKey.bits ? null : cert.publicKey.name,
      assetPrimitive: cert.publicKey.algorithm === 'RSA' ? 'pke' : 'signature',
      classical: cert.classical,
      quantum: cert.quantum,
      advice: cert.advice,
      file: cert.source,
      line: 0,
      bits: cert.publicKey.bits || null,
      detail: `${cert.subject || ''} expires in ${cert.daysLeft} days`.trim(),
      ...certificateIdentity(cert)
    });
  }
}

// One scan out of many. Every path starts with the name of its system, and every item
// carries that name, so nothing loses where it came from.
export function mergeScans(estate, parts, started = Date.now()) {
  const merged = empty();
  const signals = parts.map(({ scan }) => scan.signals || {});
  const systems = [];

  for (const { system, scan } of parts) {
    const own = (item, key) => ({ ...item, system: system.name, [key]: `${system.name}/${item[key] ?? ''}` });
    merged.findings.push(...scan.findings.map((item) => own(item, 'file')));
    merged.named.push(...scan.named.map((item) => own(item, 'file')));
    merged.dependencies.push(...scan.dependencies.map((item) => own(item, 'manifest')));
    merged.certificates.push(...scan.certificates.filter((cert) => cert && !cert.error).map((item) => own(item, 'source')));
    merged.keystores.push(...scan.keystores.map((item) => own(item, 'file')));
    merged.endpoints.push(...scan.endpoints.map((item) => ({ ...item, system: system.name })));
    merged.sshEndpoints.push(...scan.sshEndpoints.map((item) => ({ ...item, system: system.name })));
    merged.filesScanned += scan.filesScanned || 0;
    systems.push({ ...system, gaps: gapsOf(system, scan) });
  }

  return {
    generator: GENERATOR,
    target: estate.organisation || 'estate',
    startedAt: new Date(started).toISOString(),
    durationMs: Date.now() - started,
    ...merged,
    truncated: parts.some(({ scan }) => scan.truncated),
    certificatesRead: merged.certificates.length,
    // A practice counts for the estate when every system has it.
    signals: Object.fromEntries(['ci', 'ciCryptoInventory', 'baseline', 'codeowners', 'securityPolicy'].map((key) => [key, signals.every((one) => one[key] === true)])),
    assets: inventory(merged.findings),
    estate: { organisation: estate.organisation, profile: estate.profile, plan: estate.plan || {}, systems }
  };
}

// ------------------------------------------------------------------ the picture

export const STEPS = ['seen', 'owned', 'dated', 'planned', 'keys', 'signatures'];

const KEY_EXCHANGE = new Set(['key-agree', 'kem', 'combiner']);
const KEEPS_SECRET = new Set([...KEY_EXCHANGE, 'pke', 'block-cipher', 'stream-cipher', 'ae']);

// Recording today to read later works on what keeps data secret. A broken signature or
// hash is a problem of its own, and it does not open yesterday's traffic. A certificate
// proves a name, and a library is not in use for being installed.
export function opensTraffic(finding) {
  if (finding.quantum !== 'broken' || /^MFT-[XD]/.test(finding.rule)) return false;
  if (/^MFT-(?:T012|S010|S014)$/.test(finding.rule)) return true;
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

export default scanEstate;
