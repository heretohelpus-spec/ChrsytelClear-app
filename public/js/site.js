(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = window.gsap && window.ScrollTrigger;
  var motion = !reduced && hasGsap;
  if (!motion) root.classList.add('no-motion');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var isPhone = function () { return window.matchMedia('(max-width: 900px)').matches; };

  /* Nav state */
  var nav = $('#nav');
  var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Title card: 1.2s, first visit only, any input skips it */
  var card = $('#titleCard');
  function endTitle() {
    if (!root.classList.contains('js-title')) return;
    try { sessionStorage.setItem('cc-seen', '1'); } catch (e) {}
    if (motion) gsap.to(card, { autoAlpha: 0, duration: .5, ease: 'power2.out', onComplete: function () { root.classList.remove('js-title'); } });
    else root.classList.remove('js-title');
  }
  if (root.classList.contains('js-title')) {
    if (!motion) endTitle();
    else {
      gsap.from(card.querySelector('span'), { autoAlpha: 0, y: 16, duration: .7, ease: 'expo.out' });
      setTimeout(endTitle, 1200);
      ['wheel', 'touchstart', 'keydown', 'click'].forEach(function (ev) { window.addEventListener(ev, endTitle, { once: true, passive: true }); });
    }
  }

  /* Smooth scroll */
  var lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); var t = id.length > 1 && $(id);
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: 0 }); else t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      if (id === '#book') setTimeout(function () { $('#f-name').focus({ preventScroll: true }); }, reduced ? 0 : 1100);
    });
  });

  /* Method mosaic: one photo across six tiles */
  var mosaic = $('#mosaic'); var tiles = $$('.tile', mosaic); var pillars = $$('.pillar');
  function layoutMosaic() {
    var w = mosaic.clientWidth, h = mosaic.scrollHeight;
    tiles.forEach(function (t) {
      t.style.setProperty('--w', w + 'px'); t.style.setProperty('--x', t.offsetLeft - mosaic.offsetLeft + 'px');
      t.style.setProperty('--h', h + 'px'); t.style.setProperty('--y', t.offsetTop - mosaic.offsetTop + 'px');
    });
  }
  function setPillar(i, all) {
    tiles.forEach(function (t, k) { t.classList.toggle('on', all || k === i); });
    pillars.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    if (isPhone()) requestAnimationFrame(layoutMosaic);
  }
  if ('ResizeObserver' in window) new ResizeObserver(layoutMosaic).observe(mosaic);
  layoutMosaic();
  setPillar(0);

  if (motion) {
    gsap.registerPlugin(ScrollTrigger);

    /* I · Hero: title rises, light warms, camera drifts in */
    gsap.from('.hero-title .line > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .12, delay: root.classList.contains('js-title') ? 1.3 : .15 });
    gsap.from('.hero-sub, .hero-copy .btn', { autoAlpha: 0, y: 18, duration: .8, ease: 'expo.out', stagger: .1, delay: root.classList.contains('js-title') ? 1.6 : .45 });
    var heroTl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    heroTl.to('.hero-media img, .hero-fg img', { scale: 1.08, ease: 'none' }, 0).to('.hero-light', { opacity: 1, duration: .6, ease: 'none' }, 0).to('.hero-sub, .hero-copy .btn', { autoAlpha: 0, duration: .35, ease: 'none' }, 0).to('.hero-title', { autoAlpha: 0, duration: .25, ease: 'none' }, .7).to('.hero-media img', { yPercent: 9, ease: 'none' }, 0).to('.hero-fg img', { yPercent: 4, ease: 'none' }, 0).to('.hero-title .line:nth-child(1)', { y: function(){ return -innerHeight*.30 }, ease: 'none' }, 0).to('.hero-title .line:nth-child(2)', { x: function(){ return innerWidth*.30 }, y: function(){ return -innerHeight*.12 }, ease: 'none' }, 0).to('.hero-sub, .hero-copy .btn', { y: function(){ return -innerHeight*.08 }, ease: 'none' }, 0).to('.hero-media, .hero-fg', { filter: 'brightness(0.12)', duration: .45, ease: 'none' }, .55);

    /* II · Feeling: each line brightens in turn */
    gsap.set('.truth .tl', { opacity: .28 });
    var ft = gsap.timeline({ scrollTrigger: { trigger: '.feeling', start: 'top 70%', end: 'center 40%', scrub: true } });
    ft.to('.truth .tl:nth-child(1)', { opacity: 1, ease: 'none' }).to('.truth .tl:nth-child(2)', { opacity: 1, ease: 'none' });
    gsap.from('.feeling-sub', { autoAlpha: 0, y: 16, duration: .8, ease: 'expo.out', scrollTrigger: { trigger: '.feeling-sub', start: 'top 85%' } });
    gsap.fromTo('.feeling-media img', { scale: 1.1, filter: 'brightness(0.15)' }, { scale: 1, filter: 'brightness(1)', ease: 'none', scrollTrigger: { trigger: '.feeling', start: 'top bottom', end: 'top 15%', scrub: true } });

    /* III · Method: pinned, one pillar per step, all six light at the end */
    ScrollTrigger.create({
      trigger: '.method-pin', start: 'top top', end: function () { return '+=' + window.innerHeight * 4.2; }, pin: true, anticipatePin: 1,
      onUpdate: function (s) {
        var p = s.progress; var i = Math.min(5, Math.floor(p * 6.6));
        var all = p > .92;
        if (i !== setPillar.last || all !== setPillar.all) { setPillar.last = i; setPillar.all = all; setPillar(i, all); }
      }
    });

    /* IV · Ritual: ring fills 0 to 60 minutes */
    var stages = [['Open', '10 minutes'], ['Explore', '20 minutes'], ['Shift', '20 minutes'], ['Commit', '10 minutes']];
    var bounds = [10 / 60, 30 / 60, 50 / 60, 1];
    var arcItems = $$('.arc-list li'); var word = $('#ringWord'); var mins = $('#ringMin'); var lastS = -1;
    ScrollTrigger.create({
      trigger: isPhone() ? '.ritual-pin' : '.ritual', start: isPhone() ? 'top 55%' : 'top top', end: function () { return isPhone() ? 'bottom 75%' : '+=' + window.innerHeight * 1.6; }, pin: !isPhone(), anticipatePin: 1, scrub: true,
      onUpdate: function (s) {
        $('#ringFill').style.strokeDashoffset = String(1 - s.progress);
        var k = 0; while (k < 3 && s.progress > bounds[k]) k++;
        if (k !== lastS) {
          lastS = k; word.textContent = stages[k][0]; mins.textContent = stages[k][1]; $('#ringDesc').textContent = arcItems[k].querySelector('p').textContent;
          arcItems.forEach(function (li, j) { li.classList.toggle('on', j === k); });
        }
      }
    });
    /* Included: lead text rises in; each item lights and draws its gold rule as it crosses the middle */
    gsap.from('.included-lead > *', { autoAlpha: 0, y: 30, duration: .9, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.included', start: 'top 70%' } });
    $$('.included-list li').forEach(function (li) {
      gsap.fromTo(li, { '--line': 0 }, { '--line': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 80%', end: 'top 50%', scrub: true } });
      ScrollTrigger.create({ trigger: li, start: 'top 62%', end: 'bottom 38%', toggleClass: 'on' });
    });


    /* Parallax layers (desktop): photos drift slower than the page, headings slightly faster */
    if (!isPhone()) {
      ['.woman-media img', '.invitation-media img'].forEach(function (sel) {
        var el = $(sel); var sec = el.closest('section');
        gsap.fromTo(el, { yPercent: -7, scale: 1.16 }, { yPercent: 7, scale: 1.16, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      $$('.included .section-title, .faq .section-title, .invitation .section-title').forEach(function (el) {
        gsap.fromTo(el, { y: 50 }, { y: -30, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.fromTo('.ritual-media img', { scale: 1 }, { scale: 1.1, ease: 'none', scrollTrigger: { trigger: '.ritual', start: 'top top', end: function () { return '+=' + window.innerHeight * 1.6; }, scrub: true } });
    }

    /* V · Chrystel: portrait develops out of black */
    gsap.fromTo('.woman-media img', { filter: 'brightness(0)' }, { filter: 'brightness(1)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.woman', start: 'top 65%' } });
    gsap.from('.woman-copy > *', { autoAlpha: 0, y: 20, duration: .8, ease: 'expo.out', stagger: .1, delay: .3, scrollTrigger: { trigger: '.woman', start: 'top 60%' } });

    /* VI · Prices */
    gsap.from('.price', { autoAlpha: 0, y: 26, duration: .8, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.prices', start: 'top 82%' } });

    /* VII · Arrival: she walks toward you */
    gsap.fromTo('.arrival-media img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.arrival', start: 'top bottom', end: 'top top', scrub: true } });
    gsap.from('.book-form .field, .book-form .btn', { autoAlpha: 0, y: 16, duration: .7, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.book-form', start: 'top 88%' } });

    window.addEventListener('load', function () { layoutMosaic(); ScrollTrigger.refresh(); });
  } else {
    setPillar(0, true);
    arcAllOn();
  }
  function arcAllOn() { $$('.arc-list li').forEach(function (li) { li.classList.add('on'); }); }

  /* Light dust in the ritual beam (paused off-screen) */
  (function dust() {
    var c = $('#dust'); if (!c || reduced) return;
    var ctx = c.getContext('2d'); var dpr = Math.min(2, window.devicePixelRatio || 1); var parts = []; var running = false; var W = 0, H = 0;
    function size() { W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function seed() { parts = []; for (var i = 0; i < 60; i++) parts.push({ x: W * (.45 + Math.random() * .45), y: Math.random() * H, r: .6 + Math.random() * 1.6, v: .12 + Math.random() * .35, a: .15 + Math.random() * .45, d: Math.random() * 6.28 }); }
    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i]; p.y -= p.v; p.d += .01; p.x += Math.sin(p.d) * .15;
        if (p.y < -5) { p.y = H + 5; p.x = W * (.45 + Math.random() * .45); }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = 'rgba(240,196,140,' + p.a + ')'; ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    size(); seed();
    window.addEventListener('resize', function () { size(); seed(); });
    new IntersectionObserver(function (e) { var was = running; running = e[0].isIntersecting; if (running && !was) requestAnimationFrame(tick); }).observe(c);
  })();

  /* Phone booking bar: hidden while the form is on screen or typing */
  var bar = $('#mobileBar');
  if (bar && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { bar.classList.toggle('hide', e[0].isIntersecting); }, { threshold: .15 }).observe($('#book'));
  }

  /* Booking form */
  var form = $('#bookForm'); var status = $('#formStatus'); var btn = $('#bookBtn');
  function fieldError(id, msg) {
    var el = $('#f-' + id); var err = $('#e-' + id);
    el.parentNode.classList.toggle('invalid', !!msg); el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) el.setAttribute('aria-describedby', 'e-' + id); else el.removeAttribute('aria-describedby');
    err.textContent = msg || '';
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.name.value.trim(); var email = form.email.value.trim(); var ok = true;
    fieldError('name', name ? '' : 'Please add your name so Chrystel knows who to reply to.'); if (!name) ok = false;
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    fieldError('email', emailOk ? '' : (email ? 'That email looks incomplete. Check it and try again.' : 'Please add your email so Chrystel can reply.')); if (!emailOk) ok = false;
    if (!ok) { (name ? form.email : form.name).focus(); return; }
    btn.disabled = true; status.textContent = 'Sending…';
    fetch('/api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, email: email, note: form.note.value.trim(), company: form.company.value }) })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function () {
        form.classList.add('sent'); status.textContent = '';
        var t = document.createElement('p'); t.className = 'thanks'; t.setAttribute('role', 'status'); t.tabIndex = -1;
        t.textContent = 'Thank you, ' + name.split(' ')[0] + '. Chrystel will be in touch.';
        form.parentNode.appendChild(t); t.focus();
        $('#book').classList.add('warm');
      })
      .catch(function () {
        btn.disabled = false;
        status.textContent = 'Your request did not go through. Please try again in a moment, or message Chrystel on Instagram @makeitchrystelclear.';
      });
  });
})();
