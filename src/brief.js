// The executive brief of an estate: where it stands, what is asked of the people who
// decide, the plan with its dates, and what the scan gives for the CORF controls of the
// Central Bank of Kuwait. It prints on A4, in English or Arabic.

import { STRINGS, t, years } from './i18n.js';
import { arabic } from './arabic.js';
import { STEPS } from './summary.js';
import { BRIEF } from './brief-words.js';
import { CORF, corfRows } from './corf.js';
import { severityChip, styles, table } from './report.js';
import { asHtml, cased, escapeHtml, voice } from './text.js';

export { BRIEF };

const one = (n) => Math.round(n * 10) / 10;

// What the people who decide are asked for, the most pressing first
export function asksOf(summary) {
  const { systems, plan, suppliers, late } = summary;
  const names = (test) => systems.filter(test).map((system) => system.name);
  const asks = [
    { key: 'weak', names: names((system) => system.weakToday), by: plan[0].by },
    { key: 'gaps', names: names((system) => system.gaps.length) },
    { key: 'keys', names: names((system) => system.critical && system.exposed && !system.steps.keys), by: plan[2].by },
    { key: 'late', names: late, by: String(summary.profile.crqcYear) },
    { key: 'owner', names: names((system) => !system.steps.owned) },
    { key: 'due', names: names((system) => !system.due) },
    { key: 'suppliers', names: suppliers }
  ].filter((ask) => ask.names.length);
  return asks.length ? asks : [{ key: 'none', names: [] }];
}

export function toBrief(summary, locale = 'en') {
  const text = BRIEF[locale] || BRIEF.en;
  const rtl = locale === 'ar';
  const dir = STRINGS[locale] ? STRINGS[locale].dir : 'ltr';
  const L = (key) => t(locale, key);
  // A date with hyphens turns around inside Arabic, so it is set apart.
  const put = (words) => asHtml(String(words), locale).replace(/<span class="nb">(\d{4}-\d\d-\d\d)<\/span>/g, '<bdi dir="ltr" class="nb">$1</bdi>');
  const { isolate, system: whole, named } = voice(locale);
  const say = (words) => put(rtl ? arabic(words) ?? words : words);

  // A month in words, and a year on its own as it is
  const when = (date) => (/^\d{4}$/.test(date) ? date
    : new Intl.DateTimeFormat(rtl ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`)));

  // Names come from the estate file, so they are escaped on their own and set apart from
  // the direction of the sentence. The sentence is written with a mark in their place.
  const fill = (write, names, ...rest) => {
    const list = names.map(named);
    const joined = rtl ? list.join(' و')
      : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || '';
    return write('\u0001', ...rest).map((line) => put(line).replace('\u0001', () => joined));
  };

  const { systems, steps, certificates, keystores, plan, profile, longest } = summary;
  const read = systems.filter((system) => system.assets || system.steps.seen);
  const headline = !read.length ? text.unread
    : summary.exposed ? text.exposed(summary.exposed, read.length, profile.crqcYear) : text.clear(read.length, profile.crqcYear);
  const [lead] = longest
    ? fill((name) => [text.longest(name, longest.data ? '\u0002' : '', years(locale, one(longest.mosca.deficit)))], [longest.name])
    : [''];

  const asks = asksOf(summary).map(({ key, names, by }) => {
    const [what, why] = fill(text.ask[key], names, by ? when(by) : undefined);
    return `<li><strong>${what}</strong><span class="note">${why}</span></li>`;
  }).join('\n');

  const rows = systems.map((system) => {
    const unread = !system.assets && !system.steps.seen;
    const note = [system.owner || text.noOwner, system.data].filter(Boolean).map(isolate).join(rtl ? '، ' : ', ');
    return [
      `<strong>${whole(system.name)}</strong>${system.critical ? ` <span class="critical">${escapeHtml(text.criticalWord)}</span>` : ''}<span class="note">${note}</span>`,
      escapeHtml(years(locale, system.shelfLife)),
      unread ? `<span class="quiet">${escapeHtml(cased(text.notRead))}</span>` : system.exposed ? `<strong class="gap">${one(system.mosca.deficit)}</strong>` : `<span class="quiet">${escapeHtml(cased(text.no))}</span>`,
      unread || system.band === 'none' ? '' : `${severityChip(L(`severity.${system.band}`), system.band)} <span class="score">${system.risk}</span>`,
      system.worst.slice(0, 2).map((name) => say(name)).join(rtl ? '، ' : ', '),
      system.due ? escapeHtml(when(system.due)) : `<span class="unset">${escapeHtml(cased(text.noDate))}</span>`
    ];
  });

  const journey = STEPS.map((step) => `<li><span>${put(text.step[step])}</span><i><b style="width:${Math.round((steps[step] / systems.length) * 100)}%"></b></i><em>${escapeHtml(text.of(steps[step], systems.length))}</em></li>`).join('\n');

  const planRows = plan.filter((wave) => wave.items || wave.key === 'inventory').map((wave) => [
    escapeHtml(when(wave.by)), `<strong>${say(wave.name)}</strong>`, wave.items ? String(wave.items) : '', wave.systems ? String(wave.systems) : ''
  ]);

  const facts = [
    [text.cert.total, certificates.total], [text.cert.broken, certificates.broken], [text.cert.beyond(profile.crqcYear), certificates.beyond],
    [text.cert.short, certificates.shortKey], [text.cert.expired, certificates.expired], [text.cert.soon, certificates.soon],
    [text.cert.shared, certificates.shared], [text.cert.stores, keystores.total], [text.cert.old, keystores.old]
  ].map(([label, value]) => `<div><dt>${put(label)}</dt><dd>${value}</dd></div>`).join('');

  const corf = corfRows(summary, voice(locale).day).map(({ id, page, key, state, numbers }) => [
    `<strong class="nb">${id}</strong><span class="note">${escapeHtml(text.page(page))}</span>`,
    put(text.control[key][0]), put(text.control[key][1](numbers)), `<span class="state-${state}">${escapeHtml(cased(text.state[state]))}</span>`
  ]);

  const gaps = systems.flatMap((system) => system.gaps.map(({ kind, detail }) => {
    const [line] = fill((mark) => [text.gap[kind](mark)], [detail]);
    return `<li>${whole(system.name)}: ${line}</li>`;
  }));

  const figures = [
    [text.figures.systems, systems.length], [text.figures.critical, summary.critical], [text.figures.exposed, summary.exposed],
    [text.figures.weak, summary.weakToday], [text.figures.readiness, `${summary.readiness}<small> / 100</small>`]
  ].map(([label, value]) => `<div class="figure"><span class="figure-value"><bdi dir="ltr">${value}</bdi></span><span class="figure-label">${escapeHtml(label)}</span></div>`).join('');

  return `<!doctype html>
<html lang="${rtl ? 'ar' : 'en'}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(text.title)}</title>
<style>
${styles()}
</style>
</head>
<body class="brief">
<div class="vault"><div class="inner">
  <header class="bar">
    <div class="brand"><span class="wordmark">${escapeHtml(summary.organisation || 'Miftah')}</span></div>
    <span class="day">${escapeHtml(voice(locale).day(summary.generatedAt))}</span>
  </header>
  <p class="kind">${put(text.title)}</p>
  <h1>${put(headline)}</h1>
  ${lead ? `<p class="verdict">${lead.replace('\u0002', () => isolate(longest.data))}</p>` : ''}
</div></div>
<main>
  <section class="figures">${figures}</section>
  <section id="asks"><h2>${escapeHtml(text.asks)}</h2><ol>${asks}</ol></section>
  <section id="systems"><h2>${escapeHtml(text.systems)}</h2><p>${escapeHtml(text.order)}</p>
  ${table([
    [text.col.system, 'c-system', 'line'], [text.col.secret, 'c-secret', 'named'], [text.col.gap, 'c-gap', 'named'],
    [text.col.risk, 'c-risk', 'named'], [text.col.first, 'c-first', 'line named'], [text.col.due, 'c-due', 'named']
  ], rows)}</section>
  <section id="plan"><h2>${escapeHtml(text.plan)}</h2>
  ${table([[text.planCol.by, 'c-by'], [text.planCol.what, 'c-what', 'line'], [text.planCol.items, 'c-num', 'named'], [text.planCol.systems, 'c-num', 'named']], planRows)}</section>
  <section id="journey"><h2>${escapeHtml(text.journey)}</h2><ul>${journey}</ul></section>
  <section id="certificates-count"><h2>${escapeHtml(text.certificates)}</h2><dl class="facts">${facts}</dl></section>
  <section id="corf"><h2>${put(text.corf)}</h2><p>${put(text.corfText)} <a href="${CORF.url}">${CORF.name}</a></p>
  ${table([[text.corfCol.id, 'c-id'], [text.corfCol.asks, 'c-asks', 'line'], [text.corfCol.gives, 'c-gives', 'line'], [text.corfCol.state, 'c-state', 'named']], corf)}</section>
  ${gaps.length ? `<section id="gaps"><h2>${escapeHtml(text.gaps)}</h2><ul>${gaps.join('')}</ul></section>` : ''}
  <footer><p>${put(text.method(profile.crqcYear))}</p></footer>
</main>
</body>
</html>`;
}

export default toBrief;
