// The migration plan: what to do in each system, in what order and by when.
//
// The roadmap sorts algorithms into waves. A plan has to live with what an organisation
// cannot change: a supplier that is ready next year, the months when nothing may be
// touched, a system that waits for another, and the number of teams. It says what each
// of them costs in time, and what will be late because of it.

import { inventory } from './inventory.js';
import { WORK, opensTraffic, summariseEstate } from './summary.js';
import { DEFAULT_PROFILE } from './risk.js';
import { targetFor } from './roadmap.js';
import { lookup } from './catalog.js';
import { insteadOfAsset } from './ncs2.js';
import { recipesFor } from './recipes.js';

export { WORK };

// Months of work for one system. They are a starting point to correct in the estate file,
// and every page that uses them says so.
export const MONTHS = { find: 1, weak: 2, keys: 3, rest: 3, signatures: 6 };
export const MANY = 20;

// What waits for a supplier or for another system. Weak cryptography can be turned off
// without either, and it must not wait.
const NEEDS_SUPPLIER = new Set(['keys', 'rest', 'signatures']);

// Dates that others have set. Neither binds a company in Kuwait, and both are what
// suppliers and auditors measure by.
export const DATES = {
  nist: { name: 'NIST IR 8547', url: 'https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf' },
  ncsc: { name: 'NCSC', url: 'https://www.ncsc.gov.uk/guidance/pqc-migration-timelines' }
};

const LAST = 12 * 60;
export const toIndex = (text) => Number(text.slice(0, 4)) * 12 + Number(text.slice(5, 7)) - 1;
export const toMonth = (index) => `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;

// The last folder of a path, on any system. A dot is the folder the scan ran in, which has
// no name in the result.
const nameOf = (target) => String(target || '').split(/[\\/]+/).filter((part) => part && !/^\.+$/.test(part)).pop() || 'project';

// A scan of one project is an estate of one system.
export function asEstate(scan) {
  if (scan.estate) return scan;
  const name = nameOf(scan.target);
  const own = (list) => (list || []).map((item) => ({ ...item, system: name }));
  const gaps = [
    ...(scan.truncated ? [{ kind: 'truncated', detail: '' }] : []),
    ...(scan.keystores || []).filter((store) => store.locked).map((store) => ({ kind: 'keystore', detail: store.file })),
    ...[...(scan.endpoints || []), ...(scan.sshEndpoints || [])].filter((one) => !one.reachable).map((one) => ({ kind: 'endpoint', detail: one.endpoint }))
  ];
  return {
    ...scan,
    findings: own(scan.findings),
    certificates: own(scan.certificates),
    keystores: own(scan.keystores),
    endpoints: own(scan.endpoints),
    sshEndpoints: own(scan.sshEndpoints),
    estate: { organisation: '', profile: scan.profile || {}, plan: {}, systems: [{ name, gaps }] }
  };
}

// The kind of work a finding asks for, or null when it asks for none
export function workOf(finding) {
  // A name in a test or in a list is not in use, and an installed library is no work yet.
  if (finding.contextNote || /^MFT-(?:D|K012)/.test(finding.rule || '')) return null;
  if (finding.materialType || finding.classical === 'broken' || finding.classical === 'weak') return 'weak';
  if (finding.quantum === 'broken') return opensTraffic(finding) ? 'keys' : 'signatures';
  // Only ciphers. NIST expects no move for a hash of 256 bits, so it is no work here.
  if (finding.quantum === 'weakened') return CIPHERS.has((lookup(finding.algorithm) || {}).primitive) ? 'rest' : null;
  return null;
}

const CIPHERS = new Set(['block-cipher', 'stream-cipher', 'ae']);

// RSA and Curve25519 both exchange keys and sign, so the kind of work decides which
// replacement is meant.
function target(asset, kind, level) {
  if (level) return insteadOfAsset(asset, level) || targetFor(asset);
  if (kind === 'keys' && asset.algorithm) return asset.primitive === 'pke' ? 'ML-KEM-768' : 'X25519MLKEM768 hybrid key exchange';
  if (kind === 'signatures' && asset.algorithm) return 'ML-DSA-65';
  return targetFor(asset);
}

// A line that names RSA without a size, such as an import, belongs to the RSA beside it whose
// size is known. It is one change and not two.
function joined(assets) {
  return assets.filter((asset) => {
    if (asset.bits || !asset.algorithm) return true;
    const sized = assets.find((other) => other.bits && other.algorithm === asset.algorithm);
    if (sized) sized.occurrences = sized.occurrences.concat(asset.occurrences);
    return !sized;
  });
}

const STORE = /^MFT-K01[01]$/;
// Versions of TLS, its suites, and code that accepts any certificate
const TLS_RULE = /^MFT-(?:T0|L00[34]$)/;

// The policy that an open item goes against
function policyOf(kind, { rule, asset }) {
  if (kind === 'keys') return 'key-exchange';
  if (kind === 'signatures') return 'signatures';
  if (kind === 'rest') return 'stored-data';
  if (asset && (asset.materialType === 'secret-key' || asset.materialType === 'private-key')) return 'secrets';
  return (asset && asset.protocol === 'tls') || TLS_RULE.test(rule || '') ? 'tls' : 'weak';
}

// Everything that is still open in each system, by kind of work. The plan, its progress and
// the goals are all measured on this list, so they cannot disagree on what counts.
export function openWork(scan, level = null) {
  const estate = asEstate(scan);
  const systems = new Map(estate.estate.systems.map((system) => [system.name, Object.fromEntries(WORK.map((kind) => [kind, []]))]));
  const groups = new Map();
  for (const finding of estate.findings) {
    const kind = workOf(finding);
    if (!kind || !systems.has(finding.system)) continue;
    const key = `${finding.system}\u0000${kind}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(finding);
  }

  for (const [key, findings] of groups) {
    const [name, kind] = key.split('\u0000');
    const list = systems.get(name)[kind];
    const places = (items) => [...new Set(items.map((item) => (item.line ? `${item.file}:${item.line}` : item.file)))];
    const stores = findings.filter((finding) => STORE.test(finding.rule));
    if (stores.length) {
      const where = places(stores);
      list.push({ id: 'keystore', policy: 'keystores', name: 'Old keystore protection', to: 'PKCS#12 with AES-256 and SHA-256', uses: where.length, places: where.slice(0, 3) });
    }
    const rest = findings.filter((finding) => !STORE.test(finding.rule));
    const named = new Set();
    for (const asset of joined(inventory(rest))) {
      const uses = asset.occurrences || [];
      for (const use of uses) named.add(use.line ? `${use.file}:${use.line}` : use.file);
      list.push({
        id: asset.id,
        policy: policyOf(kind, { asset }),
        name: asset.name,
        to: target(asset, kind, level),
        uses: uses.length,
        places: places(uses).slice(0, 3)
      });
    }
    // A finding with no algorithm of its own, such as what a live server negotiated
    const other = rest.filter((finding) => !named.has(finding.line ? `${finding.file}:${finding.line}` : finding.file));
    for (const finding of other) {
      const id = `${finding.rule}|${finding.title}`;
      const known = list.find((item) => item.id === id);
      if (known) known.uses += 1;
      else list.push({ id, policy: policyOf(kind, { rule: finding.rule }), name: finding.title, to: finding.advice || '', uses: 1, places: places([finding]) });
    }
    list.sort((a, b) => b.uses - a.uses || (a.name < b.name ? -1 : 1));
  }
  return systems;
}

const inFreeze = (month, spans) => spans.some(([from, to]) => month >= from && month <= to);
const spansOf = (list) => (list || []).map((span) => {
  const [from, to] = span.split('/');
  return [toIndex(from), toIndex(to || from)];
});

// Month by month: a team takes the next package that may start, and stays with it to the
// end. Simple enough to follow by hand, which matters more in a plan than the last month.
function schedule(packages, start, teams, order) {
  const by = new Map(packages.map((item) => [item.id, item]));
  const waiting = [...packages].sort(order);
  const active = new Set();
  for (const item of packages) Object.assign(item, { start: null, end: null, left: item.months, waits: {} });

  for (let month = start; month < start + LAST && (waiting.length || active.size); month += 1) {
    for (const item of [...waiting]) {
      const before = item.needs.map((id) => by.get(id)).filter(Boolean);
      const open = before.filter((other) => other.end === null || other.end >= month);
      let cause = null;
      if (open.some((other) => other.system === item.system)) continue;
      if (open.length) cause = 'after';
      else if (item.ready !== null && month < item.ready) cause = 'supplier';
      else if (inFreeze(month, item.freeze)) cause = 'freeze';
      else if (active.size >= teams) cause = 'teams';
      if (cause) {
        item.waits[cause] = (item.waits[cause] || 0) + 1;
        continue;
      }
      item.start = month;
      active.add(item);
      waiting.splice(waiting.indexOf(item), 1);
    }
    for (const item of active) {
      if (inFreeze(month, item.freeze)) {
        item.waits.freeze = (item.waits.freeze || 0) + 1;
        continue;
      }
      item.left -= 1;
      if (item.left === 0) {
        item.end = month;
        active.delete(item);
      }
    }
  }
}

const largest = (waits) => Object.entries(waits).sort((a, b) => b[1] - a[1])[0]?.[0] || 'work';

export function buildPlan(scan, options = {}) {
  const now = options.now || new Date();
  const level = options.level || null;
  const estate = asEstate(scan);
  const settings = { ...(estate.estate.plan || {}), ...(options.plan || {}) };
  const profile = { ...DEFAULT_PROFILE, ...(options.profile || {}) };
  const summary = summariseEstate(estate, profile, now);
  const work = openWork(estate, level);
  const given = new Map(estate.estate.systems.map((system) => [system.name, system]));

  const next = now.getUTCFullYear() * 12 + now.getUTCMonth() + 1;
  const start = settings.start ? toIndex(settings.start) : next;
  const teams = settings.teams || 1;
  const packages = [];
  const exceptions = [];

  for (const system of summary.systems) {
    const raw = given.get(system.name) || {};
    const kinds = work.get(system.name);
    const find = [
      ...system.gaps.map((gap) => ({ id: `gap|${gap.kind}|${gap.detail}`, gap })),
      ...(system.steps.owned || !estate.estate.organisation ? [] : [{ id: 'owner', owner: true }])
    ];
    kinds.find = find;
    const blocked = raw.blocked || '';
    let previous = null;
    for (const kind of WORK) {
      const items = kinds[kind];
      if (!items.length) continue;
      if (blocked && kind !== 'find') {
        exceptions.push({ system: system.name, critical: system.critical, kind, reason: blocked, items });
        continue;
      }
      const uses = items.reduce((sum, item) => sum + (item.uses || 0), 0);
      const months = raw.months?.[kind] || settings.months?.[kind] || MONTHS[kind] + (kind !== 'find' && uses > MANY ? 1 : 0);
      const id = `${system.name}|${kind}`;
      packages.push({
        id,
        system: system.name,
        critical: system.critical,
        kind,
        items,
        uses,
        months,
        due: system.due ? toIndex(system.due) : null,
        ready: NEEDS_SUPPLIER.has(kind) && raw.vendorReady ? toIndex(raw.vendorReady) : null,
        freeze: spansOf([...(settings.freeze || []), ...(raw.freeze || [])]),
        // The step before it here, and the same step in each system it waits for
        needs: [...(previous ? [previous] : []), ...(NEEDS_SUPPLIER.has(kind) ? raw.after || [] : []).map((name) => `${name}|${kind}`)],
        steps: kind === 'find' ? [] : recipesFor(kind, items, estate, system.name, level),
        deficit: system.mosca.deficit
      });
      previous = id;
    }
  }

  const rank = (item) => WORK.indexOf(item.kind);
  const order = (a, b) => rank(a) - rank(b)
    || Number(b.critical) - Number(a.critical)
    || (a.due ?? Infinity) - (b.due ?? Infinity)
    || b.deficit - a.deficit
    || (a.id < b.id ? -1 : 1);
  schedule(packages, start, teams, order);

  const systems = summary.systems.map((system) => {
    const own = packages.filter((item) => item.system === system.name);
    const end = own.reduce((max, item) => Math.max(max, item.end), -1);
    const keys = own.find((item) => item.kind === 'keys');
    const due = system.due ? toIndex(system.due) : null;
    const waits = {};
    for (const item of own) for (const [cause, n] of Object.entries(item.waits)) waits[cause] = (waits[cause] || 0) + n;
    const blocked = exceptions.some((item) => item.system === system.name);
    return {
      name: system.name,
      critical: system.critical,
      owner: system.owner,
      data: system.data,
      supplier: system.supplier,
      exposed: system.exposed,
      shelfLife: system.shelfLife,
      blocked,
      unread: !system.assets && !system.steps.seen,
      months: own.reduce((sum, item) => sum + item.months, 0),
      start: own.length ? toMonth(Math.min(...own.map((item) => item.start))) : null,
      end: own.length ? toMonth(end) : null,
      // From the month after its key exchange has moved, what is recorded stays closed.
      protectedFrom: system.exposed && keys ? toMonth(keys.end + 1) : null,
      due: system.due || null,
      late: due !== null && own.length > 0 && end > due ? end - due : 0,
      cause: largest(waits),
      waits
    };
  });

  const ends = (test) => packages.filter(test).map((item) => item.end);
  const by = (test, year) => {
    const list = ends(test);
    return list.length ? Math.max(...list) <= year * 12 + 11 : true;
  };
  const clear = exceptions.length === 0;
  const vulnerable = (item) => item.kind === 'keys' || item.kind === 'signatures';
  const dates = [
    { by: 'ncsc', year: 2028, key: 'found', met: by((item) => item.kind === 'find', 2028) },
    { by: 'nist', year: 2030, key: 'deprecated', met: clear && by(vulnerable, 2030) },
    { by: 'ncsc', year: 2031, key: 'priority', met: !exceptions.some((item) => item.critical) && by((item) => item.critical, 2031) },
    { by: 'nist', year: 2035, key: 'disallowed', met: clear && by(vulnerable, 2035) },
    { by: 'ncsc', year: 2035, key: 'complete', met: clear && by(() => true, 2035) },
    { by: 'own', year: summary.profile.crqcYear, key: 'horizon', met: clear && by((item) => item.kind === 'keys', summary.profile.crqcYear - 1) }
  ].sort((a, b) => a.year - b.year);

  const last = packages.length ? Math.max(...packages.map((item) => item.end)) : null;
  const plan = {
    organisation: estate.estate.organisation || '',
    target: scan.target || '',
    generatedAt: now.toISOString(),
    profile: summary.profile,
    start: toMonth(start),
    end: last === null ? null : toMonth(last),
    teams,
    freeze: settings.freeze || [],
    packages: packages.map(({ left, deficit, needs, freeze, ready, due, ...item }) => ({
      ...item, start: toMonth(item.start), end: toMonth(item.end), needs, ready: ready === null ? null : toMonth(ready), cause: largest(item.waits)
    })).sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.end < b.end ? -1 : a.end > b.end ? 1 : 0)),
    exceptions,
    systems,
    dates,
    // Systems that nobody has read may hold work that is not in the plan.
    unread: systems.filter((system) => system.unread).map((system) => system.name)
  };
  plan.options = options.compare === false ? [] : compareTeams(packages, start, teams, order, systems);
  return plan;
}

// What one team more or less changes. This is the question that a budget is about.
function compareTeams(packages, start, teams, order, systems) {
  if (!packages.length) return [];
  const due = new Map(systems.map((system) => [system.name, system.due ? toIndex(system.due) : null]));
  const rows = [];
  const most = Math.min(8, new Set(packages.map((item) => item.system)).size);
  for (let n = 1; n <= Math.max(most, teams); n += 1) {
    if (n > most && n !== teams) continue;
    const copy = packages.map((item) => ({ ...item }));
    schedule(copy, start, n, order);
    const ends = new Map();
    for (const item of copy) ends.set(item.system, Math.max(ends.get(item.system) ?? -1, item.end));
    const row = {
      teams: n,
      end: toMonth(Math.max(...copy.map((item) => item.end))),
      late: [...ends].filter(([name, end]) => due.get(name) !== null && end > due.get(name)).length,
      now: n === teams
    };
    const before = rows[rows.length - 1];
    if (row.now || !before || before.end !== row.end || before.late !== row.late) rows.push(row);
  }
  return rows;
}

export default buildPlan;
