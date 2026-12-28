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
import { probe as probeTls } from './tls.js';
import { probeSsh } from './ssh.js';
import { WORK } from './summary.js';
import { GOAL_FILE_KEYS, readGoals } from './goals.js';

export { WORK, STEPS, opensTraffic, summariseEstate } from './summary.js';

const EXPOSURES = ['internet', 'partner', 'internal', 'airgapped'];
const SYSTEM_KEYS = [
  'name', 'path', 'scan', 'certs', 'endpoints', 'ssh', 'exclude',
  'owner', 'data', 'critical', 'supplier', 'due', 'shelfLife', 'migrationYears', 'exposure',
  'after', 'vendorReady', 'freeze', 'blocked', 'months'
];
const ESTATE_KEYS = ['_comment', 'organisation', 'profile', 'systems', 'vendors', 'plan', ...GOAL_FILE_KEYS];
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
  const strategy = readGoals(raw, systems, errors);
  if (errors.length) throw new Error(`${source} needs fixing:\n${errors.map((line) => `  ${line}`).join('\n')}`);
  return { organisation: raw.organisation || '', profile, systems, vendors: raw.vendors || null, plan, ...strategy };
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
  return { organisation: '', profile: {}, systems, vendors: null, plan: {}, services: [], goals: [], exceptions: [], policiesOff: [] };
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
    estate: {
      organisation: estate.organisation,
      profile: estate.profile,
      plan: estate.plan || {},
      systems,
      ...Object.fromEntries(GOAL_FILE_KEYS.map((key) => [key, estate[key] || []]))
    }
  };
}

export default scanEstate;
