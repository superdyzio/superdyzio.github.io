/* AURORA / DARK GLASS - progressive enhancement only.
   Content, anchors, (#N) links and <details> all work without this file. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  /* ---------- 1. cursor-following spotlight + subtle tilt ---------- */
  var glass = [].slice.call(document.querySelectorAll('.glass'));
  var tiltable = function (el) { return el.classList.contains('talk'); };
  var pending = null;

  function paint() {
    var p = pending; pending = null;
    if (!p) return;
    var vh = window.innerHeight;
    for (var i = 0; i < glass.length; i++) {
      var el = glass[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      var x = p.x - r.left, y = p.y - r.top;
      var near = x > -160 && x < r.width + 160 && y > -160 && y < r.height + 160;
      if (near) {
        el.style.setProperty('--mx', x.toFixed(1) + 'px');
        el.style.setProperty('--my', y.toFixed(1) + 'px');
        el.classList.add('lit');
      } else if (el.classList.contains('lit')) {
        el.classList.remove('lit');
      }
      if (tiltable(el) && !reduce.matches) {
        if (x >= 0 && x <= r.width && y >= 0 && y <= r.height) {
          el.style.setProperty('--ry', (((x / r.width) - .5) * 7).toFixed(2) + 'deg');
          el.style.setProperty('--rx', (((y / r.height) - .5) * -7).toFixed(2) + 'deg');
        } else {
          el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
        }
      }
    }
  }

  if (glass.length && fine.matches) {
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      pending = { x: e.clientX, y: e.clientY };
      raf(paint);
    }, { passive: true });
    document.addEventListener('pointerleave', function () {
      glass.forEach(function (el) { el.classList.remove('lit'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- 2. glass tooltip for (#N) references ---------- */
  var tip = document.getElementById('tip');
  var tipOwner = null;
  var KIND = { PL: 'PL', EN: 'EN' };

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function showTip(a) {
    if (!tip) return;
    tipOwner = a;
    var langs = (a.getAttribute('data-lang') || '').split('/').filter(Boolean);
    var chips = langs.map(function (l) { return '<span class="lang lang-' + l.toLowerCase() + '">' + (KIND[l] || l) + '</span>'; }).join('');
    tip.innerHTML = '<div class="tip-k"><span>Talk #' + esc(a.getAttribute('data-talk')) + '</span>' + chips + '</div><div class="tip-t">' + esc(a.getAttribute('data-title') || '') + '</div>';
    var r = a.getBoundingClientRect();
    tip.style.left = '0px'; tip.style.top = '0px';
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - tw / 2), window.innerWidth - tw - 12);
    var top = r.top - th - 12;
    if (top < 76) top = r.bottom + 12;
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
    tip.classList.add('on');
  }
  function hideTip(a) { if (tip && (!a || tipOwner === a)) { tip.classList.remove('on'); tipOwner = null; } }

  if (tip) {
    tip.removeAttribute('hidden');
    [].forEach.call(document.querySelectorAll('a.ref'), function (a) {
      var full = a.getAttribute('title');
      if (full) { a.setAttribute('aria-label', full); a.removeAttribute('title'); }
      a.addEventListener('pointerenter', function () { showTip(a); });
      a.addEventListener('pointerleave', function () { hideTip(a); });
      a.addEventListener('focus', function () { showTip(a); });
      a.addEventListener('blur', function () { hideTip(a); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
    window.addEventListener('scroll', function () { hideTip(); }, { passive: true });
  }

  /* ---------- 3. expand / collapse all years ---------- */
  var years = [].slice.call(document.querySelectorAll('details.year'));
  var head = document.querySelector('#activities-and-appearances');
  if (years.length > 1 && head && head.parentNode) {
    var box = document.createElement('div');
    box.className = 'sec-tools';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'toggle-all';
    function label() {
      var allOpen = years.every(function (d) { return d.open; });
      btn.textContent = allOpen ? 'Collapse all' : 'Expand all';
      btn.setAttribute('aria-label', allOpen ? 'Collapse all years' : 'Expand all years');
    }
    btn.addEventListener('click', function () {
      var allOpen = years.every(function (d) { return d.open; });
      years.forEach(function (d) { d.open = !allOpen; });
      label();
    });
    years.forEach(function (d) { d.addEventListener('toggle', label); });
    label();
    box.appendChild(btn);
    head.parentNode.appendChild(box);
  }

  /* ---------- 4. nav scroll-spy ---------- */
  var spies = [].slice.call(document.querySelectorAll('[data-spy]'));
  if (spies.length && 'IntersectionObserver' in window) {
    var targets = [];
    spies.forEach(function (a) {
      var h = document.getElementById(a.getAttribute('data-spy'));
      var sec = h && h.closest('section');
      if (sec) targets.push({ el: sec, link: a });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        targets.forEach(function (t) {
          var on = t.el === en.target;
          t.link.classList.toggle('is-active', on);
          if (on) t.link.setAttribute('aria-current', 'true'); else t.link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px', threshold: 0 });
    targets.forEach(function (t) { io.observe(t.el); });
  }

  /* ---------- 5. deep-link into a collapsed year ---------- */
  function openFromHash() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id) return;
    var t = document.getElementById(id);
    var d = t && t.closest && t.closest('details');
    if (d) d.open = true;
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
})();
