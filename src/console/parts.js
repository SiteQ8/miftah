// The pieces that every view of the console is made of, and the language it speaks.

import { cased as begin, escapeHtml as e, together, voice } from '../text.js';
import { goalWords, goalName, scopeText, violationText } from '../goal-words.js';
import { wordsFor } from '../words.js';
import { STRINGS } from '../i18n.js';
import { POLICY } from '../policies.js';
import { UI } from './words.js';

export { e };

// How the page speaks at the moment. A view reads it each time it is drawn.
export const tongue = {};

export function speakIn(lang, names = null) {
  const own = voice(lang);
  // The invented names of the sample are there in both languages. The names in the file of a
  // real estate stay as they were written.
  const known = (names && names[lang]) || {};
  const told = (name) => known[name] ?? name;
  const month = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  Object.assign(tongue, own, {
    lang,
    ui: UI[lang],
    words: goalWords(lang),
    plan: wordsFor(lang),
    report: STRINGS[lang],
    told,
    own: (name) => own.isolate(told(name)),
    short: (date) => month.format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`))
  });
}

// The address of a view. A language that is not the one of the page is part of it, so a link
// opens in the language it was sent in.
export const to = (route) => `#${tongue.lang === tongue.home ? '' : `${tongue.lang}/`}${route}`;

const ICONS = {
  goals: '<circle cx="7" cy="12" r="4"/><path d="M11 12h10M17 12v3.5M20 12v2.5"/>',
  discover: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M8 10.5h5"/>',
  assess: '<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>',
  remediate: '<path d="M4 7h9M4 12h13M4 17h6"/><path d="M17 5v4M21 10v4M14 15v4"/>',
  govern: '<path d="M12 3l7.5 3v5.5c0 4.5-3 7.8-7.5 9.5-4.500-1.700-7.500-5-7.500-9.500V6z"/><path d="M8.800 12l2.300 2.300 4.300-4.600"/>',
  open: '<path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/>',
  save: '<path d="M12 4v11M8 11l4 4 4-4M5 16v4h14v-4"/>',
  back: '<path d="M14 6l-6 6 6 6"/>',
  tick: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>'
};
export const icon = (name, size = 20) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const data = (values = {}) => Object.entries(values).map(([name, value]) => ` data-${name}="${e(value)}"`).join('');
export const button = (label, { act = '', kind = '', id = '', with: values, type = 'button', mark = '', disabled = false, title = '' } = {}) => `<button type="${type}" class="button${kind ? ` ${kind}` : ''}"${id ? ` id="${id}"` : ''}${act ? ` data-act="${act}"` : ''}${data(values)}${disabled ? ' disabled' : ''}${title ? ` title="${e(title)}" aria-label="${e(title)}"` : ''}>${mark ? icon(mark, 18) : ''}${label ? `<span>${e(label)}</span>` : ''}</button>`;
export const link = (label, route, kind = '') => `<a class="${kind || 'more'}" href="${to(route)}">${e(label)}</a>`;

// A column is { head, wide, phone }. On a phone a row is a block: line gives the cell a line
// of its own there, and named puts the heading before it.
export function table(columns, rows, { name = '', empty = '' } = {}) {
  if (!rows.length) return empty ? `<p class="empty">${e(empty)}</p>` : '';
  const cell = (value, { head = '', phone = '', end = false }) => {
    const classes = [phone.includes('line') ? 'line' : '', end ? 'end' : ''].filter(Boolean).join(' ');
    return `<td${classes ? ` class="${classes}"` : ''}${phone.includes('named') ? ` data-th="${e(head)}"` : ''}>${value}</td>`;
  };
  return `<table${name ? ` class="${name}"` : ''}><colgroup>${columns.map(({ wide }) => `<col${wide ? ` style="width:${wide}"` : ''}>`).join('')}</colgroup>`
    + `<thead><tr>${columns.map(({ head = '', end }) => `<th scope="col"${end ? ' class="end"' : ''}>${e(head)}</th>`).join('')}</tr></thead>`
    + `<tbody>${rows.map((row) => `<tr>${row.map((value, index) => cell(value, columns[index])).join('')}</tr>`).join('')}</tbody></table>`;
}

export const tabs = (page, list, current) => `<nav class="tabs" aria-label="${e(tongue.ui.nav[page])}">${list.map(({ id, label, count }) => `<a href="${to(`${page}/${id}`)}"${id === current ? ' aria-current="page"' : ''}>${e(label)}${count === undefined ? '' : ` <span class="count">${count}</span>`}</a>`).join('')}</nav>`;

export const section = (title, text, inside, { id = '', more = '' } = {}) => `<section${id ? ` id="${id}"` : ''}><div class="section-head"><h2>${title}</h2>${more}</div>${text ? `<p class="section-text">${text}</p>` : ''}${inside}</section>`;

export const TONE = { done: 'good', 'on-track': '', behind: 'warn', late: 'bad', started: 'quiet', blind: 'warn', empty: 'quiet' };
export const stateWord = (state) => `<strong class="state ${TONE[state] || ''}">${e(tongue.words.state[state])}</strong>`;
export const joined = (...sentences) => together(sentences, tongue.lang);
export const quiet = (words) => `<span class="quiet">${words}</span>`;
export const cased = (text) => e(begin(text));
export const note = (html) => `<span class="note">${html}</span>`;

export const share = (closed, total, percent) => `<span class="share"><i><b style="width:${percent ?? 0}%"></b></i><span>${e(tongue.words.of(closed, total))}</span></span>`;
export const nameOfGoal = (goal) => (goal.name ? tongue.own(goal.name) : tongue.put(goalName(goal, tongue.words)));
export const plainGoal = (goal) => (goal.name ? tongue.told(goal.name) : goalName(goal, tongue.words));
// In a scan of one project every scope is that project.
export const scopeOf = (goal) => (tongue.single ? e(tongue.ui.goals.project) : scopeText(goal.scope, tongue.words, tongue.own));
export const whatIs = (one) => violationText({ ...one, name: one.policy === 'suppliers' ? tongue.told(one.name) : one.name }, tongue.words, tongue.say, tongue.own, tongue);
// A system in a cell of its own, a few of them in a sentence, and a list that is cut short
export const system = (name) => tongue.system(tongue.told(name));
const inside = (name) => tongue.named(tongue.told(name));
export const names = (list) => tongue.words.list(list.map(inside));
export const systems = (list, most = 6) => (list.length > most ? `${list.slice(0, most - 1).map(inside).join(tongue.words.comma)} +${list.length - most + 1}` : list.map(inside).join(tongue.words.comma));

// Who asks for a policy, with the place in the document where they do
export const askedBy = (id) => POLICY[id].refs.map((ref) => `<bdi dir="ltr" class="nb"><a href="${e((ref.urls && ref.urls[tongue.lang]) || ref.url)}" rel="noopener">${e(ref.name)}</a>${ref.at ? ` ${e(ref.at)}` : ''}</bdi>`).join(tongue.words.comma);

// When the plan resolves a violation, or why it does not
export function planned(one) {
  const { words, short } = tongue;
  if (one.stuck) return `<span class="bad">${cased(words.page.cannot)}</span>`;
  return one.month ? e(short(one.month)) : quiet(cased(words.page.decision));
}
export const changeTo = (one) => (one.to ? tongue.say(one.to) : tongue.put(tongue.words.policy[one.policy][2]));

export const code = (text, copy = true) => `<div class="code"><pre dir="ltr"><code>${e(text)}</code></pre>${copy ? button(tongue.ui.govern.copy, { act: 'copy', kind: 'plain' }) : ''}</div>`;
// A path breaks after a stroke and not at a hyphen, unless one part of it is very long.
export const places = (list) => list.map((place) => `<code dir="ltr">${String(place).split(/(?<=[\\/])/).map((part) => (part.length < 30 ? `<span class="nb">${e(part)}</span>` : e(part))).join('<wbr>')}</code>`).join(' ');
export const verdict = (words, tone) => `<strong class="${{ broken: 'bad', weakened: 'warn', resistant: 'good', unknown: 'quiet' }[tone] || 'quiet'}">${cased(words)}</strong>`;
