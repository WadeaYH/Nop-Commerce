/* Light mode: applied first so the page does not flash dark */
try { if (localStorage.getItem('pix-theme') === 'light') document.documentElement.classList.add('mk-light'); } catch (e) { }

/* PIX sound: 8-bit sound effects and game music, made live with the Web Audio API (no sound files).
   window.PixSfx.play(name), .music(on), .on(), .toggle(). Off when the shopper mutes it (saved in localStorage). */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, musicBus = null, noiseBuf = null;
  var enabled = true;
  try { enabled = localStorage.getItem('pix-sound') !== 'off'; } catch (e) { }

  function init() {
    if (ctx || !AC) return ctx;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .32;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  /* browsers only allow sound after the first click or key press */
  function unlock() { if (!enabled) return; init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, unlock, { capture: true, passive: true }); });

  function tone(o) {
    var t = ctx.currentTime + (o.at || 0), dur = o.dur || .1;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    if (o.vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.f * .04; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur); }
    var v = o.vol || .2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + .004);
    g.gain.setValueAtTime(v, t + dur * (o.hold || .5));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.bus || master);
    osc.start(t); osc.stop(t + dur + .02);
  }
  function noise(o) {
    var t = ctx.currentTime + (o.at || 0), dur = o.dur || .2;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.f || 3000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    f.Q.value = o.q || 1;
    var g = ctx.createGain(), v = o.vol || .2;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || master);
    src.start(t, Math.random() * .5); src.stop(t + dur + .02);
  }
  function arp(notes, step, o) {
    notes.forEach(function (f, i) { tone(Object.assign({ f: f, dur: step * 1.1, at: (o.at || 0) + i * step }, o, { at: (o.at || 0) + i * step })); });
  }

  var waka = 0, lastHover = 0, thinkN = 0;
  var SFX = {
    hover: function () { var n = Date.now(); if (n - lastHover < 70) return; lastHover = n; tone({ f: 1760, dur: .028, vol: .045 }); },
    click: function () { tone({ f: 660, to: 1320, dur: .06, vol: .1, glide: .04 }); },
    coin: function () { tone({ f: 988, dur: .08, vol: .16 }); tone({ f: 1319, dur: .32, vol: .16, at: .075, hold: .2 }); },
    heart: function () { arp([784, 988, 1175, 1568], .05, { type: 'triangle', vol: .22 }); tone({ f: 1568, dur: .25, vol: .1, at: .2, type: 'triangle', vib: 12 }); },
    error: function () { tone({ f: 180, to: 110, dur: .14, vol: .14, type: 'sawtooth' }); tone({ f: 150, to: 90, dur: .2, vol: .14, at: .15, type: 'sawtooth' }); },
    ship: function () { noise({ filter: 'bandpass', f: 300, to: 2400, dur: .38, vol: .22, q: 3 }); tone({ f: 110, to: 330, dur: .38, vol: .06, type: 'sawtooth' }); },
    laser: function () { tone({ f: 1800, to: 160, dur: .16, vol: .13 }); tone({ f: 1200, to: 120, dur: .14, vol: .06, type: 'sawtooth', at: .01 }); },
    laserBig: function () { tone({ f: 2200, to: 80, dur: .32, vol: .16 }); tone({ f: 1100, to: 60, dur: .3, vol: .1, type: 'sawtooth' }); noise({ filter: 'highpass', f: 3000, dur: .2, vol: .08 }); },
    hit: function () { noise({ f: 3500, to: 300, dur: .14, vol: .3 }); tone({ f: 140, to: 45, dur: .16, vol: .22, type: 'triangle' }); },
    boom: function () {
      noise({ f: 5000, to: 80, dur: .9, vol: .55 });
      tone({ f: 110, to: 28, dur: .7, vol: .35, type: 'square', glide: .6 });
      for (var i = 0; i < 6; i++) noise({ filter: 'bandpass', f: 600 + Math.random() * 2400, dur: .07, vol: .2, q: 4, at: .08 + i * .07 });
    },
    leave: function () { tone({ f: 330, to: 1760, dur: .34, vol: .07 }); noise({ filter: 'bandpass', f: 2400, to: 600, dur: .3, vol: .1, q: 2 }); },
    bubbles: function () {
      for (var i = 0; i < 14; i++) { var f = 300 + Math.random() * 700; tone({ f: f, to: f * (2 + Math.random()), dur: .07 + Math.random() * .05, vol: .09, type: 'sine', at: i * .055 + Math.random() * .03, glide: .06 }); }
    },
    achieve: function () { arp([523, 659, 784, 1047, 1319], .07, { vol: .12 }); tone({ f: 1568, dur: .4, vol: .1, at: .35, vib: 9 }); },
    /* shopping assistant chat (same sounds as the presentation tour) */
    send: function () { tone({ f: 440, to: 1200, dur: .12, vol: .09 }); },
    think: function () { thinkN = (thinkN + 1) % 3; tone({ f: [392, 523, 659][thinkN], dur: .05, vol: .035, type: 'triangle' }); },
    msg: function () { tone({ f: 1046, dur: .05, vol: .07, type: 'triangle' }); tone({ f: 1568, dur: .08, vol: .06, type: 'triangle', at: .05 }); },
    card: function () { tone({ f: 700 + Math.random() * 300, to: 1400, dur: .06, vol: .06, glide: .05 }); },
    open: function () { arp([523, 784, 1047], .045, { vol: .07, type: 'triangle' }); },
    close: function () { arp([1047, 784, 523], .045, { vol: .06, type: 'triangle' }); },
    nudge: function () { arp([659, 880], .06, { vol: .08, type: 'triangle' }); },
    /* game */
    start: function () { arp([392, 523, 659, 784, 659, 784, 1047], .08, { vol: .13 }); },
    waka: function () { waka = !waka; tone({ f: waka ? 440 : 330, to: waka ? 220 : 520, dur: .07, vol: .07, type: 'triangle' }); },
    power: function () { tone({ f: 200, to: 1600, dur: .4, vol: .12, vib: 18 }); tone({ f: 100, to: 800, dur: .4, vol: .06, type: 'sawtooth' }); },
    zap: function () { arp([880, 1320, 1760, 2640], .035, { vol: .12 }); noise({ filter: 'highpass', f: 2500, dur: .15, vol: .08 }); },
    die: function () { tone({ f: 880, to: 110, dur: 1.1, vol: .15, glide: 1.05, vib: 8, hold: .8 }); noise({ f: 1200, to: 100, dur: .5, vol: .12, at: .9 }); },
    level: function () { arp([523, 659, 784, 1047, 784, 1047, 1319, 1568], .07, { vol: .12 }); },
    over: function () { arp([659, 587, 523, 494], .18, { vol: .13, type: 'square' }); tone({ f: 440, to: 220, dur: .6, vol: .12, at: .72 }); },
    win: function () {
      arp([523, 523, 523, 659, 784, 1047], .09, { vol: .14 });
      tone({ f: 1047, dur: .5, vol: .12, at: .56, vib: 7 }); tone({ f: 1319, dur: .5, vol: .09, at: .56, vib: 7 });
      arp([131, 165, 196, 262], .14, { type: 'triangle', vol: .2 });
    }
  };

  /* ---------- game music: an original loop in A minor, 132 bpm ---------- */
  var N = function (n) { return n == null ? null : 440 * Math.pow(2, (n - 69) / 12); };
  // 16th-note steps; numbers are MIDI notes, null is a rest
  var LEAD = [76, null, 72, 74, 76, null, 79, null, 77, 76, 74, null, 72, null, 74, null,
              72, null, 69, 71, 72, null, 74, 76, 74, null, 71, null, 67, null, null, null,
              76, null, 72, 74, 76, null, 79, null, 81, 79, 77, null, 76, null, 74, null,
              72, 74, 76, null, 74, 72, 71, null, 69, null, null, null, 69, 71, 72, 74];
  var BASS = [45, null, 57, null, 45, null, 57, null, 41, null, 53, null, 41, null, 53, null,
              48, null, 60, null, 48, null, 60, null, 43, null, 55, null, 43, null, 55, null,
              45, null, 57, null, 45, null, 57, null, 41, null, 53, null, 41, null, 53, null,
              43, null, 55, null, 43, null, 55, null, 40, null, 52, null, 40, 43, 45, 47];
  var playing = false, step = 0, nextAt = 0, timer = null, SPB = 60 / 132 / 4;
  function schedule() {
    while (nextAt < ctx.currentTime + .15) {
      var at = nextAt - ctx.currentTime, i = step % 64;
      if (LEAD[i]) tone({ f: N(LEAD[i]), dur: SPB * 1.8, vol: .055, at: at, bus: musicBus, hold: .6 });
      if (BASS[i]) tone({ f: N(BASS[i]), dur: SPB * 1.6, vol: .16, at: at, type: 'triangle', bus: musicBus, hold: .7 });
      if (i % 4 === 2) noise({ filter: 'highpass', f: 7000, dur: .04, vol: .05, at: at, bus: musicBus });
      if (i % 8 === 0) tone({ f: 150, to: 50, dur: .09, vol: .18, at: at, type: 'sine', bus: musicBus });
      nextAt += SPB; step++;
    }
  }
  function music(on) {
    if (on && (!enabled || !init())) return;
    if (on === playing) return;
    playing = on;
    clearInterval(timer);
    if (on) { if (ctx.state === 'suspended') ctx.resume(); step = 0; nextAt = ctx.currentTime + .05; schedule(); timer = setInterval(schedule, 40); }
  }

  function play(name) {
    if (!enabled || !SFX[name] || !init()) return;
    if (ctx.state === 'suspended') { ctx.resume(); if (ctx.state === 'suspended') return; }
    try { SFX[name](); } catch (e) { }
  }
  function set(on) {
    enabled = on;
    try { localStorage.setItem('pix-sound', on ? 'on' : 'off'); } catch (e) { }
    if (!on) { var was = playing; music(false); playing = false; wantMusic = was || wantMusic; }
    else { unlock(); if (wantMusic) music(true); play('click'); }
    document.dispatchEvent(new CustomEvent('pix:sound', { detail: { on: on } }));
  }
  var wantMusic = false;
  window.PixSfx = {
    play: play,
    music: function (on) { wantMusic = !!on; music(!!on); },
    on: function () { return enabled; },
    toggle: function () { set(!enabled); return enabled; }
  };
})();

/* Marketplace theme: feedback animations for shopping actions.
   - add to cart: spinner, "Added" check, product picture flies to the cart, cart button bounces
   - wishlist: heart fills with a burst, a heart flies to the wishlist link
   - compare / errors: success check or a shake
   - every button: click ripple
   - cart page: removed rows slide out, quantity changes bump
   - product page: main picture cross-fades when a thumbnail is picked
   Hooks into nopCommerce's own AJAX calls (jQuery ajaxSuccess), so it only reacts to real results.
   Visitors who ask for reduced motion get the plain store. */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rtl = document.documentElement.getAttribute('dir') === 'rtl';
  var TEXT = rtl ? { added: 'تمت الإضافة', saved: 'تم الحفظ' } : { added: 'Added', saved: 'Saved' };
  var ACTION = '.product-box-add-to-cart-button, .add-to-cart-button, .add-to-wishlist-button, .add-to-compare-list-button, .ai-assistant-card-add';
  var pending = null;     // last action button the shopper clicked
  var chatAdd = null;     // AI chat "Add to cart" when it falls back to fetch (no jQuery event)

  function kindOf(btn) {
    if (btn.matches('.add-to-wishlist-button')) return 'wishlist';
    if (btn.matches('.add-to-compare-list-button')) return 'compare';
    return 'cart';
  }

  function kindOfUrl(url) {
    var m = /\/addproducttocart\/(?:catalog|details)\/\d+\/(\d+)/i.exec(url || '');
    if (m) return m[1] === '2' ? 'wishlist' : 'cart';
    if (/addproducttocomparelist/i.test(url || '')) return 'compare';
    return null;
  }

  function restart(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth; // reflow so the animation plays again
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, 900);
  }

  function pictureFor(btn) {
    if (!btn) return null;
    var box = btn.closest('.item-box, .ai-assistant-card');
    var img = box && box.querySelector('.picture img, img');
    if (!img) img = document.querySelector('.product-essential .gallery .picture img, .product-essential .picture img');
    return img && img.getBoundingClientRect().width ? img : null;
  }

  function target(sel) {
    var el = document.querySelector(sel);
    // header scrolled away: aim at the floating cart button instead
    if (el && /ico-cart/.test(sel) && el.getBoundingClientRect().bottom < 0) {
      var fab = document.querySelector('.mk-fab-cart.is-on');
      if (fab) return fab;
    }
    return el && el.getBoundingClientRect().width ? el : null;
  }

  /* --- flying picture / heart -------------------------------------------- */
  function fly(fromEl, toSel, html) {
    var to = target(toSel);
    if (reduce || !fromEl || !to || !fromEl.animate) { restart(to, 'mk-bump'); return; }
    var a = fromEl.getBoundingClientRect();
    var b = to.getBoundingClientRect();
    var ghost;
    if (html) {
      ghost = document.createElement('span');
      ghost.className = 'mk-fly-icon';
      ghost.innerHTML = html;
      var s = 34;
      a = { left: a.left + a.width / 2 - s / 2, top: a.top + a.height / 2 - s / 2, width: s, height: s };
    } else {
      ghost = fromEl.cloneNode(false);
      ghost.removeAttribute('id');
      ghost.className = 'mk-fly-img';
    }
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = a.left + 'px';
    ghost.style.top = a.top + 'px';
    ghost.style.width = a.width + 'px';
    ghost.style.height = a.height + 'px';
    document.body.appendChild(ghost);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2);
    var dy = b.top + b.height / 2 - (a.top + a.height / 2);
    var end = Math.max(.08, 28 / Math.max(a.width, 1));
    ghost.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
      { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 - 90) + 'px) scale(' + (end + (1 - end) * .5) + ') rotate(' + (rtl ? 8 : -8) + 'deg)', opacity: 1, offset: .5 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + end + ') rotate(0deg)', opacity: .2, offset: 1 }
    ], { duration: 760, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () {
      ghost.remove();
      restart(to, 'mk-bump');
      sparkle(to);
    };
  }

  /* --- particle burst ------------------------------------------------------ */
  function burst(el, colors) {
    if (reduce || !el || !document.body.animate) return;
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    colors = colors || ['#ff6b5e', '#b8f04a', '#ffd23f', '#ff9db0'];
    for (var i = 0; i < 10; i++) {
      var p = document.createElement('i');
      p.className = 'mk-particle';
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.background = colors[i % colors.length];
      document.body.appendChild(p);
      var ang = (Math.PI * 2 * i) / 10 + Math.random() * .4;
      var dist = 22 + Math.random() * 18;
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + Math.cos(ang) * dist + 'px), calc(-50% + ' + Math.sin(ang) * dist + 'px)) scale(.2)', opacity: 0 }
      ], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (n) { return function () { n.remove(); }; })(p);
    }
  }

  function sparkle(el) { burst(el, ['#b8f04a', '#ffd23f', '#ffffff']); }

  /* --- button states -------------------------------------------------------- */
  function busy(btn) {
    if (!btn || btn.querySelector('.mk-spin')) return;
    btn.classList.add('mk-busy');
    var s = document.createElement('span');
    s.className = 'mk-spin';
    s.setAttribute('aria-hidden', 'true');
    btn.appendChild(s);
  }

  function idle(btn) {
    if (!btn) return;
    btn.classList.remove('mk-busy');
    var s = btn.querySelector('.mk-spin');
    if (s) s.remove();
  }

  function done(btn, kind) {
    if (!btn) return;
    idle(btn);
    window.PixSfx && PixSfx.play(kind === 'wishlist' ? 'heart' : kind === 'compare' ? 'click' : 'coin');
    if (kind === 'wishlist') {
      btn.classList.add('mk-liked');
      restart(btn, 'mk-pop');
      burst(btn);
      return;
    }
    restart(btn, 'mk-pop');
    if (btn.querySelector('.mk-ok') || btn.offsetWidth < 60) return; // icon-only buttons just pop
    var label = btn.tagName === 'INPUT' ? null : btn.innerHTML;
    if (label === null) return;
    btn.classList.add('mk-done');
    btn.innerHTML = '<span class="mk-ok"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      (kind === 'compare' ? TEXT.saved : TEXT.added) + '</span>';
    setTimeout(function () { btn.innerHTML = label; btn.classList.remove('mk-done'); }, 1500);
  }

  function fail(btn) {
    if (!btn) return;
    idle(btn);
    window.PixSfx && PixSfx.play('error');
    restart(btn, 'mk-shake');
  }

  /* --- listeners ------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest(ACTION);
    if (btn) {
      pending = { btn: btn, kind: kindOf(btn), at: Date.now() };
      busy(btn);
      setTimeout(function () { idle(btn); }, 8000); // never leave a spinner behind
      if (btn.matches('.ai-assistant-card-add')) chatAdd = { btn: btn, at: Date.now() };
      return;
    }
  }, true);

  // ripple on every button
  document.addEventListener('pointerdown', function (e) {
    if (reduce || e.button !== 0) return;
    var b = e.target.closest && e.target.closest('button, .button-1, .button-2, .mk-btn, input[type=submit], input[type=button]');
    if (!b || b.tagName === 'INPUT') return;
    var r = b.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 1.6;
    var w = document.createElement('span');
    w.className = 'mk-ripple';
    w.style.width = w.style.height = size + 'px';
    w.style.left = (e.clientX - r.left - size / 2) + 'px';
    w.style.top = (e.clientY - r.top - size / 2) + 'px';
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.classList.add('mk-has-ripple');
    b.appendChild(w);
    setTimeout(function () { w.remove(); }, 650);
  });

  function hookAjax() {
    var $ = window.jQuery;
    if (!$) return;
    $(document).ajaxSuccess(function (ev, xhr, settings, data) {
      var kind = kindOfUrl(settings && settings.url);
      if (!kind) return;
      var p = pending && Date.now() - pending.at < 15000 ? pending : null;
      pending = null;
      var btn = p && p.btn;
      if (data && data.success) {
        chatAdd = null;
        // the animation is the confirmation, so drop the store's green success bar
        $('#bar-notification .bar-notification.success').stop(true).remove();
        done(btn, kind);
        try { document.dispatchEvent(new CustomEvent('mk:added', { detail: { kind: kind } })); } catch (e) { }
        if (kind === 'cart') fly(pictureFor(btn), '.header-links .ico-cart');
        if (kind === 'wishlist') fly(btn, '.header-links .ico-wishlist',
          '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z" fill="#ff6b5e"/></svg>');
      } else if (data && data.redirect) {
        idle(btn); // product needs options: the store opens its page
      } else {
        fail(btn);
      }
    });
    $(document).ajaxError(function (ev, xhr, settings) {
      if (!kindOfUrl(settings && settings.url)) return;
      fail(pending && pending.btn);
      pending = null;
    });
  }

  // header counters: bump whenever they change (covers the AI chat's own add-to-cart too)
  function watchCounters() {
    [['.header-links .cart-qty', '.header-links .ico-cart'], ['.header-links .wishlist-qty', '.header-links .ico-wishlist']].forEach(function (pair) {
      var el = document.querySelector(pair[0]);
      if (!el || !window.MutationObserver) return;
      var last = el.textContent;
      new MutationObserver(function () {
        if (el.textContent === last) return;
        last = el.textContent;
        restart(el, 'mk-count');
        if (chatAdd && Date.now() - chatAdd.at < 6000 && pair[0].indexOf('cart') > -1) {
          var img = pictureFor(chatAdd.btn);
          chatAdd = null;
          if (window.PixSfx) PixSfx.play('coin');
          fly(img, pair[1]);
        }
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  // cart and wishlist: the removed row glitches, then breaks into pixels that blow away (8-bit "destroyed" effect)
  function shatter(row, done, hits) {
    hits = hits || [];
    var rc = row.getBoundingClientRect();
    if (!rc.width || !rc.height) { done(); return; }
    var cell = Math.max(8, Math.ceil(Math.sqrt(rc.width * rc.height / 900)));
    var cols = Math.ceil(rc.width / cell), rows = Math.ceil(rc.height / cell);
    var cs = getComputedStyle(document.documentElement);
    var base = getComputedStyle(row).backgroundColor;
    if (!base || base === 'rgba(0, 0, 0, 0)' || base === 'transparent') base = cs.getPropertyValue('--nd-surface').trim() || '#14171e';
    var ink = cs.getPropertyValue('--nd-text').trim() || '#eceef4', lime = cs.getPropertyValue('--mk-accent').trim() || '#b8f04a';
    var muted = cs.getPropertyValue('--nd-surface-3').trim() || '#232835';
    /* colours from the product picture, so the picture area breaks into its own pixels */
    var img = row.querySelector('img'), ir = null, samp = null;
    if (img && img.complete && img.naturalWidth) {
      ir = img.getBoundingClientRect();
      try {
        var c = document.createElement('canvas'), w = Math.max(1, Math.ceil(ir.width / cell)), h = Math.max(1, Math.ceil(ir.height / cell));
        c.width = w; c.height = h; var cx = c.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
        samp = { w: w, h: h, d: cx.getImageData(0, 0, w, h).data };
      } catch (err) { samp = null; }
    }
    var layer = document.createElement('div'); layer.className = 'mk-shatter';
    layer.style.cssText = 'left:' + rc.left + 'px;top:' + rc.top + 'px;width:' + rc.width + 'px;height:' + rc.height + 'px';
    var frag = document.createDocumentFragment(), bits = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var px = rc.left + x * cell + cell / 2, py = rc.top + y * cell + cell / 2, col = base;
      if (samp && px >= ir.left && px <= ir.right && py >= ir.top && py <= ir.bottom) {
        var sx = Math.min(samp.w - 1, Math.floor((px - ir.left) / cell)), sy = Math.min(samp.h - 1, Math.floor((py - ir.top) / cell)), k = (sy * samp.w + sx) * 4;
        col = 'rgb(' + samp.d[k] + ',' + samp.d[k + 1] + ',' + samp.d[k + 2] + ')';
      } else {
        var r = Math.random();
        col = r < .025 ? lime : r < .06 ? ink : r < .3 ? muted : base;
      }
      for (var hi = 0; hi < hits.length; hi++) {
        var dd = Math.hypot(px - hits[hi][0], py - hits[hi][1]);
        if (dd < 26) { col = dd < 12 ? '#120a08' : (Math.random() < .5 ? '#ff7a1a' : '#3a1d12'); break; }
      }
      var b = document.createElement('i');
      b.style.cssText = 'left:' + x * cell + 'px;top:' + y * cell + 'px;width:' + cell + 'px;height:' + cell + 'px;background:' + col;
      frag.appendChild(b); bits.push([b, x / cols, y / rows]);
    }
    layer.appendChild(frag); document.body.appendChild(layer);
    setTimeout(function () {
      row.classList.add('mk-gone');
      var rtlDir = document.documentElement.dir === 'rtl';
      bits.forEach(function (q) {
        var fx = rtlDir ? 1 - q[1] : q[1];
        var delay = (1 - fx) * 380 + Math.random() * 160;   /* crumbles from the far edge toward the delete button */
        var dx = (rtlDir ? -1 : 1) * (20 + Math.random() * 90), dy = -30 + Math.random() * 30;
        var hd = 9e9; hits.forEach(function (h) { var e2 = Math.hypot(rc.left + q[1] * rc.width - h[0], rc.top + q[2] * rc.height - h[1]); if (e2 < hd) hd = e2; });
        if (hits.length) delay = Math.min(delay, hd * 1.1);   /* blows apart from the laser hits outward */
        q[0].animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: 'translate(' + dx * .5 + 'px,' + dy + 'px) scale(.9)', opacity: 1, offset: .45 },
          { transform: 'translate(' + dx + 'px,' + (dy + 70 + Math.random() * 60) + 'px) scale(.4)', opacity: 0 }
        ], { duration: 520 + Math.random() * 200, delay: delay, easing: 'steps(6, end)', fill: 'forwards' });
      });
    }, 0);
    setTimeout(function () { done(); setTimeout(function () { layer.remove(); }, 1500); }, 800);
  }

  var pendingRemovals = 0;
  // a pixel spaceship flies in, shoots the item a few times (damage), then blasts it apart
  var SHIP = ['....###......', '...#####.....', 'ff########...', 'fff###cc#####', 'ffff##ccc####', 'fff###cc#####', 'ff########...', '...#####.....', '....###......'];
  function shipSvg() {
    var r = '';
    SHIP.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var ch = row[x]; if (ch === '.') continue;
        var cl = ch === '#' ? 'b' : ch === 'c' ? 'c' : 'f';
        r += '<rect class="' + cl + '" x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
      }
    });
    return '<svg viewBox="0 0 13 9" shape-rendering="crispEdges">' + r + '</svg>';
  }
  function attack(row, done) {
    var rc = row.getBoundingClientRect();
    var rtlDir = document.documentElement.dir === 'rtl';
    var fx = document.createElement('div'); fx.className = 'mk-attack'; document.body.appendChild(fx);
    var ship = document.createElement('div'); ship.className = 'mk-ship' + (rtlDir ? ' is-rtl' : ''); ship.innerHTML = shipSvg();
    fx.appendChild(ship);
    var SW = 70, SH = 48, W = innerWidth;
    /* hover beside the row, or above it when there is no room at the side */
    var side = rtlDir ? W - rc.right : rc.left;
    var hx, hy;
    if (side > SW + 24) { hx = rtlDir ? rc.right + 18 : rc.left - SW - 18; hy = rc.top + rc.height / 2 - SH / 2; }
    else { hx = rtlDir ? rc.right - SW - 10 : rc.left + 10; hy = Math.max(6, rc.top - SH - 10); }
    var fromX = rtlDir ? W + 60 : -SW - 60;
    ship.style.left = hx + 'px'; ship.style.top = hy + 'px';
    window.PixSfx && PixSfx.play('ship');
    ship.animate([{ transform: 'translate(' + (fromX - hx) + 'px,-30px)' }, { transform: 'translate(0,0)' }], { duration: 380, easing: 'steps(8, end)', fill: 'both' });
    var gun = function () { return [rtlDir ? hx : hx + SW, hy + SH / 2]; };
    var hits = [];
    function shoot(tx, ty, big) {
      var g = gun(), dx = tx - g[0], dy = ty - g[1], len = Math.hypot(dx, dy);
      var beam = document.createElement('i'); beam.className = 'mk-laser' + (big ? ' big' : '');
      beam.style.cssText = 'left:' + g[0] + 'px;top:' + g[1] + 'px;width:' + len + 'px;transform:rotate(' + Math.atan2(dy, dx) + 'rad)';
      fx.appendChild(beam);
      window.PixSfx && PixSfx.play(big ? 'laserBig' : 'laser');
      ship.animate([{ translate: '0 0' }, { translate: (rtlDir ? 4 : -4) + 'px 0' }, { translate: '0 0' }], { duration: 120, easing: 'steps(2, end)' });
      setTimeout(function () { beam.remove(); }, big ? 220 : 140);
      setTimeout(function () {
        hits.push([tx, ty]);
        /* scorch mark: an irregular blob of dark pixels with burning edges */
        var m = document.createElement('i'); m.className = 'mk-scorch' + (big ? ' big' : '');
        m.style.left = tx + 'px'; m.style.top = ty + 'px'; fx.appendChild(m);
        for (var k = 0; k < (big ? 14 : 7); k++) {
          var sp = document.createElement('b'); sp.className = 'mk-spark';
          var an = Math.random() * Math.PI * 2, ds = 14 + Math.random() * (big ? 60 : 30);
          sp.style.cssText = 'left:' + tx + 'px;top:' + ty + 'px;--dx:' + Math.round(Math.cos(an) * ds / 3) * 3 + 'px;--dy:' + Math.round(Math.sin(an) * ds / 3) * 3 + 'px;background:' + (k % 3 ? '#ffb347' : '#fff');
          fx.appendChild(sp);
        }
        if (!big) window.PixSfx && PixSfx.play('hit');
        row.classList.remove('mk-hit'); void row.offsetWidth; row.classList.add('mk-hit');
      }, 60);
    }
    var pick = function () { return [rc.left + rc.width * (.22 + Math.random() * .66), rc.top + rc.height * (.25 + Math.random() * .5)]; };
    setTimeout(function () { var p = pick(); shoot(p[0], p[1]); }, 450);
    setTimeout(function () { var p = pick(); shoot(p[0], p[1]); }, 680);
    setTimeout(function () { var p = pick(); shoot(p[0], p[1]); }, 900);
    setTimeout(function () {
      shoot(rc.left + rc.width / 2, rc.top + rc.height / 2, true);
      setTimeout(function () {
        var fl = document.createElement('i'); fl.className = 'mk-blast';
        fl.style.cssText = 'left:' + rc.left + 'px;top:' + rc.top + 'px;width:' + rc.width + 'px;height:' + rc.height + 'px';
        fx.appendChild(fl);
        window.PixSfx && PixSfx.play('boom');
        setTimeout(function () { window.PixSfx && PixSfx.play('leave'); }, 260);
        fx.querySelectorAll('.mk-scorch').forEach(function (m) { m.remove(); });
        shatter(row, done, hits);
        /* ship leaves */
        ship.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (rtlDir ? -1 : 1) * 40 + 'px,-' + (hy + SH + 40) + 'px)' }], { duration: 420, delay: 150, easing: 'steps(8, end)', fill: 'forwards' });
        setTimeout(function () { fx.remove(); }, 1400);
      }, 90);
    }, 1180);
  }

  document.addEventListener('click', function (e) {
    var rm = e.target.closest && e.target.closest('.cart .remove-btn, .wishlist-content .remove-btn');
    if (!rm || rm.dataset.mkGo) return;
    var row = rm.closest('tr');
    if (!row) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (row.dataset.mkDoomed) return;
    row.dataset.mkDoomed = '1';
    /* tick this row's remove box now, so one save removes every item that was shot */
    var box = row.querySelector('input[name="removefromcart"]');
    if (box) box.checked = true;
    var go = function () {
      pendingRemovals--;
      if (pendingRemovals > 0) return;          /* wait for the last explosion, then save once */
      rm.dataset.mkGo = '1'; rm.click();
    };
    pendingRemovals++;
    if (reduce) { setTimeout(go, 0); return; }
    attack(row, go);
  }, true);

  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('.qty-input, .cart .qty-input')) restart(e.target, 'mk-bump');
  });

  // product page: cross-fade the main picture when a thumbnail is chosen
  function watchGallery() {
    var main = document.querySelector('.product-essential .gallery .picture img');
    if (!main || !window.MutationObserver) return;
    new MutationObserver(function () { restart(main, 'mk-swap'); }).observe(main, { attributes: true, attributeFilter: ['src'] });
  }

  function init() {
    hookAjax();
    watchCounters();
    watchGallery();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Floating deals card: a small card in the bottom corner opposite the chat button that cycles through
   store ads (the Coin Maze game, coupon codes, categories). Pauses on hover, can be tucked away into a
   side tab, and remembers that for the visit. */
(function () {
  'use strict';
  if (window.top !== window.self) return;
  var path = location.pathname.toLowerCase();
  if (/\/(checkout|onepagecheckout|login|register|admin)/.test(path)) return;

  var rtl = document.documentElement.getAttribute('dir') === 'rtl';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'mk-deals-hidden';
  var IMG = '/Themes/NeonDark/Content/images/';
  var T = rtl ? {
    label: 'عروض', close: 'إخفاء العروض', open: 'عرض العروض', copy: 'انسخ', copied: 'تم النسخ', prev: 'السابق', next: 'التالي'
  } : {
    label: 'Deals', close: 'Hide deals', open: 'Show deals', copy: 'Copy', copied: 'Copied', prev: 'Previous', next: 'Next'
  };

  var robot = '<svg class="mk-ad-game" viewBox="0 0 160 96" aria-hidden="true">' +
    '<rect width="160" height="96" fill="#0c0e13"/>' +
    '<g fill="none" stroke="#b8f04a" stroke-opacity=".55" stroke-width="2"><rect x="6" y="6" width="148" height="84" rx="4"/><path d="M30 6v24M6 52h28v14M60 30h40M80 30v20M126 6v22M154 56h-26v16M60 70h40"/></g>' +
    '<g fill="#ffd23f">' + [18, 44, 58, 72, 100, 114, 140].map(function (x) { return '<rect class="mk-ad-coin" x="' + x + '" y="44" width="4" height="4"/>'; }).join('') +
    '<rect x="18" y="20" width="4" height="4"/><rect x="18" y="78" width="4" height="4"/><rect x="140" y="20" width="4" height="4"/><rect x="140" y="78" width="4" height="4"/></g>' +
    '<rect x="44" y="76" width="8" height="8" fill="#b8f04a"/>' +
    '<g class="mk-ad-bot"><rect x="82" y="36" width="20" height="18" rx="3" fill="#b8f04a"/><rect x="86" y="41" width="4" height="5" fill="#0c0e13"/><rect x="94" y="41" width="4" height="5" fill="#0c0e13"/><rect x="91" y="30" width="2" height="6" fill="#b8f04a"/><rect x="89" y="27" width="6" height="4" fill="#ffd23f"/></g>' +
    '<g class="mk-ad-bug"><rect x="126" y="38" width="16" height="14" rx="5" fill="#ff6b5e"/><rect x="129" y="42" width="4" height="4" fill="#fff"/><rect x="135" y="42" width="4" height="4" fill="#fff"/></g>' +
    '</svg>';

  var ADS = rtl ? [
    { art: robot, kicker: 'لعبة جديدة', title: 'العب واربح خصم 10%', text: 'اجمع 1,200 نقطة في متاهة العملات واحصل على كود خاص بك.', cta: 'العب الآن', href: '/play', tone: 'game' },
    { img: 'hero-keys-rtl.jpg', kicker: 'مفاتيح الألعاب', title: 'خصم 20% على كل الألعاب', code: 'GAMES20', cta: 'تسوّق الألعاب', href: '/games' },
    { img: 'hero-topups-rtl.jpg', kicker: 'أول طلب', title: 'خصم 5$ على طلبك الأول', code: 'WELCOME5', cta: 'شحن الألعاب', href: '/in-game-currency' },
    { img: 'hero-streaming-rtl.jpg', kicker: 'كل الطلبات', title: 'خصم 15% على طلبك', code: 'NEON15', cta: 'اشتراكات البث', href: '/streaming' }
  ] : [
    { art: robot, kicker: 'New game', title: 'Play & win 10% off', text: 'Score 1,200 in Coin Maze and get your own discount code.', cta: 'Play now', href: '/play', tone: 'game' },
    { img: 'hero-keys.jpg', kicker: 'Game keys', title: '20% off all games', code: 'GAMES20', cta: 'Shop games', href: '/games' },
    { img: 'hero-topups.jpg', kicker: 'First order', title: '$5 off your first order', code: 'WELCOME5', cta: 'Top up now', href: '/in-game-currency' },
    { img: 'hero-streaming.jpg', kicker: 'Any order', title: '15% off your order', code: 'NEON15', cta: 'Streaming plans', href: '/streaming' }
  ];
  // no point advertising the game on the game page
  if (path.indexOf('/play') === 0) ADS = ADS.filter(function (a) { return a.href !== '/play'; });

  var DELAY = 6500, idx = 0, timer = 0, paused = false, startedAt = 0, left = DELAY;

  function slide(a, i) {
    var media = a.art ? '<div class="mk-ad-media">' + a.art + '</div>'
      : '<div class="mk-ad-media"><img src="' + IMG + a.img + '?v=1219" alt="" loading="lazy" /></div>';
    var code = a.code ? '<button type="button" class="mk-ad-code" data-code="' + a.code + '" aria-label="' + T.copy + ' ' + a.code + '"><code>' + a.code + '</code><span>' + T.copy + '</span></button>' : '';
    return '<div class="mk-ad' + (a.tone ? ' mk-ad-' + a.tone : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + ADS.length + '"' + (i ? ' hidden' : '') + '>' +
      media + '<div class="mk-ad-body"><span class="mk-ad-kicker">' + a.kicker + '</span><strong class="mk-ad-title">' + a.title + '</strong>' +
      (a.text ? '<p>' + a.text + '</p>' : '') + code +
      '<a class="mk-ad-cta" href="' + a.href + '">' + a.cta + '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></a></div></div>';
  }

  function build() {
    var box = document.createElement('aside');
    box.className = 'mk-deals';
    box.setAttribute('aria-label', T.label);
    box.innerHTML =
      '<button type="button" class="mk-deals-tab" aria-label="' + T.open + '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10.5V4a1 1 0 011-1h6.5L17 9.5 10.5 16z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="7" r="1.4" fill="currentColor"/></svg><span>' + T.label + '</span></button>' +
      '<div class="mk-deals-card">' +
        '<button type="button" class="mk-deals-close" aria-label="' + T.close + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2"/></svg></button>' +
        '<div class="mk-deals-track" aria-live="polite">' + ADS.map(slide).join('') + '</div>' +
        '<div class="mk-deals-foot"><button type="button" class="mk-deals-arrow" data-step="-1" aria-label="' + T.prev + '"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' +
          '<div class="mk-deals-dots">' + ADS.map(function (_, i) { return '<button type="button" data-go="' + i + '" aria-label="' + (i + 1) + '"' + (i ? '' : ' aria-current="true"') + '></button>'; }).join('') + '</div>' +
          '<button type="button" class="mk-deals-arrow" data-step="1" aria-label="' + T.next + '"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div>' +
        '<div class="mk-deals-progress"><i></i></div>' +
      '</div>';
    document.body.appendChild(box);
    return box;
  }

  function init() {
    if (!ADS.length || document.querySelector('.mk-deals')) return;
    var box = build();
    var slides = box.querySelectorAll('.mk-ad');
    var dots = box.querySelectorAll('.mk-deals-dots button');
    var bar = box.querySelector('.mk-deals-progress i');
    var small = window.matchMedia('(max-width: 767px)').matches;
    var hidden = sessionStorage.getItem(KEY) === '1' || small;

    function show(n, dirn) {
      var old = slides[idx];
      idx = (n + slides.length) % slides.length;
      var cur = slides[idx];
      if (old === cur) return;
      old.hidden = true; old.classList.remove('mk-ad-in', 'mk-ad-back');
      cur.hidden = false;
      if (!reduce) { cur.classList.remove('mk-ad-in', 'mk-ad-back'); void cur.offsetWidth; cur.classList.add(dirn < 0 ? 'mk-ad-back' : 'mk-ad-in'); }
      dots.forEach(function (d, i) { if (i === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      restartTimer();
    }

    function tick() { show(idx + 1, 1); }
    function restartTimer() {
      clearTimeout(timer); left = DELAY;
      bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)';
      if (!paused && !box.classList.contains('is-hidden')) run();
    }
    function run() {
      startedAt = Date.now();
      timer = setTimeout(tick, left);
      void bar.offsetWidth;
      bar.style.transition = 'transform ' + left + 'ms linear'; bar.style.transform = 'scaleX(1)';
    }
    function pause() {
      if (paused) return; paused = true;
      clearTimeout(timer); left = Math.max(400, left - (Date.now() - startedAt));
      var w = getComputedStyle(bar).transform; bar.style.transition = 'none'; bar.style.transform = w === 'none' ? 'scaleX(0)' : w;
    }
    function resume() { if (!paused) return; paused = false; if (!box.classList.contains('is-hidden')) run(); }

    function setHidden(h, remember) {
      box.classList.toggle('is-hidden', h);
      if (remember) sessionStorage.setItem(KEY, h ? '1' : '0');
      if (h) { clearTimeout(timer); } else { paused = false; restartTimer(); }
    }

    box.addEventListener('mouseenter', pause);
    box.addEventListener('mouseleave', resume);
    box.addEventListener('focusin', pause);
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) resume(); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('mk-deals-close')) setHidden(true, true);
      else if (b.classList.contains('mk-deals-tab')) setHidden(false, true);
      else if (b.dataset.step) show(idx + (+b.dataset.step), +b.dataset.step);
      else if (b.dataset.go) show(+b.dataset.go, +b.dataset.go > idx ? 1 : -1);
      else if (b.dataset.code) {
        var label = b.querySelector('span'), done = function () { label.textContent = T.copied; b.classList.add('is-copied'); setTimeout(function () { label.textContent = T.copy; b.classList.remove('is-copied'); }, 1600); };
        if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.code).then(done, done); else done();
      }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else if (!box.matches(':hover')) resume(); });

    box.classList.add('is-hidden');
    // slide in a moment after the page settles
    setTimeout(function () { box.classList.add('is-ready'); if (!hidden) setHidden(false, false); }, reduce ? 0 : 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Playful pages: product page extras (sale sticker, perks, qty stepper, tilt, sticky buy bar),
   a checkout progress bar on cart / sign-in / checkout, and a floating cart button with a slide-out mini cart. */
(function () {
  'use strict';
  var rtl = document.documentElement.getAttribute('dir') === 'rtl';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T = rtl ? {
    save: 'وفّر', instant: 'تسليم فوري', instantSub: 'الكود خلال ثوانٍ', official: 'مفتاح رسمي', officialSub: 'من الناشر مباشرة',
    secure: 'دفع آمن', secureSub: 'دولار، يورو، جنيه، ريال، درهم', add: 'أضف إلى السلة',
    steps: ['السلة', 'تسجيل الدخول', 'البيانات والدفع', 'تم'], cart: 'سلتك', checkout: 'إتمام الشراء', view: 'عرض السلة', close: 'إغلاق',
    openCart: 'افتح السلة', empty: 'سلتك فارغة', emptySub: 'أضف لعبة أو بطاقة وستظهر هنا.', browse: 'تصفح الألعاب', less: 'تقليل', more: 'زيادة'
  } : {
    save: 'You save', instant: 'Instant delivery', instantSub: 'Code in seconds', official: 'Official key', officialSub: 'Straight from the publisher',
    secure: 'Secure checkout', secureSub: 'USD, EUR, EGP, SAR, AED', add: 'Add to cart',
    steps: ['Cart', 'Sign in', 'Details & payment', 'Done'], cart: 'Your cart', checkout: 'Checkout', view: 'View cart', close: 'Close',
    openCart: 'Open cart', empty: 'Your cart is empty', emptySub: 'Add a game or a card and it shows up here.', browse: 'Browse games', less: 'Less', more: 'More'
  };
  var ICON = {
    bolt: '<path d="M11 2L4 11h5l-1 7 7-9h-5z"/>',
    key: '<circle cx="7" cy="13" r="3.2"/><path d="M9.3 10.7L16 4m-2.2 2.2l2 2M12 8l1.8 1.8"/>',
    lock: '<rect x="4" y="9" width="12" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 016 0V9"/>',
    cart: '<path d="M3 4h2l1.6 8.2a1.5 1.5 0 001.5 1.2h6.6a1.5 1.5 0 001.5-1.1L18 7H6"/><circle cx="8.5" cy="17" r="1.2"/><circle cx="15" cy="17" r="1.2"/>',
    check: '<path d="M4.5 10.5l3.5 3.5 7.5-8"/>'
  };
  function svg(name, cls) { return '<svg class="' + (cls || 'mk-i') + '" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[name] + '</svg>'; }
  function money(text) { var n = parseFloat(String(text).replace(/[^0-9.,]/g, '').replace(/,(?=\d{3})/g, '').replace(',', '.')); return isNaN(n) ? null : n; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- product page ---------- */
  function productPage() {
    var page = document.querySelector('.product-details-page');
    if (!page) return;
    var ess = page.querySelector('.product-essential');
    var img = page.querySelector('.gallery .picture img');
    var overview = page.querySelector('.overview');
    if (!ess || !overview) return;
    document.body.classList.add('mk-pd');
    if (img) ess.style.setProperty('--mk-cover', 'url("' + img.currentSrc + '")');
    if (img) { var updateCover = function () { ess.style.setProperty('--mk-cover', 'url("' + (img.currentSrc || img.src) + '")'); }; img.addEventListener('load', updateCover); }

    // platform chip from "Name (Steam)"
    var h1 = overview.querySelector('.product-name h1');
    var m = h1 && /\(([^)]+)\)\s*$/.exec(h1.textContent);
    if (m) {
      var chip = el('span', 'mk-pd-platform', m[1]);
      overview.querySelector('.product-name').insertBefore(chip, h1);
    }

    // sale sticker + "you save"
    var now = money((overview.querySelector('.product-price span') || {}).textContent);
    var oldSpans = overview.querySelectorAll('.old-product-price span');
    var oldEl = oldSpans.length ? oldSpans[oldSpans.length - 1] : overview.querySelector('.old-product-price');
    var was = oldEl ? money(oldEl.textContent.replace(/^[^\d$€£]*/, '')) : null;
    if (now && was && was > now) {
      var pct = Math.round((1 - now / was) * 100);
      var gal = page.querySelector('.gallery .picture');
      if (gal && pct > 0) gal.appendChild(el('span', 'mk-pd-sale', '-' + pct + '%'));
      var cur = (overview.querySelector('.product-price span').textContent.trim().match(/^[^\d]+/) || [''])[0];
      var tail = (overview.querySelector('.product-price span').textContent.trim().match(/[^\d.,\s]+$/) || [''])[0];
      var saved = (was - now).toFixed(2);
      overview.querySelector('.prices').appendChild(el('span', 'mk-pd-save', T.save + ' ' + (cur || '') + saved + (tail && !cur ? ' ' + tail : '')));
    }

    // perks
    var perks = el('ul', 'mk-pd-perks',
      '<li>' + svg('bolt') + '<span><b>' + T.instant + '</b>' + T.instantSub + '</span></li>' +
      '<li>' + svg('key') + '<span><b>' + T.official + '</b>' + T.officialSub + '</span></li>' +
      '<li>' + svg('lock') + '<span><b>' + T.secure + '</b>' + T.secureSub + '</span></li>');
    var atc = overview.querySelector('.add-to-cart');
    if (atc) atc.parentNode.insertBefore(perks, atc.nextSibling); else overview.appendChild(perks);

    // quantity stepper
    var qty = overview.querySelector('.add-to-cart-panel .qty-input');
    if (qty && qty.type !== 'hidden' && !qty.closest('.mk-qty')) {
      var wrap = el('span', 'mk-qty');
      qty.parentNode.insertBefore(wrap, qty);
      var minus = el('button', 'mk-qty-btn', '−'), plus = el('button', 'mk-qty-btn', '+');
      minus.type = plus.type = 'button'; minus.setAttribute('aria-label', T.less); plus.setAttribute('aria-label', T.more);
      wrap.appendChild(minus); wrap.appendChild(qty); wrap.appendChild(plus);
      var step = function (d) { var v = Math.max(1, (parseInt(qty.value, 10) || 1) + d); qty.value = v; qty.dispatchEvent(new Event('change', { bubbles: true })); };
      minus.addEventListener('click', function () { step(-1); });
      plus.addEventListener('click', function () { step(1); });
    }
    var addBtn = overview.querySelector('.add-to-cart-button');
    if (addBtn && !addBtn.querySelector('.mk-i')) addBtn.insertAdjacentHTML('afterbegin', svg('cart'));

    // tilt the cover with the mouse
    var pic = page.querySelector('.gallery .picture');
    if (pic && img && !reduce && window.matchMedia('(hover: hover)').matches) {
      pic.addEventListener('mousemove', function (e) {
        var r = pic.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        img.style.transform = 'perspective(900px) rotateY(' + (x * 10).toFixed(2) + 'deg) rotateX(' + (-y * 10).toFixed(2) + 'deg) scale(1.03)';
        pic.style.setProperty('--mk-glare-x', (x + .5) * 100 + '%'); pic.style.setProperty('--mk-glare-y', (y + .5) * 100 + '%');
      });
      pic.addEventListener('mouseleave', function () { img.style.transform = ''; });
    }

    // sticky buy bar once the real button scrolls away
    if (addBtn && window.IntersectionObserver) {
      var priceText = (overview.querySelector('.product-price span') || {}).textContent || '';
      var bar = el('div', 'mk-buybar',
        '<div class="mk-buybar-in">' + (img ? '<img src="' + (img.currentSrc || img.src) + '" alt="" />' : '') +
        '<div class="mk-buybar-name"><strong></strong><span>' + priceText.trim() + '</span></div>' +
        '<button type="button" class="mk-buybar-btn">' + svg('cart') + T.add + '</button></div>');
      bar.querySelector('strong').textContent = h1 ? h1.textContent.trim() : '';
      bar.querySelector('button').addEventListener('click', function () { addBtn.click(); });
      document.body.appendChild(bar);
      new IntersectionObserver(function (en) {
        var gone = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
        bar.classList.toggle('is-on', gone);
        document.body.classList.toggle('mk-buybar-on', gone);
      }).observe(addBtn);
    }
  }

  /* ---------- checkout progress ---------- */
  function progress() {
    var p = location.pathname.toLowerCase(), stepNo = 0, host;
    if (document.querySelector('.shopping-cart-page')) { stepNo = 1; host = document.querySelector('.shopping-cart-page .page-title'); }
    else if (document.querySelector('.login-page') && /checkoutasguest|returnurl=%2fcart/i.test(location.href)) { stepNo = 2; host = document.querySelector('.login-page .page-title'); }
    else if (document.querySelector('.checkout-page .opc, .checkout-page.order-completed-page, .order-completed-page')) {
      stepNo = document.querySelector('.order-completed-page, .order-completed') ? 4 : 3;
      host = document.querySelector('.checkout-page .page-title, .order-completed-page .page-title');
    }
    if (!stepNo || !host) return;
    if (stepNo === 1 && document.querySelector('.shopping-cart-page .no-data')) return;
    document.body.classList.add('mk-flow');
    var html = T.steps.map(function (t, i) {
      var n = i + 1, st = n < stepNo ? 'done' : (n === stepNo ? 'now' : 'next');
      return '<li class="is-' + st + '"><span class="mk-flow-dot">' + (st === 'done' ? svg('check') : n) + '</span><span class="mk-flow-label">' + t + '</span></li>';
    }).join('');
    var ol = el('ol', 'mk-flow-steps', html);
    ol.style.setProperty('--mk-flow', ((stepNo - 1) / (T.steps.length - 1) * 100) + '%');
    host.parentNode.insertBefore(ol, host.nextSibling);
  }

  /* ---------- cart page extras ---------- */
  function cartPage() {
    var cart = document.querySelector('.shopping-cart-page');
    if (!cart) return;
    var btn = cart.querySelector('#checkout');
    if (btn && !btn.querySelector('.mk-i')) btn.insertAdjacentHTML('beforeend', '<svg class="mk-i" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4l6 6-6 6"/></svg>');
  }

  /* ---------- floating cart ---------- */
  function floatingCart() {
    var headerCart = document.querySelector('.header-links .ico-cart');
    var flyout = document.getElementById('flyout-cart');
    if (!headerCart || !flyout) return;
    if (document.querySelector('.shopping-cart-page, .checkout-page, .order-completed-page')) return;
    var qtyEl = document.querySelector('.header-links .cart-qty');
    var count = function () { var n = parseInt(((qtyEl && qtyEl.textContent) || '').replace(/\D/g, ''), 10); return isNaN(n) ? 0 : n; };

    var fab = el('button', 'mk-fab-cart', svg('cart') + '<span class="mk-fab-count">0</span>');
    fab.type = 'button'; fab.setAttribute('aria-label', T.openCart); fab.setAttribute('aria-haspopup', 'dialog');
    var drawer = el('div', 'mk-drawer', '<div class="mk-drawer-shade" data-close></div>' +
      '<aside class="mk-drawer-panel" role="dialog" aria-modal="true" aria-label="' + T.cart + '">' +
      '<header><strong>' + T.cart + '</strong><button type="button" class="mk-drawer-x" data-close aria-label="' + T.close + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2"/></svg></button></header>' +
      '<div class="mk-drawer-body"></div>' +
      '<footer><a class="mk-drawer-view" href="/cart">' + T.view + '</a><a class="mk-drawer-go" href="/cart">' + T.checkout + '</a></footer></aside>');
    document.body.appendChild(fab); document.body.appendChild(drawer);
    var body = drawer.querySelector('.mk-drawer-body');

    var headerVisible = true, last = count();
    function sync() {
      var n = count();
      fab.querySelector('.mk-fab-count').textContent = n;
      fab.classList.toggle('is-on', n > 0 && !headerVisible);
      if (n !== last) { if (n > last) { fab.classList.remove('mk-fab-pop'); void fab.offsetWidth; fab.classList.add('mk-fab-pop'); } last = n; }
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { headerVisible = en[0].isIntersecting; sync(); }).observe(headerCart);
    if (qtyEl && window.MutationObserver) new MutationObserver(sync).observe(qtyEl, { childList: true, characterData: true, subtree: true });
    sync();

    function fill() {
      var mini = document.querySelector('#flyout-cart .mini-shopping-cart');
      var items = mini && mini.querySelector('.items');
      if (!items) {
        body.innerHTML = '<div class="mk-drawer-empty">' + svg('cart', 'mk-drawer-empty-i') + '<strong>' + T.empty + '</strong><p>' + T.emptySub + '</p><a class="mk-drawer-go" href="/games">' + T.browse + '</a></div>';
        drawer.querySelector('footer').hidden = true; return;
      }
      drawer.querySelector('footer').hidden = false;
      body.innerHTML = '';
      var c = items.cloneNode(true); body.appendChild(c);
      var tot = mini.querySelector('.totals'); if (tot) body.appendChild(tot.cloneNode(true));
      Array.prototype.forEach.call(body.querySelectorAll('.item'), function (it, i) { it.style.animationDelay = (i * 60) + 'ms'; });
    }
    var lastFocus = null;
    function open() { fill(); lastFocus = document.activeElement; drawer.classList.add('is-open'); document.documentElement.classList.add('mk-lock'); setTimeout(function () { drawer.querySelector('.mk-drawer-x').focus(); }, 50); }
    function close() { drawer.classList.remove('is-open'); document.documentElement.classList.remove('mk-lock'); if (lastFocus) lastFocus.focus(); }
    fab.addEventListener('click', open);
    drawer.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) close(); });
  }

  function init() {
    try { productPage(); } catch (e) { }
    try { progress(); } catch (e) { }
    try { cartPage(); } catch (e) { }
    try { floatingCart(); } catch (e) { }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Search bar 2.0 (suggestions, "/" shortcut, highlighted results) and the wishlist page as cards. */
(function () {
  'use strict';
  var rtl = document.documentElement.getAttribute('dir') === 'rtl';
  var T = rtl ? {
    tries: ['جرّب "gta v"', 'جرّب "فيبكس"', 'جرّب "نتفليكس"', 'جرّب "ستيم"'], popular: 'عمليات بحث شائعة', cats: 'تصفح الأقسام',
    catNames: [['الألعاب', 'مفاتيح وحسابات', 'games'], ['عملات الألعاب', 'V-Bucks و VP و Robux', 'in-game-currency'], ['البث', 'نتفليكس، شاهد، ديزني+', 'streaming'], ['بطاقات الهدايا', 'PSN، Xbox، Steam', 'gift-cards']],
    saved: function (n) { return 'لديك <b>' + n + '</b> ' + (n === 1 ? 'منتج محفوظ' : 'منتجات محفوظة'); }, add: 'أضف إلى السلة', copy: 'نسخ', copied: 'تم النسخ ✓',
    emptyT: 'لا يوجد شيء محفوظ بعد', emptyP: 'اضغط على القلب في أي منتج وسيظهر هنا.', browse: 'تصفح الألعاب', more: ['بطاقات الهدايا', 'gift-cards']
  } : {
    tries: ['Try "gta v"', 'Try "v-bucks"', 'Try "netflix"', 'Try "steam"'], popular: 'Popular searches', cats: 'Browse categories',
    catNames: [['Games', 'Keys and accounts', 'games'], ['In-game currency', 'V-Bucks, VP, Robux', 'in-game-currency'], ['Streaming', 'Netflix, Shahid, Disney+', 'streaming'], ['Gift cards', 'PSN, Xbox, Steam', 'gift-cards']],
    saved: function (n) { return 'You have <b>' + n + '</b> saved ' + (n === 1 ? 'item' : 'items'); }, add: 'Add to cart', copy: 'Copy', copied: 'Copied ✓',
    emptyT: 'Nothing saved yet', emptyP: 'Tap the heart on any product and it lands here.', browse: 'Browse games', more: ['Gift cards', 'gift-cards']
  };
  var POP = ['GTA V', 'V-Bucks', 'Netflix', 'PSN', 'Steam', 'Robux', 'Valorant', 'FIFA'];
  var base = (document.querySelector('base') || {}).href || '/';
  var lang = location.pathname.match(/^\/(en|ar)(\/|$)/);
  var prefix = lang ? '/' + lang[1] : '';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---- search ---- */
  var form = document.getElementById('small-search-box-form');
  var input = document.getElementById('small-searchterms');
  if (form && input) {
    var box = form.closest('.search-box') || form.parentNode;
    var kbd = document.createElement('span'); kbd.className = 'mk-kbd'; kbd.textContent = '/'; kbd.setAttribute('aria-hidden', 'true'); form.appendChild(kbd);
    var basePh = input.getAttribute('placeholder') || '';
    var k = 0;
    setInterval(function () { if (document.activeElement !== input && !input.value) input.setAttribute('placeholder', k % 2 ? basePh : T.tries[(k >> 1) % T.tries.length]); k++; }, 2600);

    // Some browsers (Brave, Chrome) ignore autocomplete="off" and drop their own history list over the panel.
    // A one-off field name has no history; the real name comes back just before the form is sent.
    input.setAttribute('name', 'mk_q_' + Math.random().toString(36).slice(2, 8));
    form.addEventListener('submit', function () { input.setAttribute('name', 'q'); }, true);
    var recentT = rtl ? 'عمليات بحثك الأخيرة' : 'Your recent searches';
    var removeT = rtl ? 'إزالة' : 'Remove';
    var pop = document.createElement('div'); pop.className = 'mk-spop'; pop.hidden = true;
    pop.innerHTML = '<h4>' + T.popular + '</h4><div class="chips">' + POP.map(function (p, i) {
      return '<a style="animation-delay:' + (i * 30) + 'ms" href="' + prefix + '/search?q=' + encodeURIComponent(p.toLowerCase()) + '"><b>↗</b>' + esc(p) + '</a>';
    }).join('') + '</div><h4>' + T.cats + '</h4><div class="cats">' + T.catNames.map(function (c) {
      return '<a href="' + prefix + '/' + c[2] + '">' + esc(c[0]) + '<span>' + esc(c[1]) + '</span></a>';
    }).join('') + '</div>';
    pop.insertAdjacentHTML('afterbegin', '<div class="mk-recent" hidden><h4>' + recentT + '</h4><div class="chips"></div></div>');
    var recentBox = pop.querySelector('.mk-recent');
    box.style.position = 'relative';
    box.appendChild(pop);
    function sync() { pop.hidden = !(document.activeElement === input && !input.value.trim()); }
    input.addEventListener('focus', sync);
    input.addEventListener('click', sync);
    input.addEventListener('input', sync);
    input.addEventListener('blur', function () { setTimeout(sync, 180); });
    pop.addEventListener('mousedown', function (e) { e.preventDefault(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { input.blur(); pop.hidden = true; } });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      e.preventDefault(); input.focus();
    });
    // empty search: shake instead of an alert box
    document.addEventListener('submit', function (e) {
      if (e.target !== form || input.value.trim()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      form.classList.remove('mk-search-shake'); void form.offsetWidth; form.classList.add('mk-search-shake'); input.focus();
    }, true);
    // nopCommerce opens its own "recent searches" list on an empty box: move those into the panel as chips
    if (window.jQuery) jQuery(input).on('autocompleteopen', function () {
      if (input.value.trim()) return;
      var ul = box.querySelector('.ui-autocomplete');
      if (!ul) return;
      var items = [].slice.call(ul.querySelectorAll('li')).filter(function (li) { return li.querySelector('.search-box-remove'); });
      ul.style.display = 'none';
      var chips = recentBox.querySelector('.chips');
      chips.innerHTML = '';
      items.forEach(function (li) {
        var a = li.querySelector('a'); var term = (a ? a.textContent : li.textContent).replace(/x$/, '').trim();
        if (!term) return;
        var chip = document.createElement('span'); chip.className = 'mk-rchip';
        chip.innerHTML = '<a href="' + prefix + '/search?q=' + encodeURIComponent(term) + '"><b>↺</b>' + esc(term) + '</a><button type="button" aria-label="' + removeT + ' ' + esc(term) + '">×</button>';
        chip.querySelector('button').addEventListener('click', function () {
          chip.classList.add('mk-leaving'); setTimeout(function () { chip.remove(); if (!chips.children.length) recentBox.hidden = true; }, 250);
          li.querySelector('.search-box-remove').click();
        });
        chips.appendChild(chip);
      });
      recentBox.hidden = !chips.children.length;
      sync();
    });
    // highlight the typed words in the suggestions
    if (window.jQuery) jQuery(input).on('autocompleteopen', function () {
      var words = input.value.trim().split(/\s+/).filter(function (w) { return w.length > 1; }).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
      if (!words.length) return;
      var re = new RegExp('(' + words.join('|') + ')', 'gi');
      box.querySelectorAll('.ui-autocomplete .search-box-link span').forEach(function (s) { if (!s.dataset.mk) { s.dataset.mk = 1; s.innerHTML = esc(s.textContent).replace(re, '<mark>$1</mark>'); } });
    });
  }

  /* ---- wishlist ---- */
  var wl = document.querySelector('.wishlist-page');
  if (!wl) return;
  var rows = wl.querySelectorAll('.cart tbody tr');
  var title = wl.querySelector('.page-title');
  if (rows.length && title) {
    var sub = document.createElement('p'); sub.className = 'mk-wl-sub'; sub.innerHTML = T.saved(rows.length); title.after(sub);
  }
  var cartBtn = wl.querySelector('button[name="addtocartbutton"]');
  rows.forEach(function (tr) {
    var cb = tr.querySelector('input[name="addtocart"]');
    if (!cb || !cartBtn) return;
    var td = document.createElement('td'); td.style.order = '3'; td.style.marginTop = 'auto'; td.style.paddingTop = '8px';
    td.innerHTML = '<button type="button" class="mk-wl-add"><svg class="mk-i" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l1.6 8.2a1.5 1.5 0 001.5 1.2h6.6a1.5 1.5 0 001.5-1.1L18 7H6"/><circle cx="8.5" cy="17" r="1.2"/><circle cx="15" cy="17" r="1.2"/></svg>' + T.add + '</button>';
    tr.appendChild(td);
    td.firstChild.addEventListener('click', function () {
      wl.querySelectorAll('input[name="addtocart"]').forEach(function (x) { x.checked = x === cb; });
      cartBtn.click();
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.wishlist-page .remove-btn');
    if (!b || b.dataset.go) return;
    var tr = b.closest('tr'); if (!tr) return;
    e.preventDefault(); e.stopPropagation();
    tr.classList.add('mk-leaving');
    setTimeout(function () { b.dataset.go = '1'; b.click(); }, 380);
  }, true);
  var share = wl.querySelector('.share-info');
  if (share) {
    var link = share.querySelector('.share-link');
    var c = document.createElement('button'); c.type = 'button'; c.className = 'mk-copy'; c.textContent = T.copy; share.appendChild(c);
    c.addEventListener('click', function () {
      var done = function () { c.textContent = T.copied; setTimeout(function () { c.textContent = T.copy; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(link.href).then(done, done); else done();
    });
  }
  var none = wl.querySelector('.no-data');
  if (none && !rows.length) {
    none.classList.add('mk-hidden');
    var e = document.createElement('div'); e.className = 'mk-wl-empty';
    e.innerHTML = '<svg class="mk-wl-heart" viewBox="0 0 110 100" aria-hidden="true"><path d="M55 92S8 63 8 31A24 24 0 0155 18a24 24 0 0147 13c0 32-47 61-47 61z" fill="#1f2430" stroke="#ff6b5e" stroke-width="5" stroke-dasharray="10 8"/><rect x="38" y="38" width="8" height="12" rx="2" fill="#b8f04a"/><rect x="64" y="38" width="8" height="12" rx="2" fill="#b8f04a"/><path d="M44 60q11 8 22 0" fill="none" stroke="#b8f04a" stroke-width="4" stroke-linecap="round"/></svg>' +
      '<h2>' + T.emptyT + '</h2><p>' + T.emptyP + '</p><div class="mk-wl-links"><a href="' + prefix + '/games">' + T.browse + '</a><a href="' + prefix + '/' + T.more[1] + '">' + T.more[0] + '</a></div>';
    none.after(e);
  }
})();

/* Login and register: a split layout with an animated side panel, cleaner forms and a password meter. */
(function () {
  'use strict';
  var login = document.querySelector('.login-page');
  var reg = document.querySelector('.registration-page');
  if (!login && !reg) return;
  var rtl = document.documentElement.getAttribute('dir') === 'rtl';
  var lang = location.pathname.match(/^\/(en|ar)(\/|$)/);
  var prefix = lang ? '/' + lang[1] : '';
  var T = rtl ? {
    lTag: 'أهلاً بعودتك', lH: 'سجّل دخولك وأكمل اللعب', lP: 'طلباتك وقائمة أمنياتك ورموزك كلها في مكان واحد.',
    rTag: 'حساب جديد', rH: 'أنشئ حسابك في 30 ثانية', rP: 'احصل على رموز الألعاب فوراً وتابع كل طلباتك.', rForm: 'إنشاء حساب', rFormSub: 'كل ما نحتاجه اسمك وبريدك وكلمة مرور.',
    perks: ['الرمز يصلك بعد الدفع بثوانٍ', 'خصم 5$ على أول طلب بالكود WELCOME5', 'ادفع بالدولار أو الدينار أو الريال'],
    stats: [['67', 'منتج'], ['6', 'عملات'], ['24/7', 'مساعد']],
    form: 'تسجيل الدخول', formSub: 'أدخل بريدك وكلمة المرور.', newQ: 'جديد هنا؟', newA: 'أنشئ حساباً',
    have: 'لديك حساب؟', haveA: 'سجّل الدخول', regBtn: 'أنشئ حسابي', news: 'أرسل لي العروض والألعاب الجديدة', newsSub: 'رسالة واحدة في الأسبوع كحد أقصى',
    sec: ['بياناتك', 'كلمة المرور'], str: ['ضعيفة', 'مقبولة', 'جيدة', 'قوية'], match: 'كلمتا المرور متطابقتان', noMatch: 'كلمتا المرور غير متطابقتين'
  } : {
    lTag: 'Welcome back', lH: 'Log in and keep playing', lP: 'Your orders, wishlist and codes, all in one place.',
    rTag: 'New account', rH: 'Create your account in 30 seconds', rP: 'Get your game codes instantly and track every order.', rForm: 'Sign up', rFormSub: 'All we need is your name, email and a password.',
    perks: ['Your code arrives seconds after you pay', '$5 off your first order with WELCOME5', 'Pay in USD, JOD, SAR, AED, EGP or EUR'],
    stats: [['67', 'products'], ['6', 'currencies'], ['24/7', 'assistant']],
    form: 'Log in', formSub: 'Enter your email and password.', newQ: 'New here?', newA: 'Create an account',
    have: 'Already have an account?', haveA: 'Log in', regBtn: 'Create my account', news: 'Send me deals and new games', newsSub: 'One email a week at most',
    sec: ['Your details', 'Password'], str: ['Weak', 'Okay', 'Good', 'Strong'], match: 'Passwords match', noMatch: 'Passwords don\u2019t match'
  };
  function stage(tag, h, p) {
    var el = document.createElement('aside');
    el.className = 'mk-auth-stage';
    el.setAttribute('aria-hidden', 'false');
    el.innerHTML =
      '<div class="mk-auth-art" aria-hidden="true">' +
        '<span class="mk-fl k1"><svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12.5 12H21M18 12v3.5M21 12v2.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></span>' +
        '<span class="mk-fl k2"><svg viewBox="0 0 24 24"><rect x="2.5" y="7" width="19" height="11" rx="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7.5 10.5v4M5.5 12.5h4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="15.5" cy="11.5" r="1.3" fill="currentColor"/><circle cx="18" cy="13.8" r="1.3" fill="currentColor"/></svg></span>' +
        '<span class="mk-fl k3">$</span><span class="mk-fl k4">★</span><span class="mk-fl k5"></span><span class="mk-fl k6"></span>' +
        '<div class="mk-auth-bot"><i></i><i></i><b></b></div>' +
      '</div>' +
      '<span class="mk-auth-tag">' + tag + '</span><h2>' + h + '</h2><p>' + p + '</p>' +
      '<ul class="mk-auth-perks">' + T.perks.map(function (x, i) { return '<li style="animation-delay:' + (300 + i * 120) + 'ms">' + x + '</li>'; }).join('') + '</ul>' +
      '<div class="mk-auth-stats">' + T.stats.map(function (s) { return '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div>';
    return el;
  }
  function tilt(card) {
    // the floating bits follow the pointer a little
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
  }

  if (login) {
    var blocks = login.querySelector('.customer-blocks');
    var ret = login.querySelector('.returning-wrapper');
    if (blocks && ret) {
      login.classList.add('mk-auth');
      var shell = document.createElement('div'); shell.className = 'mk-auth-card';
      shell.appendChild(stage(T.lTag, T.lH, T.lP));
      var side = document.createElement('div'); side.className = 'mk-auth-form';
      var head = ret.querySelector('.title');
      if (head) { head.textContent = T.form; head.insertAdjacentHTML('afterend', '<p class="mk-auth-sub">' + T.formSub + '</p>'); }
      side.appendChild(ret);
      side.insertAdjacentHTML('beforeend', '<p class="mk-auth-switch">' + T.newQ + ' <a href="' + prefix + '/register">' + T.newA + ' →</a></p>');
      shell.appendChild(side);
      blocks.replaceWith(shell);
      tilt(shell);
    }
  }

  if (reg) {
    var formEl = reg.querySelector('form');
    if (!formEl) return;
    reg.classList.add('mk-auth');
    var card = document.createElement('div'); card.className = 'mk-auth-card';
    card.appendChild(stage(T.rTag, T.rH, T.rP));
    var right = document.createElement('div'); right.className = 'mk-auth-form';
    formEl.parentNode.insertBefore(card, formEl);
    right.insertAdjacentHTML('afterbegin', '<h2 class="title">' + T.rForm + '</h2><p class="mk-auth-sub">' + T.rFormSub + '</p>');
    right.appendChild(formEl);
    right.insertAdjacentHTML('beforeend', '<p class="mk-auth-switch">' + T.have + ' <a href="' + prefix + '/login">' + T.haveA + ' →</a></p>');
    card.appendChild(right);
    tilt(card);

    // section titles become small labels; first and last name sit side by side
    var secs = formEl.querySelectorAll('section.fieldset');
    secs.forEach(function (s) {
      var t = s.querySelector('.title');
      if (s.querySelector('#Password')) { s.classList.add('mk-sec-pass'); if (t) t.textContent = T.sec[1]; }
      else if (s.querySelector('#FirstName')) { s.classList.add('mk-sec-me'); if (t) t.textContent = T.sec[0]; }
      var news = s.querySelector('input[type="checkbox"][id^="NewsLetterSubscriptions"]');
      if (news) {
        s.classList.add('mk-sec-news');
        var li = news.closest('li');
        var lab = li && li.querySelector('label');
        if (lab) {
          lab.innerHTML = '<span class="mk-sw" aria-hidden="true"><i></i></span><span><b>' + T.news + '</b><small>' + T.newsSub + '</small></span>';
          lab.prepend(news);
        }
      }
    });
    var fn = formEl.querySelector('#FirstName'), ln = formEl.querySelector('#LastName');
    if (fn && ln) {
      var row = document.createElement('div'); row.className = 'mk-pair';
      var a = fn.closest('.inputs'), b = ln.closest('.inputs');
      a.parentNode.insertBefore(row, a); row.appendChild(a); row.appendChild(b);
    }
    var btn = formEl.querySelector('#register-button');
    if (btn) btn.innerHTML = '<span>' + T.regBtn + '</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10M11 6l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    // password strength and match
    var pw = formEl.querySelector('#Password'), pw2 = formEl.querySelector('#ConfirmPassword');
    if (pw) {
      var meter = document.createElement('div'); meter.className = 'mk-meter'; meter.setAttribute('aria-live', 'polite');
      meter.innerHTML = '<div class="bars"><i></i><i></i><i></i><i></i></div><span></span>';
      pw.closest('.inputs').appendChild(meter);
      var bars = meter.querySelectorAll('i'), lbl = meter.querySelector('span');
      pw.addEventListener('input', function () {
        var v = pw.value, sc = 0;
        if (v.length >= 6) sc++; if (v.length >= 10) sc++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) sc++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) sc++;
        sc = v ? Math.max(1, sc) : 0;
        meter.dataset.s = sc;
        bars.forEach(function (b, i) { b.classList.toggle('on', i < sc); });
        lbl.textContent = sc ? T.str[sc - 1] : '';
        check();
      });
    }
    if (pw && pw2) {
      var m = document.createElement('div'); m.className = 'mk-match';
      pw2.closest('.inputs').appendChild(m);
      var check = function () {
        if (!pw2.value) { m.textContent = ''; m.className = 'mk-match'; return; }
        var ok = pw2.value === pw.value;
        m.textContent = ok ? '✓ ' + T.match : T.noMatch;
        m.className = 'mk-match ' + (ok ? 'ok' : 'bad');
      };
      pw2.addEventListener('input', check);
    } else { var check = function () {}; }
  }
})();

/* My account pages: profile card with icon menu, page headers, switch, password meter, order and address cards, friendly empty states */
(function () {
  var nav = document.querySelector('.block-account-navigation');
  var page = document.querySelector('.account-page');
  if (!nav || !page) return;
  var rtl = document.documentElement.dir === 'rtl' || document.body.dir === 'rtl' || /^ar/.test(document.documentElement.lang || '');
  var prefix = (location.pathname.match(/^\/(ar|en)(\/|$)/) || ['', ''])[1];
  var url = function (p) { return (prefix ? '/' + prefix : '') + p; };
  document.body.classList.add('mk-acct');

  var T = rtl ? {
    hi: 'أهلاً', guest: 'لاعبنا', sub: 'كل شيء عن حسابك في مكان واحد',
    pages: {
      'customer-info-page': ['بياناتي', 'اسمك وبريدك والنشرة البريدية'],
      'address-list-page': ['عناويني', 'عناوين الفوترة المحفوظة'],
      'address-edit-page': ['عنوان', 'املأ الحقول ثم احفظ'],
      'order-list-page': ['طلباتي', 'كل طلباتك ورموزها'],
      'downloadable-products-page': ['التنزيلات', 'الملفات التي اشتريتها'],
      'back-in-stock-subscription-list-page': ['تنبيهات التوفر', 'نخبرك عندما يعود المنتج'],
      'change-password-page': ['كلمة المرور', 'غيّر كلمة مرورك في أي وقت'],
      'my-product-reviews-list-page': ['تقييماتي', 'آراؤك في المنتجات']
    },
    news: 'أرسل لي العروض والألعاب الجديدة', newsSub: 'رسالة واحدة في الأسبوع كحد أقصى',
    str: ['ضعيفة', 'مقبولة', 'جيدة', 'قوية'], match: 'كلمتا المرور متطابقتان', noMatch: 'كلمتا المرور غير متطابقتين',
    addNew: 'أضف عنواناً جديداً', details: 'التفاصيل', order: 'طلب',
    empty: {
      'downloadable-products-page': ['📦', 'لا توجد تنزيلات بعد', 'منتجاتنا رموز رقمية، تجدها في صفحة كل طلب.', 'طلباتي', '/order/history'],
      'back-in-stock-subscription-list-page': ['🔔', 'لا توجد تنبيهات', 'اضغط "أعلمني" في أي منتج نفد وسنراسلك عند توفره.', 'تصفح الألعاب', '/games'],
      'my-product-reviews-list-page': ['⭐', 'لم تكتب أي تقييم بعد', 'قيّم ما اشتريته لتساعد اللاعبين الآخرين.', 'طلباتي', '/order/history'],
      'order-list-page': ['🎮', 'لا توجد طلبات بعد', 'أول لعبة لك على بُعد نقرات. استخدم WELCOME5 لخصم 5$.', 'تصفح الألعاب', '/games']
    }
  } : {
    hi: 'Hi', guest: 'player', sub: 'Everything about your account in one place',
    pages: {
      'customer-info-page': ['My details', 'Your name, email and newsletter'],
      'address-list-page': ['My addresses', 'Saved billing addresses'],
      'address-edit-page': ['Address', 'Fill in the fields and save'],
      'order-list-page': ['My orders', 'All your orders and their codes'],
      'downloadable-products-page': ['Downloads', 'Files you bought'],
      'back-in-stock-subscription-list-page': ['Stock alerts', 'We tell you when a product is back'],
      'change-password-page': ['Password', 'Change your password any time'],
      'my-product-reviews-list-page': ['My reviews', 'What you said about products']
    },
    news: 'Send me deals and new games', newsSub: 'One email a week at most',
    str: ['Weak', 'Okay', 'Good', 'Strong'], match: 'Passwords match', noMatch: 'Passwords don\'t match',
    addNew: 'Add a new address', details: 'Details', order: 'Order',
    empty: {
      'downloadable-products-page': ['📦', 'No downloads yet', 'Everything we sell is a digital code. You\'ll find yours on each order page.', 'My orders', '/order/history'],
      'back-in-stock-subscription-list-page': ['🔔', 'No stock alerts', 'Tap "Notify me" on a sold-out product and we\'ll email you when it\'s back.', 'Browse games', '/games'],
      'my-product-reviews-list-page': ['⭐', 'No reviews yet', 'Rate what you bought to help other players choose.', 'My orders', '/order/history'],
      'order-list-page': ['🎮', 'No orders yet', 'Your first game is a few clicks away. Use WELCOME5 for $5 off.', 'Browse games', '/games']
    }
  };

  var ICON = {
    'customer-info': '<circle cx="10" cy="7" r="3.2"/><path d="M3.5 17c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/>',
    'customer-addresses': '<path d="M10 18s-5.5-5-5.5-9a5.5 5.5 0 0 1 11 0c0 4-5.5 9-5.5 9z"/><circle cx="10" cy="9" r="2"/>',
    'customer-orders': '<path d="M4 6h12l-1 11H5z"/><path d="M7.5 6V5a2.5 2.5 0 0 1 5 0v1"/>',
    'customer-recurring-payments': '<path d="M16 8a6 6 0 0 0-11-2M4 12a6 6 0 0 0 11 2"/><path d="M5 2.5V6h3.5M15 17.5V14h-3.5"/>',
    'downloadable-products': '<path d="M10 3v10M6 9l4 4 4-4M4 17h12"/>',
    'back-in-stock-subscriptions': '<path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13z"/><path d="M8.5 18h3"/>',
    'change-password': '<rect x="4" y="9" width="12" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>',
    'customer-reviews': '<path d="M10 3l2.1 4.4 4.8.6-3.5 3.3.9 4.7L10 13.8 5.7 16l.9-4.7L3.1 8l4.8-.6z"/>',
    'customer-avatar': '<circle cx="10" cy="10" r="7"/><circle cx="10" cy="8.5" r="2.5"/>',
    'reward-points': '<circle cx="10" cy="10" r="7"/><path d="M10 6v8M7 9h6"/>',
    'gift-card-balance': '<rect x="3" y="7" width="14" height="10" rx="2"/><path d="M3 11h14M10 7v10"/>'
  };
  var svg = function (p) { return '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };

  // remember the name from the details page so every account page can greet the customer
  var fnI = document.querySelector('.customer-info-page #FirstName'), lnI = document.querySelector('.customer-info-page #LastName');
  try { if (fnI && fnI.value) localStorage.setItem('mk_name', (fnI.value + ' ' + (lnI ? lnI.value : '')).trim()); } catch (e) {}
  var name = ''; try { name = localStorage.getItem('mk_name') || ''; } catch (e) {}
  var initials = name ? name.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase() : '';

  // profile card on top of the menu
  var head = nav.querySelector('.title');
  var card = document.createElement('div'); card.className = 'mk-acct-me';
  card.innerHTML = '<div class="mk-acct-av">' + (initials || svg(ICON['customer-info'])) + '</div><div><b>' + T.hi + ', ' + (name ? name.split(' ')[0] : T.guest) + '</b><small>' + T.sub + '</small></div>';
  if (head) head.replaceWith(card); else nav.prepend(card);
  nav.querySelectorAll('li').forEach(function (li) {
    var a = li.querySelector('a'); if (!a) return;
    var key = Object.keys(ICON).filter(function (k) { return li.classList.contains(k); })[0];
    a.innerHTML = svg(ICON[key] || '<circle cx="10" cy="10" r="2"/>') + '<span>' + a.textContent.trim() + '</span>';
  });
  var act = nav.querySelector('li.active');
  if (act && window.matchMedia('(max-width: 1000px)').matches) { var l = nav.querySelector('.list'); if (l) l.scrollLeft = act.offsetLeft - 16 * (rtl ? -1 : 1); }

  // page title and subtitle
  var kind = Object.keys(T.pages).filter(function (k) { return page.classList.contains(k); })[0];
  var h1 = page.querySelector('.page-title h1');
  if (h1) {
    var parts = h1.textContent.split(' - ');
    var title = parts[parts.length - 1].trim();
    if (kind && kind !== 'address-edit-page' && !(kind === 'order-list-page' && /recurring/.test(location.pathname))) title = T.pages[kind][0];
    h1.textContent = title;
    if (kind) { var p = document.createElement('p'); p.className = 'mk-acct-sub'; p.textContent = T.pages[kind][1]; h1.after(p); }
  }

  // newsletter checkbox becomes a switch
  var news = page.querySelector('input[type="checkbox"][id^="NewsLetterSubscriptions"]');
  if (news) {
    var sec = news.closest('.fieldset'); if (sec) sec.classList.add('mk-sec-news', 'mk-acct-news');
    var lab = news.closest('li') && news.closest('li').querySelector('label');
    if (lab) { lab.innerHTML = '<span class="mk-sw" aria-hidden="true"><i></i></span><span><b>' + T.news + '</b><small>' + T.newsSub + '</small></span>'; lab.prepend(news); }
  }
  // first and last name side by side
  [['#FirstName', '#LastName'], ['#Address_FirstName', '#Address_LastName']].forEach(function (pr) {
    var a = page.querySelector(pr[0]), b = page.querySelector(pr[1]);
    if (a && b) { var row = document.createElement('div'); row.className = 'mk-pair'; var x = a.closest('.inputs'), y = b.closest('.inputs'); x.parentNode.insertBefore(row, x); row.appendChild(x); row.appendChild(y); }
  });

  // new password strength and match
  var pw = page.querySelector('#NewPassword'), pw2 = page.querySelector('#ConfirmNewPassword');
  if (pw) {
    var meter = document.createElement('div'); meter.className = 'mk-meter'; meter.setAttribute('aria-live', 'polite');
    meter.innerHTML = '<div class="bars"><i></i><i></i><i></i><i></i></div><span></span>';
    pw.closest('.inputs').appendChild(meter);
    var bars = meter.querySelectorAll('i'), lbl = meter.querySelector('span');
    var m = document.createElement('div'); m.className = 'mk-match';
    if (pw2) pw2.closest('.inputs').appendChild(m);
    var check = function () {
      if (!pw2 || !pw2.value) { m.textContent = ''; m.className = 'mk-match'; return; }
      var ok = pw2.value === pw.value; m.textContent = ok ? '✓ ' + T.match : T.noMatch; m.className = 'mk-match ' + (ok ? 'ok' : 'bad');
    };
    pw.addEventListener('input', function () {
      var v = pw.value, sc = 0;
      if (v.length >= 6) sc++; if (v.length >= 10) sc++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) sc++; if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) sc++;
      sc = v ? Math.max(1, sc) : 0; meter.dataset.s = sc;
      bars.forEach(function (b, i) { b.classList.toggle('on', i < sc); }); lbl.textContent = sc ? T.str[sc - 1] : ''; check();
    });
    if (pw2) pw2.addEventListener('input', check);
  }

  // orders: number badge and label/value rows
  page.querySelectorAll('.order-item').forEach(function (it, i) {
    it.style.animationDelay = (i * 0.05) + 's';
    var t = it.querySelector('.title'); var num = t && (t.textContent.match(/\d+/) || [''])[0];
    if (t && num) t.innerHTML = '<span class="mk-o-ic">' + svg(ICON['customer-orders']) + '</span><span><small>' + T.order + '</small>#' + num + '</span>';
    it.querySelectorAll('.info li').forEach(function (li) {
      var v = li.querySelector('span'); if (!v) return;
      var k = document.createElement('small'); k.textContent = li.firstChild && li.firstChild.nodeType === 3 ? li.firstChild.textContent.replace(':', '').trim() : '';
      if (li.firstChild && li.firstChild.nodeType === 3) li.firstChild.remove();
      li.prepend(k);
    });
    var b = it.querySelector('.order-details-button'); if (b) b.innerHTML = T.details + ' <span aria-hidden="true">' + (rtl ? '←' : '→') + '</span>';
  });
  // addresses: icon and an "add" tile at the end of the grid
  var list = page.querySelector('.address-list');
  if (list) {
    list.querySelectorAll('.address-item').forEach(function (it) {
      var t = it.querySelector('.title'); if (t) t.insertAdjacentHTML('afterbegin', '<span class="mk-o-ic">' + svg(ICON['customer-addresses']) + '</span>');
      it.querySelectorAll('.info li').forEach(function (li) { if (!li.textContent.trim()) li.remove(); });
      var nm = it.querySelector('.info .name'); if (nm) nm.remove();
    });
    var add = page.querySelector('.add-button button');
    if (add) {
      var tile = document.createElement('a'); tile.className = 'mk-add-tile'; tile.href = url('/customer/addressadd');
      tile.innerHTML = '<span>+</span><b>' + T.addNew + '</b>';
      list.appendChild(tile); add.closest('.add-button').hidden = true;
    }
  }

  // friendly empty states
  var nd = page.querySelector('.no-data');
  var ek = /recurring/.test(location.pathname) ? null : kind;
  if (nd && ek && T.empty[ek]) {
    var e = T.empty[ek];
    nd.classList.add('mk-empty');
    nd.innerHTML = '<div class="mk-empty-ic">' + e[0] + '</div><h3>' + e[1] + '</h3><p>' + e[2] + '</p><a class="mk-empty-btn" href="' + url(e[4]) + '">' + e[3] + ' <span aria-hidden="true">' + (rtl ? '←' : '→') + '</span></a>';
  } else if (nd) nd.classList.add('mk-empty', 'mk-empty-plain');
})();

/* =====================================================================
   PIX Store extras: skeleton loading, deal tags and timer, platform badges and filter chips,
   quick view, order codes, 404 page, light mode and achievements.
   ===================================================================== */
(function () {
  /* 9x9 pixel-art icons: '#' = ink, 'o' = white highlight */
  var PX = {
    flag:   ['.##......', '.#####...', '.#######.', '.#####...', '.##......', '.#.......', '.#.......', '.#.......', '###......'],
    person: ['...###...', '..#####..', '..##o##..', '..#####..', '...###...', '.........', '.#######.', '#########', '#########'],
    pin:    ['..#####..', '.#######.', '###ooo###', '###ooo###', '.#######.', '..#####..', '...###...', '....#....', '.........'],
    lens:   ['.####....', '#oo..#...', '#o...#...', '#....#...', '.####....', '.....##..', '......##.', '.......##', '.........'],
    heart:  ['.........', '.##...##.', '####.####', '#o#######', '#########', '.#######.', '..#####..', '...###...', '....#....'],
    chest:  ['.........', '.#######.', '#ooooooo#', '#########', '####o####', '####o####', '#########', '#########', '.........'],
    robot:  ['....#....', '....#....', '.#######.', '#########', '##o###o##', '#########', '##ooooo##', '.#######.', '.........'],
    stick:  ['...###...', '..##o##..', '...###...', '....#....', '....#....', '.#######.', '##o######', '#########', '.........'],
    cup:    ['#########', '#.#####.#', '#.##o##.#', '.#######.', '..#####..', '...###...', '....#....', '..#####..', '.#######.'],
    key:    ['.........', '.###.....', '#ooo#....', '#o.o#####', '#ooo#.#.#', '.###..#.#', '.........', '.........', '.........'],
    sun:    ['....#....', '.#.....#.', '...###...', '..#####..', '#.##o##.#', '..#####..', '...###...', '.#.....#.', '....#....'],
    moon:   ['..####...', '.##......', '##.......', '##.......', '##.....#.', '##.......', '.##....#.', '..######.', '...####..'],
    lock:   ['..#####..', '.#.....#.', '.#.....#.', '#########', '####o####', '####o####', '#########', '#########', '.........'],
    flame:  ['....#....', '...##....', '..###.#..', '..#####..', '.##o####.', '.#ooo###.', '.#ooo##..', '..####...', '.........'],
    clock:  ['..#####..', '.#.....#.', '#...#...#', '#...#...#', '#...###.#', '#.......#', '.#.....#.', '..#####..', '.........']
  };
  function px(name) {
    var rows = PX[name], r = '';
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === '#' || ch === 'o') r += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"' + (ch === 'o' ? ' fill="#fff"' : '') + '/>';
      }
    });
    return '<svg class="mk-px" viewBox="0 0 9 9" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>';
  }
  window.PixPx = px;
  'use strict';
  var html = document.documentElement;
  var rtl = html.dir === 'rtl' || document.body.dir === 'rtl' || /^ar/.test(html.lang || '');
  var prefix = (location.pathname.match(/^\/(ar|en)(\/|$)/) || ['', ''])[1];
  var url = function (p) { return (prefix ? '/' + prefix : '') + p; };
  var path = location.pathname.replace(/^\/(ar|en)(?=\/|$)/, '') || '/';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var arrow = rtl ? '←' : '→';
  var T = rtl ? {
    hot: 'عرض ساخن', deal: 'ينتهي عرض اليوم خلال', all: 'الكل', qv: 'نظرة سريعة', full: 'صفحة المنتج كاملة', add: 'أضف إلى السلة', added: 'تمت الإضافة', close: 'إغلاق',
    codes: 'رموزك', codesSub: 'انسخ الرمز وفعّله على المنصة.', copy: 'نسخ', copied: 'تم النسخ', pending: 'تظهر رموزك هنا بعد تأكيد الدفع.', preparing: 'تم الدفع. نجهّز رموزك الآن، وستظهر هنا خلال لحظات.', demo: 'رموز تجريبية للعرض',
    order: 'طلب', status: { complete: 'مكتمل', pending: 'قيد الانتظار', processing: 'قيد المعالجة', cancelled: 'ملغى' },
    nf: ['انتهت اللعبة!', 'هذه الصفحة غير موجودة أو انتقلت. لا تقلق، ما زال لديك أرواح.', 'العودة للمتجر', 'تصفح الألعاب', 'ابحث عن لعبة…'],
    light: 'الوضع الفاتح', dark: 'الوضع الداكن',
    lvl: 'المستوى', ach: 'الإنجازات', unlocked: 'إنجاز جديد!', achSub: 'العب وتسوّق لتفتح الشارات وترفع مستواك.', xp: 'نقطة خبرة'
  } : {
    hot: 'Hot deal', deal: 'Today\'s deal ends in', all: 'All', qv: 'Quick view', full: 'Full product page', add: 'Add to cart', added: 'Added', close: 'Close',
    codes: 'Your codes', codesSub: 'Copy a code and redeem it on its platform.', copy: 'Copy', copied: 'Copied', pending: 'Your codes show up here as soon as the payment is confirmed.', preparing: 'Payment received. We\'re getting your codes ready, they\'ll show up here in a moment.', demo: 'Demo codes for the class project',
    order: 'Order', status: { complete: 'Complete', pending: 'Pending', processing: 'Processing', cancelled: 'Cancelled' },
    nf: ['Game over!', 'This page doesn\'t exist or it moved. Don\'t worry, you still have lives left.', 'Back to the store', 'Browse games', 'Search for a game…'],
    light: 'Light mode', dark: 'Dark mode',
    lvl: 'Level', ach: 'Achievements', unlocked: 'Achievement unlocked!', achSub: 'Play and shop to unlock badges and level up.', xp: 'XP'
  };
  var svg = function (p, extra) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '>' + p + '</svg>'; };

  /* ---------- helpers ---------- */
  function num(text) {
    if (!text) return NaN;
    var t = text.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[^\d.,٫٬]/g, '');
    var m = /^(.*?)[.,٫](\d{1,2})$/.exec(t);
    return m ? parseFloat(m[1].replace(/[^\d]/g, '') + '.' + m[2]) : parseFloat(t.replace(/[^\d]/g, ''));
  }
  function slugOf(item) { var a = item.querySelector('.picture a, .product-title a'); return a ? (a.getAttribute('href') || '').replace(/^\/(ar|en)\//, '/').toLowerCase() : ''; }

  /* ---------- platforms ---------- */
  var PLAT = [
    ['steam', 'Steam', '#66c0f4', /steam/], ['xbox', 'Xbox', '#3fbf3f', /xbox|forza/], ['playstation', 'PlayStation', '#4d8ff0', /playstation|psn/],
    ['rockstar', 'Rockstar', '#fcaf17', /rockstar|grand-theft|red-dead/], ['ea', 'EA App', '#ff5a5a', /ea-app|ea-sports|ea-fc|fc-26/],
    ['gog', 'GOG', '#b665e0', /gog|witcher|cyberpunk/], ['epic', 'Epic', '#d8d8e2', /fortnite|rocket-league|epic/], ['riot', 'Riot', '#ff4655', /valorant|riot/],
    ['nintendo', 'Nintendo', '#ff3c3c', /nintendo|switch/], ['pc', 'PC', '#a58bff', /minecraft|-pc$|-pc-/]
  ];
  function platformOf(slug) { for (var i = 0; i < PLAT.length; i++) if (PLAT[i][3].test(slug)) return PLAT[i]; return null; }
  var GAME_PAGES = /^\/(games|game-keys|game-accounts)\/?$/;

  /* ---------- per product card: skeleton, deal tags, platform badge, quick view ---------- */
  function decorate(item) {
    if (item.dataset.mkx) return; item.dataset.mkx = '1';
    var pic = item.querySelector('.picture');
    var img = pic && pic.querySelector('img');
    if (img) {
      var ready = function () { pic.classList.add('mk-ready'); };
      if (img.complete && img.naturalWidth) ready(); else { pic.classList.add('mk-skel'); img.addEventListener('load', ready); img.addEventListener('error', ready); }
    }
    var actual = item.querySelector('.actual-price'), old = item.querySelector('.old-price');
    var a = num(actual && actual.textContent), o = num(old && old.textContent);
    if (pic && a > 0 && o > a) {
      var pct = Math.round((1 - a / o) * 100);
      if (pct >= 5) {
        var tags = document.createElement('div'); tags.className = 'mk-tags';
        tags.innerHTML = '<span class="mk-tag mk-tag-off">-' + pct + '%</span>' + (pct >= 40 ? '<span class="mk-tag mk-tag-hot">' + px('flame') + T.hot + '</span>' : '');
        pic.appendChild(tags);
      }
    }
    var slug = slugOf(item), pl = platformOf(slug);
    if (pl && pic) {
      item.dataset.platform = pl[0];
      var b = document.createElement('span'); b.className = 'mk-plat'; b.style.setProperty('--c', pl[2]);
      b.innerHTML = '<i></i>' + pl[1]; pic.appendChild(b);
    }
    if (pic && slug) {
      var q = document.createElement('button'); q.type = 'button'; q.className = 'mk-qv-btn';
      q.setAttribute('aria-label', T.qv); q.title = T.qv;
      q.innerHTML = svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>') + '<span>' + T.qv + '</span>';
      q.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); quickView(item); });
      pic.appendChild(q);
    }
  }
  function scan(root) { (root || document).querySelectorAll('.product-item').forEach(decorate); }

  /* ---------- platform filter chips on game pages ---------- */
  var chipState = 'all';
  function chips() {
    if (!GAME_PAGES.test(path)) return;
    var grid = document.querySelector('.products-container .item-grid, .product-grid .item-grid');
    if (!grid) return;
    var items = [].slice.call(grid.querySelectorAll('.item-box'));
    var counts = {};
    items.forEach(function (box) { var it = box.querySelector('.product-item'); var p = it && it.dataset.platform; if (p) counts[p] = (counts[p] || 0) + 1; });
    var bar = document.querySelector('.mk-chips');
    var key = Object.keys(counts).sort().join(',') + items.length;
    if (bar && bar.dataset.key === key) return;
    if (!bar) { bar = document.createElement('div'); bar.className = 'mk-chips'; bar.setAttribute('role', 'toolbar'); var host = document.querySelector('.products-container') || grid; host.parentNode.insertBefore(bar, host); }
    bar.dataset.key = key;
    var h = '<button type="button" data-p="all">' + T.all + ' <b>' + items.length + '</b></button>';
    PLAT.forEach(function (p) { if (counts[p[0]]) h += '<button type="button" data-p="' + p[0] + '" style="--c:' + p[2] + '"><i></i>' + p[1] + ' <b>' + counts[p[0]] + '</b></button>'; });
    bar.innerHTML = h;
    var apply = function () {
      bar.querySelectorAll('button').forEach(function (b) { var on = b.dataset.p === chipState; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      var i = 0;
      items.forEach(function (box) {
        var it = box.querySelector('.product-item');
        var show = chipState === 'all' || (it && it.dataset.platform === chipState);
        box.classList.toggle('mk-hide', !show);
        if (show && !reduce) { box.classList.remove('mk-pop'); void box.offsetWidth; box.style.animationDelay = (i++ * 0.035) + 's'; box.classList.add('mk-pop'); }
      });
    };
    bar.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { chipState = b.dataset.p; apply(); }); });
    if (!counts[chipState]) chipState = 'all';
    apply();
  }

  scan();
  chips();
  var pendingScan = false;
  new MutationObserver(function (list) {
    var hit = false;
    list.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && (n.matches('.product-item, .item-box, .item-grid, .products-wrapper') || (n.querySelector && n.querySelector('.product-item')))) hit = true; }); });
    if (hit && !pendingScan) { pendingScan = true; requestAnimationFrame(function () { pendingScan = false; scan(); chips(); }); }
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- product page: deal timer and platform badge ---------- */
  var pd = document.querySelector('.product-details-page');
  if (pd) {
    var prices = pd.querySelector('.overview .prices');
    var oldP = prices && prices.querySelector('.old-product-price span:last-child'), nowP = prices && prices.querySelector('.product-price span');
    if (oldP && nowP && num(oldP.textContent) > num(nowP.textContent)) {
      var tm = document.createElement('div'); tm.className = 'mk-timer';
      tm.innerHTML = '<span class="mk-timer-ic">' + px('clock') + '</span><span>' + T.deal + '</span><b dir="ltr"></b>';
      prices.after(tm);
      var out = tm.querySelector('b');
      var tick = function () {
        var n = new Date(), end = new Date(n); end.setHours(24, 0, 0, 0);
        var s = Math.max(0, Math.floor((end - n) / 1000));
        var f = function (x) { return (x < 10 ? '0' : '') + x; };
        out.innerHTML = '<i>' + f(Math.floor(s / 3600)) + '</i>:<i>' + f(Math.floor(s / 60) % 60) + '</i>:<i>' + f(s % 60) + '</i>';
      };
      tick(); setInterval(tick, 1000);
    }
    var ppl = null; // the product page already shows the brand tag
    var h1 = pd.querySelector('.product-name h1');
    if (ppl && h1 && !pd.querySelector('.mk-plat-lg')) {
      var pb0 = document.createElement('span'); pb0.className = 'mk-plat mk-plat-lg'; pb0.style.setProperty('--c', ppl[2]); pb0.innerHTML = '<i></i>' + ppl[1];
      h1.parentNode.insertBefore(pb0, h1);
    }
  }

  /* ---------- quick view ---------- */
  var qv;
  function closeQv() { qv.classList.remove('is-open'); html.classList.remove('mk-noscroll'); setTimeout(function () { qv.hidden = true; }, 220); }
  function quickView(item) {
    var link = item.querySelector('.picture a, .product-title a'); if (!link) return;
    var href = link.getAttribute('href');
    var addBtn = item.querySelector('.product-box-add-to-cart-button');
    if (!qv) {
      qv = document.createElement('div'); qv.className = 'mk-qv'; qv.hidden = true;
      qv.innerHTML = '<div class="mk-qv-back"></div><div class="mk-qv-box" role="dialog" aria-modal="true" aria-label="' + T.qv + '"><button type="button" class="mk-qv-x" aria-label="' + T.close + '">×</button><div class="mk-qv-body"></div></div>';
      document.body.appendChild(qv);
      qv.querySelector('.mk-qv-back').addEventListener('click', closeQv);
      qv.querySelector('.mk-qv-x').addEventListener('click', closeQv);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && qv && !qv.hidden) closeQv(); });
    }
    var body = qv.querySelector('.mk-qv-body');
    var img = item.querySelector('.picture img');
    body.innerHTML = '<div class="mk-qv-pic">' + (img ? '<img src="' + img.src + '" alt="">' : '') + '</div><div class="mk-qv-info"><div class="mk-sk-line w40"></div><div class="mk-sk-line w90"></div><div class="mk-sk-line w80"></div><div class="mk-sk-line w60"></div></div>';
    qv.hidden = false; html.classList.add('mk-noscroll');
    requestAnimationFrame(function () { qv.classList.add('is-open'); });
    qv.querySelector('.mk-qv-x').focus();
    fetch(href, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'text/html');
      var g = function (s) { return d.querySelector(s); };
      var main = g('.product-details-page .gallery .picture img') || g('.product-details-page .picture img');
      var name = g('.product-name h1'), sd = g('.short-description'), pr = g('.overview .prices');
      var pl = platformOf(href.toLowerCase().replace(/^\/(ar|en)\//, '/'));
      var info = qv.querySelector('.mk-qv-info');
      info.innerHTML = (pl ? '<span class="mk-plat mk-plat-lg" style="--c:' + pl[2] + '"><i></i>' + pl[1] + '</span>' : '') +
        '<h2>' + (name ? name.textContent.trim() : '') + '</h2>' +
        (sd ? '<p>' + sd.textContent.trim() + '</p>' : '') + '<div class="mk-qv-prices prices">' + (pr ? pr.innerHTML : '') + '</div>' +
        '<div class="mk-qv-actions">' + (addBtn ? '<button type="button" class="mk-qv-add">' + svg('<path d="M6 7h12l-1 12H7z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>') + '<span>' + T.add + '</span></button>' : '') +
        '<a class="mk-qv-full" href="' + href + '">' + T.full + ' ' + arrow + '</a></div>';
      if (main) { var pic = qv.querySelector('.mk-qv-pic'); var im = new Image(); im.alt = name ? name.textContent.trim() : ''; im.onload = function () { pic.innerHTML = ''; pic.appendChild(im); }; im.src = main.getAttribute('src'); }
      var add = info.querySelector('.mk-qv-add');
      if (add) add.addEventListener('click', function () { addBtn.click(); add.classList.add('is-done'); add.innerHTML = '✓ ' + T.added; setTimeout(closeQv, 800); });
    }).catch(function () { location.href = href; });
  }

  /* ---------- achievements (defined early: other parts award them) ---------- */
  var ACH = [
    ['welcome', 'flag', rtl ? 'أهلاً بك' : 'Player one', rtl ? 'زرت PIX Store لأول مرة' : 'Visit PIX Store for the first time', '#b8f04a'],
    ['account', 'person', rtl ? 'لاعب مسجّل' : 'Signed in', rtl ? 'سجّل الدخول إلى حسابك' : 'Log in to your account', '#7cc7ff'],
    ['explorer', 'pin', rtl ? 'مستكشف' : 'Explorer', rtl ? 'زر 4 أقسام مختلفة' : 'Visit 4 different categories', '#ff9f43'],
    ['search', 'lens', rtl ? 'صائد الكنوز' : 'Treasure hunter', rtl ? 'ابحث عن منتج' : 'Search for a product', '#ffd23f'],
    ['wishlist', 'heart', rtl ? 'قلب كبير' : 'Big heart', rtl ? 'أضف منتجاً إلى قائمة الأمنيات' : 'Add something to your wishlist', '#ff6b8b'],
    ['cart', 'chest', rtl ? 'حقيبة الغنائم' : 'Loot bag', rtl ? 'أضف منتجاً إلى السلة' : 'Add something to your cart', '#e0a050'],
    ['chat', 'robot', rtl ? 'صديق الروبوت' : 'Robot buddy', rtl ? 'اسأل المساعد سؤالاً' : 'Ask the shopping assistant a question', '#a58bff'],
    ['maze', 'stick', rtl ? 'بطل المتاهة' : 'Maze master', rtl ? 'سجّل 1,200 نقطة في Coin Maze' : 'Score 1,200 in Coin Maze', '#ff6b5e'],
    ['order', 'cup', rtl ? 'أول غنيمة' : 'First loot', rtl ? 'أكمل أول طلب' : 'Complete your first order', '#ffc83d'],
    ['codes', 'key', rtl ? 'حامل المفاتيح' : 'Key keeper', rtl ? 'افتح صفحة طلب فيها رموزك' : 'Open an order that has your codes', '#4fe0c0'],
    ['light', 'sun', rtl ? 'الجانب المضيء' : 'Light side', rtl ? 'جرّب الوضع الفاتح' : 'Try light mode', '#ffe066'],
    ['dark', 'moon', rtl ? 'الجانب المظلم' : 'Dark side', rtl ? 'عد إلى الوضع الداكن' : 'Switch back to dark mode', '#8fa3ff']
  ];
  function badge(a, on) { return '<span class="mk-ach-ic" style="--c:' + (on ? a[4] : '#3a4150') + '">' + px(on ? a[1] : 'lock') + '</span>'; }
  var KEY = 'pix-achievements';
  /* demo helper: add ?achievements=reset to any page to start the achievements over in this browser */
  if (/[?&]achievements=reset\b/.test(location.search)) {
    try { [KEY, 'pix-cats', 'pk-arcade-best'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { }
    try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])achievements=reset\b&?/, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) { }
  }
  var got = {}; try { got = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { }
  var queue = [], showing = false, achModal;
  function count() { return ACH.filter(function (a) { return got[a[0]]; }).length; }
  function xp() { return count() * 100; }
  function level() { return 1 + Math.floor(xp() / 300); }
  function award(id) {
    if (got[id]) return;
    var a = ACH.filter(function (x) { return x[0] === id; })[0]; if (!a) return;
    var before = level();
    got[id] = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) { }
    queue.push({ a: a, up: level() > before ? level() : 0 }); next(); refreshLevel();
  }
  function next() {
    if (showing || !queue.length) return; showing = true;
    var q = queue.shift();
    window.PixSfx && PixSfx.play('achieve');
    var t = document.createElement('button'); t.type = 'button'; t.className = 'mk-ach-toast';
    t.innerHTML = badge(q.a, true) + '<span class="mk-ach-txt"><small>' + (q.up ? T.lvl + ' ' + q.up + '! · ' : '') + T.unlocked + '</small><b>' + q.a[2] + '</b></span><em>+100 ' + T.xp + '</em>';
    t.addEventListener('click', openAch);
    document.body.appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('is-in'); }); });
    setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { t.remove(); showing = false; next(); }, 400); }, 3600);
  }
  function openAch() {
    if (!achModal) {
      achModal = document.createElement('div'); achModal.className = 'mk-qv mk-ach-modal'; achModal.hidden = true;
      achModal.innerHTML = '<div class="mk-qv-back"></div><div class="mk-qv-box" role="dialog" aria-modal="true" aria-label="' + T.ach + '"><button type="button" class="mk-qv-x" aria-label="' + T.close + '">×</button><div class="mk-ach-body"></div></div>';
      document.body.appendChild(achModal);
      var close = function () { achModal.classList.remove('is-open'); html.classList.remove('mk-noscroll'); setTimeout(function () { achModal.hidden = true; }, 220); };
      achModal.querySelector('.mk-qv-back').addEventListener('click', close);
      achModal.querySelector('.mk-qv-x').addEventListener('click', close);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !achModal.hidden) close(); });
    }
    var x = xp(), lv = level();
    achModal.querySelector('.mk-ach-body').innerHTML =
      '<div class="mk-ach-top"><div class="mk-ach-lv"><small>' + T.lvl + '</small><b>' + lv + '</b></div><div class="mk-ach-prog"><h2>' + T.ach + '</h2><p>' + T.achSub + '</p>' +
      '<div class="mk-ach-bar"><i style="width:' + Math.round((x % 300) / 3) + '%"></i></div><small>' + x + ' ' + T.xp + ' · ' + count() + '/' + ACH.length + '</small></div></div>' +
      '<div class="mk-ach-grid">' + ACH.map(function (a, i) {
        var on = !!got[a[0]];
        return '<div class="mk-ach-card' + (on ? ' on' : '') + '" style="animation-delay:' + (i * .03) + 's">' + badge(a, on) + '<b>' + a[2] + '</b><small>' + a[3] + '</small></div>';
      }).join('') + '</div>';
    achModal.hidden = false; html.classList.add('mk-noscroll');
    requestAnimationFrame(function () { achModal.classList.add('is-open'); });
  }
  function refreshLevel() {
    var me = document.querySelector('.mk-acct-me');
    if (!me) return;
    var el = me.querySelector('.mk-lv');
    if (!el) { el = document.createElement('button'); el.type = 'button'; el.className = 'mk-lv'; el.addEventListener('click', openAch); me.appendChild(el); }
    el.innerHTML = '<span>' + T.lvl + ' ' + level() + '</span><span class="mk-lv-bar"><i style="width:' + Math.round((xp() % 300) / 3) + '%"></i></span><span>' + px('cup') + ' ' + count() + '/' + ACH.length + '</span>';
  }
  window.PixAchievements = { award: award, open: openAch };

  /* ---------- order details page: header card and codes ---------- */
  var od = document.querySelector('.order-details-page');
  if (od) {
    document.body.classList.add('mk-od');
    var ov = od.querySelector('.order-overview');
    var stKey = 'pending';
    if (ov) {
      var numEl = ov.querySelector('.order-number strong'), st = ov.querySelector('.order-status'), dt = ov.querySelector('.order-date'), tot = ov.querySelector('.order-total strong');
      var n = numEl ? (numEl.textContent.match(/\d+/) || [''])[0] : '';
      var after = function (el) { return el ? el.textContent.split(':').slice(1).join(':').trim() : ''; };
      var stTxt = after(st);
      stKey = Object.keys(T.status).filter(function (k) { return T.status[k] === stTxt || new RegExp(k, 'i').test(stTxt); })[0] || 'pending';
      var head = document.createElement('div'); head.className = 'mk-od-head';
      head.innerHTML = '<div class="mk-od-num"><span class="mk-o-ic">' + svg('<path d="M5 7h14l-1.2 12H6.2z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>') + '</span><div><small>' + T.order + '</small><b>#' + n + '</b></div></div>' +
        '<div class="mk-od-meta"><span class="order-status ' + stKey + '">' + stTxt + '</span><span>' + after(dt) + '</span></div>' +
        '<div class="mk-od-total">' + (tot ? tot.textContent : '') + '</div>';
      ov.replaceWith(head);
    }
    var codes = [];
    od.querySelectorAll('.order-notes tbody tr').forEach(function (tr) {
      var m = /Code \| (.+?) \| (PIX-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})/.exec(tr.textContent.replace(/\s+/g, ' '));
      if (m) { codes.push({ name: m[1], code: m[2] }); tr.remove(); }
    });
    var notesSec = od.querySelector('.order-notes');
    if (notesSec && !notesSec.querySelector('tbody tr')) notesSec.remove();
    var box = document.createElement('section'); box.className = 'mk-ocodes';
    var paid = codes.length > 0;
    box.innerHTML = '<h2>' + svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>') + T.codes + '</h2>' +
      (paid ? '<p>' + T.codesSub + '</p><div class="mk-oc-list">' + codes.map(function (c, i) {
        return '<div class="mk-oc" style="animation-delay:' + (i * .08) + 's"><div><small>' + c.name + '</small><code dir="ltr">' + c.code + '</code></div><button type="button" data-code="' + c.code + '">' + svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>') + '<span>' + T.copy + '</span></button></div>';
      }).join('') + '</div><p class="mk-oc-note">' + T.demo + '</p>' : '<div class="mk-oc-wait"><span class="mk-dots"><i></i><i></i><i></i></span>' + (stKey === 'pending' ? T.pending : T.preparing) + '</div>');
    /* paid but the codes are not there yet: check again a few times */
    if (!paid && stKey !== 'pending' && stKey !== 'cancelled') {
      var tries = 0, rk = 'mk-oc-retry' + location.pathname;
      try { tries = +(sessionStorage.getItem(rk) || 0); } catch (e) { }
      if (tries < 3) setTimeout(function () { try { sessionStorage.setItem(rk, tries + 1); } catch (e) { } location.reload(); }, 4000);
    }
    var headEl = od.querySelector('.mk-od-head');
    if (headEl) headEl.after(box); else { var pbd = od.querySelector('.page-body'); if (pbd) pbd.prepend(box); }
    box.querySelectorAll('button[data-code]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.dataset.code;
        var ok = function () { b.classList.add('is-done'); b.querySelector('span').textContent = T.copied; setTimeout(function () { b.classList.remove('is-done'); b.querySelector('span').textContent = T.copy; }, 1600); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(c).then(ok, ok);
        else { var ta = document.createElement('textarea'); ta.value = c; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); ok(); }
      });
    });
    if (paid) award('codes');
  }

  /* ---------- 404 ---------- */
  var nf = document.querySelector('.not-found-page');
  if (nf) {
    document.body.classList.add('mk-404');
    var pb = nf.querySelector('.page-body'), pt = nf.querySelector('.page-title');
    if (pt) pt.remove();
    if (pb) pb.innerHTML = '<div class="mk-nf">' +
      '<div class="mk-nf-stage" aria-hidden="true"><div class="mk-nf-404"><span>4</span><span class="mk-nf-0"><i></i><i></i></span><span>4</span></div><div class="mk-nf-track"><span class="mk-nf-ghost"><i></i><i></i></span><span class="mk-nf-dots"><i></i><i></i><i></i><i></i><i></i><i></i></span></div></div>' +
      '<h1>' + T.nf[0] + '</h1><p>' + T.nf[1] + '</p>' +
      '<form class="mk-nf-search" action="' + url('/search') + '" method="get"><input type="search" name="q" placeholder="' + T.nf[4] + '" aria-label="' + T.nf[4] + '"><button type="submit" aria-label="' + T.nf[4] + '">' + svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>') + '</button></form>' +
      '<div class="mk-nf-actions"><a class="mk-nf-btn" href="' + url('/') + '">' + T.nf[2] + '</a><a class="mk-nf-btn ghost" href="' + url('/games') + '">' + T.nf[3] + ' ' + arrow + '</a></div></div>';
  }

  /* ---------- light / dark switch ---------- */
  var links = document.querySelector('.header-links-wrapper');
  if (links && !document.querySelector('.mk-mode')) {
    var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'mk-mode';
    var setLabel = function () { var light = html.classList.contains('mk-light'); mb.setAttribute('aria-label', light ? T.dark : T.light); mb.title = light ? T.dark : T.light; mb.setAttribute('aria-pressed', light ? 'true' : 'false'); };
    mb.innerHTML = '<span class="mk-mode-track"><span class="mk-mode-knob">' +
      svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', ' class="i-sun"') +
      svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', ' class="i-moon"') + '</span></span>';
    setLabel();
    mb.addEventListener('click', function () {
      window.PixSfx && PixSfx.play('bubbles');
      var light = !html.classList.contains('mk-light');
      var apply = function () {
        html.classList.toggle('mk-light', light);
        try { localStorage.setItem('pix-theme', light ? 'light' : 'dark'); } catch (e) { }
        setLabel();
      };
      var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || calm) {
        html.classList.add('mk-mode-anim'); apply();
        setTimeout(function () { html.classList.remove('mk-mode-anim'); }, 500);
      } else {
        /* bubbles of the new theme burst out of the switch, grow, merge and flood the screen */
        var r = mb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        var W = innerWidth, H = innerHeight, R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 40;
        var rnd = function (a2, b2) { return a2 + Math.random() * (b2 - a2); };
        var ease = function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3); };
        var bubbles = [];
        for (var i = 0; i < 34; i++) {
          var tx = rnd(-40, W + 40), ty = rnd(-40, H + 40);
          if (i < 10) { tx = x + rnd(-260, 260); ty = y + rnd(-60, 240); }           /* a cluster close to the switch */
          var dist = Math.hypot(tx - x, ty - y);
          bubbles.push({ tx: tx, ty: ty, d: Math.min(.55, dist / R * .5) + rnd(0, .08), dur: rnd(.3, .5), rm: rnd(24, 70) + dist * rnd(.06, .16) });
        }
        var circ = function (cx, cy, rr) {
          rr = Math.max(rr, .01);
          return 'M' + (cx - rr).toFixed(1) + ' ' + cy.toFixed(1) + 'a' + rr.toFixed(1) + ' ' + rr.toFixed(1) + ' 0 1 0 ' + (2 * rr).toFixed(1) + ' 0a' + rr.toFixed(1) + ' ' + rr.toFixed(1) + ' 0 1 0 ' + (-2 * rr).toFixed(1) + ' 0z';
        };
        var frames = [], N = 40;
        for (var f = 0; f <= N; f++) {
          var t = f / N, d = '';
          /* the main blob at the switch wobbles at first, then swallows everything at the end */
          var wob = 1 + .12 * Math.sin(t * 18);
          d += circ(x, y, (18 + 70 * ease(t / .4)) * wob + R * Math.pow(Math.max(0, (t - .45) / .55), 2.2));
          bubbles.forEach(function (q) {
            var k = ease((t - q.d) / q.dur);
            var grow = ease((t - q.d) / (q.dur * 1.4));
            d += circ(x + (q.tx - x) * k, y + (q.ty - y) * k, q.rm * grow * (1 + .08 * Math.sin(t * 22 + q.tx)));
          });
          frames.push({ clipPath: "path('" + d + "')" });
        }
        var vt = document.startViewTransition(apply);
        vt.ready.then(function () {
          html.animate(frames, { duration: 1300, easing: 'linear', pseudoElement: '::view-transition-new(root)' });
        }).catch(function () { });
      }
      award(light ? 'light' : 'dark');
    });
    links.prepend(mb);
  }

  /* ---------- achievement triggers ---------- */
  setTimeout(function () { award('welcome'); }, 1200);
  if (document.querySelector('.header-links a[href$="/logout"], .ico-logout')) award('account');
  if (document.querySelector('.category-page')) {
    var seen = []; try { seen = JSON.parse(localStorage.getItem('pix-cats') || '[]'); } catch (e) { }
    if (seen.indexOf(path) < 0) { seen.push(path); try { localStorage.setItem('pix-cats', JSON.stringify(seen)); } catch (e) { } }
    if (seen.length >= 4) award('explorer');
  }
  if (document.querySelector('.search-page') && /[?&]q=./.test(location.search)) award('search');
  if (document.querySelector('.order-completed-page')) award('order');
  document.addEventListener('mk:added', function (e) { award(e.detail && e.detail.kind === 'wishlist' ? 'wishlist' : 'cart'); });
  document.addEventListener('submit', function (e) { if (e.target.closest && e.target.closest('#ai-assistant')) award('chat'); }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#ai-assistant .ai-assistant-suggestions button, #ai-assistant .ai-assistant-send')) award('chat'); }, true);
  var checkMaze = function () { try { if (+(localStorage.getItem('pk-arcade-best') || 0) >= 1200) award('maze'); } catch (e) { } };
  checkMaze(); if (/^\/play/.test(path)) setInterval(checkMaze, 2000);
  refreshLevel();
})();

/* ===== Arcade hover effects =====
   lime buttons: 8-bit hop, RGB glitch on the label and a pixel burst
   other buttons: a blinking game-menu cursor appears beside them
   small icon buttons: a coin-style hop */
(function () {
  if (window.matchMedia && (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches)) return;
  var SEL = 'button, input[type="submit"], input[type="button"], a.button-1, a.button-2, a[class*="-button"], .mk-btn, .mk-nf-btn, .mk-qv-full, .header-links a.ico-wishlist, #topcartlink a.ico-cart, .header-selectors-wrapper select';
  var SKIP = '.mk-chips button, .ai-assistant-panel *, .mk-ach-toast, .mk-acc-menu *, .k-widget *, .mk-qv-back';
  var layer = document.createElement('div'); layer.className = 'mk-fx-layer'; layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  var rtl = document.documentElement.dir === 'rtl' || getComputedStyle(document.body).direction === 'rtl';
  var cursor = null, cursorFor = null;

  function kind(el) {
    if (el.dataset.mkFx) return el.dataset.mkFx;
    var s = getComputedStyle(el), m = s.backgroundColor.match(/\d+/g) || [0, 0, 0, 0];
    var r = +m[0], g = +m[1], b = +m[2], a = m.length > 3 ? +m[3] : 1;
    var txt = (el.value || el.textContent || '').trim(), w = el.getBoundingClientRect().width;
    if (el.classList.contains('mk-mode')) { el.dataset.mkFx = 's'; return 's'; }
    var k = (a !== 0 && g > 195 && r > 140 && r < 215 && b < 120) ? 'p' : (w < 60 ? 'i' : 's');
    el.dataset.mkFx = k; return k;
  }
  function burst(rc) {
    var cols = ['#b8f04a', '#ffffff', '#7c5cff', '#ffc83d'];
    for (var i = 0; i < 10; i++) {
      var p = document.createElement('i'), side = i % 4;
      var x = side === 0 ? rc.left : side === 1 ? rc.right : rc.left + Math.random() * rc.width;
      var y = side === 2 ? rc.top : side === 3 ? rc.bottom : rc.top + Math.random() * rc.height;
      var dx = side === 0 ? -1 : side === 1 ? 1 : (Math.random() - .5), dy = side === 2 ? -1 : side === 3 ? 1 : (Math.random() - .5);
      var d = 12 + Math.random() * 18, sz = Math.random() < .5 ? 4 : 6;
      p.className = 'mk-px-bit';
      p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + cols[i % 4] +
        ';--dx:' + Math.round(dx * d / 4) * 4 + 'px;--dy:' + Math.round(dy * d / 4) * 4 + 'px;animation-delay:' + (i % 3) * 40 + 'ms';
      layer.appendChild(p);
      setTimeout(p.remove.bind(p), 700);
    }
  }
  function showCursor(el) {
    hideCursor();
    var rc = el.getBoundingClientRect();
    if (rc.height < 20 || (rc.width < 40 && !el.closest('.header'))) return;
    cursor = document.createElement('span'); cursor.className = 'mk-cursor' + (rtl ? ' is-rtl' : '');
    cursor.innerHTML = '<svg viewBox="0 0 5 7" shape-rendering="crispEdges" fill="currentColor"><rect x="0" y="0" width="1" height="7"/><rect x="1" y="1" width="1" height="5"/><rect x="2" y="2" width="1" height="3"/><rect x="3" y="3" width="1" height="1"/></svg>';
    if (el.closest('.header')) {
      cursor.className += ' is-down';
      cursor.style.top = (rc.top - 9) + 'px'; cursor.style.left = (rc.left + rc.width / 2 - 5) + 'px';
    } else {
      cursor.style.top = (rc.top + rc.height / 2) + 'px';
      cursor.style.left = (rtl ? rc.right + 8 : rc.left - 18) + 'px';
    }
    layer.appendChild(cursor); cursorFor = el;
  }
  function hideCursor() { if (cursor) { cursor.remove(); cursor = null; cursorFor = null; } }

  document.addEventListener('pointerover', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.disabled || el.closest(SKIP) || el.matches(SKIP)) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;   /* moving inside the same button */
    var k = kind(el);
    var now = Date.now();
    if (now - (+el.dataset.mkFxAt || 0) < 700) return;   /* no replay while the pointer jiggles on the edge */
    el.dataset.mkFxAt = now;
    window.PixSfx && PixSfx.play('hover');
    el.classList.remove('mk-fx-p', 'mk-fx-i'); void el.offsetWidth;
    if (k === 'p') { el.classList.add('mk-fx-p'); burst(el.getBoundingClientRect()); }
    else if (k === 'i') el.classList.add('mk-fx-i');
    else showCursor(el);
  });
  document.addEventListener('pointerout', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
    if (el === cursorFor) hideCursor();
  });
  document.addEventListener('animationend', function (e) {
    if (e.animationName === 'mk-hop8' || e.animationName === 'mk-coin') e.target.classList.remove('mk-fx-p', 'mk-fx-i');
  });
  addEventListener('scroll', hideCursor, { passive: true });
})();

/* ===== Header: one account button with a dropdown, wishlist as an icon with a badge ===== */
(function () {
  var ul = document.querySelector('.header-links ul');
  if (!ul || document.querySelector('.mk-acc')) return;
  var html = document.documentElement;
  var rtl = html.dir === 'rtl' || getComputedStyle(document.body).direction === 'rtl';
  var lang = location.pathname.match(/^\/(ar|en)(\/|$)/), pre = lang ? '/' + lang[1] : '';
  var T = rtl ? {
    me: 'حسابي', guest: 'دخول', hi: 'أهلاً', player: 'لاعب', details: 'بياناتي', orders: 'طلباتي', addr: 'عناويني', wish: 'المفضلة',
    pass: 'كلمة المرور', ach: 'الإنجازات', play: 'العب واربح', out: 'تسجيل الخروج', login: 'تسجيل الدخول', reg: 'إنشاء حساب',
    guestTxt: 'سجّل الدخول لترى طلباتك ورموزك وإنجازاتك.', lvl: 'المستوى', settings: 'العملة واللغة'
  } : {
    me: 'My account', guest: 'Sign in', hi: 'Hi', player: 'Player', details: 'My details', orders: 'My orders', addr: 'Addresses', wish: 'Wishlist',
    pass: 'Password', ach: 'Achievements', play: 'Play & win', out: 'Log out', login: 'Log in', reg: 'Create account',
    guestTxt: 'Sign in to see your orders, codes and achievements.', lvl: 'Level', settings: 'Currency & language'
  };
  var I = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    pin: '<path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    cup: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
    pad: '<rect x="3" y="8" width="18" height="10" rx="4"/><path d="M8 11v4M6 13h4"/><circle cx="16" cy="12" r="1"/><circle cx="18" cy="14" r="1"/>',
    out: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>',
    inn: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 16l4-4-4-4M18 12H8"/>',
    plus: '<circle cx="10" cy="8" r="4"/><path d="M3 21c1.3-3.6 4-5.6 7-5.6 1.4 0 2.7.4 3.8 1.2M19 14v6M16 17h6"/>',
    caret: '<path d="M6 9l6 6 6-6"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>'; }
  function item(href, icon, label, cls) { return '<a role="menuitem" class="mk-acc-item' + (cls ? ' ' + cls : '') + '" href="' + href + '">' + ic(icon) + '<span>' + label + '</span></a>'; }

  var accA = ul.querySelector('.ico-account'), outA = ul.querySelector('.ico-logout');
  var loginA = ul.querySelector('.ico-login'), regA = ul.querySelector('.ico-register');
  var signed = !!accA;
  var name = ''; try { name = localStorage.getItem('mk_name') || ''; } catch (e) { }
  var initials = (name || (signed ? T.player : '?')).split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();

  var li = document.createElement('li'); li.className = 'mk-acc';
  var btnLabel = signed ? T.me : T.guest;
  var menu;
  if (signed) {
    var lv = 1; try { var g = JSON.parse(localStorage.getItem('pix-achievements') || '{}'); lv = 1 + Math.floor(Object.keys(g).length * 100 / 300); } catch (e) { }
    menu = '<div class="mk-acc-head"><span class="mk-acc-av">' + initials + '</span><span><b>' + T.hi + ', ' + (name ? name.split(' ')[0] : T.player) + '</b><small>' + T.lvl + ' ' + lv + '</small></span></div>' +
      item(accA.getAttribute('href'), 'user', T.details) +
      item(pre + '/order/history', 'box', T.orders) +
      item(pre + '/customer/addresses', 'pin', T.addr) +
      item(pre + '/wishlist', 'heart', T.wish) +
      item(pre + '/customer/changepassword', 'lock', T.pass) +
      '<button type="button" role="menuitem" class="mk-acc-item mk-acc-ach">' + ic('cup') + '<span>' + T.ach + '</span></button>' +
      item(pre + '/play', 'pad', T.play) +
      '<div class="mk-acc-sep"></div>' + item(outA.getAttribute('href'), 'out', T.out, 'is-out');
  } else {
    menu = '<p class="mk-acc-txt">' + T.guestTxt + '</p>' +
      (loginA ? '<a class="mk-acc-cta" href="' + loginA.getAttribute('href') + '">' + ic('inn') + '<span>' + T.login + '</span></a>' : '') +
      (regA ? '<a class="mk-acc-cta ghost" href="' + regA.getAttribute('href') + '">' + ic('plus') + '<span>' + T.reg + '</span></a>' : '') +
      '<div class="mk-acc-sep"></div>' + item(pre + '/wishlist', 'heart', T.wish) + item(pre + '/play', 'pad', T.play);
  }
  menu += '<div class="mk-acc-set"><small>' + T.settings + '</small><div class="mk-acc-sel"></div></div>';
  li.innerHTML = '<button type="button" class="mk-acc-btn" aria-haspopup="menu" aria-expanded="false">' +
    (signed ? '<span class="mk-acc-av sm">' + initials + '</span>' : ic('user')) + '<span class="mk-acc-lbl">' + btnLabel + '</span>' + ic('caret') + '</button>' +
    '<div class="mk-acc-menu" role="menu">' + menu + '</div>';

  [accA, outA, loginA, regA].forEach(function (a) { if (a && a.parentNode) a.parentNode.remove(); });
  var wishLi = ul.querySelector('.ico-wishlist'); wishLi = wishLi && wishLi.parentNode;
  var cartLi = ul.querySelector('#topcartlink');
  ul.insertBefore(li, cartLi || null);
  if (wishLi) ul.insertBefore(wishLi, li);

  /* wishlist: number badge instead of "(2)" */
  var wq = document.querySelector('.header-links .wishlist-qty');
  function badge() { if (!wq) return; var n = (wq.textContent.match(/\d+/) || ['0'])[0]; wq.parentNode.setAttribute('data-n', n); wq.parentNode.classList.toggle('has-n', n !== '0'); }
  badge(); if (wq) new MutationObserver(badge).observe(wq, { childList: true, characterData: true, subtree: true });

  /* currency + language inside the menu on phones (they are hidden in the bar there) */
  var sel = li.querySelector('.mk-acc-sel');
  document.querySelectorAll('.header-selectors-wrapper select').forEach(function (s) { var c = s.cloneNode(true); c.removeAttribute('id'); c.value = s.value; sel.appendChild(c); });

  var btn = li.querySelector('.mk-acc-btn'), box = li.querySelector('.mk-acc-menu'), timer;
  function open(v) { li.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', v ? 'true' : 'false'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); open(!li.classList.contains('is-open')); if (li.classList.contains('is-open')) { var f = box.querySelector('a,button'); if (f && e.detail === 0) f.focus(); } });
  li.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover)').matches) { clearTimeout(timer); open(true); } });
  li.addEventListener('mouseleave', function () { if (matchMedia('(hover: hover)').matches) timer = setTimeout(function () { open(false); }, 220); });
  document.addEventListener('click', function (e) { if (!li.contains(e.target)) open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && li.classList.contains('is-open')) { open(false); btn.focus(); } });
  var ach = li.querySelector('.mk-acc-ach');
  if (ach) ach.addEventListener('click', function () { open(false); if (window.PixAchievements) PixAchievements.open(); });
})();

/* Click blips, and the sound on/off button in the header (next to the light/dark switch) */
(function () {
  'use strict';
  if (!window.PixSfx) return;
  var CLICK = 'button, input[type="submit"], input[type="button"], a.button-1, a.button-2, .mk-btn, .mk-nf-btn, .header-links a, .header-menu .menu__link, .pk-btn';
  var OWN = '.product-box-add-to-cart-button, .add-to-cart-button, .add-to-wishlist-button, .add-to-compare-list-button, .ai-assistant-card-add, .remove-btn, .mk-mode, .mk-snd, .ai-assistant-launcher, .ai-assistant-close, .ai-assistant-send, .ai-assistant-suggestions button, .ai-nudge';
  document.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var el = e.target.closest && e.target.closest(CLICK);
    if (!el || el.disabled || el.closest(OWN)) return;
    PixSfx.play('click');
  }, true);

  var mode = document.querySelector('.mk-mode');
  if (!mode || document.querySelector('.mk-snd')) return;
  var ar = document.documentElement.dir === 'rtl';
  var T = ar ? ['تشغيل الصوت', 'كتم الصوت'] : ['Turn sound on', 'Mute sound'];
  var b = document.createElement('button'); b.type = 'button'; b.className = 'mk-snd';
  /* pixel speaker, with sound waves or a cross */
  var spk = '<rect x="1" y="4" width="2" height="3"/><rect x="3" y="3" width="1" height="5"/><rect x="4" y="2" width="1" height="7"/><rect x="5" y="1" width="1" height="9"/>';
  var on = '<g class="mk-snd-waves"><rect x="7" y="4" width="1" height="3"/><rect x="9" y="2" width="1" height="1"/><rect x="9" y="8" width="1" height="1"/><rect x="10" y="3" width="1" height="5"/></g>';
  var off = '<g class="mk-snd-x"><rect x="7" y="3" width="1" height="1"/><rect x="10" y="3" width="1" height="1"/><rect x="8" y="4" width="2" height="3"/><rect x="7" y="7" width="1" height="1"/><rect x="10" y="7" width="1" height="1"/></g>';
  b.innerHTML = '<svg viewBox="0 0 12 11" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">' + spk + on + off + '</svg>';
  var sync = function () {
    var o = PixSfx.on();
    b.classList.toggle('is-off', !o);
    b.setAttribute('aria-pressed', o ? 'true' : 'false');
    b.setAttribute('aria-label', o ? T[1] : T[0]); b.title = o ? T[1] : T[0];
  };
  sync();
  b.addEventListener('click', function () {
    PixSfx.toggle(); sync();
    b.classList.remove('mk-snd-pop'); void b.offsetWidth; b.classList.add('mk-snd-pop');
  });
  document.addEventListener('pix:sound', sync);
  mode.parentNode.insertBefore(b, mode);
})();
