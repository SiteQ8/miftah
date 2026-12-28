// The console: one page that reads a scan, its history and its goals, and works all of it out
// again in the browser each time something changes. It runs the modules of the command line,
// so the two cannot say different things, and nothing leaves the tab.

import { asEstate, buildPlan, toMonth } from '../plan.js';
import { summariseEstate } from '../summary.js';
import { inventory } from '../inventory.js';
import { DEFAULT_PROFILE, moscaDeficit, scoreEstate } from '../risk.js';
import { buildRoadmap } from '../roadmap.js';
import { checkPolicies } from '../policies.js';
import { GOAL_FILE_KEYS, TEMPLATE, freeId, goalToFile, measureGoals, policiesOf, reachOf, readGoals, suggestGoals, systemsIn } from '../goals.js';
import { historyText, readHistory, record } from '../history.js';
import { isBehind } from '../goal-words.js';
import { planToCsv } from '../csv.js';
import { keySvg } from '../key.js';
import { button, e, icon, nameOfGoal, speakIn, to, tongue, whatIs } from './parts.js';
import { formView, goalView, goalsView, kindOfScope, previewRegion, reachRegion } from './goals.js';
import { discoverView, foundRegion } from './discover.js';
import { assessTitle, assessView, exposedRegion, readingRegion } from './assess.js';
import { remediateView } from './remediate.js';
import { governView } from './govern.js';
import { burn, horizon, trend } from './charts.js';

const PAGES = ['goals', 'discover', 'assess', 'remediate', 'govern'];
const PROFILE = ['shelfLife', 'migrationYears', 'crqcYear', 'exposure'];
const nothing = () => ({ services: [], goals: [], exceptions: [], policiesOff: [] });

const state = {
  lang: 'en', scan: null, sample: false, names: null, now: null,
  profile: Object.fromEntries(PROFILE.map((key) => [key, DEFAULT_PROFILE[key]])),
  level: 'moderate', teams: null, filter: '', system: '',
  strategy: nothing(), history: null, changed: false,
  draft: null, all: false, policy: ''
};
let model = null;
let route = { page: 'goals', rest: [] };
let sample = null;
// A history or goals that were opened before their scan
let waiting = {};

const at = (id) => document.getElementById(id);
const copy = (value) => JSON.parse(JSON.stringify(value));

// ------------------------------------------------------------------ the numbers

function compute() {
  const { scan, now } = state;
  const estate = asEstate(scan);
  const profile = { ...DEFAULT_PROFILE, ...state.profile };
  const wanted = state.strategy.goals.some((goal) => policiesOf(goal).includes('ncs2'));
  const level = wanted || (scan.standard && scan.standard.level) ? state.level : null;
  const summary = summariseEstate(estate, profile, now);
  const plan = buildPlan(estate, { profile, level, now, plan: state.teams ? { teams: state.teams } : {} });
  const checks = checkPolicies(estate, { profile, level, now, summary });
  const shared = { profile, level, now, summary, checks, plan };
  const systems = new Map(estate.estate.systems.map((system) => [system.name, system]));
  const assets = (name) => (name ? inventory(estate.findings.filter((finding) => finding.system === name)) : scan.assets);
  let judged = null;

  model = {
    ...shared,
    scan,
    estate,
    described: Boolean(scan.estate && (scan.estate.organisation || scan.estate.systems.length > 1)),
    result: measureGoals(estate, { ...shared, history: state.history || undefined, ...state.strategy }),
    suggested: suggestGoals(estate, { ...shared, ...state.strategy }),
    mosca: moscaDeficit(profile, now),
    roadmap: buildRoadmap(scan, profile, now, level),
    assets,
    risk(name) {
      const own = systems.get(name) || {};
      const numbers = { ...profile };
      for (const key of ['shelfLife', 'migrationYears', 'exposure']) if (own[key] !== undefined) numbers[key] = own[key];
      return scoreEstate(assets(name), numbers, now);
    },
    what: whatIs,
    // What is open under these policies in these systems, before any goal says so
    open(policies, scope) {
      const inside = new Set(systemsIn(scope, summary.systems, model.result.services).map((system) => system.name));
      const off = new Set(state.strategy.policiesOff);
      if (policies.includes('ncs2') && !level && !judged) judged = checkPolicies(estate, { profile, level: state.level, now, summary });
      const from = (id) => (id === 'ncs2' && !level ? judged : checks);
      return policies.filter((id) => !off.has(id)).flatMap((id) => from(id).filter((system) => inside.has(system.name)).flatMap((system) => system.cells[id].violations));
    }
  };
  state.estate = model.risk('');
  tongue.single = !model.described;
  return model;
}

// --------------------------------------------------------------------- the page

function readAddress() {
  let hash = window.location.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch { /* not an address of ours, so the first view opens */ }
  let lang = tongue.home;
  const spoken = hash.match(/^(ar|en)(?:\/|$)/);
  if (spoken) {
    [, lang] = spoken;
    hash = hash.slice(spoken[0].length);
  }
  const [page, ...rest] = hash.split('/');
  return { lang, page: PAGES.includes(page) ? page : 'goals', rest: PAGES.includes(page) ? rest : [] };
}

function view() {
  const { page, rest } = route;
  if (page === 'goals') {
    const [id, more] = rest;
    if (id === 'new' || more === 'edit') {
      startDraft(id === 'new' ? { template: more } : { goal: id });
      if (state.draft) return formView(formParts(), state.draft);
    }
    if (id && id !== 'new') return goalView(model, { id, all: state.all, policy: state.policy }) || goalsView(model);
    return goalsView(model);
  }
  if (page === 'discover') return discoverView(model, state, rest[0]);
  if (page === 'assess') return assessView(model, state, rest[0]);
  if (page === 'remediate') return remediateView(model, state, rest[0], rest[1]);
  return governView(model, state, rest[0]);
}

function startView() {
  const own = tongue.ui.start;
  const way = ([label, command]) => `<li><span>${e(label)}</span>${command}</li>`;
  return `<section class="start" id="empty">${keySvg([0, 0, 0, 0], { width: 380, height: 76, rtl: tongue.rtl })}<h1 tabindex="-1">${e(own.title)}</h1><p class="lead">${own.textHtml}</p>
<ul class="ways">${way(own.oneHtml)}${way(own.allHtml)}</ul>
<div class="actions">${button(own.choose, { act: 'open', kind: 'primary', id: 'choose', mark: 'open' })}${button(own.sample, { act: 'sample', id: 'sample' })}</div>
<p class="help">${e(own.thenText)}</p>
<details class="fold"><summary>${e(own.paste)}</summary><textarea id="paste" rows="5" dir="ltr" spellcheck="false" aria-label="${e(own.paste)}" placeholder='{"target":"...","findings":[],"assets":[]}'></textarea>${button(own.read, { act: 'parse', id: 'parse' })}</details></section>`;
}

function drawFrame() {
  const { ui } = tongue;
  const { page, rest } = route;
  const nav = (kind) => PAGES.map((name) => `<a class="${kind}" href="${to(name)}"${page === name ? ' aria-current="page"' : ''}>${icon(name)}<span>${e(ui.nav[name])}</span></a>`);
  const goals = model ? model.result.goals : [];
  const own = goals.length ? `<ul class="rail-goals">${goals.map((goal) => `<li><a href="${to(`goals/${goal.id}`)}"${page === 'goals' && rest[0] === goal.id ? ' aria-current="page"' : ''}><span>${nameOfGoal(goal)}</span><b class="${isBehind(goal) ? 'behind' : ''}" title="${e(tongue.words.state[goal.state])}">${goal.share === null ? '?' : `${goal.share}%`}</b></a></li>`).join('')}</ul>` : '';
  const [first, ...others] = nav('rail-link');
  at('sections').setAttribute('aria-label', ui.menu);
  at('sections').innerHTML = `${first}${own}${others.join('')}`;
  at('dock').setAttribute('aria-label', ui.menu);
  at('dock').innerHTML = nav('dock-link').join('');
  at('skip').textContent = ui.skip;

  const about = model ? `<p class="about"><strong>${model.result.organisation ? tongue.own(model.result.organisation) : model.described ? '' : tongue.isolate(model.estate.estate.systems[0].name)}</strong> <span>${e(ui.scanned(tongue.day(model.result.at)))}</span></p>` : '<p class="about"></p>';
  const save = model ? `<details class="menu" id="save"><summary class="button">${icon('save', 18)}<span>${e(ui.save)}</span></summary><div>${button(ui.saveGoals, { act: 'save-goals', kind: 'plain', id: 'save-goals' })}${button(ui.saveAll, { act: 'save-all', kind: 'plain', id: 'download' })}${button(ui.saveHistory, { act: 'save-history', kind: 'plain', id: 'save-history' })}</div></details>` : '';
  at('top').innerHTML = `${about}<div class="actions">${button(ui.other, { act: 'language', kind: 'plain', id: 'language' }).replace('<span>', `<span lang="${ui.otherLang}">`)}${button(ui.open, { act: 'open', id: 'load', mark: 'open' })}${save}</div>`;
  at('foot').innerHTML = `${e(ui.local)} <bdi dir="ltr">Miftah ${e(window.MIFTAH_VERSION || '')}</bdi>`;
  const [label, demo] = ui.demo.split(': ');
  at('demo').innerHTML = `<strong>${e(label)}:</strong> ${e(demo)}`;
  at('demo').hidden = !state.sample;
}

// Draws the view again and puts the person back where they were in it.
function paint({ moved = false } = {}) {
  const main = at('main');
  const active = document.activeElement;
  const mark = active && main.contains(active) ? (active.id ? `#${active.id}` : active.name ? `[name="${active.name}"][value="${active.value}"]` : '') : '';
  const caret = active && typeof active.selectionStart === 'number' && active.type !== 'range' ? active.selectionStart : null;
  if (state.scan) compute();
  drawFrame();
  main.innerHTML = state.scan ? view() : startView();
  regions();
  charts();
  tabsInView();
  document.title = `${tongue.lang === 'ar' ? 'مفتاح' : 'Miftah'}: ${(main.querySelector('h1') || {}).textContent || ''}`;
  if (moved) {
    window.scrollTo(0, 0);
    const title = main.querySelector('h1');
    if (title) title.focus({ preventScroll: true });
    turnKey();
  } else if (mark) {
    const again = main.querySelector(mark);
    if (again) {
      again.focus({ preventScroll: true });
      if (caret !== null && again.setSelectionRange) try { again.setSelectionRange(caret, caret); } catch { /* a field that has no caret */ }
    }
  }
}

const region = (name) => at('main').querySelector(`[data-region="${name}"]`);
function regions() {
  if (!state.draft || !region('preview')) return;
  const { draft } = state;
  const parts = formParts();
  const violations = model.open(policiesOf(goalOfDraft(draft)), goalOfDraft(draft).scope);
  region('preview').innerHTML = previewRegion({ goal: parts.goal, draft });
  region('reach').innerHTML = reachRegion({ reach: reachOf(model.plan, violations, model.now), teams: model.plan.teams, target: draft.target, needed: violations.length });
}

function charts() {
  for (const place of document.querySelectorAll('[data-chart]')) {
    const width = Math.max(280, Math.round(place.clientWidth || 720));
    const kind = place.dataset.chart;
    if (kind === 'horizon') place.innerHTML = horizon(model.mosca, width);
    if (kind === 'trend') place.innerHTML = trend(model.result.points, width);
    if (kind === 'burn') place.innerHTML = burn(model.result.goals.find((goal) => goal.id === place.dataset.goal), width);
  }
}

// On a phone the tabs can be longer than the screen. The chosen one is brought into view, and
// the edge that hides another one fades.
function tabEdges(row) {
  const gone = Math.abs(row.scrollLeft);
  row.classList.toggle('before', gone > 2);
  row.classList.toggle('after', row.scrollWidth - row.clientWidth - gone > 2);
}
function tabsInView() {
  const row = document.querySelector('.tabs');
  if (!row) return;
  const chosen = row.querySelector('[aria-current]');
  if (chosen && row.scrollWidth > row.clientWidth) {
    const [one, all] = [chosen.getBoundingClientRect(), row.getBoundingClientRect()];
    row.scrollLeft += one.left + one.width / 2 - all.left - all.width / 2;
  }
  tabEdges(row);
}

// The key is cut once when its goal is opened, from the blank to what is done today.
function turnKey() {
  const svg = document.querySelector('.big-key svg');
  const goal = model && route.page === 'goals' && model.result.goals.find((one) => one.id === route.rest[0]);
  const still = !window.requestAnimationFrame || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!svg || !goal || still) return;
  const start = window.performance.now();
  const step = (time) => {
    const part = Math.min(1, Math.max(0, (time - start) / 420));
    const eased = 1 - (1 - part) ** 4;
    const next = document.createElement('div');
    next.innerHTML = keySvg(goal.rows.map((row) => row.cut * eased), { width: 1000, height: 128, rtl: tongue.rtl });
    const from = next.querySelector('.key-metal');
    const into = svg.querySelector('.key-metal');
    if (into && from) into.setAttribute('d', from.getAttribute('d'));
    if (part < 1 && document.contains(svg)) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}

// -------------------------------------------------------------- what is opened

function load(data, asSample = false) {
  const scan = typeof data === 'string' ? JSON.parse(data) : data;
  if (!scan || typeof scan !== 'object' || (!Array.isArray(scan.findings) && !Array.isArray(scan.assets))) throw new Error(tongue.ui.fail.notLike);
  if (!Array.isArray(scan.findings)) scan.findings = [];
  if (!Array.isArray(scan.assets)) scan.assets = inventory(scan.findings);
  const taken = new Date(scan.startedAt || NaN);
  Object.assign(state, {
    scan, sample: asSample, names: asSample && sample ? sample.names : null,
    // The sample is always looked at on its own day.
    now: asSample && !Number.isNaN(taken.getTime()) ? taken : new Date(),
    teams: null, filter: '', system: '', draft: null, all: false, policy: '', changed: false, history: asSample && sample ? sample.history : null
  });
  for (const key of PROFILE) if (scan.profile && scan.profile[key] !== undefined) state.profile[key] = scan.profile[key];
  if (scan.standard && scan.standard.level) state.level = scan.standard.level;
  state.strategy = Object.fromEntries(GOAL_FILE_KEYS.map((key) => [key, [...((scan.estate && scan.estate[key]) || [])]]));
  if (waiting.history) state.history = waiting.history;
  if (waiting.goals) takeGoals(waiting.goals.raw, waiting.goals.name);
  waiting = {};
  fail('');
  speak(state.lang);
  return scan;
}

function takeGoals(raw, name) {
  const errors = [];
  const systems = asEstate(state.scan).estate.systems;
  const own = Object.fromEntries(GOAL_FILE_KEYS.filter((key) => raw[key] !== undefined).map((key) => [key, raw[key]]));
  // Goals may name the services of the estate file.
  if (own.services === undefined) own.services = state.strategy.services;
  const read = readGoals(own, systems, errors);
  if (errors.length) throw new Error(tongue.ui.fail.goals(name, errors.join('. ')));
  state.strategy = read;
}

// Any file that the page knows: a scan, a report saved from here, goals, or a history
function open(text, name) {
  const { ui, words } = tongue;
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error(ui.fail.notScan(name, error.message));
  }
  if (data && data.kind === 'history') {
    const history = readHistory(data, name);
    if (state.scan) state.history = history;
    else waiting.history = history;
    say(ui.took.history(words.count.readings(history.readings.length)));
    if (state.scan) paint();
    return;
  }
  if (data && (data.kind === 'goals' || (Array.isArray(data.goals) && !data.scan && !data.findings && !data.systems))) {
    if (state.scan) {
      takeGoals(data, name);
      state.changed = false;
      paint();
    } else waiting.goals = { raw: data, name };
    say(ui.took.goals(words.count.goals((data.goals || []).length)));
    return;
  }
  if (data && data.scan && Array.isArray(data.scan.findings)) {
    if (data.history) waiting.history = readHistory(data.history, name);
    if (data.goals) waiting.goals = { raw: data, name };
    load(data.scan);
    for (const key of PROFILE) if (data.profile && data.profile[key] !== undefined) state.profile[key] = data.profile[key];
    paint();
    return;
  }
  try {
    load(data);
  } catch (error) {
    throw new Error(ui.fail.notScan(name, error.message));
  }
}

function fail(message) {
  const box = at('error');
  box.textContent = message;
  box.hidden = !message;
}

let quietAfter = 0;
let undo = null;
function say(message, back = null) {
  const box = at('toast');
  undo = back;
  box.innerHTML = `<span>${e(message)}</span>${back ? button(tongue.ui.goals.undo, { act: 'undo', kind: 'plain' }) : ''}`;
  box.hidden = false;
  clearTimeout(quietAfter);
  quietAfter = setTimeout(() => { box.hidden = true; }, 7000);
}

function speak(lang) {
  state.lang = lang === 'ar' ? 'ar' : 'en';
  speakIn(state.lang, state.names);
  document.documentElement.lang = state.lang;
  document.documentElement.dir = tongue.rtl ? 'rtl' : 'ltr';
  fail('');
  paint();
}

function download(name, text, type = 'application/json') {
  const place = document.createElement('a');
  place.href = URL.createObjectURL(new Blob([text], { type }));
  place.download = name;
  place.click();
  URL.revokeObjectURL(place.href);
}

// ---------------------------------------------------------------- a goal is made

const nextMonths = (count) => toMonth(model.now.getUTCFullYear() * 12 + model.now.getUTCMonth() + count);

function startDraft({ template, goal }) {
  const wanted = goal ? `goal ${goal}` : `new ${template || ''}`;
  if (state.draft && state.draft.key === wanted) return;
  if (goal) {
    const known = state.strategy.goals.find((one) => one.id === goal);
    state.draft = known ? { ...copy(known), key: wanted, level: state.level, kind: kindOfScope(known.scope), dated: true, scoped: true } : null;
    return;
  }
  const idea = model.suggested.find((one) => one.template === template) || (template ? null : model.suggested.find((one) => one.template === 'traffic') || model.suggested[0]);
  const base = idea || { template: TEMPLATE[template] ? template : 'traffic', scope: { ...TEMPLATE[TEMPLATE[template] ? template : 'traffic'].scope } };
  state.draft = { template: base.template, scope: copy(base.scope), kind: kindOfScope(base.scope), target: base.target || nextMonths(12), from: nextMonths(0), owner: '', name: '', level: state.level, key: wanted, dated: false, scoped: false };
  if (!idea) fit();
}

function goalOfDraft(draft) {
  const goal = { template: draft.template, scope: draft.scope, target: draft.target };
  for (const key of ['id', 'policies', 'from']) if (draft[key]) goal[key] = draft[key];
  for (const key of ['owner', 'name']) if (draft[key] && draft[key].trim()) goal[key] = draft[key].trim();
  return goal;
}

function formParts() {
  const { draft } = state;
  const goal = goalOfDraft(draft);
  const level = policiesOf(goal).includes('ncs2') ? draft.level : model.level;
  const judged = level !== model.level;
  const [measured] = measureGoals(model.estate, {
    profile: model.profile, level, now: model.now, summary: model.summary, plan: model.plan, checks: judged ? undefined : model.checks,
    history: state.history || undefined, ...state.strategy, goals: [{ id: 'draft', ...goal }]
  }).goals;
  return {
    result: model.result, services: model.result.services, systems: model.summary.systems, goal: measured,
    count: (policies, scope) => model.open(policies, scope).length
  };
}

// The date moves with what the goal covers until somebody sets it by hand.
function fit() {
  const { draft } = state;
  if (draft.dated) return;
  const goal = goalOfDraft(draft);
  const { by } = TEMPLATE[draft.template] || {};
  draft.target = by || reachOf(model.plan, model.open(policiesOf(goal), goal.scope), model.now) || nextMonths(12);
}

function readDraft(field) {
  const { draft } = state;
  const { id, name, value, checked } = field;
  const picked = (key) => [...document.querySelectorAll(`[name="${key}"]:checked`)].map((one) => one.value);
  if (id === 'goal-owner' || id === 'goal-name') {
    draft[id === 'goal-owner' ? 'owner' : 'name'] = value;
    return;
  }
  if (name === 'template') {
    draft.template = value;
    delete draft.policies;
    if (!draft.scoped) {
      draft.scope = copy(TEMPLATE[value].scope);
      draft.kind = kindOfScope(draft.scope);
    }
  } else if (name === 'policy') {
    const list = picked('policy');
    const same = TEMPLATE[draft.template] && JSON.stringify([...list].sort()) === JSON.stringify([...TEMPLATE[draft.template].policies].sort());
    if (same) delete draft.policies;
    else draft.policies = list;
  } else if (id === 'draft-level') draft.level = value;
  else if (id === 'target-month' || id === 'target-year') {
    draft.target = `${at('target-year').value}-${at('target-month').value}`;
    draft.dated = true;
  } else {
    draft.scoped = true;
    if (name === 'kind') {
      draft.kind = value;
      draft.scope = value === 'services' ? { services: [] } : value === 'systems' ? { systems: [] } : value === 'rule' ? { value: ['high'] } : {};
    } else if (name === 'scope-services') draft.scope = { services: picked(name) };
    else if (name === 'scope-systems') draft.scope = { systems: picked(name) };
    else {
      const worth = at('scope-value').value;
      const reach = at('scope-exposure').value;
      const years = at('scope-shelf').value;
      draft.scope = {
        ...(worth ? { value: worth.split(' ') } : {}), ...(reach ? { exposure: [reach] } : {}), ...(years ? { shelfLife: Number(years) } : {}),
        ...(picked('scope-critical').length ? { critical: true } : {}), ...(picked('scope-supplier').length ? { supplier: true } : {})
      };
    }
    if (checked === undefined) return;
  }
  fit();
  paint();
}

function saveDraft() {
  const { draft, strategy } = state;
  const goal = goalOfDraft(draft);
  if (policiesOf(goal).includes('ncs2')) state.level = draft.level;
  const index = strategy.goals.findIndex((one) => one.id === draft.id);
  if (index >= 0) strategy.goals[index] = goal;
  else {
    goal.id = freeId(strategy.goals, [], goal.template);
    strategy.goals.push(goal);
  }
  state.changed = true;
  state.draft = null;
  say(index >= 0 ? tongue.ui.goals.saved : tongue.ui.goals.added);
  // The form is not left behind for the back button to open again.
  window.location.replace(to(`goals/${goal.id}`));
}

const take = (idea) => {
  const { template, scope, target, from } = idea;
  state.strategy.goals.push({ id: freeId(state.strategy.goals, [], template), template, scope: copy(scope), target, from });
  state.changed = true;
};

function go(place) {
  const next = to(place);
  if (window.location.hash === next) arrive();
  else window.location.hash = next;
}

function arrive() {
  const next = readAddress();
  const same = route.page === next.page && route.rest[0] === next.rest[0] && next.page !== 'goals';
  if (next.page !== 'goals' || (next.rest[0] !== 'new' && next.rest[1] !== 'edit')) state.draft = null;
  if (route.rest[0] !== next.rest[0]) Object.assign(state, { all: false, policy: '' });
  route = next;
  fail('');
  if (next.lang !== state.lang) {
    state.lang = next.lang;
    speakIn(next.lang, state.names);
    document.documentElement.lang = next.lang;
    document.documentElement.dir = tongue.rtl ? 'rtl' : 'ltr';
  }
  paint({ moved: !same });
}

// ---------------------------------------------------------- an exception is made

function askAside({ policy, system, item }) {
  const { ui, words } = tongue;
  const own = ui.govern;
  const box = at('aside');
  const one = model.result.violations.find((it) => it.policy === policy && it.system === system && it.item === item) || { policy, system, item, name: '', places: [] };
  const [year, month] = nextMonths(6).split('-');
  const months = new Intl.DateTimeFormat(tongue.lang === 'ar' ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { month: 'long', timeZone: 'UTC' });
  const choose = (id, list, chosen, label) => `<select id="${id}" aria-label="${e(label)}">${list.map(([value, text]) => `<option value="${value}"${String(value) === String(chosen) ? ' selected' : ''}>${e(text)}</option>`).join('')}</select>`;
  box.innerHTML = `<form data-form="aside" method="dialog" novalidate><h2>${e(own.dialog)}</h2>
<p><strong>${tongue.own(system)}</strong> ${whatIs(one)}<span class="note">${tongue.put(words.policy[policy][0])}</span></p>
<div class="field"><span>${e(own.until)}</span><div class="date">${choose('aside-month', Array.from({ length: 12 }, (_, index) => [String(index + 1).padStart(2, '0'), months.format(new Date(Date.UTC(2026, index, 1)))]), month, ui.form.month)}${choose('aside-year', Array.from({ length: 5 }, (_, index) => [Number(year) + index, Number(year) + index]), year, ui.form.year)}</div></div>
<label class="field"><span>${e(own.reason)}</span><textarea id="aside-reason" rows="3" aria-describedby="aside-problem" autofocus></textarea></label>
<label class="field"><span>${e(own.by)}</span><input type="text" id="aside-by" autocomplete="off"></label>
<label class="check"><input type="checkbox" id="aside-whole"><span>${e(own.whole)}</span></label>
<p class="help bad" id="aside-problem" role="alert"></p>
<div class="actions">${button(own.submit, { type: 'submit', kind: 'primary' })}${button(own.cancel, { act: 'close', kind: 'plain' })}</div></form>`;
  Object.assign(box.dataset, { policy, system, item });
  if (box.showModal) box.showModal();
  else box.setAttribute('open', '');
}

function saveAside() {
  const box = at('aside');
  const reason = at('aside-reason').value.trim();
  if (!reason) {
    at('aside-problem').textContent = tongue.ui.govern.needReason;
    at('aside-reason').focus();
    return;
  }
  const { policy, system, item } = box.dataset;
  const by = at('aside-by').value.trim();
  state.strategy.exceptions.push({ policy, system, ...(at('aside-whole').checked ? {} : { item }), until: `${at('aside-year').value}-${at('aside-month').value}`, reason, ...(by ? { by } : {}) });
  state.changed = true;
  closeAside();
  paint();
}

function closeAside() {
  const box = at('aside');
  if (box.close && box.open) box.close();
  else box.removeAttribute('open');
}

// ----------------------------------------------------------------- what is done

const savedGoals = () => ({ generator: 'miftah', kind: 'goals', services: state.strategy.services, goals: state.strategy.goals.map(goalToFile), exceptions: state.strategy.exceptions, policiesOff: state.strategy.policiesOff });
const closeMenus = () => { for (const menu of document.querySelectorAll('details.menu[open]')) menu.removeAttribute('open'); };

const acts = {
  language() {
    const lang = tongue.rtl ? 'en' : 'ar';
    const place = [route.page, ...route.rest].join('/');
    speakIn(lang, state.names);
    const next = to(place);
    if (window.location.hash === next) arrive();
    else {
      window.history.replaceState(null, '', next);
      route.lang = lang;
      speak(lang);
    }
    at('language').focus();
  },
  open: () => at('file').click(),
  sample: () => load(copy(sample ? sample.scan : { findings: [], assets: [] }), true),
  parse() {
    try {
      load(at('paste').value);
    } catch (error) {
      fail(tongue.ui.fail.notJson(error.message));
    }
  },
  'save-goals'() {
    download('miftah-goals.json', `${JSON.stringify(savedGoals(), null, 2)}\n`);
    state.changed = false;
    closeMenus();
  },
  'save-all'() {
    const { generator, kind, ...strategy } = savedGoals();
    download('miftah-report.json', JSON.stringify({ profile: state.profile, estate: state.estate, scan: state.scan, ...strategy, history: state.history }, null, 2));
    state.changed = false;
    closeMenus();
  },
  'save-history'() {
    download('miftah-history.json', historyText(record(state.history || { names: {}, readings: [] }, model.result.reading)));
    closeMenus();
  },
  take({ dataset }) {
    take(model.suggested.find((one) => one.template === dataset.template));
    say(tongue.ui.goals.added);
    paint();
  },
  'take-all'() {
    model.suggested.forEach(take);
    paint({ moved: true });
  },
  'new-for'({ dataset }) {
    const service = model.result.services.find((one) => one.name === dataset.service);
    state.draft = { template: 'traffic', scope: service.derived ? { systems: [...service.systems] } : { services: [service.name] }, target: nextMonths(12), from: nextMonths(0), owner: service.owner || '', name: '', level: state.level, key: 'new ', dated: false, scoped: true };
    state.draft.kind = kindOfScope(state.draft.scope);
    fit();
    go('goals/new');
  },
  'new-from': ({ dataset }) => go(`goals/new/${dataset.template}`),
  'remove-goal'({ dataset }) {
    const index = state.strategy.goals.findIndex((goal) => goal.id === dataset.goal);
    const [gone] = state.strategy.goals.splice(index, 1);
    state.changed = true;
    go('goals');
    say(tongue.ui.goals.removed, () => {
      state.strategy.goals.splice(index, 0, gone);
      paint();
    });
  },
  'all-open'() {
    state.all = true;
    paint();
  },
  aside: ({ dataset }) => askAside(dataset),
  close: closeAside,
  'remove-exception'({ dataset }) {
    const index = Number(dataset.index);
    const [gone] = state.strategy.exceptions.splice(index, 1);
    state.changed = true;
    paint();
    say(tongue.ui.govern.removed, () => {
      state.strategy.exceptions.splice(index, 0, gone);
      paint();
    });
  },
  'use-reach'({ dataset }) {
    state.draft.target = dataset.month;
    state.draft.dated = true;
    paint();
  },
  teams({ dataset }) {
    state.teams = Math.min(20, Math.max(1, model.plan.teams + Number(dataset.by)));
    paint();
    const again = document.querySelector(`[data-act="teams"][data-by="${dataset.by}"]:not(:disabled)`) || document.querySelector('[data-act="teams"]:not(:disabled)');
    if (again) again.focus();
  },
  level({ dataset }) {
    state.level = dataset.level;
    paint();
    const again = document.querySelector(`[data-level="${dataset.level}"]`);
    if (again) again.focus();
  },
  csv: () => download('miftah-plan.csv', planToCsv(model.plan, state.lang), 'text/csv'),
  copy(field) {
    const text = field.parentNode.querySelector('code').textContent;
    const done = () => {
      field.querySelector('span').textContent = tongue.ui.govern.copied;
      setTimeout(() => { if (document.contains(field)) field.querySelector('span').textContent = tongue.ui.govern.copy; }, 1600);
    };
    if (window.navigator.clipboard) window.navigator.clipboard.writeText(text).then(done, () => {});
  },
  undo() {
    if (undo) undo();
    undo = null;
    at('toast').hidden = true;
  }
};

const changes = {
  search(field) {
    state.filter = field.value.trim().toLowerCase();
    region('found').innerHTML = foundRegion(model, state, tabHere());
  },
  system(field) {
    state.system = field.value;
    region('found').innerHTML = foundRegion(model, state, tabHere());
  },
  profile() {
    Object.assign(state.profile, { shelfLife: Number(at('shelf').value), migrationYears: Number(at('migration').value), crqcYear: Number(at('horizon').value), exposure: at('exposure').value });
    for (const id of ['shelf', 'migration', 'horizon']) at(`${id}Out`).textContent = at(id).value;
    compute();
    drawFrame();
    at('assess-title').innerHTML = assessTitle(model);
    region('reading').innerHTML = readingRegion(model);
    region('exposed').innerHTML = exposedRegion(model);
    charts();
  },
  'goal-policy'(field) {
    state.policy = field.value;
    paint();
  },
  'task-goal': (field) => go(`remediate/tasks${field.value ? `/${field.value}` : ''}`),
  policy(field) {
    const off = new Set(state.strategy.policiesOff);
    if (field.checked) off.delete(field.value);
    else off.add(field.value);
    state.strategy.policiesOff = [...off];
    state.changed = true;
    paint();
  },
  draft: readDraft
};
const tabHere = () => {
  const here = document.querySelector('.tabs [aria-current="page"]');
  return here ? here.getAttribute('href').split('/').pop() : 'systems';
};

function bind() {
  document.addEventListener('click', (event) => {
    const field = event.target.closest('[data-act]');
    if (field && acts[field.dataset.act]) acts[field.dataset.act](field);
    for (const menu of document.querySelectorAll('details.menu[open]')) if (!menu.contains(event.target)) menu.removeAttribute('open');
  });
  const typed = new Set(['search', 'profile']);
  document.addEventListener('input', (event) => {
    const { on } = event.target.dataset || {};
    if (typed.has(on) || (on === 'draft' && event.target.type === 'text')) changes[on](event.target);
  });
  document.addEventListener('change', (event) => {
    const { on } = event.target.dataset || {};
    if (on && !(typed.has(on) && event.target.tagName !== 'SELECT') && !(on === 'draft' && event.target.type === 'text')) changes[on](event.target);
  });
  document.addEventListener('submit', (event) => {
    const form = event.target.dataset.form;
    if (!form) return;
    event.preventDefault();
    if (form === 'goal') saveDraft();
    if (form === 'aside') saveAside();
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenus(); });
  document.addEventListener('scroll', (event) => { if (event.target.classList && event.target.classList.contains('tabs')) tabEdges(event.target); }, true);

  const file = at('file');
  const read = (list) => [...list].reduce((before, chosen) => before.then(() => new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        fail('');
        open(String(reader.result), chosen.name);
      } catch (error) {
        fail(error.message);
      }
      done();
    };
    reader.readAsText(chosen);
  })), Promise.resolve());
  file.addEventListener('change', () => {
    read(file.files || []);
    file.value = '';
  });
  for (const name of ['dragover', 'dragenter']) {
    document.addEventListener(name, (event) => {
      event.preventDefault();
      document.body.classList.add('dragging');
    });
  }
  for (const name of ['dragleave', 'drop']) {
    document.addEventListener(name, (event) => {
      event.preventDefault();
      document.body.classList.remove('dragging');
    });
  }
  document.addEventListener('drop', (event) => { if (event.dataTransfer && event.dataTransfer.files) read(event.dataTransfer.files); });

  // One box that follows the pointer and says what a mark on a drawing stands for
  const tip = at('tip');
  document.addEventListener('pointerover', (event) => {
    const mark = event.target.closest && event.target.closest('[data-tip]');
    tip.hidden = !mark;
    if (!mark) return;
    tip.textContent = mark.dataset.tip;
    const box = mark.getBoundingClientRect();
    tip.style.left = `${Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, box.left + box.width / 2 - tip.offsetWidth / 2))}px`;
    tip.style.top = `${Math.max(8, box.top - tip.offsetHeight - 6)}px`;
  });

  let later = 0;
  window.addEventListener('resize', () => {
    clearTimeout(later);
    later = setTimeout(() => {
      if (model) charts();
      tabsInView();
    }, 60);
  });
  window.addEventListener('hashchange', arrive);
  window.addEventListener('beforeunload', (event) => {
    if (!state.changed || state.sample) return;
    event.preventDefault();
    event.returnValue = tongue.ui.notSaved;
  });
}

window.miftah = {
  load,
  open,
  state,
  speak,
  scoreEstate,
  moscaDeficit,
  model: () => model,
  render: () => paint(),
  sampleScan: () => (sample ? copy(sample.scan) : null),
  // A link can ask for Arabic, with #ar at its end or before the name of a view.
  ready({ seeded = null, own = null, ...given } = {}) {
    sample = own;
    tongue.home = document.documentElement.lang === 'ar' ? 'ar' : 'en';
    speakIn(tongue.home);
    route = readAddress();
    state.lang = route.lang;
    speakIn(state.lang);
    bind();
    if (given.history) waiting.history = given.history;
    if (given.goals) waiting.goals = { raw: given.goals, name: 'goals' };
    if (seeded) load(seeded, given.sample === true);
    else speak(state.lang);
  }
};
