/* Noppen-Sprint – Spiellogik eines Laufs */
(function (G) {
    'use strict';
    var W = G.NSW;
    var R = { on: false };
    G.NSRUN = R;
    var LANES = W.LANES;
    var GRAV = 38, JUMP = 13.2, SLIDE_T = 0.72, H_STAND = 2.3, H_SLIDE = 1.0;
    var obs = [], powers = [], coins = [];
    var cb = {};
    var nextRow = 0, nextPower = 0, lastFree = 1;

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    function clear() {
        obs.forEach(function (o) { W.freeObstacle(o.g); }); obs = [];
        powers.forEach(function (p) { W.freePower(p.g); }); powers = [];
        coins.length = 0;
    }

    /* Lauf starten. callbacks: onCoin(n), onPower(kind), onEnd(result), onStumble(), onJump(), onSlide() */
    R.start = function (callbacks) {
        clear();
        cb = callbacks || {};
        W.coins = coins;
        R.on = true; R.dead = false; R.paused = false;
        R.t = 0; R.dist = 0; R.speed = 14; R.coins = 0; R.score = 0;
        R.lane = 1; R.x = 0; R.y = 0; R.vy = 0; R.slide = 0; R.ground = true;
        R.pw = { magnet: 0, x2: 0, balloon: 0, shield: 0 };
        R.stats = { jumps: 0, slides: 0, magnetCoins: 0, balloons: 0, shieldSaves: 0, stumbles: 0, powers: 0 };
        R.deadT = 0; R.invuln = 0; R.prevLane = 1;
        nextPower = rnd(250, 400); lastFree = 1;
        addCoinLine(1, -14, 6);                 // sanfter Start: erst Taler, dann die ersten Hindernisse
        spawnRow(-50); spawnRow(-75);
        nextRow = 8;
        W.player.root.position.set(0, 0, 0);
        W.player.body.rotation.set(0, 0, 0);
        W.camMode('run');
    };
    R.stop = function () { R.on = false; clear(); };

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
    function addObstacle(type, lane, z, len) {
        len = len || (type === 'block' ? pick([2.6, 5.2, 7.8]) : type === 'wall' ? 0.8 : 0.4);
        var g = W.getObstacle(type, type === 'block' ? len : 0);
        g.position.set(LANES[lane], 0, z - len / 2);
        obs.push({ type: type, lane: lane, z: z - len / 2, len: len, g: g, gone: false });
        return len;
    }
    function addCoinLine(lane, z, n, y) { for (var i = 0; i < n; i++) coins.push({ x: LANES[lane], y: y || 1.0, z: z - i * 2.2, on: true }); }
    function addCoinArc(lane, z) {                // Bogen über eine Mauer
        for (var i = 0; i < 7; i++) { var f = i / 6; coins.push({ x: LANES[lane], y: 1.0 + Math.sin(f * Math.PI) * 2.0, z: z + 5 - f * 10, on: true }); }
    }
    function spawnRow(z) {
        var diff = Math.min(1, R.t / 100);
        if (R.pw.balloon > 1.5) {                 // im Ballon: Taler in der Luft
            [0, 1, 2].forEach(function (l) { if (Math.random() < 0.6) addCoinLine(l, z, 4, 6.6); });
            return 14;
        }
        var lanes = shuffle([0, 1, 2]);
        // die zuletzt freie Spur bevorzugt wieder mit Ausweichmöglichkeit versorgen
        var r = Math.random(), n = r < 0.42 - 0.22 * diff ? 1 : r < 0.92 ? 2 : 3;
        var maxLen = 0, types = [];
        for (var i = 0; i < n; i++) {
            var t = n === 3 ? pick(['wall', 'bar']) : pick(['wall', 'bar', 'block', 'block']);
            types.push(t);
        }
        // nie drei unpassierbare Hindernisse: bei 3 ist alles spring-/rutschbar
        for (var j = 0; j < n; j++) {
            var len = addObstacle(types[j], lanes[j], z);
            if (types[j] === 'wall' && Math.random() < 0.5) addCoinArc(lanes[j], z);
            maxLen = Math.max(maxLen, len);
        }
        if (n < 3) {
            var free = lanes[n];
            if (Math.random() < 0.75) addCoinLine(free, z + 2, 5 + Math.floor(Math.random() * 4));
            lastFree = free;
        }
        if (R.dist > nextPower && n < 3) {
            var pl = lanes[n === 2 ? 2 : 1 + Math.floor(Math.random() * 2)];
            var kind = pick(['magnet', 'x2', 'balloon', 'shield', 'magnet', 'x2']);
            var g = W.getPower(kind); g.position.set(LANES[pl], 1.3, z - 6);
            powers.push({ kind: kind, lane: pl, z: z - 6, g: g });
            nextPower = R.dist + rnd(350, 600);
        }
        return maxLen;
    }

    /* ---------- Kollision ---------- */
    function hitBox(o) {
        var x = LANES[o.lane];
        if (o.type === 'wall') return { x0: x - 1.2, x1: x + 1.2, y0: 0, y1: 1.1, z0: o.z - 0.4, z1: o.z + 0.4 };
        if (o.type === 'bar') return { x0: x - 1.25, x1: x + 1.25, y0: 1.45, y1: 2.0, z0: o.z - 0.25, z1: o.z + 0.25 };
        return { x0: x - 1.2, x1: x + 1.2, y0: 0, y1: 3.9, z0: o.z - o.len / 2, z1: o.z + o.len / 2 };
    }

    /* ---------- Schritt ---------- */
    R.step = function (dt) {
        if (!R.on || R.paused) return;
        var a = W.player;
        if (R.dead) {
            R.deadT += dt;
            W.speed = Math.max(0, W.speed - dt * 60);
            moveWorld(dt);
            W.pose(a, dt, 'fall');
            if (R.deadT > 1.3 && !R.ended) { R.ended = true; R.on = false; W.speed = 0; cb.onEnd && cb.onEnd(result()); }
            return;
        }
        R.t += dt;
        R.speed = Math.min(30, 14 + R.t * 0.16);
        W.speed = R.speed;
        R.dist += R.speed * dt;
        // Power-ups ablaufen lassen
        ['magnet', 'x2', 'balloon'].forEach(function (k) { if (R.pw[k] > 0) { R.pw[k] = Math.max(0, R.pw[k] - dt); if (k === 'balloon' && R.pw[k] === 0) { R.invuln = 1.2; R.ground = false; R.vy = 0; } } });
        if (R.invuln > 0) R.invuln -= dt;
        // Seitwärts
        var tx = LANES[R.lane];
        R.x += (tx - R.x) * (1 - Math.exp(-dt * 16));
        // Höhe
        if (R.pw.balloon > 0) {
            R.y += (6.0 - R.y) * (1 - Math.exp(-dt * 3)); R.vy = 0; R.ground = false;
        } else if (!R.ground) {
            R.vy -= GRAV * dt; R.y += R.vy * dt;
            if (R.y <= 0) { R.y = 0; R.vy = 0; R.ground = true; if (R.slideQueued) { R.slide = SLIDE_T; R.slideQueued = false; } }
        }
        if (R.slide > 0) R.slide -= dt;
        a.root.position.set(R.x, R.y, 0);
        a.shield.visible = R.pw.shield > 0;
        a.balloon.visible = R.pw.balloon > 0;
        if (a.shield.visible) a.shield.material.opacity = 0.18 + Math.sin(W.time() * 6) * 0.08;
        a.root.visible = !(R.invuln > 0 && Math.floor(R.invuln * 12) % 2);
        W.pose(a, dt, R.pw.balloon > 0 ? 'cheer' : !R.ground ? 'jump' : R.slide > 0 ? 'slide' : 'run', R.speed);
        moveWorld(dt);
        // neue Reihen
        nextRow -= R.speed * dt;
        if (nextRow <= 0) {
            var len = spawnRow(-105);
            var gapT = Math.max(0.72, 1.3 - R.t * 0.005);
            nextRow = Math.max(R.speed * gapT, len + 9);
        }
        // Kollisionen
        var top = R.y + (R.slide > 0 ? H_SLIDE : H_STAND);
        var px0 = R.x - 0.42, px1 = R.x + 0.42, pz0 = -0.35, pz1 = 0.35;
        for (var i = 0; i < obs.length; i++) {
            var o = obs[i]; if (o.gone || o.z - o.len / 2 > 1.5 || o.z + o.len / 2 < -1.5) continue;
            var b = hitBox(o);
            if (px1 > b.x0 && px0 < b.x1 && top > b.y0 && R.y < b.y1 && pz1 > b.z0 && pz0 < b.z1) {
                if (R.invuln > 0 || R.pw.balloon > 0) continue;
                var front = (b.z1 - pz0) < R.speed * dt * 2 + 0.45;
                var moving = Math.abs(R.x - LANES[R.lane]) > 0.25;
                if (!front && moving && o.type === 'block') {         // seitlich angestoßen → zurückprallen
                    R.lane = R.prevLane; R.stats.stumbles++; W.shake(0.5); cb.onStumble && cb.onStumble();
                    continue;
                }
                if (R.pw.shield > 0) {
                    R.pw.shield = 0; R.invuln = 1.0; o.gone = true; o.g.visible = false; R.stats.shieldSaves++;
                    W.burst(LANES[o.lane], 1.2, o.z, ['#a855f7', '#ffffff', '#ffd23f'], 30, 7); W.shake(0.6);
                    cb.onShield && cb.onShield();
                    continue;
                }
                die(); return;
            }
        }
        // Taler
        var mag = R.pw.magnet > 0, val = R.pw.x2 > 0 ? 2 : 1;
        for (var c = 0; c < coins.length; c++) {
            var k = coins[c]; if (!k.on) continue;
            if (mag && k.z > -26 && k.z < 1.5) { var f = 1 - Math.exp(-dt * 9); k.x += (R.x - k.x) * f; k.y += (R.y + 1.2 - k.y) * f; k.z += (0 - k.z) * f * 0.6; k.mag = true; }
            if (Math.abs(k.x - R.x) < 1.0 && Math.abs(k.z) < 0.9 && k.y > R.y - 0.4 && k.y < top + 0.4) {
                k.on = false; R.coins += val; if (k.mag) R.stats.magnetCoins++;
                W.burst(k.x, k.y, k.z, ['#ffd23f', '#fff3b0'], 5, 3);
                cb.onCoin && cb.onCoin(val);
            }
        }
        // Power-ups
        for (var p = 0; p < powers.length; p++) {
            var pw = powers[p]; if (!pw.g.visible) continue;
            pw.g.userData.cube.rotation.y += dt * 3;
            if (Math.abs(LANES[pw.lane] - R.x) < 1.1 && Math.abs(pw.z) < 1.0 && R.y < 2.4) {
                pw.g.visible = false; R.stats.powers++;
                if (pw.kind === 'shield') R.pw.shield = 1;
                else if (pw.kind === 'balloon') { R.pw.balloon = 6; R.stats.balloons++; R.slide = 0; }
                else R.pw[pw.kind] = 10;
                W.burst(LANES[pw.lane], 1.3, pw.z, ['#ffffff', '#60a5fa', '#ffd23f'], 20, 5);
                cb.onPower && cb.onPower(pw.kind);
            }
        }
        R.score = Math.floor(R.dist) + R.coins * 10;
    };
    function moveWorld(dt) {
        var dz = W.speed * dt;
        for (var i = obs.length - 1; i >= 0; i--) {
            var o = obs[i]; o.z += dz; o.g.position.z = o.z;
            if (o.z - o.len / 2 > 14) { W.freeObstacle(o.g); obs.splice(i, 1); }
        }
        for (var c = coins.length - 1; c >= 0; c--) { coins[c].z += dz; if (coins[c].z > 12) coins.splice(c, 1); }
        for (var p = powers.length - 1; p >= 0; p--) {
            var pw = powers[p]; pw.z += dz; pw.g.position.z = pw.z;
            if (pw.z > 12) { W.freePower(pw.g); powers.splice(p, 1); }
        }
    }
    function die() {
        R.dead = true; R.deadT = 0; R.ended = false;
        W.shake(1.2);
        W.burst(R.x, 1.4, -0.5, ['#ef4444', '#ffd23f', '#ffffff', '#60a5fa'], 40, 8);
        cb.onCrash && cb.onCrash();
    }
    function result() {
        return { score: R.score, dist: Math.floor(R.dist), coins: R.coins, time: R.t, stats: R.stats };
    }
    R._obs = function () { return obs; };
    R.pause = function (on) { R.paused = on; W.speed = on ? 0 : (R.on && !R.dead ? R.speed : 0); };
})(window);
