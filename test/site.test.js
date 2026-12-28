// The website under docs/ is written by the scripts from what the tool says, and by hand. These
// check what neither of them would notice: a dead link, a page that says less in one language,
// something that the page's own rules would block.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { TEMPLATES } from '../src/goals.js';
import { POLICIES } from '../src/policies.js';

const DOCS = path.join(import.meta.dirname, '..', 'docs');
const read = (name) => fs.readFileSync(path.join(DOCS, name), 'utf8');
const PAGES = ['index.html', 'ar/index.html', 'start.html', 'ar/start.html'];

test('every page, sample and picture that the site links to is there', () => {
  for (const page of PAGES) {
    const html = read(page);
    const links = [...html.matchAll(/(?:href|src|poster)="([^"]+)"/g)].map(([, link]) => link);
    const phone = [...html.matchAll(/data-phone="([^"]+)"/g)].flatMap(([, name]) => [`${name}.mp4`, `${name}.jpg`]);
    for (const link of [...links, ...phone]) {
      if (/^(https?:|mailto:)/.test(link)) continue;
      const [file, hash] = link.split('#');
      const target = file ? path.join(DOCS, path.dirname(page), file) : path.join(DOCS, page);
      const real = fs.existsSync(target) && fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
      assert.ok(fs.existsSync(real), `${page} links to ${link}, which is not there`);
      // The console reads what follows the sign as a view of its own.
      if (hash && !real.endsWith('console.html')) assert.ok(fs.readFileSync(real, 'utf8').includes(`id="${hash}"`), `${page} links to ${link}, and nothing there has that name`);
    }
  }
});

test('no page holds what its own rules would block', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /http-equiv="Content-Security-Policy" content="default-src 'none'/, page);
    assert.ok(!/<script(?![^>]*src=)/.test(html), `${page} has a script inside it`);
    assert.ok(!/<style/.test(html) && !/ style="/.test(html), `${page} has a style inside it`);
    assert.ok(!/ on[a-z]+="/.test(html), `${page} has an event inside its markup`);
    for (const [, url] of html.matchAll(/<(?:script|img|video|source)[^>]* src="([^"]+)"/g)) assert.ok(!/^(https?:)?\/\//.test(url), `${page} loads ${url} from another place`);
  }
});

test('the two languages have the same parts in the same order', () => {
  const ids = (html) => [...html.matchAll(/<(?:section|div|dl|nav)[^>]* id="([^"]+)"/g)].map(([, id]) => id);
  for (const page of ['index.html', 'start.html']) assert.deepEqual(ids(read(`ar/${page}`)), ids(read(page)), page);
});

test('the front page has every goal and every policy of the tool', () => {
  for (const page of ['index.html', 'ar/index.html']) {
    const html = read(page);
    const between = (name) => html.slice(html.indexOf(`<!-- ${name} -->`), html.indexOf(`<!-- /${name} -->`));
    assert.equal((between('templates').match(/<dt>/g) || []).length, TEMPLATES.length, `${page}, the goals to choose from`);
    assert.equal((between('policies').match(/<tbody>.*<\/tbody>/s)[0].match(/<tr>/g) || []).length, POLICIES.length, `${page}, the policies`);
    for (const part of ['goals', 'services', 'matrix', 'history']) assert.ok(between(part).length > 400, `${page} has nothing in ${part}`);
  }
});

test('an Arabic page has no full stop inside a sentence and no mark of its own on a word', () => {
  for (const page of ['ar/index.html', 'ar/start.html']) {
    const text = read(page).replace(/<head>.*<\/head>/s, '').replace(/<(pre|code|script)[^>]*>.*?<\/\1>/gs, ' x ').replace(/<\/?(a|b|bdi|strong|em|span|small|wbr)\b[^>]*>/g, '').replace(/<[^>]+>/g, '\n');
    for (const line of text.split('\n').map((one) => one.trim()).filter((one) => /[\u0600-\u06ff]/.test(one))) {
      assert.ok(!/[\u0600-\u06ff]\.\s+\S/.test(line), `${page}: ${line}`);
      assert.ok(!/[\u064b-\u0652]/.test(line), `${page}: ${line}`);
    }
  }
});

test('what a README shows and links to is there', () => {
  const root = path.join(DOCS, '..');
  const here = [['https://raw.githubusercontent.com/SiteQ8/miftah/main/', ''], ['https://siteq8.github.io/miftah/', 'docs/']];
  for (const name of ['README.md', 'README.ar.md']) {
    const text = fs.readFileSync(path.join(root, name), 'utf8');
    const links = [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|srcset|href)="([^"]+)"/g)].map(([, mark, tag]) => here.reduce((link, [from, to]) => link.replace(from, to), mark || tag));
    assert.ok(links.length > 20, name);
    for (const link of links) {
      if (/^(https?:|#)/.test(link)) continue;
      assert.ok(fs.existsSync(path.join(root, link.split('#')[0])), `${name} links to ${link}, which is not there`);
    }
    for (const tag of ['details', 'picture', 'div']) assert.equal(text.split(`<${tag}`).length, text.split(`</${tag}>`).length, `${name} leaves a ${tag} open`);
  }
});

test('the Arabic README keeps its commands from left to right and its sentences whole', () => {
  const text = fs.readFileSync(path.join(DOCS, '..', 'README.ar.md'), 'utf8');
  const fences = text.match(/^```\w+$/gm).length;
  assert.equal(text.match(/<div dir="ltr">\n\n```\w+$/gm)?.length, fences, 'a block of commands follows the direction of the page');
  // GitHub turns a block to the script of its first letter, whatever stands around it.
  for (const [, inside] of text.matchAll(/^```\w+\n(.*?)^```$/gms)) assert.match(inside.match(/[a-z\u0600-\u06ff]/i)[0], /[a-z]/i, inside.slice(0, 80));
  const prose = text.replace(/^```\w+\n.*?^```$/gms, '').replace(/<code[^>]*>.*?<\/code>|`[^`]*`/g, 'x').replace(/\]\([^)]*\)/g, ']');
  for (const line of prose.split('\n').filter((one) => /[\u0600-\u06ff]/.test(one))) {
    assert.ok(!/[\u0600-\u06ff\]]\.\s+\S/.test(line.replace(/<[^>]+>/g, '')), line);
    assert.ok(!/[\u064b-\u0652]/.test(line), line);
  }
});
