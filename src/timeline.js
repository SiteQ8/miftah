// Visuals.
//
// Literal colours only, no CSS variables, so the same SVG renders identically in
// a browser, in a Markdown viewer and in anything that rasterises it.
//
// The horizon strip draws one line of time: the years the migration takes, then
// the years the data must stay secret, against the year a capable quantum computer
// is assumed to exist. The part of the secrecy that falls past that year is in the
// alarm colour: traffic recorded today can be read in those years.

import { THEME, SANS, SANS_AR, readableOn } from './theme.js';
import { years as countYears } from './i18n.js';
import { tenth } from './risk.js';

export const PALETTE = {
  ink: THEME.ink,
  muted: THEME.slate,
  rule: THEME.paperLine,
  paper: THEME.paper,
  brass: THEME.signal,
  resistant: THEME.live,
  weakened: THEME.signal,
  broken: THEME.alarm,
  horizon: THEME.signal,
  shade: THEME.paperLine
};

export const FONT = SANS;
export const FONT_AR = SANS_AR;

function escapeText(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function band(fill) {
  return { fill, text: readableOn(fill) };
}

export const SURFACE = {
  dark: {
    axis: THEME.vaultLine,
    axisText: THEME.onVaultDim,
    migration: band(THEME.steel).fill,
    migrationText: band(THEME.steel).text,
    secrecy: band(THEME.steelDeep).fill,
    secrecyText: band(THEME.steelDeep).text,
    exposed: band(THEME.signal).fill,
    exposedText: band(THEME.signal).text,
    horizon: THEME.signal,
    horizonText: THEME.signal,
    label: THEME.onVaultDim
  },
  light: {
    axis: THEME.paperLine,
    axisText: THEME.slate,
    migration: band(THEME.steelDim).fill,
    migrationText: band(THEME.steelDim).text,
    secrecy: band(THEME.steel).fill,
    secrecyText: band(THEME.steel).text,
    exposed: band(THEME.signal).fill,
    exposedText: band(THEME.signal).text,
    horizon: THEME.ink,
    horizonText: THEME.ink,
    label: THEME.slate
  }
};

export function horizonStrip(mosca, options = {}) {
  const width = options.width || 960;
  const height = options.height || 210;
  const rtl = options.rtl === true;
  const surface = SURFACE[options.theme === 'dark' ? 'dark' : 'light'];
  const font = options.fontFamily || (rtl ? FONT_AR : FONT);
  const dirAttr = rtl ? ' direction="rtl" unicode-bidi="isolate"' : '';

  const labels = Object.assign(
    {
      migration: 'Migration',
      shelf: 'Must stay secret',
      horizon: 'Quantum computer',
      exposed: 'Exposed',
      today: 'Today'
    },
    options.labels || {}
  );

  // The strip starts today, which is rarely the first of January, so a year stands
  // as far from the start as it is from today.
  const today = options.startYear
    || (mosca.crqcYear ? mosca.crqcYear - mosca.yearsToHorizon : new Date().getFullYear());
  const migration = Math.max(0, mosca.migrationYears);
  const shelf = Math.max(0, mosca.shelfLife);
  const horizonYears = Math.max(0.1, mosca.yearsToHorizon);
  const horizonYear = options.horizonYear || mosca.crqcYear || Math.round(today + horizonYears);
  const span = Math.max(migration + shelf, horizonYears) * 1.08 + 0.8;

  // Room for the first and the last year. A page pulls the drawing out by the same
  // width, so the bar starts at the edge of its text.
  const left = options.inset ?? 28;
  const right = width - left;
  const usable = right - left;
  const x = (years) => (rtl ? right - (years / span) * usable : left + (years / span) * usable);

  const barY = 74;
  const barH = 56;
  const axisY = barY + barH + 34;

  const between = (fromYear, toYear) => {
    const a = x(fromYear);
    const b = x(toYear);
    return { x: Math.min(a, b), width: Math.abs(b - a) };
  };

  const exposed = mosca.deficit > 0;
  const secrecyEnd = migration + shelf;
  const splitAt = Math.min(Math.max(horizonYears, migration), secrecyEnd);

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" preserveAspectRatio="xMidYMid meet" aria-label="${escapeText(labels.horizon)} ${horizonYear}">`
  );

  const text = (value, tx, ty, size, fill, anchor, weight) =>
    `<text x="${Number(tx).toFixed(1)}" y="${ty}" font-family="${font}"${dirAttr} font-size="${size}"${weight ? ` font-weight="${weight}"` : ''} fill="${fill}" text-anchor="${anchor || 'start'}" style="font-variant-numeric:tabular-nums">${escapeText(value)}</text>`;

  parts.push(`<line x1="${left}" y1="${axisY}" x2="${right}" y2="${axisY}" stroke="${surface.axis}" stroke-width="1"/>`);
  let step = span > 18 ? 4 : span > 9 ? 2 : 1;
  while ((step / span) * usable < 52) step *= 2; // two years never touch
  let year = Math.ceil(today);
  while ((horizonYear - year) % step) year += 1;
  for (; year - today <= span; year += step) {
    const tick = x(year - today);
    parts.push(`<line x1="${tick.toFixed(1)}" y1="${axisY}" x2="${tick.toFixed(1)}" y2="${axisY + 5}" stroke="${surface.axis}" stroke-width="1"/>`);
    // the first year starts at the edge of the text and not outside it
    const first = Math.abs(tick - (rtl ? right : left)) < 16;
    parts.push(text(year, first ? (rtl ? right : left) : tick, axisY + 22, 12, surface.axisText, first ? 'start' : 'middle'));
  }

  const migBox = between(0, migration);
  if (migBox.width > 0) {
    parts.push(`<rect x="${migBox.x.toFixed(1)}" y="${barY}" width="${migBox.width.toFixed(1)}" height="${barH}" fill="${surface.migration}"/>`);
    if (migBox.width > 24) {
      parts.push(text(migBox.width > 96 ? `${labels.migration} ${migration}` : migration, migBox.x + migBox.width / 2, barY + barH / 2 + 5, 14, surface.migrationText, 'middle', 500));
    }
  }

  const safeBox = between(migration, splitAt);
  let secrecyLabelled = false;
  if (safeBox.width > 0) {
    parts.push(`<rect x="${safeBox.x.toFixed(1)}" y="${barY}" width="${safeBox.width.toFixed(1)}" height="${barH}" fill="${surface.secrecy}"/>`);
    if (safeBox.width > 150) {
      parts.push(text(`${labels.shelf} ${shelf}`, safeBox.x + safeBox.width / 2, barY + barH / 2 + 5, 14, surface.secrecyText, 'middle', 500));
      secrecyLabelled = true;
    }
  }

  if (exposed && secrecyEnd > splitAt) {
    const hot = between(splitAt, secrecyEnd);
    parts.push(`<rect x="${hot.x.toFixed(1)}" y="${barY}" width="${hot.width.toFixed(1)}" height="${barH}" fill="${surface.exposed}"/>`);
    const caption = `${labels.exposed} ${countYears(rtl ? 'ar' : 'en', tenth(mosca.deficit))}`;
    if (hot.width > 140) {
      parts.push(text(caption, hot.x + hot.width / 2, barY + barH / 2 + 5, 14, surface.exposedText, 'middle', 600));
      // The safe sliver was too narrow to name, so name the whole secrecy span
      // underneath instead. An unlabelled block is worse than a long label.
      if (!secrecyLabelled) {
        const whole = between(migration, secrecyEnd);
        parts.push(text(`${labels.shelf} ${shelf}`, whole.x + whole.width / 2, barY + barH + 24, 13, surface.label, 'middle'));
        secrecyLabelled = true;
      }
    } else {
      parts.push(text(caption, hot.x + hot.width / 2, barY + barH + 24, 13, surface.exposed, 'middle', 600));
    }
  }

  if (!secrecyLabelled && shelf > 0) {
    const whole = between(migration, secrecyEnd);
    parts.push(text(`${labels.shelf} ${shelf}`, whole.x + whole.width / 2, barY + barH + 24, 13, surface.label, 'middle'));
  }

  const horizonX = x(horizonYears);
  parts.push(`<line x1="${horizonX.toFixed(1)}" y1="${barY - 30}" x2="${horizonX.toFixed(1)}" y2="${axisY}" stroke="${surface.horizon}" stroke-width="2"/>`);
  parts.push(`<circle cx="${horizonX.toFixed(1)}" cy="${barY - 30}" r="4" fill="${surface.horizon}"/>`);

  const nearEnd = rtl ? horizonX < 210 : horizonX > width - 210;
  parts.push(
    text(`${labels.horizon} ${horizonYear}`, horizonX + (nearEnd !== rtl ? -10 : 10), barY - 26, 14, surface.horizonText, nearEnd ? 'end' : 'start', 600)
  );

  parts.push(text(labels.today, rtl ? right : left, barY - 14, 13, surface.label, 'start'));
  parts.push('</svg>');
  return parts.join('\n');
}

// Estate composition. One bar, three shares, worst first.
export function compositionBar(counts, options = {}) {
  const width = options.width || 860;
  const height = options.height || 76;
  const rtl = options.rtl === true;
  const font = options.fontFamily || (rtl ? FONT_AR : FONT);
  const onDark = options.theme === 'dark';
  const labels = options.labels || {};

  const segments = [
    { label: labels.broken || 'broken', value: counts.quantumBroken || 0, fill: THEME.alarm, text: readableOn(THEME.alarm) },
    { label: labels.weakened || 'weakened', value: counts.quantumWeakened || 0, fill: THEME.signal, text: readableOn(THEME.signal) },
    { label: labels.resistant || 'resistant', value: counts.quantumResistant || 0, fill: THEME.live, text: readableOn(THEME.live) }
  ].filter((segment) => segment.value > 0);

  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const barH = 34;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" preserveAspectRatio="xMidYMid meet" aria-label="estate composition">`
  ];

  const dirAttr = rtl ? ' direction="rtl" unicode-bidi="isolate"' : '';
  const leadingEdge = (cursor, segmentWidth) => (rtl ? width - cursor - segmentWidth : cursor);

  let cursor = 0;
  for (const segment of segments) {
    const segmentWidth = (segment.value / total) * width;
    const x = leadingEdge(cursor, segmentWidth);
    parts.push(`<rect x="${x.toFixed(1)}" y="0" width="${segmentWidth.toFixed(1)}" height="${barH}" fill="${segment.fill}"/>`);
    if (segmentWidth > 42) {
      parts.push(
        `<text x="${(x + segmentWidth / 2).toFixed(1)}" y="${barH / 2 + 5}" font-family="${font}" font-size="13" font-weight="600" fill="${segment.text}" text-anchor="middle" style="font-variant-numeric:tabular-nums">${segment.value}</text>`
      );
    }
    cursor += segmentWidth;
  }

  cursor = 0;
  for (const segment of segments) {
    const segmentWidth = (segment.value / total) * width;
    // The label starts where its own segment starts, which is the right hand
    // edge when the page reads right to left.
    const x = rtl ? width - cursor : cursor;
    parts.push(
      `<text x="${x.toFixed(1)}" y="${barH + 26}" font-family="${font}"${dirAttr} font-size="13" fill="${onDark ? THEME.onVaultDim : THEME.slate}" text-anchor="start">${escapeText(segment.label)}</text>`
    );
    cursor += segmentWidth;
  }

  parts.push('</svg>');
  return parts.join('\n');
}
