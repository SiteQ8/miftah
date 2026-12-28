// Goals: a priority of the business turned into something that can be measured.
//
// A goal names the policies it has to meet, the systems it covers, the month it is due and
// who answers for it. It is complete when nothing in its systems goes against its policies,
// so the number comes from the scan and nobody fills it in by hand.

import { asEstate, buildPlan, toMonth } from './plan.js';
import { summariseEstate } from './summary.js';
import { DEFAULT_PROFILE } from './risk.js';
import { LONG, POLICY, POLICY_IDS, checkPolicies } from './policies.js';
import { emptyHistory, follow, readingOf } from './history.js';

export const VALUES = ['high', 'medium', 'low'];
const EXPOSURES = ['internet', 'partner', 'internal', 'airgapped'];

// The goals that most estates need, in the order they are usually reached. by is a date that
// somebody outside the organisation has set.
export const TEMPLATES = [
  { id: 'know', stage: 'discover', policies: ['inventory', 'owners', 'dates'], scope: {} },
  { id: 'suppliers', stage: 'discover', policies: ['suppliers'], scope: { supplier: true } },
  { id: 'today', stage: 'today', policies: ['weak', 'tls', 'secrets', 'keystores'], scope: {} },
  { id: 'certificates', stage: 'today', policies: ['renewal', 'certificates'], scope: {} },
  { id: 'traffic', stage: 'quantum', policies: ['key-exchange', 'tls'], scope: { value: ['high'] } },
  { id: 'long', stage: 'quantum', policies: ['key-exchange', 'stored-data', 'keystores'], scope: { shelfLife: LONG } },
  { id: 'signatures', stage: 'quantum', policies: ['signatures', 'certificates'], scope: {} },
  { id: 'critical', stage: 'quantum', policies: ['weak', 'tls', 'secrets', 'keystores', 'key-exchange', 'signatures'], scope: { critical: true }, by: '2031-12' },
  { id: 'nist', stage: 'standard', policies: ['key-exchange', 'signatures'], scope: {}, by: '2030-12' },
  { id: 'corf', stage: 'standard', policies: ['inventory', 'owners', 'dates', 'suppliers', 'weak', 'tls', 'secrets', 'keystores'], scope: {} },
  { id: 'ncs2', stage: 'standard', policies: ['ncs2'], scope: {}, level: true }
];
export const TEMPLATE = Object.fromEntries(TEMPLATES.map((template) => [template.id, template]));

// ------------------------------------------------------------- what is written

const SERVICE_KEYS = ['name', 'value', 'why', 'owner', 'systems'];
const GOAL_KEYS = ['id', 'name', 'template', 'policies', 'scope', 'target', 'from', 'owner'];
const SCOPE_KEYS = ['services', 'systems', 'value', 'critical', 'exposure', 'shelfLife', 'supplier'];
const EXCEPTION_KEYS = ['policy', 'system', 'item', 'until', 'reason', 'by'];
export const GOAL_FILE_KEYS = ['services', 'goals', 'exceptions', 'policiesOff'];

const isMonth = (text) => typeof text === 'string' && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(text);
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const asList = (value) => (Array.isArray(value) ? value : [value]);

// Reads services, goals and exceptions, and says every mistake it finds. A goal with a
// misspelt service would otherwise cover nothing and look finished.
export function readGoals(raw, systems, errors = []) {
  const names = new Set(systems.map((system) => system.name));
  const list = (key) => {
    if (raw[key] === undefined) return [];
    if (Array.isArray(raw[key])) return raw[key];
    errors.push(`${key} has to be a list`);
    return [];
  };
  const unknown = (item, keys, label) => {
    for (const key of Object.keys(item)) if (!keys.includes(key)) errors.push(`${label}: unknown key ${key}`);
  };
  const missing = (wanted, known, label, what) => {
    for (const one of wanted) if (!known.has(one)) errors.push(`${label} names the ${what} ${one}, which is not in the file`);
  };

  const services = [];
  for (const [index, item] of list('services').entries()) {
    const label = isObject(item) && item.name ? `service ${item.name}` : `service ${index + 1}`;
    if (!isObject(item)) {
      errors.push(`${label} is not an object`);
      continue;
    }
    unknown(item, SERVICE_KEYS, label);
    if (!isText(item.name)) errors.push(`${label} has no name`);
    else if (services.some((other) => other.name === item.name)) errors.push(`${label} is there twice`);
    if (item.value !== undefined && !VALUES.includes(item.value)) errors.push(`${label}: value has to be one of ${VALUES.join(', ')}`);
    for (const key of ['why', 'owner']) if (item[key] !== undefined && typeof item[key] !== 'string') errors.push(`${label}: ${key} has to be text`);
    if (!Array.isArray(item.systems) || !item.systems.length) errors.push(`${label}: systems has to be a list with at least one system`);
    else missing(item.systems, names, label, 'system');
    services.push({ value: 'medium', why: '', owner: '', ...item, systems: Array.isArray(item.systems) ? item.systems : [] });
  }

  const goals = [];
  const known = new Set(services.map((service) => service.name));
  for (const [index, item] of list('goals').entries()) {
    const label = isObject(item) && (item.name || item.template) ? `goal ${item.name || item.template}` : `goal ${index + 1}`;
    if (!isObject(item)) {
      errors.push(`${label} is not an object`);
      continue;
    }
    unknown(item, GOAL_KEYS, label);
    if (item.id !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(item.id)) errors.push(`${label}: id has to be small letters, digits and dashes`);
    if (item.id !== undefined && goals.some((other) => other.id === item.id)) errors.push(`${label}: the id ${item.id} is there twice`);
    if (item.template !== undefined && !TEMPLATE[item.template]) errors.push(`${label}: template has to be one of ${Object.keys(TEMPLATE).join(', ')}`);
    if (item.policies !== undefined) {
      if (!Array.isArray(item.policies) || !item.policies.length) errors.push(`${label}: policies has to be a list with at least one policy`);
      else for (const id of item.policies) if (!POLICY[id]) errors.push(`${label} names the policy ${id}, and the policies are ${POLICY_IDS.join(', ')}`);
    }
    if (item.template === undefined && item.policies === undefined) errors.push(`${label} needs a template or a list of policies`);
    if (!isMonth(item.target)) errors.push(`${label}: target has to be a month such as 2028-06`);
    if (item.from !== undefined && !isMonth(item.from)) errors.push(`${label}: from has to be a month such as 2027-01`);
    if (isMonth(item.from) && isMonth(item.target) && item.from > item.target) errors.push(`${label}: from is after target`);
    for (const key of ['name', 'owner']) if (item[key] !== undefined && typeof item[key] !== 'string') errors.push(`${label}: ${key} has to be text`);
    const scope = item.scope === undefined ? undefined : checkScope(item.scope, label, { names, known, errors, unknown, missing });
    goals.push({ ...item, id: item.id || freeId(goals, list('goals'), item.template || 'goal'), scope: scope ?? { ...(TEMPLATE[item.template] || {}).scope } });
  }

  const exceptions = [];
  for (const [index, item] of list('exceptions').entries()) {
    const label = `exception ${index + 1}`;
    if (!isObject(item)) {
      errors.push(`${label} is not an object`);
      continue;
    }
    unknown(item, EXCEPTION_KEYS, label);
    if (!POLICY[item.policy]) errors.push(`${label}: policy has to be one of ${POLICY_IDS.join(', ')}`);
    if (!names.has(item.system)) errors.push(`${label}: system has to be the name of a system in the file`);
    if (item.item !== undefined && !isText(item.item)) errors.push(`${label}: item has to be text`);
    // One without an end would hide the violation for good.
    if (!isMonth(item.until)) errors.push(`${label}: until has to be a month such as 2027-06`);
    if (!isText(item.reason)) errors.push(`${label}: reason has to say why`);
    if (item.by !== undefined && typeof item.by !== 'string') errors.push(`${label}: by has to be text`);
    exceptions.push({ ...item });
  }

  const policiesOff = list('policiesOff');
  for (const id of policiesOff) if (!POLICY[id]) errors.push(`policiesOff names ${id}, and the policies are ${POLICY_IDS.join(', ')}`);
  return { services, goals, exceptions, policiesOff };
}

function checkScope(scope, label, { names, known, errors, unknown, missing }) {
  if (!isObject(scope)) {
    errors.push(`${label}: scope has to be an object such as {"services": ["Payments"]}`);
    return {};
  }
  unknown(scope, SCOPE_KEYS, `${label}, scope`);
  for (const [key, all, what] of [['services', known, 'service'], ['systems', names, 'system']]) {
    if (scope[key] === undefined) continue;
    if (!Array.isArray(scope[key]) || !scope[key].length) errors.push(`${label}, scope: ${key} has to be a list with at least one name`);
    else missing(scope[key], all, `${label}, scope`, what);
  }
  for (const [key, all] of [['value', VALUES], ['exposure', EXPOSURES]]) {
    if (scope[key] !== undefined && !asList(scope[key]).every((one) => all.includes(one))) errors.push(`${label}, scope: ${key} takes ${all.join(', ')}`);
  }
  if (scope.critical !== undefined && scope.critical !== true) errors.push(`${label}, scope: critical can only be true`);
  if (scope.supplier !== undefined && scope.supplier !== true && !isText(scope.supplier)) errors.push(`${label}, scope: supplier has to be true or the name of one`);
  if (scope.shelfLife !== undefined && !(typeof scope.shelfLife === 'number' && scope.shelfLife >= 0 && scope.shelfLife <= 100)) errors.push(`${label}, scope: shelfLife has to be a number of years`);
  const clean = { ...scope };
  for (const key of ['value', 'exposure']) if (clean[key] !== undefined) clean[key] = asList(clean[key]);
  return clean;
}

export function freeId(goals, all, base) {
  const taken = new Set([...goals.map((goal) => goal.id), ...all.map((goal) => goal && goal.id).filter(Boolean)]);
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  return id;
}

// ------------------------------------------------------------------- the scope

// Where nobody has named the services, each system stands for itself and a critical one
// counts as high value. The pages say so.
export function servicesOf(given, systems) {
  if (given && given.length) return given.map((service) => ({ ...service, derived: false }));
  return systems.map((system) => ({ name: system.name, value: system.critical ? 'high' : 'medium', why: '', owner: system.owner || '', systems: [system.name], derived: true }));
}

// The value of a system is that of the best service it carries.
export function valueOf(services) {
  const value = new Map();
  for (const service of services) {
    for (const name of service.systems) {
      if (!value.has(name) || VALUES.indexOf(service.value) < VALUES.indexOf(value.get(name))) value.set(name, service.value);
    }
  }
  return value;
}

// The systems and services that are named, or all of them, and then only those that fit
// every other word of the scope.
export function systemsIn(scope = {}, systems, services) {
  const named = scope.systems || scope.services
    ? new Set([...(scope.systems || []), ...services.filter((service) => (scope.services || []).includes(service.name)).flatMap((service) => service.systems)])
    : null;
  const value = scope.value ? valueOf(services) : null;
  return systems.filter((system) => (!named || named.has(system.name))
    && (!value || asList(scope.value).includes(value.get(system.name)))
    && (!scope.critical || system.critical)
    && (!scope.exposure || asList(scope.exposure).includes(system.exposure))
    && (scope.shelfLife === undefined || system.shelfLife >= scope.shelfLife)
    && (!scope.supplier || (scope.supplier === true ? Boolean(system.supplier) : system.supplier === scope.supplier)));
}

export const policiesOf = (goal) => goal.policies || (TEMPLATE[goal.template] || {}).policies || [];

// ----------------------------------------------------------------- the measure

const MONTH = 30.4375 * 86400000;
const endOf = (month) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0, 23, 59, 59)).getTime();
const monthOf = (time) => new Date(time).toISOString().slice(0, 7);
const share = (closed, total) => (total ? Math.floor((closed / total) * 100) : 100);
const round = (n) => Math.round(n * 10) / 10;

// An exception holds for one item or for the whole policy in a system, to the end of its month.
const covers = (exception, id, system) => exception.system === system && id.startsWith(`${exception.policy}|`)
  && (exception.item === undefined || id === `${exception.policy}|${exception.item}`);

// Everything that the goals, the services and the policies say, in one piece, so that the
// command line, the reports and the console all tell the same story.
export function measureGoals(scan, options = {}) {
  const now = options.now || new Date(scan.startedAt || Date.now());
  const level = options.level || null;
  const profile = { ...DEFAULT_PROFILE, ...(options.profile || {}) };
  const estate = asEstate(scan);
  const pick = (key) => options[key] || estate.estate[key] || [];
  const summary = options.summary || summariseEstate(estate, profile, now);
  const checks = options.checks || checkPolicies(estate, { profile, level, now, summary });
  const plan = options.plan || buildPlan(estate, { profile, level, now, compare: false });
  const off = new Set(pick('policiesOff'));
  const services = servicesOf(pick('services'), summary.systems);
  const exceptions = pick('exceptions');

  const today = readingOf(checks, { at: scan.startedAt || now, level });
  const history = options.history || emptyHistory();
  const names = { ...history.names, ...today.names };
  const readings = [...history.readings.filter((one) => one.at < today.reading.at), today.reading];
  const followed = follow(readings, level);
  const last = readings.length - 1;

  const active = exceptions.filter((one) => endOf(one.until) >= now.getTime());
  const waived = (id, system) => active.find((one) => covers(one, id, system));
  const checked = new Map(checks.map((system) => [system.name, system]));
  const seen = new Map(checks.flatMap((system) => Object.values(system.cells).flatMap((cell) => cell.violations.map((one) => [`${system.name}|${one.id}`, one]))));
  const packages = new Map(plan.packages.map((item) => [item.id, item]));
  const blocked = new Set(plan.exceptions.map((item) => `${item.system}|${item.kind}`));

  // One violation as it is told, also when the system could not be read this time
  const tell = (system, id) => {
    const found = seen.get(`${system}|${id}`);
    const policy = POLICY[id.split('|')[0]];
    const work = policy ? policy.work : null;
    const item = found || { id, policy: id.split('|')[0], system, item: id.slice(id.indexOf('|') + 1), work, name: names[id] || '', to: '', uses: 0, places: [], carried: true };
    const step = packages.get(`${system}|${work}`);
    return { ...item, month: step ? step.end : null, stuck: blocked.has(`${system}|${work}`) };
  };

  const measured = pick('goals').map((goal) => {
    const systems = systemsIn(goal.scope, summary.systems, services).map((system) => system.name);
    const policies = policiesOf(goal).filter((id) => POLICY[id] && !off.has(id) && (id !== 'ncs2' || level));
    return { goal, systems, policies, ...measure({ goal, systems, policies }) };
  });

  // A goal is measured from the first scan in the month it was set, or from the last one before.
  function startOf(month) {
    const index = readings.findIndex((one) => one.at.slice(0, 7) >= month);
    if (index < 0) return last;
    return readings[index].at.slice(0, 7) === month ? index : Math.max(0, index - 1);
  }

  function measure({ goal, systems, policies }) {
    const from = goal.from ? startOf(goal.from) : 0;
    const wanted = new Set(policies);
    const rows = new Map(policies.map((id) => [id, { id, applies: 0, unknown: [], first: 0, found: 0, closed: 0, open: 0, waived: 0 }]));
    const open = [];
    const closed = [];
    const set = [];
    const counts = readings.slice(from).map(() => 0);

    for (const name of systems) {
      const cells = (checked.get(name) || { cells: {} }).cells;
      for (const id of policies) {
        const cell = cells[id];
        if (!cell || !cell.applies) continue;
        rows.get(id).applies += 1;
        if (!cell.known) rows.get(id).unknown.push(name);
      }
      const own = followed.get(name);
      if (!own) continue;
      const start = Math.max(from, own.since);
      const mine = (index) => [...own.open[index]].filter((id) => wanted.has(id.split('|')[0]));
      const first = new Set(mine(start));
      const ever = new Set();
      for (let index = start; index <= last; index += 1) {
        for (const id of mine(index)) {
          ever.add(id);
          if (!waived(id, name)) counts[index - from] += 1;
        }
      }
      const still = new Set(mine(last));
      for (const id of ever) {
        const row = rows.get(id.split('|')[0]);
        const exception = still.has(id) && waived(id, name);
        if (exception) {
          row.waived += 1;
          set.push({ ...tell(name, id), until: exception.until, reason: exception.reason, by: exception.by || '' });
          continue;
        }
        if (first.has(id)) row.first += 1;
        else row.found += 1;
        if (still.has(id)) {
          row.open += 1;
          open.push(tell(name, id));
        } else {
          row.closed += 1;
          closed.push({ system: name, id, policy: id.split('|')[0], item: id.slice(id.indexOf('|') + 1), name: names[id] || '' });
        }
      }
    }

    const applies = [...rows.values()].some((row) => row.applies);
    const list = [...rows.values()].map((row) => ({
      ...row,
      share: share(row.closed, row.first + row.found),
      met: row.open === 0 && row.unknown.length === 0,
      // How deep the cut of this policy is on the key that stands for the goal. A goal that
      // covers nothing is a blank, and not a finished key.
      cut: !applies ? 0 : row.open === 0 && row.unknown.length === 0 ? 1 : row.first + row.found ? row.closed / (row.first + row.found) : 0
    }));
    const total = list.reduce((sum, row) => sum + row.first + row.found, 0);
    const done = list.reduce((sum, row) => sum + row.closed, 0);
    const blind = [...new Set(list.flatMap((row) => row.unknown))];

    const begin = Date.parse(readings[from].at);
    const at = Date.parse(readings[last].at);
    const deadline = goal.target ? endOf(goal.target) : at;
    const elapsed = (at - begin) / MONTH;
    const period = Math.max((deadline - begin) / MONTH, 0.5);
    // Where a straight line from the first reading to the target stands today. Whoever is
    // under it ends after the target at the same pace, so there is one rule and not two.
    const line = elapsed < 1 ? 0 : Math.min(total, (total * elapsed) / period);
    const due = open.length ? monthOf(begin + (period * MONTH * (done + 1)) / total) : null;
    const pace = elapsed >= 1 && done ? done / elapsed : null;
    const left = (deadline - Math.max(at, now.getTime())) / MONTH;

    // The plan reaches the goal when the last step that one of its violations waits for ends.
    const steps = [...new Set(open.filter((one) => one.work).map((one) => `${one.system}|${one.work}`))].map((id) => packages.get(id)).filter(Boolean);
    const planEnd = steps.length ? steps.reduce((max, step) => (step.end > max ? step.end : max), '') : null;

    let state = 'on-track';
    if (!applies) state = 'empty';
    else if (!open.length) state = blind.length ? 'blind' : 'done';
    else if (now.getTime() > deadline) state = 'late';
    else if (elapsed < 1) state = 'started';
    // Nobody is behind before the first one is due.
    else if (done < line && (done || line >= 1)) state = 'behind';

    return {
      state,
      rows: list,
      met: applies ? list.filter((row) => row.met).length : 0,
      total,
      first: list.reduce((sum, row) => sum + row.first, 0),
      found: list.reduce((sum, row) => sum + row.found, 0),
      closed: done,
      open: open.length,
      waived: set.length,
      // Nothing found in a system that nobody read is not a finished goal.
      share: !applies || (!total && blind.length) ? null : share(done, total),
      expected: Math.ceil(line - 1e-9),
      // Violations a month, so far and from now on
      pace,
      needed: open.length && left > 0 ? open.length / Math.max(left, 1) : null,
      finish: open.length && pace ? monthOf(at + (open.length / pace) * MONTH) : null,
      // The month by which one more has to be resolved to stay on that line
      due,
      from: readings[from].at,
      planEnd,
      planLate: Boolean(planEnd && goal.target && planEnd > goal.target),
      stuck: [...new Set(open.filter((one) => one.stuck).map((one) => one.system))],
      blind,
      points: readings.slice(from).map((one, index) => ({ at: one.at, open: counts[index] })),
      violations: open.sort(byPlan),
      resolved: closed,
      exceptions: set
    };
  }

  // Every open violation of the policies that are on, once, with the goals that hold it
  const all = [];
  for (const [name, own] of followed) {
    if (!checked.has(name)) continue;
    for (const id of own.open[last]) {
      const policy = id.split('|')[0];
      if (!POLICY[policy] || off.has(policy) || waived(id, name)) continue;
      const goals = measured.filter((one) => one.policies.includes(policy) && one.systems.includes(name)).map((one) => one.goal.id);
      const before = last ? own.open[last - 1] : null;
      all.push({ ...tell(name, id), goals, fresh: Boolean(before) && own.since < last && !before.has(id) });
    }
  }
  all.sort(byPlan);

  // The same count for the whole estate, whether a goal holds the violation or not
  const whole = { total: 0, closed: 0, open: all.length };
  for (const [name, own] of followed) {
    if (!checked.has(name)) continue;
    const ever = new Set(own.open.slice(own.since).flatMap((ids) => [...ids]).filter((id) => POLICY[id.split('|')[0]] && !off.has(id.split('|')[0]) && !waived(id, name)));
    whole.total += ever.size;
  }
  whole.closed = whole.total - whole.open;

  const by = new Map(summary.systems.map((system) => [system.name, system]));
  const ranked = services.map((service) => {
    const own = service.systems.map((name) => by.get(name)).filter(Boolean);
    const inside = new Set(service.systems);
    const open = all.filter((one) => inside.has(one.system));
    const exposed = own.filter((system) => system.exposed).reduce((max, system) => Math.max(max, system.mosca.deficit), 0);
    return {
      ...service,
      critical: own.some((system) => system.critical),
      shelfLife: own.reduce((max, system) => Math.max(max, system.shelfLife), 0),
      reach: EXPOSURES.find((one) => own.some((system) => system.exposure === one)) || null,
      exposed: round(exposed),
      unread: own.filter((system) => !system.assets && !system.steps.seen).map((system) => system.name),
      weak: open.filter((one) => POLICY[one.policy].stage === 'today').length,
      open: open.length,
      covered: open.filter((one) => one.goals.length).length,
      goals: measured.filter((one) => one.systems.some((name) => inside.has(name))).map((one) => one.goal.id)
    };
  }).sort((a, b) => VALUES.indexOf(a.value) - VALUES.indexOf(b.value) || b.exposed - a.exposed || b.open - a.open || (a.name < b.name ? -1 : 1));

  const policies = POLICY_IDS.filter((id) => id !== 'ncs2' || level).map((id) => {
    const applies = checks.filter((system) => system.cells[id].applies);
    const open = all.filter((one) => one.policy === id);
    const unknown = applies.filter((system) => !system.cells[id].known).map((system) => system.name);
    return {
      id,
      on: !off.has(id),
      applies: applies.length,
      unknown,
      open: open.length,
      systems: new Set(open.map((one) => one.system)).size,
      waived: checks.reduce((sum, system) => sum + system.cells[id].violations.filter((one) => waived(one.id, system.name)).length, 0),
      met: applies.length > 0 && !open.length && !unknown.length,
      goals: measured.filter((one) => one.policies.includes(id)).map((one) => one.goal.id)
    };
  });

  return {
    organisation: estate.estate.organisation || '',
    target: scan.target || '',
    at: today.reading.at,
    from: readings[0].at,
    readings: readings.length,
    level,
    teams: plan.teams,
    crqcYear: summary.profile.crqcYear,
    goals: measured.map(({ goal, systems, policies: ids, ...rest }) => ({ ...goal, systems, policies: ids, ...rest })),
    services: ranked,
    derived: services.some((service) => service.derived),
    policies,
    violations: all,
    ...whole,
    loose: all.filter((one) => !one.goals.length).length,
    fresh: all.filter((one) => one.fresh).length,
    exceptions: exceptions.map((one) => ({
      ...one,
      active: endOf(one.until) >= now.getTime(),
      // One that covers nothing has done its work, and can go.
      used: checks.some((system) => Object.values(system.cells).some((cell) => cell.violations.some((item) => covers(one, item.id, system.name))))
    })),
    points: readings.map((one, index) => {
      const open = { total: 0 };
      for (const [name, own] of followed) {
        if (!checked.has(name) || index < own.since) continue;
        for (const id of own.open[index]) {
          const policy = POLICY[id.split('|')[0]];
          if (!policy || off.has(policy.id) || waived(id, name)) continue;
          open[policy.stage] = (open[policy.stage] || 0) + 1;
          open.total += 1;
        }
      }
      return { at: one.at, open };
    }),
    unread: checks.filter((system) => !system.full).map((system) => system.name),
    gone: [...followed.keys()].filter((name) => !checked.has(name)),
    reading: today
  };
}

const byPlan = (a, b) => ((a.month || '9999') < (b.month || '9999') ? -1 : (a.month || '9999') > (b.month || '9999') ? 1 : 0)
  || POLICY_IDS.indexOf(a.policy) - POLICY_IDS.indexOf(b.policy) || (a.system < b.system ? -1 : a.system > b.system ? 1 : 0) || b.uses - a.uses;

// ------------------------------------------------------------- the suggestions

// When the plan reaches what these policies ask of these systems. A decision that needs no
// step of the plan gets half a year.
export function reachOf(plan, violations, now) {
  const steps = new Map(plan.packages.map((item) => [item.id, item]));
  const ends = violations.filter((one) => one.work).map((one) => steps.get(`${one.system}|${one.work}`)).filter(Boolean).map((step) => step.end);
  const decisions = violations.some((one) => !one.work) ? [toMonth(now.getUTCFullYear() * 12 + now.getUTCMonth() + 6)] : [];
  const all = [...ends, ...decisions].sort();
  return all.length ? all[all.length - 1] : null;
}

// The goals that the scan itself asks for, each one with a month that the plan can keep
export function suggestGoals(scan, options = {}) {
  const now = options.now || new Date(scan.startedAt || Date.now());
  const level = options.level || null;
  const profile = { ...DEFAULT_PROFILE, ...(options.profile || {}) };
  const estate = asEstate(scan);
  const summary = options.summary || summariseEstate(estate, profile, now);
  const checks = options.checks || checkPolicies(estate, { profile, level, now, summary });
  const plan = options.plan || buildPlan(estate, { profile, level, now, compare: false });
  const services = servicesOf(options.services || estate.estate.services, summary.systems);
  const existing = options.goals || estate.estate.goals || [];
  const off = new Set(options.policiesOff || estate.estate.policiesOff || []);
  const known = new Set(existing.map((goal) => goal.template));
  const cells = new Map(checks.map((system) => [system.name, system.cells]));

  const out = [];
  for (const template of TEMPLATES) {
    if (known.has(template.id) || (template.level && !level)) continue;
    // The assessor and the critical systems come when somebody asks for them.
    if (template.id === 'corf' || template.id === 'critical') continue;
    let { scope } = template;
    let systems = systemsIn(scope, summary.systems, services);
    if (template.id === 'traffic' && !systems.length) {
      scope = {};
      systems = summary.systems;
    }
    const violations = systems.flatMap((system) => template.policies.filter((id) => !off.has(id)).flatMap((id) => cells.get(system.name)[id].violations));
    if (!violations.length) continue;
    // Data that stays secret for long is a goal of its own when more than its traffic is open.
    if (template.id === 'long' && !violations.some((one) => one.policy === 'stored-data')) continue;
    const reach = reachOf(plan, violations, now);
    out.push({
      id: freeId(out, existing, template.id),
      template: template.id,
      scope: { ...scope },
      target: template.by || reach,
      from: monthOf(now.getTime()),
      violations: violations.length,
      systems: systems.map((system) => system.name),
      reach,
      late: Boolean(template.by && reach > template.by),
      stuck: [...new Set(plan.exceptions.filter((item) => violations.some((one) => one.system === item.system && one.work === item.kind)).map((item) => item.system))]
    });
  }
  return out;
}

// A goal as it is written to a file, with nothing in it that the file does not need
export function goalToFile(goal) {
  const out = {};
  for (const key of GOAL_KEYS) {
    const value = goal[key];
    if (value === undefined || value === '' || (isObject(value) && !Object.keys(value).length)) continue;
    if (key === 'policies' && goal.template && JSON.stringify(value) === JSON.stringify(TEMPLATE[goal.template].policies)) continue;
    out[key] = value;
  }
  return out;
}

export default measureGoals;
