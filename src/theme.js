// Colours and type of the console, the reports and the drawings.
//
// Dark is the band that holds the horizon, light is where the tables are read.
//
// Literal hex only. These values are read by the SVG drawings as well as by CSS,
// and an SVG on its own cannot resolve a custom property.

export const THEME = {
  // The dark band, a petrol blue.
  vault: '#0B1A24',
  vaultRaised: '#132C3A',
  vaultLine: '#1F4256',

  // The working surface.
  paper: '#F2F4F5',
  paperRaised: '#FFFFFF',
  paperLine: '#D5DCE0',

  ink: '#0B1A24',
  slate: '#5A727F',
  slateDim: '#8FA3AD',
  onVault: '#E8EFF2',
  onVaultDim: '#8FA9B6',

  // Brass is the exposed years, green is what a quantum computer does not break,
  // red is what is broken. The deep and dim ones are for text on the light side,
  // and the orange stands between the brass and the red.
  signal: '#DCB665',
  signalDim: '#7A5410',
  live: '#5CB28F',
  alarm: '#C88A48',
  alarmDeep: '#9E2A1C',
  liveDeep: '#1A7A5C',

  // The chart bands read as one material at three depths.
  steel: '#4E7A92',
  steelDeep: '#2C5A70',
  steelDim: '#9DB2BD'
};

// The console and the reports are single files that work offline, so they use the
// fonts of the machine.
export const SANS =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, Roboto, 'Helvetica Neue', Arial, sans-serif";
export const SANS_AR =
  "'Noto Sans Arabic', 'Segoe UI', ui-sans-serif, system-ui, -apple-system, Arial, sans-serif";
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
export function readableOn(background, light = '#FFFFFF', dark = THEME.vault) {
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

export function fontFor(locale) {
  return locale === 'ar' ? SANS_AR : SANS;
}
