// The tabs of the guide. The arrow keys move between them, as they do in any program.
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('.tabs'), function (row) {
    var tabs = [].slice.call(row.querySelectorAll('button'));
    function open(tab) {
      tabs.forEach(function (one) {
        one.setAttribute('aria-selected', String(one === tab));
        one.tabIndex = one === tab ? 0 : -1;
        document.getElementById(one.getAttribute('aria-controls')).hidden = one !== tab;
      });
    }
    row.addEventListener('click', function (event) { if (tabs.indexOf(event.target) > -1) open(event.target); });
    row.addEventListener('keydown', function (event) {
      var step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      if (document.documentElement.dir === 'rtl') step = -step;
      var next = tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length];
      open(next);
      next.focus();
    });
  });
})();
