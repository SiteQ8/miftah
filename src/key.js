// The key that stands for a goal. Each policy is one cut in its blade, and a cut is as deep
// as the part of that policy that is resolved, so a finished goal is a finished key.
//
// It never stands alone: the same numbers are always written beside it.

const n = (value) => Number(value.toFixed(2));

// Where the parts of a key of this size lie. centres are the middles of the cuts, for the
// labels that a large one carries.
export function keyParts(count, { width = 124, height = 34 } = {}) {
  const radius = height / 2 - 1;
  const top = height * 0.3;
  const bottom = height * 0.7;
  const shoulder = 1 + radius * 1.86;
  const tip = width - 1;
  const from = shoulder + height * 0.2;
  const step = (tip - height * 0.3 - from) / Math.max(1, count);
  return { radius, top, bottom, shoulder, tip, from, step, centres: Array.from({ length: count }, (_, index) => n(from + step * (index + 0.5))) };
}

function blade(cuts, size) {
  const { height = 34 } = size;
  const { top, bottom, shoulder, tip, step, centres } = keyParts(cuts.length, size);
  const deepest = (bottom - top) * 0.62;
  // A wide blade with one cut would otherwise be all cut.
  const flat = Math.min(step * 0.34, height * 0.5);
  const slope = Math.min(((step - flat) / 2) * 0.84, height * 0.55);
  let path = `M${n(shoulder)} ${n(top)}`;
  cuts.forEach((share, index) => {
    const depth = n(top + deepest * Math.max(0, Math.min(1, share)));
    const middle = centres[index];
    path += `H${n(middle - flat / 2 - slope)}L${n(middle - flat / 2)} ${depth}H${n(middle + flat / 2)}L${n(middle + flat / 2 + slope)} ${n(top)}`;
  });
  return `${path}H${n(tip - height * 0.18)}L${n(tip)} ${n((top + bottom) / 2)}L${n(tip - height * 0.18)} ${n(bottom)}H${n(shoulder)}Z`;
}

function bow({ height = 34 } = {}) {
  const radius = height / 2 - 1;
  const middle = height / 2;
  const hole = radius * 0.34;
  const circle = (x, r) => `M${n(x - r)} ${n(middle)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;
  return `${circle(1 + radius, radius)}${circle(1 + radius * 0.72, hole)}`;
}

// The colours come from the page through the classes. A label makes it an image with a name,
// and without one it is an ornament beside its numbers.
export function keySvg(cuts, { width = 124, height = 34, rtl = false, label = '' } = {}) {
  const size = { width, height };
  const { shoulder, tip } = keyParts(cuts.length, size);
  const done = cuts.length > 0 && cuts.every((share) => share >= 1);
  const groove = n(height * 0.56);
  const role = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="key${done ? ' key-done' : ''}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ${role}><g${rtl ? ` transform="matrix(-1 0 0 1 ${width} 0)"` : ''}><path class="key-metal" d="${blade(cuts, size)}"/><path class="key-metal" fill-rule="evenodd" d="${bow(size)}"/><path class="key-groove" d="M${n(shoulder + 2)} ${groove}H${n(tip - height * 0.2)}"/></g></svg>`;
}

export default keySvg;
