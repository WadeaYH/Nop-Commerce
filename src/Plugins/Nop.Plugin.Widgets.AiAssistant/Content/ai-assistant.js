(function () {
  'use strict';

  var root = document.getElementById('ai-assistant');
  if (!root) return;

  // The conversation is remembered in this browser for each customer (also after the browser is closed),
  // so the assistant still knows what was said when the shopper comes back later.
  var MEMORY_KEY = root.dataset.memoryKey || 'default';
  var IS_GUEST = root.dataset.guest === 'true';
  var STORAGE_KEY = 'ai-assistant-chat-' + MEMORY_KEY;
  var LAST_KEY = 'ai-assistant-last-chat';
  var OPEN_KEY = 'ai-assistant-open';
  var MAX_SENT = 40;          // messages the model sees
  var MAX_KEPT = 80;          // messages kept on screen
  var KEEP_DAYS = 30;

  var launcher = root.querySelector('.ai-assistant-launcher');
  var panel = root.querySelector('.ai-assistant-panel');
  var list = root.querySelector('.ai-assistant-messages');
  var form = root.querySelector('.ai-assistant-form');
  var input = root.querySelector('.ai-assistant-input');
  var sendBtn = root.querySelector('.ai-assistant-send');
  var suggestions = root.querySelector('.ai-assistant-suggestions');
  var optionsBtn = root.querySelector('.ai-assistant-options-btn');
  var typingTemplate = root.querySelector('.ai-assistant-typing-template');
  var tokenInput = root.querySelector('input[name="__RequestVerificationToken"]');

  var text = {
    view: root.dataset.textView,
    add: root.dataset.textAdd,
    error: root.dataset.textError,
    welcome: root.dataset.textWelcome
  };

  var history = load();
  var busy = false;

  // ---------- storage ----------
  // 8-bit sounds from the store theme (window.PixSfx); silent when the theme or sound is off
  function sfx(name) { if (window.PixSfx) window.PixSfx.play(name); }

  function read(key) {
    try {
      var data = JSON.parse(localStorage.getItem(key) || 'null');
      if (!data || !Array.isArray(data.messages)) return [];
      if (Date.now() - (data.savedAt || 0) > KEEP_DAYS * 864e5) { localStorage.removeItem(key); return []; }
      return data.messages;
    } catch (e) {
      return [];
    }
  }

  function load() {
    var messages = read(STORAGE_KEY);
    try {
      var last = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
      // a guest who just signed in or registered keeps the chat they started as a guest
      if (!messages.length && last && last.guest && last.key && last.key !== STORAGE_KEY) {
        messages = read(last.key);
        localStorage.removeItem(last.key);
      }
      // a chat from before this update (kept only for the tab)
      if (!messages.length) {
        var old = JSON.parse(sessionStorage.getItem('ai-assistant-history') || '[]');
        if (Array.isArray(old)) messages = old;
      }
      sessionStorage.removeItem('ai-assistant-history');
      localStorage.setItem(LAST_KEY, JSON.stringify({ key: STORAGE_KEY, guest: IS_GUEST }));
    } catch (e) { /* storage disabled */ }
    return messages;
  }

  function save() {
    try {
      if (!history.length) { localStorage.removeItem(STORAGE_KEY); return; }
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), messages: history.slice(-MAX_KEPT) }));
    } catch (e) { /* storage full or disabled */ }
  }

  // other tabs of the store show the same conversation
  window.addEventListener('storage', function (e) {
    if (e.key !== STORAGE_KEY || busy) return;
    history = read(STORAGE_KEY);
    renderAll();
  });

  // ---------- rendering ----------
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    return /^(https?:\/\/|\/)/i.test(url) ? url : '#';
  }

  // tiny markdown subset: **bold**, [text](url), bare links, "- " lists, line breaks
  function formatText(raw) {
    var lines = escapeHtml(raw).split(/\n/);
    var html = '';
    var inList = false;

    lines.forEach(function (line) {
      var item = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
      var content = inline(item ? item[1] : line);
      if (item) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += '<li>' + content + '</li>';
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        if (line.trim()) html += '<p>' + content + '</p>';
      }
    });
    if (inList) html += '</ul>';
    return html;
  }

  function inline(value) {
    return value
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
        return '<a href="' + safeUrl(url) + '">' + label + '</a>';
      })
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+|\/[a-z0-9][a-z0-9\-\/_.?=%]*(?:&amp;[a-z0-9\-\/_.?=%]*)*)/gi, function (m, lead, url) {
        return lead + '<a href="' + safeUrl(url.replace(/&amp;/g, '&')) + '">' + url + '</a>';
      });
  }

  function productCard(product) {
    var card = document.createElement('div');
    card.className = 'ai-assistant-card';
    card.innerHTML =
      '<a class="ai-assistant-card-img" href="' + safeUrl(product.url) + '">' +
        (product.imageUrl ? '<img src="' + escapeHtml(product.imageUrl) + '" alt="" loading="lazy">' : '') +
      '</a>' +
      '<div class="ai-assistant-card-body">' +
        '<a class="ai-assistant-card-name" href="' + safeUrl(product.url) + '">' + escapeHtml(product.name) + '</a>' +
        '<div class="ai-assistant-card-price">' +
          (product.oldPrice ? '<s>' + escapeHtml(product.oldPrice) + '</s> ' : '') +
          '<span>' + escapeHtml(product.price) + '</span>' +
        '</div>' +
        '<div class="ai-assistant-card-actions">' +
          '<a class="ai-assistant-card-view" href="' + safeUrl(product.url) + '">' + escapeHtml(text.view) + '</a>' +
          (product.addToCartUrl ? '<button type="button" class="ai-assistant-card-add">' + escapeHtml(text.add) + '</button>' : '') +
        '</div>' +
      '</div>';

    var addBtn = card.querySelector('.ai-assistant-card-add');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        addToCart(product.addToCartUrl);
      });
    }
    return card;
  }

  function renderMessage(message, animate) {
    var bubble = document.createElement('div');
    bubble.className = 'ai-assistant-msg ai-assistant-msg-' + (message.role === 'user' ? 'user' : 'bot') +
      (message.error ? ' is-error' : '') + (animate ? ' is-new' : '');

    if (message.role === 'user') {
      bubble.textContent = message.content;
      bubble.dir = 'auto';
      list.appendChild(bubble);
      return;
    }

    var products = {};
    (message.products || []).forEach(function (p) { products[p.id] = p; });

    // split the reply into text parts and [[product:ID]] cards
    var parts = String(message.content || '').split(/\[\[product:(\d+)\]\]/);
    var cards = null;
    parts.forEach(function (part, index) {
      if (index % 2 === 1) {
        var product = products[part];
        if (!product) return;
        if (!cards) {
          cards = document.createElement('div');
          cards.className = 'ai-assistant-cards';
          bubble.appendChild(cards);
        }
        cards.appendChild(productCard(product));
      } else if (part.trim()) {
        cards = null;
        var block = document.createElement('div');
        block.className = 'ai-assistant-text';
        block.dir = 'auto';
        block.innerHTML = formatText(part.trim());
        bubble.appendChild(block);
      }
    });

    list.appendChild(bubble);
    if (animate) {
      sfx('msg');
      bubble.querySelectorAll('.ai-assistant-card').forEach(function (c, i) { setTimeout(function () { sfx('card'); }, 160 + i * 130); });
    }
  }

  function renderAll() {
    list.innerHTML = '';
    renderMessage({ role: 'assistant', content: text.welcome }, false);
    history.forEach(function (m) { renderMessage(m, false); });
    showOptions(history.length === 0);
    scrollDown();
  }

  function scrollDown() {
    list.scrollTop = list.scrollHeight;
  }

  // ---------- actions ----------
  function addToCart(url) {
    if (!url) return;
    if (window.AjaxCart && typeof window.AjaxCart.addproducttocart_catalog === 'function') {
      window.AjaxCart.addproducttocart_catalog(url);
      return;
    }
    fetch(url, { method: 'POST', credentials: 'same-origin', headers: tokenHeaders() })
      .then(function (r) { return r.json(); })
      .then(function (data) { if (data && data.redirect) window.location.href = data.redirect; })
      .catch(function () { /* ignore */ });
  }

  function tokenHeaders() {
    var headers = { 'X-Requested-With': 'XMLHttpRequest' };
    if (tokenInput) headers.RequestVerificationToken = tokenInput.value;
    return headers;
  }

  // ---------- sending ----------
  function send(messageText) {
    var value = (messageText || '').trim();
    if (!value || busy) return;

    busy = true;
    sendBtn.disabled = true;
    showOptions(false);

    var userMessage = { role: 'user', content: value.slice(0, 600) };
    history.push(userMessage);
    save();
    renderMessage(userMessage, true);
    sfx('send');

    var typing = document.createElement('div');
    typing.className = 'ai-assistant-msg ai-assistant-msg-bot';
    typing.appendChild(typingTemplate.content.cloneNode(true));
    // mini pixel-game loader: a hero runs, jumps over blocks and grabs coins
    var dots = typing.querySelector('.ai-assistant-typing');
    if (dots) {
      var label = dots.getAttribute('aria-label') || '';
      dots.setAttribute('role', 'status');
      dots.innerHTML = '<span class="ai-game" aria-hidden="true" dir="ltr">' +
        '<i class="ai-game-ground"></i><i class="ai-game-coin"></i><i class="ai-game-block"></i>' +
        '<i class="ai-game-hero"></i><i class="ai-game-spark"></i></span>' +
        '<span class="ai-game-label"></span>';
      dots.querySelector('.ai-game-label').textContent = label;
    }
    list.appendChild(typing);
    scrollDown();
    // soft notes while the pixel loader runs
    var thinking = setInterval(function () { if (typing.isConnected) sfx('think'); else clearInterval(thinking); }, 340);

    var payload = {
      messages: history.slice(-MAX_SENT).map(function (m) { return { role: m.role, content: m.content }; })
    };
    var headers = tokenHeaders();
    headers['Content-Type'] = 'application/json';

    fetch(root.dataset.chatUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: headers,
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        var reply = {
          role: 'assistant',
          content: data.reply || text.error,
          products: data.products || [],
          error: !!data.error
        };
        if (!reply.error) {
          history.push(reply);
          save();
        } else {
          // keep failed turns out of the history sent to the model
          history.pop();
          save();
        }
        typing.remove();
        renderMessage(reply, true);
        (data.actions || []).forEach(function (action) {
          if (action.type === 'add_to_cart') addToCart(action.url);
        });
      })
      .catch(function () {
        history.pop();
        save();
        typing.remove();
        renderMessage({ role: 'assistant', content: text.error, error: true }, true);
      })
      .finally(function () {
        clearInterval(thinking);
        busy = false;
        sendBtn.disabled = false;
        scrollDown();
        input.focus();
      });
  }

  // ---------- open / close ----------
  function setOpen(open) {
    if (open === panel.hidden) sfx(open ? 'open' : 'close');
    panel.hidden = !open;
    root.classList.toggle('is-open', open);
    launcher.setAttribute('aria-expanded', open ? 'true' : 'false');
    try { sessionStorage.setItem(OPEN_KEY, open ? '1' : '0'); } catch (e) { /* ignore */ }
    if (open) {
      scrollDown();
      setTimeout(function () { input.focus(); }, 50);
    }
  }

  launcher.addEventListener('click', function () { setOpen(panel.hidden); });
  root.querySelector('.ai-assistant-close').addEventListener('click', function () { setOpen(false); });
  root.querySelector('.ai-assistant-reset').addEventListener('click', function () {
    if (busy) return;
    history = [];
    save();
    renderAll();
    input.focus();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) setOpen(false);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = input.value;
    input.value = '';
    send(value);
  });

  function showOptions(show) {
    suggestions.hidden = !show;
    if (optionsBtn) {
      optionsBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
      optionsBtn.classList.toggle('is-active', show);
    }
    if (show) suggestions.scrollTop = 0;
  }

  if (optionsBtn) {
    optionsBtn.addEventListener('click', function () {
      showOptions(suggestions.hidden);
      if (!suggestions.hidden) scrollDown();
    });
  }

  suggestions.addEventListener('click', function (e) {
    var button = e.target.closest('button');
    if (button) send(button.textContent.trim());
  });

  renderAll();
  if (sessionStorage.getItem(OPEN_KEY) === '1') setOpen(true);

  // Nudges: one small hint bubble that fits the page, a few seconds after it opens.
  // Once per page type per visit, five per visit at most. Add ?nudges=reset to the address to see them all again.
  (function nudges() {
    var NUDGE_KEY = 'ai-assistant-nudges';
    var html = document.documentElement;
    var rtl = html.getAttribute('dir') === 'rtl';
    var cls = html.className || '';
    if (/checkout|login|register|password/.test(cls)) return;
    var seen;
    try { if (/[?&]nudges=reset\b/.test(location.search)) sessionStorage.removeItem(NUDGE_KEY); } catch (e) { }
    try { seen = JSON.parse(sessionStorage.getItem(NUDGE_KEY) || '{}'); } catch (e) { seen = {}; }
    if ((seen.count || 0) >= 5) return;
    function pick(sel) { var el = document.querySelector(sel); return el ? el.textContent.trim() : ''; }
    var q = (new URLSearchParams(location.search).get('q') || '').trim();
    var noResults = !!document.querySelector('.search-results .no-result, .search-results .no-data');
    var product = pick('.product-name h1'), category = pick('.category-page .page-title h1');
    var page, say, ask;
    if (/home-page/.test(cls)) {
      page = 'home';
      say = rtl ? 'تبحث عن لعبة بأقل من 30$؟ أجد لك واحدة في ثوانٍ.' : 'Need a game under $30? I can find one in seconds.';
      ask = rtl ? 'اقترح لعبة بأقل من 30$' : 'Recommend a game under $30';
    } else if (/product-details/.test(cls) && product) {
      page = 'product';
      say = rtl ? 'غير متأكد أن ' + product + ' يعمل عندك؟ اسألني.' : 'Not sure ' + product + ' works for you? Ask me.';
      ask = rtl ? 'هل يعمل ' + product + ' على جهازي وفي منطقتي؟' : 'Will ' + product + ' work on my device and in my region?';
    } else if (/category-page/.test(cls) && category) {
      page = 'category';
      say = rtl ? 'محتار في ' + category + '؟ أخبرني بميزانيتك.' : 'Stuck choosing in ' + category + '? Tell me your budget.';
      ask = rtl ? 'ما الأكثر طلباً في ' + category + ' الآن؟' : "What's popular in " + category + ' right now?';
    } else if (/shopping-cart/.test(cls)) {
      page = 'cart';
      say = rtl ? 'تريد خصماً؟ أعرض لك أكواد اليوم.' : 'Want a discount? I can show you today\'s codes.';
      ask = rtl ? 'ما أكواد الخصم المتاحة؟' : 'What discount codes can I use?';
    } else if (/search-page/.test(cls) && q && noResults) {
      page = 'search';
      say = rtl ? 'لم تجد "' + q + '"؟ صف ما تريد وسأبحث لك.' : 'Couldn\'t find "' + q + '"? Describe it and I\'ll search for you.';
      ask = rtl ? 'ساعدني في إيجاد ' + q : 'Help me find ' + q;
    } else {
      page = 'other';
      say = rtl ? 'مرحباً! اسألني عن الألعاب أو البطاقات أو طلبك.' : 'Hi! Ask me about games, gift cards or your order.';
      ask = '';
    }
    if (seen[page]) return;

    var bubble = document.createElement('div');
    bubble.className = 'ai-nudge';
    bubble.setAttribute('role', 'status');
    bubble.innerHTML = '<button type="button" class="ai-nudge-text"></button><button type="button" class="ai-nudge-close" aria-label="' + (rtl ? 'إغلاق' : 'Close') + '">×</button>';
    bubble.querySelector('.ai-nudge-text').textContent = say;
    var timer, hideTimer;
    function hide() { bubble.classList.add('is-out'); setTimeout(function () { bubble.remove(); }, 260); }
    function remember() { seen[page] = 1; seen.count = (seen.count || 0) + 1; try { sessionStorage.setItem(NUDGE_KEY, JSON.stringify(seen)); } catch (e) { } }
    bubble.querySelector('.ai-nudge-close').addEventListener('click', function () { remember(); hide(); });
    bubble.querySelector('.ai-nudge-text').addEventListener('click', function () {
      hide(); setOpen(true);
      if (ask && !busy) send(ask);
    });
    launcher.addEventListener('click', function () { clearTimeout(timer); if (bubble.isConnected) hide(); });
    timer = setTimeout(function () {
      if (!panel.hidden || busy || document.hidden) return;
      remember();
      root.appendChild(bubble);
      sfx('nudge');
      root.classList.add('has-nudge');
      setTimeout(function () { root.classList.remove('has-nudge'); }, 900);
      hideTimer = setTimeout(hide, 14000);
    }, page === 'product' ? 3000 : 2000);
  })();
})();
