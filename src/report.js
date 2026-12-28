// Reports.
// One assembled model, two renderers. Markdown for the pull request and the
// ticket, HTML for the person who has to present it.

import { t, years, STRINGS } from './i18n.js';
import { arabic, counted as inArabic } from './arabic.js';
import { scoreEstate, band } from './risk.js';
import { buildRoadmap } from './roadmap.js';
import { runChecklist } from './agility.js';
import { horizonStrip } from './timeline.js';
import { THEME, SANS, SANS_AR, MONO, severityColour, shareColour, verdictText, readableOn } from './theme.js';
import { countBySeverity } from './scan.js';
import { NCS2, against, adviceOf, insteadOfAsset } from './ncs2.js';

// `level` is a level of the Saudi standard. It adds the part on the standard, and the
// replacements of the whole report become what that level accepts.
export function assemble(scan, profile = {}, now = new Date(), { level = levelIn(scan) } = {}) {
  const estate = scoreEstate(scan.assets || [], profile, now);
  const roadmap = buildRoadmap(scan, profile, now, level);
  const agility = runChecklist(scan);
  return {
    scan,
    estate,
    roadmap,
    agility,
    level,
    standard: level ? against(scan, level) : null,
    severity: countBySeverity(scan.findings || []),
    generatedAt: now.toISOString()
  };
}

// The level a saved scan was judged at
export function levelIn(scan) {
  return scan.standard && scan.standard.standard === NCS2.id ? scan.standard.level : null;
}

const replacementOf = (asset, level) => (level && insteadOfAsset(asset, level)) || asset.replacement;
const adviceFor = (finding, level) => (level && adviceOf(finding, level)) || finding.advice;

export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// The words of the scan in the language of the report. What has no Arabic yet
// stays in English rather than going missing.
function speaker(locale) {
  return (text) => (locale === 'ar' ? arabic(text) ?? String(text ?? '') : String(text ?? ''));
}

// Latin text inside an Arabic page keeps its own direction.
export function asHtml(text, locale) {
  const value = String(text ?? '');
  if (/^miftah /.test(value)) return `<code>${escapeHtml(value)}</code>`;
  // AES-256-GCM is one word, so it does not break at its hyphens.
  const html = escapeHtml(value)
    .replace(/(^|\s)(--[a-z][a-z-]*)/g, '$1<code>$2</code>')
    .replace(/(?<![\w-])[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, '<span class="nb">$&</span>');
  return locale === 'ar' && value && !/[\u0600-\u06ff]/.test(value) ? `<bdi dir="ltr">${html}</bdi>` : html;
}

const counted = (severity, L, locale) => ['critical', 'high', 'medium', 'low', 'info']
  .map((level) => `${L(`severity.${level}`)} ${severity[level]}`)
  .join(locale === 'ar' ? '، ' : ', ');

function escapeCell(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

// The part on the standard and the part on the circular, in the words of one language.
// Both renderers write the same rows.
function standardParts(standard, locale) {
  const L = (key, vars) => t(locale, key, vars);
  const say = speaker(locale);
  const { counts, total } = standard;
  const level = L(`level.${standard.level}`);
  const list = (names) => names.map(say).join(locale === 'ar' ? ' و' : ', ');
  const open = counts.look + counts.beside + counts.case;
  const found = locale === 'ar' ? inArabic(total, 'استخداما واحدا', 'استخدامين', 'استخدامات', 'استخداما', 'استخدام') : total;

  const share = (requirement) => {
    if (requirement.missing) return L('standardMissing');
    if (requirement.id === 'pq' && requirement.state === 'open') return L('standardBegun');
    return [[L('ncs.refused'), requirement.refused], [L('state.open'), requirement.open], [L('ncs.accepted'), requirement.accepted]]
      .filter(([, names]) => names.length)
      .map(([word, names]) => `${word} ${names.length}`)
      .join(locale === 'ar' ? '، ' : ', ');
  };

  return {
    level,
    intro: L('standardIntro', { level }),
    verdict: L('standardVerdict', { level, refused: counts.refused, total: found, open, accepted: counts.accepted }),
    requirements: standard.requirements.map((requirement) => ({
      at: requirement.at, name: say(requirement.name), state: requirement.state, found: share(requirement)
    })),
    changes: standard.rows.filter((row) => row.verdict !== 'accepted').map((row) => ({
      verdict: row.verdict, name: row.name, why: row.why.join(' '), at: row.at, places: row.places, more: row.uses - row.places.length, instead: row.instead
    })),
    accepted: list(standard.rows.filter((row) => row.verdict === 'accepted').map((row) => row.name)),
    aside: list(standard.aside),
    certificates: standard.certificates.map((cert) => ({
      subject: cert.subject,
      role: L(`role.${cert.role}`),
      faults: cert.faults.map((fault) => `${say(fault.why).replace(/\.$/, '')} (${locale === 'ar' ? '\u200e' : ''}${fault.at}).`)
    })),
    unseen: Object.values(L('unseen')),
    circular: Object.values(L('circular')).map(({ asks, due, gives, adds }) => [asks, due, gives, adds])
  };
}

// ------------------------------------------------------------------ markdown

function standardMarkdown(standard, locale, out) {
  const L = (key, vars) => t(locale, key, vars);
  const say = speaker(locale);
  const parts = standardParts(standard, locale);
  const rows = (headings, body) => {
    out.push(`| ${headings.map((key) => L(key)).join(' | ')} |`);
    out.push(`|${' --- |'.repeat(headings.length)}`);
    for (const row of body) out.push(`| ${row.map(escapeCell).join(' | ')} |`);
    out.push('');
  };

  out.push(`## ${L('sectionStandard')}`, '', parts.intro, '', parts.verdict, '');
  out.push(`### ${L('standardRequirements')}`, '');
  rows(['colSection', 'colRequirement', 'colState', 'colFound'], parts.requirements.map((r) => [r.at, r.name, L(`state.${r.state}`), r.found]));
  if (parts.changes.length) {
    out.push(`### ${L('standardChanges')}`, '');
    rows(['colVerdict', 'colUse', 'colSection', 'colLocation', 'colInstead'], parts.changes.map((row) => [
      L(`ncs.${row.verdict}`), `**${say(row.name)}** ${say(row.why)}`, row.at,
      row.places.map((place) => `\`${place}\``).join(' ') + (row.more > 0 ? ` +${row.more}` : ''), say(row.instead)
    ]));
  }
  if (parts.certificates.length) {
    out.push(`### ${L('standardCertificates')}`, '');
    rows(['colCertificate', 'colRole', 'colLacks'], parts.certificates.map((cert) => [cert.subject, cert.role, cert.faults.join(' ') || L('ncs.accepted')]));
  }
  if (parts.accepted) out.push(L('standardAccepted', { names: parts.accepted }), '');
  if (parts.aside) out.push(L('standardAside', { names: parts.aside }), '');
  out.push(`### ${L('standardUnseen')}`, '', ...parts.unseen.map((text) => `- ${text}`), '');
  out.push(L('standardRead'), '', `[${L('standardLink')}](${NCS2.page[locale] || NCS2.page.en})`, '');

  out.push(`## ${L('sectionCircular')}`, '', L('circularIntro', { number: NCS2.circular.number }), '');
  rows(['colAsks', 'colDue', 'colGives', 'colAdds'], parts.circular);
  out.push(`[${L('circularLink')}](${NCS2.circular.page})`, '');
}

export function toMarkdown(model, locale = 'en') {
  const L = (key, vars) => t(locale, key, vars);
  const say = speaker(locale);
  const { scan, estate, roadmap, agility, severity, standard, level } = model;
  const out = [];

  out.push(`# ${L('title')}`);
  out.push('');
  out.push(`${L('subtitle')}.`);
  out.push('');
  out.push(`${L('target')}: \`${scan.target}\``);
  out.push(`${L('generated')}: ${model.generatedAt}`);
  out.push('');

  out.push(`## ${L('sectionSummary')}`);
  out.push('');
  out.push(`| | |`);
  out.push(`| --- | --- |`);
  out.push(`| ${L('readiness')} | ${estate.readiness} / 100 |`);
  out.push(`| ${L('peakRisk')} | ${estate.peakRisk} (${L(`band.${estate.band}`)}) |`);
  out.push(`| ${L('assets')} | ${estate.counts.assets} |`);
  out.push(`| ${L('needsMigration')} | ${estate.counts.needsMigration} |`);
  out.push(`| ${L('alreadyResistant')} | ${estate.counts.quantumResistant} |`);
  out.push(`| ${L('findings')} | ${(scan.findings || []).length} |`);
  if (scan.filesScanned !== undefined) out.push(`| ${L('filesScanned')} | ${scan.filesScanned} |`);
  out.push(`| ${L('agilityScore')} | ${agility.score} / 100 ${L('acrossChecks', { scorable: agility.scorable, total: agility.results.length })} |`);
  out.push('');
  out.push(`${counted(severity, L, locale)}.`);
  out.push('');

  out.push(`## ${L('sectionHorizon')}`);
  out.push('');
  out.push(L('moscaExplain'));
  out.push('');
  const mosca = estate.mosca;
  out.push(mosca.breached
    ? L('moscaBreached', { deficit: years(locale, mosca.deficit) })
    : L('moscaClear', { slack: years(locale, Math.abs(mosca.deficit)) }));
  out.push('');
  out.push(`| | ${L('years')} |`);
  out.push(`| --- | --- |`);
  out.push(`| ${L('shelfLife')} | ${mosca.shelfLife} |`);
  out.push(`| ${L('migrationTime')} | ${mosca.migrationYears} |`);
  out.push(`| ${L('yearsToHorizon')} | ${mosca.yearsToHorizon} |`);
  out.push('');

  if (standard) standardMarkdown(standard, locale, out);

  out.push(`## ${L('sectionInventory')}`);
  out.push('');
  if (!(scan.assets || []).length) {
    out.push(L('noFindings'));
  } else {
    out.push(`| ${L('colAsset')} | ${L('colPrimitive')} | ${L('colClassical')} | ${L('colQuantum')} | ${L('colRisk')} | ${L('colUses')} | ${L('colTarget')} |`);
    out.push('| --- | --- | --- | --- | ---: | ---: | --- |');
    const scored = new Map(estate.assets.map((a) => [a.id, a]));
    for (const asset of scan.assets) {
      const score = scored.get(asset.id) || { score: 0 };
      out.push(`| ${escapeCell(say(asset.name))} | ${L(`primitive.${asset.primitive}`)} | ${L(`classical.${asset.classical}`)} | ${L(`quantum.${asset.quantum}`)} | ${score.score} | ${asset.occurrences.length} | ${escapeCell(say(replacementOf(asset, level)))} |`);
    }
  }
  out.push('');

  const findings = (scan.findings || []).filter((f) => f.severity !== 'info').slice(0, 100);
  out.push(`## ${L('sectionFindings')}`);
  out.push('');
  if (!findings.length) {
    out.push(L('noFindings'));
  } else {
    out.push(`| ${L('colSeverity')} | ${L('colFinding')} | ${L('colLocation')} | ${L('colAdvice')} |`);
    out.push('| --- | --- | --- | --- |');
    for (const finding of findings) {
      const where = finding.line ? `${finding.file}:${finding.line}` : finding.file;
      out.push(`| ${L(`severity.${finding.severity}`)} | ${escapeCell(say(finding.title))} | \`${escapeCell(where)}\` | ${escapeCell(say(adviceFor(finding, level)))} |`);
    }
  }
  out.push('');

  if ((scan.certificates || []).length) {
    out.push(`## ${L('sectionCertificates')}`);
    out.push('');
    out.push(`| ${L('colAsset')} | ${L('colSignature')} | ${L('colKey')} | ${L('colExpiry')} | ${L('colSeverity')} |`);
    out.push('| --- | --- | --- | ---: | --- |');
    for (const cert of scan.certificates) {
      if (cert.error) continue;
      out.push(`| ${escapeCell((cert.subject || '').split('\n')[0])} | ${escapeCell(cert.signatureAlgorithm)} | ${escapeCell(cert.publicKey.name)} | ${cert.daysLeft} | ${L(`severity.${cert.severity}`)} |`);
    }
    out.push('');
  }

  out.push(`## ${L('sectionRoadmap')}`);
  out.push('');
  out.push(`### ${L('priorityActions')}`);
  out.push('');
  roadmap.actions.forEach((action, index) => {
    const detail = /^miftah /.test(action.detail) ? `\`${action.detail}\`` : escapeCell(say(action.detail));
    out.push(`${index + 1}. **${escapeCell(say(action.action))}**: ${detail}`);
  });
  out.push('');
  for (const wave of roadmap.waves) {
    out.push(`### ${L('wave')} ${wave.id}: ${say(wave.name)}`);
    out.push('');
    out.push(`${L('window')}: ${say(wave.window)}`);
    out.push('');
    out.push(say(wave.goal));
    out.push('');
    if (!wave.items.length) {
      out.push(L('noItems'));
      out.push('');
      continue;
    }
    out.push(`| ${L('colAsset')} | ${L('colTarget')} | ${L('colRisk')} | ${L('colUses')} | ${L('colEffort')} |`);
    out.push('| --- | --- | ---: | ---: | --- |');
    for (const item of wave.items) {
      out.push(`| ${escapeCell(say(item.from))} | ${escapeCell(say(item.to))} | ${item.risk} | ${item.occurrences} | ${say(item.effort)} |`);
    }
    out.push('');
  }

  out.push(`## ${L('sectionAgility')}`);
  out.push('');
  out.push(`${L('score')}: ${agility.score} / 100 ${L('acrossChecks', { scorable: agility.scorable, total: agility.results.length })}`);
  out.push('');
  out.push(`| ${L('colStatus')} | ${L('colCheck')} | ${L('colAdvice')} |`);
  out.push('| --- | --- | --- |');
  for (const check of agility.results) {
    out.push(`| ${L(`status.${check.status}`)} | ${escapeCell(say(check.title))} | ${escapeCell(say(check.detail))} |`);
  }
  out.push('');

  out.push(`## ${L('sectionMethod')}`);
  out.push('');
  out.push(L('methodText'));
  out.push('');
  out.push(`_${L('footer')}_`);
  out.push('');

  return out.join('\n');
}

// ---------------------------------------------------------------------- html

// Severity is a filled label, so it stands out down a long table.
export function severityChip(label, severity) {
  const background = severityColour(severity);
  return `<span class="chip" style="background:${background};color:${readableOn(background)}">${escapeHtml(label)}</span>`;
}

// A quantum verdict is a word in its own colour. It is not a severity, so it
// does not borrow the colours of one.
function quantumWord(label, verdict) {
  return `<strong class="verdict-word" style="color:${verdictText(verdict)}">${escapeHtml(label)}</strong>`;
}

// A column is [heading, class, what its cell does on a phone]. There a row is
// written as a small block: 'line' gives the cell a line of its own, 'named' puts
// the heading before it.
export function table(columns, rows) {
  const group = columns.map(([, name]) => `<col class="${name}">`).join('');
  const head = columns.map(([heading]) => `<th>${escapeHtml(heading)}</th>`).join('');
  const cell = (value, [heading, , phone = '']) => {
    const named = phone.includes('named') ? ` data-th="${escapeHtml(heading)}"` : '';
    return `<td${phone.includes('line') ? ' class="line"' : ''}${named}>${value}</td>`;
  };
  const body = rows.map((row) => `<tr>${row.map((value, i) => cell(value, columns[i])).join('')}</tr>`).join('\n');
  return `<table><colgroup>${group}</colgroup><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

// The state of a requirement and the verdict on a use, as words in the colours of the verdicts
const STATE_VERDICT = {
  unmet: 'broken', open: 'weakened', met: 'resistant', none: 'unknown',
  refused: 'broken', look: 'weakened', beside: 'weakened', case: 'weakened', accepted: 'resistant'
};

function standardHtml(standard, locale, put) {
  const L = (key, vars) => t(locale, key, vars);
  const parts = standardParts(standard, locale);
  const title = (key) => `<h3>${escapeHtml(L(key))}</h3>`;
  const link = (key, url) => `<p><a href="${escapeHtml(url)}">${escapeHtml(L(key))}</a></p>`;
  const line = (key, names) => (names ? `<p>${asHtml(L(key, { names }), locale)}</p>` : '');

  const requirements = parts.requirements.map((row) => [
    put(row.at), `<strong>${put(row.name)}</strong>`, quantumWord(L(`state.${row.state}`), STATE_VERDICT[row.state]), escapeHtml(row.found)
  ]);
  const changes = parts.changes.map((row) => [
    quantumWord(L(`ncs.${row.verdict}`), STATE_VERDICT[row.verdict]),
    `<strong>${put(row.name)}</strong><span class="note">${put(row.why)}</span>`,
    put(row.at),
    `${row.places.map((place) => `<code>${escapeHtml(place)}</code>`).join(' ')}${row.more > 0 ? ` <span class="muted">+${row.more}</span>` : ''}`,
    put(row.instead)
  ]);
  const certificates = parts.certificates.map((cert) => [
    `<strong>${put(cert.subject)}</strong>`, escapeHtml(cert.role),
    cert.faults.length ? cert.faults.map((fault) => `<span class="fault">${asHtml(fault, locale)}</span>`).join('') : quantumWord(L('ncs.accepted'), 'resistant')
  ]);

  return `<section id="standard">
    <h2>${escapeHtml(L('sectionStandard'))}</h2>
    <p>${escapeHtml(parts.intro)}</p>
    <p class="standard-verdict">${escapeHtml(parts.verdict)}</p>
    ${title('standardRequirements')}
    <div class="by-requirement">${table([
      [L('colSection'), 'c-at', 'named'], [L('colRequirement'), 'c-name', 'line'], [L('colState'), 'c-state', 'named'], [L('colFound'), 'c-found', 'line']
    ], requirements)}</div>
    ${changes.length ? `${title('standardChanges')}
    <div class="by-use">${table([
      [L('colVerdict'), 'c-verdict'], [L('colUse'), 'c-use', 'line'], [L('colSection'), 'c-at', 'named'],
      [L('colLocation'), 'c-where', 'line'], [L('colInstead'), 'c-instead', 'line named']
    ], changes)}</div>` : ''}
    ${certificates.length ? `${title('standardCertificates')}
    <div class="by-certificate">${table([[L('colCertificate'), 'c-cert', 'line'], [L('colRole'), 'c-role', 'named'], [L('colLacks'), 'c-lacks', 'line']], certificates)}</div>` : ''}
    ${line('standardAccepted', parts.accepted)}
    ${line('standardAside', parts.aside)}
    ${title('standardUnseen')}
    <ul>${parts.unseen.map((text) => `<li>${asHtml(text, locale)}</li>`).join('')}</ul>
    <p>${escapeHtml(L('standardRead'))}</p>
    ${link('standardLink', NCS2.page[locale] || NCS2.page.en)}
  </section>

  <section id="circular">
    <h2>${escapeHtml(L('sectionCircular'))}</h2>
    <p>${escapeHtml(L('circularIntro', { number: NCS2.circular.number }))}</p>
    ${table([[L('colAsks'), 'c-asks', 'line'], [L('colDue'), 'c-due', 'line named'], [L('colGives'), 'c-gives', 'line named'], [L('colAdds'), 'c-adds', 'line named']],
      parts.circular.map(([asks, due, gives, adds]) => [`<strong>${escapeHtml(asks)}</strong>`, escapeHtml(due), withCommands(gives), escapeHtml(adds)]))}
    ${link('circularLink', NCS2.circular.page)}
  </section>`;
}

// A command or an option inside a sentence
const withCommands = (text) => escapeHtml(text).replace(/miftah [a-z]+|--[a-z]+/g, '<code>$&</code>');

const outOf100 = (score) => `<bdi dir="ltr"><strong>${score}</strong><small> / 100</small></bdi>`;

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

// A bar that is always the same colour tells you only the length. This tells you
// the band at a glance.
const riskColour = (score) => severityColour(band(score) === 'none' ? 'low' : band(score));

export function toHtml(model, locale = 'en') {
  const L = (key, vars) => t(locale, key, vars);
  const say = speaker(locale);
  const put = (text) => asHtml(say(text), locale);
  const dir = STRINGS[locale] ? STRINGS[locale].dir : 'ltr';
  const { scan, estate, roadmap, agility, severity, standard, level } = model;
  const mosca = estate.mosca;

  // Drawn twice, for a desk and for a phone, so the labels keep their size.
  const horizon = [['wide', 1212], ['narrow', 400]].map(([name, width]) => `<div class="${name}">${horizonStrip(mosca, {
    theme: 'dark',
    width,
    inset: 16,
    rtl: dir === 'rtl',
    labels: {
      migration: L('migrationTime'),
      shelf: L('shelfLife'),
      horizon: L('horizonLabel'),
      exposed: L('exposed'),
      today: L('today')
    }
  })}</div>`).join('\n');

  const composition = [['broken', estate.counts.quantumBroken], ['weakened', estate.counts.quantumWeakened], ['resistant', estate.counts.quantumResistant]]
    .filter(([, count]) => count > 0)
    .map(([verdict, count]) => {
      const fill = shareColour(verdict);
      return `<div style="--n:${count};--of:${estate.counts.assets}"><b style="background:${fill};color:${readableOn(fill)}">${count}</b><span>${escapeHtml(L(`quantum.${verdict}`))}</span></div>`;
    })
    .join('\n');

  const scored = new Map(estate.assets.map((a) => [a.id, a]));

  const inventoryRows = (scan.assets || []).map((asset) => {
    const score = scored.get(asset.id) || { score: 0, band: 'none' };
    return [
      `<strong>${put(asset.name)}</strong>${asset.note ? `<span class="note">${put(asset.note)}</span>` : ''}`,
      escapeHtml(L(`primitive.${asset.primitive}`)),
      escapeHtml(L(`classical.${asset.classical}`)),
      quantumWord(L(`quantum.${asset.quantum}`), asset.quantum),
      `<span class="risk"><span class="risk-track"><span class="risk-fill" style="width:${score.score}%;background:${riskColour(score.score)}"></span></span><span class="risk-value">${score.score}</span></span>`,
      String(asset.occurrences.length),
      put(replacementOf(asset, level))
    ];
  });

  const findingRows = (scan.findings || [])
    .filter((f) => f.severity !== 'info')
    .slice(0, 200)
    .map((finding) => [
      severityChip(L(`severity.${finding.severity}`), finding.severity),
      `<strong>${put(finding.title)}</strong>${finding.detail ? `<span class="note">${put(finding.detail)}</span>` : ''}`,
      `<code>${escapeHtml(finding.line ? `${finding.file}:${finding.line}` : finding.file)}</code>`,
      put(adviceFor(finding, level))
    ]);

  const agilityRows = agility.results.map((check) => [
    `<span class="status status-${check.status}">${escapeHtml(L(`status.${check.status}`))}</span>`,
    `<strong>${put(check.title)}</strong><span class="note">${put(check.why)}</span>`,
    put(check.detail)
  ]);

  const waves = roadmap.waves
    .map((wave) => {
      const rows = wave.items.map((item) => [
        `<strong>${put(item.from)}</strong>`,
        put(item.to),
        String(item.risk),
        String(item.occurrences),
        escapeHtml(say(item.effort))
      ]);
      return `<section class="wave">
  <h3>${escapeHtml(L('wave'))} ${wave.id}: ${escapeHtml(say(wave.name))} <span class="wave-window">${escapeHtml(say(wave.window))}</span></h3>
  <p>${put(wave.goal)}</p>
  ${wave.items.length
    ? table([
      [L('colAsset'), 'c-asset', 'line'], [L('colTarget'), 'c-target', 'line named'], [L('colRisk'), 'c-num', 'named'],
      [L('colUses'), 'c-num', 'named'], [L('colEffort'), 'c-effort', 'named']
    ], rows)
    : `<p class="empty">${escapeHtml(L('noItems'))}</p>`}
</section>`;
    })
    .join('\n');

  const actions = roadmap.actions
    .map((action) => `<li><strong>${put(action.action)}</strong><span class="note">${put(action.detail)}</span></li>`)
    .join('\n');

  const certificates = (scan.certificates || []).filter((c) => !c.error);
  const certificateSection = certificates.length
    ? `<section id="certificates"><h2>${escapeHtml(L('sectionCertificates'))}</h2>${table(
        [
          [L('colAsset'), 'c-asset', 'line'], [L('colSignature'), 'c-signature', 'named'], [L('colKey'), 'c-key', 'named'],
          [L('colExpiry'), 'c-days', 'named'], [L('colSeverity'), 'c-sev']
        ],
        certificates.map((cert) => [
          `<strong>${put((cert.subject || '').split('\n')[0])}</strong>`,
          put(cert.signatureAlgorithm),
          put(cert.publicKey.name),
          String(cert.daysLeft),
          severityChip(L(`severity.${cert.severity}`), cert.severity)
        ])
      )}</section>`
    : '';

  return `<!doctype html>
<html lang="${STRINGS[locale] ? STRINGS[locale].lang : 'en'}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(L('title'))}</title>
<style>
${styles(dir)}
</style>
</head>
<body>
<div class="vault"><div class="inner">
  <header class="bar">
    <div class="brand">
      <span class="wordmark">Miftah</span>
      <span class="wordmark-ar" lang="ar" dir="rtl">مفتاح</span>
    </div>
    <dl class="meta">
      <div><dt>${escapeHtml(L('target'))}</dt><dd><code>${escapeHtml(scan.target || '')}</code></dd></div>
      <div><dt>${escapeHtml(L('generated'))}</dt><dd>${escapeHtml(model.generatedAt.slice(0, 10))}</dd></div>
    </dl>
  </header>

  <h1>${escapeHtml(L('title'))}</h1>

  <div class="readout-number">
    <span class="huge ${mosca.breached ? '' : 'clear'}">${mosca.breached ? mosca.deficit : Math.abs(mosca.deficit)}</span>
    <span class="huge-unit">${escapeHtml(mosca.breached ? L('exposedYears') : L('marginYears'))}</span>
  </div>

  <p class="verdict">${escapeHtml(mosca.breached ? L('moscaBreached', { deficit: years(locale, mosca.deficit) }) : L('moscaClear', { slack: years(locale, Math.abs(mosca.deficit)) }))}</p>

  <figure class="horizon-figure">${horizon}</figure>
  <p class="horizon-note">${escapeHtml(L('moscaExplain'))}</p>
</div></div>

<main>
  <section class="figures">
    <div class="figure headline">
      <span class="figure-value">${outOf100(estate.readiness)}</span>
      <span class="figure-label">${escapeHtml(L('readiness'))}</span>
    </div>
    <div class="figure"><span class="figure-value">${estate.counts.assets}</span><span class="figure-label">${escapeHtml(L('assets'))}</span></div>
    <div class="figure"><span class="figure-value">${estate.counts.needsMigration}</span><span class="figure-label">${escapeHtml(L('needsMigration'))}</span></div>
    <div class="figure"><span class="figure-value">${severity.critical + severity.high}</span><span class="figure-label">${escapeHtml(L('criticalHigh'))}</span></div>
    <div class="figure"><span class="figure-value">${outOf100(agility.score)}</span><span class="figure-label">${escapeHtml(L('agilityScore'))}</span></div>
  </section>

  <section id="composition">
    <h2>${escapeHtml(L('sectionComposition'))}</h2>
    <div class="shares">${composition}</div>
  </section>

  ${standard ? standardHtml(standard, locale, put) : ''}

  ${(scan.dependencies || []).length ? `<section id="dependencies">
    <h2>${escapeHtml(L('sectionDependencies'))}</h2>
    <p>${escapeHtml(L('dependenciesExplain'))}</p>
    ${table(
      [
        [L('colLibrary'), 'c-lib', 'line'], [L('colEcosystem'), 'c-eco', 'named'], [L('colVersion'), 'c-ver', 'named'],
        [L('colProvides'), 'c-prov', 'line named'], [L('colQuantum'), 'c-q', 'line named'], [L('colAdvice'), 'c-adv', 'line']
      ],
      [...scan.dependencies]
        .sort((a, b) => (SEVERITY_ORDER[a.severity] || 9) - (SEVERITY_ORDER[b.severity] || 9))
        .map((dep) => [
          `<strong>${put(dep.name)}</strong>`,
          put(dep.ecosystem),
          `<code>${escapeHtml(dep.version || '')}</code>`,
          put((dep.provides || []).join(', ')),
          quantumWord(L(`quantum.${dep.quantum}`), dep.quantum),
          put(dep.advice)
        ])
    )}
  </section>` : ''}

  <section id="inventory">
    <h2>${escapeHtml(L('sectionInventory'))}</h2>
    ${inventoryRows.length
      ? table([
        [L('colAsset'), 'c-asset', 'line'], [L('colPrimitive'), 'c-primitive', 'named'], [L('colClassical'), 'c-classical', 'named'],
        [L('colQuantum'), 'c-quantum', 'line named'], [L('colRisk'), 'c-risk', 'named'], [L('colUses'), 'c-uses', 'named'],
        [L('colTarget'), 'c-target', 'line named']
      ], inventoryRows)
      : `<p class="empty">${escapeHtml(L('noFindings'))}</p>`}
  </section>

  <section id="findings">
    <h2>${escapeHtml(L('sectionFindings'))}</h2>
    ${findingRows.length
      ? table([[L('colSeverity'), 'c-sev'], [L('colFinding'), 'c-what'], [L('colLocation'), 'c-where', 'line'], [L('colAdvice'), 'c-adv', 'line']], findingRows)
      : `<p class="empty">${escapeHtml(L('noFindings'))}</p>`}
  </section>

  ${certificateSection}

  <section id="roadmap">
    <h2>${escapeHtml(L('sectionRoadmap'))}</h2>
    <h3>${escapeHtml(L('priorityActions'))}</h3>
    <ol class="actions">${actions}</ol>
    ${waves}
  </section>

  <section id="agility">
    <h2>${escapeHtml(L('sectionAgility'))}</h2>
    <p class="agility-score">${escapeHtml(L('score'))} ${outOf100(agility.score)}
      <span class="muted">${escapeHtml(L('acrossChecks', { scorable: agility.scorable, total: agility.results.length }))}</span></p>
    ${table([[L('colStatus'), 'c-status', 'line'], [L('colCheck'), 'c-check', 'line'], [L('colAdvice'), 'c-advice', 'line']], agilityRows)}
  </section>

  <section id="method">
    <h2>${escapeHtml(L('sectionMethod'))}</h2>
    <p>${escapeHtml(L('methodText'))}</p>
  </section>

  <footer><p>${escapeHtml(L('footer'))}</p></footer>
</main>
</body>
</html>`;
}

export function styles(dir) {
  const start = dir === 'rtl' ? 'right' : 'left';
  const end = dir === 'rtl' ? 'left' : 'right';
  return `
:root {
  --vault: ${THEME.vault};
  --vault-line: ${THEME.vaultLine};
  --paper: ${THEME.paper};
  --paper-raised: ${THEME.paperRaised};
  --paper-line: ${THEME.paperLine};
  --ink: ${THEME.ink};
  --slate: ${THEME.slate};
  --on-vault: ${THEME.onVault};
  --on-vault-dim: ${THEME.onVaultDim};
  --signal: ${THEME.signal};
  --live: ${THEME.live};
  --live-deep: ${THEME.liveDeep};
  --alarm-deep: ${THEME.alarmDeep};
}

* { box-sizing: border-box; }

html, body { overflow-x: clip; }

body {
  margin: 0;
  max-width: 100%;
  background: var(--paper);
  color: var(--ink);
  font-family: ${dir === 'rtl' ? SANS_AR : SANS};
  font-size: 15px;
  line-height: ${dir === 'rtl' ? 1.8 : 1.6};
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}

.vault { background: var(--vault); color: var(--on-vault); padding: 0 32px 44px; }
.inner { max-width: 1180px; margin: 0 auto; }

.bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 32px;
  padding: 22px 0 34px;
}

.brand { display: flex; align-items: baseline; }
.wordmark { font-size: 19px; font-weight: 600; margin-${end}: 12px; }
.wordmark-ar { font-size: 19px; color: var(--signal); }

.meta { display: flex; flex-wrap: wrap; gap: 4px 28px; margin: 0; font-size: 14px; min-width: 0; max-width: 100%; }
.meta dt { color: var(--on-vault-dim); margin: 0 0 2px; }
.meta dd { margin: 0; color: var(--on-vault); }
.meta code { font-family: ${MONO}; font-size: 13px; color: var(--on-vault); }

.vault h1 { font-size: 26px; font-weight: 600; line-height: 1.4; color: var(--on-vault); margin: 0 0 22px; }

.readout-number { display: flex; align-items: baseline; flex-wrap: wrap; }

.huge {
  font-size: 80px;
  font-size: clamp(48px, 7vw, 80px);
  font-weight: 400;
  line-height: 1;
  color: var(--signal);
  margin-${end}: 16px;
}

.huge.clear { color: var(--live); }
.huge-unit { font-size: 17px; color: var(--on-vault-dim); }

.verdict { margin: 18px 0 0; max-width: 62ch; font-size: 17px; color: var(--on-vault); }
.horizon-figure { margin: 28px 0 0; }
.horizon-figure svg { display: block; width: calc(100% + 32px); height: auto; margin: 0 -16px; }
.horizon-figure .narrow { display: none; }
.horizon-note { margin: 16px 0 0; max-width: 68ch; font-size: 14px; color: var(--on-vault-dim); }

main { padding: 0 32px 80px; }
main > * { max-width: 1180px; margin-left: auto; margin-right: auto; }

.figures {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0 24px;
  border-bottom: 1px solid var(--paper-line);
  margin-bottom: 48px;
}

.figure { padding: 26px 0; }
.figure-value { display: block; font-size: 30px; font-weight: 600; line-height: 1.2; }
.figure-value strong { font-weight: inherit; }
.figure-value small { font-size: 15px; font-weight: 400; color: var(--slate); }
.figure-label { display: block; font-size: 14px; color: var(--slate); margin-top: 2px; }
.headline .figure-value { color: var(--alarm-deep); }

section { margin-bottom: 56px; }
h2 { font-size: 24px; font-weight: 600; line-height: 1.4; margin: 0 0 12px; }
h3 { font-size: 18px; font-weight: 600; line-height: 1.5; margin: 32px 0 6px; }
p { margin: 0 0 14px; max-width: 74ch; }
.shares { display: flex; margin: 20px 0; }
.shares div { flex: var(--n); }
.shares b { display: block; padding: 8px 12px; font-weight: 600; }
.shares span { display: block; padding: 6px 0; padding-${end}: 12px; font-size: 14px; color: var(--slate); }

table { width: 100%; border-collapse: collapse; margin: 14px 0; table-layout: fixed; }
#inventory col.c-asset { width: 27%; }
#inventory col.c-primitive { width: 12%; }
#inventory col.c-classical { width: 9%; }
#inventory col.c-quantum { width: 12%; }
#inventory col.c-risk { width: 11%; }
#inventory col.c-uses { width: 8%; }
#inventory col.c-target { width: 21%; }
#dependencies col.c-lib { width: 18%; }
#dependencies col.c-eco { width: 8%; }
#dependencies col.c-ver { width: 10%; }
#dependencies col.c-prov { width: 16%; }
#dependencies col.c-q { width: 12%; }
#dependencies col.c-adv { width: 36%; }
.wave col.c-asset { width: 24%; }
.wave col.c-target { width: 46%; }
.wave col.c-num { width: 10%; }
.wave col.c-effort { width: 10%; }
#certificates col.c-asset { width: 34%; }
#certificates col.c-signature { width: 24%; }
#certificates col.c-key { width: 18%; }
#certificates col.c-days { width: 12%; }
#certificates col.c-sev { width: 12%; }
#agility col.c-status { width: 16%; }
#agility col.c-check { width: 50%; }
#agility col.c-advice { width: 34%; }
.standard-verdict { font-size: 17px; font-weight: 600; }
.by-requirement col.c-at { width: 13%; }
.by-requirement col.c-name { width: 37%; }
.by-requirement col.c-state { width: 14%; }
.by-requirement col.c-found { width: 36%; }
.by-use col.c-verdict { width: 13%; }
.by-use col.c-use { width: 33%; }
.by-use col.c-at { width: 9%; }
.by-use col.c-where { width: 20%; }
.by-use col.c-instead { width: 25%; }
.by-certificate col.c-cert { width: 32%; }
.by-certificate col.c-role { width: 14%; }
.by-certificate col.c-lacks { width: 54%; }
#circular col.c-asks { width: 32%; }
#circular col.c-due { width: 14%; }
#circular col.c-gives { width: 27%; }
#circular col.c-adds { width: 27%; }
.fault { display: block; }
a { color: var(--ink); text-underline-offset: 3px; }
#findings col.c-sev { width: 9%; }
#findings col.c-what { width: 26%; }
#findings col.c-where { width: 22%; }
#findings col.c-adv { width: 43%; }
th, td { overflow-wrap: break-word; }
td .mono, td code { overflow-wrap: anywhere; }
th { text-align: ${start}; font-size: 13px; font-weight: 600; line-height: 1.4; vertical-align: bottom; color: var(--slate); padding: 0 0 10px; padding-${end}: 16px; border-bottom: 2px solid var(--ink); }
td { padding: 13px 0; padding-${end}: 16px; border-bottom: 1px solid var(--paper-line); vertical-align: top; }
.nb { white-space: nowrap; }
tbody tr:hover { background: var(--paper-raised); }

.note { display: block; font-weight: 400; color: var(--slate); font-size: 14px; margin-top: 3px; max-width: 52ch; }
.mono, code { font-family: ${MONO}; font-size: 13px; }
/* A file path reads left to right even inside a right to left document. */
code, .mono { direction: ltr; unicode-bidi: isolate; display: inline-block; max-width: 100%; overflow-wrap: anywhere; }
code { color: var(--slate); }

.chip { display: inline-block; padding: 2px 9px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.verdict-word { font-weight: 600; }
bdi { unicode-bidi: isolate; }
/* Some fonts draw the x between two numbers as a multiplication sign. */
${dir === 'rtl' ? 'bdi, .nb, code' : 'body'} { font-variant-ligatures: no-contextual; }
.risk { white-space: nowrap; }
.risk-track { display: inline-block; vertical-align: middle; width: 58px; height: 6px; background: var(--paper-line); overflow: hidden; }
.risk-fill { display: block; height: 6px; }
.risk-value { display: inline-block; vertical-align: middle; margin-${start}: 8px; font-variant-numeric: tabular-nums; font-size: 13px; color: var(--slate); }

.wave { margin-bottom: 40px; }
.wave-window { font-size: 14px; font-weight: 400; color: var(--slate); margin-${start}: 8px; }
.agility-score strong { font-size: 18px; }
.agility-score small { font-size: inherit; }
.status { font-weight: 600; }
.status-pass { color: var(--live-deep); }
.status-fail { color: var(--alarm-deep); }
.status-manual, .muted { color: var(--slate); font-weight: 400; }
.empty { color: var(--slate); }

ol, ul { margin: 0 0 14px; padding: 0; padding-${start}: 24px; max-width: 74ch; }
li { margin-bottom: 12px; }

/* Where a table does not fit, a row is written as a block, under its first cell. */
@media screen and (max-width: 860px) {
  table, tbody { display: block; }
  thead, colgroup { display: none; }
  table { border-top: 2px solid var(--ink); }
  tr { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 20px; padding: 14px 0; border-bottom: 1px solid var(--paper-line); }
  td { flex: 0 1 auto; padding: 0; border: 0; }
  td:empty { display: none; }
  td.line { flex: 1 0 100%; min-width: 0; }
  td[data-th]::before { content: attr(data-th) ": "; color: var(--slate); font-weight: 400; }
  #findings td:nth-child(2) { flex: 1 1 0; min-width: 60%; }
  .by-requirement td:nth-child(2) { order: -1; }
  .by-use td:first-child { order: 1; }
  .by-use td:nth-child(2) { order: 0; }
  .by-use td { order: 2; }
  .note { max-width: none; }
}

@media (max-width: 620px) {
  .vault { padding: 0 18px 32px; }
  main { padding: 0 18px 60px; }
  .figure { padding: 14px 0; }
  .shares { display: block; }
  .shares div { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .shares b { flex: none; width: calc(var(--n) / var(--of) * 80%); min-width: 36px; }
  .shares span { padding: 0; }
  .horizon-figure .wide { display: none; }
  .horizon-figure .narrow { display: block; }
}

/* On paper the columns are narrower, the drawing is the small one, and a risk is
   its number without the bar. */
@page { margin: 14mm; }
@media print {
  body { background: #fff; font-size: 10pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .vault { background: #fff; color: var(--ink); padding: 0 0 20pt; border-bottom: 2px solid var(--ink); }
  .vault h1, .horizon-note, .meta dt, .huge-unit, .wordmark-ar { color: var(--slate); }
  .verdict, .meta dd, .meta code, .wordmark { color: var(--ink); }
  .verdict, .huge-unit, h3 { font-size: 11pt; }
  .huge { font-size: 44pt; color: var(--alarm-deep); }
  .huge.clear { color: var(--live-deep); }
  main { padding: 0; }
  .horizon-figure .wide { display: none; }
  .horizon-figure .narrow { display: block; max-width: 420px; }
  .horizon-figure text { fill: var(--ink); }
  section { margin-bottom: 20pt; }
  h2, h3, .wave > p, thead { break-after: avoid; }
  tr, li, .shares { break-inside: avoid; }
  tbody tr:hover { background: none; }
  table { font-size: 9pt; }
  th { font-size: 8pt; }
  th, td { padding-${end}: 8px; }
  td { padding-top: 7px; padding-bottom: 7px; }
  .note { font-size: 8pt; margin-top: 0; }
  code { font-size: 8pt; }
  .chip { padding: 0 6px; font-size: 8pt; }
  .risk-track { display: none; }
  .risk-value { margin: 0; color: var(--ink); font-size: inherit; }
  #inventory col.c-asset { width: 31%; }
  #inventory col.c-primitive { width: 14%; }
  #inventory col.c-classical { width: 9%; }
  #inventory col.c-quantum { width: 11%; }
  #inventory col.c-risk { width: 7%; }
  #inventory col.c-uses { width: 8%; }
  #inventory col.c-target { width: 20%; }
  #findings col.c-sev { width: 10%; }
  #findings col.c-what { width: 27%; }
  #findings col.c-where { width: 22%; }
  #findings col.c-adv { width: 41%; }
  .by-use col.c-verdict { width: 12%; }
  .by-use col.c-use { width: 31%; }
  .by-use col.c-at { width: 9%; }
  .by-use col.c-where { width: 25%; }
  .by-use col.c-instead { width: 23%; }
  #circular > p { break-after: avoid; }
}
`;
}
