// The plan and its progress as pages, in English or Arabic, and the plan as a table for
// the tool where the work is followed.

import { STRINGS } from './i18n.js';
import { arabic } from './arabic.js';
import { THEME, readableOn } from './theme.js';
import { WORK, DATES, toIndex, toMonth } from './plan.js';
import { wordsFor } from './words.js';
import { cell } from './register.js';
import { escapeHtml, asHtml, styles, table } from './report.js';

const COLOUR = { find: THEME.slate, weak: THEME.alarm, keys: THEME.signal, rest: THEME.steel, signatures: THEME.steelDeep };

// How a page speaks its language
export function voice(locale) {
  const rtl = locale === 'ar';
  const put = (words) => asHtml(String(words), locale).replace(/<span class="nb">(\d{4}-\d\d(?:-\d\d)?)<\/span>/g, '<bdi dir="ltr" class="nb">$1</bdi>');
  const isolate = (words) => `<bdi>${escapeHtml(words)}</bdi>`;
  return {
    rtl,
    put,
    isolate,
    dir: rtl ? 'rtl' : 'ltr',
    say: (words) => put(rtl ? arabic(words) ?? words : words),
    when: (date) => new Intl.DateTimeFormat(rtl ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`)),
    // Names from the estate file are escaped alone. The sentence is written with marks in
    // their places, so its own text goes through the same path as all other text.
    fill: (write, ...names) => names.reduce(
      (line, name, index) => line.replace(String.fromCharCode(1 + index), () => name),
      put(write(...names.map((_, index) => String.fromCharCode(1 + index))))
    )
  };
}

function page({ locale, organisation, date, kind, headline, verdict, body, css }) {
  const { dir, put } = voice(locale);
  return `<!doctype html>
<html lang="${locale === 'ar' ? 'ar' : 'en'}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(kind)}</title>
<style>
${styles(dir)}
${pageStyles()}
${css || ''}
</style>
</head>
<body class="sheet">
<div class="vault"><div class="inner">
  <header class="bar">
    <div class="brand"><span class="wordmark"><bdi>${escapeHtml(organisation || 'Miftah')}</bdi></span></div>
    <span class="day">${escapeHtml(date.slice(0, 10))}</span>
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
const legend = (kinds, text) => `<ul class="legend">${kinds.map((kind) => `<li><i style="background:${COLOUR[kind]}"></i>${escapeHtml(text.short[kind])}</li>`).join('')}</ul>`;

// --------------------------------------------------------------------- the plan

export function planToHtml(plan, locale = 'en') {
  const text = wordsFor(locale);
  const own = text.plan;
  const { put, isolate, say, when, fill } = voice(locale);
  const { packages, systems, exceptions } = plan;
  // The year once, when both months are in it
  const opening = (item) => (item.start.slice(0, 4) === item.end.slice(0, 4) ? when(item.start).replace(/\s*\d{4}$/, '') : when(item.start));
  const span = (item) => (item.start === item.end ? escapeHtml(when(item.start)) : `${escapeHtml(opening(item))} <span class="to">${text.to}</span> ${escapeHtml(when(item.end))}`);
  const names = (list) => text.and(list.map(isolate));
  const waited = (cause, waits) => text.waits[cause](text.count.months(waits[cause] || 0));

  const change = (item) => (item.kind === 'find'
    ? item.items.map((one) => put(one.owner ? text.owner : text.gap[one.gap.kind](one.gap.detail))).join('<br>')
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
    span(item), `<strong>${isolate(item.system)}</strong>`, put(text.work[item.kind]), change(item),
    item.cause === 'work' ? '' : put(waited(item.cause, item.waits))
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
      worst && fill((name) => own.worst(name, text.count.months(worst.late), waited(worst.cause, worst.waits)), isolate(worst.name)),
      plan.unread.length && fill((list) => own.unread(list), names(plan.unread))
    ],
    body: [
      figures([
        [own.figures.systems, systems.length], [own.figures.steps, packages.length], [own.figures.months, packages.reduce((sum, item) => sum + item.months, 0)],
        [own.figures.late, late.length], [own.figures.stuck, stuck]
      ]),
      first.length && section('now', put(own.now), put(own.nowText(when(soon))), table(stepCols, first.map(stepRow))),
      packages.length && section('time', put(own.time), dated ? put(own.timeText) : '', timeline(plan, text, voice(locale))),
      section('systems', put(own.systems), put(own.protectedText), table([
        [own.col.system, 'c-system', 'line'], [own.col.end, 'c-end', 'named'], [own.col.due, 'c-due', 'named'], [own.col.safe, 'c-safe', 'named'], [own.col.held, 'c-held', 'named']
      ], systems.map((system) => [
        `<strong>${isolate(system.name)}</strong>`,
        system.unread ? escapeHtml(own.notRead) : system.blocked ? `<strong class="bad">${escapeHtml(own.cannot)}</strong>` : system.end ? escapeHtml(when(system.end)) : escapeHtml(own.none),
        system.due ? escapeHtml(when(system.due)) : `<span class="quiet">${escapeHtml(own.notSet)}</span>`,
        system.protectedFrom ? escapeHtml(when(system.protectedFrom)) : '',
        system.unread || system.blocked || !system.due ? '' : system.late
          ? `<strong class="bad">${put(own.later(text.count.months(system.late)))}</strong>` : `<span class="good">${escapeHtml(own.onTime)}</span>`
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
        return [`<strong>${isolate(name)}</strong>`, isolate(mine[0].reason), mine.flatMap((item) => item.items.slice(0, 4).map((one) => say(one.name))).join(text.comma)];
      }))),
      section('dates', put(own.dates), '', table([
        [own.col.date, 'c-date'], [own.col.asks, 'c-asks', 'line'], [own.col.state, 'c-state', 'named']
      ], plan.dates.map((row) => [
        `<strong>${row.year}</strong><span class="note">${DATES[row.by] ? `<a href="${DATES[row.by].url}">${DATES[row.by].name}</a>` : escapeHtml(own.own)}</span>`,
        put(own.date[row.key]), row.met && !plan.unread.length ? `<span class="good">${escapeHtml(own.yes)}</span>` : row.met ? `<span class="quiet">${put(own.notRead)}: ${names(plan.unread)}</span>` : `<strong class="bad">${escapeHtml(own.no)}</strong>`
      ]))),
      packages.length > first.length && section('steps', put(own.steps), '', table(stepCols, packages.filter((item) => !first.includes(item)).map(stepRow))),
      how && section('how', put(own.how), '', how),
      `<footer><p>${put(own.method)}</p></footer>`
    ]
  });
}

function timeline(plan, text, { isolate, when }) {
  const from = Math.floor(toIndex(plan.start) / 12) * 12;
  const last = Math.max(toIndex(plan.end), ...plan.systems.filter((system) => system.due).map((system) => toIndex(system.due)));
  const to = (Math.floor(last / 12) + 1) * 12;
  const at = (month) => `${(((month - from) / (to - from)) * 100).toFixed(2)}%`;
  const years = [];
  for (let month = from; month < to; month += 12) years.push(month);
  const every = Math.ceil(years.length / 8);
  const kinds = WORK.filter((kind) => plan.packages.some((item) => item.kind === kind));
  const rows = plan.systems.filter((system) => system.end).map((system) => {
    const bars = plan.packages.filter((item) => item.system === system.name).map((item) => {
      const start = toIndex(item.start);
      const label = `${text.short[item.kind]}, ${when(item.start)} ${text.to} ${when(item.end)}`;
      return `<i role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}" style="inset-inline-start:${at(start)};width:${at(from + toIndex(item.end) + 1 - start)};background:${COLOUR[item.kind]};color:${readableOn(COLOUR[item.kind])}"></i>`;
    }).join('');
    const due = system.due ? `<b class="mark${system.late ? ' over' : ''}" title="${escapeHtml(`${text.plan.due}: ${when(system.due)}`)}" style="inset-inline-start:${at(toIndex(system.due) + 1)}"></b>` : '';
    return `<div class="lane"><span>${isolate(system.name)}</span><div class="track">${bars}${due}</div></div>`;
  }).join('\n');
  return `${legend(kinds, text)}<div class="gantt">${rows}
<div class="lane axis"><span></span><div class="track">${years.map((month, index) => (index % every ? '' : `<em style="inset-inline-start:${at(month)}">${month / 12}</em>`)).join('')}</div></div></div>`;
}

// One row for each step, to open in a spreadsheet or bring into the tool of the team
export function planToCsv(plan, locale = 'en') {
  const text = wordsFor(locale);
  const { col } = text.plan;
  const rtl = locale === 'ar';
  const tell = (words) => (rtl ? arabic(words) ?? words : words);
  const head = rtl
    ? ['الرقم', col.system, 'المسؤول', 'المورد', col.step, 'يبدأ', col.end, 'أشهر العمل', col.due, col.change, 'أول المواضع', col.wait]
    : ['No.', col.system, 'Owner', 'Supplier', col.step, 'Starts', col.end, 'Months of work', col.due, col.change, 'First places', col.wait];
  const systems = new Map(plan.systems.map((system) => [system.name, system]));
  const lines = plan.packages.map((item, index) => {
    const system = systems.get(item.system) || {};
    return [
      index + 1, item.system, system.owner || '', system.supplier || '', text.work[item.kind], item.start, item.end, item.months, system.due || '',
      item.items.map((one) => (item.kind === 'find' ? (one.owner ? text.owner : text.gap[one.gap.kind](one.gap.detail)) : `${tell(one.name)}${one.to ? ` ${text.to} ${tell(one.to)}` : ''}`)).join('; '),
      item.items.flatMap((one) => one.places || []).slice(0, 5).join('; '),
      item.cause === 'work' ? '' : text.waits[item.cause](text.count.months(item.waits[item.cause]))
    ];
  });
  return `\ufeff${[head, ...lines].map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`;
}

// ------------------------------------------------------------------ the progress

export function progressToHtml(progress, locale = 'en') {
  const text = wordsFor(locale);
  const own = text.progress;
  const speak = voice(locale);
  const { put, isolate, say, when, fill } = speak;
  const { total, points, systems, behind } = progress;
  const kinds = WORK.filter((kind) => progress.kinds[kind] && progress.kinds[kind].first + progress.kinds[kind].found);
  const share = (value) => (value === null ? `<span class="quiet">${escapeHtml(text.plan.notRead)}</span>` : `<span class="share"><i><b style="width:${value}%"></b></i><bdi dir="ltr">${value}%</bdi></span>`);
  const most = Math.max(1, ...points.map((point) => point.total));

  const chart = `${legend(kinds, text)}<div class="points">${points.map((point) => `<div class="lane"><span><bdi dir="ltr">${point.at.slice(0, 10)}</bdi></span><div class="stack">${kinds.map((kind) => (point.open[kind]
    ? `<i title="${escapeHtml(`${text.short[kind]}: ${point.open[kind]}`)}" style="width:${((point.open[kind] / most) * 100).toFixed(2)}%;background:${COLOUR[kind]};color:${readableOn(COLOUR[kind])}">${point.open[kind]}</i>` : '')).join('')}</div><em>${point.total}</em></div>`).join('\n')}</div>`;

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
        `<strong>${isolate(item.system)}</strong>`, put(text.work[item.kind]), escapeHtml(when(item.end)), item.names.map(say).join(text.comma)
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
        `<strong>${isolate(row.name)}</strong>`, share(row.share), String(row.closed), String(row.open), row.left.map(say).join(text.comma)
      ]))),
      (progress.unread.length || progress.gone.length) && section('not', put(own.not), '', `<ul>${[['unread', progress.unread], ['gone', progress.gone]]
        .filter(([, list]) => list.length)
        .map(([key, list]) => `<li>${fill((names) => own[key](names), text.and(list.map(isolate)))}</li>`).join('')}</ul>`),
      `<footer><p>${put(own.method)}</p></footer>`
    ]
  });
}

function pageStyles() {
  return `
.sheet .bar { padding-bottom: 26px; }
.sheet .day, .sheet .kind { color: var(--on-vault-dim); }
.sheet .kind { margin: 0 0 6px; }
.sheet .vault h1 { font-size: 30px; max-width: 26em; margin: 0; text-wrap: balance; }
.sheet .verdict + .verdict { margin-top: 8px; }
.sheet section { margin-bottom: 44px; }
.sheet .figures { margin-bottom: 40px; }
.sheet h3 { margin: 28px 0 8px; }
.sheet h4 { margin: 0 0 4px; font-size: 15px; }
.to, .quiet { color: var(--slate); }
.good { color: var(--live-deep); font-weight: 600; }
.bad { color: var(--alarm-deep); }
.change { display: block; }
.legend { display: flex; flex-wrap: wrap; gap: 4px 20px; list-style: none; padding: 0; margin: 0 0 14px; max-width: none; }
.legend li { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 14px; }
.legend i { width: 12px; height: 12px; }
.lane { display: grid; grid-template-columns: 11em minmax(0, 1fr); gap: 16px; align-items: center; padding: 7px 0; border-bottom: 1px solid var(--paper-line); }
.lane > span { font-weight: 600; overflow-wrap: anywhere; }
.track { position: relative; height: 20px; }
.track i { position: absolute; top: 2px; height: 16px; box-shadow: inset 0 0 0 1px var(--paper); }
.mark { position: absolute; top: -5px; bottom: -5px; width: 2px; background: var(--ink); }
.mark.over { background: var(--alarm-deep); }
.axis { border-bottom: 0; }
.axis em { position: absolute; font-style: normal; font-size: 13px; color: var(--slate); }
#points .lane { grid-template-columns: 7em minmax(0, 1fr) 3em; }
.stack { display: flex; height: 24px; }
.stack i { font-style: normal; font-size: 13px; line-height: 24px; text-align: center; overflow: hidden; }
.points em { font-style: normal; font-weight: 600; }
.share { display: flex; align-items: center; gap: 10px; }
.share i { flex: 1 1 auto; max-width: 120px; min-width: 40px; height: 8px; background: var(--paper-line); }
.share b { display: block; height: 8px; background: var(--live-deep); }
.recipe { margin: 0 0 22px; }
.recipe p { margin: 0 0 6px; }
.recipe pre { margin: 0 0 8px; padding: 10px 14px; background: var(--vault); color: var(--on-vault); overflow-x: auto; text-align: left; font-size: 13.5px; }
.recipe pre code { background: none; color: inherit; padding: 0; white-space: pre; }
.recipe .check { color: var(--slate); font-size: 14px; margin-bottom: 4px; }
col.c-when { width: 18%; } #now col.c-system, #steps col.c-system { width: 15%; } col.c-step { width: 18%; } col.c-change { width: 31%; } col.c-wait { width: 18%; }
#systems col.c-system { width: 26%; }
col.c-reason { width: 40%; } col.c-date { width: 18%; } col.c-asks { width: 57%; } col.c-state { width: 25%; }
col.c-num { width: 11%; } col.c-share { width: 24%; }
footer { color: var(--slate); font-size: 14px; }
@media (max-width: 620px) {
  .sheet .vault h1 { font-size: 23px; }
  .sheet .figures { grid-template-columns: 1fr 1fr; }
  .lane { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  #points .lane { grid-template-columns: minmax(0, 1fr) auto; }
  #points .stack { grid-column: 1 / -1; order: 3; }
  .share { display: inline-flex; width: 60%; }
}
@media print {
  .sheet .vault { padding-bottom: 10pt; }
  .sheet .bar { padding: 0 0 8pt; }
  .sheet .vault h1 { font-size: 17pt; color: var(--ink); }
  .sheet .day, .sheet .kind { color: var(--slate); }
  .sheet section, .sheet .figures { margin-bottom: 14pt; }
  .sheet .figures { grid-template-columns: repeat(5, 1fr); }
  .sheet .figure { padding: 8pt 0; }
  .sheet .figure-value { font-size: 18pt; }
  .sheet h2 { font-size: 13pt; }
  .track i, .stack i, .share b, .share i, .legend i, .mark { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .recipe, .lane { break-inside: avoid; }
  .recipe pre { background: none; color: var(--ink); border: 1px solid var(--paper-line); white-space: pre-wrap; }
  .recipe pre code { white-space: pre-wrap; overflow-wrap: anywhere; }
}
`;
}
