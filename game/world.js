/* Noppen-Sprint – 3D-Welt (three.js r149)
   Drei-Spuren-Noppenbahn, Klötzchen-Stadt am Rand, Block-Avatar, Hindernisse, Taler, Effekte. */
(function (G) {
    'use strict';
    var T = G.THREE;
    var W = { ok: false, speed: 0, coins: [], LANES: [-2.6, 0, 2.6] };
    G.NSW = W;
    if (!T) return;

    var TV = /AFT|Android/i.test(navigator.userAgent);
    W.TV = TV;
    var SW = 1280, SH = 720;
    var renderer, scene, camera, canvas, hemi, sun;
    var geo = {}, studCanvas = null, studCache = {}, winTex = null;
    var trackTex = null, groundTex = null, scenery = [], clouds = null, coinMesh = null, burst = null;
    var hooks = [], last = 0, time = 0;
    var camMode = 'title', shake = 0, snap = true;
    var cam = { x: 3, y: 3, z: -7, lx: 0, ly: 1.5, lz: 0, off: 0 };
    var pools = {};

    function col(h) { return new T.Color(h); }
    function lerp(a, b, k) { return a + (b - a) * k; }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function lam(c, e) { var m = new T.MeshLambertMaterial({ color: c }); if (e) { m.emissive = col(e); m.emissiveIntensity = 0.5; } return m; }
    function box(g, w, h, d, x, y, z, m) { var b = new T.Mesh(geo.box, m); b.scale.set(w, h, d); b.position.set(x, y, z); g.add(b); return b; }
    W.hook = function (fn) { hooks.push(fn); };
    var BRIGHT = [0xff6b6b, 0xffd23f, 0x4ade80, 0x60a5fa, 0xc084fc, 0xf472b6, 0xfb923c, 0x2dd4bf];
    var GREENS = [0x22c55e, 0x16a34a, 0x4ade80];

    /* ---------- Texturen ---------- */
    function studTex(rx, rz) {
        if (!studCanvas) {
            var c = document.createElement('canvas'); c.width = c.height = 64;
            var g = c.getContext('2d');
            g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 64, 64);
            g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 62, 64, 2); g.fillRect(62, 0, 2, 64);
            g.beginPath(); g.arc(34, 35, 18, 0, Math.PI * 2); g.fillStyle = '#bdbdbd'; g.fill();
            var gr = g.createRadialGradient(26, 26, 2, 32, 32, 19); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dcdcdc');
            g.beginPath(); g.arc(32, 32, 17, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
            studCanvas = c;
        }
        var key = rx + 'x' + rz;
        if (!studCache[key]) { var t = new T.CanvasTexture(studCanvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, rz); studCache[key] = t; }
        return studCache[key];
    }
    function studMat(color, rx, rz) { return new T.MeshLambertMaterial({ color: color, map: studTex(rx, rz || rx) }); }
    function plate(g, w, h, d, x, y, z, color) {
        var side = lam(color), top = studMat(color, Math.max(1, Math.round(w)), Math.max(1, Math.round(d)));
        var m = new T.Mesh(geo.box, [side, side, top, side, side, side]); m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m); return m;
    }
    function windowsTex() {
        var c = document.createElement('canvas'); c.width = 64; c.height = 64;
        var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
        for (var y = 0; y < 2; y++) for (var x = 0; x < 2; x++) {
            g.fillStyle = '#1e3a5f'; g.fillRect(7 + x * 30, 9 + y * 30, 20, 20);
            g.fillStyle = '#7dd3fc'; g.fillRect(9 + x * 30, 11 + y * 30, 16, 16);
            g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(11 + x * 30, 13 + y * 30, 5, 5);
        }
        var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    }
    function trackCanvas() {
        var c = document.createElement('canvas'); c.width = 384; c.height = 128;
        var g = c.getContext('2d'), cols = ['#ff7a7a', '#ffd84d', '#5fb0ff'], dark = ['#e05252', '#e6b520', '#3b8fe0'];
        for (var i = 0; i < 3; i++) {
            g.fillStyle = cols[i]; g.fillRect(i * 128, 0, 128, 128);
            for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) {
                var cx = i * 128 + 21.3 + a * 42.7, cy = 21.3 + b * 42.7;
                g.beginPath(); g.arc(cx + 2, cy + 3, 14, 0, 7); g.fillStyle = dark[i]; g.fill();
                g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fillStyle = cols[i]; g.fill();
                g.beginPath(); g.arc(cx - 4, cy - 4, 5, 0, 7); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill();
            }
        }
        g.fillStyle = 'rgba(20,20,35,.6)'; g.fillRect(125, 0, 6, 128); g.fillRect(253, 0, 6, 128);
        return c;
    }
    /* Gesicht 64×64 auf Hautfarbe */
    function faceCanvas(kind, bg) {
        var c = document.createElement('canvas'); c.width = c.height = 64;
        var g = c.getContext('2d');
        g.fillStyle = bg; g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#1f1f1f'; g.strokeStyle = '#1f1f1f'; g.lineCap = 'round';
        if (kind === 'cool') {
            g.fillRect(12, 20, 40, 5); g.fillRect(13, 22, 16, 11); g.fillRect(35, 22, 16, 11);
            g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(16, 24, 5, 3); g.fillRect(38, 24, 5, 3);
            g.lineWidth = 4; g.beginPath(); g.arc(32, 38, 11, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
        } else if (kind === 'grin') {
            g.fillRect(20, 18, 7, 12); g.fillRect(37, 18, 7, 12);
            g.beginPath(); g.moveTo(16, 37); g.lineTo(48, 37); g.arc(32, 37, 16, 0, Math.PI); g.closePath(); g.fill();
            g.fillStyle = '#ffffff'; g.fillRect(20, 37, 24, 4);
        } else if (kind === 'wink') {
            g.fillRect(20, 20, 7, 11);
            g.lineWidth = 4; g.beginPath(); g.moveTo(36, 27); g.lineTo(45, 25); g.stroke();
            g.beginPath(); g.arc(32, 36, 13, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
        } else if (kind === 'wow') {
            g.beginPath(); g.arc(24, 24, 5, 0, 7); g.fill(); g.beginPath(); g.arc(40, 24, 5, 0, 7); g.fill();
            g.beginPath(); g.ellipse(32, 44, 7, 9, 0, 0, 7); g.fill();
        } else if (kind === 'star') {
            function star(x, y) { g.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? 3.5 : 8, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
            g.fillStyle = '#f59e0b'; star(23, 25); star(41, 25); g.fillStyle = '#1f1f1f';
            g.lineWidth = 4; g.beginPath(); g.arc(32, 36, 13, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        } else {
            g.fillRect(21, 19, 7, 12); g.fillRect(36, 19, 7, 12);
            g.lineWidth = 4; g.beginPath(); g.arc(32, 35, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
        }
        return c;
    }
    function emojiTex(e, bg) {
        var c = document.createElement('canvas'); c.width = c.height = 128;
        var g = c.getContext('2d');
        if (bg) { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#15151f'; g.stroke(); }
        g.font = '76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 70);
        return new T.CanvasTexture(c);
    }

    /* ---------- Aufbau ---------- */
    W.init = function (el) {
        try { canvas = el; renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !TV, powerPreference: 'high-performance' }); } catch (e) { return false; }
        if (!renderer.getContext()) return false;
        renderer.setPixelRatio(TV ? 0.85 : Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(SW, SH, false);
        scene = new T.Scene();
        scene.background = col('#8fd3ff');
        scene.fog = new T.Fog(0x8fd3ff, 70, 190);
        camera = new T.PerspectiveCamera(55, SW / SH, 0.3, 260);
        hemi = new T.HemisphereLight(0xffffff, 0x7a8a99, 1.0); scene.add(hemi);
        sun = new T.DirectionalLight(0xfff6e5, 0.75); sun.position.set(20, 40, 15); scene.add(sun);
        geo.box = new T.BoxGeometry(1, 1, 1);
        geo.cone4 = new T.ConeGeometry(1, 1, 4);
        winTex = windowsTex(); winTex.repeat.set(2, 3);
        buildTrack();
        buildScenery();
        buildClouds();
        buildCoins();
        buildBurst();
        W.player = W.makeAvatar();
        W.player.root.rotation.y = Math.PI;      // läuft in Richtung −z
        scene.add(W.player.root);
        W.ok = true;
        requestAnimationFrame(loop);
        return true;
    };

    function buildTrack() {
        var g = new T.Group();
        var tc = trackCanvas();
        trackTex = new T.CanvasTexture(tc); trackTex.wrapS = trackTex.wrapT = T.RepeatWrapping; trackTex.repeat.set(1, 100);
        try { trackTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); } catch (e) { }
        var track = new T.Mesh(new T.PlaneGeometry(7.8, 260), new T.MeshLambertMaterial({ map: trackTex }));
        track.rotation.x = -Math.PI / 2; track.position.set(0, 0.01, -110); g.add(track);
        box(g, 8.8, 0.4, 260, 0, -0.21, -110, lam(0x3f4452));
        box(g, 0.5, 0.55, 260, -4.15, 0.27, -110, lam(0xf1f5f9)); box(g, 0.5, 0.55, 260, 4.15, 0.27, -110, lam(0xf1f5f9));
        groundTex = studTex(200, 200).clone(); groundTex.needsUpdate = true; groundTex.repeat.set(200, 200);
        var ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: 0x5cc84a, map: groundTex }));
        ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.3, -120); g.add(ground);
        scene.add(g);
    }

    function makeTree() {
        var g = new T.Group();
        box(g, 0.7, 2, 0.7, 0, 1, 0, lam(0x8b5a2b));
        box(g, 2.8, 1.9, 2.8, 0, 2.8, 0, lam(pick(GREENS)));
        box(g, 1.7, 1.3, 1.7, 0, 4.3, 0, lam(pick(GREENS)));
        return g;
    }
    function makeHouse() {
        var g = new T.Group(), w = rnd(3, 5.5), h = rnd(3.5, 10), d = rnd(3, 5.5), c = pick(BRIGHT);
        var m = new T.Mesh(geo.box, new T.MeshLambertMaterial({ color: col(c).lerp(col('#ffffff'), 0.3), map: winTex }));
        m.scale.set(w, h, d); m.position.y = h / 2; g.add(m);
        plate(g, w + 0.5, 0.6, d + 0.5, 0, h + 0.3, 0, c);
        return g;
    }
    function makeTower() {
        var g = new T.Group(), y = 0;
        for (var i = 0; i < 3; i++) { var s = 2.6 - i * 0.6, h = rnd(1.2, 2.2); plate(g, s, h, s, 0, y + h / 2, 0, pick(BRIGHT)); y += h; }
        return g;
    }
    function placeScenery(o, z) {
        var side = o.side;
        o.g.position.set(side * rnd(6.8, 16), 0, z);
        o.g.rotation.y = Math.floor(Math.random() * 4) * Math.PI / 2;
    }
    function buildScenery() {
        var n = TV ? 22 : 30;
        for (var i = 0; i < n; i++) {
            var r = i % 5, g = r < 2 ? makeTree() : r < 4 ? makeHouse() : makeTower();
            var o = { g: g, side: i % 2 ? 1 : -1 };
            placeScenery(o, 20 - i * (260 / n));
            scene.add(g); scenery.push(o);
        }
    }
    function buildClouds() {
        var cn = 12, parts = 4;
        clouds = new T.InstancedMesh(geo.box, new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 }), cn * parts);
        clouds.userData.list = [];
        for (var i = 0; i < cn; i++) clouds.userData.list.push({ x: rnd(-110, 110), y: rnd(26, 48), z: rnd(-230, -120), s: rnd(1.6, 2.6) });
        clouds.frustumCulled = false;
        scene.add(clouds);
    }
    var cm4 = null, cq = null, cs = null, cp = null;
    function updateClouds(dt) {
        if (!cm4) { cm4 = new T.Matrix4(); cq = new T.Quaternion(); cs = new T.Vector3(); cp = new T.Vector3(); }
        var shapes = [[0, 0, 0, 7, 2.4, 4], [3.5, 1.4, 0.4, 4.5, 2, 3.5], [-3, 0.9, -0.5, 4, 1.8, 3], [1, -0.6, 1.2, 5, 1.4, 3]];
        clouds.userData.list.forEach(function (c, i) {
            c.x += dt * 1.5; if (c.x > 130) c.x = -130;
            shapes.forEach(function (sh, k) {
                cp.set(c.x + sh[0] * c.s, c.y + sh[1] * c.s, c.z + sh[2] * c.s); cs.set(sh[3] * c.s, sh[4] * c.s, sh[5] * c.s);
                cm4.compose(cp, cq, cs); clouds.setMatrixAt(i * 4 + k, cm4);
            });
        });
        clouds.instanceMatrix.needsUpdate = true;
    }

    /* ---------- Taler (instanziert) ---------- */
    function buildCoins() {
        var n = 160;
        coinMesh = new T.InstancedMesh(new T.CylinderGeometry(0.45, 0.45, 0.14, 12), new T.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x8a5a00, emissiveIntensity: 0.55 }), n);
        coinMesh.frustumCulled = false; coinMesh.count = 0;
        scene.add(coinMesh);
    }
    var km = null, kq = null, ke = null, ks = null, kp = null;
    function drawCoins() {
        if (!km) { km = new T.Matrix4(); kq = new T.Quaternion(); ke = new T.Euler(); ks = new T.Vector3(1, 1, 1); kp = new T.Vector3(); }
        var n = 0, list = W.coins;
        ke.set(Math.PI / 2, 0, time * 4); kq.setFromEuler(ke);
        for (var i = 0; i < list.length && n < 160; i++) {
            var c = list[i]; if (!c.on || c.z < -170 || c.z > 10) continue;
            kp.set(c.x, c.y + Math.sin(time * 5 + i) * 0.08, c.z); km.compose(kp, kq, ks); coinMesh.setMatrixAt(n++, km);
        }
        coinMesh.count = n; coinMesh.instanceMatrix.needsUpdate = true;
    }

    /* ---------- Partikel ---------- */
    function buildBurst() {
        var n = 240, g = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
        for (var i = 0; i < n; i++) p[i * 3 + 1] = -100;
        g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
        burst = new T.Points(g, new T.PointsMaterial({ size: 0.35, vertexColors: true }));
        burst.frustumCulled = false; burst.userData = { vel: new Float32Array(n * 3), life: new Float32Array(n), next: 0, n: n };
        scene.add(burst);
    }
    W.burst = function (x, y, z, colors, count, power) {
        var u = burst.userData, pos = burst.geometry.attributes.position.array, cl = burst.geometry.attributes.color.array;
        var pal = (colors || ['#ffd23f']).map(col);
        for (var k = 0; k < (count || 10); k++) {
            var i = u.next; u.next = (u.next + 1) % u.n;
            pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
            var p = power || 5;
            u.vel[i * 3] = rnd(-1, 1) * p; u.vel[i * 3 + 1] = rnd(0.3, 1.3) * p; u.vel[i * 3 + 2] = rnd(-1, 1) * p;
            u.life[i] = rnd(0.5, 1.0);
            var cc = pal[k % pal.length]; cl[i * 3] = cc.r; cl[i * 3 + 1] = cc.g; cl[i * 3 + 2] = cc.b;
        }
        burst.geometry.attributes.color.needsUpdate = true;
    };
    function updateBurst(dt) {
        var u = burst.userData, pos = burst.geometry.attributes.position.array, any = false;
        for (var i = 0; i < u.n; i++) {
            if (u.life[i] <= 0) continue;
            any = true; u.life[i] -= dt;
            u.vel[i * 3 + 1] -= 18 * dt;
            pos[i * 3] += u.vel[i * 3] * dt; pos[i * 3 + 1] += u.vel[i * 3 + 1] * dt; pos[i * 3 + 2] += (u.vel[i * 3 + 2] + W.speed) * dt;
            if (u.life[i] <= 0) pos[i * 3 + 1] = -100;
        }
        if (any) burst.geometry.attributes.position.needsUpdate = true;
    }

    /* ---------- Hindernisse (Pools) ---------- */
    function makeObstacle(type, len) {
        var g = new T.Group();
        if (type === 'wall') {                         // niedrige Mauer: drüberspringen
            plate(g, 2.4, 1.1, 0.8, 0, 0.55, 0, 0xef4444);
            box(g, 2.42, 0.2, 0.82, 0, 0.75, 0, lam(0xffffff)); box(g, 2.42, 0.2, 0.82, 0, 0.3, 0, lam(0xffffff));
        } else if (type === 'bar') {                   // Schranke: drunter rutschen
            var post = lam(0x334155);
            box(g, 0.25, 2.3, 0.25, -1.15, 1.15, 0, post); box(g, 0.25, 2.3, 0.25, 1.15, 1.15, 0, post);
            for (var i = 0; i < 6; i++) box(g, 0.4, 0.5, 0.35, -1.0 + i * 0.4, 1.75, 0, lam(i % 2 ? 0x15151f : 0xffd23f));
        } else {                                       // Klotz: ausweichen
            var c = pick(BRIGHT);
            var m = new T.Mesh(geo.box, new T.MeshLambertMaterial({ color: col(c).lerp(col('#ffffff'), 0.25), map: winTex }));
            m.scale.set(2.4, 3.4, len); m.position.y = 1.7; g.add(m);
            plate(g, 2.5, 0.5, len + 0.1, 0, 3.65, 0, c);
            box(g, 1.6, 0.35, 0.1, 0, 2.7, len / 2 + 0.03, lam(0x15151f)); box(g, 1.4, 0.18, 0.12, 0, 2.7, len / 2 + 0.04, lam(0xffffff, 0xffffff));
        }
        scene.add(g);
        return g;
    }
    W.getObstacle = function (type, len) {
        var key = type + (type === 'block' ? len : ''), p = pools[key] = pools[key] || [];
        var g = p.pop() || makeObstacle(type, len);
        g.visible = true; g.userData.key = key; g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1);
        return g;
    };
    W.freeObstacle = function (g) { g.visible = false; (pools[g.userData.key] = pools[g.userData.key] || []).push(g); };

    var POWER = { magnet: ['🧲', '#ef4444'], x2: ['✖️2', '#22c55e'], balloon: ['🎈', '#60a5fa'], shield: ['🛡️', '#a855f7'] };
    W.getPower = function (kind) {
        var key = 'p_' + kind, p = pools[key] = pools[key] || [];
        var g = p.pop();
        if (!g) {
            g = new T.Group();
            var cube = new T.Mesh(geo.box, lam(col(POWER[kind][1]).getHex(), POWER[kind][1])); cube.scale.set(0.9, 0.9, 0.9); g.add(cube);
            var s = new T.Sprite(new T.SpriteMaterial({ map: emojiTex(kind === 'x2' ? '×2' : POWER[kind][0], '#ffffff'), depthTest: true }));
            s.scale.set(1.5, 1.5, 1); s.position.y = 1.2; g.add(s);
            g.userData.cube = cube;
            scene.add(g);
        }
        g.visible = true; g.userData.key = key;
        return g;
    };

    W.freePower = function (g) { g.visible = false; (pools[g.userData.key] = pools[g.userData.key] || []).push(g); };

    /* ---------- Block-Avatar ---------- */
    var FIG = { legH: 1.0, legW: 0.48, torsoW: 1.0, torsoH: 1.0, torsoD: 0.5, armW: 0.45, headW: 0.72, headH: 0.62 };
    W.SKINS = ['#f1c27d', '#ffdbac', '#c68642', '#8d5524'];
    W.makeAvatar = function () {
        var root = new T.Group(), body = new T.Group(); root.add(body);
        var f = FIG;
        var shirt = lam(0x22d3ee), pants = lam(0x1f2937), skin = lam(col(W.SKINS[0]).getHex());
        function limb(x, y, w, h, d, m) { var piv = new T.Group(); piv.position.set(x, y, 0); var mesh = new T.Mesh(geo.box, m); mesh.scale.set(w, h, d); mesh.position.y = -h / 2; piv.add(mesh); body.add(piv); return piv; }
        var legL = limb(-0.25, f.legH, f.legW, f.legH, f.legW, pants), legR = limb(0.25, f.legH, f.legW, f.legH, f.legW, pants);
        var torso = new T.Mesh(geo.box, shirt); torso.scale.set(f.torsoW, f.torsoH, f.torsoD); torso.position.y = f.legH + f.torsoH / 2; body.add(torso);
        var logo = new T.Mesh(geo.box, lam(0xffffff)); logo.scale.set(0.3, 0.3, 0.05); logo.position.set(0.22, f.legH + f.torsoH * 0.7, f.torsoD / 2 + 0.02); body.add(logo);
        var armL = limb(-(f.torsoW / 2 + f.armW / 2), f.legH + f.torsoH - 0.05, f.armW, f.torsoH, f.armW, skin);
        var armR = limb(f.torsoW / 2 + f.armW / 2, f.legH + f.torsoH - 0.05, f.armW, f.torsoH, f.armW, skin);
        var faceM = new T.MeshLambertMaterial({ map: new T.CanvasTexture(faceCanvas('smile', W.SKINS[0])) });
        var head = new T.Mesh(geo.box, [skin, skin, skin, skin, faceM, skin]); head.scale.set(f.headW, f.headH, f.headH); head.position.y = f.legH + f.torsoH + f.headH / 2; body.add(head);
        var hat = new T.Group(); hat.position.y = f.legH + f.torsoH + f.headH; body.add(hat);
        var shieldM = new T.Mesh(new T.SphereGeometry(1.7, 12, 10), new T.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.25, depthWrite: false }));
        shieldM.position.y = 1.3; shieldM.visible = false; root.add(shieldM);
        var balloon = new T.Group();
        var bm = lam(0xef4444); var bb = new T.Mesh(new T.SphereGeometry(0.75, 10, 8), bm); bb.position.set(-0.2, 4.5, 0); balloon.add(bb);
        var bb2 = new T.Mesh(new T.SphereGeometry(0.6, 10, 8), lam(0x60a5fa)); bb2.position.set(0.6, 4.2, 0.2); balloon.add(bb2);
        box(balloon, 0.04, 1.6, 0.04, 0.4, 3.2, 0, lam(0xffffff)); balloon.visible = false; body.add(balloon);
        var a = { root: root, body: body, legL: legL, legR: legR, armL: armL, armR: armR, head: head, hat: hat, skinM: skin, faceM: faceM, shirtM: shirt, shield: shieldM, balloon: balloon, phase: 0, look: {} };
        return a;
    };
    function hatModel(g, kind, pc) {
        while (g.children.length) g.remove(g.children[0]);
        var c = col(pc).getHex(), dark = col(pc).multiplyScalar(0.55).getHex();
        if (kind === 'cap') { box(g, 0.78, 0.24, 0.7, 0, 0.12, -0.02, lam(c)); box(g, 0.74, 0.07, 0.45, 0, 0.03, 0.5, lam(dark)); }
        else if (kind === 'hair') { var hm = lam(0x5b3416); box(g, 0.8, 0.2, 0.7, 0, 0.08, 0, hm); box(g, 0.8, 0.5, 0.16, 0, -0.18, -0.3, hm); box(g, 0.12, 0.35, 0.6, -0.38, -0.1, 0, hm); box(g, 0.12, 0.35, 0.6, 0.38, -0.1, 0, hm); }
        else if (kind === 'top') { box(g, 1.0, 0.07, 0.9, 0, 0.04, 0, lam(0x111827)); box(g, 0.62, 0.66, 0.56, 0, 0.4, 0, lam(0x111827)); box(g, 0.64, 0.14, 0.58, 0, 0.16, 0, lam(c)); }
        else if (kind === 'party') { var k = new T.Mesh(geo.cone4, lam(0xffd23f)); k.scale.set(0.42, 0.9, 0.42); k.rotation.y = Math.PI / 4; k.position.y = 0.45; g.add(k); box(g, 0.2, 0.2, 0.2, 0, 0.95, 0, lam(c)); }
        else if (kind === 'ears') { var em = lam(c); box(g, 0.24, 0.32, 0.12, -0.24, 0.16, 0, em); box(g, 0.24, 0.32, 0.12, 0.24, 0.16, 0, em); box(g, 0.12, 0.16, 0.13, -0.24, 0.12, 0.01, lam(0xfbcfe8)); box(g, 0.12, 0.16, 0.13, 0.24, 0.12, 0.01, lam(0xfbcfe8)); }
        else if (kind === 'phones') { var pm = lam(0x15151f); box(g, 0.9, 0.12, 0.16, 0, 0.1, 0, pm); box(g, 0.14, 0.4, 0.34, -0.46, -0.3, 0, lam(c)); box(g, 0.14, 0.4, 0.34, 0.46, -0.3, 0, lam(c)); }
        else if (kind === 'helm') { var hw = lam(0xf8fafc); box(g, 0.98, 0.9, 0.9, 0, -0.32, 0, new T.MeshLambertMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, depthWrite: false })); box(g, 1.02, 0.14, 0.94, 0, 0.16, 0, hw); box(g, 1.02, 0.16, 0.94, 0, -0.78, 0, hw); box(g, 0.08, 0.3, 0.08, 0.3, 0.38, 0, lam(0xef4444)); }
        else if (kind === 'crown') { var gold = lam(0xffd23f, 0x8a5a00); box(g, 0.86, 0.3, 0.76, 0, 0.15, 0, gold); [[-0.33, -0.28], [0.33, -0.28], [-0.33, 0.28], [0.33, 0.28]].forEach(function (p) { box(g, 0.2, 0.3, 0.2, p[0], 0.45, p[1], gold); }); box(g, 0.16, 0.16, 0.05, 0, 0.17, 0.4, lam(0xef4444)); }
    }
    /* look = { hat, face, skin(Index), shirt('#hex') } */
    W.setLook = function (a, look) {
        var o = a.look;
        if (look.hat !== o.hat || look.shirt !== o.shirt) hatModel(a.hat, look.hat, look.shirt || '#22d3ee');
        if (look.shirt !== o.shirt) a.shirtM.color.set(look.shirt || '#22d3ee');
        if (look.skin !== o.skin || look.face !== o.face) {
            var sk = W.SKINS[(look.skin | 0) % W.SKINS.length];
            a.skinM.color.set(sk); a.faceM.map.image = faceCanvas(look.face || 'smile', sk); a.faceM.map.needsUpdate = true;
        }
        a.look = { hat: look.hat, face: look.face, skin: look.skin, shirt: look.shirt };
    };
    /* Pose: mode = run | jump | slide | idle | wave | cheer | fall */
    W.pose = function (a, dt, mode, spd) {
        var b = a.body, k = 1 - Math.exp(-dt * 14);
        var tl = { legL: 0, legR: 0, armL: 0, armR: 0, bx: 0, by: 0, armRz: 0 };
        if (mode === 'run') {
            a.phase += dt * (6 + (spd || 10) * 0.45);
            var s = Math.sin(a.phase) * 0.95;
            tl.legL = s; tl.legR = -s; tl.armL = -s * 0.9; tl.armR = s * 0.9; tl.by = Math.abs(Math.cos(a.phase)) * 0.12;
        } else if (mode === 'jump') { tl.legL = -0.9; tl.legR = 0.5; tl.armL = 2.6; tl.armR = 2.4; }
        else if (mode === 'slide') { tl.bx = -1.25; tl.legL = 1.25; tl.legR = 1.1; tl.armL = 1.4; tl.armR = 1.6; }
        else if (mode === 'fall') { tl.bx = -1.5; tl.armL = 2.8; tl.armR = 2.6; tl.legL = 0.4; tl.legR = -0.3; }
        else if (mode === 'cheer') { a.phase += dt * 8; tl.armL = 2.9; tl.armR = 2.9; tl.by = Math.abs(Math.sin(a.phase)) * 0.8; }
        else if (mode === 'wave') { a.phase += dt * 8; tl.armR = 2.7 + Math.sin(a.phase) * 0.3; tl.armRz = 0.3; tl.armL = Math.sin(a.phase * 0.25) * 0.08; }
        else { a.phase += dt * 2; tl.armL = Math.sin(a.phase) * 0.06; tl.armR = -Math.sin(a.phase) * 0.06; }
        a.legL.rotation.x = lerp(a.legL.rotation.x, tl.legL, k); a.legR.rotation.x = lerp(a.legR.rotation.x, tl.legR, k);
        a.armL.rotation.x = lerp(a.armL.rotation.x, tl.armL, k); a.armR.rotation.x = lerp(a.armR.rotation.x, tl.armR, k);
        a.armR.rotation.z = lerp(a.armR.rotation.z, tl.armRz, k);
        b.rotation.x = lerp(b.rotation.x, tl.bx, mode === 'fall' ? 1 - Math.exp(-dt * 6) : k);
        b.position.y = lerp(b.position.y, tl.by + (mode === 'slide' ? 0.25 : 0), k);
    };

    /* ---------- Kamera ---------- */
    W.camMode = function (m) { if ((m === 'run') !== (camMode === 'run')) snap = true; camMode = m; };
    W.shake = function (s) { shake = Math.max(shake, s); };
    function updateCamera(dt) {
        var p = W.player.root.position, t = {};
        if (camMode === 'run') t = { x: p.x * 0.55, y: 5.3 + p.y * 0.55, z: 8.8, lx: p.x * 0.65, ly: 1.2 + p.y * 0.45, lz: -14, off: 0 };
        else if (camMode === 'shop') t = { x: 1.2, y: 2.3, z: -4.6, lx: 0.2, ly: 1.6, lz: 0, off: -330 };
        else if (camMode === 'over') t = { x: 2.2, y: 3.2, z: -6.0, lx: 0.2, ly: 0.8, lz: 0.5, off: -280 };
        else t = { x: 2.6, y: 2.7, z: -7.2, lx: 0.4, ly: 1.7, lz: 0, off: -280 };
        var k = snap ? 1 : 1 - Math.exp(-dt * (camMode === 'run' ? 8 : 3)); snap = false;
        ['x', 'y', 'z', 'lx', 'ly', 'lz', 'off'].forEach(function (key) { cam[key] = lerp(cam[key], t[key], k); });
        var sx = 0, sy = 0;
        if (shake > 0) { shake = Math.max(0, shake - dt * 2.5); sx = (Math.random() - 0.5) * shake; sy = (Math.random() - 0.5) * shake; }
        camera.position.set(cam.x + sx, cam.y + sy, cam.z);
        camera.lookAt(cam.lx, cam.ly, cam.lz);
        camera.setViewOffset(SW, SH, cam.off, 0, SW, SH);
    }

    /* ---------- Hauptschleife ---------- */
    function loop(t) {
        requestAnimationFrame(loop);
        if (document.hidden) { last = t; return; }
        var minDt = TV ? 1000 / 30 : 1000 / 60;
        if (t - last < minDt - 1) return;
        var dt = Math.min(0.1, (t - last) / 1000); last = t; time += dt;
        for (var i = 0; i < hooks.length; i++) hooks[i](dt);
        var v = W.speed;
        trackTex.offset.y = (trackTex.offset.y + v * dt / 2.6) % 1;
        groundTex.offset.y = (groundTex.offset.y + v * dt / 2) % 1;
        scenery.forEach(function (o) { o.g.position.z += v * dt; if (o.g.position.z > 26) placeScenery(o, o.g.position.z - 270); });
        updateClouds(dt);
        drawCoins();
        updateBurst(dt);
        updateCamera(dt);
        renderer.render(scene, camera);
    }
    W.time = function () { return time; };
    W.setSky = function (hex) { scene.background.set(hex); scene.fog.color.set(hex); };
})(window);
