// What keeps the work going: the policies, the exceptions with an end, the history, the dates
// that others have set, and the command that a pipeline runs every week.

import { POLICY } from '../policies.js';
import { DATES } from '../plan.js';
import { askedBy, button, cased, code, e, joined, nameOfGoal, names, note, quiet, section, system, table, tabs, tongue } from './parts.js';

const TABS = ['policies', 'exceptions', 'history', 'dates', 'pipeline'];

export function governView(model, state, tab = 'policies') {
  const { ui, put } = tongue;
  const own = ui.govern;
  const { result } = model;
  const on = result.policies.filter((policy) => policy.on && policy.applies);
  const met = on.filter((policy) => policy.met).length;
  const current = TABS.includes(tab) ? tab : 'policies';
  const counts = { exceptions: result.exceptions.length || undefined, history: result.readings };
  return `<header class="view-head"><div><h1 tabindex="-1">${put(own.title(met, on.length, tongue.words.count.policies(met)))}</h1><p class="lead">${put(tongue.words.page.policiesText)}</p></div></header>
${tabs('govern', TABS.map((id) => ({ id, label: own.tab[id], count: counts[id] })), current)}
${{ policies, exceptions, history, dates, pipeline }[current](model, state)}`;
}

function policies({ result }) {
  const { ui, words, put } = tongue;
  const own = ui.govern;
  const { col } = own;
  const goals = new Map(result.goals.map((goal) => [goal.id, goal]));
  const stages = ['discover', 'today', 'quantum', 'standard'];
  return `<p class="section-text">${put(own.policiesText)}</p>${stages.map((stage) => {
    const list = result.policies.filter((policy) => POLICY[policy.id].stage === stage);
    if (!list.length) return '';
    return section(e(own.level[stage]), '', table([
      { head: col.policy, phone: 'line' }, { head: col.asks, wide: '24%', phone: 'line named' }, { head: col.state, wide: '15%', phone: 'named' }, { head: col.goals, wide: '22%', phone: 'line named' }, { head: col.count, wide: '92px', phone: 'named' }
    ], list.map((policy) => [
      `<strong>${put(words.policy[policy.id][0])}</strong>`, askedBy(policy.id),
      `${!policy.on ? quiet(cased(own.off)) : !policy.applies ? quiet(cased(own.nothing)) : policy.open ? `<span class="warn">${e(words.count.violations(policy.open))}</span>`
        : policy.unknown.length ? `<span class="warn">${cased(own.notRead)}</span>${note(names(policy.unknown))}` : `<span class="good">${cased(own.met)}</span>`}${policy.on && policy.waived ? note(`${e(col.aside)} ${policy.waived}`) : ''}`,
      policy.goals.map((id) => nameOfGoal(goals.get(id))).join('<br>'),
      `<label class="switch"><input type="checkbox" role="switch" id="policy-${policy.id}" data-on="policy" value="${policy.id}"${policy.on ? ' checked' : ''} aria-label="${e(own.switch(words.policy[policy.id][0]))}"><i></i></label>`
    ]), { name: 'policy-list' }));
  }).join('')}`;
}

function exceptions({ result }) {
  const { ui, words, put, when } = tongue;
  const own = ui.govern;
  const { col } = words.page;
  return `<p class="section-text">${put(own.exceptionsText)}</p>${table([
    { head: col.system, wide: '16%', phone: 'line' }, { head: own.item, wide: '22%', phone: 'line' }, { head: col.reason, phone: 'line' }, { head: col.by, wide: '16%', phone: 'named' }, { head: col.until, wide: '16%', phone: 'named' }, { head: '', wide: '96px', end: true }
  ], result.exceptions.map((one, index) => [
    `<strong>${system(one.system)}</strong>`, `${put(words.policy[one.policy][1])}${note(one.item ? put(one.item) : cased(own.all))}`, tongue.own(one.reason), one.by ? tongue.own(one.by) : quiet(cased(words.page.none)),
    `${e(when(one.until))}${!one.active ? note(`<span class="bad">${cased(own.ended)}</span>`) : !one.used ? note(cased(own.unused)) : ''}`,
    button(own.remove, { act: 'remove-exception', kind: 'plain', with: { index } })
  ]), { name: 'exceptions', empty: own.noExceptions })}`;
}

function history({ result }) {
  const { ui, words, put, day } = tongue;
  const own = ui.govern;
  if (result.readings < 2) return `<p class="empty">${put(own.historyOne)}</p>`;
  const list = [...result.points].reverse();
  const change = (index) => {
    const before = list[index + 1];
    if (!before) return '';
    const by = list[index].open.total - before.open.total;
    return by === 0 ? '0' : `<span class="${by < 0 ? 'good' : 'warn'}"><bdi dir="ltr">${by > 0 ? '+' : '-'}${Math.abs(by)}</bdi></span>`;
  };
  return `<p class="section-text">${put(joined(result.fresh ? own.fresh(words.count.violations(result.fresh)) : own.noFresh, own.historyText))}</p><div class="chart" data-chart="trend"></div>
${table([
    { head: own.col2.date, wide: '24%', phone: 'line' }, { head: own.col2.open, wide: '12%', phone: 'named' }, { head: own.col2.change, wide: '12%', phone: 'named' },
    ...['discover', 'today', 'quantum'].map((stage) => ({ head: own.level[stage], phone: 'named' }))
  ], list.map((point, index) => [`<strong>${e(day(point.at))}</strong>`, String(point.open.total), change(index), ...['discover', 'today', 'quantum'].map((stage) => String(point.open[stage] || 0))]), { name: 'history' })}
${result.gone.length ? `<p class="help">${tongue.fill((list2) => tongue.plan.progress.gone(list2), names(result.gone))}</p>` : ''}`;
}

function dates({ plan }) {
  const { ui, plan: text, put } = tongue;
  const { col } = text.plan;
  return `<p class="section-text">${put(ui.govern.datesText)}</p>${table([
    { head: col.date, wide: '20%' }, { head: col.asks, phone: 'line' }, { head: ui.govern.planned, wide: '26%', phone: 'named' }
  ], plan.dates.map((row) => [
    `<strong>${row.year}</strong>${note(DATES[row.by] ? `<a href="${DATES[row.by].url}" rel="noopener">${DATES[row.by].name}</a>` : e(text.plan.own))}`, put(text.plan.date[row.key]),
    row.met && !plan.unread.length ? `<span class="good">${cased(text.plan.yes)}</span>` : row.met ? `<span class="warn">${cased(text.plan.notRead)}</span>${note(names(plan.unread))}` : `<strong class="bad">${cased(text.plan.no)}</strong>`
  ]), { name: 'dates' })}`;
}

// The same workflow as examples/ci/goals.yml, without its remarks
const WEEKLY = `on:
  schedule:
    - cron: '0 4 * * 0'

permissions:
  contents: write

jobs:
  govern:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: |
          npx --yes github:SiteQ8/miftah govern estate.json \\
            --history history.json \\
            --html goals.html \\
            --json scan.json \\
            --fail-on late
      - if: always()
        run: |
          git config user.name 'github-actions[bot]'
          git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
          git add history.json
          git diff --cached --quiet || git commit -m 'Add the scan of this week'
          git push`;
const lines = (...parts) => parts.join(' \\\n  ');

function pipeline() {
  const { ui, put } = tongue;
  const own = ui.govern;
  const [first, second, third] = own.pipelineSteps;
  return `<p class="section-text">${put(own.pipelineText)}</p>
<ol class="steps-list"><li><h2>${e(first)}</h2>${code(lines('miftah govern estate.json', '--history history.json', '--html goals.html', '--fail-on late'))}</li>
<li><h2>${e(second)}</h2>${code(WEEKLY)}</li>
<li><h2>${e(third)}</h2>${code(lines('miftah console scan.json', '--history history.json', '--out console.html'))}</li></ol>
<p class="help">${put(own.pipelineNote)}</p>`;
}
