/*
  Site behaviour for index, web, video and family pages.
  No scroll listeners except the settle helper at the bottom, which only runs
  where scenes are pinned (desktop, motion allowed, scroll-driven animation).
*/
(function () {
  'use strict';

  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };

  /* Copyright year, generated */
  var yr = document.querySelectorAll('[data-year]');
  for (var i = 0; i < yr.length; i++) yr[i].textContent = new Date().getFullYear();

  /* Segmented controls and the occasion picker.
     A group is [data-seg="#output"]. Each button carries data-* values; every
     [data-out="key"] inside the output shows the pressed button's data-key.
     data-out="list" splits data-list on "|" into rows. */
  var groups = document.querySelectorAll('[data-seg]');
  Array.prototype.forEach.call(groups, function (group) {
    var out = document.querySelector(group.getAttribute('data-seg'));
    if (!out) return;
    group.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !group.contains(b)) return;
      Array.prototype.forEach.call(group.querySelectorAll('button'), function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      Array.prototype.forEach.call(out.querySelectorAll('[data-out]'), function (n) {
        var key = n.getAttribute('data-out');
        var v = b.getAttribute('data-' + key);
        if (v === null) return;
        if (key === 'list') {
          n.textContent = '';
          v.split('|').forEach(function (t) {
            var d = document.createElement('div');
            d.className = 'li';
            d.textContent = t;
            n.appendChild(d);
          });
        } else {
          n.textContent = v;
        }
      });
    });
  });

  /* Looping reel: respect reduced motion, pause when off-screen */
  var vid = document.querySelector('.herobg video');
  if (vid) {
    if (mq('(prefers-reduced-motion:reduce)')) {
      vid.removeAttribute('autoplay');
      vid.pause();
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
          else vid.pause();
        });
      }).observe(vid);
    }
  }

  /* Never rest mid-transition: when scrolling stops between two states, glide
     on to the next one in the direction you were going. */
  try {
    if (!(window.CSS && CSS.supports && CSS.supports('animation-timeline:view()'))) return;
    var lastY = window.pageYOffset, dir = 0, timer = 0, raf = 0, own = false;
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    var on = function () { return mq('(min-width:901px)') && !mq('(prefers-reduced-motion:reduce)'); };

    var holds = function (sec) {
      var reel = sec.classList.contains('reelwrap');
      var n = reel ? sec.querySelectorAll('.rt').length : sec.querySelectorAll('.cap').length;
      if (n < 2) return null;
      var w = 100 / n, h = [], k, lo, hi;
      for (k = 0; k < n; k++) {
        if (reel) { lo = k ? k * w + 0.3 * w : 0; hi = k < n - 1 ? k * w + 0.7 * w : 100; }
        else { lo = k ? k * w + 11 : 0; hi = k < n - 1 ? (k + 1) * w - 8 : 100; }
        h.push([lo / 100, hi / 100]);
      }
      return h;
    };

    var active = function () {
      var vh = window.innerHeight, s = document.querySelectorAll('.scene,.reelwrap.pin'), i, r;
      for (i = 0; i < s.length; i++) {
        r = s[i].getBoundingClientRect();
        if (r.top <= 2 && r.bottom >= vh - 2 && s[i].offsetHeight > vh + 50) {
          return { sec: s[i], top: window.pageYOffset + r.top, range: s[i].offsetHeight - vh };
        }
      }
      return null;
    };

    var settle = function () {
      if (!on()) return;
      var a = active(); if (!a) return;
      var h = holds(a.sec); if (!h) return;
      var y = window.pageYOffset, p = (y - a.top) / a.range, i, m = 0.01;
      for (i = 0; i < h.length; i++) if (p >= h[i][0] - m && p <= h[i][1] + m) return;
      var to = null;
      if (dir >= 0) { for (i = 0; i < h.length; i++) if (h[i][0] > p) { to = i === 0 ? 0 : (h[i][0] + h[i][1]) / 2; break; } }
      else { for (i = h.length - 1; i >= 0; i--) if (h[i][1] < p) { to = i === 0 ? 0 : (h[i][0] + h[i][1]) / 2; break; } }
      if (to === null) return;
      var from = y, dest = a.top + to * a.range, t0 = performance.now(),
          dur = Math.min(900, 420 + Math.abs(dest - from) * 0.35);
      own = true; cancelAnimationFrame(raf);
      (function f(now) {
        var k = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, from + (dest - from) * ease(k));
        if (k < 1) raf = requestAnimationFrame(f);
        else setTimeout(function () { own = false; lastY = window.pageYOffset; }, 60);
      })(t0);
    };

    var stop = function () { cancelAnimationFrame(raf); own = false; };
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset;
      if (own) return;
      if (y !== lastY) { dir = y > lastY ? 1 : -1; lastY = y; }
      clearTimeout(timer); timer = setTimeout(settle, 130);
    }, { passive: true });
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (n) {
      window.addEventListener(n, stop, { passive: true });
    });
  } catch (err) { /* motion is optional */ }
})();
