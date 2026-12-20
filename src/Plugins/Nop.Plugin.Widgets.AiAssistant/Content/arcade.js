/* Coin Maze: an original maze game for the store's "Play & win" page.
   The lime pixel robot collects coins and power cores while pixel bugs chase it.
   Reaching the target score asks the server for a personal one-time discount code;
   the server re-checks the score (see ArcadeService) before it creates the code. */
(function () {
  'use strict';

  var host = document.getElementById('pk-arcade');
  if (!host) return;

  // ---------- settings (the server uses the same numbers) ----------
  var TARGET = parseInt(host.dataset.target || '1200', 10);
  var PTS = { coin: 10, core: 50, zap: 100, level: 200 };
  var START_URL = host.dataset.startUrl || '/arcade/start';
  var CLAIM_URL = host.dataset.claimUrl || '/arcade/claim';
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var MAP = [
    '###################',
    '#o.......#.......o#',
    '#.##.###.#.###.##.#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.###-#-###.####',
    'XXX#.#-------#.#XXX',
    '####.#-##=##-#.####',
    '----.--#BBB#--.----',
    '####.#-#####-#.####',
    'XXX#.#-------#.#XXX',
    '####.#-#####-#.####',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#o.#.....P.....#.o#',
    '##.#.#.#####.#.#.##',
    '#....#.......#....#',
    '#.#######.#######.#',
    '#.................#',
    '###################'
  ];
  var COLS = MAP[0].length, ROWS = MAP.length, T = 24; // tile size in canvas pixels

  // ---------- text ----------
  var AR = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0 || document.documentElement.dir === 'rtl';
  var TX = AR ? {
    title: 'متاهة العملات', score: 'النقاط', best: 'الأفضل', level: 'المستوى', lives: 'المحاولات',
    goal: function (n) { return 'اجمع ' + n + ' نقطة لتربح خصم 10%'; },
    goalDone: 'وصلت للهدف!',
    intro: 'ساعد الروبوت على جمع العملات وتجنّب الحشرات. التقط النواة الخضراء لتستطيع صعقها لثوانٍ.',
    keys: 'الأسهم أو WASD للتحرك · P للإيقاف المؤقت · M لكتم الصوت · اسحب على الشاشة في الجوال',
    start: 'ابدأ اللعب', again: 'العب مرة أخرى', resume: 'متابعة', paused: 'متوقف مؤقتاً',
    over: 'انتهت اللعبة', yourScore: 'نقاطك', levelUp: 'مستوى جديد!', ready: 'استعد!',
    rewardTitle: 'ربحت خصم 10%!', rewardText: 'استخدم هذا الكود في السلة قبل الدفع. صالح لمرة واحدة لمدة 30 يوماً (حتى 10$).',
    copy: 'نسخ الكود', copied: 'تم النسخ', shop: 'تسوّق الآن', keepPlaying: 'أكمل اللعب',
    already: 'لقد ربحت هذا الكود من قبل:', checking: 'جارٍ التحقق من نتيجتك…',
    failed: 'لم نتمكن من التحقق من النتيجة. العب جولة جديدة وحاول مرة أخرى.', failedTitle: 'لم يتم التحقق من النتيجة',
    offlineTitle: 'تعذّر الاتصال بالمتجر', offline: 'نتيجتك محفوظة. تأكد من الاتصال ثم اضغط حاول مرة أخرى.', retry: 'حاول مرة أخرى',
    pts: 'نقطة'
  } : {
    title: 'Coin Maze', score: 'Score', best: 'Best', level: 'Level', lives: 'Lives',
    goal: function (n) { return 'Score ' + n + ' to win 10% off'; },
    goalDone: 'Target reached!',
    intro: 'Help the robot collect every coin and dodge the bugs. Grab a green power core to zap them for a few seconds.',
    keys: 'Arrow keys or WASD to move · P to pause · M to mute · swipe on a phone',
    start: 'Start game', again: 'Play again', resume: 'Resume', paused: 'Paused',
    over: 'Game over', yourScore: 'Your score', levelUp: 'Level up!', ready: 'Ready!',
    rewardTitle: 'You won 10% off!', rewardText: 'Enter this code in your cart before checkout. One use, valid for 30 days (up to $10 off).',
    copy: 'Copy code', copied: 'Copied', shop: 'Shop now', keepPlaying: 'Keep playing',
    already: 'You already won this code:', checking: 'Checking your score…',
    failed: 'We could not verify this score. Play a new round and try again.', failedTitle: 'Score not verified',
    offlineTitle: 'Could not reach the store', offline: 'Your score is kept. Check your connection, then press Try again.', retry: 'Try again',
    pts: 'pts'
  };
  /* 8-bit sounds and music come from the store theme (window.PixSfx); the game works silently without it */
  var sfx = function (n) { if (window.PixSfx) PixSfx.play(n); };
  var music = function (on) { if (window.PixSfx) PixSfx.music(on); };
  var fmt = function (n) { return n.toLocaleString(AR ? 'ar-EG' : 'en-US'); };

  // ---------- markup ----------
  host.classList.add('pk-arcade');
  host.innerHTML =
    '<div class="pk-hud">' +
      '<div><span>' + TX.score + '</span><strong class="pk-score">0</strong></div>' +
      '<div><span>' + TX.best + '</span><strong class="pk-best">0</strong></div>' +
      '<div><span>' + TX.level + '</span><strong class="pk-level">1</strong></div>' +
      '<div><span>' + TX.lives + '</span><strong class="pk-lives" aria-label="3"></strong></div>' +
    '</div>' +
    '<div class="pk-goal"><div class="pk-goal-bar"><i></i></div><p class="pk-goal-text">' + TX.goal(fmt(TARGET)) + '</p></div>' +
    '<div class="pk-stage">' +
      '<canvas class="pk-canvas" width="' + COLS * T + '" height="' + ROWS * T + '" tabindex="0" aria-label="' + TX.title + '"></canvas>' +
      '<div class="pk-overlay"></div>' +
    '</div>' +
    '<div class="pk-pad" aria-hidden="true">' +
      '<button type="button" data-dir="up">▲</button><button type="button" data-dir="left">◀</button>' +
      '<button type="button" data-dir="down">▼</button><button type="button" data-dir="right">▶</button>' +
    '</div>' +
    '<p class="pk-keys">' + TX.keys + '</p>';

  var canvas = host.querySelector('.pk-canvas');
  var ctx = canvas.getContext('2d');
  var overlay = host.querySelector('.pk-overlay');
  var el = {
    score: host.querySelector('.pk-score'), best: host.querySelector('.pk-best'), level: host.querySelector('.pk-level'),
    lives: host.querySelector('.pk-lives'), bar: host.querySelector('.pk-goal-bar i'), goal: host.querySelector('.pk-goal-text')
  };

  // sharp drawing on high-density screens
  (function () {
    var r = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = COLS * T * r; canvas.height = ROWS * T * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  })();

  // ---------- state ----------
  var DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  var BUG_COLORS = ['#ff6b5e', '#c084fc', '#22d3ee', '#ff9f43'];
  var grid, player, bugs, s, raf = 0, last = 0, mode = 'intro', runId = null, rewardShown = false, claimState = 'none';
  var best = +(localStorage.getItem('pk-arcade-best') || 0);
  el.best.textContent = fmt(best);

  function newGrid() {
    return MAP.map(function (row) { return row.split(''); });
  }

  function find(ch) {
    var out = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (MAP[r][c] === ch) out.push({ c: c, r: r });
    return out;
  }
  var PSTART = find('P')[0], HOUSE = find('B'), DOOR = find('=')[0];

  function countLeft() {
    var n = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c] === '.' || grid[r][c] === 'o') n++;
    return n;
  }

  function tile(c, r) {
    if (r < 0 || r >= ROWS) return '#';
    return grid[r][(c + COLS) % COLS];
  }

  function walkable(c, r, who) {
    var t = tile(c, r);
    if (t === '#' || t === 'X') return false;
    if (t === '=' || t === 'B') return who && (who.inHouse || who.mode === 'eyes');
    return true;
  }

  function makeEntity(c, r) {
    return { x: c, y: r, tx: c, ty: r, dir: null };
  }

  function resetPositions() {
    player = makeEntity(PSTART.c, PSTART.r);
    player.next = null; player.face = DIRS.left;
    bugs = BUG_COLORS.map(function (color, i) {
      var spot = i === 0 ? { c: DOOR.c, r: DOOR.r - 1 } : HOUSE[(i - 1) % HOUSE.length];
      var b = makeEntity(spot.c, spot.r);
      b.color = color; b.mode = 'chase'; b.inHouse = i !== 0; b.release = i * 2.5; b.aim = [0.9, 0.75, 0.6, 0.45][i];
      b.dir = i === 0 ? DIRS.left : DIRS.up;
      return b;
    });
    s.scared = 0; s.timer = 0; s.pauseFor = 1.4; s.banner = TX.ready;
  }

  function newGame() {
    grid = newGrid();
    s = { score: 0, lives: 3, level: 1, coins: 0, cores: 0, zaps: 0, levels: 0, scared: 0, timer: 0, pauseFor: 0, banner: '', dying: 0, flash: 0 };
    rewardShown = false; claimState = 'none';
    resetPositions();
    updateHud();
    startRun();
  }

  // ---------- server ----------
  function token() {
    var i = document.querySelector('#ai-assistant input[name="__RequestVerificationToken"]') || document.querySelector('input[name="__RequestVerificationToken"]');
    return i ? i.value : '';
  }

  function post(url, body) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'RequestVerificationToken': token() },
      body: JSON.stringify(body || {})
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  function startRun() {
    runId = null;
    var tries = 0;
    (function go() {
      post(START_URL).then(function (d) { runId = d.runId; })
        .catch(function () { if (++tries < 3) setTimeout(go, 1500 * tries); });
    })();
  }

  function claim() {
    if (claimState !== 'none') return;
    claimState = 'pending';
    mode = 'reward';
    music(false);
    showReward({ checking: true });
    post(CLAIM_URL, { runId: runId, score: s.score, coins: s.coins, cores: s.cores, zaps: s.zaps, levels: s.levels })
      .then(function (d) {
        claimState = d.success ? 'done' : 'failed';
        showReward(d.success ? d : { failed: true });
      })
      // the store did not answer: keep the score so the player can try again
      .catch(function () { claimState = 'offline'; showReward({ offline: true }); });
  }

  // ---------- input ----------
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

  function steer(name) {
    if (!player || !DIRS[name]) return;
    player.next = DIRS[name];
    // turning back is allowed at any moment
    if (player.dir && player.dir.x === -player.next.x && player.dir.y === -player.next.y && (player.x !== player.tx || player.y !== player.ty)) {
      player.tx -= player.dir.x; player.ty -= player.dir.y;
      if (player.tx < 0) player.tx += COLS; if (player.tx >= COLS) player.tx -= COLS;
      player.dir = player.next;
    }
  }

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'm' || e.key === 'M') && window.PixSfx && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { PixSfx.toggle(); return; }
    if (mode !== 'play' && mode !== 'paused') {
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === canvas && (mode === 'intro' || mode === 'over')) { e.preventDefault(); begin(); }
      return;
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); togglePause(); return; }
    var dir = KEYS[e.key];
    if (dir) { e.preventDefault(); steer(dir); }
  });

  host.querySelector('.pk-pad').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('button');
    if (b) { e.preventDefault(); steer(b.dataset.dir); }
  });

  var touch = null;
  canvas.addEventListener('touchstart', function (e) { var t = e.touches[0]; touch = { x: t.clientX, y: t.clientY }; }, { passive: true });
  canvas.addEventListener('touchmove', function (e) {
    if (!touch || mode !== 'play') return;
    var t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    e.preventDefault();
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    touch = { x: t.clientX, y: t.clientY };
  }, { passive: false });

  document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'play') togglePause(); });

  // ---------- movement ----------
  function move(ent, speed, dt, decide) {
    var budget = speed * dt, guard = 0;
    while (budget > 0 && guard++ < 6) {
      if (ent.x === ent.tx && ent.y === ent.ty) {
        if (!decide(ent)) return;
        var nx = ent.tx + ent.dir.x, ny = ent.ty + ent.dir.y;
        if (nx < 0) { ent.x = COLS; nx = COLS - 1; }          // tunnel
        else if (nx >= COLS) { ent.x = -1; nx = 0; }
        ent.tx = nx; ent.ty = ny;
      }
      var dist = Math.abs(ent.tx - ent.x) + Math.abs(ent.ty - ent.y);
      if (budget >= dist) { ent.x = ent.tx; ent.y = ent.ty; budget -= dist; }
      else {
        ent.x += Math.sign(ent.tx - ent.x) * budget;
        ent.y += Math.sign(ent.ty - ent.y) * budget;
        budget = 0;
      }
    }
  }

  function decidePlayer(p) {
    if (p.next && walkable(p.tx + p.next.x, p.ty + p.next.y, null)) p.dir = p.next;
    if (!p.dir || !walkable(p.tx + p.dir.x, p.ty + p.dir.y, null)) return false;
    p.face = p.dir;
    return true;
  }

  function decideBug(b) {
    var here = tile(b.tx, b.ty);
    if (b.mode === 'eyes' && b.tx === HOUSE[1].c && b.ty === HOUSE[1].r) { b.mode = 'chase'; b.inHouse = true; b.leaving = false; b.release = s.timer + 1.5; b.dir = null; }
    if (b.inHouse && s.timer >= b.release) b.leaving = true;
    if (b.inHouse && !b.leaving) return false; // waits in the house
    if (b.inHouse && here !== 'B' && here !== '=') { b.inHouse = false; b.leaving = false; }

    var target;
    if (b.inHouse) target = { c: DOOR.c, r: DOOR.r - 1 };
    else if (b.mode === 'eyes') target = HOUSE[1];
    else if (s.scared > 0) target = null;
    else if (Math.random() < b.aim) {
      var ahead = b.aim < 0.7 ? 3 : 0;
      target = { c: player.tx + (player.face ? player.face.x * ahead : 0), r: player.ty + (player.face ? player.face.y * ahead : 0) };
    } else target = null;

    var options = [DIRS.up, DIRS.left, DIRS.down, DIRS.right].filter(function (d) {
      if (b.dir && d.x === -b.dir.x && d.y === -b.dir.y) return false;
      return walkable(b.tx + d.x, b.ty + d.y, b);
    });
    if (!options.length) options = b.dir ? [{ x: -b.dir.x, y: -b.dir.y }] : [DIRS.up];

    if (!target) { b.dir = options[Math.floor(Math.random() * options.length)]; return true; }
    var bestD = null, bestV = Infinity;
    options.forEach(function (d) {
      var dx = b.tx + d.x - target.c, dy = b.ty + d.y - target.r, v = dx * dx + dy * dy;
      if (v < bestV) { bestV = v; bestD = d; }
    });
    b.dir = bestD;
    return true;
  }

  // ---------- game rules ----------
  function eat() {
    var c = Math.round(player.x), r = Math.round(player.y);
    if (c < 0 || c >= COLS) return;
    var t = grid[r][c];
    if (t === '.') { grid[r][c] = '-'; s.coins++; sfx('waka'); add(PTS.coin); }
    else if (t === 'o') {
      grid[r][c] = '-'; s.cores++; sfx('power'); add(PTS.core);
      s.scared = Math.max(3, 7.5 - s.level * 0.75);
      // the bugs turn around and run
      bugs.forEach(function (b) {
        if (b.mode === 'eyes' || b.inHouse || !b.dir) return;
        if (b.x !== b.tx || b.y !== b.ty) {
          var bx = b.tx - b.dir.x, by = b.ty - b.dir.y;
          if (bx < 0 || bx >= COLS) return;
          b.tx = bx; b.ty = by;
        }
        b.dir = { x: -b.dir.x, y: -b.dir.y };
      });
    }
    if (countLeft() === 0) levelUp();
  }

  function add(points) {
    s.score += points;
    if (s.score > best) { best = s.score; try { localStorage.setItem('pk-arcade-best', best); } catch (e) { /* ignore */ } }
    updateHud();
    if (s.score >= TARGET && !rewardShown) { rewardShown = true; claim(); }
  }

  function levelUp() {
    s.levels++; s.level++;
    sfx('level');
    add(PTS.level);
    grid = newGrid();
    resetPositions();
    s.banner = TX.levelUp;
    updateHud();
  }

  function hitCheck() {
    bugs.forEach(function (b) {
      if (b.mode === 'eyes' || b.inHouse) return;
      if (Math.abs(b.x - player.x) + Math.abs(b.y - player.y) > 0.75) return;
      if (s.scared > 0) { b.mode = 'eyes'; s.zaps++; s.flash = 0.25; sfx('zap'); add(PTS.zap); }
      else if (!s.dying) { s.dying = 1.2; music(false); sfx('die'); }
    });
  }

  function speeds() {
    var lv = Math.min(s.level, 6);
    return { player: 7.2, bug: 5.2 + lv * 0.35, scared: 3.6, eyes: 12 };
  }

  function update(dt) {
    if (s.flash > 0) s.flash -= dt;
    if (s.pauseFor > 0) { s.pauseFor -= dt; if (s.pauseFor <= 0) s.banner = ''; return; }
    if (s.dying) {
      s.dying -= dt;
      if (s.dying <= 0) {
        s.dying = 0; s.lives--; updateHud();
        if (s.lives <= 0) return gameOver();
        resetPositions();
        music(true);
      }
      return;
    }
    s.timer += dt;
    if (s.scared > 0) s.scared = Math.max(0, s.scared - dt);
    var sp = speeds();
    move(player, sp.player, dt, decidePlayer);
    eat();
    bugs.forEach(function (b) {
      var v = b.mode === 'eyes' ? sp.eyes : (b.inHouse && !b.leaving ? 2.5 : (s.scared > 0 ? sp.scared : sp.bug));
      if (tile(Math.round(b.x), Math.round(b.y)) === '-' && Math.round(b.y) === 9 && (Math.round(b.x) < 4 || Math.round(b.x) > 14)) v *= 0.6; // slower in the tunnel
      move(b, v, dt, decideBug);
    });
    hitCheck();
  }

  // ---------- drawing ----------
  function isWall(c, r) { var t = r < 0 || r >= ROWS ? 'X' : MAP[r][(c + COLS) % COLS]; return t === '#'; }

  function drawMaze(now) {
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(0, 0, COLS * T, ROWS * T);
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var t = MAP[r][c], x = c * T, y = r * T;
        if (t === '#') {
          ctx.fillStyle = '#161b26';
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = 'rgba(184,240,74,.55)';
          if (!isWall(c, r - 1) && r > 0) ctx.fillRect(x, y, T, 2);
          if (!isWall(c, r + 1) && r < ROWS - 1) ctx.fillRect(x, y + T - 2, T, 2);
          if (!isWall(c - 1, r) && c > 0) ctx.fillRect(x, y, 2, T);
          if (!isWall(c + 1, r) && c < COLS - 1) ctx.fillRect(x + T - 2, y, 2, T);
        } else if (t === '=') {
          ctx.fillStyle = '#ff9db0';
          ctx.fillRect(x + 2, y + T / 2 - 2, T - 4, 3);
        }
        var g = grid[r][c];
        if (g === '.') {
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(x + T / 2 - 2.5, y + T / 2 - 2.5, 5, 5);
        } else if (g === 'o') {
          var pulse = REDUCE ? 1 : 0.8 + Math.sin(now / 160) * 0.2;
          var sz = 12 * pulse;
          ctx.fillStyle = '#b8f04a';
          ctx.shadowColor = '#b8f04a'; ctx.shadowBlur = 10;
          ctx.fillRect(x + T / 2 - sz / 2, y + T / 2 - sz / 2, sz, sz);
          ctx.shadowBlur = 0;
        }
      }
    }
  }

  function drawRobot(now) {
    var x = player.x * T + T / 2, y = player.y * T + T / 2;
    var f = player.face || DIRS.left;
    var moving = player.x !== player.tx || player.y !== player.ty;
    var bob = moving && !REDUCE ? Math.sin(now / 70) * 1.2 : 0;
    if (s.dying) {
      var k = Math.max(0, s.dying / 1.2);
      ctx.globalAlpha = k;
      ctx.save(); ctx.translate(x, y); ctx.rotate((1 - k) * 6); ctx.scale(k, k); ctx.translate(-x, -y);
    }
    // antenna
    ctx.fillStyle = '#b8f04a';
    ctx.fillRect(x - 1, y - 13 + bob, 2, 4);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(x - 2.5, y - 16 + bob, 5, 4);
    // head
    ctx.fillStyle = '#b8f04a';
    roundRect(x - 9, y - 9 + bob, 18, 17, 5); ctx.fill();
    // ears
    ctx.fillRect(x - 11, y - 3 + bob, 2, 5); ctx.fillRect(x + 9, y - 3 + bob, 2, 5);
    // eyes look where it goes
    var blink = !REDUCE && (now % 3200) < 120;
    ctx.fillStyle = '#0c0e13';
    var ex = f.x * 2, ey = f.y * 2;
    ctx.fillRect(x - 5 + ex, y - 3 + ey + bob, 3, blink ? 1 : 4);
    ctx.fillRect(x + 2 + ex, y - 3 + ey + bob, 3, blink ? 1 : 4);
    ctx.fillRect(x - 3 + ex, y + 3 + ey + bob, 6, 1.5);
    if (s.dying) { ctx.restore(); ctx.globalAlpha = 1; }
  }

  function drawBug(b, now) {
    var x = b.x * T + T / 2, y = b.y * T + T / 2;
    var scared = s.scared > 0 && b.mode !== 'eyes' && !b.inHouse;
    var d = b.dir || DIRS.left;
    if (b.mode !== 'eyes') {
      var col = scared ? ((s.scared < 2 && Math.floor(now / 180) % 2) ? '#f8fafc' : '#3b5bdb') : b.color;
      ctx.fillStyle = col;
      roundRect(x - 9, y - 8, 18, 14, 6); ctx.fill();
      // legs
      var step = REDUCE ? 0 : Math.floor(now / 110) % 2;
      for (var i = 0; i < 3; i++) {
        var lx = x - 8 + i * 7;
        ctx.fillRect(lx, y + 6, 3, step === i % 2 ? 4 : 2);
      }
      // feelers
      ctx.fillRect(x - 6, y - 11, 2, 3); ctx.fillRect(x + 4, y - 11, 2, 3);
      if (scared) {
        ctx.fillStyle = '#0c0e13';
        ctx.fillRect(x - 5, y - 3, 3, 3); ctx.fillRect(x + 2, y - 3, 3, 3);
        for (var k = 0; k < 4; k++) ctx.fillRect(x - 6 + k * 3, y + 2 + (k % 2), 2, 1.5);
        return;
      }
    }
    // eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 6, y - 4, 5, 5); ctx.fillRect(x + 1, y - 4, 5, 5);
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(x - 5 + d.x * 1.5 + 1, y - 3 + d.y * 1.5 + 1, 2, 2);
    ctx.fillRect(x + 2 + d.x * 1.5 + 1, y - 3 + d.y * 1.5 + 1, 2, 2);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function draw(now) {
    drawMaze(now);
    bugs.forEach(function (b) { drawBug(b, now); });
    drawRobot(now);
    if (s.flash > 0) { ctx.fillStyle = 'rgba(184,240,74,' + (s.flash * 0.6) + ')'; ctx.fillRect(0, 0, COLS * T, ROWS * T); }
    if (s.banner) {
      ctx.fillStyle = 'rgba(12,14,19,.75)';
      ctx.fillRect(0, 11 * T - 4, COLS * T, T + 8);
      ctx.fillStyle = '#b8f04a';
      ctx.font = '600 18px "Readex Pro", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.banner, COLS * T / 2, 11 * T + T / 2);
    }
  }

  // ---------- loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (mode === 'play') update(dt);
    if (s) draw(now);
  }

  function updateHud() {
    el.score.textContent = fmt(s.score);
    el.best.textContent = fmt(best);
    el.level.textContent = fmt(s.level);
    el.lives.setAttribute('aria-label', String(s.lives));
    el.lives.innerHTML = new Array(Math.max(0, s.lives) + 1).join('<i class="pk-life"></i>');
    var pct = Math.min(100, s.score / TARGET * 100);
    el.bar.style.width = pct + '%';
    host.classList.toggle('pk-goal-reached', s.score >= TARGET);
    el.goal.textContent = s.score >= TARGET ? TX.goalDone : TX.goal(fmt(TARGET));
  }

  // ---------- overlays ----------
  function showOverlay(html) {
    overlay.innerHTML = html;
    overlay.hidden = false;
    var btn = overlay.querySelector('button');
    if (btn) setTimeout(function () { btn.focus({ preventScroll: true }); }, 30);
  }

  function hideOverlay() { overlay.hidden = true; overlay.innerHTML = ''; canvas.focus({ preventScroll: true }); }

  function intro() {
    mode = 'intro';
    showOverlay('<div class="pk-card"><h2>' + TX.title + '</h2><p>' + TX.intro + '</p>' +
      '<p class="pk-small">' + TX.goal(fmt(TARGET)) + '</p>' +
      '<button type="button" class="pk-btn" data-act="start">' + TX.start + '</button></div>');
  }

  function begin() {
    newGame();
    hideOverlay();
    mode = 'play';
    music(false); sfx('start');
    setTimeout(function () { if (mode === 'play') music(true); }, 650);
  }

  function togglePause() {
    if (mode === 'play') {
      mode = 'paused';
      music(false);
      showOverlay('<div class="pk-card"><h2>' + TX.paused + '</h2><button type="button" class="pk-btn" data-act="resume">' + TX.resume + '</button></div>');
    } else if (mode === 'paused') { hideOverlay(); mode = 'play'; last = 0; music(true); }
  }

  function gameOver() {
    mode = 'over';
    music(false); sfx('over');
    var reward = claimState === 'done' && overlay.dataset.code ? '<p class="pk-small">' + TX.already + ' <code>' + overlay.dataset.code + '</code></p>' : '';
    showOverlay('<div class="pk-card"><h2>' + TX.over + '</h2><p class="pk-big">' + fmt(s.score) + ' <small>' + TX.pts + '</small></p>' + reward +
      '<button type="button" class="pk-btn" data-act="start">' + TX.again + '</button></div>');
  }

  function showReward(d) {
    var html;
    if (d.checking) html = '<div class="pk-card"><div class="pk-spinner"></div><p>' + TX.checking + '</p></div>';
    else if (d.offline) html = '<div class="pk-card"><h2>' + TX.offlineTitle + '</h2><p>' + TX.offline + '</p><div class="pk-actions"><button type="button" class="pk-btn" data-act="retry">' + TX.retry + '</button><button type="button" class="pk-btn pk-btn-ghost" data-act="continue">' + TX.keepPlaying + '</button></div></div>';
    else if (d.failed) html = '<div class="pk-card"><h2>' + TX.failedTitle + '</h2><p>' + TX.failed + '</p><button type="button" class="pk-btn" data-act="continue">' + TX.keepPlaying + '</button></div>';
    else {
      overlay.dataset.code = d.code;
      sfx('win');
      html = '<div class="pk-card pk-win">' + (REDUCE ? '' : confetti()) +
        '<h2>' + (d.alreadyClaimed ? TX.already : TX.rewardTitle) + '</h2>' +
        '<div class="pk-code"><code>' + d.code + '</code></div>' +
        '<p class="pk-small">' + TX.rewardText + '</p>' +
        '<div class="pk-actions"><button type="button" class="pk-btn" data-act="copy">' + TX.copy + '</button>' +
        '<a class="pk-btn pk-btn-ghost" href="/game-keys">' + TX.shop + '</a>' +
        '<button type="button" class="pk-btn pk-btn-ghost" data-act="continue">' + TX.keepPlaying + '</button></div></div>';
    }
    showOverlay(html);
  }

  function confetti() {
    var bits = '', colors = ['#b8f04a', '#ffd23f', '#ff6b5e', '#22d3ee', '#c084fc'];
    for (var i = 0; i < 24; i++) {
      bits += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + colors[i % colors.length] +
        ';animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's;animation-duration:' + (1.4 + Math.random()).toFixed(2) + 's"></i>';
    }
    return '<div class="pk-confetti" aria-hidden="true">' + bits + '</div>';
  }

  overlay.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.dataset.act;
    if (act === 'start') begin();
    else if (act === 'resume') togglePause();
    else if (act === 'retry') { claimState = 'none'; claim(); }
    else if (act === 'continue') { hideOverlay(); mode = s.lives > 0 ? 'play' : 'over'; last = 0; if (mode === 'over') gameOver(); else music(true); }
    else if (act === 'copy') {
      var code = overlay.dataset.code || '';
      var done = function () { b.textContent = TX.copied; };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, done); else done();
    }
  });

  // ---------- go ----------
  grid = newGrid();
  s = { score: 0, lives: 3, level: 1, coins: 0, cores: 0, zaps: 0, levels: 0, scared: 0, timer: 0, pauseFor: 0, banner: '', dying: 0, flash: 0 };
  resetPositions();
  s.banner = '';
  updateHud();
  intro();
  raf = requestAnimationFrame(frame);
})();
