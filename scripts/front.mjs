// The parts of the front page that come from the tool itself: the goals of the invented bank,
// its services, the goals to choose from, every system against every policy, the history and
// the policies. The words around them are written by hand in docs/index.html and
// docs/ar/index.html, and each part goes between two marks there.
//
// The page allows no style inside its markup, so a length is a rectangle of an SVG.
import fs from 'node:fs';
import path from 'node:path';

import { POLICIES, checkPolicies } from '../src/policies.js';
import { TEMPLATES, measureGoals } from '../src/goals.js';
import { keySvg } from '../src/key.js';
import { readHistory } from '../src/history.js';
import { asEstate } from '../src/plan.js';
import { tokens } from '../src/theme.js';
import { escapeHtml as e } from '../src/text.js';
import { cased, nameOfGoal, quiet, scopeOf, speakIn, stateWord, system, tongue } from '../src/console/parts.js';
import { trend } from '../src/console/charts.js';

const DOCS = path.join(import.meta.dirname, '..', 'docs');

const length = (part) => `<svg class="length" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="of" width="100" height="6"/><rect class="is" width="${Math.round(part)}" height="6"/></svg>`;
const years = (part) => `<svg class="length years" width="${Math.max(3, Math.round(part * 104))}" height="10" aria-hidden="true"><rect class="is" width="100%" height="10"/></svg>`;
const head = (cells) => `<thead><tr>${cells.map((cell) => `<th scope="col">${e(cell)}</th>`).join('')}</tr></thead>`;
const named = (heading, value) => `<td data-h="${e(heading)}">${value}</td>`;

function goals({ result }) {
  const { words, short, rtl } = tongue;
  const { col } = words.page;
  return `<table class="goals">${head(['', col.goal, col.resolved, col.met, col.target, col.state])}<tbody>${result.goals.map((goal) => `<tr><td class="key-cell">${keySvg(goal.rows.map((row) => row.cut), { rtl })}</td><th scope="row">${nameOfGoal(goal)}<small>${scopeOf(goal)}</small></th><td class="long">${length(goal.share)}<span>${e(words.of(goal.closed, goal.total))}</span></td>${named(col.met, e(words.of(goal.met, goal.rows.length)))}${named(col.target, e(short(goal.target)))}<td class="end">${stateWord(goal.state)}</td></tr>`).join('')}</tbody></table>`;
}

function services({ result }) {
  const { words, own } = tongue;
  const { col } = words.page;
  const most = Math.max(...result.services.map((service) => service.exposed));
  return `<table class="services">${head([col.service, col.value, col.exposed, col.open])}<tbody>${result.services.map((service) => `<tr><th scope="row">${own(service.name)}<small>${own(service.why)}</small></th>${named(col.value, cased(words.worth[service.value]))}<td class="long" data-h="${e(col.exposed)}">${service.exposed ? `${years(service.exposed / most)}<span><bdi dir="ltr">${service.exposed}</bdi></span>` : quiet(cased(words.page.notReadCell))}</td>${named(col.open, String(service.open))}</tr>`).join('')}</tbody></table>`;
}

function templates() {
  const { words, put } = tongue;
  return `<div class="templates">${[...new Set(TEMPLATES.map((template) => template.stage))].map((stage) => `<div><h4>${e(words.stage[stage])}</h4><dl>${TEMPLATES.filter((template) => template.stage === stage).map((template) => `<dt>${put(words.template[template.id][0])}</dt><dd>${put(words.template[template.id][1])}</dd>`).join('')}</dl></div>`).join('')}</div>`;
}

function matrix({ result, checks }) {
  const { words, put, ui } = tongue;
  const own = ui.assess;
  const list = result.policies.filter((policy) => policy.on && policy.applies);
  const aside = new Set(result.exceptions.filter((one) => one.active).map((one) => `${one.system}|${one.policy}`));
  const tick = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>';
  const cell = (row, { id }) => {
    const at = row.cells[id];
    if (!at.applies) return `<td><span class="hear">${e(own.notHere)}</span></td>`;
    if (!at.known) return `<td class="unread"><span class="hear">${e(own.notRead)}</span></td>`;
    const open = aside.has(`${row.name}|${id}`) ? 0 : at.violations.length;
    return open ? `<td class="n${Math.min(3, open)}">${open}</td>` : `<td class="met">${tick}<span class="hear">${e(own.met)}</span></td>`;
  };
  return `<div class="scroll" tabindex="0" role="region" aria-label="${e(own.matrix)}"><table class="matrix"><thead><tr><th scope="col">${e(own.col.system)}</th>${list.map(({ id }) => `<th scope="col">${put(words.policy[id][1])}</th>`).join('')}</tr></thead><tbody>${checks.map((row) => `<tr><th scope="row">${system(row.name)}</th>${list.map((policy) => cell(row, policy)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function policies() {
  const { words, put, lang } = tongue;
  const { col } = words.page;
  const asked = ({ refs }) => refs.map((ref) => `<bdi dir="ltr" class="nb"><a href="${e((ref.urls && ref.urls[lang]) || ref.url)}">${e(ref.name)}</a>${ref.at ? ` ${e(ref.at)}` : ''}</bdi>`).join(words.comma);
  return `<table class="policies">${head([col.policy, col.asks])}<tbody>${POLICIES.map((policy) => `<tr><th scope="row">${put(words.policy[policy.id][0])}</th><td>${asked(policy)}</td></tr>`).join('')}</tbody></table>`;
}

const between = (page, name, inside) => {
  const from = `<!-- ${name} -->`;
  const to = `<!-- /${name} -->`;
  const [a, b] = [page.indexOf(from), page.indexOf(to)];
  if (a < 0 || b < a) throw new Error(`the page has no place for ${name}`);
  return page.slice(0, a + from.length) + inside + page.slice(b);
};

export function fillFront(sample) {
  const now = new Date(sample.scan.startedAt);
  const { profile } = sample.scan;
  const checks = checkPolicies(asEstate(sample.scan), { profile, now });
  const result = measureGoals(sample.scan, { now, profile, checks, history: readHistory(sample.history) });
  for (const [locale, file] of [['en', 'index.html'], ['ar', 'ar/index.html']]) {
    speakIn(locale, sample.names);
    const parts = {
      goals: goals({ result }), services: services({ result }), templates: templates(), matrix: matrix({ result, checks }), history: `<div class="large">${trend(result.points, 620)}</div><div class="small">${trend(result.points, 350)}</div>`, policies: policies()
    };
    let page = fs.readFileSync(path.join(DOCS, file), 'utf8');
    for (const [name, inside] of Object.entries(parts)) page = between(page, name, inside);
    fs.writeFileSync(path.join(DOCS, file), page);
  }
  const css = path.join(DOCS, 'page.css');
  const style = fs.readFileSync(css, 'utf8');
  fs.writeFileSync(css, style.replace(/(\/\* colours \*\/\n:root \{\n)[^}]*(\})/, (whole, before, after) => `${before}${tokens()}\n${after}`));
}
