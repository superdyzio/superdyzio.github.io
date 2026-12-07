/* Progressive enhancement only: an 8-bit "achievement unlocked" toast shown once
   per session when the Adventure Log scrolls into view. Skipped entirely for
   visitors who prefer reduced motion. All content works without this file. */
(function () {
  'use strict';
  var log = document.getElementById('adventure-log');
  if (!log || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var KEY = 'quest-log-toast';
  var store = null;
  try { store = window.sessionStorage; if (store.getItem(KEY)) return; } catch (e) { store = null; }

  var timer = null;
  function build() {
    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    var ico = document.createElement('span');
    ico.className = 'toast-ico';
    ico.setAttribute('aria-hidden', 'true');
    var txt = document.createElement('p');
    var k = document.createElement('span');
    k.className = 'toast-k';
    k.textContent = 'Achievement unlocked';
    var t = document.createElement('span');
    t.className = 'toast-t';
    t.textContent = 'Lore Seeker — you reached the Adventure Log.';
    txt.appendChild(k); txt.appendChild(t);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Dismiss notification');
    btn.textContent = '×';
    function close() { clearTimeout(timer); if (toast.parentNode) toast.parentNode.removeChild(toast); }
    btn.addEventListener('click', close);
    toast.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    toast.appendChild(ico); toast.appendChild(txt); toast.appendChild(btn);
    document.body.appendChild(toast);
    timer = setTimeout(close, 9000);
  }

  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].isIntersecting) {
        io.disconnect();
        try { if (store) store.setItem(KEY, '1'); } catch (e) {}
        build();
        break;
      }
    }
  }, { rootMargin: '0px 0px -35% 0px' });
  io.observe(log);
})();
