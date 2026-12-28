// The goals, the plan and its progress as pages, in English or Arabic, and as tables for the
// tool where the work is followed.

import { readableOn } from './theme.js';
import { WORK, DATES, toIndex, toMonth } from './plan.js';
import { wordsFor } from './words.js';
import { styles, table } from './report.js';
import { cased, escapeHtml, opened, together, voice } from './text.js';
import { goalWords, goalName, goalStory, goalsHeadline, isBehind, scopeText, violationText } from './goal-words.js';
import { planToCsv, goalsToCsv } from './csv.js';
import { POLICY } from './policies.js';
import { keySvg } from './key.js';
import { PHASE, gantt, phaseLegend } from './gantt.js';

export { voice, planToCsv, goalsToCsv };

function page({ locale, organisation, date, kind, headline, verdict, body }) {
  const { dir, put, day } = voice(locale);
  return `<!doctype html>
<html lang="${locale === 'ar' ? 'ar' : 'en'}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(kind)}</title>
<style>
${styles()}
</style>
</head>
<body class="sheet">
<div class="vault"><div class="inner">
  <header class="bar">
    <div class="brand"><span class="wordmark"><bdi>${escapeHtml(organisation || 'Miftah')}</bdi></span></div>
    <span class="day">${escapeHtml(day(date))}</span>
  </header>
  <p class="kind">${put(kind)}</p>
  <h1>${headline}</h1>
  ${verdict.filter(Boolean).map((line) => `<p class="verdict">${line}</p>`).join('\n  ')}
</div></div>
<main>
${body.filter(Boolean).join('\n')}
</main>
</body>
</html>`;
}

const figures = (list) => `<section class="figures">${list.map(([label, value]) => `<div class="figure"><span class="figure-value"><bdi dir="ltr">${value}</bdi></span><span class="figure-label">${escapeHtml(label)}</span></div>`).join('')}</section>`;
const section = (id, title, text, inside) => `<section id="${id}"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${inside}</section>`;

// -------------------------------------------------------------------- the goals

const TONE = { done: 'good', behind: 'warn', late: 'bad', blind: 'warn' };
// So many open violations of one goal are written out. The rest are in the table for a
// spreadsheet, and the page says how many there are.
const MOST = 14;

export function goalsToHtml(result, locale = 'en') {
  const text = goalWords(locale);
  const own = text.page;
  const { rtl, put, isolate, system, named, say, when, day } = voice(locale);
  const names = (list) => text.list(list.map(named));
  const quiet = (words) => `<span class="quiet">${escapeHtml(cased(words))}</span>`;
  const word = (state) => `<strong class="${TONE[state] || ''}">${escapeHtml(text.state[state])}</strong>`;
  const refs = (id) => POLICY[id].refs.map((ref) => `<bdi dir="ltr" class="nb"><a href="${escapeHtml((ref.urls && ref.urls[locale]) || ref.url)}">${escapeHtml(ref.name)}</a>${ref.at ? ` ${escapeHtml(ref.at)}` : ''}</bdi>`).join(text.comma);
  const bar = (closed, total, share) => `<span class="share"><i><b style="width:${share ?? 0}%"></b></i><span>${escapeHtml(text.of(closed, total))}</span></span>`;
  const violation = (one) => violationText(one, text, say, isolate, { day, when });
  const nameOf = (goal) => (goal.name ? isolate(goal.name) : put(goalName(goal, text)));
  const byId = new Map(result.goals.map((goal) => [goal.id, goal]));
  const planned = (one) => (one.stuck ? `<span class="bad">${escapeHtml(cased(own.cannot))}</span>` : one.month ? escapeHtml(when(one.month)) : quiet(own.decision));

  const summary = result.goals.length && section('goals', put(own.goals), '', table([
    ['', 'c-key', 'line'], [own.col.goal, 'c-goal', 'line'], [own.col.resolved, 'c-share', 'named'], [own.col.met, 'c-num', 'named'], [own.col.target, 'c-due', 'named'], [own.col.state, 'c-state', 'named']
  ], result.goals.map((goal) => [
    keySvg(goal.rows.map((row) => row.cut), { rtl }),
    `<strong>${nameOf(goal)}</strong><span class="note">${scopeText(goal.scope, text, isolate)}${goal.owner ? `${text.comma}${isolate(goal.owner)}` : ''}</span>`,
    goal.share === null ? quiet(goal.state === 'empty' ? own.none : own.notReadCell) : bar(goal.closed, goal.total, goal.share),
    escapeHtml(text.of(goal.met, goal.rows.length)),
    escapeHtml(when(goal.target)),
    word(goal.state)
  ])));

  const services = section('services', put(own.services), put(together([own.servicesText, result.derived ? own.derived : '', result.loose ? own.loose(text.count.violations(result.loose)) : ''], locale)), table([
    [own.col.service, 'c-service', 'line'], [own.col.value, 'c-value', 'named'], [own.col.exposed, 'c-exposed', 'named'], [own.col.open, 'c-num', 'named'], [own.col.goals, 'c-goals', 'line named']
  ], result.services.map((service) => [
    `<strong>${isolate(service.name)}</strong>${service.why ? `<span class="note">${isolate(service.why)}</span>` : ''}`,
    escapeHtml(cased(text.worth[service.value])),
    service.unread.length === service.systems.length ? quiet(own.notReadCell) : service.exposed > 0 ? `<bdi dir="ltr">${service.exposed}</bdi>` : quiet(own.notExposed),
    String(service.open),
    service.goals.length ? service.goals.map((id) => nameOf(byId.get(id))).join(text.comma) : `<strong class="warn">${escapeHtml(cased(own.noGoal))}</strong>`
  ])));

  const each = result.goals.map((goal) => {
    const story = goalStory(goal, text, { when, names });
    const sentences = [...story, goal.needed ? `${put(text.rate(goal.needed, goal.pace))}.` : ''];
    const shown = goal.violations.slice(0, MOST);
    const more = goal.violations.length - shown.length;
    return `<section class="goal" id="goal-${escapeHtml(goal.id)}">
  <h2>${nameOf(goal)}</h2>
  <p>${word(goal.state)}${rtl ? ': ' : '. '}${together(sentences, locale)}</p>
  ${keySvg(goal.rows.map((row) => row.cut), { width: 320, height: 64, rtl, label: escapeHtml(`${own.col.met}: ${text.of(goal.met, goal.rows.length)}`) })}
  ${table([[own.col.policy, 'c-policy', 'line'], [own.col.resolved, 'c-share', 'named'], [own.col.open, 'c-num', 'named'], [own.col.asks, 'c-refs', 'line named']], goal.rows.map((row) => [
    `<strong>${put(text.policy[row.id][0])}</strong>`,
    row.first + row.found ? bar(row.closed, row.first + row.found, row.share) : row.met ? `<span class="good">${escapeHtml(cased(own.yes))}</span>` : quiet(own.notReadCell),
    String(row.open), refs(row.id)
  ]))}
  ${shown.length ? `<h3>${put(own.open)}</h3>${table([[own.col.system, 'c-system', 'line'], [own.col.what, 'c-what', 'line'], [own.col.to, 'c-to', 'line named'], [own.col.when, 'c-plan', 'named']], shown.map((one) => [
    `<strong>${system(one.system)}</strong>`, `${violation(one)}<span class="note">${put(text.policy[one.policy][1])}</span>`, one.to ? say(one.to) : put(text.policy[one.policy][2]), planned(one)
  ]))}${more > 0 ? `<p class="quiet">+${more}</p>` : ''}` : ''}
</section>`;
  });

  return page({
    locale,
    organisation: result.organisation,
    date: result.at,
    kind: own.title,
    headline: put(goalsHeadline(result, text)),
    verdict: [put(result.readings > 1 ? text.resolved(result.closed, result.total, when(result.from)) : text.firstReading(result.open))],
    body: [
      figures([
        [own.figures.goals, result.goals.length], [own.figures.done, result.goals.filter((goal) => goal.state === 'done').length], [own.figures.behind, result.goals.filter(isBehind).length],
        [own.figures.resolved, result.closed], [own.figures.open, result.open]
      ]),
      summary,
      services,
      ...each,
      result.exceptions.length && section('exceptions', put(own.exceptions), put(own.exceptionsText), table([
        [own.col.system, 'c-system', 'line'], [own.col.policy, 'c-policy', 'line'], [own.col.reason, 'c-reason', 'line named'], [own.col.until, 'c-due', 'named'], [own.col.by, 'c-by', 'named']
      ], result.exceptions.map((one) => [
        `<strong>${system(one.system)}</strong>`, put(text.policy[one.policy][1]), isolate(one.reason),
        `${escapeHtml(when(one.until))}${one.active ? '' : ` <strong class="bad">${escapeHtml(own.expired)}</strong>`}`, one.by ? isolate(one.by) : quiet(own.none)
      ]))),
      result.unread.length && section('unread', put(own.notRead), own.notReadText(names(result.unread)), ''),
      section('policies', put(own.policies), put(own.policiesText), table([
        [own.col.policy, 'c-policy', 'line'], [own.col.open, 'c-num', 'named'], [own.col.systems, 'c-num', 'named'], [own.col.asks, 'c-refs', 'line named']
      ], result.policies.filter((policy) => policy.on).map((policy) => [
        `<strong>${put(text.policy[policy.id][0])}</strong>`, String(policy.open), String(policy.systems), refs(policy.id)
      ]))),
      `<footer><p>${put(own.method)}</p></footer>`
    ]
  });
}

// --------------------------------------------------------------------- the plan

export function planToHtml(plan, locale = 'en') {
  const text = wordsFor(locale);
  const own = text.plan;
  const { put, isolate, system: whole, named, say, when, fill } = voice(locale);
  const { packages, systems, exceptions } = plan;
  // The year once, when both months are in it
  const opening = (item) => (item.start.slice(0, 4) === item.end.slice(0, 4) ? when(item.start).replace(/\s*\d{4}$/, '') : when(item.start));
  const span = (item) => (item.start === item.end ? escapeHtml(when(item.start)) : `${escapeHtml(opening(item))} <span class="to">${text.to}</span> ${escapeHtml(when(item.end))}`);
  const names = (list) => text.and(list.map(named));
  const waited = (cause, waits) => text.waits[cause](text.count.months(waits[cause] || 0));

  const change = (item) => (item.kind === 'find'
    ? item.items.map((one) => put(opened(one.owner ? text.owner : text.gap[one.gap.kind](one.gap.detail)))).join('<br>')
    : item.items.slice(0, 5).map((one) => `<span class="change"><strong>${say(one.name)}</strong>${one.to ? ` <span class="to">${text.to}</span> ${say(one.to)}` : ''}</span>`).join('')
      + (item.items.length > 5 ? `<span class="note">+${item.items.length - 5}</span>` : ''));

  const late = systems.filter((system) => system.late);
  const worst = [...late].sort((a, b) => b.late - a.late)[0];
  const dated = systems.some((system) => system.due);
  const stuck = new Set(exceptions.map((item) => item.system)).size;
  const headline = packages.length
    ? put(own.headline(when(plan.end), text.count.teams(plan.teams), late.length ? text.count.systems(late.length) : '', dated))
    : put(own.nothing);

  const soon = packages.length ? toMonth(toIndex(plan.start) + 2) : null;
  const first = packages.filter((item) => item.start <= soon);
  const stepCols = [[own.col.when, 'c-when'], [own.col.system, 'c-system', 'line'], [own.col.step, 'c-step', 'line'], [own.col.change, 'c-change', 'line'], [own.col.wait, 'c-wait', 'line named']];
  const stepRow = (item) => [
    span(item), `<strong>${whole(item.system)}</strong>`, put(text.work[item.kind]), change(item),
    item.cause === 'work' ? '' : put(cased(waited(item.cause, item.waits)))
  ];

  const recipes = new Map();
  for (const item of packages) for (const step of item.steps) recipes.set(`${step.key}|${step.code}`, { ...step, kind: item.kind, check: recipes.get(`${step.key}|${step.code}`)?.check || step.check });
  const code = (words) => `<pre dir="ltr"><code>${escapeHtml(words)}</code></pre>`;
  const how = WORK.map((kind) => {
    const list = [...recipes.values()].filter((step) => step.kind === kind);
    return list.length ? `<h3>${put(text.work[kind])}</h3>${list.map(({ key, code: words, check }) => `<div class="recipe"><h4>${put(text.recipe[key][0])}</h4><p>${put(text.recipe[key][1])}</p>${words ? code(words) : ''}${check ? `<p class="check">${escapeHtml(own.check)}</p>${code(check)}` : ''}</div>`).join('')}` : '';
  }).join('');

  return page({
    locale,
    organisation: plan.organisation,
    date: plan.generatedAt,
    kind: own.title,
    headline,
    verdict: [
      worst && fill((name) => own.worst(name, text.count.months(worst.late), waited(worst.cause, worst.waits)), named(worst.name)),
      plan.unread.length && fill((list) => own.unread(list), names(plan.unread))
    ],
    body: [
      figures([
        [own.figures.systems, systems.length], [own.figures.steps, packages.length], [own.figures.months, packages.reduce((sum, item) => sum + item.months, 0)],
        [own.figures.late, late.length], [own.figures.stuck, stuck]
      ]),
      first.length && section('now', put(own.now), put(own.nowText(when(soon))), table(stepCols, first.map(stepRow))),
      packages.length && section('time', put(own.time), dated ? put(own.timeText) : '', `${phaseLegend(WORK.filter((kind) => packages.some((item) => item.kind === kind)), text)}${gantt(plan, text, voice(locale))}`),
      section('systems', put(own.systems), put(own.protectedText), table([
        [own.col.system, 'c-system', 'line'], [own.col.end, 'c-end', 'named'], [own.col.due, 'c-due', 'named'], [own.col.safe, 'c-safe', 'named'], [own.col.held, 'c-held', 'named']
      ], systems.map((system) => [
        `<strong>${whole(system.name)}</strong>`,
        system.unread ? `<span class="quiet">${escapeHtml(cased(own.notRead))}</span>` : system.blocked ? `<strong class="bad">${escapeHtml(cased(own.cannot))}</strong>` : system.end ? escapeHtml(when(system.end)) : escapeHtml(cased(own.none)),
        system.due ? escapeHtml(when(system.due)) : `<span class="quiet">${escapeHtml(cased(own.notSet))}</span>`,
        system.protectedFrom ? escapeHtml(when(system.protectedFrom)) : '',
        system.unread || system.blocked || !system.due ? '' : system.late
          ? `<strong class="bad">${put(own.later(text.count.months(system.late)))}</strong>` : `<span class="good">${escapeHtml(cased(own.onTime))}</span>`
      ]))),
      plan.options.length > 1 && section('teams', put(own.teams), '', table([
        [own.col.teams, 'c-teams'], [own.col.end, 'c-end', 'named'], [own.col.late, 'c-late', 'named']
      ], plan.options.map((row) => [
        row.now ? `<strong>${put(text.count.teams(row.teams))}</strong>` : put(text.count.teams(row.teams)), escapeHtml(when(row.end)), String(row.late)
      ]))),
      exceptions.length && section('stuck', put(own.stuck), put(own.stuckText), table([
        [own.col.system, 'c-system', 'line'], [own.col.reason, 'c-reason', 'line named'], [own.col.open, 'c-open', 'line named']
      ], [...new Set(exceptions.map((item) => item.system))].map((name) => {
        const mine = exceptions.filter((item) => item.system === name);
        return [`<strong>${whole(name)}</strong>`, isolate(mine[0].reason), mine.flatMap((item) => item.items.slice(0, 4).map((one) => say(one.name))).join(text.comma)];
      }))),
      section('dates', put(own.dates), '', table([
        [own.col.date, 'c-date'], [own.col.asks, 'c-asks', 'line'], [own.col.state, 'c-state', 'named']
      ], plan.dates.map((row) => [
        `<strong>${row.year}</strong><span class="note">${DATES[row.by] ? `<a href="${DATES[row.by].url}">${DATES[row.by].name}</a>` : escapeHtml(own.own)}</span>`,
        put(own.date[row.key]), row.met && !plan.unread.length ? `<span class="good">${escapeHtml(cased(own.yes))}</span>` : row.met ? `<span class="quiet">${put(cased(own.notRead))}: ${names(plan.unread)}</span>` : `<strong class="bad">${escapeHtml(cased(own.no))}</strong>`
      ]))),
      packages.length > first.length && section('steps', put(own.steps), '', table(stepCols, packages.filter((item) => !first.includes(item)).map(stepRow))),
      how && section('how', put(own.how), '', how),
      `<footer><p>${put(own.method)}</p></footer>`
    ]
  });
}

// ------------------------------------------------------------------ the progress

export function progressToHtml(progress, locale = 'en') {
  const text = wordsFor(locale);
  const own = text.progress;
  const speak = voice(locale);
  const { put, system, named, say, when, fill, day } = speak;
  const { total, points, systems, behind } = progress;
  const kinds = WORK.filter((kind) => progress.kinds[kind] && progress.kinds[kind].first + progress.kinds[kind].found);
  const share = (value) => (value === null ? `<span class="quiet">${escapeHtml(cased(text.plan.notRead))}</span>` : `<span class="share"><i><b style="width:${value}%"></b></i><bdi dir="ltr">${value}%</bdi></span>`);
  const most = Math.max(1, ...points.map((point) => point.total));

  const chart = `${phaseLegend(kinds, text)}<div class="points">${points.map((point) => `<div class="lane"><span>${escapeHtml(day(point.at))}</span><div class="stack">${kinds.map((kind) => (point.open[kind]
    ? `<i title="${escapeHtml(`${text.short[kind]}: ${point.open[kind]}`)}" style="width:${((point.open[kind] / most) * 100).toFixed(2)}%;background:${PHASE[kind]};color:${readableOn(PHASE[kind])}">${point.open[kind]}</i>` : '')).join('')}</div><em>${point.total}</em></div>`).join('\n')}</div>`;

  return page({
    locale,
    organisation: progress.organisation,
    date: progress.to,
    kind: own.title,
    headline: put(own.headline(total.closed, text.count.changes(total.first + total.found), text.count.months(Math.round(progress.months)))),
    verdict: [
      put(total.open === 0 ? own.done
        : progress.months < 1 ? own.early
          : progress.finish ? own.finish(when(progress.finish), progress.planEnd ? when(progress.planEnd) : text.plan.notSet) : own.noPace)
    ],
    body: [
      figures([
        [own.figures.share, `${total.share}<small>%</small>`], [own.figures.closed, total.closed], [own.figures.open, total.open],
        [own.figures.found, total.found], [own.figures.behind, behind.length]
      ]),
      section('points', put(own.time), '', chart),
      section('behind', put(own.behind), put(behind.length ? own.behindText : own.onPlan), behind.length ? table([
        [own.col.system, 'c-system', 'line'], [own.col.work, 'c-step', 'line'], [own.col.end, 'c-end', 'named'], [own.col.left, 'c-left', 'line named']
      ], behind.map((item) => [
        `<strong>${system(item.system)}</strong>`, put(text.work[item.kind]), escapeHtml(when(item.end)), item.names.map(say).join(text.comma)
      ])) : ''),
      section('kinds', put(own.kinds), '', table([
        [own.col.work, 'c-name', 'line'], [own.col.done, 'c-share', 'named'], [own.col.closed, 'c-num', 'named'], [own.col.open, 'c-num', 'named'], [own.col.found, 'c-num', 'named']
      ], kinds.map((kind) => {
        const row = progress.kinds[kind];
        return [`<strong>${put(text.work[kind])}</strong>`, share(row.share), String(row.closed), String(row.open), String(row.found)];
      }))),
      section('systems', put(own.systems), '', table([
        [own.col.system, 'c-system', 'line'], [own.col.done, 'c-share', 'named'], [own.col.closed, 'c-num', 'named'], [own.col.open, 'c-num', 'named'], [own.col.left, 'c-left', 'line named']
      ], systems.map((row) => [
        `<strong>${system(row.name)}</strong>`, share(row.share), String(row.closed), String(row.open), row.left.map(say).join(text.comma)
      ]))),
      (progress.unread.length || progress.gone.length) && section('not', put(own.not), '', `<ul>${[['unread', progress.unread], ['gone', progress.gone]]
        .filter(([, list]) => list.length)
        .map(([key, list]) => `<li>${fill((names) => own[key](names), text.and(list.map(named)))}</li>`).join('')}</ul>`),
      `<footer><p>${put(own.method)}</p></footer>`
    ]
  });
}
