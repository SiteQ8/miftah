// The plan over its months: a lane for each system and a bar for each step. The five steps
// follow each other, so they are one colour that deepens, and a bar that is wide enough says
// what it is.

import { WORK, toIndex } from './plan.js';
import { THEME, readableOn } from './theme.js';
import { cased, escapeHtml } from './text.js';

export const PHASE = Object.fromEntries(WORK.map((kind, index) => [kind, THEME[`phase${index + 1}`]]));

const attribute = (text) => escapeHtml(String(text).replace(/<[^>]*>/g, ''));

export const phaseLegend = (kinds, text) => `<ul class="legend">${kinds.map((kind) => `<li><i style="background:${PHASE[kind]}"></i>${escapeHtml(text.short[kind])}</li>`).join('')}</ul>`;

// only is a set of package ids. With it the others step back, and none of them leaves,
// because what they hold up is part of the answer.
export function gantt(plan, text, { isolate, when, only = null }) {
  const from = Math.floor(toIndex(plan.start) / 12) * 12;
  const dues = plan.systems.filter((system) => system.due).map((system) => toIndex(system.due));
  const last = Math.max(toIndex(plan.end), ...dues);
  const to = (Math.floor(last / 12) + 1) * 12;
  const at = (month) => `${(((month - from) / (to - from)) * 100).toFixed(2)}%`;
  const years = [];
  for (let month = from; month < to; month += 12) years.push(month);
  const every = Math.ceil(years.length / 8);
  const grid = years.map((month) => `<s style="inset-inline-start:${at(month)}"></s>`).join('');

  const lanes = plan.systems.filter((system) => system.end || system.blocked).map((system) => {
    const bars = plan.packages.filter((item) => item.system === system.name).map((item) => {
      const start = toIndex(item.start);
      const span = item.start === item.end ? when(item.start) : `${when(item.start)} ${text.to} ${when(item.end)}`;
      const label = attribute(`${text.short[item.kind]}, ${span}`);
      const aside = only && !only.has(item.id);
      // The line of a date would run through the word.
      const crossed = system.due && toIndex(system.due) + 1 > start && toIndex(system.due) < toIndex(item.end);
      return `<i class="bar-step${aside ? ' aside' : ''}" role="img" aria-label="${label}" title="${label}" style="inset-inline-start:${at(start)};width:${at(from + toIndex(item.end) + 1 - start)};background:${PHASE[item.kind]};color:${readableOn(PHASE[item.kind])}">${crossed ? '' : `<span>${escapeHtml(text.short[item.kind])}</span>`}</i>`;
    }).join('');
    const due = system.due ? `<b class="mark${system.late ? ' over' : ''}" title="${attribute(`${text.plan.due}: ${when(system.due)}`)}" style="inset-inline-start:${at(toIndex(system.due) + 1)}"></b>` : '';
    // The words stand on the side of the date that has the room for them.
    const early = system.due && toIndex(system.due) + 1 - from < (to - from) / 2;
    const stuck = system.blocked ? `<em class="lane-stuck"${early ? ` style="inset-inline-start:calc(${at(toIndex(system.due) + 1)} + 10px)"` : ''}>${escapeHtml(cased(text.plan.cannot))}</em>` : '';
    return `<div class="lane"><span class="lane-name">${isolate(system.name)}</span><div class="track">${grid}${bars}${stuck}${due}</div></div>`;
  }).join('\n');

  const axis = years.map((month, index) => (index % every ? '' : `<em style="inset-inline-start:${at(month)}">${month / 12}</em>`)).join('');
  return `<div class="gantt">${lanes}\n<div class="lane axis"><span></span><div class="track">${axis}</div></div></div>`;
}

export const ganttStyles = `
.legend { display: flex; flex-wrap: wrap; gap: 4px 20px; list-style: none; padding: 0; margin: 0 0 14px; max-width: none; }
.legend li { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 14px; }
.legend i { width: 14px; height: 14px; border-radius: 2px; }
.lane { display: grid; grid-template-columns: 11em minmax(0, 1fr); gap: 16px; align-items: center; border-bottom: 1px solid var(--paper-line); }
.lane-name { font-weight: 600; overflow-wrap: anywhere; padding: 10px 0; }
.track { position: relative; height: 40px; }
.track s { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--paper-line); }
/* A word that is longer than its bar falls to a second line, and the bar has room for one. */
.bar-step { position: absolute; top: 9px; height: 22px; display: flex; flex-wrap: wrap; border-radius: 3px; border-inline-end: 2px solid var(--paper); font-style: normal; font-size: 13px; line-height: 22px; overflow: hidden; }
.bar-step::before { content: ''; flex: none; width: 7px; height: 22px; }
.bar-step span { flex: none; padding-inline-end: 5px; white-space: nowrap; }
.bar-step.aside { opacity: 0.22; }
.mark { position: absolute; top: 3px; bottom: 3px; width: 2px; background: var(--ink); }
.mark.over { background: var(--alarm-deep); }
.lane-stuck { position: absolute; top: 9px; inset-inline-start: 0; font-style: normal; font-size: 14px; color: var(--alarm-deep); }
.axis { border-bottom: 0; }
.axis .track { height: 28px; }
.axis em { position: absolute; top: 6px; font-style: normal; font-size: 13px; color: var(--slate); }
@media (max-width: 620px) {
  .lane { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .lane-name { padding: 8px 0 0; }
}
`;

export default gantt;
