// The risk, and how ready each system is: the years exposed, every system against every
// policy, and the two frameworks that ask about it.

import { NCS2, against } from '../ncs2.js';
import { corfRows, CORF } from '../corf.js';
import { BRIEF } from '../brief-words.js';
import { years as countYears } from '../i18n.js';
import { VALUES } from '../goals.js';
import { button, cased, e, icon, note, places, quiet, section, system as whole, systems as named, table, tabs, tongue, verdict } from './parts.js';
import { exposedYears } from './goals.js';
import { risk } from './discover.js';

const TABS = ['exposure', 'readiness', 'standard', 'corf'];

export const assessTitle = (model) => {
  const { systems } = model.summary;
  const own = tongue.ui.assess;
  const year = model.profile.crqcYear;
  if (!model.described && systems.length < 2) return tongue.put(model.mosca.breached ? own.titleOne(year) : own.title(0, 1, year));
  const read = systems.filter((system) => system.assets || system.steps.seen).length;
  const counted = tongue.words.count.systems(read);
  return tongue.put(own.title(systems.filter((system) => system.exposed).length, read, year, tongue.rtl ? counted.replace('نظامان', 'نظامين') : counted));
};

export function assessView(model, state, tab = 'exposure') {
  const { ui, put } = tongue;
  const own = ui.assess;
  const current = TABS.includes(tab) ? tab : 'exposure';
  return `<header class="view-head"><div><h1 tabindex="-1" id="assess-title">${assessTitle(model)}</h1><p class="lead">${put(own.quantumYear)}</p></div></header>
${tabs('assess', TABS.map((id) => ({ id, label: own.tab[id] })), current)}
${{ exposure, readiness, standard, corf }[current](model, state)}`;
}

// ---------------------------------------------------------------- years exposed

function exposure(model, state) {
  const { ui } = tongue;
  const own = ui.assess;
  const { profile } = state;
  const slider = (id, label, value, after, min, max) => `<label class="slider"><span>${e(label)} <span class="nb"><b id="${id}Out">${value}</b>${after ? ` ${e(after)}` : ''}</span></span><input type="range" id="${id}" data-on="profile" min="${min}" max="${max}" value="${value}"></label>`;
  const set = model.estate.estate.systems.filter((system) => system.shelfLife !== undefined || system.migrationYears !== undefined || system.exposure !== undefined).map((system) => system.name);
  return `<div class="reading" data-region="reading">${readingRegion(model)}</div>
<div class="controls">
${slider('shelf', own.shelf, profile.shelfLife, own.shelfAfter, 1, 30)}
${slider('migration', own.migration, profile.migrationYears, own.migrationAfter, 1, 15)}
${slider('horizon', own.horizon, profile.crqcYear, '', 2028, 2045)}
<label class="field"><span>${e(own.exposure)}</span><select id="exposure" data-on="profile">${Object.entries(own.reach).map(([value, words]) => `<option value="${value}"${value === profile.exposure ? ' selected' : ''}>${e(words)}</option>`).join('')}</select></label>
</div>
${set.length ? `<p class="help">${own.ownYears(named(set))}</p>` : ''}
<div data-region="exposed">${exposedRegion(model)}</div>`;
}

export function readingRegion(model) {
  const { ui, put, report, lang } = tongue;
  const own = ui.assess;
  const { mosca } = model;
  const size = Math.round(Math.abs(mosca.deficit) * 10) / 10;
  const text = mosca.breached
    ? report.moscaBreached.replace('{deficit}', () => countYears(lang, size))
    : report.moscaClear.replace('{slack}', () => countYears(lang, size));
  return `<p class="number"><b id="deficit" class="${mosca.breached ? '' : 'good'}">${size}</b> <span>${e(own[`${mosca.breached ? 'exposed' : 'margin'}${size === 1 ? 'One' : 'Many'}`])}</span></p>
<p class="verdict-text" id="verdict">${put(text)}</p>
<div class="chart" data-chart="horizon"></div>`;
}

export function exposedRegion(model) {
  const { ui, words, put } = tongue;
  const own = ui.assess;
  const { col } = own;
  const { result, summary } = model;
  const most = Math.max(1, ...summary.systems.map((system) => (system.exposed ? system.mosca.deficit : 0)));
  const services = !result.derived ? section(e(own.order), put(own.orderText), table([
    { head: col.service, wide: '30%', phone: 'line' }, { head: col.value, wide: '13%', phone: 'named' }, { head: col.exposed, wide: '26%', phone: 'line named' }, { head: col.why, phone: 'line' }
  ], result.services.map((service) => [
    `<strong>${tongue.own(service.name)}</strong>${note(named(service.systems))}`, cased(words.worth[service.value]), exposedYears(service, most), service.why ? tongue.own(service.why) : ''
  ]), { name: 'services' }), { id: 'first' }) : '';
  const list = [...summary.systems].sort((a, b) => (b.exposed ? b.mosca.deficit : -1) - (a.exposed ? a.mosca.deficit : -1) || b.risk - a.risk);
  return `${services}${section(e(own.systems), put(own.systemsText), table([
    { head: col.system, wide: '20%', phone: 'line' }, { head: col.secret, wide: '14%', phone: 'named' }, { head: col.move, wide: '14%', phone: 'named' }, { head: col.reach, wide: '17%', phone: 'named' }, { head: col.exposed, wide: '22%', phone: 'line named' }, { head: col.risk, phone: 'named' }
  ], list.map((system) => {
    const unread = !system.assets && !system.steps.seen;
    return [
      `<strong>${whole(system.name)}</strong>${system.data ? note(tongue.own(system.data)) : ''}`,
      e(countYears(tongue.lang, system.shelfLife)), e(countYears(tongue.lang, system.migrationYears)), e(own.reach[system.exposure]),
      unread ? quiet(cased(own.notRead)) : exposedYears({ exposed: system.exposed ? Math.round(system.mosca.deficit * 10) / 10 : 0, systems: [] }, most),
      unread ? '' : risk(system.risk)
    ];
  }), { name: 'exposed' }), { id: 'systems' })}`;
}

// ------------------------------------------------------------------- readiness

function readiness(model) {
  const { ui, words, report, put } = tongue;
  const own = ui.assess;
  const { checks, result } = model;
  const estate = model.risk('');
  const severe = (model.estate.findings || []).filter((finding) => finding.severity === 'critical' || finding.severity === 'high').length;
  const figure = (value, label, of = '') => `<div class="figure"><b>${value}${of ? `<small>/${of}</small>` : ''}</b><span>${e(label)}</span></div>`;
  const policies = result.policies.filter((policy) => policy.on && policy.applies);
  const order = new Map(result.services.flatMap((service) => service.systems.map((name) => [name, VALUES.indexOf(service.value)])).reverse());
  const rows = [...checks].sort((a, b) => (order.get(a.name) ?? 9) - (order.get(b.name) ?? 9));
  const aside = new Set(result.exceptions.filter((one) => one.active).map((one) => `${one.system}|${one.policy}${one.item ? `|${one.item}` : ''}`));

  const cell = (system, policy) => {
    const at = system.cells[policy.id];
    const label = words.policy[policy.id][1];
    if (!at.applies) return `<td class="none"><span class="hidden">${e(own.notHere)}</span></td>`;
    if (!at.known) return `<td class="unread" data-tip="${e(`${label}: ${own.notRead}`)}"><span class="hidden">${e(own.notRead)}</span></td>`;
    const open = at.violations.filter((one) => !aside.has(`${system.name}|${policy.id}`) && !aside.has(`${system.name}|${one.id}`)).length;
    if (!open) return `<td class="met">${icon('tick', 18)}<span class="hidden">${e(own.met)}</span></td>`;
    return `<td class="open n${Math.min(open, 3)}" data-tip="${e(own.openCell(open, label, system.name))}">${open}</td>`;
  };
  const matrix = `<div class="scroll"><table class="matrix"><thead><tr><th scope="col">${e(own.col.system)}</th>${policies.map((policy) => `<th scope="col">${put(words.policy[policy.id][1])}</th>`).join('')}</tr></thead><tbody>${rows.map((system) => `<tr><th scope="row">${tongue.own(system.name)}</th>${policies.map((policy) => cell(system, policy)).join('')}</tr>`).join('')}</tbody></table></div>`;

  return `<div class="figures" id="figures">${figure(estate.readiness, report.readiness, 100)}${figure(estate.counts.needsMigration, report.needsMigration)}${figure(estate.counts.assets, report.assets)}${figure(severe, report.criticalHigh)}${figure(estate.peakRisk, report.peakRisk, 100)}</div>
${section(e(own.matrix), put(own.matrixText), matrix, { id: 'matrix' })}`;
}

// ------------------------------------------------------------- the Saudi standard

const TONE = { unmet: 'broken', refused: 'broken', open: 'weakened', look: 'weakened', beside: 'weakened', case: 'weakened', met: 'resistant', accepted: 'resistant', none: 'unknown' };

function standard(model, state) {
  const { ui, report, put, say, words } = tongue;
  const own = ui.assess;
  const result = against(model.scan, state.level);
  const { counts } = result;
  const toSettle = counts.look + counts.beside + counts.case;
  const level = (id) => `<button type="button" class="choice" data-act="level" data-level="${id}" aria-pressed="${id === state.level}">${e(report.level[id])}</button>`;
  const found = (item) => (item.missing ? report.standardMissing : item.id === 'pq' && item.state === 'open' ? report.standardBegun
    : [[report.ncs.refused, item.refused], [own.toSettle, item.open], [report.ncs.accepted, item.accepted]].filter(([, list]) => list.length).map(([name, list]) => `${name} ${list.length}`).join(words.comma));
  const open = result.rows.filter((row) => row.verdict !== 'accepted');
  const accepted = result.rows.filter((row) => row.verdict === 'accepted').map((row) => row.name);
  const list = (all) => all.map(say).join(words.comma);
  const goal = model.result.goals.some((one) => one.policies.includes('ncs2')) || !counts.refused ? '' : button(own.makeGoal, { act: 'new-from', with: { template: 'ncs2' }, mark: 'plus' });
  return `<div class="choices" role="group" aria-label="${e(own.levelLabel)}">${NCS2.levels.map(level).join('')}${goal}</div>
<p class="verdict-text" id="standard-verdict">${put(own.verdict(report.level[state.level], counts.refused, result.total, toSettle, counts.accepted))}</p>
${section(e(report.standardRequirements), '', table([
    { head: report.colSection, wide: '13%', phone: 'named' }, { head: report.colRequirement, wide: '37%', phone: 'line' }, { head: report.colState, wide: '16%', phone: 'named' }, { head: report.colFound, phone: 'line' }
  ], result.requirements.map((item) => [`<bdi dir="ltr">${e(item.at)}</bdi>`, `<strong>${say(item.name)}</strong>`, verdict(report.state[item.state], TONE[item.state]), e(found(item))]), { name: 'by-requirement' }))}
${section(e(report.standardChanges), '', table([
    { head: report.colVerdict, wide: '14%' }, { head: report.colUse, wide: '32%', phone: 'line' }, { head: report.colSection, wide: '10%', phone: 'named' }, { head: report.colLocation, wide: '20%', phone: 'line' }, { head: report.colInstead, phone: 'line named' }
  ], open.map((row) => [verdict(report.ncs[row.verdict], TONE[row.verdict]), `<strong>${say(row.name)}</strong>${note(say(row.why.join(' ')))}`, `<bdi dir="ltr">${e(row.at)}</bdi>`, places(row.places), tongue.tell(row.instead || '')]), { name: 'by-use', empty: own.nothing }))}
${accepted.length ? `<p class="section-text">${e(own.asIs)}: ${list(accepted)}.</p>` : ''}${result.aside.length ? `<p class="section-text">${e(own.aside)}: ${list(result.aside)}.</p>` : ''}
<p class="section-text">${own.readHtml(NCS2.page[tongue.lang] || NCS2.page.en)}</p>`;
}

// ------------------------------------------------------------------------ CORF

function corf(model) {
  const { ui, put } = tongue;
  const own = ui.assess;
  if (!model.described) return `<p class="empty">${e(own.corfNone)}</p>`;
  const text = BRIEF[tongue.lang];
  const tone = { gives: 'resistant', part: 'weakened', person: 'unknown' };
  return section(`<a href="${CORF.url}" rel="noopener">${e(CORF.name)}</a>`, put(text.corfText), table([
    { head: text.corfCol.id, wide: '13%', phone: 'named' }, { head: text.corfCol.asks, wide: '32%', phone: 'line' }, { head: text.corfCol.gives, phone: 'line' }, { head: text.corfCol.state, wide: '15%', phone: 'named' }
  ], corfRows(model.summary, tongue.day).map((row) => {
    const [asks, gives] = text.control[row.key];
    return [`<bdi dir="ltr">${e(row.id)}</bdi>${note(e(text.page(row.page)))}`, `<strong>${put(asks)}</strong>`, put(gives(row.numbers)), verdict(text.state[row.state], tone[row.state])];
  }), { name: 'corf' }), { id: 'corf' });
}
