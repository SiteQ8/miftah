// The drawings of the console. Each one is given the width of its place, so its text keeps
// its size on a phone, and time runs from the side where the reading starts.

import { THEME } from '../theme.js';
import { SURFACE } from '../timeline.js';
import { years as countYears } from '../i18n.js';
import { e, tongue } from './parts.js';

const DAY = 86400000;
const n = (value) => Number(value.toFixed(1));
const endOf = (month) => Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0);

function pen(width) {
  const { rtl } = tongue;
  return {
    x: (value) => n(rtl ? width - value : value),
    text(words, x, y, { size = 13, fill = THEME.slate, anchor = 'start', weight = 400 } = {}) {
      const side = rtl ? { start: 'end', end: 'start', middle: 'middle' }[anchor] : anchor;
      return `<text x="${n(rtl ? width - x : x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${side}">${e(words)}</text>`;
    },
    line: (x1, y1, x2, y2, stroke, more = '') => `<line x1="${n(rtl ? width - x1 : x1)}" y1="${n(y1)}" x2="${n(rtl ? width - x2 : x2)}" y2="${n(y2)}" stroke="${stroke}" ${more}/>`
  };
}
const frame = (width, height, label, inside) => `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${e(label)}" direction="ltr">${inside.join('')}</svg>`;

// Steps of a scale that a person would choose
function ticks(most, count = 4) {
  const rough = Math.max(1, most / count);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((one) => one * power).find((one) => one >= rough);
  return Array.from({ length: Math.floor(most / step) + 1 }, (_, index) => index * step);
}

function yearMarks(from, to, room) {
  const first = new Date(from).getUTCFullYear() + 1;
  const last = new Date(to).getUTCFullYear();
  const every = Math.max(1, Math.ceil((last - first + 1) / Math.max(1, Math.floor(room / 64))));
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index).filter((year) => (year - first) % every === 0);
}

// What is still open in a goal at each scan, the line that reaches the target, and where the
// pace so far ends up. Its three lines carry their names, so none of them is told by colour.
export function burn(goal, width) {
  const { ui, short, words, day } = tongue;
  const height = width < 520 ? 240 : 270;
  const pad = { left: 34, right: 78, top: 26, bottom: 34 };
  const { x, text, line } = pen(width);
  const points = goal.points.map((point) => ({ ...point, time: Date.parse(point.at) }));
  const start = points[0].time;
  const last = points[points.length - 1];
  const target = endOf(goal.target);
  const finish = goal.finish ? endOf(goal.finish) : null;
  const span = Math.max(target, last.time) - start;
  const to = Math.max(target, last.time, Math.min(finish || 0, target + span * 0.3)) + span * 0.04;
  const most = Math.max(1, ...points.map((point) => point.open));
  const px = (time) => pad.left + ((time - start) / (to - start)) * (width - pad.left - pad.right);
  const py = (value) => height - pad.bottom - (value / most) * (height - pad.top - pad.bottom);
  const out = [];

  for (const value of ticks(most)) {
    out.push(line(pad.left, py(value), width - pad.right, py(value), value ? THEME.paperLine : THEME.slateDim));
    out.push(text(String(value), pad.left - 8, py(value) + 4, { size: 12, anchor: 'end' }));
  }
  for (const year of yearMarks(start, to, width - pad.left - pad.right)) {
    const at = px(Date.UTC(year, 0, 1));
    out.push(line(at, py(0), at, py(0) + 5, THEME.slateDim), text(String(year), at, height - 12, { size: 12, anchor: 'middle' }));
  }

  // The line to the target. What the pace leads to runs on one side of it, so the names of the
  // two lines stand on the other sides.
  const behind = goal.state === 'behind' || goal.state === 'late';
  const high = points[0].open;
  out.push(line(px(start), py(high), px(target), py(0), THEME.slate, 'stroke-width="1.5" stroke-dasharray="6 5"'));
  out.push(line(px(target), py(0) - 12, px(target), py(0), THEME.ink, 'stroke-width="2"'));
  out.push(text(short(goal.target), px(target) + 7, py(0) - 7, { size: 12, fill: THEME.ink, weight: 600 }));
  if (width > 480) {
    const time = start + (target - start) * (behind ? 0.3 : 0.66);
    const level = high * (1 - (time - start) / (target - start));
    out.push(text(ui.goal.line, px(time) + (behind ? -8 : 8), py(level) + (behind ? 18 : -8), { size: 12, anchor: behind ? 'end' : 'start' }));
  }

  // Where the pace so far leads
  if (finish && last.open) {
    const end = Math.min(finish, to);
    const left = finish > to ? last.open * (1 - (to - last.time) / (finish - last.time)) : 0;
    const colour = behind ? THEME.signalDim : THEME.liveDeep;
    out.push(line(px(last.time), py(last.open), px(end), py(left), colour, 'stroke-width="2" stroke-dasharray="1.5 5" stroke-linecap="round"'));
    const middle = last.time + (end - last.time) * (behind ? 0.45 : 0.4);
    const level = last.open + (left - last.open) * (behind ? 0.45 : 0.4);
    if (width > 480) out.push(text(ui.goal.forecast, px(middle) + (behind ? 8 : -8), py(level) + (behind ? -9 : 17), { size: 12, fill: colour, weight: 600, anchor: behind ? 'start' : 'end' }));
  }

  out.push(`<polyline fill="none" stroke="${THEME.ink}" stroke-width="2" stroke-linejoin="round" points="${points.map((point) => `${x(px(point.time))},${n(py(point.open))}`).join(' ')}"/>`);
  const crowded = points.length > 1 && (px(last.time) - px(start)) / (points.length - 1) < 24;
  for (const point of points) {
    const tip = `${day(point.at)}: ${words.count.violations(point.open)}`;
    out.push(`<circle cx="${x(px(point.time))}" cy="${n(py(point.open))}" r="${crowded ? 3 : 4.5}" fill="${THEME.ink}" stroke="${THEME.paper}" stroke-width="${crowded ? 0 : 2}"/><circle class="hit" cx="${x(px(point.time))}" cy="${n(py(point.open))}" r="14" fill="transparent" data-tip="${e(tip)}"/>`);
  }
  out.push(text(String(points[0].open), px(start) + 8, py(points[0].open) - 9, { size: 13, fill: THEME.ink, weight: 600 }));
  if (points.length > 1) out.push(text(`${ui.goal.openNow} ${last.open}`, px(last.time) + 6, py(last.open) - 12, { size: 13, fill: THEME.ink, weight: 600 }));
  return frame(width, height, `${ui.goal.chart}. ${points.map((point) => `${day(point.at)}: ${point.open}`).join(tongue.words.comma)}`, out);
}

// All that is open in the estate, scan by scan
export function trend(points, width) {
  const { ui, words, day, short } = tongue;
  const height = 250;
  const pad = { left: 38, right: 34, top: 24, bottom: 34 };
  const { x, text, line } = pen(width);
  const list = points.map((point) => ({ at: point.at, open: point.open.total, time: Date.parse(point.at) }));
  const from = list[0].time;
  const to = Math.max(list[list.length - 1].time, from + 30 * DAY);
  const most = Math.max(1, ...list.map((point) => point.open));
  const px = (time) => pad.left + ((time - from) / (to - from)) * (width - pad.left - pad.right);
  const py = (value) => height - pad.bottom - (value / most) * (height - pad.top - pad.bottom);
  const out = [];
  for (const value of ticks(most)) {
    out.push(line(pad.left, py(value), width - pad.right, py(value), value ? THEME.paperLine : THEME.slateDim), text(String(value), pad.left - 8, py(value) + 4, { size: 12, anchor: 'end' }));
  }
  const line2 = list.map((point) => `${x(px(point.time))},${n(py(point.open))}`);
  out.push(`<polygon fill="${THEME.phase1}" opacity="0.55" points="${x(px(from))},${n(py(0))} ${line2.join(' ')} ${x(px(list[list.length - 1].time))},${n(py(0))}"/>`);
  out.push(`<polyline fill="none" stroke="${THEME.phase5}" stroke-width="2" stroke-linejoin="round" points="${line2.join(' ')}"/>`);
  // The first scan and the last are always named, one between them where there is room, and the
  // year is written again only when it changes.
  const first = list[0];
  const last = list[list.length - 1];
  const yearOf = (point) => point.at.slice(0, 4);
  const month = (point, year) => (year === yearOf(point) ? short(point.at).replace(/\s*\d{4}$/, '') : short(point.at));
  const wide = (name) => name.length * 6.7 + 10;
  const under = (name, point, anchor) => out.push(text(name, px(point.time), height - 12, { size: 12, anchor }));
  let free = px(first.time) + wide(short(first.at));
  let year = yearOf(first);
  const stop = px(last.time) - wide(month(last, year));
  under(short(first.at), first, 'start');
  if (list.length > 1 && stop > free) under(month(last, year), last, 'end');
  for (const point of list.slice(1, -1)) {
    const name = month(point, year);
    const half = wide(name) / 2;
    const at = px(point.time);
    if (at - half < free || at + half > stop) continue;
    under(name, point, 'middle');
    free = at + half;
    year = yearOf(point);
  }
  list.forEach((point, index) => {
    const at = px(point.time);
    out.push(`<circle cx="${x(at)}" cy="${n(py(point.open))}" r="4.5" fill="${THEME.phase5}" stroke="${THEME.paper}" stroke-width="2"/><circle class="hit" cx="${x(at)}" cy="${n(py(point.open))}" r="16" fill="transparent" data-tip="${e(`${day(point.at)}: ${words.count.violations(point.open)}`)}"/>`);
    if (index === 0 || index === list.length - 1) out.push(text(String(point.open), at, py(point.open) - 12, { anchor: 'middle', fill: THEME.ink, weight: 600 }));
  });
  return frame(width, height, `${ui.govern.historyTitle}. ${list.map((point) => `${day(point.at)}: ${point.open}`).join(words.comma)}`, out);
}

// Migration and secrecy laid end to end against the year of the quantum computer
export function horizon(mosca, width) {
  const { ui, lang } = tongue;
  const own = ui.assess;
  const colours = SURFACE.light;
  const height = 190;
  const { text, line } = pen(width);
  const today = mosca.crqcYear - mosca.yearsToHorizon;
  const migration = Math.max(0, mosca.migrationYears);
  const shelf = Math.max(0, mosca.shelfLife);
  const ahead = Math.max(0.1, mosca.yearsToHorizon);
  const span = Math.max(migration + shelf, ahead) * 1.06 + 0.6;
  const px = (years) => (years / span) * width;
  const top = 56;
  const tall = 54;
  const axis = top + tall + 32;
  const end = migration + shelf;
  const split = Math.min(Math.max(ahead, migration), end);
  const out = [];
  const band = (from, till, fill) => `<rect x="${n(tongue.rtl ? width - px(till) : px(from))}" y="${top}" width="${n(Math.max(0, px(till) - px(from) - 2))}" height="${tall}" rx="3" fill="${fill}"/>`;
  const inside = (words, from, till, fill, weight = 500) => text(words, (px(from) + px(till)) / 2, top + tall / 2 + 5, { size: 14, fill, anchor: 'middle', weight });

  out.push(line(0, axis, width, axis, THEME.slateDim));
  let step = span > 18 ? 4 : span > 9 ? 2 : 1;
  while (px(step) < 52) step *= 2;
  let year = Math.ceil(today);
  while ((mosca.crqcYear - year) % step) year += 1;
  for (; year - today <= span; year += step) {
    const at = px(year - today);
    const edge = at < 16;
    out.push(line(at, axis, at, axis + 5, THEME.slateDim), text(String(year), edge ? 0 : Math.min(at, width - 16), axis + 22, { size: 12, anchor: edge ? 'start' : 'middle' }));
  }

  out.push(band(0, migration, colours.migration));
  if (px(migration) > 26) out.push(inside(`${px(migration) > 104 ? `${own.svgMigration} ` : ''}${migration}`, 0, migration, colours.migrationText));
  let told = false;
  if (split > migration) {
    out.push(band(migration, split, colours.secrecy));
    if (px(split - migration) > 156) {
      out.push(inside(`${own.svgSecret} ${shelf}`, migration, split, colours.secrecyText));
      told = true;
    }
  }
  if (mosca.deficit > 0 && end > split) {
    out.push(band(split, end, colours.exposed));
    const caption = `${own.svgExposed} ${countYears(lang, Math.round(mosca.deficit * 10) / 10)}`;
    if (px(end - split) > 150) out.push(inside(caption, split, end, colours.exposedText, 650));
    else out.push(text(caption, (px(split) + px(end)) / 2, top + tall + 22, { fill: THEME.signalDim, anchor: 'middle', weight: 600 }));
    if (!told && px(end - split) > 150 && shelf > 0) {
      out.push(text(`${own.svgSecret} ${shelf}`, (px(migration) + px(end)) / 2, top + tall + 22, { anchor: 'middle' }));
      told = true;
    }
  }
  if (!told && shelf > 0 && !(mosca.deficit > 0 && px(end - split) <= 150)) out.push(text(`${own.svgSecret} ${shelf}`, (px(migration) + px(end)) / 2, top + tall + 22, { anchor: 'middle' }));

  const at = px(ahead);
  out.push(line(at, top - 26, at, axis, THEME.ink, 'stroke-width="2"'));
  const name = `${own.svgHorizon} ${mosca.crqcYear}`;
  const near = at + 10 + name.length * 7.6 > width;
  out.push(text(name, at + (near ? -10 : 10), top - 17, { size: 14, fill: THEME.ink, anchor: near ? 'end' : 'start', weight: 600 }));
  if (at > 90) out.push(text(own.svgToday, 0, top - 12, { size: 12 }));
  return frame(width, height, own.svg, out);
}
