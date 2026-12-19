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
          fly(img, pair[1]);
        }
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  // cart page: slide a row out before the store removes it; bump changed quantities
  document.addEventListener('click', function (e) {
    var rm = e.target.closest && e.target.closest('.cart .remove-btn, .wishlist-content .remove-btn');
    if (!rm || reduce || rm.dataset.mkGo) return;
    var row = rm.closest('tr');
    if (!row) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    row.classList.add('mk-removing');
    setTimeout(function () { rm.dataset.mkGo = '1'; rm.click(); }, 280);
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
