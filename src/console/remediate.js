// The work: when each system moves, what is done there, how it is done, and the same work by
// algorithm for whoever plans that way.

import { WORK } from '../plan.js';
import { WAVES } from '../roadmap.js';
import { gantt, phaseLegend } from '../gantt.js';
import { opened } from '../text.js';
import { button, cased, code, e, joined, nameOfGoal, names, note, plainGoal, quiet, section, system as whole, systems as named, table, tabs, tongue, whatIs } from './parts.js';
import { risk } from './discover.js';

const TABS = ['timeline', 'tasks', 'how', 'waves'];

export function planHeadline(plan) {
  const { plan: text, when } = tongue;
  const late = plan.systems.filter((system) => system.late).length;
  return plan.packages.length
    ? text.plan.headline(when(plan.end), text.count.teams(plan.teams), late ? text.count.systems(late) : '', plan.systems.some((system) => system.due))
    : text.plan.nothing;
}

export function remediateView(model, state, tab = 'timeline', goal = '') {
  const { ui, plan: text, put, when } = tongue;
  const own = ui.remediate;
  const { plan } = model;
  const current = TABS.includes(tab) ? tab : 'timeline';
  const late = plan.systems.filter((system) => system.late).sort((a, b) => b.late - a.late)[0];
  const waited = (cause, waits) => text.waits[cause](text.count.months(waits[cause] || 0));
  const told = [
    late ? tongue.fill((name) => text.plan.worst(name, text.count.months(late.late), waited(late.cause, late.waits)), names([late.name])) : '',
    plan.unread.length ? tongue.fill((list) => text.plan.unread(list), names(plan.unread)) : ''
  ];
  const lead = joined(...told);
  const stepper = plan.packages.length ? `<div class="stepper" role="group" aria-label="${e(own.teams)}"><span>${e(own.teams)}</span>${button('', { act: 'teams', with: { by: -1 }, mark: 'minus', title: own.fewer, disabled: plan.teams <= 1 })}<output id="teams">${plan.teams}</output>${button('', { act: 'teams', with: { by: 1 }, mark: 'plus', title: own.more, disabled: plan.teams >= 20 })}</div>` : '';
  const tasks = plan.packages.length;
  return `<header class="view-head"><div><h1 tabindex="-1">${put(planHeadline(plan))}</h1>${lead ? `<p class="lead">${lead}</p>` : `<p class="lead">${e(own.starts)} ${e(when(plan.start))}</p>`}</div>${stepper}</header>
${tabs('remediate', TABS.map((id) => ({ id, label: own.tab[id], count: id === 'tasks' ? tasks : undefined })), current)}
${current === 'timeline' ? timeline(model) : current === 'tasks' ? tasksView(model, goal) : current === 'how' ? how(model) : waves(model)}`;
}

function timeline({ plan }) {
  const { ui, plan: text, put, when, own: name, words } = tongue;
  const own = ui.remediate;
  if (!plan.packages.length && !plan.exceptions.length) return `<p class="empty">${e(own.none)}</p>`;
  const kinds = WORK.filter((kind) => plan.packages.some((item) => item.kind === kind));
  const { col } = text.plan;
  const systems = table([
    { head: col.system, wide: '24%', phone: 'line' }, { head: col.end, wide: '19%', phone: 'named' }, { head: col.due, wide: '19%', phone: 'named' }, { head: col.safe, wide: '19%', phone: 'named' }, { head: col.held, phone: 'named' }
  ], plan.systems.map((system) => [
    `<strong>${whole(system.name)}</strong>`,
    system.unread ? quiet(cased(text.plan.notRead)) : system.blocked ? `<strong class="bad">${cased(text.plan.cannot)}</strong>` : system.end ? e(when(system.end)) : cased(text.plan.none),
    system.due ? e(when(system.due)) : quiet(cased(text.plan.notSet)), system.protectedFrom ? e(when(system.protectedFrom)) : '',
    system.unread || system.blocked || !system.due ? '' : system.late ? `<strong class="bad">${put(text.plan.later(text.count.months(system.late)))}</strong>` : `<span class="good">${cased(text.plan.onTime)}</span>`
  ]), { name: 'against' });
  const teams = plan.options.length > 1 ? section(put(text.plan.teams), '', table([
    { head: col.teams, wide: '30%' }, { head: col.end, wide: '35%', phone: 'named' }, { head: col.late, phone: 'named' }
  ], plan.options.map((row) => [row.now ? `<strong>${put(text.count.teams(row.teams))}</strong>` : put(text.count.teams(row.teams)), e(when(row.end)), String(row.late)]), { name: 'teams' }), { id: 'teams-table' }) : '';
  const stuck = plan.exceptions.length ? section(put(text.plan.stuck), put(text.plan.stuckText), table([
    { head: col.system, wide: '24%', phone: 'line' }, { head: col.reason, wide: '38%', phone: 'line' }, { head: col.open, phone: 'line named' }
  ], [...new Set(plan.exceptions.map((item) => item.system))].map((one) => {
    const mine = plan.exceptions.filter((item) => item.system === one);
    return [`<strong>${whole(one)}</strong>`, name(mine[0].reason), mine.flatMap((item) => item.items.slice(0, 4).map((it) => tongue.say(it.name))).join(words.comma)];
  }), { name: 'cannot' }), { id: 'cannot' }) : '';
  return `<p class="section-text">${e(own.legend)}</p>${phaseLegend(kinds, text)}${plan.packages.length ? gantt(plan, text, { isolate: name, when }) : ''}
${section(put(text.plan.systems), put(text.plan.protectedText), systems, { id: 'systems' })}${teams}${stuck}<p class="help">${put(text.plan.method)}</p>`;
}

// What changes in one step
function changes(item) {
  const { plan: text, put, say } = tongue;
  if (item.kind === 'find') return item.items.map((one) => put(opened(one.owner ? text.owner : text.gap[one.gap.kind](one.gap.detail)))).join('<br>');
  const shown = item.items.slice(0, 4).map((one) => `<span class="change"><strong>${say(one.name)}</strong>${one.to ? ` <span class="to">${e(text.to)}</span> ${say(one.to)}` : ''}</span>`).join('');
  return shown + (item.items.length > 4 ? note(`+${item.items.length - 4}`) : '');
}

function tasksView({ plan, result }, chosen) {
  const { ui, plan: text, put, short, words } = tongue;
  const own = ui.remediate;
  const { col } = text.plan;
  const serves = new Map(plan.packages.map((item) => [item.id, new Set()]));
  const loose = new Set();
  for (const one of result.violations) {
    const id = `${one.system}|${one.work}`;
    if (!serves.has(id)) continue;
    for (const goal of one.goals) serves.get(id).add(goal);
    if (!one.goals.length) loose.add(id);
  }
  const byId = new Map(result.goals.map((goal) => [goal.id, goal]));
  const list = plan.packages.filter((item) => !chosen || (chosen === 'none' ? loose.has(item.id) : serves.get(item.id).has(chosen)));
  const options = [['', own.allGoals], ...result.goals.map((goal) => [goal.id, plainGoal(goal)]), ...(result.loose ? [['none', own.noGoalFilter]] : [])];
  // The year once, when both months are in it
  const span = (item) => {
    if (item.start === item.end) return `<span class="nb">${e(short(item.start))}</span>`;
    const from = item.start.slice(0, 4) === item.end.slice(0, 4) ? short(item.start).replace(/\s*\d{4}$/, '') : short(item.start);
    return `<span class="nb">${e(from)}</span> <span class="nb"><span class="to">${e(text.to)}</span> ${e(short(item.end))}</span>`;
  };
  const decisions = result.violations.filter((one) => !one.work && (!chosen || (chosen === 'none' ? !one.goals.length : one.goals.includes(chosen))));
  return `<div class="filters">${result.goals.length ? `<label class="field inline"><span>${e(own.goal)}</span><select id="task-goal" data-on="task-goal">${options.map(([id, name]) => `<option value="${e(id)}"${id === chosen ? ' selected' : ''}>${e(name)}</option>`).join('')}</select></label>` : ''}${button(own.csv, { act: 'csv', mark: 'save' })}</div>
${table([
    { head: col.when, wide: '14.5%', phone: 'line' }, { head: col.system, wide: '16.5%', phone: 'line' }, { head: col.step, wide: '13.5%', phone: 'line' }, { head: col.change, phone: 'line' }, { head: own.serves, wide: '17.5%', phone: 'line named' }, { head: col.wait, wide: '12.5%', phone: 'line named' }
  ], list.map((item) => [
    span(item), `<strong>${whole(item.system)}</strong>`, put(text.work[item.kind]), changes(item),
    serves.get(item.id).size ? [...serves.get(item.id)].map((id) => nameOfGoal(byId.get(id))).join('<br>') : quiet(cased(words.page.noGoal)), item.cause === 'work' ? '' : put(opened(text.waits[item.cause](text.count.months(item.waits[item.cause]))))
  ]), { name: 'tasks', empty: decisions.length ? '' : own.nothingOpen })}
${decisions.length ? section(cased(words.page.decision), '', `<ul class="resolved">${decisions.map((one) => `<li><strong>${whole(one.system)}</strong> ${whatIs(one)}${note(put(words.policy[one.policy][2]))}</li>`).join('')}</ul>`, { id: 'decisions' }) : ''}`;
}

function how({ plan }) {
  const { ui, plan: text, put } = tongue;
  const recipes = new Map();
  for (const item of plan.packages) {
    for (const step of item.steps) {
      const id = `${step.key}|${step.code}`;
      const known = recipes.get(id) || { ...step, kind: item.kind, systems: new Set() };
      known.check = known.check || step.check;
      known.systems.add(item.system);
      recipes.set(id, known);
    }
  }
  const parts = WORK.map((kind) => {
    const list = [...recipes.values()].filter((step) => step.kind === kind);
    if (!list.length) return '';
    return section(put(text.work[kind]), '', `<div class="recipes">${list.map((step) => `<details class="fold"><summary>${put(text.recipe[step.key][0])}<span class="quiet">${named([...step.systems])}</span></summary><p>${put(text.recipe[step.key][1])}</p>${step.code ? code(step.code) : ''}${step.check ? `<p class="help">${e(text.plan.check)}</p>${code(step.check)}` : ''}</details>`).join('')}</div>`);
  }).join('');
  return parts || `<p class="empty">${e(ui.remediate.none)}</p>`;
}

function waves({ roadmap }) {
  const { ui, report, say, put } = tongue;
  return `<p class="section-text">${put(ui.remediate.waves)}</p>${roadmap.waves.map((wave) => section(
    `${e(report.wave)} ${wave.id}: ${say(WAVES[wave.id].name)} <small>${say(WAVES[wave.id].window)}</small>`, say(WAVES[wave.id].goal),
    table([
      { head: report.colAsset, wide: '30%', phone: 'line' }, { head: report.colTarget, phone: 'line named' }, { head: report.colRisk, wide: '14%', phone: 'named' }, { head: report.colUses, wide: '14%', phone: 'named' }
    ], wave.items.map((item) => [`<strong>${say(item.from)}</strong>`, tongue.tell(item.to || ''), risk(item.risk), String(item.occurrences)]), { name: 'wave', empty: report.noItems })
  )).join('')}`;
}
