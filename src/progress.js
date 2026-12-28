// Measured progress: what was open in the first scan, what has been closed since, and
// whether that keeps up with the plan.
//
// A number that goes down is not progress by itself. A system that nobody read this time
// shows nothing open, and so does one that was dropped from the file. Both are told apart
// from work that was done.

import { WORK, asEstate, buildPlan, openWork, toIndex, toMonth } from './plan.js';

const MEASURED = WORK.filter((kind) => kind !== 'find');
const empty = () => ({ first: 0, found: 0, closed: 0, open: 0 });
const monthOf = (date) => date.getUTCFullYear() * 12 + date.getUTCMonth();

function snapshot(scan, level) {
  const at = new Date(scan.startedAt || NaN);
  if (Number.isNaN(at.getTime())) throw new Error(`A scan has no date, so it cannot be placed in time: ${scan.target || 'unknown'}`);
  const estate = asEstate(scan);
  const work = openWork(estate, level);
  const systems = new Map();
  for (const system of estate.estate.systems) {
    const kinds = work.get(system.name);
    systems.set(system.name, {
      // Seen in full, because half a reading cannot prove that something is gone
      full: !(system.gaps || []).length,
      open: new Map(MEASURED.flatMap((kind) => kinds[kind].map((item) => [`${kind}|${item.id}`, { kind, name: item.name }])))
    });
  }
  return { at, scan: estate, systems };
}

export function measureProgress(scans, options = {}) {
  if (!Array.isArray(scans) || scans.length < 2) throw new Error('Progress needs two scans or more, made at different times.');
  const series = scans.map((scan) => snapshot(scan, options.level || null)).sort((a, b) => a.at - b.at);
  // One folder scanned under two names is one project.
  if (series.every((one) => one.systems.size === 1 && !one.scan.estate.organisation)) {
    const [name] = series[series.length - 1].systems.keys();
    for (const one of series) one.systems = new Map([[name, [...one.systems.values()][0]]]);
  }
  const first = series[0];
  const last = series[series.length - 1];

  const names = new Set(series.flatMap((one) => [...one.systems.keys()]));
  const state = new Map([...names].map((name) => [name, { ever: new Map(), open: new Set(), start: null }]));
  const points = [];

  for (const one of series) {
    const totals = Object.fromEntries(MEASURED.map((kind) => [kind, 0]));
    for (const [name, own] of state) {
      const seen = one.systems.get(name);
      if (seen) {
        for (const [id, item] of seen.open) {
          own.ever.set(id, item);
          own.open.add(id);
        }
        // What was open stays open until a full reading no longer finds it.
        if (seen.full) for (const id of [...own.open]) if (!seen.open.has(id)) own.open.delete(id);
        if (own.start === null) own.start = new Set(own.open);
      }
      if (!last.systems.has(name)) continue;
      for (const id of own.open) totals[own.ever.get(id).kind] += 1;
    }
    points.push({ at: one.at.toISOString(), open: totals, total: Object.values(totals).reduce((sum, n) => sum + n, 0) });
  }

  const kinds = Object.fromEntries(MEASURED.map((kind) => [kind, empty()]));
  const systems = [];
  for (const [name, own] of state) {
    if (!last.systems.has(name)) continue;
    const row = { name, ...empty(), kinds: Object.fromEntries(MEASURED.map((kind) => [kind, empty()])), full: last.systems.get(name).full, isNew: !first.systems.has(name) };
    for (const [id, item] of own.ever) {
      for (const count of [row, row.kinds[item.kind], kinds[item.kind]]) {
        if (own.start && own.start.has(id)) count.first += 1;
        else count.found += 1;
        if (own.open.has(id)) count.open += 1;
        else count.closed += 1;
      }
    }
    // Nothing open in a system that was not read is not a finished system.
    row.share = row.full || row.first + row.found ? share(row) : null;
    row.left = [...own.open].map((id) => own.ever.get(id).name).filter((one, index, list) => list.indexOf(one) === index).slice(0, 4);
    systems.push(row);
  }
  for (const count of Object.values(kinds)) count.share = share(count);
  const total = systems.reduce((sum, row) => {
    for (const key of Object.keys(sum)) sum[key] += row[key];
    return sum;
  }, empty());

  const months = (last.at - first.at) / 86400000 / 30.4375;
  // Less than a month says nothing about a pace.
  const pace = months >= 1 && total.closed > 0 ? total.closed / months : null;
  const finish = total.open === 0 ? toMonth(monthOf(last.at)) : pace ? toMonth(Math.min(monthOf(last.at) + Math.ceil(total.open / pace), 12 * 9999)) : null;

  // The plan as it stood at the first scan, so that nobody moves the goal afterwards.
  const plan = buildPlan(first.scan, { profile: options.profile, level: options.level, now: first.at, compare: false });
  const now = monthOf(last.at);
  const behind = plan.packages
    .filter((item) => item.kind !== 'find' && toIndex(item.end) < now && last.systems.has(item.system))
    .map((item) => {
      const left = item.items.filter((one) => state.get(item.system)?.open.has(`${item.kind}|${one.id}`));
      return { system: item.system, kind: item.kind, end: item.end, open: left.length, of: item.items.length, names: left.map((one) => one.name).slice(0, 4) };
    })
    .filter((item) => item.open);

  return {
    organisation: last.scan.estate.organisation || '',
    target: last.scan.target || '',
    from: first.at.toISOString(),
    to: last.at.toISOString(),
    scans: series.length,
    months: Number(months.toFixed(1)),
    total: { ...total, share: share(total) },
    kinds,
    systems: systems.sort((a, b) => b.open - a.open || (a.name < b.name ? -1 : 1)),
    points,
    pace: pace === null ? null : Number(pace.toFixed(2)),
    finish,
    planEnd: plan.end,
    crqcYear: plan.profile.crqcYear,
    behind,
    // Neither of these is progress, so both are named.
    unread: systems.filter((row) => !row.full).map((row) => row.name),
    gone: [...names].filter((name) => !last.systems.has(name))
  };
}

function share({ first, found, closed }) {
  const all = first + found;
  return all ? Math.floor((closed / all) * 100) : 100;
}

export default measureProgress;
