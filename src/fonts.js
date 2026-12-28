// The two fonts of the pages, written into the stylesheet itself. A page is one file that
// opens anywhere, also where there is no network.

import fs from 'node:fs';

const FACES = [
  ['Archivo', 'archivo', 'font-stretch: 100% 118%;'],
  ['Noto Sans Arabic', 'noto-sans-arabic', '']
];

let written = '';
export function fontFaces() {
  if (!written) {
    written = FACES.map(([family, file, more]) => {
      const data = fs.readFileSync(new URL(`./fonts/${file}.woff2`, import.meta.url)).toString('base64');
      return `@font-face { font-family: '${family}'; src: url(data:font/woff2;base64,${data}) format('woff2'); font-weight: 400 700; ${more} font-display: swap; }`;
    }).join('\n');
  }
  return written;
}

export default fontFaces;
