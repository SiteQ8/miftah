// The executive brief of an estate: where it stands, what is asked of the people who
// decide, the plan with its dates, and what the scan gives for the CORF controls of the
// Central Bank of Kuwait. It prints on A4, in English or Arabic.

import { STRINGS, t, years } from './i18n.js';
import { arabic } from './arabic.js';
import { STEPS } from './estate.js';
import { CORF, corfRows } from './corf.js';
import { escapeHtml, asHtml, severityChip, styles, table } from './report.js';

const one = (n) => Math.round(n * 10) / 10;

export const BRIEF = {
  en: {
    title: 'The move to post quantum cryptography',
    exposed: (n, all, year) => `${n === all && n > 1 ? 'All' : `${n} of the`} ${all} ${all === 1 ? 'system' : 'systems'} read ${n === 1 ? 'holds' : 'hold'} data that a quantum computer in ${year} could open while it still matters`,
    clear: (all, year) => `Nothing in the ${all} ${all === 1 ? 'system' : 'systems'} read is exposed to a quantum computer in ${year}`,
    unread: 'No system could be read',
    longest: (name, data, gap) => `The longest gap is in ${name}, where secrecy and migration together run ${gap} past that year.${data ? ` What it holds: ${data}.` : ''}`,
    figures: { systems: 'Systems', critical: 'Critical systems', exposed: 'Exposed systems', weak: 'With something weak today', readiness: 'Readiness' },
    asks: 'What needs a decision',
    ask: {
      weak: (names, by) => [`Fix what is weak today in ${names} by ${by}`, 'This needs no quantum computer to do harm.'],
      gaps: (names) => [`Have ${names} read in full`, 'Until then this brief is silent on what is in there.'],
      keys: (names, by) => [`Approve the change of key exchange in ${names} by ${by}`, 'Critical, and traffic recorded today can be read later.'],
      owner: (names) => [`Name an owner and the data for ${names}`, 'Nobody can set the years of secrecy for data that is not named.'],
      due: (names) => [`Set a date for the move of ${names}`, 'A plan without a date cannot be followed up.'],
      late: (names, year) => [`Bring the date of ${names} forward`, `The date set now is in or after ${year}, the year assumed for the quantum computer.`],
      suppliers: (names) => [`Ask ${names} when they will support ML-KEM and ML-DSA`, 'Their dates decide part of yours.'],
      none: () => ['Nothing in this run', 'Keep the scan running and compare it with the next one.']
    },
    systems: 'The systems',
    order: 'Critical systems first, then by risk.',
    col: { system: 'System', secret: 'Must stay secret', gap: 'Years exposed', risk: 'Risk', first: 'First to change', due: 'Date of the move' },
    criticalWord: 'critical', noOwner: 'no owner named', notRead: 'not read', noDate: 'not set', no: 'none',
    journey: 'How far the move has come',
    step: {
      seen: 'Read in full', owned: 'Owner and data named', dated: 'Years of secrecy set', planned: 'Date of the move set',
      keys: 'A post quantum key exchange found', signatures: 'A post quantum signature found'
    },
    of: (n, all) => `${n} of ${all}`,
    plan: 'The plan',
    planCol: { by: 'Done by', what: 'Step', items: 'To change', systems: 'Systems' },
    certificates: 'Certificates and keystores',
    cert: {
      total: 'Certificates', broken: 'With a key that a quantum computer breaks', beyond: (year) => `Of those, still valid in ${year}`,
      short: 'Weak today', expired: 'Expired', soon: 'Expire within 90 days', shared: 'Used by more than one system', stores: 'Keystores', old: 'Keystores with old protection'
    },
    corf: 'For the CORF assessor',
    corfText: 'What this scan gives for the controls on cryptography and quantum computing in the framework of the Central Bank of Kuwait. The wording is a summary of ours, and the official document is what counts.',
    corfCol: { id: 'Control', asks: 'What it asks', gives: 'What this scan gives', state: 'Evidence' },
    state: { gives: 'from the scan', part: 'in part', person: 'from a person' },
    page: (n) => `page ${n}`,
    control: {
      policy: ['A cryptography policy, approved and reviewed every year', () => 'Nothing. Attach the policy and the date of its last review.'],
      keys: ['Procedures for strength, for the life of keys and for access to the key store', (n) => `Keystores found: ${n.stores}, with old protection: ${n.old}. Rotation and dual control need the records of the key owners.`],
      length: ['Key lengths by current practice, reviewed every year', (n) => `Systems with something weak today: ${n.weak}. Certificates that are weak today: ${n.short} of ${n.certs}.`],
      use: ['Encryption of sensitive data in files, networks, applications and backups', () => 'The algorithms found and where. Databases and backups need another check.'],
      adopt: ['A start on quantum resistant algorithms', (n) => `Systems with a post quantum key exchange: ${n.keys} of ${n.systems}. With a post quantum signature: ${n.signatures}.`],
      assess: ['A periodic assessment of cryptography against quantum computing', (n) => `This assessment, dated ${n.date}. Keep each one, and miftah diff shows what changed.`],
      strategy: ['A quantum readiness strategy with timelines, critical systems and data, third parties and preparedness', (n) => `The plan above, ${n.critical} critical systems, ${n.suppliers} suppliers. Systems with a date: ${n.planned} of ${n.systems}. With an owner: ${n.owned}.`],
      test: ['Tests of the new algorithms before they go live', () => 'Nothing. Attach the results from the test environment.'],
      thirdPolicy: ['An encryption policy at each third party', () => 'Nothing. Ask each supplier for it.'],
      thirdTransit: ['Strong protocols, such as TLS 1.2 or later, where third parties send personal data', (n) => (n.suppliers ? `The endpoints named for ${n.suppliers} suppliers, where they were given.` : 'No supplier is named in the estate file.')]
    },
    gaps: 'What this scan did not see',
    gap: {
      missing: (detail) => `${detail} is not there`, truncated: () => 'the limit of files or folders was reached',
      keystore: (detail) => `the keystore ${detail} was not read in full`, endpoint: (detail) => `${detail} did not answer`, nothing: () => 'nothing to read was found'
    },
    method: (year) => `The year ${year} is a planning assumption and not a forecast. A system counts as exposed when the years its data must stay secret and the years of its migration together pass that year, and something that keeps data secret in it can be broken. The scan reads code, settings, certificates and the endpoints it was given, so cryptography inside bought products has to come from the supplier.`
  },
  ar: {
    title: 'الانتقال إلى التشفير المقاوم للحاسوب الكمي',
    exposed: (n, all, year) => `في ${n === all ? 'كل' : `${n} من`} الأنظمة المقروءة وعددها ${all} بيانات يستطيع حاسوب كمي في سنة ${year} أن يكشفها وهي ما زالت مهمة`,
    clear: (all, year) => `لا شيء في الأنظمة المقروءة وعددها ${all} ينكشف أمام حاسوب كمي في سنة ${year}`,
    unread: 'لم يقرأ أي نظام',
    longest: (name, data, gap) => `أطول مدة في ${name}، إذ تتجاوز سنوات السرية وسنوات الانتقال معا تلك السنة بمقدار ${gap}${data ? `، وفيه: ${data}` : ''}.`,
    figures: { systems: 'الأنظمة', critical: 'الأنظمة الحرجة', exposed: 'الأنظمة المكشوفة', weak: 'أنظمة فيها ضعف اليوم', readiness: 'الجاهزية' },
    asks: 'ما يحتاج إلى قرار',
    ask: {
      weak: (names, by) => [`معالجة ما هو ضعيف اليوم في ${names} قبل نهاية ${by}`, 'ضرره قائم الآن ولا ينتظر حاسوبا كميا.'],
      gaps: (names) => [`استكمال فحص ${names}`, 'لا يقول هذا الموجز شيئا عما لم يقرأ.'],
      keys: (names, by) => [`اعتماد تغيير تبادل المفاتيح في ${names} قبل نهاية ${by}`, 'أهميتها حرجة، وما يسجل من الاتصالات اليوم يمكن أن يقرأ لاحقا.'],
      owner: (names) => [`تسمية المسؤول والبيانات في ${names}`, 'لا يمكن تحديد سنوات السرية لبيانات غير معروفة.'],
      due: (names) => [`تحديد موعد الانتقال في ${names}`, 'لا يمكن متابعة خطة بلا موعد.'],
      late: (names, year) => [`تقديم موعد ${names}`, `الموعد الحالي في سنة ${year} أو بعدها، وهي السنة المفترضة للحاسوب الكمي.`],
      suppliers: (names) => [`سؤال ${names} عن موعد دعم ML-KEM وML-DSA`, 'مواعيد الموردين تحدد جزءا من مواعيدك.'],
      none: () => ['لا شيء في هذا الفحص', 'أبق الفحص مستمرا وقارنه بما يليه.']
    },
    systems: 'الأنظمة',
    order: 'الأنظمة الحرجة أولا ثم الأعلى خطورة.',
    col: { system: 'النظام', secret: 'مدة السرية', gap: 'سنوات الانكشاف', risk: 'الخطورة', first: 'أول ما يتغير', due: 'موعد الانتقال' },
    criticalWord: 'حرج', noOwner: 'لم يسم مسؤول', notRead: 'لم يقرأ', noDate: 'لم يحدد', no: 'لا يوجد',
    journey: 'أين وصل الانتقال',
    step: {
      seen: 'قرئ كاملا', owned: 'سمي المسؤول والبيانات', dated: 'حددت سنوات السرية', planned: 'حدد موعد الانتقال',
      keys: 'وجد فيه تبادل مفاتيح مقاوم للحاسوب الكمي', signatures: 'وجد فيه توقيع مقاوم للحاسوب الكمي'
    },
    of: (n, all) => `${n} من ${all}`,
    plan: 'الخطة',
    planCol: { by: 'تنتهي في', what: 'الخطوة', items: 'ما يتغير', systems: 'الأنظمة' },
    certificates: 'الشهادات ومخازن المفاتيح',
    cert: {
      total: 'الشهادات', broken: 'مفتاحها يكسره الحاسوب الكمي', beyond: (year) => `ومنها ما يبقى صالحا في سنة ${year}`,
      short: 'ضعيفة اليوم', expired: 'منتهية', soon: 'تنتهي خلال 90 يوما', shared: 'مستخدمة في أكثر من نظام', stores: 'مخازن المفاتيح', old: 'مخازن حمايتها قديمة'
    },
    corf: 'لمقيم إطار CORF',
    corfText: 'ما يقدمه هذا الفحص لضوابط التشفير والحوسبة الكمية في إطار المرونة السيبرانية والتشغيلية الصادر عن بنك الكويت المركزي، والصياغة هنا ملخص من عملنا، أما المرجع فهو الوثيقة الرسمية.',
    corfCol: { id: 'الضابط', asks: 'ما يطلبه', gives: 'ما يقدمه هذا الفحص', state: 'الدليل' },
    state: { gives: 'من الفحص', part: 'جزء منه', person: 'من المختص' },
    page: (n) => `صفحة ${n}`,
    control: {
      policy: ['سياسة تشفير معتمدة تراجع كل سنة', () => 'لا شيء، فأرفق السياسة وتاريخ آخر مراجعة لها.'],
      keys: ['إجراءات لقوة التشفير ودورة حياة المفاتيح والدخول إلى مخزنها', (n) => `مخازن المفاتيح: ${n.stores}، وحمايتها قديمة في ${n.old}، أما تدوير المفاتيح والرقابة المزدوجة فدليلهما سجلات المسؤولين عنها.`],
      length: ['أطوال مفاتيح وفق الممارسات الحالية تراجع كل سنة', (n) => `أنظمة فيها ضعف اليوم: ${n.weak}، وشهادات ضعيفة اليوم: ${n.short} من ${n.certs}.`],
      use: ['تشفير البيانات الحساسة في الملفات والشبكات والتطبيقات والنسخ الاحتياطية', () => 'الخوارزميات الموجودة ومواضعها، أما قواعد البيانات والنسخ الاحتياطية فتحتاج إلى فحص آخر.'],
      adopt: ['البدء في استخدام خوارزميات مقاومة للحاسوب الكمي', (n) => `أنظمة فيها تبادل مفاتيح مقاوم: ${n.keys} من ${n.systems}، وأنظمة فيها توقيع مقاوم: ${n.signatures}.`],
      assess: ['تقييم دوري للتشفير أمام الحوسبة الكمية', (n) => `هذا التقييم بتاريخ ${n.date}، فاحتفظ بكل تقييم، ويبين الأمر miftah diff ما تغير بينها.`],
      strategy: ['استراتيجية للجاهزية الكمية فيها المواعيد والأنظمة والبيانات الحرجة والأطراف الخارجية والاستعداد التشغيلي', (n) => `الخطة أعلاه، والأنظمة الحرجة: ${n.critical}، والموردون: ${n.suppliers}، وأنظمة لها موعد: ${n.planned} من ${n.systems}، وأنظمة لها مسؤول: ${n.owned}.`],
      test: ['اختبار الخوارزميات الجديدة قبل تشغيلها', () => 'لا شيء، فأرفق نتائج بيئة الاختبار.'],
      thirdPolicy: ['سياسة تشفير لدى كل طرف خارجي', () => 'لا شيء، فاطلبها من كل مورد.'],
      thirdTransit: ['بروتوكولات قوية مثل TLS 1.2 أو أحدث حين يرسل الطرف الخارجي بيانات شخصية', (n) => (n.suppliers ? `الخوادم المذكورة للموردين وعددهم ${n.suppliers} حيث ذكرت.` : 'لم يذكر أي مورد في ملف الأنظمة.')]
    },
    gaps: 'ما لم يره هذا الفحص',
    gap: {
      missing: (detail) => `الملف أو المجلد ${detail} غير موجود`, truncated: () => 'بلغ الفحص حد الملفات أو المجلدات',
      keystore: (detail) => `لم يقرأ مخزن المفاتيح ${detail} كاملا`, endpoint: (detail) => `لم يرد ${detail}`, nothing: () => 'لم يوجد ما يقرأ'
    },
    method: (year) => `سنة ${year} افتراض للتخطيط وليست توقعا، ويعد النظام مكشوفا إذا تجاوزت سنوات سرية بياناته وسنوات انتقاله معا تلك السنة وكان فيه تشفير يحفظ السرية ويمكن كسره، ويقرأ الفحص الشيفرة والإعدادات والشهادات والخوادم التي ذكرت له، أما التشفير داخل المنتجات المشتراة فيسأل عنه المورد.`
  }
};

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
  const isolate = (words) => `<bdi>${escapeHtml(words)}</bdi>`;
  const say = (words) => put(rtl ? arabic(words) ?? words : words);

  // A month in words, and a year on its own as it is
  const when = (date) => (/^\d{4}$/.test(date) ? date
    : new Intl.DateTimeFormat(rtl ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`)));

  // Names come from the estate file, so they are escaped on their own and set apart from
  // the direction of the sentence. The sentence is written with a mark in their place.
  const fill = (write, names, ...rest) => {
    const list = names.map(isolate);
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
      `<strong>${isolate(system.name)}</strong>${system.critical ? ` <span class="critical">${escapeHtml(text.criticalWord)}</span>` : ''}<span class="note">${note}</span>`,
      escapeHtml(years(locale, system.shelfLife)),
      unread ? escapeHtml(text.notRead) : system.exposed ? `<strong class="gap">${one(system.mosca.deficit)}</strong>` : escapeHtml(text.no),
      unread || system.band === 'none' ? '' : `${severityChip(L(`severity.${system.band}`), system.band)} <span class="score">${system.risk}</span>`,
      system.worst.slice(0, 2).map((name) => say(name)).join(rtl ? '، ' : ', '),
      system.due ? escapeHtml(when(system.due)) : `<span class="unset">${escapeHtml(text.noDate)}</span>`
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

  const corf = corfRows(summary).map(({ id, page, key, state, numbers }) => [
    `<strong class="nb">${id}</strong><span class="note">${escapeHtml(text.page(page))}</span>`,
    put(text.control[key][0]), put(text.control[key][1](numbers)), `<span class="state-${state}">${escapeHtml(text.state[state])}</span>`
  ]);

  const gaps = systems.flatMap((system) => system.gaps.map(({ kind, detail }) => {
    const [line] = fill((mark) => [text.gap[kind](mark)], [detail]);
    return `<li>${isolate(system.name)}: ${line}</li>`;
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
${styles(dir)}
${briefStyles(dir)}
</style>
</head>
<body class="brief">
<div class="vault"><div class="inner">
  <header class="bar">
    <div class="brand"><span class="wordmark">${escapeHtml(summary.organisation || 'Miftah')}</span></div>
    <span class="day">${escapeHtml(summary.generatedAt.slice(0, 10))}</span>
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

function briefStyles(dir) {
  const end = dir === 'rtl' ? 'left' : 'right';
  return `
.brief .bar { padding-bottom: 26px; }
.brief .day, .brief .kind { color: var(--on-vault-dim); }
.brief .kind { margin: 0 0 6px; }
.brief .vault h1 { font-size: 30px; max-width: 30em; margin: 0; text-wrap: balance; }
.brief section { margin-bottom: 44px; }
.brief .figures { margin-bottom: 40px; }
.critical { color: var(--alarm-deep); font-size: 13px; font-weight: 600; }
.gap { color: var(--alarm-deep); }
.score, .unset, .state-person { color: var(--slate); }
.state-gives { color: var(--live-deep); font-weight: 600; }
#systems col.c-system { width: 30%; }
#systems col.c-secret { width: 12%; }
#systems col.c-gap { width: 12%; }
#systems col.c-risk { width: 14%; }
#systems col.c-first { width: 17%; }
#systems col.c-due { width: 15%; }
#plan col.c-by { width: 22%; }
#plan col.c-what { width: 48%; }
#plan col.c-num { width: 15%; }
#corf col.c-id { width: 10%; }
#corf col.c-asks { width: 34%; }
#corf col.c-gives { width: 43%; }
#corf col.c-state { width: 13%; }
#journey ul { list-style: none; padding: 0; max-width: none; }
#journey li { display: grid; grid-template-columns: minmax(0, 24em) minmax(60px, 1fr) 5em; align-items: center; gap: 16px; margin: 0; padding: 9px 0; border-bottom: 1px solid var(--paper-line); }
#journey i { height: 8px; background: var(--paper-line); }
#journey b { display: block; height: 8px; background: var(--live-deep); }
#journey em { font-style: normal; text-align: ${end}; }
.facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 0 40px; margin: 0; }
.facts div { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-bottom: 1px solid var(--paper-line); }
.facts dd { margin: 0; font-weight: 600; }
footer { color: var(--slate); font-size: 14px; }
@media (max-width: 620px) {
  .brief .vault h1 { font-size: 23px; }
  .brief .figures { grid-template-columns: 1fr 1fr; }
  #journey li { grid-template-columns: 1fr auto; gap: 4px 12px; }
  #journey i { order: 3; grid-column: 1 / -1; }
}
@media print {
  .brief .vault { padding-bottom: 10pt; }
  .brief .bar { padding: 0 0 8pt; }
  .brief .vault h1 { font-size: 17pt; color: var(--ink); }
  .brief .day, .brief .kind { color: var(--slate); }
  .brief section, .brief .figures { margin-bottom: 12pt; }
  .brief .figures { grid-template-columns: repeat(5, 1fr); }
  .brief .figure { padding: 8pt 0; }
  .brief .figure-value { font-size: 18pt; }
  .brief h2 { font-size: 13pt; margin-bottom: 4pt; }
  .brief li { margin-bottom: 5pt; }
  .brief td { padding-top: 5px; padding-bottom: 5px; }
  #journey li, .facts div { padding: 4pt 0; margin: 0; }
  .facts { grid-template-columns: 1fr 1fr; }
  #journey, .facts { break-inside: avoid; }
  #corf { break-before: page; }
  footer { font-size: 9pt; }
}
`;
}

export default toBrief;
