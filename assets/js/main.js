// Portfolio – script commun (aucune dépendance, aucun appel réseau)
(function () {
  var root = document.documentElement;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Thème clair / sombre : posé dans <head>, inversé et mémorisé ici
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function stored() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  if (!root.dataset.theme) root.dataset.theme = stored() || (mq && mq.matches ? 'dark' : 'light');
  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    });
  });
  if (mq && mq.addEventListener) mq.addEventListener('change', function (e) {
    if (!stored()) root.dataset.theme = e.matches ? 'dark' : 'light';
  });

  // Menu mobile
  var toggle = document.querySelector('.nav-toggle'), nav = document.querySelector('.nav');
  if (toggle && nav) {
    var setMenu = function (open) { nav.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); } });
  }

  // Catégories de projets
  var filters = document.querySelectorAll('.seg button'), cats = document.querySelectorAll('.cat');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      filters.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      cats.forEach(function (c) { c.hidden = f !== 'all' && c.dataset.cat !== f; });
    });
  });

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Reflet du verre sous le pointeur
  document.addEventListener('pointermove', function (e) {
    var g = e.target.closest && e.target.closest('.glass.live');
    if (!g) return;
    var r = g.getBoundingClientRect();
    g.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    g.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // Apparition au défilement (sans script, tout reste visible)
  root.classList.add('js');
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } });
    }, { threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });

    // Lien actif dans la navigation
    var links = document.querySelectorAll('.nav a[href^="#"]');
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });
  } else {
    items.forEach(function (el) { el.classList.add('visible'); });
  }

  // Loupe : une grille d'événements ordinaires ; sous le verre, l'activité anormale ressort
  var stage = document.querySelector('.stage');
  if (!stage) return;
  var cv = stage.querySelector('canvas'), lens = stage.querySelector('.lens'), cx = cv.getContext('2d');
  var W = 0, H = 0, R = 95, G = 21, x = 0, y = 0, target = null, raf = 0, on = false, t0 = 0;
  // Chemin d'attaque, en proportions du cadre
  var path = [[.12, .2], [.3, .34], [.44, .22], [.62, .42], [.5, .6], [.7, .72], [.88, .58]];
  var bad = {};
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    bad = {};
    for (var i = 0; i < path.length - 1; i++) for (var k = 0; k <= 40; k++) {
      var px = (path[i][0] + (path[i + 1][0] - path[i][0]) * k / 40) * W, py = (path[i][1] + (path[i + 1][1] - path[i][1]) * k / 40) * H;
      bad[Math.round(px / G) + ':' + Math.round(py / G)] = 1;
    }
    if (!on) { x = W * .52; y = H * .42; }
  }
  function draw(t) {
    var c = getComputedStyle(root).getPropertyValue('--text').trim();
    cx.clearRect(0, 0, W, H); cx.fillStyle = c;
    for (var i = 1; i * G < W; i++) for (var j = 1; j * G < H - 46; j++) {
      var px = i * G, py = j * G, dx = px - x, dy = py - y, q = Math.sqrt(dx * dx + dy * dy) / R, b = bad[i + ':' + j];
      var r = 1.15, a = .2 + .1 * Math.sin(t / 900 + i * 1.7 + j * 2.3);
      if (q < 1) {
        var m = 1 + .34 * (1 - q);           // grossissement au centre du verre
        px = x + dx * m; py = y + dy * m;
        r = b ? 2.4 + 3.2 * (1 - q) : 1.3 + .5 * (1 - q); a = b ? 1 : .3;
      }
      cx.globalAlpha = a; cx.beginPath(); cx.arc(px, py, r, 0, 6.2832); cx.fill();
    }
    cx.globalAlpha = 1;
    lens.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function loop(t) {
    if (!t0) t0 = t;
    var s = (t - t0) / 1000, gx, gy;
    if (target) { gx = target[0]; gy = target[1]; }
    else {                                    // sans pointeur : la loupe suit le chemin
      var u = (1 - Math.cos(s / 7)) / 2 * (path.length - 1), n = Math.min(path.length - 2, Math.floor(u)), v = u - n;
      gx = (path[n][0] + (path[n + 1][0] - path[n][0]) * v) * W; gy = (path[n][1] + (path[n + 1][1] - path[n][1]) * v) * H;
    }
    x += (gx - x) * .07; y += (gy - y) * .07;
    draw(t); raf = on ? requestAnimationFrame(loop) : 0;
  }
  size(); draw(0);
  window.addEventListener('resize', function () { size(); draw(0); });
  function follow(e) { var r = stage.getBoundingClientRect(); target = [e.clientX - r.left, e.clientY - r.top]; if (calm) { x = target[0]; y = target[1]; draw(0); } }
  stage.addEventListener('pointermove', follow, { passive: true });
  stage.addEventListener('pointerleave', function () { target = null; });
  new MutationObserver(function () { draw(0); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  if (!calm && 'IntersectionObserver' in window) new IntersectionObserver(function (es) {
    on = es[0].isIntersecting;
    if (on && !raf) raf = requestAnimationFrame(loop);
  }).observe(stage);
})();
