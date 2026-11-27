/* PixelRunner – Menüs, Fernbedienung, Profile, Shop, Abzeichen, Duell, Ton */
(function () {
    'use strict';
    var W = window.NSW, R = window.NSRUN;
    var app = document.getElementById('app');
    var SAVE = 'ns_save_v1';
    var screen = 'title', focused = null, backFn = null, ctx = {}, timers = [];
    var duel = null, shopTab = 'hat', lastResult = null;

    /* ================= Daten ================= */
    var SHOP = {
        hat: [['none', '🙂', 'Ohne', 0], ['cap', '🧢', 'Kappe', 0], ['hair', '💇', 'Frisur', 0], ['party', '🥳', 'Partyhut', 150], ['ears', '🐱', 'Katzenohren', 250],
            ['phones', '🎧', 'Kopfhörer', 350], ['miner', '⛑️', 'Grubenhelm', 400], ['top', '🎩', 'Zylinder', 500], ['helm', '👩‍🚀', 'Raumhelm', 900], ['crown', '👑', 'Krone', 2000]],
        face: [['smile', '🙂', 'Lächeln', 0], ['grin', '😁', 'Grinsen', 0], ['wink', '😉', 'Zwinkern', 100], ['wow', '😮', 'Staunen', 150], ['cool', '😎', 'Cool', 300], ['star', '🤩', 'Sternchen', 600]],
        shirt: [['#fb923c', '', 'Orange', 0], ['#f472b6', '', 'Pink', 0], ['#ef4444', '', 'Rot', 80], ['#22d3ee', '', 'Türkis', 100], ['#22c55e', '🟩', 'Grün', 80], ['#facc15', '🟨', 'Gelb', 80],
            ['#a855f7', '', 'Lila', 120], ['#f8fafc', '', 'Weiß', 150], ['#15151f', '', 'Schwarz', 200]],
        skin: [[0, '', 'Hell', 0], [1, '', 'Sehr hell', 0], [2, '', 'Mittel', 0], [3, '', 'Dunkel', 0]]
    };
    var TABS = [['hat', '🧢 Hüte'], ['face', '🙂 Gesichter'], ['shirt', '👕 Shirts'], ['skin', '✋ Haut']];
    var BADGES = [
        ['first', '🏁', 'Erster Lauf', function (r) { return true; }],
        ['m500', '🏃', '500 Meter', function (r) { return r.dist >= 500; }],
        ['m1000', '🚀', '1.000 Meter', function (r) { return r.dist >= 1000; }],
        ['m2500', '🌟', '2.500 Meter', function (r) { return r.dist >= 2500; }],
        ['c50', '⭐', '50 Gold in einem Lauf', function (r) { return r.coins >= 50; }],
        ['c200', '💰', '200 Gold in einem Lauf', function (r) { return r.coins >= 200; }],
        ['mine', '🔦', 'Die Mine erreicht', function (r) { return r.stats.mine > 0; }],
        ['lava', '🌋', '10 Lavalöcher übersprungen', function (r) { return (r.stats.passed.lava || 0) >= 10; }],
        ['brumm', '👾', '3 Brummklötze ausgetrickst', function (r) { return (r.stats.passed.brumm || 0) >= 3; }],
        ['bat', '🦇', '5 Fledermäuse unterquert', function (r) { return (r.stats.passed.bat || 0) >= 5; }],
        ['never', '🌙', 'Neverland erreicht', function (r) { return r.stats.zones >= 3; }],
        ['tour', '🏁', 'Die große Runde geschafft', function (r) { return r.stats.loops >= 1; }],
        ['tour3', '🌍', '3 Runden am Stück', function (r) { return r.stats.loops >= 3; }],
        ['dragon', '🐉', '10 Drachenfeuer übersprungen', function (r) { return (r.stats.passed.fire || 0) >= 10; }],
        ['jump20', '🦘', '20 Sprünge in einem Lauf', function (r) { return r.stats.jumps >= 20; }],
        ['slide15', '🏂', '15-mal gerutscht', function (r) { return r.stats.slides >= 15; }],
        ['balloon', '🎈', 'Ballonfahrt', function (r) { return r.stats.balloons > 0; }],
        ['shield', '🛡️', 'Vom Schild gerettet', function (r) { return r.stats.shieldSaves > 0; }],
        ['magnet', '🧲', 'Magnet: 30 Gold', function (r) { return r.stats.magnetCoins >= 30; }],
        ['s5000', '🏆', '5.000 Punkte', function (r) { return r.score >= 5000; }],
        ['shop', '🛍️', 'Erster Einkauf', null],
        ['duel', '👑', 'Duell gewonnen', null]
    ];
    function mkProfile(i) {
        return { name: 'Spieler ' + (i + 1), color: i ? '#f472b6' : '#22d3ee', best: 0, bestDist: 0, taler: 0, runs: 0, owned: [], badges: [],
            look: { hat: i ? 'hair' : 'miner', face: i ? 'grin' : 'smile', skin: i ? 1 : 0, shirt: i ? '#f472b6' : '#fb923c' } };
    }
    var D = migrate(load()) || { profiles: [mkProfile(0), mkProfile(1)], cur: 0, music: true, v: 2 };
    D.profiles.forEach(function (p) { if (p.owned.indexOf('hat:miner') < 0) p.owned.push('hat:miner'); });
    if (!D.musicStyle) D.musicStyle = D.music === false ? 'off' : 'chip';
    if (!D.world) D.world = 'bonbon';
    function migrate(d) {      // PixelRunner 2.0: neues Standard-Shirt, Grubenhelm geschenkt
        if (!d || d.v >= 2) return d;
        d.profiles.forEach(function (p, i) {
            if (p.look.shirt === '#22d3ee' && p.owned.indexOf('shirt:#22d3ee') < 0) p.look.shirt = i ? '#f472b6' : '#fb923c';
            if (p.owned.indexOf('hat:miner') < 0) p.owned.push('hat:miner');
        });
        d.v = 2; return d;
    }
    function load() { try { var t = localStorage.getItem(SAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
    function save() { try { localStorage.setItem(SAVE, JSON.stringify(D)); } catch (e) { } }
    function P() { return D.profiles[D.cur]; }
    function owned(p, cat, id) { var it = SHOP[cat].filter(function (x) { return x[0] === id; })[0]; return !it || it[3] === 0 || p.owned.indexOf(cat + ':' + id) >= 0; }

    /* ================= Hilfen ================= */
    function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function fit() {
        var st = document.getElementById('stage'), w = window.innerWidth, h = window.innerHeight, s = Math.min(w / 1280, h / 720);
        st.style.transform = 'translate(' + Math.round((w - 1280 * s) / 2) + 'px,' + Math.round((h - 720 * s) / 2) + 'px) scale(' + s + ')';
    }
    window.addEventListener('resize', fit); fit();

    /* ================= Ton (audio.js) ================= */
    var AU = window.NSAUDIO, muted = false;
    function sfx(k) { AU.sfx(k); }
    /* mode: 'run' (Wiese/Mine je nach Zone) | 'menu' (ruhige Titelmusik) | 'off' */
    var ZONE_MUSIC = { chip: ['meadow', 'mine', 'nebel', 'dragon'], phonk: ['phonk', 'phonkMine', 'phonkNebel', 'phonk2'] };
    function musicOn(mode) {
        if (mode === true) mode = 'run'; else if (mode === false) mode = 'menu';
        var st = D.musicStyle || 'chip';
        if (st === 'off' || mode === 'off') { AU.music(null); return; }
        if (mode === 'run') AU.music(ZONE_MUSIC[st][R.zone || 0], 1);
        else AU.music(st === 'phonk' ? 'phonkMenu' : 'title', st === 'phonk' ? 0.8 : 0.75);
    }
    var WORLDS = [['bonbon', '🍬 Bonbon-Welt', 'Bonbon-Wiese und Mine'], ['never', '🌙 Neverland', 'Nebelwald und Drachenschlucht']];
    var STYLES = [['chip', '🎵 Chiptune'], ['phonk', '🔊 Phonk'], ['off', '🔇 Musik aus']];
    function worldOf() { for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i][0] === D.world) return WORLDS[i]; return WORLDS[0]; }
    function styleOf() { for (var i = 0; i < STYLES.length; i++) if (STYLES[i][0] === (D.musicStyle || 'chip')) return STYLES[i]; return STYLES[0]; }

    var toastT = null;
    function toast(m) { var el = document.getElementById('toast'); el.innerHTML = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 2000); }
    var badgeQ = [], badgeBusy = false;
    function showBadge() {
        if (badgeBusy || !badgeQ.length) return;
        var b = badgeQ.shift(), el = document.getElementById('badge');
        badgeBusy = true;
        el.innerHTML = '<div class="bi">' + b[1] + '</div><div><div class="bk">🏅 Abzeichen!</div><div class="bn">' + esc(b[2]) + '</div><div class="bp">' + esc(b.who) + '</div></div>';
        el.classList.add('on'); sfx('badge');
        setTimeout(function () { el.classList.remove('on'); setTimeout(function () { badgeBusy = false; showBadge(); }, 400); }, 2600);
    }
    function award(p, id) {
        if (p.badges.indexOf(id) >= 0) return;
        p.badges.push(id);
        var b = BADGES.filter(function (x) { return x[0] === id; })[0].slice(); b.who = p.name;
        badgeQ.push(b); showBadge();
    }

    /* ================= Navigation ================= */
    function show(html, opts) {
        clearTimers();
        opts = opts || {};
        backFn = opts.back || null;
        app.innerHTML = '<div class="screen">' + html + '</div>';
        focused = null;
        var keep = opts.keep && app.querySelector('[data-key="' + opts.keep + '"]');
        setFocus(keep || app.querySelector('[data-auto]') || first());
    }
    function cands() { var m = app.querySelector('.modal'), list = (m || app).querySelectorAll('[data-f]'), out = []; for (var i = 0; i < list.length; i++) if (list[i].getClientRects().length) out.push(list[i]); return out; }
    function first() { return cands()[0] || null; }
    function setFocus(el) { if (focused) focused.classList.remove('f'); focused = el; if (el) el.classList.add('f'); }
    function center(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function ov(a1, a2, b1, b2) { return Math.min(a2, b2) - Math.max(a1, b1) > 6; }
    function move(dir) {
        var list = cands(); if (!list.length) return;
        if (!focused || list.indexOf(focused) < 0) { setFocus(list[0]); return; }
        var from = focused.getBoundingClientRect(), fc = center(from), best = null, bs = Infinity;
        list.forEach(function (el) {
            if (el === focused) return;
            var r = el.getBoundingClientRect(), c = center(r), p, o;
            if (dir === 'up') { if (c.y >= fc.y - 6) return; p = fc.y - c.y; o = ov(from.left, from.right, r.left, r.right) ? 0 : Math.abs(c.x - fc.x); }
            if (dir === 'down') { if (c.y <= fc.y + 6) return; p = c.y - fc.y; o = ov(from.left, from.right, r.left, r.right) ? 0 : Math.abs(c.x - fc.x); }
            if (dir === 'left') { if (c.x >= fc.x - 6) return; p = fc.x - c.x; o = ov(from.top, from.bottom, r.top, r.bottom) ? 0 : Math.abs(c.y - fc.y); }
            if (dir === 'right') { if (c.x <= fc.x + 6) return; p = c.x - fc.x; o = ov(from.top, from.bottom, r.top, r.bottom) ? 0 : Math.abs(c.y - fc.y); }
            var sc = p + o * 2.2; if (sc < bs) { bs = sc; best = el; }
        });
        if (best) { setFocus(best); sfx('move'); }
    }
    var H = {};
    function act(el) {
        if (!el) return;
        if (Date.now() < (ctx.lockUntil || 0)) return;
        if (el.classList.contains('dis')) { sfx('no'); toast(el.getAttribute('data-why') || 'Geht gerade nicht.'); return; }
        var h = H[el.getAttribute('data-a')];
        if (h) { sfx('click'); h(el.getAttribute('data-v'), el); }
    }
    function btn(label, a, v, o) {
        o = o || {};
        var key = a + (v !== undefined && v !== null ? ':' + v : '');
        return '<button class="btn ' + (o.cls || '') + (o.dis ? ' dis' : '') + '" data-f data-key="' + esc(key) + '" data-a="' + a + '"' + (v !== undefined && v !== null ? ' data-v="' + esc(v) + '"' : '') +
            (o.auto ? ' data-auto' : '') + (o.why ? ' data-why="' + esc(o.why) + '"' : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' + label + '</button>';
    }
    app.addEventListener('click', function (e) { var el = e.target.closest('[data-f]'); if (el) { setFocus(el); act(el); } });
    function runKey(k) { if (screen === 'run') { var before = R.lane; R.input(k); if ((k === 'left' || k === 'right') && R.lane !== before) sfx('lane'); return true; } return false; }
    document.addEventListener('keydown', function (e) {
        AU.unlock(); if (!started2) { started2 = true; musicOn(screen === 'run' ? 'run' : 'menu'); }
        var k = e.key, c = e.keyCode;
        var dir = (k === 'ArrowUp' || c === 38) ? 'up' : (k === 'ArrowDown' || c === 40) ? 'down' : (k === 'ArrowLeft' || c === 37) ? 'left' : (k === 'ArrowRight' || c === 39) ? 'right' : null;
        if (dir) { e.preventDefault(); if (e.repeat && screen === 'run') return; if (!(screen === 'run' && !app.querySelector('.modal') && runKey(dir))) move(dir); return; }
        if (k === 'Enter' || k === ' ' || c === 13 || c === 23) { e.preventDefault(); if (e.repeat) return; if (screen === 'run' && !app.querySelector('.modal')) { pause(); return; } act(focused); }
        else if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); window.tvBack(); }
        else if (k === 'm') toggleMute();
    }, true);
    /* Wischen (Handy/Tablet) */
    var ts = null, started2 = false;
    document.addEventListener('touchstart', function (e) { document.body.classList.add('touch'); var t = e.touches[0]; ts = { x: t.clientX, y: t.clientY }; }, { passive: true });
    document.addEventListener('touchend', function (e) {
        if (!ts || screen !== 'run') return;
        var t = e.changedTouches[0], dx = t.clientX - ts.x, dy = t.clientY - ts.y; ts = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
        runKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    }, { passive: true });
    window.tvBack = function () {
        var m = app.querySelector('.modal');
        if (m) { closeModal(); if (screen === 'run' && R.paused) resume(); return true; }
        if (screen === 'run') { pause(); return true; }
        if (backFn) { var r = backFn(); return r !== false; }
        return false;
    };
    window.tvKey = function (n) {
        if (n === 'playpause') { if (screen === 'run' && !app.querySelector('.modal')) pause(); else act(focused); return true; }
        if (n === 'menu') { toggleMute(); return true; }
        return true;
    };
    function toggleMute() { muted = !muted; AU.setMuted(muted); toast(muted ? '🔇 Ton aus' : '🔊 Ton an'); }
    var modalPrev = null;
    function modal(html) {
        closeModal(); modalPrev = focused;
        var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="card">' + html + '</div>';
        app.querySelector('.screen').appendChild(m);
        setFocus(m.querySelector('[data-auto]') || m.querySelector('[data-f]'));
    }
    function closeModal() { var m = app.querySelector('.modal'); if (m) { m.remove(); setFocus(modalPrev && modalPrev.isConnected ? modalPrev : first()); } }
    H.close = function () { closeModal(); };

    /* ================= Avatar im Hintergrund ================= */
    var idle = 'run';
    function showAvatar(p, pose, speed) {
        W.setLook(W.player, p.look);
        W.player.root.position.set(0, 0, 0); W.player.root.visible = true;
        W.player.shield.visible = false; W.player.balloon.visible = false;
        idle = pose; W.speed = speed || 0;
    }
    W.hook(function (dt) {
        if (R.on) { R.step(dt); updateHud(); return; }
        W.pose(W.player, dt, idle, W.speed || 8);
    });

    /* ================= Titel ================= */
    function logo() {
        function word(w, cls) { return '<span class="' + cls + '">' + w.split('').map(function (c) { return '<span class="lt">' + c + '</span>'; }).join('') + '</span>'; }
        return '<div class="logo">' + word('PIXEL', 'k1') + '<br>' + word('RUNNER', 'k2') + '</div>';
    }
    function title() {
        screen = 'title'; duel = null;
        W.showZone(0);
        musicOn(false);
        W.camMode('title'); showAvatar(P(), 'run', 9);
        function pbtn(i) {
            var p = D.profiles[i];
            return btn('<span style="color:' + p.color + '">' + esc(p.name) + '</span><span class="sub">🏆 ' + fmt(p.best) + ' · <i class="cn"></i> ' + fmt(p.taler) + '</span>', 'prof', i, { cls: D.cur === i ? 'on' : '', style: 'flex:1;flex-direction:column;align-items:flex-start' });
        }
        var html = '<div class="shade"></div><div class="col grow" style="width:610px;justify-content:center;gap:14px;position:relative">' +
            logo() +
            '<div class="big shadow">Die große Reise: 🌳 Wiese → ⛏️ Mine → 🌙 Neverland → 🐉 Drachenschlucht – und wieder von vorn!</div>' +
            '<div class="row">' + pbtn(0) + pbtn(1) + '</div>' +
            btn('▶ Los geht\'s!', 'play', null, { cls: 'gold', auto: true, style: 'justify-content:center;font-size:30px' }) +
            '<div class="row">' + btn('⚔️ Duell', 'duel', null, { style: 'flex:1;justify-content:center' }) + btn('🛍️ Shop', 'shop', null, { style: 'flex:1;justify-content:center' }) + btn('🏅 Abzeichen', 'badges', null, { style: 'flex:1;justify-content:center' }) + '</div>' +
            '<div class="row">' + btn(styleOf()[1], 'music', null, { style: 'flex:1.6;justify-content:center' }) + btn('❓', 'help', null, { style: 'flex:0.4;justify-content:center' }) + '</div>' +
            '</div>';
        show(html, { back: function () { return false; }, keep: ctx.keep });
        ctx.keep = null;
    }
    H.prof = function (v) { D.cur = +v; save(); ctx.keep = 'prof:' + v; title(); };
    H.music = function () {
        var i = STYLES.map(function (x) { return x[0]; }).indexOf(D.musicStyle || 'chip');
        D.musicStyle = STYLES[(i + 1) % STYLES.length][0]; save(); musicOn('menu'); ctx.keep = 'music'; title();
    };
    H.world = function () {
        var i = WORLDS.map(function (x) { return x[0]; }).indexOf(D.world);
        D.world = WORLDS[(i + 1) % WORLDS.length][0]; save(); sfx(D.world === 'never' ? 'roar' : 'zone'); ctx.keep = 'world'; title();
        toast(worldOf()[1] + ' gewählt');
    };
    H.help = function () {
        screen = 'help';
        show('<h2>So geht\'s</h2><div class="row grow" style="gap:18px;margin-top:16px">' +
            '<div class="card col grow"><h3>🎮 Fernbedienung</h3><div class="big">◀ ▶ Spur wechseln<br>▲ Springen<br>▼ Rutschen<br>(▼ in der Luft = schnell runter)<br>OK oder Zurück = Pause</div></div>' +
            '<div class="card col grow"><h3>🧱 Hindernisse</h3><div>Steinmauer, Lavaloch, Rollstein – <b>springen</b><br>Holzbalken, Fledermaus – <b>rutschen</b><br>Turm, Lore, Brummklotz – <b>Spur wechseln</b><br><span class="mute">Der Brummklotz hüpft – schau, wo er landet!<br>Die Reise: Wiese → Mine → Neverland → Drachenschlucht. Der Drache spuckt Feuer – drüberspringen!</span></div></div>' +
            '<div class="card col grow"><h3>⭐ Extras</h3><div class="big">❤️ 3 Leben pro Lauf<br>🧲 Magnet zieht Gold an<br>×2 doppeltes Gold<br>🎈 Ballon – fliegen!<br>🛡️ Schild schützt einmal</div></div>' +
            '</div><div class="row" style="justify-content:flex-end;margin-top:16px">' + btn('Verstanden', 'title', null, { cls: 'gold', auto: true }) + '</div>', { back: title });
    };
    H.title = function () { title(); };

    /* ================= Lauf ================= */
    var hud = {}, dragonSeen = false;
    H.play = function () { startRun(); };
    function startRun() {
        var p = P();
        screen = 'run'; lastResult = null; dragonSeen = false;
        W.setLook(W.player, p.look);
        var html = '<div class="hud row" style="align-items:flex-start">' +
            '<div class="box pl" style="border-left-color:' + p.color + '"><div class="k" style="color:' + p.color + '">' + esc(p.name) + '</div><div class="v" id="hScore">0</div></div>' +
            '<div class="box"><div class="k">Meter</div><div class="v" id="hDist">0 m</div></div>' +
            '<div class="box"><div class="k">Leben</div><div class="v hearts" id="hLives"></div></div>' +
            '<div class="box trip"><div class="k" id="hLoop">Reise · Runde 1</div><div class="tripbar"><span>🌳</span><span>⛏️</span><span>🌙</span><span>🐉</span><i id="hTrip"></i></div></div>' +
            '<div class="grow"></div><div id="hPow" class="row" style="gap:8px"></div>' +
            '<div class="box coinbox"><div class="v"><i class="cn"></i> <span id="hCoins">0</span></div></div></div>' +
            (p.runs < 3 ? '<div class="tut" id="tut">◀ ▶ Spur · ▲ Springen · ▼ Rutschen</div>' : '');
        show(html, { back: function () { pause(); } });
        hud = { score: document.getElementById('hScore'), dist: document.getElementById('hDist'), coins: document.getElementById('hCoins'), pow: document.getElementById('hPow'), lives: document.getElementById('hLives'), trip: document.getElementById('hTrip'), loopEl: document.getElementById('hLoop'), last: {} };
        if (p.runs < 3) later(function () { var t = document.getElementById('tut'); if (t) t.classList.add('off'); }, 7000);
        R.start({
            onCoin: function () { sfx('coin'); },
            onJump: function () { sfx('jump'); },
            onSlide: function () { sfx('slide'); },
            onStumble: function () { sfx('thud'); toast('Autsch! 🧱'); },
            onShield: function () { sfx('shield'); toast('🛡️ Schild hat dich gerettet!'); },
            onPower: function (k) { sfx(k === 'heart' ? 'heart' : 'power'); toast({ magnet: '🧲 Magnet!', x2: '×2 Doppeltes Gold!', balloon: '🎈 Ab in die Luft!', shield: '🛡️ Schild!', heart: '❤️ Extra-Leben!' }[k]); },
            onHurt: function (left) { sfx('hurt'); toast(left > 1 ? '❤️ Puh! Noch ' + left + ' Leben' : '❤️ Letztes Leben – pass auf!'); },
            onCrash: function () { sfx('crash'); musicOn('off'); },
            onZone: function (z) {
                sfx('zone'); musicOn('run');
                toast(['🌳 Zurück auf der Bonbon-Wiese!', '🔦 Ab in die Mine!', '🌙 Durchs Portal – willkommen in Neverland!', '🐉 Die Drachenschlucht! Spring übers Feuer!'][z]);
            },
            onLoop: function (n, bonus) { setTimeout(function () { sfx('record'); toast('🏁 Runde ' + n + ' geschafft! +' + bonus + ' Gold – jetzt wird es schneller!'); }, 1800); },
            onDragon: function () { if (!dragonSeen) { dragonSeen = true; sfx('roar'); } sfx('fire'); },
            onFireLand: function () { sfx('boom'); },
            onEnd: function (r) { runEnded(r); }
        });
        musicOn('run'); sfx('go');
        toast('Los! 🏃 Du hast ❤️❤️❤️');
    }
    var hudT = 0;
    function updateHud() {
        if (!hud.score) return;
        var nowH = performance.now(); if (nowH - hudT < 90) return; hudT = nowH;   // Anzeige ~10× pro Sekunde reicht
        var l = hud.last;
        if (l.s !== R.score) { l.s = R.score; hud.score.textContent = fmt(R.score); }
        var d = Math.floor(R.dist); if (l.d !== d) { l.d = d; hud.dist.textContent = fmt(d) + ' m'; }
        if (l.c !== R.coins) { l.c = R.coins; hud.coins.textContent = fmt(R.coins); }
        var tp = Math.round((R.dist % R.LOOP_LEN) / R.LOOP_LEN * 150);            // Markierung in ganzen Pixeln (Leiste 150 px)
        if (l.tp !== tp) { l.tp = tp; hud.trip.style.transform = 'translateX(' + tp + 'px)'; }
        if (l.lp !== R.loop) { l.lp = R.loop; hud.loopEl.textContent = 'Reise · Runde ' + (R.loop + 1); }
        if (l.h !== R.lives) { l.h = R.lives; var hh = ''; for (var i = 0; i < Math.max(3, R.lives); i++) hh += '<span class="' + (i < R.lives ? '' : 'lost') + '">❤️</span>'; hud.lives.innerHTML = hh; }
        var pw = R.pw, key = [pw.magnet > 0 ? Math.ceil(pw.magnet) : 0, pw.x2 > 0 ? Math.ceil(pw.x2) : 0, pw.balloon > 0 ? Math.ceil(pw.balloon) : 0, pw.shield].join(',');
        if (l.p !== key) {
            l.p = key;
            var h = '';
            if (pw.magnet > 0) h += '<div class="pw">🧲 ' + Math.ceil(pw.magnet) + '</div>';
            if (pw.x2 > 0) h += '<div class="pw">×2 ' + Math.ceil(pw.x2) + '</div>';
            if (pw.balloon > 0) h += '<div class="pw">🎈 ' + Math.ceil(pw.balloon) + '</div>';
            if (pw.shield > 0) h += '<div class="pw">🛡️</div>';
            hud.pow.innerHTML = h;
        }
    }
    function pause() {
        if (!R.on || R.dead) return;
        R.pause(true); AU.duck(true);
        modal('<h2>⏸️ Pause</h2><div class="big">' + fmt(R.score) + ' Punkte · ' + fmt(Math.floor(R.dist)) + ' m · <i class="cn"></i> ' + R.coins + '</div><div class="row">' +
            btn('▶ Weiter', 'resume', null, { cls: 'gold', auto: true, style: 'flex:1;justify-content:center' }) + btn('Aufgeben', 'giveup', null, { cls: 'danger', style: 'flex:1;justify-content:center' }) + '</div>');
    }
    function resume() { R.pause(false); AU.duck(false); }
    H.resume = function () { closeModal(); resume(); };
    H.giveup = function () {
        closeModal(); R.pause(false);
        var r = { score: R.score, dist: Math.floor(R.dist), coins: R.coins, time: R.t, stats: R.stats };
        R.stop(); W.speed = 0; AU.duck(false); musicOn('off');
        runEnded(r);
    };

    /* ================= Ende eines Laufs ================= */
    function runEnded(r) {
        var p = P();
        R.stop();
        p.runs++; p.taler += r.coins;
        var rec = r.score > p.best;
        if (rec) p.best = r.score;
        if (r.dist > p.bestDist) p.bestDist = r.dist;
        BADGES.forEach(function (b) { if (b[3] && b[3](r)) award(p, b[0]); });
        save();
        lastResult = { r: r, rec: rec };
        if (duel) return duelNext(r);
        gameOver(r, rec);
    }
    var KILL = { wall: 'Gegen die Mauer!', bar: 'Balken übersehen!', lava: 'Ins Lavaloch! 🌋', boulder: 'Rollstein erwischt!', brumm: 'Der Brummklotz! 👾', bat: 'Fledermaus! 🦇', tower: 'Gegen den Turm!', cart: 'Gegen die Lore!', fire: 'Drachenfeuer! 🔥' };
    function gameOver(r, rec) {
        screen = 'over'; ctx.lockUntil = Date.now() + 1100;
        W.camMode('over'); showAvatar(P(), rec ? 'cheer' : 'idle', 0);
        if (rec) sfx('record');
        later(function () { musicOn('menu'); }, rec ? 1600 : 900);
        var p = P();
        var html = '<div class="shade"></div><div class="col grow" style="width:600px;justify-content:center;gap:14px;position:relative">' +
            '<h1>' + (rec ? '🏆 Neuer Rekord!' : KILL[r.killer] || 'Bumm! 💥') + '</h1>' +
            '<div class="card col" style="gap:6px"><div class="stat"><span>Punkte</span><b style="font-size:40px">' + fmt(r.score) + '</b></div>' +
            '<div class="stat"><span>Strecke</span><b>' + fmt(r.dist) + ' m</b></div><div class="stat"><span>Gold</span><b class="gold">+ ' + fmt(r.coins) + ' <i class="cn"></i></b></div>' +
            '<div class="stat"><span>Rekord von ' + esc(p.name) + '</span><b>' + fmt(p.best) + '</b></div><div class="stat"><span>Gold in der Truhe</span><b>' + fmt(p.taler) + ' <i class="cn"></i></b></div></div>' +
            '<div class="row">' + btn('🔁 Nochmal', 'play', null, { cls: 'gold', auto: true, style: 'flex:1.3;justify-content:center;font-size:28px' }) + btn('🛍️ Shop', 'shop', null, { style: 'flex:1;justify-content:center' }) + btn('Menü', 'title', null, { style: 'flex:1;justify-content:center' }) + '</div></div>';
        show(html, { back: title });
    }

    /* ================= Duell ================= */
    H.duel = function () {
        duel = { round: 0, res: [null, null] };
        D.cur = 0; save();
        duelIntro(0);
    };
    function duelIntro(i) {
        screen = 'duelintro'; ctx.lockUntil = Date.now() + 1100;
        D.cur = i;
        var p = D.profiles[i];
        W.camMode('title'); showAvatar(p, 'wave', 0);
        show('<div class="shade"></div><div class="col grow" style="width:600px;justify-content:center;gap:18px;position:relative">' +
            '<span class="chip y" style="align-self:flex-start;font-size:20px">⚔️ Duell · Lauf ' + (i + 1) + ' von 2</span>' +
            '<h1 style="color:' + p.color + '">' + esc(p.name) + ' ist dran!</h1>' +
            (i === 1 ? '<div class="big shadow">' + esc(D.profiles[0].name) + ' hat <b>' + fmt(duel.res[0].score) + '</b> Punkte vorgelegt.<br>Fernbedienung weitergeben! 🎮</div>' : '<div class="big shadow">Wer mehr Punkte schafft, gewinnt.</div>') +
            btn('▶ Start', 'play', null, { cls: 'gold', auto: true, style: 'align-self:flex-start;font-size:30px;padding:14px 40px 18px' }) + '</div>', { back: function () { duel = null; title(); } });
    }
    function duelNext(r) {
        duel.res[duel.round] = r;
        duel.round++;
        if (duel.round < 2) return duelIntro(1);
        var a = duel.res[0].score, b = duel.res[1].score, win = a === b ? -1 : (a > b ? 0 : 1);
        screen = 'duelend';
        if (win >= 0) { D.cur = win; award(D.profiles[win], 'duel'); save(); }
        W.camMode('over'); showAvatar(win >= 0 ? D.profiles[win] : P(), 'cheer', 0);
        if (win >= 0) W.setLook(W.player, { hat: 'crown', face: D.profiles[win].look.face, skin: D.profiles[win].look.skin, shirt: D.profiles[win].look.shirt });
        sfx('record');
        function card(i) { var p = D.profiles[i]; return '<div class="card col grow" style="border-color:' + p.color + (win === i ? ';box-shadow:0 0 0 5px #ffd23f' : '') + '"><b style="color:' + p.color + ';font-size:26px">' + (win === i ? '👑 ' : '') + esc(p.name) + '</b><div style="font-size:42px;font-weight:700">' + fmt(duel.res[i].score) + '</div><div class="small mute">' + fmt(duel.res[i].dist) + ' m · ' + duel.res[i].coins + ' <i class="cn"></i></div></div>'; }
        show('<div class="shade"></div><div class="col grow" style="width:620px;justify-content:center;gap:16px;position:relative">' +
            '<h1>' + (win >= 0 ? esc(D.profiles[win].name) + ' gewinnt!' : 'Unentschieden!') + '</h1>' +
            '<div class="row">' + card(0) + card(1) + '</div>' +
            '<div class="row">' + btn('⚔️ Revanche', 'duel', null, { cls: 'gold', auto: true, style: 'flex:1;justify-content:center' }) + btn('Menü', 'title', null, { style: 'flex:1;justify-content:center' }) + '</div></div>', { back: title });
        duel = null;
    }

    /* ================= Shop ================= */
    H.shop = function () { shopTab = shopTab || 'hat'; shop(); };
    function shop() {
        screen = 'shop';
        var p = P();
        W.camMode('shop'); showAvatar(p, 'wave', 0);
        var tabs = '<div class="row">' + TABS.map(function (t) { return btn(t[1], 'tab', t[0], { cls: shopTab === t[0] ? 'on' : '', style: 'flex:1;justify-content:center;padding:9px 8px 12px;font-size:19px' }); }).join('') + '</div>';
        var items = SHOP[shopTab].map(function (it) {
            var id = it[0], own = owned(p, shopTab, id), on = String(p.look[shopTab]) === String(id);
            var ico = shopTab === 'skin' ? '<span class="sw" style="background:' + W.SKINS[id] + '"></span>' : shopTab === 'shirt' ? '<span class="sw" style="background:' + id + '"></span>' : '<span style="font-size:34px">' + it[1] + '</span>';
            var price = on ? '✓ an' : own ? 'anziehen' : '<i class="cn"></i> ' + fmt(it[3]);
            return btn(ico + '<span class="nm">' + it[2] + '</span><span class="sub">' + price + '</span>', 'item', id, { cls: on ? 'on' : (!own && p.taler < it[3] ? 'locked' : '') });
        }).join('');
        show('<div class="col" style="width:640px;gap:12px;height:100%">' +
            '<div class="row" style="align-items:center"><h2 class="grow">🛍️ Shop</h2><div class="card" style="padding:6px 16px 9px"><b style="color:' + p.color + '">' + esc(p.name) + '</b> · <b class="gold"><i class="cn"></i> ' + fmt(p.taler) + '</b></div></div>' +
            tabs + '<div class="shopgrid">' + items + '</div>' +
            '<div class="row" style="margin-top:auto">' + btn('▶ Laufen', 'play', null, { cls: 'gold', style: 'flex:1;justify-content:center' }) + btn('Zurück', 'title', null, { style: 'flex:1;justify-content:center' }) + '</div></div>', { back: title, keep: ctx.keep });
        ctx.keep = null;
    }
    H.tab = function (v) { shopTab = v; ctx.keep = 'tab:' + v; shop(); };
    H.item = function (v) {
        var p = P(), it = SHOP[shopTab].filter(function (x) { return String(x[0]) === String(v); })[0]; if (!it) return;
        var id = shopTab === 'skin' ? +v : v;
        if (!owned(p, shopTab, id)) {
            if (p.taler < it[3]) { sfx('no'); toast('Noch ' + fmt(it[3] - p.taler) + ' Gold sammeln <i class="cn"></i>'); return; }
            p.taler -= it[3]; p.owned.push(shopTab + ':' + id); sfx('buy'); toast(it[2] + ' gekauft! 🎉');
            award(p, 'shop');
        }
        p.look[shopTab] = id; save();
        W.setLook(W.player, p.look);
        ctx.keep = 'item:' + v; shop();
    };

    /* ================= Abzeichen ================= */
    H.badges = function () {
        screen = 'badges';
        W.camMode('title'); showAvatar(P(), 'idle', 0);
        function col(i) {
            var p = D.profiles[i];
            return '<div class="card col grow" style="gap:8px;border-color:' + p.color + '"><b style="color:' + p.color + ';font-size:24px">' + esc(p.name) + ' · ' + p.badges.length + '/' + BADGES.length + '</b><div class="bgrid">' +
                BADGES.map(function (b) { var has = p.badges.indexOf(b[0]) >= 0; return '<div class="bdg' + (has ? '' : ' no') + '"><span>' + b[1] + '</span><small>' + esc(b[2]) + '</small></div>'; }).join('') + '</div></div>';
        }
        show('<h2>🏅 Abzeichen</h2><div class="row grow" style="gap:16px;margin-top:12px">' + col(0) + col(1) + '</div><div class="row" style="justify-content:flex-end;margin-top:12px">' + btn('Zurück', 'title', null, { cls: 'gold', auto: true }) + '</div>', { back: title });
    };

    /* ================= Start ================= */
    window.nsPause = function () { if (screen === 'run' && R.on && !R.dead && !R.paused) pause(); };
    window.NSDEBUG = { D: D, H: H, R: R, W: W, save: save };
    W.init(document.getElementById('three'));
    var started = false; function go() {
        if (started) return; started = true; title();
        if (W.bench) {                                  // Messmodus: läuft unverwundbar von selbst
            AU.setMuted(true); AU.muted = false;          // Musik läuft (für die Messung), aber lautlos
            D.musicStyle = 'phonk';                          // (wird nicht gespeichert)
            setTimeout(function () { if (R.on) R.dist = Math.max(R.dist, 1340); }, 30000);   // Messung auch in Neverland
            setTimeout(function () { startRun(); W.hook(function () { if (R.on) R.invuln = 0.3; }); }, 4000);
            setTimeout(function () { if (R.on) R.dist = Math.max(R.dist, 420); }, 24000);
            setInterval(function () { console.log('AUDIO ' + AU.state()); }, 5000);
        }
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); setTimeout(go, 1500);
})();
