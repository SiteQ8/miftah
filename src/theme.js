// Colours and type of the console, the reports and the drawings.
//
// The green is the lining of a safe and the grey is the metal of a key. What a person can act
// on is black, so a colour on the page always says something about the state of the work.
//
// Literal hex only. These values are read by the SVG drawings as well as by CSS,
// and an SVG on its own cannot resolve a custom property.

export const THEME = {
  // The lining: the bar at the side of the console and the band over a report.
  vault: '#0F3A2D',
  vaultRaised: '#1B4D3D',
  vaultLine: '#2F6552',

  // The working surface.
  paper: '#F4F7F4',
  paperRaised: '#FFFFFF',
  paperLine: '#D6DED8',

  ink: '#101A16',
  slate: '#52625A',
  slateDim: '#7F9087',
  onVault: '#EAF2EC',
  onVaultDim: '#A3BEB0',

  // Amber is the exposed years and what is behind, green is what holds, red is what is
  // broken or late. The deep and dim ones are for text on the light side, and the orange
  // stands between the amber and the red.
  signal: '#E3A92B',
  signalDim: '#7D5300',
  live: '#5CB88C',
  alarm: '#D08348',
  alarmDeep: '#A32A1B',
  liveDeep: '#17694C',

  // The chart bands read as one material at three depths.
  steel: '#4F7565',
  steelDeep: '#2C5C4A',
  steelDim: '#A3B8AD',

  // The metal of a key that is still being cut, and its edge.
  nickel: '#C6D0CA',
  nickelDeep: '#6B7A72',

  // The five steps of a plan. They follow each other, so they are one colour that deepens.
  phase1: '#D3DCD7',
  phase2: '#A2BDB0',
  phase3: '#6B9A87',
  phase4: '#35705A',
  phase5: '#0F3A2D'
};

// Every page carries its two fonts inside it, so it looks the same on a machine that has
// neither of them. The rest of the list is for a page that is written without them.
export const SANS =
  "Archivo, 'Noto Sans Arabic', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
export const SANS_AR =
  "'Noto Sans Arabic', Archivo, 'Segoe UI', ui-sans-serif, system-ui, -apple-system, Arial, sans-serif";
export const MONO = "ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace";


// ---------------------------------------------------------------------------
// Contrast.
//
// The text colour on a filled label is measured, so it follows the palette when a
// colour changes. WCAG 2.1 relative luminance.
// ---------------------------------------------------------------------------

function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function luminance(hex) {
  const value = String(hex).replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => channel(parseInt(value.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

// Whichever of the two reads better on this background.
export function readableOn(background, light = '#FFFFFF', dark = THEME.ink) {
  return contrast(dark, background) >= contrast(light, background) ? dark : light;
}

// Severity and verdict colours, resolved once so no surface invents its own. The
// deepest red is the most severe, and a risk has the colour of its band.
export function severityColour(severity) {
  return {
    critical: THEME.alarmDeep,
    high: THEME.alarm,
    medium: THEME.signal,
    low: THEME.steel,
    info: THEME.slateDim
  }[severity] || THEME.slateDim;
}

export function quantumColour(verdict) {
  return {
    broken: THEME.alarmDeep,
    weakened: THEME.signal,
    resistant: THEME.live,
    unknown: THEME.slate
  }[verdict] || THEME.slate;
}

// The fills of the bar that shows how much of an estate falls under each verdict.
export function shareColour(verdict) {
  return { broken: THEME.alarmDeep, weakened: THEME.signal, resistant: THEME.live }[verdict] || THEME.slate;
}

// The same verdicts as words on the light surface, where the bright fills are too
// pale to read.
export function verdictText(verdict) {
  return {
    broken: THEME.alarmDeep,
    weakened: THEME.signalDim,
    resistant: THEME.liveDeep,
    unknown: THEME.slate
  }[verdict] || THEME.slate;
}

// The palette as custom properties, for the stylesheet of any page
export const tokens = () => Object.entries(THEME)
  .map(([name, value]) => `  --${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value};`).join('\n');

export function fontFor(locale) {
  return locale === 'ar' ? SANS_AR : SANS;
}
