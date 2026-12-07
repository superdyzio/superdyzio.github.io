/* superdyzio.dev — progressive enhancement: filters, search, counters, theme, copy. Content works without it. */
(function () {
  'use strict';
  var d = document;
  var root = d.documentElement;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var PL = root.lang === 'pl';
  var announcer = $('[data-announce]');

  function announce(msg) {
    if (!announcer) return;
    announcer.textContent = '';
    setTimeout(function () { announcer.textContent = msg; }, 30);
  }

  /* ---------- diacritic-insensitive folding (keeps string length 1:1 for highlight ranges) ---------- */
  var foldCache = {};
  function foldChar(ch) {
    if (ch < '\u0080') return ch;
    if (foldCache[ch] !== undefined) return foldCache[ch];
    var r = ch === 'ł' ? 'l' : ch.normalize ? ch.normalize('NFD').replace(/[̀-ͯ]/g, '') : ch;
    if (r.length !== 1) r = ch;
    foldCache[ch] = r;
    return r;
  }
  function fold(s) {
    var low = s.toLowerCase();
    if (low.length !== s.length) low = s;
    return low.replace(/[^\u0000-\u007f]/g, foldChar);
  }
  function tokens(q) { return fold(q.trim()).split(/\s+/).filter(Boolean); }

  /* ---------- search highlight via CSS Custom Highlight API (no DOM mutation) ---------- */
  var canHL = !!(window.CSS && CSS.highlights && window.Highlight);
  var hlRanges = {};
  function setHighlights(key, containers, toks) {
    if (!canHL) return;
    var ranges = [];
    if (toks.length) {
      containers.forEach(function (el) {
        var walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
          acceptNode: function (n) { return n.parentElement && n.parentElement.closest('.sr, .ref-tip') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
        });
        var node;
        while ((node = walker.nextNode())) {
          var text = fold(node.data);
          toks.forEach(function (t) {
            var i = text.indexOf(t);
            while (i !== -1) {
              var r = new Range();
              r.setStart(node, i); r.setEnd(node, i + t.length);
              ranges.push(r);
              i = text.indexOf(t, i + t.length);
            }
          });
        }
      });
    }
    hlRanges[key] = ranges;
    var all = [];
    Object.keys(hlRanges).forEach(function (k) { all = all.concat(hlRanges[k]); });
    CSS.highlights.set('q', new Highlight());
    var h = CSS.highlights.get('q');
    all.forEach(function (r) { h.add(r); });
  }

  /* ---------- animated numbers ---------- */
  function tween(el, to, dur) {
    var from = parseInt(el.textContent, 10) || 0;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (reduceMQ.matches || from === to) { el.textContent = to; return; }
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) el._raf = requestAnimationFrame(step);
    }
    el._raf = requestAnimationFrame(step);
  }

  /* ---------- theme ---------- */
  var themeGroups = $$('.theme');
  function currentTheme() { return root.getAttribute('data-theme') || 'system'; }
  function syncTheme() {
    var cur = currentTheme();
    $$('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === cur)); });
  }
  themeGroups.forEach(function (g) { g.hidden = false; });
  syncTheme();
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-set]');
    if (!b) return;
    var v = b.getAttribute('data-theme-set');
    if (v === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', v);
    try { if (v === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', v); } catch (err) { /* storage unavailable */ }
    syncTheme();
  });

  /* ---------- copy to clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (res, rej) {
      var ta = d.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      try { d.execCommand('copy') ? res() : rej(); } catch (err) { rej(err); }
      ta.remove();
    });
  }
  $$('[data-copy]').forEach(function (b) { b.hidden = false; });
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var text = b.getAttribute('data-copy');
    copyText(text).then(function () {
      b.classList.add('is-done');
      var label = $('.kw-copy-l', b);
      var use = $('use', b);
      if (label) label.textContent = PL ? 'Skopiowano' : 'Copied';
      if (use) use.setAttribute('href', '#i-check');
      announce((PL ? 'Skopiowano: ' : 'Copied: ') + text);
      clearTimeout(b._t);
      b._t = setTimeout(function () {
        b.classList.remove('is-done');
        if (label) label.textContent = PL ? 'Kopiuj' : 'Copy';
        if (use) use.setAttribute('href', '#i-copy');
      }, 1800);
    }, function () { announce(PL ? 'Nie udało się skopiować' : 'Copy failed'); });
  });

  /* ---------- local time in Wrocław ---------- */
  var clock = $('[data-clock]');
  if (clock && window.Intl) {
    var clockT = $('[data-clock-t]', clock);
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw', timeZoneName: 'short' }); } catch (err) { fmt = null; }
    if (fmt) {
      var tick = function () { clockT.textContent = fmt.format(new Date()) + ' in Wrocław'; };
      tick(); setInterval(tick, 30000);
      clock.hidden = false;
    }
  }

  /* ---------- stat counters + bars grow in ---------- */
  var stats = $$('.stat [data-count]');
  var bars = $('.bars');
  /* animate once on load (the bento is the first screen); final values are already in the HTML */
  if (!reduceMQ.matches && window.requestAnimationFrame) {
    stats.forEach(function (el) {
      var to = parseInt(el.getAttribute('data-count'), 10);
      el.textContent = '0';
      tween(el, to, 900);
    });
    if (bars) {
      bars.classList.add('is-pre');
      requestAnimationFrame(function () { requestAnimationFrame(function () { bars.classList.remove('is-pre'); }); });
    }
  }

  /* ---------- scroll target helper ---------- */
  function scrollToEl(el, block) {
    el.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: block || 'start' });
  }

  /* ---------- filterable lists ---------- */
  function makeResult(panel, noun, total) {
    var n = $('.result-n', panel);
    var live = $('[data-live]', panel);
    var timer;
    var initial = true;
    return function (count, filtered) {
      if (n) tween(n, count, 260);
      clearTimeout(timer);
      if (initial) { initial = false; return; }
      timer = setTimeout(function () {
        if (live) live.textContent = filtered ? count + ' of ' + total + ' ' + noun + ' shown' : 'Showing all ' + total + ' ' + noun;
      }, 450);
    };
  }
  function pressGroup(panel, f, v) {
    $$('[data-f="' + f + '"][data-v]', panel).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); });
  }

  /* talks */
  var talksPanel = $('#talks');
  var talksApi = null;
  if (talksPanel && $('.talks', talksPanel)) {
    var tRows = $$('.talk', talksPanel).map(function (li) {
      var titles = $$('.talk-title, .talk-tr-title', li).map(function (x) { return x.textContent; }).join(' ');
      return { el: li, langs: (li.getAttribute('data-langs') || '').split(' '), text: fold(titles + ' #' + li.getAttribute('data-talk')) };
    });
    var tState = { lang: 'all', q: '' };
    var tInput = $('input[data-f="q"]', talksPanel);
    var tEmpty = $('[data-empty]', talksPanel);
    var tResult = makeResult(talksPanel, 'talks', tRows.length);
    var applyTalks = function () {
      var toks = tokens(tState.q);
      var vis = 0;
      tRows.forEach(function (r) {
        var ok = (tState.lang === 'all' || r.langs.indexOf(tState.lang) !== -1) && toks.every(function (t) { return r.text.indexOf(t) !== -1; });
        r.el.hidden = !ok;
        if (ok) vis++;
      });
      tEmpty.hidden = vis !== 0;
      tResult(vis, tState.lang !== 'all' || toks.length > 0);
      setHighlights('talks', tRows.filter(function (r) { return !r.el.hidden; }).map(function (r) { return r.el; }), toks);
    };
    $('[data-toolbar="talks"]', talksPanel).hidden = false;
    talksPanel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f="lang"][data-v]');
      if (b) { tState.lang = b.getAttribute('data-v'); pressGroup(talksPanel, 'lang', tState.lang); applyTalks(); }
      if (e.target.closest('[data-clear]')) { tState = { lang: 'all', q: '' }; tInput.value = ''; pressGroup(talksPanel, 'lang', 'all'); applyTalks(); tInput.focus(); }
    });
    tInput.addEventListener('input', function () { tState.q = tInput.value; applyTalks(); });
    talksApi = { input: tInput, reset: function () { tState = { lang: 'all', q: '' }; tInput.value = ''; pressGroup(talksPanel, 'lang', 'all'); applyTalks(); } };
    applyTalks();
  }

  /* activities */
  var actsPanel = $('#activities');
  var actsApi = null;
  if (actsPanel && $('.feed', actsPanel)) {
    var groups = $$('.yg', actsPanel).map(function (g) {
      return { el: g, year: g.getAttribute('data-year'), count: $('.yg-c', g), total: $$('.act', g).length };
    });
    var aRows = $$('.act', actsPanel).map(function (li) {
      var g = li.closest('.yg');
      return {
        el: li,
        year: g.getAttribute('data-year'),
        lang: li.getAttribute('data-lang') || '',
        talks: (li.getAttribute('data-talks') || '').split(' ').filter(Boolean),
        text: fold($('.act-body', li).textContent + ' ' + g.getAttribute('data-year'))
      };
    });
    var aState = { year: 'all', lang: 'all', withTalk: false, talk: null, q: '' };
    var aInput = $('input[data-f="q"]', actsPanel);
    var aEmpty = $('[data-empty]', actsPanel);
    var aSwitch = $('[data-f="withtalk"]', actsPanel);
    var token = $('[data-token]', actsPanel);
    var aResult = makeResult(actsPanel, 'activities', aRows.length);
    var first = true;

    var applyActs = function () {
      var toks = tokens(aState.q);
      var vis = 0;
      var per = {};
      aRows.forEach(function (r) {
        var ok = (aState.year === 'all' || r.year === aState.year) &&
          (aState.lang === 'all' || r.lang.indexOf(aState.lang) !== -1) &&
          (!aState.withTalk || r.talks.length > 0) &&
          (!aState.talk || r.talks.indexOf(aState.talk) !== -1) &&
          toks.every(function (t) { return r.text.indexOf(t) !== -1; });
        var was = !r.el.hidden;
        r.el.hidden = !ok;
        if (ok && !was && !first) { r.el.classList.remove('is-in'); void r.el.offsetWidth; r.el.classList.add('is-in'); }
        if (ok) { vis++; per[r.year] = (per[r.year] || 0) + 1; }
      });
      var filtered = aState.year !== 'all' || aState.lang !== 'all' || aState.withTalk || !!aState.talk || toks.length > 0;
      groups.forEach(function (g) {
        var n = per[g.year] || 0;
        g.el.hidden = n === 0;
        g.count.textContent = filtered ? n + '/' + g.total : g.total;
      });
      aEmpty.hidden = vis !== 0;
      aResult(vis, filtered);
      setHighlights('acts', aRows.filter(function (r) { return !r.el.hidden; }).map(function (r) { return $('.act-body', r.el); }), toks);
      /* reflect state elsewhere */
      pressGroup(actsPanel, 'year', aState.year);
      pressGroup(actsPanel, 'lang', aState.lang);
      aSwitch.setAttribute('aria-checked', String(aState.withTalk));
      $$('.nav-y[data-year], .bar').forEach(function (el) {
        var y = el.getAttribute('data-year') || ($('.bar-a', el) && $('.bar-a', el).getAttribute('data-year'));
        el.classList.toggle('is-on', aState.year !== 'all' && y === aState.year);
      });
      $$('.talk').forEach(function (t) { t.classList.toggle('is-current', !!aState.talk && t.getAttribute('data-talk') === aState.talk); });
      $$('.ref[data-talk]', actsPanel).forEach(function (a) { a.classList.toggle('is-active', !!aState.talk && a.getAttribute('data-talk') === aState.talk); });
      if (aState.talk) {
        var tr = d.getElementById('talk-' + aState.talk);
        var title = tr ? $('.talk-title', tr).textContent.replace(/^#\d+\s*/, '').trim() : '';
        $('.token-n', token).textContent = '#' + aState.talk;
        $('.token-t', token).textContent = title;
        $('[data-token-link]', token).setAttribute('href', '#talk-' + aState.talk);
        token.hidden = false;
      } else {
        token.hidden = true;
      }
      first = false;
    };
    $('[data-toolbar="acts"]', actsPanel).hidden = false;

    actsPanel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f][data-v]');
      if (b) {
        aState[b.getAttribute('data-f')] = b.getAttribute('data-v');
        applyActs();
        return;
      }
      if (e.target.closest('[data-f="withtalk"]')) { aState.withTalk = !aState.withTalk; applyActs(); return; }
      if (e.target.closest('[data-token-clear]')) { aState.talk = null; applyActs(); aInput.focus(); return; }
      if (e.target.closest('[data-clear]')) { actsApi.reset(); aInput.focus(); }
    });
    aInput.addEventListener('input', function () { aState.q = aInput.value; applyActs(); });

    actsApi = {
      input: aInput,
      reset: function () { aState = { year: 'all', lang: 'all', withTalk: false, talk: null, q: '' }; aInput.value = ''; applyActs(); },
      setTalk: function (n) { aState = { year: 'all', lang: 'all', withTalk: false, talk: n, q: '' }; aInput.value = ''; applyActs(); },
      setYear: function (y) { aState.year = y; aState.talk = null; applyActs(); }
    };
    applyActs();
  }

  /* talk rows: "Appearances" buttons */
  $$('.talk-go').forEach(function (b) { b.hidden = false; });
  function flashTalk(n) {
    var row = d.getElementById('talk-' + n);
    if (!row) return;
    if (row.hidden && talksApi) talksApi.reset();
    $$('.talk.is-flash').forEach(function (t) { t.classList.remove('is-flash'); });
    void row.offsetWidth;
    row.classList.add('is-flash');
    row.addEventListener('animationend', function done() { row.classList.remove('is-flash'); row.removeEventListener('animationend', done); });
    scrollToEl(row, 'center');
    row.focus({ preventScroll: true });
  }

  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    /* "Appearances" on a talk row → filter activities to that talk */
    var go = e.target.closest('button.talk-go[data-talk]');
    if (go && actsApi) {
      actsApi.setTalk(go.getAttribute('data-talk'));
      scrollToEl(actsPanel);
      var h = $('#activities-and-appearances');
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
      return;
    }
    /* (#N) chips and any link to a talk → highlight the talk; chips in the feed also filter the feed */
    var a = e.target.closest('a[href^="#talk-"]');
    if (a) {
      var n = a.getAttribute('href').slice(6);
      if (!d.getElementById('talk-' + n)) return;
      e.preventDefault();
      if (actsApi && a.classList.contains('ref') && a.hasAttribute('data-talk')) actsApi.setTalk(n);
      flashTalk(n);
      return;
    }
    /* year bars + sidebar years → year filter */
    var y = e.target.closest('a[data-year]');
    if (y && actsApi) {
      e.preventDefault();
      actsApi.setYear(y.getAttribute('data-year'));
      scrollToEl(actsPanel);
    }
  });

  /* keyboard: "/" focuses the search of the section in view, Esc clears it */
  d.addEventListener('keydown', function (e) {
    var t = e.target;
    var typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var target = null;
      if (actsApi && actsPanel.getBoundingClientRect().top < window.innerHeight * 0.5) target = actsApi.input;
      else if (talksApi) target = talksApi.input;
      if (target) { e.preventDefault(); target.focus({ preventScroll: true }); scrollToEl(target.closest('.panel'), 'start'); }
    }
    if (e.key === 'Escape' && typing && t.type === 'search') {
      if (t.value) { t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); } else t.blur();
    }
  });

  /* ---------- scrollspy for the sidebar ---------- */
  var spyLinks = $$('.nav-a[data-spy]');
  var spyTargets = spyLinks.map(function (l) { return d.getElementById(l.getAttribute('data-spy')); }).filter(Boolean);
  if (spyTargets.length && 'IntersectionObserver' in window && $('#overview')) {
    var setSpy = function (id) {
      spyLinks.forEach(function (l) {
        if (l.getAttribute('data-spy') === id) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
      });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setSpy(en.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    spyTargets.forEach(function (t) { spy.observe(t); });
    setSpy('overview');
  }
})();
