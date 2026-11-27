// Pixel-Art für Icon und Banner (eigene Gestaltung): Bonbon-Wiese, Spur, Läufer mit Rucksack, Goldwürfel
function drawScene(c, W, H, runnerX, runnerY, s) {
  var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  function r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  var hz = Math.round(H * 0.45);
  r(0, 0, W, hz, '#7cc8ff');
  [[0.1, 0.12, 14], [0.55, 0.08, 18], [0.8, 0.2, 12]].forEach(function (cl) { r(W * cl[0], H * cl[1], cl[2], 3, '#ffffff'); r(W * cl[0] + 3, H * cl[1] - 2, cl[2] - 6, 2, '#ffffff'); });
  r(0, hz, W, H - hz, '#4fd9a0');
  var fl = ['#ff7ab8', '#ffe14d', '#ffffff', '#b794ff'];
  for (var i = 0; i < W * H / 60; i++) r((i * 37) % W, hz + 2 + (i * 53) % (H - hz - 2), 1, 1, fl[i % 4]);
  // Spur in Perspektive
  var cx = runnerX, lanes = ['#e6c98a', '#8d97a8', '#d08a45'];
  for (var y = hz; y < H; y++) {
    var f = (y - hz) / (H - hz), w = 6 + f * W * 0.75;
    for (var l = 0; l < 3; l++) r(cx - w / 2 + l * w / 3, y, w / 3, 1, ((y - hz) % 6 < 1) ? '#5f6878' : lanes[l]);
    r(cx - w / 2 - 2, y, 2, 1, '#8d97a8'); r(cx + w / 2, y, 2, 1, '#8d97a8');
  }
  // Bäume (Stufen)
  function tree(x, y, col) { r(x - 1, y - 6, 2, 6, '#7a4a2a'); r(x - 5, y - 9, 10, 3, col); r(x - 3, y - 12, 6, 3, col); r(x - 1, y - 14, 2, 2, col); r(x - 1, y - 16, 2, 2, '#ffe14d'); }
  tree(W * 0.12, hz + 6, '#ff8fc7'); tree(W * 0.88, hz + 8, '#5ee6e0'); tree(W * 0.27, hz + 3, '#b8e85a');
  // Goldwürfel
  function gold(x, y, k) { r(x, y, 4 * k, 4 * k, '#ffd23f'); r(x, y, 2 * k, 1 * k, '#fff3b0'); r(x + 3 * k, y, 1 * k, 4 * k, '#e0a800'); }
  gold(runnerX - 22 * s, runnerY - 30 * s, s); gold(runnerX + 16 * s, runnerY - 36 * s, s); gold(runnerX + 4 * s, runnerY - 44 * s, s * 0.8);
  // Läufer (von hinten schräg): Rucksack, oranges Shirt, Hosenträger, Kappe
  var X = runnerX, Y = runnerY, k = s;
  r(X - 5 * k, Y - 2 * k, 4 * k, 10 * k, '#4a3f5c'); r(X + 1 * k, Y - 4 * k, 4 * k, 10 * k, '#4a3f5c');      // Beine
  r(X - 6 * k, Y - 14 * k, 12 * k, 12 * k, '#fb923c');                                                    // Körper
  r(X - 10 * k, Y - 14 * k, 4 * k, 9 * k, '#f1c27d'); r(X + 6 * k, Y - 17 * k, 4 * k, 9 * k, '#f1c27d');   // Arme
  r(X - 5 * k, Y - 13 * k, 10 * k, 9 * k, '#b06a2c'); r(X - 4 * k, Y - 10 * k, 8 * k, 1 * k, '#6b3d17'); r(X - 1 * k, Y - 8 * k, 2 * k, 2 * k, '#ffd23f'); // Rucksack
  r(X - 4 * k, Y - 21 * k, 8 * k, 7 * k, '#f1c27d');                                                     // Kopf
  r(X - 5 * k, Y - 23 * k, 10 * k, 3 * k, '#ffc61a'); r(X - 1 * k, Y - 22 * k, 2 * k, 1 * k, '#fff3b0');  // Grubenhelm
}
