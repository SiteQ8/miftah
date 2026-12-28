// The history of an estate: what was open against each policy at every reading. It is a
// small file that lives with the estate file, so a goal can be measured months later
// without keeping the scans themselves. It holds names of algorithms and no line of code.

import { POLICY } from './policies.js';

const KIND = 'history';
const DAY = 86400000;
// Every reading of the last three months stays, and one for each month before that.
const RECENT = 92 * DAY;

export const emptyHistory = () => ({ generator: 'miftah', kind: KIND, version: 1, names: {}, readings: [] });

const isDay = (text) => /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(text);

// One reading, from what checkPolicies found
export function readingOf(checks, { at, level = null }) {
  const names = {};
  const systems = {};
  for (const system of checks) {
    const violations = Object.values(system.cells).flatMap((cell) => cell.violations);
    for (const one of violations) if (one.name) names[one.id] = one.name;
    systems[system.name] = { full: system.full, open: violations.map((one) => one.id).sort() };
  }
  return { reading: { at: new Date(at).toISOString().slice(0, 10), level, systems }, names };
}

// Adds a reading, and replaces the one of the same day.
export function record(history, { reading, names }) {
  const readings = [...history.readings.filter((one) => one.at !== reading.at), reading].sort((a, b) => (a.at < b.at ? -1 : 1));
  const last = Date.parse(readings[readings.length - 1].at);
  const kept = readings.filter((one, index) => {
    const next = readings[index + 1];
    return index === 0 || !next || last - Date.parse(one.at) <= RECENT || next.at.slice(0, 7) !== one.at.slice(0, 7);
  });
  const used = new Set(kept.flatMap((one) => Object.values(one.systems).flatMap((system) => system.open)));
  const all = { ...history.names, ...names };
  return { ...emptyHistory(), names: Object.fromEntries(Object.keys(all).filter((id) => used.has(id)).sort().map((id) => [id, all[id]])), readings: kept };
}

export function readHistory(text, source = 'the history') {
  let raw = text;
  if (typeof text === 'string') {
    try {
      raw = JSON.parse(text);
    } catch (error) {
      throw new Error(`${source} is not valid JSON: ${error.message}`);
    }
  }
  if (!raw || raw.kind !== KIND || !Array.isArray(raw.readings)) throw new Error(`${source} is not a history. miftah govern writes one with --history <file>`);
  for (const one of raw.readings) {
    const right = one && isDay(one.at) && one.systems && Object.values(one.systems).every((system) => typeof system.full === 'boolean' && Array.isArray(system.open));
    if (!right) throw new Error(`${source} has a reading that is not complete${one && one.at ? `: ${one.at}` : ''}`);
  }
  return { ...emptyHistory(), names: raw.names || {}, readings: [...raw.readings].sort((a, b) => (a.at < b.at ? -1 : 1)) };
}

// One line for each system, so a change shows in a review as what it is
export function historyText(history) {
  const line = (value) => JSON.stringify(value);
  const reading = (one) => [
    `    { "at": ${line(one.at)}, "level": ${line(one.level)}, "systems": {`,
    Object.entries(one.systems).map(([name, system]) => `      ${line(name)}: { "full": ${system.full}, "open": [${system.open.map(line).join(', ')}] }`).join(',\n'),
    '    } }'
  ].join('\n');
  const names = Object.entries(history.names).map(([id, name]) => `    ${line(id)}: ${line(name)}`).join(',\n');
  return `{\n  "generator": "miftah",\n  "kind": "${KIND}",\n  "version": 1,\n  "names": {${names ? `\n${names}\n  ` : ''}},\n  "readings": [\n${history.readings.map(reading).join(',\n')}\n  ]\n}\n`;
}

// Whether a violation that this reading does not name is really gone. A system that was not
// read shows nothing open, and that is not progress. What comes from the estate file needs
// no reading, and another level of the standard is another question.
function closes(id, system, reading, level) {
  const policy = POLICY[id.split('|')[0]];
  if (!policy || policy.file || policy.id === 'inventory') return true;
  if (policy.id === 'ncs2' && reading.level !== level) return false;
  return system.full;
}

// What was open in each system after every reading, with what could not be seen carried on
export function follow(readings, level = null) {
  const systems = new Map();
  readings.forEach((reading, index) => {
    for (const name of Object.keys(reading.systems)) if (!systems.has(name)) systems.set(name, { since: index, open: [] });
    for (const [name, own] of systems) {
      const before = own.open[index - 1] || new Set();
      const seen = reading.systems[name];
      if (!seen) {
        own.open[index] = before;
        continue;
      }
      const open = new Set(seen.open.filter((id) => reading.level === level || !id.startsWith('ncs2|')));
      for (const id of before) if (!open.has(id) && !closes(id, seen, reading, level)) open.add(id);
      own.open[index] = open;
    }
  });
  return systems;
}

export default record;
