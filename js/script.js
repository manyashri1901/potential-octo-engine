/* =====================================================================
   Foresight Concept — page behaviour
   Every feature lives in its own init function and is started from
   `boot()` at the bottom of the file. No dependencies.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------
     Shared helpers
     --------------------------------------------------------------- */

  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var PALETTE = ['#96291C', '#5B8498', '#B7A596', '#F4F1EC', '#184F61'];

  /** True when the visitor asked the OS for less motion. */
  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  /** localStorage read that never throws (private mode, blocked storage). */
  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  /** localStorage write that never throws. */
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  function storageRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  /** Subscribe to a media query in old and new browsers. */
  function onMediaChange(query, handler) {
    if (query.addEventListener) query.addEventListener('change', handler);
    else if (query.addListener) query.addListener(handler);
  }

  function isFestive() {
    return root.getAttribute('data-theme') !== 'standard';
  }

  /** Small pub/sub so features can react to theme or motion changes. */
  var listeners = [];
  function onEnvironmentChange(fn) { listeners.push(fn); }
  function notifyEnvironmentChange() { listeners.forEach(function (fn) { fn(); }); }

  onMediaChange(reducedMotionQuery, notifyEnvironmentChange);

  /* ---------------------------------------------------------------
     Theme toggle: Festive / Standard
     --------------------------------------------------------------- */
  function initThemeToggle() {
    var toggle = document.getElementById('theme-toggle');
    if (!toggle) return;

    function applyTheme(theme) {
      root.setAttribute('data-theme', theme);
      toggle.setAttribute('aria-checked', theme === 'festive' ? 'true' : 'false');
      notifyEnvironmentChange();
    }

    // The inline script in <head> already set data-theme; sync the switch to it.
    applyTheme(isFestive() ? 'festive' : 'standard');

    toggle.addEventListener('click', function () {
      var next = isFestive() ? 'standard' : 'festive';
      applyTheme(next);
      storageSet('fc-theme', next);
    });
  }

  /* ---------------------------------------------------------------
     Mobile navigation
     --------------------------------------------------------------- */
  function initNavigation() {
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('nav-menu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('is-open', open);
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Close after choosing a link so the target section is visible.
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Reset when resizing up to the desktop layout.
    var desktop = window.matchMedia('(min-width: 861px)');
    onMediaChange(desktop, function () { if (desktop.matches) setOpen(false); });
  }

  /* ---------------------------------------------------------------
     Snowfall (canvas, max 60 flakes)
     Runs only in festive mode, with motion allowed, while the tab is visible.
     --------------------------------------------------------------- */
  function initSnow() {
    var canvas = document.getElementById('snow');
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext('2d');
    var flakes = [];
    var width = 0;
    var height = 0;
    var frameId = null;
    var lastTime = 0;
    var MAX_FLAKES = 60;

    function createFlake(randomY) {
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10,
        radius: 0.8 + Math.random() * 1.8,
        speed: 12 + Math.random() * 26,          // px per second
        swayAmp: 6 + Math.random() * 14,
        swaySpeed: 0.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.2 + Math.random() * 0.35
      };
    }

    function resize() {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Fewer flakes on small screens.
      var target = Math.min(MAX_FLAKES, Math.round(width / 22));
      while (flakes.length < target) flakes.push(createFlake(true));
      flakes.length = target;
    }

    function draw(time) {
      var dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speed * dt;
        f.phase += f.swaySpeed * dt;
        var x = f.x + Math.sin(f.phase) * f.swayAmp;

        if (f.y - f.radius > height) {
          flakes[i] = createFlake(false);
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 241, 236, ' + f.alpha + ')';
        ctx.fill();
      }
      frameId = window.requestAnimationFrame(draw);
    }

    function start() {
      if (frameId !== null) return;
      lastTime = performance.now();
      frameId = window.requestAnimationFrame(draw);
    }

    function stop() {
      if (frameId === null) return;
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }

    function shouldRun() {
      return isFestive() && !prefersReducedMotion() && !document.hidden;
    }

    function update() {
      if (shouldRun()) {
        start();
      } else {
        stop();
        if (!isFestive() || prefersReducedMotion()) ctx.clearRect(0, 0, width, height);
      }
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
    document.addEventListener('visibilitychange', update);
    onEnvironmentChange(update);

    resize();
    update();

    // Exposed for testing in the console: Foresight.snowRunning()
    window.Foresight = window.Foresight || {};
    window.Foresight.snowRunning = function () { return frameId !== null; };
  }

  /* ---------------------------------------------------------------
     Hero dashboard: subtle 3D tilt that follows the mouse (desktop only)
     --------------------------------------------------------------- */
  function initHeroTilt() {
    var hero = document.querySelector('.hero');
    var tilt = document.getElementById('tilt');
    if (!hero || !tilt) return;

    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 961px)');
    var pending = null;
    var MAX_X = 6;  // degrees
    var MAX_Y = 8;

    function enabled() {
      return finePointer.matches && !prefersReducedMotion();
    }

    function reset() {
      tilt.style.setProperty('--rx', '0deg');
      tilt.style.setProperty('--ry', '0deg');
    }

    hero.addEventListener('mousemove', function (event) {
      if (!enabled()) return;
      if (pending) return;
      pending = window.requestAnimationFrame(function () {
        pending = null;
        var rect = tilt.getBoundingClientRect();
        var dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        var dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        dx = Math.max(-1, Math.min(1, dx));
        dy = Math.max(-1, Math.min(1, dy));
        tilt.style.setProperty('--rx', (-dy * MAX_X).toFixed(2) + 'deg');
        tilt.style.setProperty('--ry', (dx * MAX_Y).toFixed(2) + 'deg');
      });
    });

    hero.addEventListener('mouseleave', reset);
    onMediaChange(finePointer, reset);
    onEnvironmentChange(function () { if (!enabled()) reset(); });
  }

  /* ---------------------------------------------------------------
     Scroll reveal with staggered children
     --------------------------------------------------------------- */
  function initScrollReveal() {
    // Children of a [data-stagger] group get increasing delays.
    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (child, index) {
        if (child.classList.contains('reveal')) child.style.setProperty('--d', index);
      });
    });

    var items = document.querySelectorAll('.reveal');

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------------------------------------------------------
     Countdown to 1 January 2027, 00:00 local time
     Preview the end state with ?preview=newyear,
     or the last 10 seconds with ?preview=final10.
     --------------------------------------------------------------- */
  function initCountdown() {
    var tiles = document.getElementById('countdown-tiles');
    var endedMessage = document.getElementById('countdown-ended');
    var srText = document.getElementById('countdown-sr');
    if (!tiles || !endedMessage) return;

    var preview = new URLSearchParams(window.location.search).get('preview');
    var target = new Date(2027, 0, 1, 0, 0, 0).getTime();   // month is zero-based
    if (preview === 'final10') target = Date.now() + 10000;
    if (preview === 'newyear') target = Date.now() - 1000;

    var units = {};
    tiles.querySelectorAll('[data-unit]').forEach(function (el) {
      units[el.getAttribute('data-unit')] = el;
    });

    var timer = null;
    var lastMinuteText = '';

    /** Swap one digit, sliding the old one out and the new one in. */
    function setDigit(slot, char, animate) {
      var current = slot.querySelector('.cd-digit:not(.is-out)');
      if (current && current.textContent === char) return;

      var next = document.createElement('span');
      next.className = 'cd-digit';
      next.textContent = char;

      if (current) {
        if (animate) {
          current.classList.add('is-out');
          next.classList.add('is-in');
          // Fallback removal in case animationend does not fire (hidden tab).
          var old = current;
          setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 500);
        } else {
          slot.removeChild(current);
        }
      }
      slot.appendChild(next);
    }

    /** Render a value like "07" into per-digit slots. */
    function renderUnit(el, text, animate) {
      while (el.children.length < text.length) {
        var slot = document.createElement('span');
        slot.className = 'cd-slot';
        el.appendChild(slot);
      }
      while (el.children.length > text.length) el.removeChild(el.firstChild);
      for (var i = 0; i < text.length; i++) setDigit(el.children[i], text.charAt(i), animate);
    }

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function showEnded() {
      tiles.hidden = true;
      endedMessage.hidden = false;
      if (timer) clearTimeout(timer);
    }

    function tick(animate) {
      var remaining = target - Date.now();
      if (remaining <= 0) { showEnded(); return; }

      var totalSeconds = Math.floor(remaining / 1000);
      var days = Math.floor(totalSeconds / 86400);
      var hours = Math.floor((totalSeconds % 86400) / 3600);
      var minutes = Math.floor((totalSeconds % 3600) / 60);
      var seconds = totalSeconds % 60;
      var motion = animate && !prefersReducedMotion() && !document.hidden;

      renderUnit(units.days, pad(days), motion);
      renderUnit(units.hours, pad(hours), motion);
      renderUnit(units.minutes, pad(minutes), motion);
      renderUnit(units.seconds, pad(seconds), motion);

      // Screen-reader summary, updated once a minute rather than every second.
      var minuteText = days + ' days, ' + hours + ' hours and ' + minutes + ' minutes left in 2026.';
      if (minuteText !== lastMinuteText && srText) {
        srText.textContent = minuteText;
        lastMinuteText = minuteText;
      }

      // Schedule the next tick on the next whole second.
      timer = setTimeout(function () { tick(true); }, (remaining % 1000) + 20);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !tiles.hidden) {
        clearTimeout(timer);
        tick(false);
      }
    });

    tick(false);
  }

  /* ---------------------------------------------------------------
     Interactive checklist with saved progress
     --------------------------------------------------------------- */
  var CHECKLIST_KEY = 'fc-checklist';

  function initChecklist() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.check-card'));
    var progressText = document.getElementById('progress-text');
    var progressBar = document.getElementById('progress-bar');
    var progressFill = document.getElementById('progress-fill');
    var resetButton = document.getElementById('checklist-reset');
    if (!cards.length) return;

    var total = cards.length;
    var done = loadChecklist();

    function loadChecklist() {
      var raw = storageGet(CHECKLIST_KEY);
      if (!raw) return [];
      try {
        var parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    function saveChecklist() {
      storageSet(CHECKLIST_KEY, JSON.stringify(done));
    }

    function render() {
      cards.forEach(function (card) {
        var isDone = done.indexOf(card.getAttribute('data-task')) !== -1;
        card.setAttribute('aria-pressed', String(isDone));
      });
      var count = cards.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).length;
      var label = count === total ? 'All 5 done — nice work!' : count + ' of ' + total + ' done';
      progressText.textContent = label;
      progressBar.setAttribute('aria-valuenow', String(count));
      progressBar.setAttribute('aria-valuetext', count + ' of ' + total + ' done');
      progressFill.style.transform = 'scaleX(' + (count / total) + ')';
      return count;
    }

    function toggleTask(card) {
      var id = card.getAttribute('data-task');
      var index = done.indexOf(id);
      var before = done.length;
      if (index === -1) done.push(id); else done.splice(index, 1);
      saveChecklist();
      var count = render();
      if (count === total && before < total) launchConfetti(document.getElementById('progress'));
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () { toggleTask(card); });
    });

    if (resetButton) {
      resetButton.addEventListener('click', function () {
        done = [];
        storageRemove(CHECKLIST_KEY);
        render();
      });
    }

    render();
  }

  /** Small confetti burst in palette colours (skipped with reduced motion). */
  function launchConfetti(originEl) {
    var layer = document.getElementById('confetti');
    if (!layer || prefersReducedMotion() || !originEl || !layer.animate) return;

    var rect = originEl.getBoundingClientRect();
    var originX = rect.left + rect.width / 2;
    var originY = rect.top + rect.height / 2;
    var PIECES = 42;

    for (var i = 0; i < PIECES; i++) {
      var piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = originX + 'px';
      piece.style.top = originY + 'px';
      piece.style.background = PALETTE[i % PALETTE.length];
      if (i % 3 === 0) { piece.style.width = '6px'; piece.style.height = '6px'; piece.style.borderRadius = '50%'; }
      layer.appendChild(piece);

      var angle = Math.random() * Math.PI * 2;
      var distance = 80 + Math.random() * 180;
      var dx = Math.cos(angle) * distance;
      var dy = Math.sin(angle) * distance * 0.6 - 90;
      var spin = (Math.random() * 720 - 360) + 'deg';
      var duration = 1100 + Math.random() * 700;

      var anim = piece.animate([
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) rotate(' + spin + ')', opacity: 1, offset: 0.55 },
        { transform: 'translate(calc(-50% + ' + dx * 1.15 + 'px), calc(-50% + ' + (dy + 160) + 'px)) rotate(' + spin + ')', opacity: 0 }
      ], { duration: duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

      anim.onfinish = (function (el) { return function () { el.remove(); }; })(piece);
    }
  }

  /* ---------------------------------------------------------------
     Before vs after: animated bars and count-up numbers
     --------------------------------------------------------------- */
  function initBeforeAfter() {
    var section = document.querySelector('.compare');
    if (!section) return;

    var rows = section.querySelectorAll('.compare-row');
    var maxHours = 0;
    rows.forEach(function (row) {
      maxHours = Math.max(maxHours, parseFloat(row.getAttribute('data-manual')));
    });

    // Size every bar relative to the longest manual task.
    rows.forEach(function (row, index) {
      var manual = parseFloat(row.getAttribute('data-manual'));
      var auto = parseFloat(row.getAttribute('data-auto'));
      var manualBar = row.querySelector('.bar--manual');
      var autoBar = row.querySelector('.bar--auto');
      manualBar.style.setProperty('--bar-w', (manual / maxHours) * 82 + '%');
      autoBar.style.setProperty('--bar-w', (auto / maxHours) * 82 + '%');
      manualBar.style.setProperty('--bar-delay', index * 0.08 + 's');
      autoBar.style.setProperty('--bar-delay', index * 0.08 + 0.25 + 's');
    });

    var counters = section.querySelectorAll('[data-count]');

    function formatNumber(value, decimals) {
      return decimals ? value.toFixed(decimals).replace(/\.?0+$/, '') : String(Math.round(value));
    }

    function countUp(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var decimals = (el.getAttribute('data-count').split('.')[1] || '').length;

      if (prefersReducedMotion()) { el.textContent = formatNumber(target, decimals); return; }

      var duration = 1400;
      var start = null;
      function step(now) {
        if (start === null) start = now;
        var progress = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatNumber(target * eased, decimals);
        if (progress < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }

    function play() {
      section.classList.add('is-animated');
      counters.forEach(countUp);
    }

    if (!('IntersectionObserver' in window)) { play(); return; }

    var observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        play();
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(section);
  }

  /* ---------------------------------------------------------------
     Offer CTA: concept page, so explain instead of pretending to sell
     --------------------------------------------------------------- */
  function initOffer() {
    var button = document.getElementById('offer-cta');
    var status = document.getElementById('offer-status');
    if (!button || !status) return;

    button.addEventListener('click', function () {
      status.innerHTML = 'This is a concept demo, so there’s nothing to buy. ' +
        '<a href="#checklist">Try the checklist</a> instead.';
    });
  }

  /* ---------------------------------------------------------------
     FAQ accordion (button + aria-expanded)
     --------------------------------------------------------------- */
  function initFaq() {
    document.querySelectorAll('.faq-btn').forEach(function (button) {
      var panel = document.getElementById(button.getAttribute('aria-controls'));
      if (!panel) return;

      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        panel.classList.toggle('is-open', open);
      });
    });
  }

  /* ---------------------------------------------------------------
     Boot
     --------------------------------------------------------------- */
  function boot() {
    initThemeToggle();
    initNavigation();
    initSnow();
    initHeroTilt();
    initScrollReveal();
    initCountdown();
    initChecklist();
    initBeforeAfter();
    initOffer();
    initFaq();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
