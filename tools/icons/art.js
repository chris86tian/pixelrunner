// Grafik für Icon und Banner: Noppen-Bahn in Perspektive, Block-Läufer, Taler
var DEFS = '<defs>' +
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb3ff"/><stop offset="1" stop-color="#bfe6ff"/></linearGradient>' +
  '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>' +
  '</defs>';
function track(cx, top, bottom, wTop, wBot) {
  var cols = ['#ff7a7a', '#ffd84d', '#5fb0ff'], s = '';
  s += '<polygon points="' + (cx - wBot / 2 - 26) + ',' + bottom + ' ' + (cx - wTop / 2 - 4) + ',' + top + ' ' + (cx + wTop / 2 + 4) + ',' + top + ' ' + (cx + wBot / 2 + 26) + ',' + bottom + '" fill="#f1f5f9"/>';
  for (var i = 0; i < 3; i++) {
    var x0t = cx - wTop / 2 + i * wTop / 3, x1t = x0t + wTop / 3, x0b = cx - wBot / 2 + i * wBot / 3, x1b = x0b + wBot / 3;
    s += '<polygon points="' + x0b + ',' + bottom + ' ' + x0t + ',' + top + ' ' + x1t + ',' + top + ' ' + x1b + ',' + bottom + '" fill="' + cols[i] + '" stroke="#15151f" stroke-width="3"/>';
    for (var r = 0; r < 6; r++) {                         // Noppen, nach hinten kleiner
      var f = Math.pow(r / 6, 1.6), y = bottom - (bottom - top) * f - 14 * (1 - f);
      var xl = x0b + (x0t - x0b) * f, xr = x1b + (x1t - x1b) * f, w = xr - xl, rad = Math.max(2, w / 9);
      for (var k = 0; k < 3; k++) s += '<ellipse cx="' + (xl + w * (k + 0.5) / 3) + '" cy="' + y + '" rx="' + rad + '" ry="' + rad * 0.55 + '" fill="#ffffff" opacity=".45"/>';
    }
  }
  return s;
}
function runner(x, y, k, shirt) {
  var s = '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')" stroke="#15151f" stroke-width="5" stroke-linejoin="round">';
  s += '<rect x="-34" y="40" width="30" height="62" rx="5" fill="#1f2937" transform="rotate(-22 -19 40)"/>';
  s += '<rect x="4" y="40" width="30" height="62" rx="5" fill="#1f2937" transform="rotate(26 19 40)"/>';
  s += '<rect x="-38" y="-22" width="76" height="66" rx="6" fill="' + shirt + '"/>';
  s += '<rect x="-66" y="-20" width="28" height="60" rx="5" fill="#f1c27d" transform="rotate(35 -52 -20)"/>';
  s += '<rect x="38" y="-20" width="28" height="60" rx="5" fill="#f1c27d" transform="rotate(-140 52 -20)"/>';
  s += '<rect x="-28" y="-72" width="56" height="50" rx="6" fill="#f1c27d"/>';
  s += '<rect x="-32" y="-84" width="64" height="20" rx="5" fill="#ef4444"/><rect x="-4" y="-70" width="44" height="8" rx="3" fill="#b91c1c"/>';
  s += '</g><g transform="translate(' + x + ',' + y + ') scale(' + k + ')"><rect x="-14" y="-56" width="7" height="12" fill="#1f1f1f"/><rect x="7" y="-56" width="7" height="12" fill="#1f1f1f"/>' +
       '<path d="M-12 -38 Q0 -28 12 -38" stroke="#1f1f1f" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
  return s;
}
function coin(x, y, r) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r * 0.8 + '" ry="' + r + '" fill="url(#gold)" stroke="#92400e" stroke-width="4"/><ellipse cx="' + x + '" cy="' + y + '" rx="' + r * 0.4 + '" ry="' + r * 0.55 + '" fill="none" stroke="#b45309" stroke-width="3"/>'; }
