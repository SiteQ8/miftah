// Builds the console, one self contained page. Drop a scan result on it and it
// scores the estate again each time one of the assumptions moves.
//
// The page script is a classic script rather than a module, so it runs from
// file:// without a server.

import fs from 'node:fs';

import { PALETTE } from './timeline.js';
import { VERSION } from './version.js';
import { STRINGS } from './i18n.js';
import { WAVES, TARGET, targetFor } from './roadmap.js';
import { THEME, SANS, SANS_AR, MONO, severityColour, verdictText, readableOn } from './theme.js';

// The page judges by the Saudi standard with the file the command line uses, so the two
// cannot say different things.
const NCS2_SOURCE = fs.readFileSync(new URL('./ncs2.js', import.meta.url), 'utf8').replace(/^export /gm, '');

// What a scan says is in English, and this gives it in Arabic, here as in the reports.
const ARABIC_SOURCE = fs.readFileSync(new URL('./arabic.js', import.meta.url), 'utf8')
  .replace(/^export default .*$/gm, '').replace(/^export /gm, '');

// The words of the page itself. A key ending in _html holds markup of our own.
export const UI = {
  en: {
    other: 'العربية', load: 'Load a scan', sample: 'Use the sample', save: 'Save report',
    h1: 'Your cryptography against a quantum computer', drop: 'Drop a scan result here',
    dropText_html: 'Run <code dir="ltr">miftah scan . --json scan.json</code> and drop the file on this page. Nothing is uploaded and nothing leaves this tab.',
    paste: 'Paste a scan result', parse: 'Read the pasted scan', sample2: 'Use the sample instead',
    demo: 'Demo data: the results shown here are hardcoded samples that only show how the tool works. Every brand, domain and organisation in them is fictional.',
    shelf: 'Data must stay secret', shelfAfter: 'years', migration: 'Migration takes', migrationAfter: 'years', horizon: 'Quantum computer in', exposure: 'Exposure',
    internet: 'Reachable from the internet', partner: 'Partner network', internal: 'Internal only', airgapped: 'Air-gapped',
    tabInventory: 'Inventory', tabFindings: 'Findings', tabRoadmap: 'Roadmap', tabStandard: 'Saudi standard',
    filter: 'Filter by algorithm, file or rule', filterLabel: 'Filter', levelLabel: 'Level of the standard',
    noAsset: 'No asset matches the filter.', noFinding: 'No finding matches the filter.', nothing: 'Nothing here.',
    svg: 'Years of migration and secrecy against the quantum computer', svgMigration: 'Migration', svgSecret: 'Must stay secret', svgExposed: 'Exposed', svgHorizon: 'Quantum computer', svgToday: 'Today',
    asIs: 'Accepted as they are', aside: 'Named only in tests, comments, documents or lists, so not judged',
    read_html: 'Each verdict has the section of the standard beside it, so it can be read against <a href="{page}">the text of the authority</a>.',
    verdict: 'At this level NCS-2:2026 does not accept {refused} of the {total} things found, {open} need a decision or a second look, and {accepted} are accepted.',
    exposedOne: 'year exposed', exposedMany: 'years exposed', marginOne: 'year of margin', marginMany: 'years of margin',
    toSettle: 'to settle', notScan: '{name} is not a scan result. {why}', notJson: 'That is not valid JSON. {why}', notLike: 'That does not look like a scan result.'
  },
  ar: {
    other: 'English', load: 'افتح ملف فحص', sample: 'جرب المثال', save: 'احفظ التقرير',
    h1: 'تشفيرك أمام الحاسوب الكمي', drop: 'ضع نتيجة الفحص هنا',
    dropText_html: 'شغل الأمر <code dir="ltr">miftah scan . --json scan.json</code> ثم ضع الملف في هذه الصفحة، ولا يرفع شيء ولا يخرج شيء من هذه النافذة.',
    paste: 'ألصق نتيجة فحص', parse: 'اقرأ ما ألصقته', sample2: 'جرب المثال بدلا من ذلك',
    demo: 'بيانات للعرض: النتائج هنا مثال ثابت يبين طريقة عمل الأداة، وكل علامة ونطاق وجهة فيه من الخيال.',
    shelf: 'سنوات سرية البيانات', shelfAfter: '', migration: 'سنوات الانتقال', migrationAfter: '', horizon: 'الحاسوب الكمي في', exposure: 'من يصل إلى النظام',
    internet: 'متصل بالإنترنت', partner: 'شبكة الشركاء', internal: 'داخلي فقط', airgapped: 'معزول عن الشبكات',
    tabInventory: 'ما وجد من تشفير', tabFindings: 'المشكلات', tabRoadmap: 'خطة الانتقال', tabStandard: 'المعيار السعودي',
    filter: 'ابحث باسم خوارزمية أو ملف', filterLabel: 'بحث', levelLabel: 'مستوى المعيار',
    noAsset: 'لا يوجد ما يطابق البحث.', noFinding: 'لا توجد مشكلة تطابق البحث.', nothing: 'لا شيء هنا.',
    svg: 'سنوات الانتقال والسرية أمام الحاسوب الكمي', svgMigration: 'الانتقال', svgSecret: 'مدة السرية', svgExposed: 'مكشوف', svgHorizon: 'الحاسوب الكمي', svgToday: 'اليوم',
    asIs: 'المقبول كما هو', aside: 'ما ورد في الاختبارات أو التعليقات أو الوثائق أو القوائم وحدها ولم يحكم عليه',
    read_html: 'بجانب كل حكم رقم البند، فيمكنك مراجعته في <a href="{page}">نص الهيئة</a>.',
    verdict: 'عدد ما وجد {total}، ولا يقبل هذا المستوى من NCS-2:2026 منه {refused}، ويحتاج {open} إلى قرار أو مراجعة، ويقبل {accepted}.',
    exposedOne: 'سنة تبقى فيها بياناتك مكشوفة', exposedMany: 'سنة تبقى فيها بياناتك مكشوفة', marginOne: 'سنة بقيت قبل أن تنكشف بياناتك', marginMany: 'سنة بقيت قبل أن تنكشف بياناتك',
    toSettle: 'يحتاج إلى قرار', notScan: 'الملف {name} ليس نتيجة فحص. {why}', notJson: 'ما ألصقته ليس بصيغة JSON صحيحة. {why}', notLike: 'لا يبدو هذا نتيجة فحص.'
  }
};

// The tables of the reports that the page uses too, so a column has one name everywhere
const REPORT_KEYS = ['colAsset', 'colPrimitive', 'colClassical', 'colQuantum', 'colRisk', 'colUses', 'colTarget', 'colSeverity', 'colFinding', 'colLocation', 'colAdvice',
  'colSection', 'colRequirement', 'colState', 'colFound', 'colVerdict', 'colUse', 'colInstead', 'readiness', 'needsMigration', 'assets', 'criticalHigh', 'peakRisk',
  'moscaBreached', 'moscaClear', 'noItems', 'wave', 'standardRequirements', 'standardChanges', 'standardMissing', 'standardBegun',
  'severity', 'quantum', 'classical', 'primitive', 'ncs', 'state', 'level', 'year', 'years'];
const reportWords = (locale) => Object.fromEntries(REPORT_KEYS.map((key) => [key, STRINGS[locale][key]]));

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildConsole(scan = null, options = {}) {
  // A scan carries lines of the code it read, and one of them could close the script.
  const seeded = scan ? JSON.stringify(scan).replace(/</g, '\\u003c') : 'null';
  const version = options.version || VERSION;
  // The copy on the website links its name back to the home page.
  const brand = options.home ? ['a', ` href="${escapeHtml(options.home)}"`] : ['div', ''];

  const locale = options.locale === 'ar' ? 'ar' : 'en';

  return `<!doctype html>
<html lang="${locale}" dir="${STRINGS[locale].dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Miftah console</title>
<style>${consoleStyles()}</style>
</head>
<body>

<div class="vault">
  <header class="bar">
    <${brand[0]} class="brand"${brand[1]}>
      <span class="wordmark">Miftah</span>
      <span class="wordmark-ar" lang="ar" dir="rtl">مفتاح</span>
    </${brand[0]}>
    <div class="bar-actions">
      <button type="button" id="language"></button>
      <button type="button" id="load" data-t="load">Load a scan</button>
      <button type="button" id="sample" data-t="sample">Use the sample</button>
      <button type="button" id="download" data-t="save" disabled>Save report</button>
      <input type="file" id="file" accept="application/json,.json" hidden>
    </div>
  </header>

  <h1 data-t="h1">Your cryptography against a quantum computer</h1>

  <section id="empty" class="dropzone">
    <h2 data-t="drop">Drop a scan result here</h2>
    <p data-t="dropText_html">Run <code>miftah scan . --json scan.json</code> and drop the file on this page. Nothing is uploaded and nothing leaves this tab.</p>
    <textarea id="paste" rows="3" placeholder='{"target":"...","findings":[],"assets":[]}' dir="ltr" data-t-label="paste" aria-label="Paste a scan result"></textarea>
    <div class="dropzone-actions">
      <button type="button" id="parse" data-t="parse">Read the pasted scan</button>
      <button type="button" id="sample2" data-t="sample2">Use the sample instead</button>
    </div>
  </section>

  <p id="error" class="error" role="alert" hidden></p>

  <div id="readout" hidden>
    <p class="sample-note" id="sampleNote" data-t="demo" role="note" hidden>Demo data: the results shown here are hardcoded samples that only show how the tool works. Every brand, domain and organisation in them is fictional.</p>
    <p class="readout-number"><span class="huge" id="deficit">0</span> <span class="huge-unit" id="deficitUnit">years exposed</span></p>
    <p class="verdict" id="verdict"></p>
    <figure id="horizonFigure"></figure>

    <div class="controls">
      <label class="control">
        <span class="control-name"><span data-t="shelf">Data must stay secret</span> <b id="shelfOut">10</b> <span data-t="shelfAfter">years</span></span>
        <input type="range" id="shelf" min="1" max="30" value="10">
      </label>
      <label class="control">
        <span class="control-name"><span data-t="migration">Migration takes</span> <b id="migrationOut">5</b> <span data-t="migrationAfter">years</span></span>
        <input type="range" id="migration" min="1" max="15" value="5">
      </label>
      <label class="control">
        <span class="control-name"><span data-t="horizon">Quantum computer in</span> <b id="horizonOut">2033</b></span>
        <input type="range" id="horizon" min="2028" max="2045" value="2033">
      </label>
      <label class="control control-select">
        <span class="control-name" data-t="exposure">Exposure</span>
        <select id="exposure">
          <option value="internet" data-t="internet" selected>Reachable from the internet</option>
          <option value="partner" data-t="partner">Partner network</option>
          <option value="internal" data-t="internal">Internal only</option>
          <option value="airgapped" data-t="airgapped">Air-gapped</option>
        </select>
      </label>
    </div>
  </div>
</div>

<main id="app">
  <div id="report" hidden>
    <section class="figures" id="figures"></section>

    <nav class="tabs" role="tablist">
      <button type="button" class="tab active" data-panel="inventory" data-t="tabInventory" role="tab" aria-selected="true">Inventory</button>
      <button type="button" class="tab" data-panel="debt" data-t="tabFindings" role="tab" aria-selected="false">Findings</button>
      <button type="button" class="tab" data-panel="roadmap" data-t="tabRoadmap" role="tab" aria-selected="false">Roadmap</button>
      <button type="button" class="tab" data-panel="standard" data-t="tabStandard" role="tab" aria-selected="false">Saudi standard</button>
      <input type="search" id="search" data-t-placeholder="filter" data-t-label="filterLabel" placeholder="Filter by algorithm, file or rule" aria-label="Filter">
    </nav>

    <section id="inventory" class="panel" role="tabpanel"></section>
    <section id="debt" class="panel" role="tabpanel" hidden></section>
    <section id="roadmap" class="panel" role="tabpanel" hidden></section>
    <section id="standard" class="panel" role="tabpanel" hidden>
      <div class="level" role="group" data-t-label="levelLabel" aria-label="Level of the standard">
        <button type="button" data-level="moderate" aria-pressed="true">MODERATE</button>
        <button type="button" data-level="advanced" aria-pressed="false">ADVANCED</button>
      </div>
      <div id="standardBody"></div>
    </section>
  </div>
</main>

<script>
${consoleScript()}
</script>
<script>
(function () {
  var seeded = ${seeded};
  window.MIFTAH_VERSION = ${JSON.stringify(version)};
  if (seeded) window.miftah.load(seeded, true);
  window.miftah.ready();
})();
</script>
</body>
</html>`;
}

function consoleScript() {
  return String.raw`
var PALETTE = ${JSON.stringify(PALETTE)};
var C = ${JSON.stringify({
    vault: THEME.vault,
    onVault: THEME.onVault,
    axis: THEME.vaultLine,
    axisText: THEME.onVaultDim,
    migration: THEME.steel,
    secrecy: THEME.steelDeep,
    exposed: THEME.signal,
    live: THEME.live,
    alarm: THEME.alarm,
    alarmDeep: THEME.alarmDeep
  })};

var QUANTUM_EXPOSURE = { broken: 1, weakened: 0.45, unknown: 0.3, resistant: 0 };
var CLASSICAL_PENALTY = { broken: 1, weak: 0.7, legacy: 0.5, acceptable: 0.2, strong: 0 };
var EXPOSURE_FACTOR = { internet: 1, partner: 0.85, internal: 0.65, airgapped: 0.35 };
var SEVERITY_WEIGHT = { critical: 100, high: 70, medium: 40, low: 15, info: 5 };
var SEVERITY_COLOUR = ${JSON.stringify({
    critical: severityColour('critical'),
    high: severityColour('high'),
    medium: severityColour('medium'),
    low: severityColour('low'),
    info: severityColour('info')
  })};
var SEVERITY_FALLBACK = ${JSON.stringify({ bg: severityColour('unrecognised'), fg: readableOn(severityColour('unrecognised')) })};
var SEVERITY_TEXT = ${JSON.stringify({
    critical: readableOn(severityColour('critical')),
    high: readableOn(severityColour('high')),
    medium: readableOn(severityColour('medium')),
    low: readableOn(severityColour('low')),
    info: readableOn(severityColour('info'))
  })};
var VERDICT_COLOUR = ${JSON.stringify({
    broken: verdictText('broken'),
    weakened: verdictText('weakened'),
    resistant: verdictText('resistant'),
    unknown: verdictText('unknown')
  })};
var UI = ${JSON.stringify(UI)};
var REPORT = ${JSON.stringify({ en: reportWords('en'), ar: reportWords('ar') })};
var toArabic = (function () {
${ARABIC_SOURCE}
return arabic;
})();

function isArabic() { return state.lang === 'ar'; }
function put(text, values) {
  return String(text).replace(/\{(\w+)\}/g, function (all, name) { return values && values[name] !== undefined ? values[name] : all; });
}
function T(key, values) { return put(UI[state.lang][key], values); }
function R(key) { return REPORT[state.lang][key]; }
function word(table, key) { return R(table)[key] || key; }
// What a scan or the standard says, in the language of the page
function say(text) {
  if (!isArabic() || text === undefined || text === null) return text;
  var found = toArabic(text);
  return found === null || found === undefined ? text : found;
}

var NCS = (function () {
${NCS2_SOURCE}
return { against: against, page: NCS2.page };
})();
var TONE = { unmet: 'broken', refused: 'broken', open: 'weakened', look: 'weakened', beside: 'weakened', case: 'weakened', met: 'resistant', accepted: 'resistant', none: 'unknown' };

var state = { lang: 'en', level: 'moderate', scan: null, profile: { shelfLife: 10, migrationYears: 5, crqcYear: 2033, exposure: 'internet' }, filter: '', panel: 'inventory' };

function esc(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function moscaDeficit(profile, now) {
  now = now || new Date();
  var yearsToHorizon = profile.crqcYear - (now.getFullYear() + now.getMonth() / 12);
  var deficit = profile.shelfLife + profile.migrationYears - yearsToHorizon;
  return {
    shelfLife: profile.shelfLife,
    migrationYears: profile.migrationYears,
    crqcYear: profile.crqcYear,
    yearsToHorizon: Number(yearsToHorizon.toFixed(2)),
    deficit: Number(deficit.toFixed(2)),
    breached: deficit > 0
  };
}

function band(score) {
  if (score >= 75) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 30) return 'medium';
  if (score > 0) return 'low';
  return 'none';
}

function scoreAsset(asset, profile, mosca) {
  var exposure = QUANTUM_EXPOSURE[asset.quantum];
  if (exposure === undefined) exposure = QUANTUM_EXPOSURE.unknown;
  var penalty = CLASSICAL_PENALTY[asset.classical];
  if (penalty === undefined) penalty = CLASSICAL_PENALTY.acceptable;
  var reach = EXPOSURE_FACTOR[profile.exposure] || 1;
  var urgency = mosca.yearsToHorizon <= 0
    ? 1
    : Math.min(1, Math.max(0, mosca.deficit) / Math.max(1, profile.shelfLife + profile.migrationYears));
  var count = asset.occurrences ? asset.occurrences.length : 1;
  var spread = Math.min(1, Math.log(count + 1) / Math.LN10 / 2);
  var raw = 0.5 * (exposure * (0.35 + 0.65 * urgency)) + 0.35 * penalty + 0.15 * spread;
  var score = Math.round(Math.min(100, raw * 100 * reach));
  return { id: asset.id, name: asset.name, score: score, band: band(score), occurrences: count };
}

function scoreEstate(assets, profile) {
  var mosca = moscaDeficit(profile);
  var scored = assets.map(function (asset) { return scoreAsset(asset, profile, mosca); });
  var broken = 0, weakened = 0, resistant = 0;
  var weightedResistant = 0, weightedTotal = 0;
  assets.forEach(function (asset) {
    var count = asset.occurrences ? asset.occurrences.length : 1;
    var weight = 1 + Math.log(count + 1) / Math.LN10;
    weightedTotal += weight;
    if (asset.quantum === 'resistant') { resistant += 1; weightedResistant += weight; }
    else if (asset.quantum === 'weakened') { weakened += 1; weightedResistant += weight * 0.5; }
    else if (asset.quantum === 'broken') { broken += 1; }
  });
  var peak = scored.reduce(function (max, item) { return Math.max(max, item.score); }, 0);
  return {
    mosca: mosca,
    readiness: weightedTotal ? Math.round((weightedResistant / weightedTotal) * 100) : 100,
    peakRisk: peak,
    band: band(peak),
    counts: {
      assets: assets.length,
      quantumBroken: broken,
      quantumWeakened: weakened,
      quantumResistant: resistant,
      needsMigration: broken + weakened
    },
    assets: scored.sort(function (a, b) { return b.score - a.score; })
  };
}

function assignWave(asset) {
  if (asset.materialType) return 0;
  if (asset.classical === 'broken' || asset.classical === 'weak') return 0;
  if (asset.quantum === 'resistant') return 1;
  if (asset.primitive === 'key-agree' || asset.primitive === 'kem' || asset.protocol === 'tls' || asset.protocol === 'ssh') return 2;
  if (asset.primitive === 'block-cipher' || asset.primitive === 'stream-cipher' || asset.primitive === 'kdf' || asset.primitive === 'ae') return 3;
  if (asset.primitive === 'signature') return 4;
  if (asset.primitive === 'pke') return 2;
  return 3;
}

var TARGET = ${JSON.stringify(TARGET)};
${targetFor}

var WAVES = ${JSON.stringify(WAVES.map(({ id, name, window, goal }) => ({ id, name, window, goal })))};

function horizonSvg(mosca) {
  // As wide as the page, so the labels keep their size on a phone.
  var width = Math.max(320, document.getElementById('horizonFigure').clientWidth || 960) + 32, height = 200;
  var today = mosca.crqcYear - mosca.yearsToHorizon;
  var migration = Math.max(0, mosca.migrationYears);
  var shelf = Math.max(0, mosca.shelfLife);
  var horizonYears = Math.max(0.1, mosca.yearsToHorizon);
  var span = Math.max(migration + shelf, horizonYears) * 1.08 + 0.8;
  var left = 16, right = width - 16, usable = right - left;
  // Time runs from the side where the reading starts.
  var rtl = isArabic(), edge = rtl ? right : left, side = rtl ? -1 : 1;
  function x(years) { return rtl ? right - (years / span) * usable : left + (years / span) * usable; }
  function between(a, b) { var p = x(a), q = x(b); return { x: Math.min(p, q), w: Math.abs(q - p) }; }
  var barY = 64, barH = 56, axisY = barY + barH + 34;
  var secrecyEnd = migration + shelf;
  var splitAt = Math.min(Math.max(horizonYears, migration), secrecyEnd);

  var svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="100%" style="direction:ltr" role="img" aria-label="' + esc(T('svg')) + '">'];
  function text(v, tx, ty, size, fill, anchor, weight) {
    return '<text x="' + Number(tx).toFixed(1) + '" y="' + ty + '" font-size="' + size + '"'
      + (weight ? ' font-weight="' + weight + '"' : '') + ' fill="' + fill + '" text-anchor="'
      + (rtl ? { start: 'end', end: 'start', middle: 'middle' }[anchor || 'start'] : anchor || 'start') + '" style="font-variant-numeric:tabular-nums">' + esc(v) + '</text>';
  }

  svg.push('<line x1="' + left + '" y1="' + axisY + '" x2="' + right + '" y2="' + axisY + '" stroke="' + C.axis + '"/>');
  var step = span > 18 ? 4 : span > 9 ? 2 : 1;
  while ((step / span) * usable < 52) step *= 2; // two years never touch
  var year = Math.ceil(today);
  while ((mosca.crqcYear - year) % step) year += 1;
  for (; year - today <= span; year += step) {
    var tick = x(year - today);
    svg.push('<line x1="' + tick.toFixed(1) + '" y1="' + axisY + '" x2="' + tick.toFixed(1) + '" y2="' + (axisY + 5) + '" stroke="' + C.axis + '"/>');
    // the first year starts at the edge of the text and not outside it
    var first = Math.abs(tick - edge) < 16;
    svg.push(text(year, first ? edge : tick, axisY + 22, 12, C.axisText, first ? 'start' : 'middle'));
  }

  var mig = between(0, migration);
  svg.push('<rect x="' + mig.x.toFixed(1) + '" y="' + barY + '" width="' + mig.w.toFixed(1) + '" height="' + barH + '" fill="' + C.migration + '"/>');
  if (mig.w > 24) svg.push(text((mig.w > 96 ? T('svgMigration') + ' ' : '') + migration, mig.x + mig.w / 2, barY + barH / 2 + 5, 14, C.onVault, 'middle', 500));

  var safe = between(migration, splitAt);
  var labelled = false;
  if (safe.w > 0) {
    svg.push('<rect x="' + safe.x.toFixed(1) + '" y="' + barY + '" width="' + safe.w.toFixed(1) + '" height="' + barH + '" fill="' + C.secrecy + '"/>');
    if (safe.w > 150) { svg.push(text(T('svgSecret') + ' ' + shelf, safe.x + safe.w / 2, barY + barH / 2 + 5, 14, C.onVault, 'middle', 500)); labelled = true; }
  }

  if (mosca.deficit > 0 && secrecyEnd > splitAt) {
    var hot = between(splitAt, secrecyEnd);
    svg.push('<rect x="' + hot.x.toFixed(1) + '" y="' + barY + '" width="' + hot.w.toFixed(1) + '" height="' + barH + '" fill="' + C.exposed + '"/>');
    var caption = T('svgExposed') + ' ' + years(mosca.deficit);
    if (hot.w > 140) {
      svg.push(text(caption, hot.x + hot.w / 2, barY + barH / 2 + 5, 14, C.vault, 'middle', 600));
      if (!labelled) {
        var whole = between(migration, secrecyEnd);
        svg.push(text(T('svgSecret') + ' ' + shelf, whole.x + whole.w / 2, barY + barH + 24, 13, C.axisText, 'middle'));
        labelled = true;
      }
    } else {
      svg.push(text(caption, hot.x + hot.w / 2, barY + barH + 24, 13, C.exposed, 'middle', 600));
    }
  }

  if (!labelled && shelf > 0) {
    var span2 = between(migration, secrecyEnd);
    svg.push(text(T('svgSecret') + ' ' + shelf, span2.x + span2.w / 2, barY + barH + 24, 13, C.axisText, 'middle'));
  }

  var hx = x(horizonYears);
  svg.push('<line x1="' + hx.toFixed(1) + '" y1="' + (barY - 30) + '" x2="' + hx.toFixed(1) + '" y2="' + axisY + '" stroke="' + C.exposed + '" stroke-width="2"/>');
  svg.push('<circle cx="' + hx.toFixed(1) + '" cy="' + (barY - 30) + '" r="4" fill="' + C.exposed + '"/>');
  var nearEnd = rtl ? hx < 210 : hx > width - 210;
  svg.push(text(T('svgHorizon') + ' ' + mosca.crqcYear, hx + (nearEnd ? -10 : 10) * side, barY - 26, 14, C.exposed, nearEnd ? 'end' : 'start', 600));
  svg.push(text(T('svgToday'), edge, barY - 14, 12, C.axisText, 'start'));
  svg.push('</svg>');
  return svg.join('');
}

function years(n) {
  if (!isArabic()) return n + (n === 1 ? ' year' : ' years');
  if (n === 1) return 'سنة واحدة';
  if (n === 2) return 'سنتين';
  return n + (n % 1 === 0 && n % 100 >= 3 && n % 100 <= 10 ? ' سنوات' : ' سنة');
}

// of is what the value is counted out of, for a score
function figure(value, label, of, headline) {
  return '<div class="figure' + (headline ? ' headline' : '') + '"><span class="figure-value">' + esc(value) + (of ? '<small> / ' + of + '</small>' : '') + '</span><span class="figure-label">' + esc(label) + '</span></div>';
}

function riskColour(score) {
  return SEVERITY_COLOUR[band(score)] || SEVERITY_COLOUR.low;
}

// AES-256-GCM is one word, so it does not break at its hyphens.
function whole(text) {
  var html = esc(text).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, '<span class="nb">$&</span>');
  return isArabic() && html && !/[\u0600-\u06ff]/.test(html) ? '<bdi dir="ltr">' + html + '</bdi>' : html;
}

function matches(text) {
  if (!state.filter) return true;
  return String(text).toLowerCase().indexOf(state.filter) !== -1;
}

// A cell with the name of its column, which a phone shows before the value
function th(key, name) { return '<td' + (name ? ' class="' + name + '"' : '') + ' data-th="' + esc(R(key)) + '">'; }
function heads(keys) { return '<thead><tr>' + keys.map(function (key) { return '<th>' + esc(R(key)) + '</th>'; }).join('') + '</tr></thead>'; }

function renderInventory(estate) {
  var scored = {};
  estate.assets.forEach(function (item) { scored[item.id] = item; });
  var rows = (state.scan.assets || []).filter(function (asset) {
    return matches(asset.name + ' ' + asset.primitive + ' ' + (asset.replacement || '') + (isArabic() ? ' ' + say(asset.name) + ' ' + word('primitive', asset.primitive) : ''));
  }).map(function (asset) {
    var score = scored[asset.id] || { score: 0 };
    var verdict = VERDICT_COLOUR[asset.quantum] || VERDICT_COLOUR.unknown;
    return '<tr>'
      + '<td class="line"><span class="asset-name">' + whole(say(asset.name)) + '</span>' + (asset.note ? '<span class="asset-note">' + esc(say(asset.note)) + '</span>' : '') + '</td>'
      + th('colPrimitive') + esc(word('primitive', asset.primitive)) + '</td>'
      + th('colClassical') + esc(word('classical', asset.classical)) + '</td>'
      + th('colQuantum', 'line') + '<strong style="color:' + verdict + '">' + esc(word('quantum', asset.quantum)) + '</strong></td>'
      + th('colRisk') + '<span class="risk"><span class="risk-track"><span class="risk-fill" style="width:' + score.score + '%;background:' + riskColour(score.score) + '"></span></span><span class="risk-value">' + score.score + '</span></span></td>'
      + th('colUses') + (asset.occurrences ? asset.occurrences.length : 0) + '</td>'
      + th('colTarget', 'line') + whole(say(asset.replacement)) + '</td>'
      + '</tr>';
  });
  if (!rows.length) return '<p class="empty">' + T('noAsset') + '</p>';
  return '<table>'
    + '<colgroup><col class="c-asset"><col class="c-primitive"><col class="c-classical">'
    + '<col class="c-quantum"><col class="c-risk"><col class="c-uses"><col class="c-target"></colgroup>'
    + heads(['colAsset', 'colPrimitive', 'colClassical', 'colQuantum', 'colRisk', 'colUses', 'colTarget'])
    + '<tbody>' + rows.join('') + '</tbody></table>';
}

function renderDebt() {
  var findings = (state.scan.findings || []).filter(function (finding) {
    return finding.severity !== 'info' && matches(finding.title + ' ' + finding.file + ' ' + finding.rule + (isArabic() ? ' ' + say(finding.title) : ''));
  }).sort(function (a, b) { return (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0); });
  if (!findings.length) return '<p class="empty">' + T('noFinding') + '</p>';
  var rows = findings.slice(0, 400).map(function (finding) {
    var where = finding.line ? finding.file + ':' + finding.line : finding.file;
    return '<tr>'
      + '<td><span class="chip" style="background:' + (SEVERITY_COLOUR[finding.severity] || SEVERITY_FALLBACK.bg) + ';color:' + (SEVERITY_TEXT[finding.severity] || SEVERITY_FALLBACK.fg) + '">' + esc(word('severity', finding.severity)) + '</span></td>'
      + '<td><strong>' + esc(say(finding.title)) + '</strong>' + (finding.detail ? '<span class="note">' + esc(say(finding.detail)) + '</span>' : '') + '</td>'
      + '<td class="line"><code dir="ltr">' + esc(where) + '</code></td>'
      + '<td class="line">' + whole(say(finding.advice)) + '</td>'
      + '</tr>';
  });
  return '<table><colgroup><col class="c-sev"><col class="c-what"><col class="c-where"><col class="c-adv"></colgroup>'
    + heads(['colSeverity', 'colFinding', 'colLocation', 'colAdvice']) + '<tbody>' + rows.join('') + '</tbody></table>';
}

function renderRoadmap(estate) {
  var scored = {};
  estate.assets.forEach(function (item) { scored[item.id] = item; });
  var buckets = WAVES.map(function (wave) { return { wave: wave, items: [] }; });
  (state.scan.assets || []).forEach(function (asset) {
    if (!matches(asset.name + ' ' + (asset.replacement || ''))) return;
    var score = scored[asset.id] || { score: 0 };
    buckets[assignWave(asset)].items.push({ asset: asset, score: score.score });
  });
  return buckets.map(function (bucket) {
    bucket.items.sort(function (a, b) { return b.score - a.score; });
    var body = bucket.items.length
      ? '<table><colgroup><col class="c-from"><col class="c-to"><col class="c-num"><col class="c-num"></colgroup>'
        + heads(['colAsset', 'colTarget', 'colRisk', 'colUses']) + '<tbody>'
        + bucket.items.map(function (item) {
            return '<tr><td class="line"><strong>' + whole(say(item.asset.name)) + '</strong></td>' + th('colTarget', 'line') + whole(say(targetFor(item.asset))) + '</td>' + th('colRisk') + item.score + '</td>' + th('colUses') + (item.asset.occurrences ? item.asset.occurrences.length : 0) + '</td></tr>';
          }).join('')
        + '</tbody></table>'
      : '<p class="empty">' + R('noItems') + '</p>';
    return '<section class="wave"><h3>' + R('wave') + ' ' + bucket.wave.id + ': ' + esc(say(bucket.wave.name)) + ' <span class="wave-window">' + esc(say(bucket.wave.window)) + '</span></h3>'
      + '<p class="wave-goal">' + esc(say(bucket.wave.goal)) + '</p>' + body + '</section>';
  }).join('');
}

function toned(word, tone) {
  return '<strong style="color:' + (VERDICT_COLOUR[TONE[tone]] || VERDICT_COLOUR.unknown) + '">' + esc(word) + '</strong>';
}

function renderStandard() {
  var result = NCS.against(state.scan, state.level);
  var counts = result.counts;
  var open = counts.look + counts.beside + counts['case'];
  var requirements = result.requirements.map(function (item) {
    var found = item.missing
      ? R('standardMissing')
      : item.id === 'pq' && item.state === 'open' ? R('standardBegun')
      : [[word('ncs', 'refused'), item.refused], [T('toSettle'), item.open], [word('ncs', 'accepted'), item.accepted]]
        .filter(function (part) { return part[1].length; })
        .map(function (part) { return part[0] + ' ' + part[1].length; }).join(isArabic() ? '، ' : ', ');
    return '<tr>' + th('colSection') + '<bdi dir="ltr">' + esc(item.at) + '</bdi></td><td class="line first"><strong>' + esc(say(item.name)) + '</strong></td>'
      + th('colState') + toned(word('state', item.state), item.state) + '</td><td class="line">' + esc(found) + '</td></tr>';
  });
  var rows = result.rows.filter(function (row) {
    return row.verdict !== 'accepted' && matches(row.name + ' ' + row.places.join(' ') + ' ' + row.at);
  }).map(function (row) {
    return '<tr><td>' + toned(word('ncs', row.verdict), row.verdict) + '</td>'
      + '<td class="line first"><strong>' + whole(say(row.name)) + '</strong><span class="note">' + esc(say(row.why.join(' '))) + '</span></td>'
      + th('colSection') + '<bdi dir="ltr">' + esc(row.at) + '</bdi></td>'
      + '<td class="line">' + row.places.map(function (place) { return '<code dir="ltr">' + esc(place) + '</code>'; }).join(' ') + '</td>'
      + th('colInstead', 'line') + whole(say(row.instead)) + '</td></tr>';
  });
  var accepted = result.rows.filter(function (row) { return row.verdict === 'accepted'; }).map(function (row) { return row.name; });
  return '<p class="standard-verdict">' + T('verdict', { refused: counts.refused, total: result.total, open: open, accepted: counts.accepted }) + '</p>'
    + '<h3>' + R('standardRequirements') + '</h3>'
    + '<table class="by-requirement"><colgroup><col class="c-at"><col class="c-name"><col class="c-state"><col class="c-found"></colgroup>'
    + heads(['colSection', 'colRequirement', 'colState', 'colFound']) + '<tbody>' + requirements.join('') + '</tbody></table>'
    + '<h3>' + R('standardChanges') + '</h3>'
    + (rows.length
      ? '<table class="by-use"><colgroup><col class="c-verdict"><col class="c-use"><col class="c-at"><col class="c-where"><col class="c-instead"></colgroup>'
        + heads(['colVerdict', 'colUse', 'colSection', 'colLocation', 'colInstead']) + '<tbody>' + rows.join('') + '</tbody></table>'
      : '<p class="empty">' + T('nothing') + '</p>')
    + (accepted.length ? '<p>' + T('asIs') + ': ' + whole(accepted.map(say).join(isArabic() ? '، ' : ', ')) + '.</p>' : '')
    + (result.aside.length ? '<p>' + T('aside') + ': ' + whole(result.aside.map(say).join(isArabic() ? '، ' : ', ')) + '.</p>' : '')
    + '<p>' + T('read_html', { page: NCS.page[state.lang] || NCS.page.en }) + '</p>';
}

function render() {
  if (!state.scan) return;
  var estate = scoreEstate(state.scan.assets || [], state.profile);
  state.estate = estate;

  var severe = (state.scan.findings || []).filter(function (f) { return f.severity === 'critical' || f.severity === 'high'; }).length;
  document.getElementById('figures').innerHTML =
    figure(estate.readiness, R('readiness'), 100, true)
    + figure(estate.counts.needsMigration, R('needsMigration'))
    + figure(estate.counts.assets, R('assets'))
    + figure(severe, R('criticalHigh'))
    + figure(estate.peakRisk, R('peakRisk'), 100);

  var mosca = estate.mosca;
  var deficit = document.getElementById('deficit');
  var unit = document.getElementById('deficitUnit');
  if (mosca.deficit > 0) {
    deficit.textContent = mosca.deficit;
    deficit.className = 'huge';
    unit.textContent = T(mosca.deficit === 1 ? 'exposedOne' : 'exposedMany');
  } else {
    deficit.textContent = Math.abs(mosca.deficit);
    deficit.className = 'huge clear';
    unit.textContent = T(Math.abs(mosca.deficit) === 1 ? 'marginOne' : 'marginMany');
  }

  document.getElementById('horizonFigure').innerHTML = horizonSvg(mosca);
  var verdict = document.getElementById('verdict');
  verdict.className = 'verdict ' + (estate.mosca.breached ? 'breached' : 'clear');
  verdict.textContent = estate.mosca.breached
    ? put(R('moscaBreached'), { deficit: years(estate.mosca.deficit) })
    : put(R('moscaClear'), { slack: years(Math.abs(estate.mosca.deficit)) });

  document.getElementById('inventory').innerHTML = renderInventory(estate);
  document.getElementById('debt').innerHTML = renderDebt();
  document.getElementById('roadmap').innerHTML = renderRoadmap(estate);
  document.getElementById('standardBody').innerHTML = renderStandard();
  Array.prototype.forEach.call(document.querySelectorAll('.level button'), function (button) {
    button.setAttribute('aria-pressed', String(button.getAttribute('data-level') === state.level));
    button.textContent = word('level', button.getAttribute('data-level'));
  });
}

function speak(lang) {
  state.lang = lang === 'ar' ? 'ar' : 'en';
  document.documentElement.lang = state.lang;
  document.documentElement.dir = isArabic() ? 'rtl' : 'ltr';
  function each(name, act) {
    Array.prototype.forEach.call(document.querySelectorAll('[' + name + ']'), function (item) { act(item, item.getAttribute(name)); });
  }
  each('data-t', function (item, key) {
    if (/_html$/.test(key)) item.innerHTML = T(key);
    else item.textContent = T(key);
  });
  each('data-t-label', function (item, key) { item.setAttribute('aria-label', T(key)); });
  each('data-t-placeholder', function (item, key) { item.setAttribute('placeholder', T(key)); });
  var button = document.getElementById('language');
  button.textContent = T('other');
  button.lang = isArabic() ? 'en' : 'ar';
  document.getElementById('error').hidden = true;
  render();
}

function showReport() {
  document.getElementById('empty').hidden = true;
  document.getElementById('readout').hidden = false;
  document.getElementById('report').hidden = false;
  document.getElementById('download').disabled = false;
}

function load(data, sample) {
  var scan = typeof data === 'string' ? JSON.parse(data) : data;
  if (!scan || typeof scan !== 'object') throw new Error(T('notLike'));
  if (!Array.isArray(scan.assets)) scan.assets = [];
  if (!Array.isArray(scan.findings)) scan.findings = [];
  state.scan = scan;
  if (scan.standard && scan.standard.level) state.level = scan.standard.level;
  document.getElementById('error').hidden = true;
  document.getElementById('sampleNote').hidden = !sample;
  showReport();
  render();
  return scan;
}

function fail(message) {
  var box = document.getElementById('error');
  box.textContent = message;
  box.hidden = false;
}

function bind() {
  var shelf = document.getElementById('shelf');
  var migration = document.getElementById('migration');
  var horizon = document.getElementById('horizon');
  var exposure = document.getElementById('exposure');

  function sync() {
    state.profile.shelfLife = Number(shelf.value);
    state.profile.migrationYears = Number(migration.value);
    state.profile.crqcYear = Number(horizon.value);
    state.profile.exposure = exposure.value;
    document.getElementById('shelfOut').textContent = shelf.value;
    document.getElementById('migrationOut').textContent = migration.value;
    document.getElementById('horizonOut').textContent = horizon.value;
    render();
  }
  [shelf, migration, horizon].forEach(function (input) { input.addEventListener('input', sync); });
  exposure.addEventListener('change', sync);
  window.addEventListener('resize', function () { if (state.estate) document.getElementById('horizonFigure').innerHTML = horizonSvg(state.estate.mosca); });

  document.getElementById('language').addEventListener('click', function () { speak(isArabic() ? 'en' : 'ar'); });

  document.getElementById('search').addEventListener('input', function (event) {
    state.filter = event.target.value.trim().toLowerCase();
    render();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
    tab.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (other) {
        other.classList.toggle('active', other === tab);
        other.setAttribute('aria-selected', String(other === tab));
      });
      state.panel = tab.getAttribute('data-panel');
      ['inventory', 'debt', 'roadmap', 'standard'].forEach(function (name) {
        document.getElementById(name).hidden = name !== state.panel;
      });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.level button'), function (button) {
    button.addEventListener('click', function () {
      state.level = button.getAttribute('data-level');
      render();
    });
  });

  var file = document.getElementById('file');
  document.getElementById('load').addEventListener('click', function () { file.click(); });
  function read(chosen) {
    var reader = new FileReader();
    reader.onload = function () {
      try { load(String(reader.result)); } catch (error) { fail(T('notScan', { name: chosen.name, why: error.message })); }
    };
    reader.readAsText(chosen);
  }
  file.addEventListener('change', function () {
    if (file.files && file.files[0]) read(file.files[0]);
    file.value = '';
  });

  document.getElementById('parse').addEventListener('click', function () {
    try { load(document.getElementById('paste').value); } catch (error) { fail(T('notJson', { why: error.message })); }
  });

  // One button is in the bar and one in the empty screen.
  ['sample', 'sample2'].forEach(function (id) {
    var button = document.getElementById(id);
    if (button) button.addEventListener('click', function () { load(sampleScan(), true); });
  });

  document.getElementById('download').addEventListener('click', function () {
    var payload = JSON.stringify({ profile: state.profile, estate: state.estate, scan: state.scan }, null, 2);
    var blob = new Blob([payload], { type: 'application/json' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'miftah-report.json';
    link.click();
    URL.revokeObjectURL(link.href);
  });

  ['dragover', 'dragenter'].forEach(function (name) {
    document.addEventListener(name, function (event) { event.preventDefault(); document.body.classList.add('dragging'); });
  });
  ['dragleave', 'drop'].forEach(function (name) {
    document.addEventListener(name, function (event) { event.preventDefault(); document.body.classList.remove('dragging'); });
  });
  document.addEventListener('drop', function (event) {
    var dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (dropped) read(dropped);
  });
}

function sampleScan() {
  return {
    target: 'sample estate',
    filesScanned: 42,
    findings: [
      { rule: 'MFT-H002', title: 'SHA-1 in use', severity: 'high', file: 'src/sign.js', line: 18, advice: 'Replace with SHA-256.', algorithm: 'SHA-1' },
      { rule: 'MFT-K001', title: 'Hardcoded secret', severity: 'critical', file: 'config/app.yaml', line: 7, advice: 'Move to a KMS and rotate.' },
      { rule: 'MFT-A003', title: 'ECDH key agreement', severity: 'high', file: 'src/tls.js', line: 44, advice: 'Move to X25519MLKEM768.', algorithm: 'ECDH' }
    ],
    assets: [
      { id: 'SHA-1', name: 'SHA-1', primitive: 'hash', classical: 'broken', quantum: 'broken', replacement: 'SHA-256', occurrences: [{ file: 'src/sign.js', line: 18 }] },
      { id: 'ECDH', name: 'ECDH', primitive: 'key-agree', classical: 'strong', quantum: 'broken', replacement: 'X25519MLKEM768 hybrid key exchange', occurrences: [{ file: 'src/tls.js', line: 44 }, { file: 'src/peer.js', line: 9 }] },
      { id: 'RSA-2048', name: 'RSA 2048', primitive: 'pke', classical: 'acceptable', quantum: 'broken', replacement: 'ML-KEM-768', occurrences: [{ file: 'src/keys.js', line: 3 }] },
      { id: 'AES-128', name: 'AES-128', primitive: 'block-cipher', classical: 'strong', quantum: 'weakened', replacement: 'AES-256', occurrences: [{ file: 'src/store.js', line: 21 }] },
      { id: 'AES-256', name: 'AES-256', primitive: 'block-cipher', classical: 'strong', quantum: 'resistant', occurrences: [{ file: 'src/vault.js', line: 12 }] }
    ]
  };
}

window.miftah = {
  load: load,
  render: render,
  scoreEstate: scoreEstate,
  moscaDeficit: moscaDeficit,
  sampleScan: sampleScan,
  state: state,
  speak: speak,
  // A link can ask for Arabic with #ar at its end.
  ready: function () { bind(); speak(window.location.hash === '#ar' ? 'ar' : document.documentElement.lang); }
};
`;
}

function consoleStyles() {
  return `
:root {
  --vault: ${THEME.vault};
  --vault-raised: ${THEME.vaultRaised};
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
  --alarm: ${THEME.alarm};
  --sans: ${SANS};
  --mono: ${MONO};
}

* { box-sizing: border-box; }

html { -webkit-text-size-adjust: 100%; }
html, body { overflow-x: clip; }

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 15px;
  line-height: 1.55;
  font-variant-numeric: tabular-nums;
  /* Some fonts draw the x between two numbers as a multiplication sign. */
  font-variant-ligatures: no-contextual;
  -webkit-font-smoothing: antialiased;
}

html[lang='ar'] body { font-family: ${SANS_AR}; line-height: 1.75; }
html[lang='ar'] .vault h1 { line-height: 1.5; }
html[lang='ar'] svg text { font-family: ${SANS_AR}; }
html[lang='ar'] .wordmark-ar { order: -1; }

:focus-visible { outline: 2px solid var(--signal); outline-offset: 2px; }

/* Content is capped; the bands behind it are not. */
.bar, .vault h1, #readout, .dropzone, #report { max-width: 1240px; margin-left: auto; margin-right: auto; }

/* the dark band */

.vault {
  background: var(--vault);
  color: var(--on-vault);
  padding: 0 32px 40px;
  color-scheme: dark;
}

.vault h1 { margin-top: 0; margin-bottom: 20px; font-size: 24px; font-weight: 600; line-height: 1.3; }

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 20px 0 30px;
}

.brand { display: flex; align-items: baseline; gap: 12px; text-decoration: none; }

.wordmark {
  font-size: 19px;
  font-weight: 600;
  color: var(--on-vault);
}

.wordmark-ar { font-size: 19px; color: var(--signal); }

.bar-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.bar-actions button {
  font-family: inherit;
  font-size: 15px;
  min-height: 44px;
  color: var(--on-vault);
  background: transparent;
  border: 1px solid var(--on-vault-dim);
  border-radius: 3px;
  padding: 6px 16px;
  cursor: pointer;
}

.bar-actions button:hover:not(:disabled) { border-color: var(--signal); color: var(--signal); }
.bar-actions button:disabled { color: var(--on-vault-dim); border-color: var(--vault-line); cursor: default; }

/* the years exposed */

.readout-number { display: flex; align-items: baseline; gap: 4px 16px; flex-wrap: wrap; margin: 0; }

.huge {
  font-size: clamp(48px, 7vw, 80px);
  font-weight: 400;
  line-height: 1;
  color: var(--signal);
}

.huge.clear { color: var(--live); }

.huge-unit { font-size: 18px; color: var(--on-vault-dim); }

.sample-note {
  margin: 0 0 24px;
  max-width: 80ch;
  font-size: 14px;
  line-height: 1.5;
  color: var(--on-vault-dim);
}

.verdict {
  margin: 18px 0 0;
  max-width: 62ch;
  font-size: 17px;
  line-height: 1.5;
  color: var(--on-vault);
}

#horizonFigure { margin: 26px 0 0; }
/* The first and the last year may stand outside the edge of the text. */
#horizonFigure svg { display: block; width: calc(100% + 32px); height: auto; margin: 0 -16px; }

/* the assumptions, under the strip they move */

.controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 22px 30px;
  margin-top: 30px;
  padding-top: 26px;
  border-top: 1px solid var(--vault-line);
}

.control { display: block; }
.control-name { display: block; font-size: 14px; color: var(--on-vault-dim); margin-bottom: 8px; }
.control-name b { color: var(--signal); font-weight: 600; font-size: 15px; }

input[type=range] { width: 100%; height: 28px; margin: 0; accent-color: var(--signal); cursor: pointer; }

select {
  font-family: inherit;
  font-size: 15px;
  width: 100%;
  min-height: 44px;
  color: var(--on-vault);
  background: var(--vault-raised);
  border: 1px solid var(--on-vault-dim);
  border-radius: 3px;
  padding: 6px 10px;
}

/* before a scan is loaded */

.dropzone { padding: 8px 0 40px; }
.dropzone h2, .dropzone p, .dropzone textarea { max-width: 62ch; }
.dropzone h2 { font-size: 20px; font-weight: 600; margin: 0 0 8px; }
.dropzone p { color: var(--on-vault-dim); margin: 0 0 16px; }
.dropzone code { font-family: var(--mono); font-size: 13px; color: var(--signal); }

.dropzone textarea {
  width: 100%;
  font-family: var(--mono);
  font-size: 13px;
  color: var(--on-vault);
  background: var(--vault-raised);
  border: 1px solid var(--vault-line);
  padding: 12px;
  resize: vertical;
}

.dropzone-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }

.dropzone-actions button {
  font-family: inherit;
  font-size: 15px;
  min-height: 44px;
  cursor: pointer;
  padding: 6px 18px;
  border-radius: 3px;
  border: 1px solid var(--on-vault-dim);
  background: transparent;
  color: var(--on-vault);
}

.dropzone-actions button:first-child { background: var(--signal); border-color: var(--signal); color: var(--vault); font-weight: 500; }
.dropzone-actions button:hover { border-color: var(--signal); }

.dragging { outline: 2px dashed var(--signal); outline-offset: -8px; }

.error { max-width: 1240px; margin: 0 auto 20px; color: var(--alarm); }

/* the tables */

#app { padding: 0 32px 80px; }

.figures {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0 24px;
  border-bottom: 1px solid var(--paper-line);
  margin-bottom: 28px;
}

.figure { display: grid; gap: 2px; align-content: start; padding: 24px 0; }
.figure-value { font-size: 28px; font-weight: 600; line-height: 1.2; }
.figure-value small { font-size: 15px; font-weight: 400; color: var(--slate); }
.figure-label { font-size: 14px; color: var(--slate); }

.tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--paper-line);
  margin-bottom: 22px;
}

.tab {
  font-family: inherit;
  font-size: 15px;
  color: var(--slate);
  background: none;
  border: 0;
  border-bottom: 2px solid transparent;
  min-height: 44px;
  padding: 8px 14px;
  margin-bottom: -1px;
  cursor: pointer;
}

.tab:first-child { padding-inline-start: 0; }

.tab:hover { color: var(--ink); }
.tab.active { color: var(--ink); border-bottom-color: var(--ink); font-weight: 600; }

#search {
  font-family: inherit;
  font-size: 15px;
  min-height: 40px;
  margin-inline-start: auto;
  margin-bottom: 8px;
  padding: 6px 12px;
  min-width: 280px;
  color: var(--ink);
  background: var(--paper-raised);
  border: 1px solid var(--slate);
  border-radius: 3px;
}

table { width: 100%; border-collapse: collapse; }

th {
  text-align: start;
  font-size: 13px;
  font-weight: 600;
  color: var(--slate);
  padding-block: 0 10px;
  padding-inline: 0 14px;
  vertical-align: bottom;
  border-bottom: 1px solid var(--paper-line);
}

td { padding-block: 14px; padding-inline: 0 14px; border-bottom: 1px solid var(--paper-line); vertical-align: top; }

tbody tr:hover { background: var(--paper-raised); }

.asset-name { font-weight: 600; }
.asset-note, .note { display: block; color: var(--slate); font-size: 14px; margin-top: 3px; max-width: 46ch; }
.nb { white-space: nowrap; }
code { overflow-wrap: anywhere; }
.mono { font-family: var(--mono); font-size: 13px; color: var(--slate); }

.chip { display: inline-block; padding: 2px 9px; font-size: 13px; font-weight: 600; white-space: nowrap; }

.risk { white-space: nowrap; }
.risk-track { display: inline-block; vertical-align: middle; width: 56px; height: 6px; background: var(--paper-line); overflow: hidden; }
.risk-fill { display: block; height: 6px; }
.risk-value { display: inline-block; vertical-align: middle; margin-inline-start: 8px; font-variant-numeric: tabular-nums; font-size: 13px; color: var(--slate); }

table { table-layout: fixed; }
#inventory col.c-asset { width: 30%; }
#inventory col.c-primitive { width: 11%; }
#inventory col.c-classical { width: 10%; }
#inventory col.c-quantum { width: 12%; }
#inventory col.c-risk { width: 11%; }
#inventory col.c-uses { width: 6%; }
#inventory col.c-target { width: 20%; }
#debt col.c-sev { width: 9%; }
#debt col.c-what { width: 27%; }
#debt col.c-where { width: 22%; }
#debt col.c-adv { width: 42%; }
.wave col.c-from { width: 28%; }
.wave col.c-to { width: 52%; }
.wave col.c-num { width: 10%; }

.by-requirement col.c-at { width: 13%; }
.by-requirement col.c-name { width: 37%; }
.by-requirement col.c-state { width: 14%; }
.by-requirement col.c-found { width: 36%; }
.by-use col.c-verdict { width: 13%; }
.by-use col.c-use { width: 33%; }
.by-use col.c-at { width: 9%; }
.by-use col.c-where { width: 20%; }
.by-use col.c-instead { width: 25%; }

.level { display: flex; margin: 0 0 18px; }
.level button {
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  min-height: 44px;
  padding: 6px 18px;
  color: var(--ink);
  background: var(--paper-raised);
  border: 1px solid var(--slate);
  cursor: pointer;
}
.level button + button { border-inline-start: 0; }
.level button[aria-pressed='true'] { background: var(--vault); border-color: var(--vault); color: var(--on-vault); }
#standard h3 { font-size: 18px; font-weight: 600; margin: 30px 0 10px; }
#standard p { max-width: 74ch; margin: 16px 0 0; }
#standard .standard-verdict { margin: 0; font-size: 17px; font-weight: 600; }
#standard a { color: var(--ink); text-underline-offset: 3px; }

.wave { margin-bottom: 34px; }
.wave h3 { font-size: 18px; font-weight: 600; margin: 0 0 4px; }
.wave-window { margin-inline-start: 8px; font-size: 14px; font-weight: 400; color: var(--slate); }
.wave-goal { color: var(--slate); margin: 0 0 14px; max-width: 68ch; }

.panel h2 { font-size: 21px; font-weight: 600; margin: 0 0 6px; }
.panel > p { color: var(--slate); max-width: 68ch; margin: 0 0 18px; }

/* Where a table does not fit, a row is written as a block, under its first cell. */
@media (max-width: 860px) {
  table, tbody { display: block; }
  thead, colgroup { display: none; }
  .wave table { border-top: 1px solid var(--ink); }
  tr { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 20px; padding: 14px 0; border-bottom: 1px solid var(--paper-line); }
  td { flex: 0 1 auto; padding: 0; border: 0; }
  td:empty { display: none; }
  td.line { flex: 1 0 100%; min-width: 0; }
  td[data-th]::before { content: attr(data-th) ": "; color: var(--slate); }
  #debt td:nth-child(2) { flex: 1 1 0; min-width: 60%; }
  #standard td.first { order: -1; }
  .asset-note, .note { max-width: none; }
}

@media (max-width: 620px) {
  .vault { padding: 0 18px 30px; }
  #app { padding: 0 18px 60px; }
  #search { margin: 12px 0; width: 100%; min-width: 0; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; animation: none !important; }
}
`;
}
