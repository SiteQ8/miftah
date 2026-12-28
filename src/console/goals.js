// The first view: the goals, what they protect, and what the scan would make a goal of.
// Then one goal on its own, and the form that writes one.

import { POLICY_IDS } from '../policies.js';
import { TEMPLATES, VALUES, policiesOf } from '../goals.js';
import { goalName, goalStory, goalsHeadline } from '../goal-words.js';
import { keySvg, keyParts } from '../key.js';
import {
  askedBy, button, cased, changeTo, e, icon, joined, link, nameOfGoal, names, note, plainGoal, planned, quiet, scopeOf, section, share, stateWord, system, systems as named, table, to, tongue, whatIs
} from './parts.js';

const cuts = (goal) => goal.rows.map((row) => row.cut);
// What stands in the place of a count where there is nothing to count
const counted = (goal) => (goal.share !== null ? '' : quiet(cased(tongue.words.page[goal.state === 'empty' ? 'none' : 'notReadCell'])));

// ------------------------------------------------------------------ all goals

export function goalsView({ result, suggested, described }) {
  const { ui, words, put, when, rtl } = tongue;
  const own = ui.goals;
  const { col } = words.page;
  const some = result.goals.length > 0;
  const lead = !some ? put(own.none)
    : put(result.readings > 1 ? words.resolved(result.closed, result.total, when(result.from)) : words.firstReading(result.open));

  const list = some && table([
    { head: col.goal, wide: '136px', phone: 'line' }, { head: '', phone: 'line' }, { head: col.resolved, wide: '18%', phone: 'line' },
    { head: col.met, wide: '10.5%', phone: 'named' }, { head: col.target, wide: '12.5%', phone: 'named' }, { head: col.state, wide: '20%', phone: 'line' }
  ], result.goals.map((goal) => [
    `<a class="key-link" href="${to(`goals/${goal.id}`)}" tabindex="-1" aria-hidden="true">${keySvg(cuts(goal), { rtl })}</a>`,
    `<a class="name" href="${to(`goals/${goal.id}`)}">${nameOfGoal(goal)}</a>${note(scopeOf(goal))}`,
    counted(goal) || share(goal.closed, goal.total, goal.share),
    e(words.of(goal.met, goal.rows.length)),
    e(tongue.short(goal.target)),
    `${stateWord(goal.state)}${goal.needed ? note(put(words.rate(goal.needed, goal.pace)).replace(/ ([\d.]+)$/, '&nbsp;$1')) : ''}`
  ]), { name: 'goals' });

  const offered = suggested.length ? section(
    e(some ? own.also : own.suggested),
    put(own.suggestedText),
    table([
      { head: col.goal, phone: 'line' }, { head: col.scope, wide: '22%', phone: 'line' }, { head: col.open, wide: '9%', phone: 'named' }, { head: own.target, wide: '14%', phone: 'named' }, { head: '', wide: '210px', phone: 'line', end: true }
    ], suggested.map((goal) => [
      `<strong>${nameOfGoal(goal)}</strong>${note(put(words.template[goal.template][1]))}`,
      scopeOf(goal), String(goal.violations), e(tongue.short(goal.target)),
      `<span class="actions">${link(own.change, `goals/new/${goal.template}`, 'button plain')}${button(own.addOne, { act: 'take', with: { template: goal.template }, mark: 'plus' })}</span>`
    ]), { name: 'offered' }),
    { id: 'offered', more: some || suggested.length < 2 ? '' : button(own.addAll, { act: 'take-all', kind: 'primary' }) }
  ) : '';

  const most = Math.max(1, ...result.services.map((service) => service.exposed));
  const services = !described ? '' : section(e(words.page.services), put(result.derived ? words.page.derived : words.page.servicesText), table([
    { head: col.service, phone: 'line' }, { head: col.value, wide: '10%', phone: 'named' }, { head: col.exposed, wide: '22%', phone: 'line named' }, { head: col.open, wide: '9%', phone: 'named' }, { head: col.goals, wide: '26%', phone: 'line' }
  ], result.services.map((service) => [
    `<strong>${tongue.own(service.name)}</strong>${service.why ? note(tongue.own(service.why)) : ''}`,
    cased(words.worth[service.value]),
    exposedYears(service, most),
    String(service.open),
    service.open === 0 ? '' : service.covered ? `<a class="more" href="${to(`remediate/tasks`)}">${e(own.covered(service.covered, service.open))}</a>`
      : button(own.set, { act: 'new-for', with: { service: service.name }, mark: 'plus' })
  ]), { name: 'services' }), { id: 'services' });

  const loose = some && result.loose ? `<p class="aside-line">${put(own.looseText(words.count.violations(result.loose)))} <a class="more" href="${to('remediate/tasks/none')}">${e(own.see)}</a></p>` : '';
  const head = `<header class="view-head"><div><h1 tabindex="-1">${put(goalsHeadline(result, words))}</h1><p class="lead">${lead}</p></div>${link(own.add, 'goals/new', some ? 'button primary' : 'button')}</header>`;
  return some ? `${head}${list}${loose}${services}${offered}` : `${head}${offered}${services}`;
}

// The years that the data of a service stays exposed, as a length and as a number
export function exposedYears({ exposed, unread, systems }, most) {
  const { words } = tongue;
  if (unread && unread.length && unread.length === systems.length) return quiet(cased(words.page.notReadCell));
  if (!(exposed > 0)) return quiet(cased(words.page.notExposed));
  return `<span class="years"><i style="width:${Math.round((exposed / most) * 100)}%"></i><bdi dir="ltr">${exposed}</bdi></span>`;
}

// ------------------------------------------------------------------- one goal

const FEW = 12;

export function goalView({ result }, { id, all = false, policy = '' }) {
  const goal = result.goals.find((one) => one.id === id);
  if (!goal) return null;
  const { ui, words, put, when, rtl, short } = tongue;
  const own = ui.goal;
  const { col } = words.page;
  const story = goalStory(goal, words, { when, names });
  const facts = [
    [own.facts.target, e(when(goal.target))],
    [own.facts.resolved, counted(goal) || e(words.of(goal.closed, goal.total))],
    goal.needed ? [own.facts.pace, put(words.rate(goal.needed, goal.pace))] : null,
    [own.facts.owner, goal.owner ? tongue.own(goal.owner) : quiet(e(own.noOwner))],
    [own.facts.from, e(when(goal.from))],
    [own.facts.systems, goal.systems.length ? named(goal.systems) : quiet(cased(words.page.none))]
  ].filter(Boolean);

  const listed = goal.violations.filter((one) => !policy || one.policy === policy);
  const shown = all ? listed : listed.slice(0, FEW);
  const open = goal.violations.length ? table([
    { head: own.system, wide: '17%', phone: 'line' }, { head: col.what, wide: '26%', phone: 'line' }, { head: col.to, phone: 'line named' }, { head: col.when, wide: '13%', phone: 'named' }, { head: '', wide: '104px', end: true }
  ], shown.map((one) => [
    `<strong>${system(one.system)}</strong>`,
    `${whatIs(one)}${note(one.carried ? e(own.carried) : `${put(words.policy[one.policy][1])}${one.places.length ? `${words.comma}<bdi dir="ltr">${e(one.places[0].slice(one.system.length + 1) || one.places[0])}</bdi>${one.uses > 1 ? ` +${one.uses - 1}` : ''}` : ''}`)}`,
    changeTo(one), planned(one),
    button(own.asideButton, { act: 'aside', kind: 'plain', with: { policy: one.policy, system: one.system, item: one.item } })
  ]), { name: 'open' }) : `<p class="empty">${e(own.done)}</p>`;
  const choices = goal.rows.filter((row) => row.open);
  const filter = goal.violations.length > FEW && choices.length > 1 ? `<label class="field inline"><span>${e(own.filter)}</span><select id="goal-policy" data-on="goal-policy"><option value="">${e(own.all)}</option>${choices.map((row) => `<option value="${row.id}"${row.id === policy ? ' selected' : ''}>${e(words.policy[row.id][1])} ${row.open}</option>`).join('')}</select></label>` : '';

  const resolved = goal.resolved.length ? `<details class="fold"><summary>${e(own.resolved)} <span class="count">${goal.resolved.length}</span></summary><ul class="resolved">${goal.resolved.map((one) => `<li><strong>${system(one.system)}</strong> ${whatIs(one)} ${quiet(put(words.policy[one.policy][1]))}</li>`).join('')}</ul></details>` : '';
  const aside = goal.exceptions.length ? `<details class="fold"><summary>${e(own.aside)} <span class="count">${goal.exceptions.length}</span></summary><ul class="resolved">${goal.exceptions.map((one) => `<li><strong>${system(one.system)}</strong> ${whatIs(one)} ${quiet(e(own.asideUntil(when(one.until))))}${note(tongue.own(one.reason))}</li>`).join('')}</ul></details>` : '';

  return `<p class="crumb"><a href="${to('goals')}">${icon('back', 18)}<span>${e(ui.goals.back)}</span></a></p>
<header class="view-head"><div><h1 tabindex="-1">${nameOfGoal(goal)}</h1><p class="lead">${scopeOf(goal)}</p></div>
<div class="actions">${link(ui.goals.edit, `goals/${goal.id}/edit`, 'button')}${button(ui.goals.remove, { act: 'remove-goal', kind: 'plain', with: { goal: goal.id } })}</div></header>
<p class="story">${stateWord(goal.state)}${rtl ? ': ' : '. '}${joined(...story)}</p>
${bigKey(goal, rtl)}
<div class="beside">
  <section class="chart-block"><h2>${e(own.chart)}</h2>${goal.points.length > 1 ? `<p class="section-text">${put(own.chartText)}</p><div class="chart" data-chart="burn" data-goal="${e(goal.id)}"></div>` : `<p class="empty">${e(own.noChart)}</p>`}</section>
  <dl class="facts">${facts.map(([name, value]) => `<div><dt>${e(name)}</dt><dd>${value}</dd></div>`).join('')}</dl>
</div>
${section(e(own.openTitle), '', `${open}${listed.length > shown.length ? `<p>${button(own.more(listed.length - shown.length), { act: 'all-open', id: 'all-open' })}</p>` : ''}`, { id: 'open', more: filter })}
${resolved}${aside}
${section(e(own.policies), '', table([
    { head: col.policy, phone: 'line' }, { head: col.resolved, wide: '22%', phone: 'line' }, { head: col.open, wide: '9%', phone: 'named' }, { head: col.asks, wide: '30%', phone: 'line named' }
  ], goal.rows.map((row) => [
    `<strong>${put(words.policy[row.id][0])}</strong>`,
    row.first + row.found ? share(row.closed, row.first + row.found, row.share) : row.met ? `<span class="good">${cased(row.applies ? words.page.yes : ui.govern.nothing)}</span>` : quiet(`${cased(words.page.notReadCell)}: ${names(row.unknown)}`),
    String(row.open), askedBy(row.id)
  ]), { name: 'policies' }), { id: 'policies' })}`;
}

// The key of one goal, wide enough for each cut to carry the name of its policy
function bigKey(goal, rtl) {
  const { ui, words, put } = tongue;
  const size = { width: 1000, height: 128 };
  const { centres, step } = keyParts(goal.rows.length, size);
  const side = rtl ? 'right' : 'left';
  const labels = goal.rows.map((row, index) => {
    const total = row.first + row.found;
    const state = row.met && !row.applies ? `<span>${cased(ui.govern.nothing)}</span>` : row.met ? `<span class="good">${total ? e(words.of(row.closed, total)) : cased(words.page.yes)}</span>` : `<span>${total ? e(words.of(row.closed, total)) : cased(words.page.notReadCell)}</span>`;
    return `<li style="${side}:${(centres[index] / size.width) * 100}%;width:${(step / size.width) * 100}%"><strong>${put(words.policy[row.id][1])}</strong>${state}</li>`;
  }).join('');
  return `<figure class="big-key">${keySvg(cuts(goal), { ...size, rtl, label: e(`${words.page.col.met}: ${words.of(goal.met, goal.rows.length)}`) })}<ul>${labels}</ul></figure>`;
}

// ------------------------------------------------------------------- the form

const select = (id, options, chosen, label = '') => `<select id="${id}" data-on="draft"${label ? ` aria-label="${e(label)}"` : ''}>${options.map(([value, words]) => `<option value="${e(value)}"${String(value) === String(chosen) ? ' selected' : ''}>${e(words)}</option>`).join('')}</select>`;
const check = (name, value, words, on, more = '') => `<label class="check"><input type="checkbox" name="${name}" value="${e(value)}" data-on="draft"${on ? ' checked' : ''}><span>${words}${more}</span></label>`;
const radio = (name, value, words, on, more = '') => `<label class="check"><input type="radio" name="${name}" value="${e(value)}" data-on="draft"${on ? ' checked' : ''}><span>${words}${more}</span></label>`;

// How a scope is told in the form: all of them, by name, or by a rule
export const kindOfScope = (scope = {}) => (scope.services ? 'services' : scope.systems ? 'systems' : Object.keys(scope).length ? 'rule' : 'all');

export function formView({ result, services, systems, count }, draft) {
  const { ui, words, put } = tongue;
  const own = ui.form;
  const { scope } = draft;
  const kind = draft.kind || kindOfScope(scope);
  const stages = [...new Set(TEMPLATES.map((template) => template.stage))];
  const chosen = new Set(draft.policies || policiesOf(draft));

  const what = stages.map((stage) => `<fieldset class="group"><legend>${e(words.stage[stage])}</legend>${TEMPLATES.filter((template) => template.stage === stage).map((template) => {
    const open = count(template.policies, scope, template.level);
    return radio('template', template.id, `<strong>${put(words.template[template.id][0])}</strong>`, draft.template === template.id, `<small>${put(words.template[template.id][1])}</small><em>${e(ui.goals.open(open))}</em>`);
  }).join('')}</fieldset>`).join('');

  const rule = `<div class="rule">
${field(own.value, select('scope-value', [['', own.anyValue], ['high', own.high], ['high medium', own.highMedium]], (scope.value || []).join(' ')))}
${field(own.reach, select('scope-exposure', [['', own.anyReach], ...Object.entries(ui.assess.reach)], (scope.exposure || [])[0] || ''))}
${field(own.secret, select('scope-shelf', [['', own.anySecret], ...[5, 7, 10, 15, 20, 25].concat(scope.shelfLife && ![5, 7, 10, 15, 20, 25].includes(scope.shelfLife) ? [scope.shelfLife] : []).sort((a, b) => a - b).map((years) => [years, words.count.years(years)])], scope.shelfLife ?? ''))}
<div class="checks">${check('scope-critical', '1', e(own.critical), scope.critical)}${check('scope-supplier', '1', e(own.supplier), scope.supplier)}</div>
</div>`;
  const picks = (name, list, on) => `<div class="checks">${list.map((one) => check(name, one.name, tongue.own(one.name), (on || []).includes(one.name), one.value ? `<small>${e(words.value[one.value])}</small>` : '')).join('')}</div>`;
  const named = services.some((service) => !service.derived);
  const where = `<div class="checks">${radio('kind', 'all', e(own.all), kind === 'all')}${named ? radio('kind', 'services', e(own.services), kind === 'services') : ''}${kind === 'services' ? picks('scope-services', [...services].sort((a, b) => VALUES.indexOf(a.value) - VALUES.indexOf(b.value)), scope.services) : ''}${radio('kind', 'systems', e(own.systems), kind === 'systems')}${kind === 'systems' ? picks('scope-systems', systems, scope.systems) : ''}${radio('kind', 'rule', e(own.rule), kind === 'rule')}${kind === 'rule' ? rule : ''}</div>`;

  const [year, month] = draft.target.split('-');
  const now = Number(result.at.slice(0, 4));
  const monthName = new Intl.DateTimeFormat(tongue.lang === 'ar' ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { month: 'long', timeZone: 'UTC' });
  const when = `<div class="date">${select('target-month', Array.from({ length: 12 }, (_, index) => [String(index + 1).padStart(2, '0'), monthName.format(new Date(Date.UTC(2026, index, 1)))]), month, own.month)}${select('target-year', Array.from({ length: 15 }, (_, index) => [now + index, now + index]), year, own.year)}</div>`;

  return `<p class="crumb"><a href="${to(draft.id ? `goals/${draft.id}` : 'goals')}">${icon('back', 18)}<span>${e(draft.id ? plainGoal(draft) : ui.goals.back)}</span></a></p>
<header class="view-head"><div><h1 tabindex="-1">${e(draft.id ? own.editTitle : own.newTitle)}</h1></div></header>
<form class="goal-form" data-form="goal" novalidate>
  <div class="steps">
    <section><h2>${e(own.what)}</h2>${what}
      <details class="fold"${draft.policies ? ' open' : ''}><summary>${e(own.policies)} <span class="count">${chosen.size}</span></summary><div class="checks two">${POLICY_IDS.map((id) => check('policy', id, put(words.policy[id][0]), chosen.has(id))).join('')}</div></details>
      ${chosen.has('ncs2') ? field(own.level, select('draft-level', [['moderate', tongue.report.level.moderate], ['advanced', tongue.report.level.advanced]], draft.level)) : ''}
    </section>
    <section><h2>${e(own.where)}</h2>${where}</section>
    <section><h2>${e(own.when)}</h2>${when}<div data-region="reach"></div></section>
    <section><h2>${e(own.who)}</h2>
      ${field(own.facts || ui.goal.facts.owner, `<input type="text" id="goal-owner" data-on="draft" value="${e(draft.owner || '')}" placeholder="${e(own.ownerHelp)}" list="owners" autocomplete="off">`)}
      <datalist id="owners">${[...new Set([...services.map((one) => one.owner), ...systems.map((one) => one.owner)].filter(Boolean))].map((name) => `<option value="${e(tongue.told(name))}">`).join('')}</datalist>
      ${field(own.name, `<input type="text" id="goal-name" data-on="draft" value="${e(draft.name || '')}" placeholder="${e(goalName({ template: draft.template }, words))}" autocomplete="off">`, own.nameHelp)}
    </section>
  </div>
  <aside class="preview" data-region="preview"></aside>
</form>`;
}

const field = (label, control, help = '') => `<label class="field"><span>${e(label)}</span>${control}${help ? `<small>${e(help)}</small>` : ''}</label>`;

// What the plan says about the date in the form
export function reachRegion({ reach, teams, target, needed }) {
  const { ui, words, when } = tongue;
  const own = ui.form;
  if (!needed) return '';
  if (!reach) return `<p class="help">${e(own.planNone)}</p>`;
  return `<p class="help">${e(own.planSays(when(reach), tongue.plan.count.teams(teams)))} ${reach !== target ? button(own.use(when(reach)), { act: 'use-reach', kind: 'plain', with: { month: reach } }) : ''}</p>${reach > target ? `<p class="help warn">${e(own.planLate)}</p>` : ''}`;
}

export function previewRegion({ goal, draft }) {
  const { ui, words, put, rtl } = tongue;
  const own = ui.form;
  const rows = goal ? goal.rows : [];
  const systems = goal ? goal.systems : [];
  const open = new Map();
  for (const one of goal ? goal.violations : []) open.set(one.system, (open.get(one.system) || 0) + 1);
  const ranked = [...systems].sort((a, b) => (open.get(b) || 0) - (open.get(a) || 0));
  const problem = !rows.length ? own.noPolicy : !systems.length ? own.noSystem : '';
  return `<h2>${e(own.preview)}</h2>
${rows.length ? keySvg(cuts(goal), { width: 300, height: 62, rtl }) : ''}
<p class="preview-count" role="status">${problem ? `<span class="warn">${e(problem)}</span>` : goal.violations.length ? put(own.counts(words.count.violations(goal.violations.length), tongue.lang === 'ar' ? open.size : words.count.systems(open.size))) : e(own.nothing)}</p>
${systems.length ? `<ul class="covered">${ranked.slice(0, 7).map((name) => `<li><span>${system(name)}</span><b>${open.get(name) || 0}</b></li>`).join('')}${ranked.length > 7 ? `<li class="quiet"><span>${put(own.others(ranked.length - 7))}</span></li>` : ''}</ul>` : ''}
<div class="actions">${button(draft.id ? own.save : own.submit, { type: 'submit', kind: 'primary', disabled: Boolean(problem) })}<a class="button plain" href="${to(draft.id ? `goals/${draft.id}` : 'goals')}">${e(own.cancel)}</a></div>`;
}
