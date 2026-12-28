// Marks the part that is being read, in the line of the front page and in the contents of the guide.
(function () {
  'use strict';
  var links = [].slice.call(document.querySelectorAll('.parts a, .toc a'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var line = document.querySelector('.parts ul, .toc ol');
  var seen = {};
  function mark() {
    var now = links.filter(function (a) { return seen[a.hash.slice(1)]; }).pop();
    links.forEach(function (a) {
      if (a !== now) { a.removeAttribute('aria-current'); return; }
      if (a.hasAttribute('aria-current')) return;
      a.setAttribute('aria-current', 'true');
      // on a phone the line is wider than the screen
      var box = a.getBoundingClientRect(), all = line.getBoundingClientRect();
      if (box.left < all.left || box.right > all.right) line.scrollLeft += box.left - all.left - 24;
    });
  }
  var watch = new IntersectionObserver(function (list) {
    list.forEach(function (one) { seen[one.target.id] = one.isIntersecting; });
    mark();
  }, { rootMargin: '-90px 0px -60% 0px' });
  links.forEach(function (a) { var part = document.getElementById(a.hash.slice(1)); if (part) watch.observe(part); });
})();
