// The table of algorithms: a search that leaves the rows that match, a name that opens the reason under it, and on a phone a job that opens its rows.
(function () {
  'use strict';
  var root = document.querySelector('.status'), box = document.getElementById('find'), said = document.getElementById('said');
  var rows = [].slice.call(root.querySelectorAll('tr[data-a]')), jobs = [].slice.call(root.querySelectorAll('tbody'));
  var plain = function (s) { return s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s\-_/]+/g, ''); };
  var why = function (tr) { var n = tr.nextElementSibling; return n && n.className === 'why' ? n : null; };
  var words = rows.map(function (tr) { var w = why(tr); return plain(tr.textContent + ' ' + (w ? w.textContent : '')); });
  function open(tr, on) { var w = why(tr), b = tr.querySelector('button'); if (!w) return; w.hidden = !on; b.setAttribute('aria-expanded', String(on)); }
  root.addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-a]'); if (!tr || !why(tr)) return;
    open(tr, why(tr).hidden);
  });
  // on a phone a job shows its name, and its rows when it is chosen
  if (window.matchMedia && matchMedia('(max-width: 640px)').matches) jobs.forEach(function (t, i) {
    var th = t.querySelector('.g th'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = th.innerHTML; th.innerHTML = ''; th.appendChild(b);
    function shut(on) { t.classList.toggle('shut', on); b.setAttribute('aria-expanded', String(!on)); }
    b.addEventListener('click', function () { shut(!t.classList.contains('shut')); }); shut(i > 0);
  });
  box.parentNode.hidden = false;
  box.addEventListener('input', function () {
    var q = plain(box.value), n = 0; root.classList.toggle('found', !!q);
    rows.forEach(function (tr, i) { var hit = !q || words[i].indexOf(q) >= 0; tr.hidden = !hit; if (hit) n++; if (!hit || !q) open(tr, false); });
    jobs.forEach(function (t) { t.hidden = !t.querySelector('tr[data-a]:not([hidden])'); });
    // a column with nothing left in it goes with its heading
    [].forEach.call(root.querySelectorAll('table'), function (t) { var off = !t.querySelector('tbody:not([hidden])'), p = t.previousElementSibling; [t, p, p.previousElementSibling].forEach(function (n) { n.hidden = off; }); });
    if (q && n === 1) open(rows.filter(function (tr) { return !tr.hidden; })[0], true);
    said.textContent = q && !n ? said.getAttribute('data-none') : '';
  });
})();
