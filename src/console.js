// Builds the console, one page that holds everything it needs. Open it from a disk or put it
// on a server, drop a scan on it, and it works the goals, the plan and the risk out again
// each time something changes.

import fs from 'node:fs';

import { bundle } from './bundle.js';
import { fontFaces } from './fonts.js';
import { ganttStyles } from './gantt.js';
import { STRINGS } from './i18n.js';
import { MONO, SANS, SANS_AR, THEME, tokens } from './theme.js';
import { VERSION } from './version.js';
import { UI } from './console/words.js';

export { UI };

const near = (file) => new URL(`./console/${file}`, import.meta.url);

// The script and the stylesheet are the same for every page, so they are put together once.
let script = '';
let styles = '';

function consoleStyles() {
  if (!styles) {
    styles = `${fontFaces()}
:root {
${tokens()}
  --sans: ${SANS};
  --sans-ar: ${SANS_AR};
  --mono: ${MONO};
  --chevron: url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" fill="none" stroke="${THEME.slate}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>`)}");
}
${ganttStyles}
${fs.readFileSync(near('style.css'), 'utf8')}`;
  }
  return styles;
}

// The invented estate that the button of the empty page opens
const sample = () => (fs.existsSync(near('sample.json')) ? JSON.parse(fs.readFileSync(near('sample.json'), 'utf8')) : null);

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// A scan carries lines of the code it read, and one of them could close the script.
const inScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

export function buildConsole(scan = null, options = {}) {
  const locale = options.locale === 'ar' ? 'ar' : 'en';
  if (!script) script = bundle(near('app.js'));
  // The copy on the website links its name back to the home page.
  const brand = options.home ? ['a', ` href="${escapeHtml(options.home)}"`] : ['div', ''];
  const name = `<${brand[0]} class="brand"${brand[1]}><span class="wordmark">Miftah</span><span class="wordmark-ar" lang="ar" dir="rtl">مفتاح</span></${brand[0]}>`;
  const given = {
    ...(options.history ? { history: options.history } : {}), ...(options.goals ? { goals: options.goals } : {}), ...(options.sample ? { sample: true } : {})
  };

  return `<!doctype html>
<html lang="${locale}" dir="${STRINGS[locale].dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Miftah</title>
<style>${consoleStyles()}</style>
</head>
<body>
<a id="skip" href="#main" onclick="document.getElementById('main').focus();return false"></a>
<div class="phone-bar">${name}</div>
<div class="app">
  <aside class="rail">${name}<nav id="sections"></nav><p class="rail-foot" id="foot"></p></aside>
  <div class="sheet">
    <header class="top" id="top"></header>
    <p class="demo" id="demo" role="note" hidden></p>
    <p class="error" id="error" role="alert" hidden></p>
    <main id="main" tabindex="-1"><p class="empty">${escapeHtml(UI[locale].start.title)}</p></main>
  </div>
</div>
<nav class="dock" id="dock"></nav>
<dialog id="aside"></dialog>
<div class="toast" id="toast" role="status" hidden></div>
<div class="tip" id="tip" role="tooltip" hidden></div>
<input type="file" id="file" accept="application/json,.json" multiple hidden>
<script>
${script}
</script>
<script>
(function () {
  var seeded = ${scan ? inScript(scan) : 'null'};
  var own = ${inScript(options.sample === false ? null : sample())};
  window.MIFTAH_VERSION = ${JSON.stringify(options.version || VERSION)};
  window.miftah.ready(Object.assign({ seeded: seeded, own: own }, ${inScript(given)}));
})();
</script>
</body>
</html>`;
}

export default buildConsole;
