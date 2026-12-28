// Puts a module and all that it imports into one classic script.
//
// The console is a single file that has to open from a disk, and a browser loads no module
// from there. It used to carry its own copy of the scoring, and two copies drift apart. Now
// it runs the same files as the command line.
//
// This reads the shapes that the files of this project use, and it stops at any other.

import fs from 'node:fs';

const FROM = /^import\s+([\s\S]*?)\s+from\s+'([^']+)';[^\S\n]*$/gm;
const PASSED_ON = /^export\s*\{([^}]*)\}\s*from\s+'([^']+)';[^\S\n]*$/gm;
const LISTED = /^export\s*\{([^}]*)\};[^\S\n]*$/gm;
const DECLARED = /^export\s+((?:async\s+)?function\*?|const|class)\s+([A-Za-z_$][\w$]*)/gm;
const DEFAULT = /^export\s+default\s+([A-Za-z_$][\w$]*);[^\S\n]*$/gm;

// { a, b as c } as a pattern that takes the names out of an object
const pattern = (names) => `{ ${names.replace(/[{}]/g, '').split(',').map((one) => one.trim()).filter(Boolean).map((one) => one.replace(/\s+as\s+/, ': ')).join(', ')} }`;

// A line that is only a comment. One inside a template is text, so the quotes are counted.
function withoutComments(source) {
  let inside = false;
  return source.split('\n').filter((line) => {
    if (!inside && /^\s*\/\//.test(line)) return false;
    if ((line.match(/(?<!\\)`/g) || []).length % 2) inside = !inside;
    return true;
  }).join('\n');
}

export function bundle(entry) {
  const done = new Map();
  const parts = [];

  const add = (url, path) => {
    if (done.has(url.href)) {
      if (!done.get(url.href)) throw new Error(`Two modules import each other: ${[...path, url.pathname].join(', ')}`);
      return done.get(url.href);
    }
    done.set(url.href, null);
    let source = fs.readFileSync(url, 'utf8');
    const before = [];
    const names = new Set();

    const take = (from) => {
      if (!from.startsWith('.')) throw new Error(`${url.pathname} imports ${from}, and a page has no such module`);
      return add(new URL(from, url), [...path, url.pathname]);
    };
    source = source.replace(FROM, (whole, what, from) => {
      const name = take(from);
      if (what.startsWith('{')) before.push(`const ${pattern(what)} = ${name};`);
      else if (/^[\w$]+$/.test(what)) before.push(`const ${what} = ${name}.default;`);
      else throw new Error(`${url.pathname} imports in a way this does not read: ${what}`);
      return '';
    });
    source = source.replace(PASSED_ON, (whole, what, from) => {
      const name = take(from);
      for (const one of what.split(',').map((part) => part.trim()).filter(Boolean)) {
        const [own, as = own] = one.split(/\s+as\s+/);
        names.add(`${as}: ${name}.${own}`);
      }
      return '';
    });
    source = source.replace(LISTED, (whole, what) => {
      for (const one of what.split(',').map((part) => part.trim()).filter(Boolean)) {
        const [own, as = own] = one.split(/\s+as\s+/);
        names.add(as === own ? own : `${as}: ${own}`);
      }
      return '';
    });
    source = source.replace(DECLARED, (whole, kind, name) => {
      names.add(name);
      return `${kind} ${name}`;
    });
    source = source.replace(DEFAULT, (whole, name) => {
      names.add(`default: ${name}`);
      return '';
    });
    const left = source.match(/^(?:import|export)\b.*$/m);
    if (left) throw new Error(`${url.pathname} has a line that this does not read: ${left[0]}`);

    const id = `$${parts.length}`;
    parts.push(`const ${id} = (() => {\n${before.join('\n')}\n${withoutComments(source).trim()}\nreturn { ${[...names].join(', ')} };\n})();`);
    done.set(url.href, id);
    return id;
  };

  add(entry, []);
  // Nothing in the code may end the script it stands in.
  return `(() => {\n'use strict';\n${parts.join('\n')}\n})();`.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
}

export default bundle;
