// What the command line prints in Arabic, and what it prints for the goals, a plan and its
// progress in both languages.
//
// The English summaries are tables of aligned columns. Columns do not survive in a
// terminal that turns lines around, so the Arabic says one thing on each line, and each
// line starts with a mark that sets its direction.

import { STRINGS, years } from './i18n.js';
import { tenth } from './risk.js';
import { arabic } from './arabic.js';
import { wordsFor } from './words.js';
import { WORK, DATES, toIndex, toMonth } from './plan.js';
import { goalWords, goalName, goalStory, goalsHeadline, scopeText, violationText } from './goal-words.js';
import { POLICIES } from './policies.js';
import { TEMPLATES } from './goals.js';
import { together } from './text.js';

const RIGHT = '\u200f';
const LEFT = '\u200e';
const AR = STRINGS.ar;
const RULE = '-'.repeat(48);

const say = (words) => arabic(words) ?? words;
// A path, a command or an algorithm keeps its own direction inside the line.
const own = (words) => `${LEFT}${words}${LEFT}`;
const lines = (list) => `${list.filter((line) => line !== null && line !== undefined).map((line) => (line === '' ? '' : `${RIGHT}${line}`)).join('\n')}\n`;
const list = (items) => items.join('، ');

export function makePainter(color) {
  const paint = (code) => (text) => (color ? `\u001b[${code}m${text}\u001b[0m` : String(text));
  return { bold: paint('1'), dim: paint('2'), red: paint('31'), amber: paint('33'), green: paint('32'), cyan: paint('36') };
}

const BAND = { critical: 'red', high: 'red', medium: 'amber', low: 'dim', none: 'dim', info: 'green' };

export function arabicTerminal(paint, version) {
  const { bold, dim, red, amber, green } = paint;
  const title = (name) => bold(name);
  const banded = (band, text) => (paint[BAND[band]] || dim)(text);
  const finding = (item) => [
    `  ${banded(item.severity, AR.severity[item.severity] || item.severity)}: ${say(item.title)}`,
    item.advice ? `    ${dim(say(item.advice))}` : null
  ];

  return {
    summary(scan, estate, counts) {
      const { mosca } = estate;
      const deps = scan.dependencies || [];
      const attention = deps.filter((one) => one.severity !== 'info').length;
      return lines([
        '',
        `${title('مفتاح')} ${dim(own(version))}  ${dim(own(scan.target || ''))}`,
        dim(RULE),
        scan.filesScanned === undefined ? null : `الملفات المقروءة: ${scan.filesScanned}`,
        scan.truncated ? red('هذا الفحص ناقص لأنه بلغ حد الملفات أو المجلدات، فارفع الحد بالخيار --max-files أو افحص كل مجلد وحده.') : null,
        `ما وجد من خوارزميات ومفاتيح وإعدادات: ${estate.counts.assets}`,
        deps.length ? `مكتبات التشفير: ${deps.length}${attention ? `، ${amber(`يحتاج إلى مراجعة: ${attention}`)}` : ''}` : null,
        `المشكلات: ${(scan.findings || []).length}`,
        `  ${list([red(`حرجة ${counts.critical}`), red(`عالية ${counts.high}`), amber(`متوسطة ${counts.medium}`), dim(`منخفضة ${counts.low}`), green(`معلومات ${counts.info}`)])}`,
        dim(RULE),
        `الاستعداد للحاسوب الكمي: ${banded(estate.readiness >= 70 ? 'info' : estate.readiness >= 35 ? 'medium' : 'high', `${estate.readiness} من 100`)}`,
        `  ${list([red(`ينكسر ${estate.counts.quantumBroken}`), amber(`يضعف ${estate.counts.quantumWeakened}`), green(`يصمد ${estate.counts.quantumResistant}`)])}`,
        `مدة السرية ${years('ar', mosca.shelfLife)}، ومدة الانتقال ${years('ar', mosca.migrationYears)}، والباقي ${years('ar', tenth(mosca.yearsToHorizon))}`,
        mosca.breached
          ? red(`بياناتك مكشوفة ${years('ar', tenth(mosca.deficit))}، فما يسجل اليوم يمكن أن يقرأ وهو ما زال مهما.`)
          : green(`بقي ${years('ar', tenth(Math.abs(mosca.deficit)))} قبل أن تنكشف بياناتك، وينقص هذا مع كل سنة تأخير.`),
        estate.assets.length ? dim(RULE) : null,
        estate.assets.length ? bold('الأعلى خطورة') : null,
        ...estate.assets.slice(0, 8).map((asset) => `  ${banded(asset.band, asset.score)}  ${say(asset.name)}${asset.replacement ? dim(`، البديل: ${say(asset.replacement)}`) : ''}`),
        ''
      ]);
    },

    standard(standard) {
      const { counts, total } = standard;
      const rows = standard.rows.filter((row) => row.verdict !== 'accepted');
      return lines([
        dim(RULE),
        `${bold(own(standard.name))}، ${AR.level[standard.level]}، وعدد ما حكم عليه: ${total}`,
        `  ${list([red(`غير مقبول ${counts.refused}`), amber(`يحتاج إلى قرار ${counts.look + counts.beside + counts.case}`), green(`مقبول ${counts.accepted}`)])}`,
        standard.requirements.some((one) => one.missing) ? red(`${AR.standardMissing}.`) : null,
        ...rows.slice(0, 10).map((row) => `  ${own(row.at)}  ${say(row.name)}: ${AR.ncs[row.verdict]}${row.places[0] ? dim(`، ${own(row.places[0])}`) : ''}`),
        rows.length > 10 ? dim(`  والباقي في التقرير، وعدده ${rows.length - 10}`) : null,
        ''
      ]);
    },

    estate(summary) {
      const { systems, steps, certificates, keystores, profile } = summary;
      const text = wordsFor('ar');
      return lines([
        '',
        `${title('مفتاح')} ${dim(own(version))}  ${own(summary.organisation)}`,
        dim(RULE),
        ...systems.flatMap((system) => {
          const unread = !system.assets && !system.steps.seen;
          return [
            `${bold(own(system.name))}${system.critical ? ` ${red('حرج')}` : ''}`,
            unread ? `  ${amber('لم يقرأ')}` : `  الخطورة ${banded(system.band, `${system.risk} (${AR.band[system.band]})`)}، ${system.exposed ? red(`مكشوف ${years('ar', Number(system.mosca.deficit.toFixed(1)))}`) : green('غير مكشوف')}`,
            `  الموعد: ${system.due ? own(system.due) : 'لم يحدد'}${system.worst.length ? `، وأول ما يتغير: ${list(system.worst.slice(0, 2).map(say))}` : ''}`
          ];
        }),
        dim(RULE),
        `الشهادات: ${certificates.total}، ومنها ما يبقى صالحا في ${profile.crqcYear} ومفتاحه ينكسر: ${certificates.beyond}`,
        `مخازن المفاتيح: ${keystores.total}، وحمايتها قديمة: ${keystores.old}`,
        `من الأنظمة وعددها ${systems.length}: قرئ كاملا ${steps.seen}، وله مسؤول ${steps.owned}، وله موعد ${steps.planned}، وفيه تبادل مفاتيح مقاوم ${steps.keys}، وفيه توقيع مقاوم ${steps.signatures}`,
        ...(systems.some((system) => system.gaps.length) ? [dim(RULE), amber('ما لم يره الفحص')] : []),
        ...systems.flatMap((system) => system.gaps.map((gap) => `  ${own(system.name)}: ${text.gap[gap.kind](gap.detail)}`)),
        ''
      ]);
    },

    certificate: (cert) => (cert.error
      ? lines([`${red('لم يقرأ')} ${own(cert.source)}: ${say(cert.error)}`])
      : lines([
        '',
        bold(own(cert.subject.split('\n')[0])),
        `  أصدرها: ${own(cert.issuer.split('\n')[0])}`,
        `  التوقيع: ${own(cert.signatureAlgorithm)} ${banded(cert.severity, `(${AR.classical[cert.signature.classical] || cert.signature.classical})`)}`,
        `  المفتاح: ${say(cert.publicKey.name)}`,
        `  تنتهي في: ${own(cert.validTo.slice(0, 10))} ${dim(`الأيام المتبقية: ${cert.daysLeft}`)}`,
        `  أمام الحاسوب الكمي: ${(cert.quantum === 'resistant' ? green : red)(AR.quantum[cert.quantum] || cert.quantum)}`,
        `  ${dim(say(cert.publicKey.advice))}`
      ])),

    tls(result) {
      const leaf = result.chain?.[0];
      if (!result.reachable) return lines(['', bold(own(result.endpoint)), `  ${red('لم يكتمل أي اتصال بروتوكوله TLS')}`, '']);
      return lines([
        '',
        bold(own(result.endpoint)),
        ...result.versions.map((one) => `  ${own(one.version)}: ${one.supported ? `${(one.version === 'TLSv1.3' ? green : one.version === 'TLSv1.2' ? amber : red)('مقبول')}  ${own(list([one.cipher, one.group].filter(Boolean)))}` : dim('مرفوض')}`),
        result.negotiated ? `  المتفق عليه: ${own(`${result.negotiated.version} ${result.negotiated.cipher}`)}، والمجموعة: ${result.negotiated.group ? own(result.negotiated.group) : 'لم تذكر'}` : null,
        leaf && !leaf.error ? `  الشهادة: ${own(`${leaf.publicKey.name}, ${leaf.signatureAlgorithm}`)}، والأيام المتبقية: ${leaf.daysLeft}` : null,
        '',
        ...result.findings.filter((one) => one.severity !== 'info').flatMap(finding),
        ''
      ]);
    },

    ssh(result) {
      if (!result.reachable) return lines(['', bold(own(result.endpoint)), `  ${red('لم يرد الخادم')}`, '']);
      const { algorithms } = result;
      return lines([
        '',
        bold(own(result.endpoint)),
        `  الخادم: ${own(result.banner)}`,
        algorithms ? `  تبادل المفاتيح: ${own(algorithms.kex.slice(0, 4).join(', '))}` : null,
        algorithms ? `  مفتاح الخادم: ${own(algorithms.hostKey.join(', '))}` : null,
        algorithms ? `  التشفير: ${own(algorithms.cipherServerToClient.slice(0, 4).join(', '))}` : null,
        '',
        ...(result.findings || []).flatMap(finding),
        ''
      ]);
    },

    roadmap: (roadmap) => lines([
      '',
      `${bold('خطة الانتقال')}  ${dim(`الاستعداد ${roadmap.readiness} من 100`)}`,
      '',
      bold(AR.priorityActions),
      ...roadmap.actions.flatMap((action, index) => [`  ${index + 1}. ${say(action.action)}`, `     ${dim(say(action.detail))}`]),
      ...roadmap.waves.flatMap((wave) => [
        '',
        `${bold(`المرحلة ${wave.id}: ${say(wave.name)}`)}  ${dim(say(wave.window))}`,
        `  ${dim(say(wave.goal))}`,
        ...(wave.items.length ? wave.items.map((item) => `  ${banded(item.band, item.risk)}  ${say(item.from)}، البديل: ${say(item.to)} ${dim(`(المواضع: ${item.occurrences})`)}`) : [`  ${dim(AR.noItems)}`])
      ]),
      ''
    ]),

    checklist: (result) => {
      const tone = { pass: green, fail: red, partial: amber, manual: dim };
      return lines([
        '',
        `${bold('سهولة تغيير التشفير')}  ${result.score} من 100، ${dim(AR.acrossChecks.replace('{scorable}', result.scorable).replace('{total}', result.results.length))}`,
        '',
        ...result.results.flatMap((check) => [`  ${tone[check.status](AR.status[check.status])}: ${say(check.title)}`, check.detail ? `    ${dim(say(check.detail))}` : null]),
        ''
      ]);
    },

    diff(result) {
      const moved = (change, good = true) => (change === 0 ? dim('لم يتغير') : ((good ? change > 0 : change < 0) ? green : red)(own(`${change > 0 ? '+' : ''}${change}`)));
      const names = (items) => list(items.map((item) => say(item.name)));
      return lines([
        '',
        `${bold('ما تغير')}${result.elapsedDays === null ? '' : `  ${dim(`الأيام بين الفحصين: ${result.elapsedDays}`)}`}`,
        dim(RULE),
        `الاستعداد: من ${result.readiness.before} إلى ${result.readiness.after}  ${moved(result.readiness.change)}`,
        `المشكلات: من ${result.before.findings} إلى ${result.after.findings}، ${green(`أصلح ${result.findings.resolved.length}`)}، ${(result.findings.introduced.length ? red : dim)(`جديد ${result.findings.introduced.length}`)}`,
        `ما ينكسر أمام الحاسوب الكمي: ${moved(result.quantum.quantumBroken, false)}`,
        result.horizon.marginLost > 0 ? amber(`مضى من الوقت ${years('ar', result.horizon.marginLost)}، والباقي قبل الحاسوب الكمي ${years('ar', result.horizon.yearsAfter)}`) : null,
        result.assets.worse.length ? `${bold('صار أسوأ')}: ${names(result.assets.worse)}` : null,
        result.assets.better.length ? `${bold('صار أفضل')}: ${names(result.assets.better)}` : null,
        result.assets.added.length ? `${bold('ظهر')}: ${names(result.assets.added)}` : null,
        result.assets.removed.length ? `${bold('اختفى')}: ${names(result.assets.removed)}` : null,
        ''
      ]);
    },

    baseline: (split, file) => lines([
      '',
      `خط الأساس ${own(file)}: مقبول ${split.suppressed.length}، ${(split.introduced.length ? red : green)(`جديد ${split.introduced.length}`)}${split.resolved.length ? `، أصلح ${split.resolved.length}` : ''}`,
      split.introduced.length ? bold('الجديد') : null,
      ...split.introduced.slice(0, 10).map((item) => `  ${banded(item.severity, AR.severity[item.severity])}: ${say(item.title)}  ${own(`${item.file}:${item.line}`)}`),
      split.introduced.length > 10 ? dim(`  والباقي عدده ${split.introduced.length - 10}`) : null
    ]),

    accepted: (file, n) => lines(['', `كتب ${own(file)}، وعدد المقبول ${n}`, dim('احفظ هذا الملف في المستودع، ومن الآن لا يفشل البناء إلا بما هو جديد.'), '']),
    pruned: (file, removed, left) => lines(['', `حذف من ${own(file)} ما أصلح وعدده ${removed}، وبقي مقبولا ${left}`, '']),
    wrote: (files) => lines(files.map((file) => `كتب ${own(file)}`))
  };
}

// ----------------------------------------------------------------- the goals

const STATE = { done: 'green', 'on-track': 'green', behind: 'amber', late: 'red', started: 'dim', blind: 'amber', empty: 'dim' };
const FIRST = 10;

export function goalLines(result, locale, paint) {
  const { bold, dim, amber, red } = paint;
  const rtl = locale === 'ar';
  const text = goalWords(locale);
  const { page, screen } = text;
  const own2 = rtl ? own : (words) => words;
  const tell = rtl ? say : (words) => words;
  const names = (all) => text.list(all.map(own2));
  const out = [
    '',
    bold(goalsHeadline(result, text)),
    result.readings > 1 ? text.resolved(result.closed, result.total, own2(result.from)) : text.firstReading(result.open)
  ];
  if (result.fresh) out.push(amber(screen.fresh(text.count.violations(result.fresh))));

  if (result.goals.length) {
    out.push('', bold(page.goals));
    for (const goal of result.goals) {
      const counted = goal.share !== null ? text.of(goal.closed, goal.total) : goal.state === 'empty' ? '' : page.notReadCell;
      const pace = goal.needed ? `${text.rate(goal.needed, goal.pace)}.` : '';
      out.push(
        `  ${bold(goal.name ? own2(goal.name) : goalName(goal, text))}${text.comma}${scopeText(goal.scope, text, own2)}`,
        `    ${[(paint[STATE[goal.state]] || dim)(text.state[goal.state]), counted, `${screen.target} ${own2(goal.target)}`].filter(Boolean).join(text.comma)}`,
        `    ${dim(together([...goalStory(goal, text, { when: own2, names }), pace], locale))}`
      );
    }
  }

  out.push('', bold(page.services));
  for (const service of result.services) {
    const years2 = service.unread.length === service.systems.length ? page.notReadCell : `${screen.exposed} ${service.exposed > 0 ? own2(service.exposed) : page.notExposed}`;
    out.push(`  ${own2(service.name)}: ${text.value[service.value]}${text.comma}${years2}${text.comma}${screen.open} ${service.open}${service.open && !service.covered ? `${text.comma}${amber(page.noGoal)}` : ''}`);
  }
  if (result.loose && result.goals.length) out.push(`  ${amber(page.loose(text.count.violations(result.loose)))}`);

  const first = result.violations.slice(0, FIRST);
  if (first.length) {
    out.push('', bold(screen.next));
    for (const one of first) out.push(`  ${one.stuck ? red(page.cannot) : one.month ? own2(one.month) : page.decision}  ${own2(one.system)}  ${violationText(one, text, tell, own2)}${text.comma}${dim(text.policy[one.policy][1])}`);
    if (result.violations.length > first.length) out.push(`  ${dim(screen.more(result.violations.length - first.length))}`);
  }
  if (result.unread.length) out.push('', amber(page.notReadText(names(result.unread))));
  out.push('');
  return rtl ? lines(out) : `${out.join('\n')}\n`;
}

export function suggestionLines(suggested, locale, paint, command) {
  const { bold, dim } = paint;
  const rtl = locale === 'ar';
  const text = goalWords(locale);
  const own2 = rtl ? own : (words) => words;
  const out = [bold(text.screen.suggested)];
  for (const goal of suggested) {
    out.push(`  ${bold(goalName(goal, text))}${text.comma}${scopeText(goal.scope, text, own2)}`, `    ${text.screen.open} ${goal.violations}${text.comma}${text.screen.target} ${own2(goal.target)}`, `    ${dim(text.template[goal.template][1])}`);
  }
  if (command) out.push('', dim(text.screen.write(own2(command))));
  out.push('');
  return rtl ? lines(out) : `${out.join('\n')}\n`;
}

// The goals and the policies that a file can name, with who asks for each policy
export function choiceLines(locale, paint) {
  const { bold, dim } = paint;
  const rtl = locale === 'ar';
  const text = goalWords(locale);
  const own2 = rtl ? own : (words) => words;
  const refs = (policy) => policy.refs.map((ref) => own2(`${ref.name}${ref.at ? ` ${ref.at}` : ''}`)).join(text.comma);
  const out = ['', bold(text.screen.goals)];
  for (const { id, policies } of TEMPLATES) out.push(`  ${own2(id)}: ${text.template[id][0]}`, `    ${dim(text.template[id][1])}`, `    ${dim(own2(policies.join(', ')))}`);
  out.push('', bold(text.screen.policies));
  for (const policy of POLICIES) out.push(`  ${own2(policy.id)}: ${text.policy[policy.id][0]}`, `    ${dim(refs(policy))}`);
  out.push('');
  return rtl ? lines(out) : `${out.join('\n')}\n`;
}

// ------------------------------------------------- the plan and its progress

export function planLines(plan, locale, paint) {
  const { bold, dim, red, amber, green } = paint;
  const rtl = locale === 'ar';
  const text = wordsFor(locale);
  const own2 = rtl ? own : (words) => words;
  const tell = rtl ? say : (words) => words;
  const span = (item) => own2(item.start === item.end ? item.start : `${item.start} ${rtl ? '..' : 'to'} ${item.end}`);
  const waited = (cause, waits) => text.waits[cause](text.count.months(waits[cause] || 0));
  const late = plan.systems.filter((system) => system.late);
  const soon = toMonth(toIndex(plan.start) + 2);
  const change = (item) => item.items.slice(0, 4).map((one) => (item.kind === 'find'
    ? (one.owner ? text.owner : text.gap[one.gap.kind](one.gap.detail))
    : tell(one.name))).join(text.comma);

  const out = [
    '',
    bold(plan.packages.length
      ? text.plan.headline(own2(plan.end), text.count.teams(plan.teams), late.length ? text.count.systems(late.length) : '', plan.systems.some((system) => system.due))
      : text.plan.nothing),
    ''
  ];
  const step = (item) => [
    `  ${span(item)}  ${bold(own2(item.system))}  ${text.work[item.kind]}`,
    `    ${dim(change(item))}`,
    item.cause === 'work' ? null : `    ${amber(waited(item.cause, item.waits))}`
  ];
  const first = plan.packages.filter((item) => item.start <= soon);
  if (first.length) out.push(bold(text.plan.now), ...first.flatMap(step), '');
  if (plan.packages.length > first.length) out.push(bold(text.plan.steps), ...plan.packages.filter((item) => item.start > soon).flatMap(step), '');

  out.push(bold(text.plan.systems));
  for (const system of plan.systems) {
    const state = system.unread ? amber(text.plan.notRead)
      : system.blocked ? red(text.plan.cannot)
        : !system.due ? dim(`${text.plan.col.due}: ${text.plan.notSet}`)
          : system.late ? red(text.plan.later(text.count.months(system.late))) : green(text.plan.onTime);
    out.push(`  ${own2(system.name)}: ${system.end && !system.unread ? `${own2(system.end)}${text.comma}` : ''}${state}${system.protectedFrom ? `${text.comma}${text.plan.col.safe.toLowerCase()} ${own2(system.protectedFrom)}` : ''}`);
  }
  if (plan.options.length > 1) {
    out.push('', bold(text.plan.teams));
    for (const row of plan.options) out.push(`  ${text.count.teams(row.teams)}: ${own2(row.end)}${text.comma}${text.plan.figures.late.toLowerCase()} ${row.late}${row.now ? ` ${dim('*')}` : ''}`);
  }
  out.push('', bold(text.plan.dates));
  for (const row of plan.dates) {
    const state = !row.met ? red(text.plan.no) : plan.unread.length ? amber(text.plan.notRead) : green(text.plan.yes);
    out.push(`  ${row.year} ${DATES[row.by] ? own2(DATES[row.by].name) : text.plan.own}: ${text.plan.date[row.key]}${text.comma}${state}`);
  }
  out.push('');
  return rtl ? lines(out) : `${out.filter((line) => line !== null).join('\n')}\n`;
}

export function progressLines(progress, locale, paint) {
  const { bold, dim, red, amber } = paint;
  const rtl = locale === 'ar';
  const text = wordsFor(locale);
  const own2 = rtl ? own : (words) => words;
  const tell = rtl ? say : (words) => words;
  const { total } = progress;
  const line = (name, row) => `  ${name}: ${row.share === null ? text.plan.notRead : own2(`${row.share}%`)}${text.comma}${text.progress.col.closed.toLowerCase()} ${row.closed}${text.comma}${text.progress.col.open.toLowerCase()} ${row.open}`;
  const out = [
    '',
    bold(text.progress.headline(total.closed, text.count.changes(total.first + total.found), text.count.months(Math.round(progress.months)))),
    total.open === 0 ? text.progress.done
      : progress.months < 1 ? text.progress.early
        : progress.finish ? text.progress.finish(own2(progress.finish), progress.planEnd ? own2(progress.planEnd) : text.plan.notSet) : text.progress.noPace,
    '',
    bold(text.progress.kinds),
    ...WORK.filter((kind) => progress.kinds[kind] && progress.kinds[kind].first + progress.kinds[kind].found).map((kind) => line(text.work[kind], progress.kinds[kind])),
    '',
    bold(text.progress.systems),
    ...progress.systems.map((row) => line(own2(row.name), row)),
    ''
  ];
  if (progress.behind.length) {
    out.push(red(text.progress.behind));
    for (const item of progress.behind) out.push(`  ${own2(item.end)}  ${own2(item.system)}  ${text.work[item.kind]}: ${dim(item.names.map(tell).join(text.comma))}`);
  } else out.push(text.progress.onPlan);
  if (progress.unread.length) out.push(amber(text.progress.unread(text.and(progress.unread.map(own2)))));
  if (progress.gone.length) out.push(amber(text.progress.gone(text.and(progress.gone.map(own2)))));
  out.push('');
  return rtl ? lines(out) : `${out.join('\n')}\n`;
}

export const USAGE_AR = (version, profile) => lines([
  `مفتاح ${own(version)}`,
  'جرد التشفير والاستعداد للحاسوب الكمي.',
  '',
  'الأوامر',
  ...[
    ['miftah scan <path>', 'يقرأ الشيفرة والإعدادات والشهادات في مجلد'],
    ['miftah estate <file.json>', 'يقرأ كل الأنظمة المذكورة في ملف واحد'],
    ['miftah goals <file.json>', 'يقيس أهداف الانتقال، أو يقترحها إذا لم توجد'],
    ['miftah goals list', 'يعرض الأهداف والسياسات التي تختار منها'],
    ['miftah govern <file.json>', 'يفحص الأنظمة ويضيف النتيجة إلى السجل ويقيس الأهداف'],
    ['miftah plan <file.json>', 'يكتب خطة انتقال بمواعيدها وفق القيود التي في الملف'],
    ['miftah progress <scan.json> <scan.json>', 'يقيس ما أنجز بين فحصين أو أكثر'],
    ['miftah brief <scan.json>', 'يكتب موجزا لأصحاب القرار'],
    ['miftah report <scan.json>', 'يكتب التقرير الكامل'],
    ['miftah roadmap <scan.json>', 'يرتب ما يتغير في خمس مراحل'],
    ['miftah diff <scan.json> <scan.json>', 'يبين ما تغير بين فحصين'],
    ['miftah baseline <path>', 'يقبل الموجود اليوم حتى لا يفشل البناء إلا بالجديد'],
    ['miftah checklist <scan.json>', 'يقيس سهولة تغيير التشفير'],
    ['miftah cert <path>', 'يقرأ شهادة أو مخزن مفاتيح'],
    ['miftah tls <host:port>', 'يفحص خادم TLS'],
    ['miftah ssh <host:port>', 'يفحص خادم SSH'],
    ['miftah cbom <scan.json>', 'يكتب الجرد بصيغة CycloneDX 1.6'],
    ['miftah console <scan.json>', 'يكتب صفحة تفاعلية للنتائج']
  ].map(([command, meaning]) => `  ${own(command)}  ${meaning}`),
  '',
  'أهم الخيارات',
  ...[
    ['--lang ar', 'العربية في الشاشة وفي كل ما يكتب، ومثله MIFTAH_LANG=ar في البيئة'],
    ['--json <file>', 'يحفظ النتيجة لتستخدمها بقية الأوامر'],
    ['--html <file>', 'يكتب التقرير أو الأهداف أو الخطة أو التقدم صفحة'],
    ['--csv <file>', 'يكتب خطوات الخطة أو المخالفات المفتوحة جدولا'],
    ['--history <file>', 'سجل الفحوص الذي تقاس به الأهداف'],
    ['--goals <file>', 'أهداف محفوظة في ملف وحدها'],
    ['--write <file>', 'يكتب الأهداف المقترحة في ملف'],
    ['--teams <n>', 'عدد الفرق التي تعمل في وقت واحد'],
    ['--register <file>', 'يكتب سجل أصول التشفير'],
    ['--brief <file>', 'يكتب موجز أصحاب القرار'],
    ['--standard ncs2 --level <level>', 'يحكم بالمعيار السعودي، والمستوى moderate أو advanced'],
    ['--shelf-life <n>', `سنوات سرية البيانات، والمعتاد ${profile.shelfLife}`],
    ['--migration <n>', `سنوات الانتقال، والمعتاد ${profile.migrationYears}`],
    ['--horizon <year>', `السنة المفترضة للحاسوب الكمي، والمعتاد ${profile.crqcYear}`],
    ['--fail-on <level>', 'يفشل البناء عند هذه الخطورة أو أعلى منها'],
    ['--quiet', 'لا يطبع شيئا']
  ].map(([option, meaning]) => `  ${own(option)}  ${meaning}`),
  '',
  `بقية الخيارات في ${own('miftah --help --lang en')}`
]);

// The mistakes that people make most. The rest stay in English, which is better than a
// wrong translation of a message that somebody has to act on.
const ERRORS = [
  [/^No such (?:path|file): (.+)$/, (file) => `لا يوجد ملف أو مجلد بهذا الاسم: ${own(file)}`],
  [/^A saved scan is required\./, () => `يحتاج هذا الأمر إلى فحص محفوظ، فاكتبه بالأمر ${own('miftah scan <path> --json scan.json')}`],
  [/^Give an estate file, or two/, () => 'اذكر ملف الأنظمة، أو مجلدين أو فحصين محفوظين أو أكثر.'],
  [/^Give an estate file or a saved scan/, () => 'اذكر ملف الأنظمة أو فحصا محفوظا.'],
  [/^Give two saved scans or more/, () => 'اذكر فحصين محفوظين أو أكثر، والأقدم أولا.'],
  [/^Give two scan results/, () => 'اذكر فحصين محفوظين، والأقدم أولا.'],
  [/^Give an endpoint as host:port/, () => `اذكر الخادم ومنفذه هكذا: ${own('host:443')}`],
  [/^Give a certificate file/, () => 'اذكر ملف شهادة أو مجلدا فيه شهادات.'],
  [/^(\S+) is not valid JSON: (.+)$/, (file, why) => `الملف ${own(file)} ليس بصيغة JSON صحيحة: ${own(why)}`],
  [/^(\S+) needs fixing:\n([\s\S]+)$/, (file, list) => `في الملف ${own(file)} ما يجب تصحيحه:\n${list}`],
  [/^--fail-on does not know (\S+) here\. It takes (.+)\.$/, (level, list) => `لا يعرف الخيار --fail-on القيمة ${own(level)} هنا، والمتاح: ${own(list)}`],
  [/^Give an estate file\. miftah govern/, () => `اذكر ملف الأنظمة، فالأمر ${own('miftah govern')} يفحصها كلها في كل مرة.`],
  [/^(\S+) is not a history\./, (file) => `الملف ${own(file)} ليس سجل فحوص، ويكتبه الأمر ${own('miftah govern')} مع الخيار ${own('--history')}`],
  [/^--teams has to/, () => 'يأخذ الخيار --teams عددا صحيحا من 1 إلى 100.'],
  [/^--start has to/, () => `يأخذ الخيار --start شهرا هكذا: ${own('2027-01')}`]
];

export function errorInArabic(message) {
  for (const [shape, write] of ERRORS) {
    const found = String(message).match(shape);
    if (found) return write(...found.slice(1));
  }
  return own(message);
}
