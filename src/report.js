// Reports.
// One assembled model, two renderers. Markdown for the pull request and the
// ticket, HTML for the person who has to present it.

import fs from 'node:fs';

import { t, years, STRINGS } from './i18n.js';
import { arabic, counted as inArabic } from './arabic.js';
import { scoreEstate, band, tenth } from './risk.js';
import { buildRoadmap } from './roadmap.js';
import { runChecklist } from './agility.js';
import { horizonStrip } from './timeline.js';
import { SANS, SANS_AR, MONO, severityColour, shareColour, tokens, verdictText, readableOn } from './theme.js';
import { fontFaces } from './fonts.js';
import { ganttStyles } from './gantt.js';
import { countBySeverity } from './inventory.js';
import { NCS2, against, adviceOf, insteadOfAsset } from './ncs2.js';
import { cased, escapeHtml, asHtml, voice } from './text.js';

export { escapeHtml, asHtml };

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

// The words of the scan in the language of the report. What has no Arabic yet
// stays in English rather than going missing.
function speaker(locale) {
  return (text) => (locale === 'ar' ? arabic(text) ?? String(text ?? '') : String(text ?? ''));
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
    ? L('moscaBreached', { deficit: years(locale, tenth(mosca.deficit)) })
    : L('moscaClear', { slack: years(locale, tenth(Math.abs(mosca.deficit))) }));
  out.push('');
  out.push(`| | ${L('years')} |`);
  out.push(`| --- | --- |`);
  out.push(`| ${L('shelfLife')} | ${mosca.shelfLife} |`);
  out.push(`| ${L('migrationTime')} | ${mosca.migrationYears} |`);
  out.push(`| ${L('yearsToHorizon')} | ${tenth(mosca.yearsToHorizon)} |`);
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
  return `<span class="chip" style="background:${background};color:${readableOn(background)}">${escapeHtml(cased(label))}</span>`;
}

// A quantum verdict is a word in its own colour. It is not a severity, so it
// does not borrow the colours of one.
function quantumWord(label, verdict) {
  return `<strong class="verdict-word" style="color:${verdictText(verdict)}">${escapeHtml(cased(label))}</strong>`;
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
    put(row.at), `<strong>${put(row.name)}</strong>`, quantumWord(L(`state.${row.state}`), STATE_VERDICT[row.state]), escapeHtml(cased(row.found))
  ]);
  const changes = parts.changes.map((row) => [
    quantumWord(L(`ncs.${row.verdict}`), STATE_VERDICT[row.verdict]),
    `<strong>${put(row.name)}</strong><span class="note">${put(row.why)}</span>`,
    put(row.at),
    `${row.places.map((place) => `<code>${escapeHtml(place)}</code>`).join(' ')}${row.more > 0 ? ` <span class="muted">+${row.more}</span>` : ''}`,
    voice(locale).tell(row.instead || '')
  ]);
  const certificates = parts.certificates.map((cert) => [
    `<strong>${put(cert.subject)}</strong>`, escapeHtml(cased(cert.role)),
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
  const { tell } = voice(locale);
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
      return `<div style="--n:${count};--of:${estate.counts.assets}"><b style="background:${fill};color:${readableOn(fill)}">${count}</b><span>${escapeHtml(cased(L(`quantum.${verdict}`)))}</span></div>`;
    })
    .join('\n');

  const scored = new Map(estate.assets.map((a) => [a.id, a]));

  const inventoryRows = (scan.assets || []).map((asset) => {
    const score = scored.get(asset.id) || { score: 0, band: 'none' };
    return [
      `<strong>${put(asset.name)}</strong>${asset.note ? `<span class="note">${put(asset.note)}</span>` : ''}`,
      escapeHtml(cased(L(`primitive.${asset.primitive}`))),
      escapeHtml(cased(L(`classical.${asset.classical}`))),
      quantumWord(L(`quantum.${asset.quantum}`), asset.quantum),
      `<span class="risk"><span class="risk-track"><span class="risk-fill" style="width:${score.score}%;background:${riskColour(score.score)}"></span></span><span class="risk-value">${score.score}</span></span>`,
      String(asset.occurrences.length),
      tell(replacementOf(asset, level) || '')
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
    `<span class="status status-${check.status}">${escapeHtml(cased(L(`status.${check.status}`)))}</span>`,
    `<strong>${put(check.title)}</strong><span class="note">${put(check.why)}</span>`,
    tell(check.detail || '')
  ]);

  const waves = roadmap.waves
    .map((wave) => {
      const rows = wave.items.map((item) => [
        `<strong>${put(item.from)}</strong>`,
        tell(item.to || ''),
        String(item.risk),
        String(item.occurrences),
        escapeHtml(cased(say(item.effort)))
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
${styles()}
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
      <div><dt>${escapeHtml(L('generated'))}</dt><dd>${escapeHtml(voice(locale).day(model.generatedAt))}</dd></div>
    </dl>
  </header>

  <h1>${escapeHtml(L('title'))}</h1>

  <div class="readout-number">
    <span class="huge ${mosca.breached ? '' : 'clear'}">${tenth(Math.abs(mosca.deficit))}</span>
    <span class="huge-unit">${escapeHtml(mosca.breached ? L('exposedYears') : L('marginYears'))}</span>
  </div>

  <p class="verdict">${escapeHtml(mosca.breached ? L('moscaBreached', { deficit: years(locale, tenth(mosca.deficit)) }) : L('moscaClear', { slack: years(locale, tenth(Math.abs(mosca.deficit))) }))}</p>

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

// The stylesheet of every page that is written to a file, with its fonts and colours in it
let sheet = '';
export function styles() {
  if (!sheet) {
    sheet = `${fontFaces()}
:root {
${tokens()}
  --sans: ${SANS};
  --sans-ar: ${SANS_AR};
  --mono: ${MONO};
}
${fs.readFileSync(new URL('./report.css', import.meta.url), 'utf8')}${ganttStyles}`;
  }
  return sheet;
}
