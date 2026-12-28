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
    text(words, x, y, { size = 13, fill = THEME.slate, anchor = 'start', weight = 400, edge = false } = {}) {
      const side = rtl ? { start: 'end', end: 'start', middle: 'middle' }[anchor] : anchor;
      const more = edge ? ` stroke="${THEME.paper}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"` : '';
      return `<text x="${n(rtl ? width - x : x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${side}"${more}>${e(words)}</text>`;
    },
    line: (x1, y1, x2, y2, stroke, more = '') => `<line x1="${n(rtl ? width - x1 : x1)}" y1="${n(y1)}" x2="${n(rtl ? width - x2 : x2)}" y2="${n(y2)}" stroke="${stroke}" ${more}/>`
  };
}
const frame = (width, height, label, inside) => `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${e(label)}" direction="ltr">${inside.join('')}</svg>`;

// Whether a straight line runs through a box
function through([x1, y1, x2, y2], [left, top, right, bottom]) {
  const from = Math.max(left, Math.min(x1, x2));
  const till = Math.min(right, Math.max(x1, x2));
  if (from > till) return false;
  const level = (at) => y1 + ((at - x1) / (x2 - x1)) * (y2 - y1);
  const [a, b] = x1 === x2 ? [y1, y2] : [level(from), level(till)];
  return Math.max(a, b) >= top && Math.min(a, b) <= bottom;
}

// Words beside the lines of a chart. They take the first of their places that is free, and an
// edge of paper keeps the lines of the scale out of them.
function beside(text, [least, most, floor]) {
  const lines = [];
  const taken = [];
  const free = (box) => box[0] >= least && box[2] <= most && box[1] >= 0 && box[3] <= floor
    && !lines.some((one) => through(one, box))
    && !taken.some((one) => one[0] < box[2] && box[0] < one[2] && one[1] < box[3] && box[1] < one[3]);
  return {
    line: (...ends) => lines.push(ends),
    point: (x, y) => taken.push([x - 6, y - 6, x + 6, y + 6]),
    put(words, places, { size = 13, weight = 400, must = false, ...style } = {}) {
      const wide = words.length * size * (/[\u0600-\u06ff]/.test(words) ? 0.51 : 0.56);
      const boxes = places.map(([x, y, anchor]) => {
        const left = { start: x, end: x - wide, middle: x - wide / 2 }[anchor];
        return [left - 3, y - size + 1, left + wide + 3, y + 4];
      });
      const found = boxes.findIndex(free);
      if (found < 0 && !must) return '';
      const [x, y, anchor] = places[Math.max(0, found)];
      taken.push(boxes[Math.max(0, found)]);
      return text(words, x, y, { size, weight, anchor, edge: true, ...style });
    }
  };
}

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

  // The line to the target, and where the pace so far leads
  const behind = goal.state === 'behind' || goal.state === 'late';
  const colour = behind ? THEME.signalDim : THEME.liveDeep;
  const names = beside(text, [pad.left - 2, width, py(0)]);
  const aim = [px(start), py(points[0].open), px(target), py(0)];
  let ahead = null;
  out.push(line(...aim, THEME.slate, 'stroke-width="1.5" stroke-dasharray="6 5"'));
  out.push(line(px(target), py(0) - 12, px(target), py(0), THEME.ink, 'stroke-width="2"'));
  if (finish && last.open) {
    const left = finish > to ? last.open * (1 - (to - last.time) / (finish - last.time)) : 0;
    ahead = [px(last.time), py(last.open), px(Math.min(finish, to)), py(left)];
    out.push(line(...ahead, colour, 'stroke-width="2" stroke-dasharray="1.5 5" stroke-linecap="round"'));
  }

  out.push(`<polyline fill="none" stroke="${THEME.ink}" stroke-width="2" stroke-linejoin="round" points="${points.map((point) => `${x(px(point.time))},${n(py(point.open))}`).join(' ')}"/>`);
  const crowded = points.length > 1 && (px(last.time) - px(start)) / (points.length - 1) < 24;
  for (const point of points) {
    const tip = `${day(point.at)}: ${words.count.violations(point.open)}`;
    out.push(`<circle cx="${x(px(point.time))}" cy="${n(py(point.open))}" r="${crowded ? 3 : 4.5}" fill="${THEME.ink}" stroke="${THEME.paper}" stroke-width="${crowded ? 0 : 2}"/><circle class="hit" cx="${x(px(point.time))}" cy="${n(py(point.open))}" r="14" fill="transparent" data-tip="${e(tip)}"/>`);
  }

  // The names, when every line and every point has its place
  points.forEach((point, index) => {
    const at = [px(point.time), py(point.open)];
    names.point(...at);
    if (index) names.line(px(points[index - 1].time), py(points[index - 1].open), ...at);
  });
  for (const one of [aim, ahead].filter(Boolean)) names.line(...one);
  const strong = { fill: THEME.ink, weight: 600 };
  const about = ([at, level]) => [
    [at + 8, level - 11, 'start'], [at - 9, level + 20, 'end'], [at + 9, level + 20, 'start'], [at - 9, level - 11, 'end'], [at, level - 14, 'middle'], [at, level + 24, 'middle'],
    [at + 13, level + 5, 'start'], [at - 13, level + 5, 'end'], [at + 8, level - 26, 'start'], [at - 9, level + 34, 'end']
  ];
  const [, , mark, floor] = aim;
  out.push(names.put(short(goal.target), [[mark + 7, floor - 7, 'start'], [mark + 7, floor - 22, 'start'], [mark, floor - 19, 'middle'], [mark, floor - 36, 'middle'], [mark - 7, floor - 7, 'end'], [mark + 7, floor - 38, 'start']], { ...strong, size: 12, must: true }));
  // The title of the chart says that the number is what is open, so it can stand alone.
  if (points.length > 1) {
    const places = about([px(last.time), py(last.open)]);
    out.push(names.put(`${ui.goal.openNow} ${last.open}`, places, strong) || names.put(String(last.open), places, { ...strong, must: true }));
  }
  out.push(names.put(String(points[0].open), about([px(start), py(points[0].open)]), { ...strong, must: points.length === 1 }));
  if (width > 480) {
    // Each name stands on the side of its line where the other one is not.
    const level = ([x1, y1, x2, y2], at) => y1 + ((at - x1) / (x2 - x1)) * (y2 - y1);
    const along = (own, other, shares) => shares.map((share) => {
      const at = own[0] + (own[2] - own[0]) * share;
      const here = level(own, at);
      return !other || level(other, at) > here ? [at + 8, here - 9, 'start'] : [at - 8, here + 18, 'end'];
    });
    const so = ahead || (points.length > 1 ? [px(start), py(points[0].open), px(last.time), py(last.open)] : null);
    if (ahead) out.push(names.put(ui.goal.forecast, along(ahead, aim, [0.4, 0.5, 0.3, 0.6, 0.2, 0.7, 0.8]), { size: 12, fill: colour, weight: 600 }));
    out.push(names.put(ui.goal.line, along(aim, so, behind ? [0.3, 0.4, 0.5, 0.2, 0.6, 0.7, 0.8] : [0.66, 0.55, 0.75, 0.45, 0.35, 0.85, 0.25]), { size: 12 }));
  }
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
  const numbers = beside(text, [0, width, py(0)]);
  for (const value of ticks(most)) {
    out.push(line(pad.left, py(value), width - pad.right, py(value), value ? THEME.paperLine : THEME.slateDim), numbers.put(String(value), [[pad.left - 8, py(value) + 4, 'end']], { size: 12, must: true }));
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
    numbers.point(at, py(point.open));
    if (index) numbers.line(px(list[index - 1].time), py(list[index - 1].open), at, py(point.open));
  });
  for (const point of new Set([first, last])) {
    const [at, level] = [px(point.time), py(point.open)];
    out.push(numbers.put(String(point.open), [[at, level - 12, 'middle'], [at + 8, level - 10, 'start'], [at - 8, level - 10, 'end'], [at, level + 22, 'middle']], { fill: THEME.ink, weight: 600, must: true }));
  }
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
  // Words stay inside the picture and clear of the line of the year. They move to the side
  // of it that is nearer, and where they fit on neither they are left out.
  const at = px(ahead);
  const clear = (centre, wide, from = 0, till = width) => {
    const half = wide / 2;
    const fits = (x) => x - half >= from - 0.5 && x + half <= till + 0.5 && Math.abs(at - x) >= half + 6;
    return [Math.min(Math.max(centre, from + half), till - half), at + half + 7, at - half - 7]
      .filter(fits).sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre))[0];
  };
  const under = (words, centre, style = {}) => {
    const place = clear(centre, words.length * (style.weight ? 7.4 : 6.8));
    return place === undefined ? '' : text(words, place, top + tall + 22, { anchor: 'middle', ...style });
  };
  const secret = `${own.svgSecret} ${shelf}`;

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
  for (const words of [px(migration) > 104 ? `${own.svgMigration} ${migration}` : '', px(migration) > 26 ? String(migration) : ''].filter(Boolean)) {
    const place = clear(px(migration) / 2, words.length * 7.8, 4, px(migration) - 4);
    if (place === undefined) continue;
    out.push(text(words, place, top + tall / 2 + 5, { size: 14, fill: colours.migrationText, anchor: 'middle', weight: 500 }));
    break;
  }
  let told = false;
  if (split > migration) {
    out.push(band(migration, split, colours.secrecy));
    if (px(split - migration) > 156) {
      out.push(inside(secret, migration, split, colours.secrecyText));
      told = true;
    }
  }
  if (mosca.deficit > 0 && end > split) {
    out.push(band(split, end, colours.exposed));
    const caption = `${own.svgExposed} ${countYears(lang, Math.round(mosca.deficit * 10) / 10)}`;
    if (px(end - split) > 150) out.push(inside(caption, split, end, colours.exposedText, 650));
    else out.push(under(caption, (px(split) + px(end)) / 2, { fill: THEME.signalDim, weight: 600 }));
    if (!told && px(end - split) > 150 && shelf > 0) {
      out.push(under(secret, (px(migration) + px(end)) / 2));
      told = true;
    }
  }
  if (!told && shelf > 0 && !(mosca.deficit > 0 && px(end - split) <= 150)) out.push(under(secret, (px(migration) + px(end)) / 2));

  out.push(line(at, top - 26, at, axis, THEME.ink, 'stroke-width="2"'));
  const name = `${own.svgHorizon} ${mosca.crqcYear}`;
  const long = name.length * 7.8;
  const near = at + 10 + long > width;
  out.push(text(name, at + (near ? -10 : 10), top - 17, { size: 14, fill: THEME.ink, anchor: near ? 'end' : 'start', weight: 600 }));
  if ((near ? at - 10 - long : at) > 54) out.push(text(own.svgToday, 0, top - 12, { size: 12 }));
  return frame(width, height, own.svg, out);
}
