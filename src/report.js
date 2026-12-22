// Reports.
// One assembled model, two renderers. Markdown for the pull request and the
// ticket, HTML for the person who has to present it.

import { t, STRINGS } from './i18n.js';
import { arabic } from './arabic.js';
import { scoreEstate } from './risk.js';
import { buildRoadmap } from './roadmap.js';
import { runChecklist } from './agility.js';
import { horizonStrip } from './timeline.js';
import { THEME, SANS, SANS_AR, MONO, severityColour, shareColour, verdictText, readableOn } from './theme.js';
import { countBySeverity } from './scan.js';

export function assemble(scan, profile = {}, now = new Date()) {
  const estate = scoreEstate(scan.assets || [], profile, now);
  const roadmap = buildRoadmap(scan, profile, now);
  const agility = runChecklist(scan);
  return {
    scan,
    estate,
    roadmap,
    agility,
    severity: countBySeverity(scan.findings || []),
    generatedAt: now.toISOString()
  };
}

function escapeHtml(text) {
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
function asHtml(text, locale) {
  const value = String(text ?? '');
  if (/^miftah /.test(value)) return `<code>${escapeHtml(value)}</code>`;
  // AES-256-GCM is one word, so it does not break at its hyphens.
  const html = escapeHtml(value).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, '<span class="nb">$&</span>');
  return locale === 'ar' && value && !/[\u0600-\u06ff]/.test(value) ? `<bdi dir="ltr">${html}</bdi>` : html;
}

const counted = (severity, L, locale) => ['critical', 'high', 'medium', 'low', 'info']
  .map((level) => `${L(`severity.${level}`)} ${severity[level]}`)
  .join(locale === 'ar' ? '، ' : ', ');

function escapeCell(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

// ------------------------------------------------------------------ markdown

export function toMarkdown(model, locale = 'en') {
  const L = (key, vars) => t(locale, key, vars);
  const say = speaker(locale);
  const { scan, estate, roadmap, agility, severity } = model;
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
    ? L('moscaBreached', { deficit: mosca.deficit })
    : L('moscaClear', { slack: Math.abs(mosca.deficit) }));
  out.push('');
  out.push(`| | ${L('years')} |`);
  out.push(`| --- | --- |`);
  out.push(`| ${L('shelfLife')} | ${mosca.shelfLife} |`);
  out.push(`| ${L('migrationTime')} | ${mosca.migrationYears} |`);
  out.push(`| ${L('yearsToHorizon')} | ${mosca.yearsToHorizon} |`);
  out.push('');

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
      out.push(`| ${escapeCell(say(asset.name))} | ${L(`primitive.${asset.primitive}`)} | ${L(`classical.${asset.classical}`)} | ${L(`quantum.${asset.quantum}`)} | ${score.score} | ${asset.occurrences.length} | ${escapeCell(say(asset.replacement))} |`);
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
      out.push(`| ${L(`severity.${finding.severity}`)} | ${escapeCell(say(finding.title))} | \`${escapeCell(where)}\` | ${escapeCell(say(finding.advice))} |`);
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
  out.push(`${L('agilityScore')}: ${agility.score} / 100 ${L('acrossChecks', { scorable: agility.scorable, total: agility.results.length })}`);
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
function severityChip(label, severity) {
  const background = severityColour(severity);
  return `<span class="chip" style="background:${background};color:${readableOn(background)}">${escapeHtml(label)}</span>`;
}

// A quantum verdict is a word in its own colour. It is not a severity, so it
// does not borrow the colours of one.
function quantumWord(label, verdict) {
  return `<strong class="verdict-word" style="color:${verdictText(verdict)}">${escapeHtml(label)}</strong>`;
}

function table(headers, rows, align = [], cols = []) {
  const group = cols.length
    ? `<colgroup>${cols.map((c) => `<col class="${c}">`).join('')}</colgroup>`
    : '';
  const head = headers.map((h, i) => `<th${align[i] ? ` class="${align[i]}"` : ''}>${escapeHtml(h)}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell, i) => `<td${align[i] ? ` class="${align[i]}"` : ''}>${cell}</td>`).join('')}</tr>`)
    .join('\n');
  return `<div class="scroll"><table>${group}<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

// A bar that is always the same colour tells you only the length. This tells you
// the band at a glance.
function riskColour(score) {
  if (score >= 75) return THEME.alarm;
  if (score >= 55) return THEME.alarmDeep;
  if (score >= 30) return THEME.signal;
  return THEME.steel;
}

export function toHtml(model, locale = 'en') {
  const L = (key, vars) => t(locale, key, vars);
  const say = speaker(locale);
  const put = (text) => asHtml(say(text), locale);
  const dir = STRINGS[locale] ? STRINGS[locale].dir : 'ltr';
  const { scan, estate, roadmap, agility, severity } = model;
  const mosca = estate.mosca;

  // Drawn twice, for a desk and for a phone, so the labels keep their size.
  const horizon = [['wide', 1212], ['narrow', 400]].map(([name, width]) => `<div class="${name}">${horizonStrip(mosca, {
    theme: 'dark',
    width,
    inset: 16,
    rtl: dir === 'rtl',
    yearWord: L('years'),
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
      put(asset.replacement)
    ];
  });

  const findingRows = (scan.findings || [])
    .filter((f) => f.severity !== 'info')
    .slice(0, 200)
    .map((finding) => [
      severityChip(L(`severity.${finding.severity}`), finding.severity),
      `<strong>${put(finding.title)}</strong>${finding.detail ? `<span class="note">${put(finding.detail)}</span>` : ''}`,
      `<code>${escapeHtml(finding.line ? `${finding.file}:${finding.line}` : finding.file)}</code>`,
      put(finding.advice)
    ]);

  const agilityRows = agility.results.map((check) => [
    `<span class="status status-${check.status}">${escapeHtml(L(`status.${check.status}`))}</span>`,
    `<strong>${put(check.title)}</strong><span class="note">${put(check.why)}</span>`,
    put(check.detail)
  ]);

  const waves = roadmap.waves
    .map((wave) => {
      const rows = wave.items.map((item) => [
        put(item.from),
        put(item.to),
        String(item.risk),
        String(item.occurrences),
        escapeHtml(say(item.effort))
      ]);
      return `<section class="wave">
  <h3>${escapeHtml(L('wave'))} ${wave.id}: ${escapeHtml(say(wave.name))} <span class="wave-window">${escapeHtml(say(wave.window))}</span></h3>
  <p>${escapeHtml(say(wave.goal))}</p>
  ${wave.items.length
    ? table([L('colAsset'), L('colTarget'), L('colRisk'), L('colUses'), L('colEffort')], rows, ['', '', 'num', 'num', ''], ['c-asset', 'c-target', 'c-num', 'c-num', 'c-effort'])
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
        [L('colAsset'), L('colSignature'), L('colKey'), L('colExpiry'), L('colSeverity')],
        certificates.map((cert) => [
          escapeHtml((cert.subject || '').split('\n')[0]),
          escapeHtml(cert.signatureAlgorithm),
          escapeHtml(cert.publicKey.name),
          String(cert.daysLeft),
          severityChip(L(`severity.${cert.severity}`), cert.severity)
        ]),
        ['', '', '', 'num', '']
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
      <span class="wordmark">miftah</span>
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

  <p class="verdict">${escapeHtml(mosca.breached ? L('moscaBreached', { deficit: mosca.deficit }) : L('moscaClear', { slack: Math.abs(mosca.deficit) }))}</p>

  <figure class="horizon-figure">${horizon}</figure>
  <p class="horizon-note">${escapeHtml(L('moscaExplain'))}</p>
</div></div>

<main>
  <section class="figures">
    <div class="figure headline">
      <span class="figure-value">${estate.readiness}</span>
      <span class="figure-label">${escapeHtml(L('readiness'))}</span>
    </div>
    <div class="figure"><span class="figure-value">${estate.counts.needsMigration}</span><span class="figure-label">${escapeHtml(L('needsMigration'))}</span></div>
    <div class="figure"><span class="figure-value">${estate.counts.assets}</span><span class="figure-label">${escapeHtml(L('assets'))}</span></div>
    <div class="figure"><span class="figure-value">${severity.critical + severity.high}</span><span class="figure-label">${escapeHtml(L('criticalHigh'))}</span></div>
    <div class="figure"><span class="figure-value">${agility.score}</span><span class="figure-label">${escapeHtml(L('agilityScore'))}</span></div>
  </section>

  <section id="composition">
    <h2>${escapeHtml(L('sectionComposition'))}</h2>
    <div class="shares">${composition}</div>
  </section>

  ${(scan.dependencies || []).length ? `<section id="dependencies">
    <h2>${escapeHtml(L('sectionDependencies'))}</h2>
    <p>${escapeHtml(L('dependenciesExplain'))}</p>
    ${table(
      [L('colLibrary'), L('colEcosystem'), L('colVersion'), L('colProvides'), L('colQuantum'), L('colAdvice')],
      [...scan.dependencies]
        .sort((a, b) => (SEVERITY_ORDER[a.severity] || 9) - (SEVERITY_ORDER[b.severity] || 9))
        .map((dep) => [
          `<strong>${escapeHtml(dep.name)}</strong>`,
          escapeHtml(dep.ecosystem),
          `<code>${escapeHtml(dep.version || '')}</code>`,
          put((dep.provides || []).join(', ')),
          quantumWord(L(`quantum.${dep.quantum}`), dep.quantum),
          put(dep.advice)
        ]),
      [],
      ['c-lib', 'c-eco', 'c-ver', 'c-prov', 'c-q', 'c-adv']
    )}
  </section>` : ''}

  <section id="inventory">
    <h2>${escapeHtml(L('sectionInventory'))}</h2>
    ${inventoryRows.length
      ? table(
        [L('colAsset'), L('colPrimitive'), L('colClassical'), L('colQuantum'), L('colRisk'), L('colUses'), L('colTarget')],
        inventoryRows,
        ['', '', '', '', '', 'num', ''],
        ['c-asset', 'c-primitive', 'c-classical', 'c-quantum', 'c-risk', 'c-uses', 'c-target']
      )
      : `<p class="empty">${escapeHtml(L('noFindings'))}</p>`}
  </section>

  <section id="findings">
    <h2>${escapeHtml(L('sectionFindings'))}</h2>
    ${findingRows.length
      ? table([L('colSeverity'), L('colFinding'), L('colLocation'), L('colAdvice')], findingRows, [], ['c-sev', 'c-what', 'c-where', 'c-adv'])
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
    <p class="agility-score">${escapeHtml(L('agilityScore'))} <strong>${agility.score}</strong> / 100
      <span class="muted">${escapeHtml(L('acrossChecks', { scorable: agility.scorable, total: agility.results.length }))}</span></p>
    ${table([L('colStatus'), L('colCheck'), L('colAdvice')], agilityRows, [], ['c-status', 'c-check', 'c-advice'])}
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

function styles(dir) {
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
  line-height: 1.6;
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

.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; margin: 14px 0; table-layout: fixed; }
#inventory col.c-asset { width: 27%; }
#inventory col.c-primitive { width: 10%; }
#inventory col.c-classical { width: 9%; }
#inventory col.c-quantum { width: 13%; }
#inventory col.c-risk { width: 11%; }
#inventory col.c-uses { width: 9%; }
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
#agility col.c-status { width: 16%; }
#agility col.c-check { width: 50%; }
#agility col.c-advice { width: 34%; }
#findings col.c-sev { width: 9%; }
#findings col.c-what { width: 26%; }
#findings col.c-where { width: 22%; }
#findings col.c-adv { width: 43%; }
th, td { overflow-wrap: break-word; }
td .mono, td code { overflow-wrap: anywhere; }
th { text-align: ${start}; font-size: 13px; font-weight: 600; line-height: 1.4; vertical-align: bottom; color: var(--slate); padding: 0 0 10px; padding-${end}: 16px; border-bottom: 2px solid var(--ink); }
td { padding: 13px 0; padding-${end}: 16px; border-bottom: 1px solid var(--paper-line); vertical-align: top; }
td.num { font-variant-numeric: tabular-nums; }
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
.risk { white-space: nowrap; }
.risk-track { display: inline-block; vertical-align: middle; width: 58px; height: 6px; background: var(--paper-line); overflow: hidden; }
.risk-fill { display: block; height: 6px; }
.risk-value { display: inline-block; vertical-align: middle; margin-${start}: 8px; font-variant-numeric: tabular-nums; font-size: 13px; color: var(--slate); }

.wave { margin-bottom: 40px; }
.wave-window { font-size: 14px; font-weight: 400; color: var(--slate); margin-${start}: 8px; }
.agility-score strong { font-size: 18px; }
.status { font-weight: 600; }
.status-pass { color: var(--live-deep); }
.status-fail { color: var(--alarm-deep); }
.status-manual, .muted { color: var(--slate); font-weight: 400; }
.empty { color: var(--slate); }

ol { margin: 0 0 14px; padding: 0; padding-${start}: 24px; }
li { margin-bottom: 12px; }

@media (max-width: 620px) {
  .vault { padding: 0 18px 32px; }
  main { padding: 0 18px 60px; }
  table { min-width: 720px; }
  .figure { padding: 14px 0; }
  .shares { display: block; }
  .shares div { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .shares b { flex: none; width: calc(var(--n) / var(--of) * 80%); min-width: 36px; }
  .shares span { padding: 0; }
  .horizon-figure .wide { display: none; }
  .horizon-figure .narrow { display: block; }
}

@media print {
  body { background: #fff; font-size: 11pt; }
  .vault { background: #fff; color: var(--ink); padding: 0 0 20pt; border-bottom: 2px solid var(--ink); }
  .vault h1, .horizon-note, .meta dt { color: var(--slate); }
  .verdict, .meta dd, .wordmark { color: var(--ink); }
  .huge { font-size: 44pt; color: var(--alarm-deep); }
  .huge.clear { color: var(--live-deep); }
  main { padding: 0; }
  section { break-inside: avoid; margin-bottom: 24pt; }
  tbody tr:hover { background: none; }
  .chip { border: 1px solid currentColor; }
}
`;
}
