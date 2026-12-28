// Text on its way into a page: escaped, in the language of the page, and in the direction of
// its own script.

import { arabic } from './arabic.js';

export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// A value that has a cell to itself begins like a sentence.
export const cased = (text) => String(text ?? '').charAt(0).toUpperCase() + String(text ?? '').slice(1);

// The same for a line that may begin with the name of a file, which stays as it is.
export const opened = (text) => (/^[a-z]+ /.test(text) ? cased(text) : text);

// Latin text inside an Arabic page keeps its own direction.
export function asHtml(text, locale) {
  const value = String(text ?? '');
  if (/^miftah /.test(value)) return `<code>${escapeHtml(value)}</code>`;
  // AES-256-GCM is one word, so it does not break at its hyphens. A long name of a host or
  // of an algorithm breaks between its parts and not wherever the line ends.
  const html = escapeHtml(value)
    .replace(/(^|\s)(--[a-z][a-z-]*)/g, '$1<code>$2</code>')
    .replace(/(?<![\w-])[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, '<span class="nb">$&</span>')
    .replace(/@[a-z][\w.]*\.[a-z]+/g, '<wbr><span class="nb">$&</span>')
    .replace(/[A-Za-z0-9]With(?=[A-Z])|(?<=[A-Z0-9])_(?=[A-Z0-9])|(?<=[a-z0-9]\.)(?=<span class="nb">[a-z]|[a-z0-9]+\.[a-z])|(?<=<\/span>\.)(?=[a-z])/g, '$&<wbr>');
  return locale === 'ar' && value && !/[\u0600-\u06ff]/.test(value) ? `<bdi dir="ltr">${html}</bdi>` : html;
}

// Sentences that belong together. English puts one after the other, and Arabic joins them into
// one with a letter, with its only full stop at the end.
export function together(sentences, locale) {
  const list = sentences.filter(Boolean);
  if (locale !== 'ar') return list.join(' ');
  return list.map((sentence, index) => `${index ? '\u0648' : ''}${index < list.length - 1 ? sentence.replace(/\.$/, '') : sentence}`).join('\u060c ');
}

// How a page speaks its language
export function voice(locale) {
  const rtl = locale === 'ar';
  const put = (words) => asHtml(String(words), locale).replace(/<span class="nb">(\d{4}-\d\d(?:-\d\d)?)<\/span>/g, '<bdi dir="ltr" class="nb">$1</bdi>');
  const isolate = (words) => `<bdi>${escapeHtml(words)}</bdi>`;
  const date = (parts) => new Intl.DateTimeFormat(rtl ? 'ar-KW-u-nu-latn-ca-gregory' : 'en-GB', { ...parts, timeZone: 'UTC' });
  return {
    rtl,
    put,
    isolate,
    // The name of a system does not break at its hyphens. In a cell it may still break when
    // the cell is too narrow, and inside a sentence it holds on to the letter before it.
    system: (name) => `<bdi class="whole">${escapeHtml(name)}</bdi>`,
    named: (name) => `<bdi${String(name).length < 30 ? ' class="nb"' : ''}>${escapeHtml(name)}</bdi>`,
    dir: rtl ? 'rtl' : 'ltr',
    say: (words) => put(rtl ? arabic(words) ?? words : words),
    tell: (words) => put(opened(rtl ? arabic(words) ?? words : words)),
    when: (month) => date({ month: 'long', year: 'numeric' }).format(new Date(`${month.slice(0, 7)}-01T00:00:00Z`)),
    day: (day) => date({ day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${String(day).slice(0, 10)}T00:00:00Z`)),
    // Names from the estate file are escaped alone. The sentence is written with marks in
    // their places, so its own text goes through the same path as all other text.
    fill: (write, ...names) => names.reduce(
      (line, name, index) => line.replace(String.fromCharCode(1 + index), () => name),
      put(write(...names.map((_, index) => String.fromCharCode(1 + index))))
    )
  };
}
