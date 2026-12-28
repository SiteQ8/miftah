import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

import { THEME, contrast, luminance, readableOn, severityColour, quantumColour, verdictText } from '../src/theme.js';
import { toHtml, assemble } from '../src/report.js';
import { buildConsole } from '../src/console.js';
import { SURFACE } from '../src/timeline.js';
import { scanTree } from '../src/scan.js';

const scan = scanTree(path.join(import.meta.dirname, '..', 'examples', 'sample-estate'));

// WCAG 2.1 thresholds. Small text needs 4.5, large text and graphical objects
// need 3.
const SMALL = 4.5;
const LARGE = 3;

test('the contrast function agrees with the published figures', () => {
  // Black on white is the fixed point of the formula, so an error in the
  // luminance maths shows up here rather than in a judgement call.
  assert.equal(Number(contrast('#000000', '#FFFFFF').toFixed(2)), 21);
  assert.equal(Number(contrast('#FFFFFF', '#FFFFFF').toFixed(2)), 1);
  assert.ok(Math.abs(luminance('#FFFFFF') - 1) < 0.001);
  assert.ok(Math.abs(luminance('#000000')) < 0.001);
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), contrast('#FFFFFF', '#777777').toFixed(2));
});

test('body text clears the small text threshold on both surfaces', () => {
  const cases = [
    ['ink on paper', THEME.ink, THEME.paper],
    ['slate on paper', THEME.slate, THEME.paper],
    ['slate on a white row', THEME.slate, THEME.paperRaised],
    ['onVault on vault', THEME.onVault, THEME.vault],
    ['onVaultDim on vault', THEME.onVaultDim, THEME.vault]
  ];
  for (const [name, fg, bg] of cases) {
    const ratio = contrast(fg, bg);
    assert.ok(ratio >= SMALL, `${name} is ${ratio.toFixed(2)}:1, below ${SMALL}`);
  }
});

test('the figures on the dark band clear the threshold', () => {
  for (const [name, fg] of [['amber', THEME.signal], ['green', THEME.live]]) {
    const ratio = contrast(fg, THEME.vault);
    assert.ok(ratio >= SMALL, `${name} on the vault is ${ratio.toFixed(2)}:1`);
  }
});

test('the readiness headline is readable on the light surface', () => {
  // It used to be the bright alarm red at 2.81:1, which fails even the three
  // to one allowance that large text gets.
  const ratio = contrast(THEME.alarmDeep, THEME.paper);
  assert.ok(ratio >= LARGE, `the headline figure is ${ratio.toFixed(2)}:1`);
  assert.ok(contrast(THEME.alarm, THEME.paper) < LARGE, 'the bright alarm should still be fill only');
});

test('every severity chip has a readable label', () => {
  // White on the critical red was 3.10:1 for twelve point bold text.
  for (const severity of ['critical', 'high', 'medium', 'low', 'info']) {
    const background = severityColour(severity);
    const ratio = contrast(readableOn(background), background);
    assert.ok(ratio >= SMALL, `the ${severity} chip is ${ratio.toFixed(2)}:1`);
  }
});

test('every quantum verdict reads as text on the light surface', () => {
  for (const verdict of ['broken', 'weakened', 'resistant', 'unknown']) {
    for (const [name, surface] of [['the page', THEME.paper], ['a white row', THEME.paperRaised]]) {
      const ratio = contrast(verdictText(verdict), surface);
      assert.ok(ratio >= SMALL, `${verdict} on ${name} is ${ratio.toFixed(2)}:1`);
    }
  }
});

// Vienot, Brettel and Mollon 1999, applied in linear RGB. Each matrix projects
// the gamut onto the plane a dichromat can still see.
const PLANES = {
  protanopia: [[0.1121, 0.8853, -0.0005], [0.1127, 0.8897, -0.0001], [0.0045, 0.0000, 1.0019]],
  deuteranopia: [[0.2920, 0.7054, -0.0003], [0.2934, 0.7089, 0.0000], [-0.0209, 0.0258, 0.9912]],
  tritanopia: [[1.0000, 0.1440, -0.1278], [0.0000, 0.8598, 0.1401], [0.0000, 0.2304, 0.7694]]
};
const toLinear = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : Math.pow((c / 255 + 0.055) / 1.055, 2.4));
const toByte = (c) => 255 * (Math.min(1, Math.max(0, c)) <= 0.0031308
  ? Math.min(1, Math.max(0, c)) * 12.92
  : 1.055 * Math.pow(Math.min(1, Math.max(0, c)), 1 / 2.4) - 0.055);
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function seenAs(hex, plane) {
  if (plane === 'normal') return channels(hex);
  const [r, g, b] = channels(hex).map(toLinear);
  return PLANES[plane].map((row) => toByte(row[0] * r + row[1] * g + row[2] * b));
}

function toLab([r, g, b]) {
  const [R, G, B] = [r, g, b].map(toLinear);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const difference = (a, b) => Math.hypot(...toLab(a).map((v, i) => v - toLab(b)[i]));

test('the colour vision simulation reproduces a known collapse', () => {
  // A simulation that separates everything would pass any palette put to it.
  // A red and a green matched in luminance is the case with nothing but hue
  // left to tell them apart, so the red green deficiencies have to lose it and
  // the blue yellow one has to keep it.
  const red = '#FF1E1E';
  const green = '#1E9E3C';
  assert.ok(Math.abs(luminance(red) - luminance(green)) < 0.04, 'the probe pair is no longer luminance matched');

  const normal = difference(seenAs(red, 'normal'), seenAs(green, 'normal'));
  assert.ok(normal > 100, `the probe pair is only ${normal.toFixed(0)} apart to begin with`);

  for (const plane of ['protanopia', 'deuteranopia']) {
    const seen = difference(seenAs(red, plane), seenAs(green, plane));
    assert.ok(seen * 4 < normal, `${plane} keeps the pair ${seen.toFixed(0)} apart, so the simulation is not projecting`);
  }
  const tritan = difference(seenAs(red, 'tritanopia'), seenAs(green, 'tritanopia'));
  assert.ok(tritan > normal * 0.8, `tritanopia lost the red green pair, which it should not affect`);
});

test('no two verdicts collapse into one colour for a dichromat', () => {
  // The lightness gap between two fills was the wrong instrument. It rejected
  // this palette over the amber and the green, which sit close in lightness but
  // stay 70 apart to every deficiency measured, and it would have passed a pair
  // that differed in lightness while being the same colour to a dichromat.
  const verdicts = ['broken', 'weakened', 'resistant', 'unknown'];
  const floor = 20;

  for (const plane of ['normal', ...Object.keys(PLANES)]) {
    for (let i = 0; i < verdicts.length; i += 1) {
      for (let j = i + 1; j < verdicts.length; j += 1) {
        const gap = difference(seenAs(quantumColour(verdicts[i]), plane), seenAs(quantumColour(verdicts[j]), plane));
        assert.ok(gap >= floor, `to ${plane}, ${verdicts[i]} and ${verdicts[j]} are ${gap.toFixed(0)} apart, under ${floor}`);
      }
    }
  }
});

test('no two severities collapse into one colour for a dichromat', () => {
  // The critical and high reds are the pair most likely to merge.
  const severities = ['critical', 'high', 'medium', 'low', 'info'];
  for (const plane of ['normal', ...Object.keys(PLANES)]) {
    for (let i = 0; i < severities.length; i += 1) {
      for (let j = i + 1; j < severities.length; j += 1) {
        const gap = difference(seenAs(severityColour(severities[i]), plane), seenAs(severityColour(severities[j]), plane));
        assert.ok(gap >= 10, `to ${plane}, ${severities[i]} and ${severities[j]} are ${gap.toFixed(0)} apart`);
      }
    }
  }
});

test('the text colour is measured rather than listed', () => {
  // The old rule named two backgrounds that get dark text. A palette change
  // would have left a label unreadable with nothing to catch it.
  assert.equal(readableOn('#FFFFFF'), THEME.ink);
  assert.equal(readableOn('#000000'), '#FFFFFF');
  assert.equal(readableOn(THEME.signal), THEME.ink, 'amber needs dark text');
  assert.equal(readableOn(THEME.alarmDeep), '#FFFFFF', 'deep red needs light text');
});

test('no verdict is carried by colour alone', () => {
  // The word is there in every row, so the column still reads without the hues.
  const html = toHtml(assemble(scan, {}));
  const words = [...html.matchAll(/class="verdict-word"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.ok(words.length >= 10, `only ${words.length} verdicts were found in the report`);
  for (const word of ['Broken', 'Weakened', 'Resistant']) assert.ok(words.includes(word), `no row says ${word}`);
});

test('every colour pairing in the shipped pages is measured, not asserted here', () => {
  // The cases above name their pairs, so a pairing added later is not covered
  // by any of them. These two read the pairings out of the output itself, which
  // is the only way a new one arrives already checked.
  const html = toHtml(assemble(scan, {}));
  const inline = /background:\s*(#[0-9a-fA-F]{6})\s*;\s*color:\s*(#[0-9a-fA-F]{6})/g;
  let found = 0;
  let match = inline.exec(html);
  while (match) {
    const ratio = contrast(match[2], match[1]);
    assert.ok(ratio >= SMALL, `the report pairs ${match[2]} on ${match[1]} at ${ratio.toFixed(2)}:1`);
    found += 1;
    match = inline.exec(html);
  }
  assert.ok(found >= 4, `only ${found} inline pairings were found, so the pattern has stopped matching`);
});

// The colours of the stylesheet, resolved as a browser would
const consoleHtml = buildConsole(scan);
const css = consoleHtml.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
const custom = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((match) => [match[1], match[2]]));
const mixed = (a, share, b) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
function resolve(value) {
  const plain = value.match(/^var\(--([\w-]+)\)$/);
  if (plain) return custom[plain[1]];
  const mix = value.match(/^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, var\(--([\w-]+)\)\)$/);
  return mix ? mixed(custom[mix[1]], Number(mix[2]) / 100, custom[mix[3]]) : null;
}
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
  selector: selector.trim(),
  set: Object.fromEntries(body.split(';').map((line) => line.split(/:(.*)/s).map((part) => (part || '').trim())).filter(([name]) => name))
}));

test('every rule of the console that sets text on a ground is readable', () => {
  let found = 0;
  for (const { selector, set } of rules) {
    const [text, ground] = [set.color, set.background || set['background-color']].map((value) => value && resolve(value));
    if (!text || !ground) continue;
    found += 1;
    const ratio = contrast(text, ground);
    assert.ok(ratio >= SMALL, `${selector} is ${ratio.toFixed(2)}:1`);
  }
  assert.ok(found >= 12, `only ${found} rules set both, so the pattern has stopped matching`);
});

test('every text colour of the console is readable where it stands', () => {
  // What stands on the bar at the side, and what stands on the page and on a white row
  const dark = /rail|brand|dock|phone-bar|\.code|toast|tip|#skip|primary|pressed/;
  for (const { selector, set } of rules) {
    const text = set.color && resolve(set.color);
    if (!text || set.background) continue;
    const grounds = dark.test(selector) ? [/toast|tip/.test(selector) ? THEME.ink : THEME.vault] : [THEME.paper, THEME.paperRaised];
    for (const ground of grounds) {
      const ratio = contrast(text, ground);
      assert.ok(ratio >= SMALL, `${selector} is ${ratio.toFixed(2)}:1 on ${ground}`);
    }
  }
});

test('a number in the table of policies reads on each of its three grounds', () => {
  const grounds = rules.filter(({ selector }) => /\.open\.n\d/.test(selector)).map(({ set }) => resolve(set.background));
  assert.equal(grounds.length, 3);
  for (const ground of grounds) assert.ok(contrast(THEME.ink, ground) >= SMALL, `${contrast(THEME.ink, ground).toFixed(2)}:1`);
});

test('the edge of a control can be seen on the page and on a white row', () => {
  for (const ground of [THEME.paper, THEME.paperRaised]) {
    const ratio = contrast(THEME.slateDim, ground);
    assert.ok(ratio >= LARGE, `the edge of a button is ${ratio.toFixed(2)}:1 on ${ground}`);
  }
  for (const start of ['.button', '.choice', "input[type='text']"]) {
    const { set } = rules.find(({ selector, set: own }) => selector.startsWith(start) && own.border);
    assert.match(set.border, /var\(--slate-dim\)/, `${start} has another edge`);
  }
});

test('the rendered pages carry no colour the palette does not define', () => {
  // A one off hex in a stylesheet is how a surface drifts out of the system
  // and past the measurements above.
  const known = new Set([
    ...Object.values(THEME).map((v) => String(v).toUpperCase()),
    '#FFFFFF', '#FFF'
  ]);

  for (const [name, html] of [['console', buildConsole(scan)], ['report', toHtml(assemble(scan, {}))]]) {
    const used = new Set((html.match(/#[0-9a-fA-F]{6}\b/g) || []).map((h) => h.toUpperCase()));
    const stray = [...used].filter((h) => !known.has(h));
    assert.deepEqual(stray, [], `${name} uses colours outside the palette: ${stray.join(', ')}`);
  }
});

test('every chart band carries a readable label', () => {
  // The dark migration band sat at 3.99 because the label colour was chosen for
  // softness rather than measured. These three are fills with the label inside
  // them. The axis and the horizon are lines whose labels sit on the page
  // behind, so they are measured against that instead.
  const inside = ['migration', 'secrecy', 'exposed'];
  const behind = { dark: THEME.vault, light: THEME.paper };

  for (const [surface, bands] of Object.entries(SURFACE)) {
    for (const key of inside) {
      const ratio = contrast(bands[`${key}Text`], bands[key]);
      assert.ok(ratio >= SMALL, `the ${surface} ${key} band is ${ratio.toFixed(2)}:1`);
    }
    for (const key of ['axisText', 'label']) {
      const ratio = contrast(bands[key], behind[surface]);
      assert.ok(ratio >= SMALL, `the ${surface} ${key} is ${ratio.toFixed(2)}:1 on the page behind it`);
    }
    // The horizon marks the year everything turns on, so it is the one label
    // allowed to be loud rather than quiet.
    assert.ok(contrast(bands.horizonText, behind[surface]) >= LARGE, `the ${surface} horizon label is too quiet`);
  }
});
