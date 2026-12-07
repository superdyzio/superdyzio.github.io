/* Card catalogue — progressive enhancement only.
   Everything is readable and navigable without this file. */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Pull a card by clicking anywhere on it (not only on the summary). */
  var cards = document.querySelectorAll('.card');
  Array.prototype.forEach.call(cards, function (card) {
    var slip = card.querySelector('details.due');
    if (!slip) return;
    card.addEventListener('click', function (e) {
      if (e.target.closest('a, summary, .due__slip')) return;
      if (window.getSelection && String(window.getSelection())) return;
      slip.open = !slip.open;
    });
  });

  /* Escape pushes every pulled card back. */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    Array.prototype.forEach.call(document.querySelectorAll('details.due[open]'), function (d) {
      var hadFocus = d.contains(document.activeElement);
      d.open = false;
      if (hadFocus) d.querySelector('summary').focus();
    });
  });

  /* 2. Following a "cf. TLK-nn" cross-reference: pull the card, open its
        circulation record, mark the line we came from and offer a way back. */
  var origin = null;

  document.addEventListener('click', function (e) {
    var x = e.target.closest && e.target.closest('a.xref');
    if (!x) return;
    var row = x.closest('li[id]');
    origin = row ? row.id : null;
    var id = x.getAttribute('href').slice(1);
    if (location.hash === '#' + id) arrive(); /* same card requested again */
  });

  function arrive() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!/^talk-\d+$/.test(id)) return;
    var card = document.getElementById(id);
    if (!card) return;

    Array.prototype.forEach.call(document.querySelectorAll('details.due[open]'), function (d) {
      if (!card.contains(d)) d.open = false;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.card__back, .is-origin'), function (el) {
      if (el.classList.contains('card__back')) el.remove(); else el.classList.remove('is-origin');
    });

    var slip = card.querySelector('details.due');
    if (slip && origin) {
      slip.open = true;
      var line = slip.querySelector('a[href="#' + origin + '"]');
      if (line) line.parentNode.classList.add('is-origin');

      var no = document.querySelector('#' + origin + ' .acc');
      var back = document.createElement('a');
      back.className = 'card__back';
      back.href = '#' + origin;
      back.textContent = '↩ back to ' + (no ? no.textContent : 'register');
      card.querySelector('.card__stock').appendChild(back);
    }
    origin = null;
  }
  window.addEventListener('hashchange', arrive);

  /* 3. Stamps land once, the first time they are seen. They are always
        inked by default — the animation only replays the impact. */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target;
        el.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
        el.classList.add('is-inking');
        el.addEventListener('animationend', function () {
          el.classList.remove('is-inking');
          el.style.animationDelay = '';
        }, { once: true });
      });
    }, { threshold: 0.9 });
    Array.prototype.forEach.call(
      document.querySelectorAll('.field strong, .card__stamps .lang, .notice .lang'),
      function (el) { io.observe(el); }
    );
  }
})();
