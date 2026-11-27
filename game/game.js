/* PixelRunner – Spiellogik eines Laufs: Spuren, Springen, Rutschen, Zonen, Hindernisse, Gegner, Gold, Extras */
(function (G) {
    'use strict';
    var W = G.NSW;
    var R = { on: false };
    G.NSRUN = R;
    var LANES = W.LANES;
    var GRAV = 37, JUMP = 15.2, SLIDE_T = 0.72, H_STAND = 2.3, H_SLIDE = 1.0;   // Sprunghöhe ≈ 3,1
    var ZONE_LEN = 450;                 // Reise: Wiese → Mine → Nebelwald → Drachenschlucht, je 450 m, dann von vorn
    var LOOP_LEN = ZONE_LEN * 4;
    R.ZONE_LEN = ZONE_LEN; R.LOOP_LEN = LOOP_LEN;
    var obs = [], powers = [], coins = [];
    var cb = {};
    var nextRow = 0, nextPower = 0;

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function zoneOf(d) { return Math.floor(Math.max(0, d) / ZONE_LEN) % 4; }
    function themeOf(zi) { return zi < 2 ? 'bonbon' : 'never'; }
    R.zoneOf = zoneOf;

    function clear() {
        obs.forEach(function (o) { W.freeObstacle(o.g); }); obs = [];
        powers.forEach(function (p) { W.freePower(p.g); }); powers = [];
        coins.length = 0;
    }

    /* Lauf starten. callbacks: onCoin, onPower, onEnd, onStumble, onJump, onSlide, onShield, onCrash, onZone */
    R.start = function (callbacks) {
        clear();
        cb = callbacks || {};
        W.coins = coins;
        R.on = true; R.dead = false; R.paused = false; R.ended = false;
        R.t = 0; R.dist = 0; R.speed = 14; R.coins = 0; R.score = 0; R.zone = 0;
        R.lane = 1; R.x = 0; R.y = 0; R.vy = 0; R.slide = 0; R.ground = true; R.slideQueued = false;
        R.pw = { magnet: 0, x2: 0, balloon: 0, shield: 0 };
        R.lives = 3; R.maxLives = 3;            // drei Leben pro Lauf
        R.dragonT = 3;
        R.stats = { jumps: 0, slides: 0, magnetCoins: 0, balloons: 0, shieldSaves: 0, stumbles: 0, powers: 0, passed: {}, mine: 0 };
        R.deadT = 0; R.invuln = 0; R.prevLane = 1;
        W.resetZone(); W.dragonOn(false);
        R.stats.zones = 1; R.stats.loops = 0; R.loop = 0;
        W.player.root.position.set(0, 0, 0);
        W.player.body.rotation.set(0, 0, 0);
        W.camMode('run');
        nextPower = rnd(250, 400);
        addCoinLine(1, -14, 6);                  // sanfter Start: erst Gold, dann die ersten Hindernisse
        spawnRow(-50); spawnRow(-75);
        nextRow = 8;
    };
    R.stop = function () { R.on = false; clear(); W.dragonOn(false); };

    /* ---------- Eingaben ---------- */
    R.input = function (k) {
        if (!R.on || R.dead || R.paused) return;
        if (k === 'left' && R.lane > 0) { R.prevLane = R.lane; R.lane--; }
        else if (k === 'right' && R.lane < 2) { R.prevLane = R.lane; R.lane++; }
        else if (k === 'up') {
            if (R.pw.balloon > 0) return;
            if (R.ground) { R.vy = JUMP; R.ground = false; R.slide = 0; R.stats.jumps++; cb.onJump && cb.onJump(); }
        } else if (k === 'down') {
            if (R.pw.balloon > 0) return;
            if (!R.ground) { R.vy = -30; R.slideQueued = true; }
            else { R.slide = SLIDE_T; R.stats.slides++; cb.onSlide && cb.onSlide(); }
        }
    };

    /* ---------- Erzeugen ---------- */
    var LEN = { wall: 0.9, bar: 0.45, lava: 2.4, boulder: 1.3, brumm: 1.6, bat: 0.6, fire: 2.2 };
    function addObstacle(type, lane, z, len, th) {
        len = len || LEN[type] || 2.6;
        var g = W.getObstacle(type, (type === 'tower' || type === 'cart') ? len : 0, th || themeOf(zoneOf(R.dist - z)));
        var o = { type: type, lane: lane, x: LANES[lane], z: z - len / 2, len: len, g: g, gone: false, passed: false, vz: 0, hop: 0, hopT: rnd(0.3, 0.9), hopFrom: lane };
        if (type === 'boulder') o.vz = 7;                 // rollt dir entgegen
        if (type === 'fire') {                            // Feuerkugel startet am Drachenmaul
            var m = W.dragonMouth();
            o.ft = 0; o.landed = false; o.from = { x: m.x - o.x, y: m.y, z: m.z - o.z };
            g.userData.ball.visible = true; g.userData.ball.position.set(o.from.x, o.from.y, o.from.z);
            g.userData.patch.scale.set(0.01, 1, 0.01); g.userData.flames.forEach(function (f) { f.visible = false; });
        }
        g.position.set(o.x, 0, o.z);
        obs.push(o);
        return len;
    }
    function addCoinLine(lane, z, n, y) { for (var i = 0; i < n; i++) coins.push({ x: LANES[lane], y: y || 1.0, z: z - i * 2.2, on: true }); }
    /* Gold-Spur in der Luft (Schlangenlinie über die Spuren) */
    var trailPh = 0;
    function airTrail(z0, z1) {
        for (var z = z0; z > z1; z -= 2.6) { trailPh += 0.32; var x = Math.sin(trailPh) * 2.6; coins.push({ x: x, y: 6.4, z: z, on: true }); }
    }
    function addCoinArc(lane, z) { for (var i = 0; i < 7; i++) { var f = i / 6; coins.push({ x: LANES[lane], y: 1.0 + Math.sin(f * Math.PI) * 2.6, z: z + 6 - f * 12, on: true }); } }
    function spawnRow(z) {
        var diff = Math.min(1, R.t / 100), zl = zoneOf(R.dist - z), zone = zl % 2, th = themeOf(zl);
        if (R.pw.balloon > 0 && R.pw.balloon * R.speed > -z + 12) {      // im Ballon: Gold in der Luft – nur, wenn es vor der Landung ankommt
            airTrail(z, z - 14);
            return 14;
        }
        if (R.pw.balloon > 0) return 10;          // kurz vor der Landung: Strecke frei lassen
        var lanes = shuffle([0, 1, 2]);
        // Gegner-Reihe (allein, damit immer ein Weg frei bleibt)
        if (R.t > 6 && Math.random() < 0.14 + 0.1 * diff) {
            var e = zone ? pick(['boulder', 'bat', 'brumm', 'bat']) : (th === 'never' ? pick(['boulder', 'brumm', 'bat']) : pick(['boulder', 'brumm', 'boulder']));
            if (e === 'bat') { var nb = 1 + Math.floor(Math.random() * 3); for (var b = 0; b < nb; b++) addObstacle('bat', lanes[b], z); if (nb < 3) addCoinLine(lanes[nb], z + 2, 5); }
            else { addObstacle(e, lanes[0], z); addCoinLine(lanes[1], z + 2, 5); }
            return e === 'brumm' ? 6 : 4;
        }
        var dodge = zone ? 'cart' : 'tower';
        var r = Math.random(), n = r < 0.42 - 0.22 * diff ? 1 : r < 0.92 ? 2 : 3;
        var jumpables = zone ? ['wall', 'bar', 'lava'] : ['wall', 'bar'];
        var maxLen = 0;
        for (var j = 0; j < n; j++) {
            var t = n === 3 ? pick(jumpables) : pick(jumpables.concat([dodge, dodge]));
            var len = t === 'tower' ? pick([2.6, 5.2, 7.8]) : t === 'cart' ? pick([2.6, 5.2]) : 0;
            len = addObstacle(t, lanes[j], z, len);
            if ((t === 'wall' || t === 'lava') && Math.random() < 0.5) addCoinArc(lanes[j], z);
            maxLen = Math.max(maxLen, len);
        }
        if (n < 3 && Math.random() < 0.75) addCoinLine(lanes[n], z + 2, 5 + Math.floor(Math.random() * 4));
        if (R.dist > nextPower && n < 3) {
            var pl = lanes[n];
            var kind = R.lives < 3 && Math.random() < 0.4 ? 'heart' : pick(['magnet', 'x2', 'balloon', 'shield', 'magnet', 'x2']);
            var g = W.getPower(kind); g.position.set(LANES[pl], 1.3, z - 7);
            powers.push({ kind: kind, lane: pl, z: z - 7, g: g });
            nextPower = R.dist + rnd(350, 600);
        }
        return maxLen;
    }

    /* ---------- Kollision ---------- */
    function hitBox(o) {
        var x = o.x, hz = o.len / 2;
        switch (o.type) {
            case 'wall': return { x0: x - 1.2, x1: x + 1.2, y0: 0, y1: 1.15, z0: o.z - hz, z1: o.z + hz };
            case 'bar': return { x0: x - 1.3, x1: x + 1.3, y0: 1.45, y1: 2.05, z0: o.z - 0.25, z1: o.z + 0.25 };
            case 'lava': return { x0: x - 1.1, x1: x + 1.1, y0: -1, y1: 0.3, z0: o.z - 1.05, z1: o.z + 1.05 };
            case 'fire': return o.landed ? { x0: x - 1.1, x1: x + 1.1, y0: -1, y1: 0.4, z0: o.z - 1.0, z1: o.z + 1.0 } : null;
            case 'boulder': return { x0: x - 0.65, x1: x + 0.65, y0: 0, y1: 1.3, z0: o.z - 0.65, z1: o.z + 0.65 };
            case 'brumm': return { x0: x - 0.8, x1: x + 0.8, y0: o.hop, y1: o.hop + 1.95, z0: o.z - 0.8, z1: o.z + 0.8 };
            case 'bat': return { x0: x - 0.9, x1: x + 0.9, y0: 1.5, y1: 2.25, z0: o.z - 0.4, z1: o.z + 0.4 };
            default: return { x0: x - 1.2, x1: x + 1.2, y0: 0, y1: o.type === 'cart' ? 2.1 : 3.9, z0: o.z - hz, z1: o.z + hz };
        }
    }
    var DODGE = { tower: 1, cart: 1, brumm: 1 };

    /* ---------- Schritt ---------- */
    R.step = function (dt) {
        if (!R.on || R.paused) return;
        var a = W.player, now = W.time();
        if (R.dead) {
            R.deadT += dt;
            W.speed = Math.max(0, W.speed - dt * 60);
            moveWorld(dt, now);
            W.pose(a, dt, 'fall');
            if (R.deadT > 1.3 && !R.ended) { R.ended = true; R.on = false; W.speed = 0; cb.onEnd && cb.onEnd(result()); }
            return;
        }
        R.t += dt;
        R.speed = Math.min(30 + Math.min(6, R.loop * 2), 14 + R.t * 0.16);   // jede Runde etwas schneller
        W.speed = R.speed;
        R.dist += R.speed * dt;
        // Zonen
        var z = zoneOf(R.dist), nb = (Math.floor(R.dist / ZONE_LEN) + 1) * ZONE_LEN;
        W.setZoneAhead(zoneOf(R.dist + 240), nb - R.dist);   // Kulissen + Portal-Tor entstehen am fernen Ende
        if (z !== R.zone) {
            R.zone = z; W.setZone(z); R.stats.zones++;
            if (z === 1) R.stats.mine++;
            W.dragonOn(z === 3); R.dragonT = 2.5;
            var lp = Math.floor(R.dist / LOOP_LEN);
            if (lp > R.loop) {                                 // eine ganze Runde geschafft
                R.loop = lp; R.stats.loops = lp;
                var bonus = 50 * lp; R.coins += bonus;
                cb.onLoop && cb.onLoop(lp, bonus);
            }
            cb.onZone && cb.onZone(z);
        }
        // Extras ablaufen lassen
        ['magnet', 'x2', 'balloon'].forEach(function (k) { if (R.pw[k] > 0) { R.pw[k] = Math.max(0, R.pw[k] - dt); if (k === 'balloon' && R.pw[k] === 0) { R.invuln = 1.2; R.ground = false; R.vy = 0; } } });
        if (R.invuln > 0) R.invuln -= dt;
        R.x += (LANES[R.lane] - R.x) * (1 - Math.exp(-dt * 16));
        if (R.pw.balloon > 0) { R.y += (6.0 - R.y) * (1 - Math.exp(-dt * 3)); R.vy = 0; R.ground = false; }
        else if (!R.ground) {
            R.vy -= GRAV * dt; R.y += R.vy * dt;
            if (R.y <= 0) { R.y = 0; R.vy = 0; R.ground = true; if (R.slideQueued) { R.slide = SLIDE_T; R.slideQueued = false; } }
        }
        if (R.slide > 0) R.slide -= dt;
        a.root.position.set(R.x, R.y, 0);
        a.shield.visible = R.pw.shield > 0;
        a.balloon.visible = R.pw.balloon > 0;
        if (a.shield.visible) a.shield.material.opacity = 0.18 + Math.sin(now * 6) * 0.08;
        a.root.visible = !(R.invuln > 0 && Math.floor(R.invuln * 12) % 2);
        W.pose(a, dt, R.pw.balloon > 0 ? 'cheer' : !R.ground ? 'jump' : R.slide > 0 ? 'slide' : 'run', R.speed);
        moveWorld(dt, now);
        if (R.zone === 3 && R.pw.balloon <= 0) {
            R.dragonT -= dt;
            if (R.dragonT <= 0) { R.dragonT = rnd(1.9, 3.2) - Math.min(0.6, R.t * 0.004); dragonAttack(); }
        }
        nextRow -= R.speed * dt;
        if (nextRow <= 0) {
            var len = spawnRow(-105);
            nextRow = Math.max(R.speed * Math.max(0.72, 1.3 - R.t * 0.005), len + 9);
        }
        // Kollisionen
        var top = R.y + (R.slide > 0 ? H_SLIDE : H_STAND);
        var px0 = R.x - 0.42, px1 = R.x + 0.42, pz0 = -0.35, pz1 = 0.35;
        for (var i = 0; i < obs.length; i++) {
            var o = obs[i]; if (o.gone) continue;
            var b = hitBox(o);
            if (!b || b.z0 > 1.5 || b.z1 < -1.5) continue;
            if (px1 > b.x0 && px0 < b.x1 && top > b.y0 && R.y < b.y1 && pz1 > b.z0 && pz0 < b.z1) {
                if (R.invuln > 0 || R.pw.balloon > 0) continue;
                var front = (b.z1 - pz0) < (R.speed + o.vz) * dt * 2 + 0.45;
                var moving = Math.abs(R.x - LANES[R.lane]) > 0.25;
                if (!front && moving && DODGE[o.type]) {         // seitlich angestoßen → zurückprallen
                    R.lane = R.prevLane; R.stats.stumbles++; W.shake(0.5); cb.onStumble && cb.onStumble();
                    continue;
                }
                if (R.pw.shield > 0) {
                    R.pw.shield = 0; R.invuln = 1.0; o.gone = true; o.g.visible = false; R.stats.shieldSaves++;
                    W.burst(o.x, 1.2, o.z, ['#a855f7', '#ffffff', '#ffd23f'], 30, 7); W.shake(0.6);
                    cb.onShield && cb.onShield();
                    continue;
                }
                if (R.lives > 1) {                                   // Extra-Leben verbrauchen und weiterlaufen
                    R.lives--; R.invuln = 2.2; o.gone = true; o.g.visible = false; R.stats.livesLost = (R.stats.livesLost || 0) + 1;
                    R.t = Math.max(0, R.t - 10);                      // nach dem Treffer etwas langsamer
                    R.slide = 0; if (R.y > 0) { R.vy = Math.max(R.vy, 4); }
                    W.burst(R.x, 1.4, -0.3, ['#ff6b8b', '#ffffff', '#ffd23f'], 30, 6); W.shake(0.9);
                    cb.onHurt && cb.onHurt(R.lives, o.type);
                    continue;
                }
                die(o.type); return;
            }
        }
        // Gold
        var mag = R.pw.magnet > 0 || R.pw.balloon > 0, val = R.pw.x2 > 0 ? 2 : 1;
        for (var c = 0; c < coins.length; c++) {
            var k = coins[c]; if (!k.on) continue;
            if (mag && k.z > -26 && k.z < 1.5) { var f = 1 - Math.exp(-dt * 9); k.x += (R.x - k.x) * f; k.y += (R.y + 1.2 - k.y) * f; k.z += (0 - k.z) * f * 0.6; k.mag = true; }
            if (Math.abs(k.x - R.x) < 1.0 && Math.abs(k.z) < 0.9 && k.y > R.y - 0.4 && k.y < top + 0.4) {
                k.on = false; R.coins += val; if (k.mag) R.stats.magnetCoins++;
                W.burst(k.x, k.y, k.z, ['#ffd23f', '#fff3b0'], 5, 3);
                cb.onCoin && cb.onCoin(val);
            }
        }
        // Extras einsammeln
        for (var p = 0; p < powers.length; p++) {
            var pw = powers[p]; if (!pw.g.visible) continue;
            pw.g.userData.cube.rotation.y += dt * 3;
            if (Math.abs(LANES[pw.lane] - R.x) < 1.1 && Math.abs(pw.z) < 1.0 && R.y < 2.4) {
                pw.g.visible = false; R.stats.powers++;
                if (pw.kind === 'shield') R.pw.shield = 1;
                else if (pw.kind === 'heart') R.lives = Math.min(R.maxLives, R.lives + 1);
                else if (pw.kind === 'balloon') {
                    R.pw.balloon = 7; R.stats.balloons++; R.slide = 0;
                    airTrail(-12, -Math.min(100, R.speed * 6.2));      // Gold sofort vor dir in der Luft
                }
                else R.pw[pw.kind] = 10;
                W.burst(LANES[pw.lane], 1.3, pw.z, ['#ffffff', '#60a5fa', '#ffd23f'], 20, 5);
                cb.onPower && cb.onPower(pw.kind);
            }
        }
        R.score = Math.floor(R.dist) + R.coins * 10;
    };
    function moveWorld(dt, now) {
        var dz = W.speed * dt;
        for (var i = obs.length - 1; i >= 0; i--) {
            var o = obs[i];
            o.z += dz + (R.dead ? 0 : o.vz * dt);
            if (o.type === 'brumm' && !o.gone) {                     // hüpft nur in der Ferne die Spur
                o.hopT -= dt;
                if (o.hopT <= 0) {
                    o.hopT = 0.9;
                    if (o.z < -24) { o.hopFrom = o.lane; o.lane = o.lane === 1 ? pick([0, 2]) : 1; }
                    o.hopPh = 0;
                }
                o.hopPh = Math.min(1, (o.hopPh || 0) + dt / 0.55);
                o.hop = Math.sin(o.hopPh * Math.PI) * (o.z < -24 ? 1.6 : 0.5);
                o.x += (LANES[o.lane] - o.x) * (1 - Math.exp(-dt * 8));
                if (o.g.userData.body) o.g.userData.body.position.y = o.hop;
            }
            if (o.type === 'fire' && !o.landed) {
                o.ft += dt / 0.85;
                var f = Math.min(1, o.ft), ball = o.g.userData.ball;
                ball.position.set(o.from.x * (1 - f), o.from.y * (1 - f) + 0.6 * f + Math.sin(f * Math.PI) * 2.5, o.from.z * (1 - f));
                if (f >= 1) {
                    o.landed = true; ball.visible = false; o.g.userData.flames.forEach(function (fl) { fl.visible = true; });
                    W.burst(o.x, 0.6, o.z, ['#ff2fa0', '#ffb703', '#ff8a3d'], 18, 5); W.shake(0.25);
                    cb.onFireLand && cb.onFireLand();
                }
            }
            if (o.type === 'fire' && o.landed) { var pt = o.g.userData.patch.scale; if (pt.x < 1) { pt.x = Math.min(1, pt.x + dt * 6); pt.z = pt.x; } }
            o.g.position.set(o.x, 0, o.z);
            if (o.g.userData.anim) o.g.userData.anim(dt, now);
            if (!o.passed && o.z - o.len / 2 > 1 && !R.dead) { o.passed = true; R.stats.passed[o.type] = (R.stats.passed[o.type] || 0) + 1; }
            if (o.z - o.len / 2 > 14) { W.freeObstacle(o.g); obs.splice(i, 1); }
        }
        for (var c = coins.length - 1; c >= 0; c--) { coins[c].z += dz; if (coins[c].z > 12) coins.splice(c, 1); }
        for (var p = powers.length - 1; p >= 0; p--) {
            var pw = powers[p]; pw.z += dz; pw.g.position.z = pw.z;
            if (pw.z > 12) { W.freePower(pw.g); powers.splice(p, 1); }
        }
    }
    function dragonAttack() {
        var zt = -64, free = [0, 1, 2].filter(function (l) {
            return !obs.some(function (o) { return !o.gone && o.lane === l && o.z + o.len / 2 > zt - 6 && o.z - o.len / 2 < zt + 6; });
        });
        if (!free.length) return;
        var lane = free.indexOf(R.lane) >= 0 && Math.random() < 0.6 ? R.lane : pick(free);   // zielt gern auf deine Spur
        addObstacle('fire', lane, zt + 1.1, 0, 'never');
        W.dragonSpit(lane);
        cb.onDragon && cb.onDragon();
    }
    function die(type) {
        R.dead = true; R.deadT = 0; R.ended = false; R.killer = type;
        W.shake(1.2);
        W.burst(R.x, 1.4, -0.5, type === 'lava' ? ['#ff5a1f', '#ffb31a', '#fff1a8'] : ['#ef4444', '#ffd23f', '#ffffff', '#60a5fa'], 40, 8);
        cb.onCrash && cb.onCrash(type);
    }
    function result() {
        return { score: R.score, dist: Math.floor(R.dist), coins: R.coins, time: R.t, stats: R.stats, killer: R.killer };
    }
    R.result = result;
    R._obs = function () { return obs; };
    R.pause = function (on) { R.paused = on; W.speed = on ? 0 : (R.on && !R.dead ? R.speed : 0); };
})(window);
