// =====================================================================
// MAPAS REALES — análisis de cuellos de botella
// =====================================================================
const MapAnalysis = {
  run(mapId, onLog, onDone) {
    const vm = MapLib.getVM(mapId); if (!vm) { onLog('El mapa no está disponible'); return; } const prev = G; let g;
    try { g = createGame({ mode: 'analysis', faction: 'rev', diff: 'normal', seed: 1, mapId, unitLimit: 300, barrios: 'todos', startRes: 'medio', victory: 'territorio' }, vm); } finally { G = prev; }
    g.fac.rev.res.m = 1e6; for (const q of g.sectors) q.owner = null; const W = g.md.W, H = g.md.H; const pts = [];
    for (let y = 4; y < H - 4; y += 3) for (let x = 4; x < W - 4; x += 3) { const t = g.md.terr[y * W + x]; if ((t === T_ROAD || t === T_FOOT) && !g.md.closed[y * W + x] && !g.nav[y * W + x]) pts.push([x, y]); }
    const res = []; let k = 0;
    const step = () => { const end = Math.min(pts.length, k + 25);
      for (; k < end; k++) { const [x, y] = pts[k]; const p = Build.autoLine(g, 'rev', 'barr_r', x + .5, y + .5); if (!p || p.partial || !Build.checkLine(g, 'rev', p).ok) continue; const sc = Build.score(g, 'rev', p); if (!sc || sc.extra < 40) continue;
        const rn = g.md.roadName[y * W + x]; res.push({ x: p.mx, y: p.my, extra: sc.extra, cls: sc.cls, name: rn >= 0 ? g.md.names[rn] : 'calle sin nombre', len: Math.round(p.len) }); }
      onLog('Analizando calles… ' + Math.round(k / pts.length * 100) + '%');
      if (k < pts.length) { setTimeout(step, 0); return; }
      res.sort((a, b) => b.extra - a.extra); const keep = []; for (const r of res) if (!keep.some(q => dist(q.x, q.y, r.x, r.y) < (q.name === r.name ? 25 : 12))) keep.push(r);
      onDone({ g, list: keep, samples: pts.length }); };
    setTimeout(step, 0);
  },
  show(r, title) {
    const g = r.g, W = g.md.W, H = g.md.H, k = Math.max(1, Math.floor(560 / W));
    Menus.modal(`<h2>Cuellos de botella · ${escapeHtml(title)}</h2><p class="dim">Barricada alta de acera a acera en cada calle; se mide cuánto rodeo impone al rival para llegar al sector donde está. Rojo: más de 120 m de rodeo · amarillo: 40–120 m. ${r.samples} posiciones analizadas.</p>
      <canvas id="anaCv" width="${W * k}" height="${H * k}" style="width:100%;image-rendering:pixelated;border:2px solid var(--line)"></canvas>
      <div class="tlev" style="max-height:220px">${r.list.slice(0, 20).map((q, i) => `<div class="${q.cls === 'alto' ? 'r' : 'n'}">${i + 1}. <b>${escapeHtml(q.name)}</b> · rodeo +${q.extra === Infinity ? '∞' : Math.round(q.extra)} m · barricada de ${q.len} m</div>`).join('') || '<div class="dim">No hay cuellos de botella claros: casi todas las calles tienen alternativas cercanas.</div>'}</div>`,
      [['Cerrar', () => Menus.closeModal()]]);
    $('modal').querySelector('.box').classList.add('wide');
    const x = $('anaCv').getContext('2d'); const col = t => t === T_ROAD ? '#4a4a56' : t === T_WALK ? '#8a8a84' : t === T_BUILD ? '#1e1a22' : t === T_WATER ? '#2a5aa0' : t === T_GRASS ? '#3a6a3a' : t === T_PLAZA ? '#b8a478' : t === T_FOOT ? '#a08a6a' : '#5a5048';
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; x.fillStyle = g.md.closed[i] && walkTerr(g.md.terr[i]) ? '#2a2228' : col(g.md.terr[i]); x.fillRect(xx * k, y * k, k, k); }
    r.list.forEach((q, i) => { x.fillStyle = q.cls === 'alto' ? '#ff4040' : '#ffd34d'; x.beginPath(); x.arc(q.x * k, q.y * k, 5, 0, 6.283); x.fill(); x.strokeStyle = '#000'; x.stroke(); if (i < 20) { x.fillStyle = '#fff'; x.font = 'bold 10px monospace'; x.fillText(String(i + 1), q.x * k + 6, q.y * k - 4); } });
  },
};
// espacio sin cartografiar lejos de la vía pública (solares, patios interiores): en mapas importados no es paso libre
function privatePatios(md) {
  const { W, H, terr } = md, N = W * H; const d = new Uint8Array(N).fill(255), q = new Int32Array(N); let h = 0, t = 0;
  for (let i = 0; i < N; i++) { const k = terr[i]; if (k === T_ROAD || k === T_WALK || k === T_FOOT || k === T_PLAZA || k === T_GRASS) { d[i] = 0; q[t++] = i; } }
  while (h < t) { const i = q[h++]; if (d[i] >= 4) continue; const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= N || d[j] !== 255 || terr[j] !== T_PATIO) continue; d[j] = d[i] + 1; q[t++] = j; } }
  const priv = new Uint8Array(N); for (let i = 0; i < N; i++) if (terr[i] === T_PATIO && d[i] > 3) priv[i] = 1; return priv;
}

