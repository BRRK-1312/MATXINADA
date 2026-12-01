// =====================================================================
// NAVEGACIÓN — rejilla de transitabilidad, campos de flujo por grupo,
// línea de visión y comprobaciones de conectividad
// =====================================================================
const UNREACH = 65535;
const Nav = {
  // reconstruye toda la rejilla (al empezar o al cargar)
  rebuild(G) {
    const md = G.md, N = md.W * md.H;
    if (!G.nav) G.nav = new Uint8Array(N);
    G.lowc = new Uint8Array(N); G.scell = new Int32Array(N);
    for (let i = 0; i < N; i++) G.nav[i] = Nav.baseV(G, i);
    for (const p of G.props) if (PROP_TYPES[p.type].block && p.state < 3) Nav.stampRect(G, p.x, p.y, p.w, p.h, 2);
    for (const s of G.structs) Build.stamp(G, s);
    G.navVersion = (G.navVersion || 0) + 1; G.fieldCache = new Map();
  },
  baseV(G, i) { return (!walkTerr(G.md.terr[i]) || G.md.closed[i]) ? 1 : 0; },
  stampRect(G, x, y, w, h, v) { const W = G.md.W; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < G.md.H) G.nav[yy * W + xx] = v; },
  cost(G, i) { return G.nav[i] ? UNREACH : G.lowc[i] ? LOW_COST : 1; },
  // cambio local: solo se tocan las casillas afectadas y solo recalculan ruta los grupos cuyo camino las cruzaba
  edit(G, cells, fn) {
    if (!cells || !cells.length) return;
    const before = cells.map(i => Nav.cost(G, i));
    for (const i of cells) fn(i);
    const up = new Set(), down = [];
    cells.forEach((i, k) => { const a = Nav.cost(G, i); if (a > before[k]) up.add(i); else if (a < before[k]) down.push(i); });
    if (!up.size && !down.length) return;
    G.navVersion = (G.navVersion || 0) + 1; G.fieldCache.clear();
    const P = G.cfg.faction, hit = [];
    for (const gr of G.groups) {
      if (gr.dead || !gr.field || !gr.orders.length) continue;
      let dirty = false;
      if (up.size && Nav.walkHits(G, gr.field, gr.ax != null ? gr.ax : gr.x, gr.ay != null ? gr.ay : gr.y, up)) { dirty = true; if (gr.fac === P) hit.push(gr); }
      if (!dirty) for (const i of down) if (Nav.improves(G, gr.field, i, gr)) { dirty = true; break; }
      if (dirty) gr.fieldDirty = true;
    }
    if (hit.length && !G.demo && G.t - (G.lastRouteNote || -99) > 3) { G.lastRouteNote = G.t; const i = [...up][0], W = G.md.W;
      const names = [...new Set(hit.map(gr => UNIT_TYPES[gr.type].name))].join(', ');
      Sim.note(G, 'Barrera en el camino: ' + names + (hit.length > 1 ? ' recalculan' : ' recalcula') + ' la ruta', 'warn', P, { x: (i % W + .5) * TILE, y: (((i / W) | 0) + .5) * TILE }); }
  },
  // ¿el camino que marca el campo desde (x,y) pasa por alguna de estas casillas? (recorre los valores antiguos)
  walkHits(G, f, x, y, set) {
    const W = G.md.W, H = G.md.H; const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 0 || ty < 0 || tx >= W || ty >= H) return false;
    let i = ty * W + tx;
    for (let s = 0; s < 900; s++) {
      if (set.has(i)) return true; const v = f[i]; if (v === 0) return false;
      const x0 = i % W; let b = v, bj = -1;
      if (x0 > 0 && f[i - 1] < b) { b = f[i - 1]; bj = i - 1; }
      if (x0 < W - 1 && f[i + 1] < b) { b = f[i + 1]; bj = i + 1; }
      if (i >= W && f[i - W] < b) { b = f[i - W]; bj = i - W; }
      if (i < W * (H - 1) && f[i + W] < b) { b = f[i + W]; bj = i + W; }
      if (bj < 0) return false; i = bj;
    }
    return false;
  },
  // ¿abrir esta casilla acorta el camino del grupo? (une zonas con distancias muy distintas)
  improves(G, f, i, gr) {
    const W = G.md.W, N = W * G.md.H, x0 = i % W; let mn = UNREACH, mx = 0;
    for (const j of [x0 > 0 ? i - 1 : -1, x0 < W - 1 ? i + 1 : -1, i - W, i + W]) { if (j < 0 || j >= N) continue; const v = f[j]; if (v === UNREACH) continue; if (v < mn) mn = v; if (v > mx) mx = v; }
    const c = Nav.cost(G, i); if (mn === UNREACH || c === UNREACH || mx - mn <= 2 * c) return false;
    const gi = Math.floor((gr.ay != null ? gr.ay : gr.y) / TILE) * W + Math.floor((gr.ax != null ? gr.ax : gr.x) / TILE); const gv = f[gi];
    return gv === UNREACH || gv > mn + c;
  },
  blockedT(G, tx, ty) { if (tx < 0 || ty < 0 || tx >= G.md.W || ty >= G.md.H) return true; return G.nav[ty * G.md.W + tx] !== 0; },
  blockedPx(G, x, y) { return Nav.blockedT(G, Math.floor(x / TILE), Math.floor(y / TILE)); },
  // ¿la vista está tapada por un edificio? (para combate)
  sightBlockT(G, tx, ty) { if (tx < 0 || ty < 0 || tx >= G.md.W || ty >= G.md.H) return true; const i = ty * G.md.W + tx; return G.md.terr[i] === T_BUILD || G.nav[i] === 3; },
  // recorrido de casillas (DDA). mode: 'move' usa nav, 'sight' solo edificios/estructuras
  los(G, ax, ay, bx, by, mode) {
    let x = Math.floor(ax / TILE), y = Math.floor(ay / TILE); const x1 = Math.floor(bx / TILE), y1 = Math.floor(by / TILE);
    const dx = bx - ax, dy = by - ay; const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(TILE / dx) : 1e9, tdy = dy !== 0 ? Math.abs(TILE / dy) : 1e9;
    let tmx = dx !== 0 ? ((sx > 0 ? (x + 1) * TILE - ax : ax - x * TILE) / Math.abs(dx)) : 1e9;
    let tmy = dy !== 0 ? ((sy > 0 ? (y + 1) * TILE - ay : ay - y * TILE) / Math.abs(dy)) : 1e9;
    const test = mode === 'sight' ? Nav.sightBlockT : Nav.blockedT;
    let n = 0;
    while (!(x === x1 && y === y1) && n++ < 400) {
      if (tmx < tmy) { tmx += tdx; x += sx; } else { tmy += tdy; y += sy; }
      if (!(x === x1 && y === y1) && test(G, x, y)) return false;
    }
    return true;
  },
  // casilla libre más cercana (espiral)
  nearestFree(G, tx, ty, maxR) {
    if (!Nav.blockedT(G, tx, ty)) return [tx, ty];
    for (let r = 1; r <= (maxR || 12); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      if (!Nav.blockedT(G, tx + dx, ty + dy)) return [tx + dx, ty + dy];
    }
    return null;
  },
  // Campo de flujo desde una o varias casillas objetivo (en caché hasta que cambian las calles)
  field(G, goals) {
    const key = goals.length === 1 ? goals[0] : goals.slice(0, 8).join(',') + '#' + goals.length;
    const c = G.fieldCache.get(key);
    if (c) { c.used = G.tick; return c.f; }
    const f = Nav.distField(G, goals);
    if (G.fieldCache.size > 48) { // descarta el menos usado
      let oldK = null, oldU = Infinity; for (const [k2, v] of G.fieldCache) if (v.used < oldU) { oldU = v.used; oldK = k2; }
      G.fieldCache.delete(oldK);
    }
    G.fieldCache.set(key, { f, used: G.tick });
    return f;
  },
  // distancias (4 direcciones). Las barricadas bajas cuestan LOW_COST. Admite cambios hipotéticos sin tocar la rejilla:
  // xBlock bloquea, xLow cuenta como barricada baja, xFree cuenta como libre
  distField(G, goals, xBlock, xLow, xFree) {
    const W = G.md.W, N = W * G.md.H, nav = G.nav, low = G.lowc;
    const f = new Uint16Array(N).fill(UNREACH);
    const xb = G._xb || (G._xb = new Uint8Array(N)); const marks = [];
    const mark = (set, v) => { if (set) for (const i of set) { xb[i] = v; marks.push(i); } };
    mark(xBlock, 1); mark(xLow, 2); mark(xFree, 3);
    let weighted = marks.length && xLow && xLow.size > 0; if (!weighted) for (const s of G.structs) if (s.built && STRUCT_TYPES[s.type].low) { weighted = true; break; }
    const q = G._fq || (G._fq = new Int32Array(N));
    if (!weighted && !marks.length) {
      let h = 0, t = 0;
      for (const gi of goals) if (f[gi] === UNREACH) { f[gi] = 0; q[t++] = gi; }
      while (h < t) {
        const i = q[h++]; const d = f[i] + 1; const x = i % W;
        if (x > 0 && f[i - 1] === UNREACH && nav[i - 1] === 0) { f[i - 1] = d; q[t++] = i - 1; }
        if (x < W - 1 && f[i + 1] === UNREACH && nav[i + 1] === 0) { f[i + 1] = d; q[t++] = i + 1; }
        if (i >= W && f[i - W] === UNREACH && nav[i - W] === 0) { f[i - W] = d; q[t++] = i - W; }
        if (i < N - W && f[i + W] === UNREACH && nav[i + W] === 0) { f[i + W] = d; q[t++] = i + W; }
      }
      return f;
    }
    const cost = j => { const x = xb[j]; if (x === 1) return 0; if (x === 3) return 1; if (nav[j]) return 0; return (x === 2 || low[j]) ? LOW_COST : 1; }; // 0 = no transitable
    if (!weighted) {
      let h = 0, t = 0;
      for (const gi of goals) if (f[gi] === UNREACH) { f[gi] = 0; q[t++] = gi; }
      while (h < t) { const i = q[h++]; const d = f[i] + 1; const x = i % W;
        if (x > 0 && f[i - 1] === UNREACH && cost(i - 1)) { f[i - 1] = d; q[t++] = i - 1; }
        if (x < W - 1 && f[i + 1] === UNREACH && cost(i + 1)) { f[i + 1] = d; q[t++] = i + 1; }
        if (i >= W && f[i - W] === UNREACH && cost(i - W)) { f[i - W] = d; q[t++] = i - W; }
        if (i < N - W && f[i + W] === UNREACH && cost(i + W)) { f[i + W] = d; q[t++] = i + W; } }
    } else { // Dial: cubetas circulares para costes 1..LOW_COST
      const K = LOW_COST + 1; const B = []; for (let k = 0; k < K; k++) B.push([]);
      let pending = 0; for (const gi of goals) if (f[gi] === UNREACH) { f[gi] = 0; B[0].push(gi); pending++; }
      const relax = (j, d) => { if (f[j] <= d) return; const c = cost(j); if (!c) return; const nd = d + c; if (nd < f[j] && nd < UNREACH) { f[j] = nd; B[nd % K].push(j); pending++; } };
      for (let d = 0, idle = 0; pending > 0 && idle <= K; d++) {
        const items = B[d % K]; if (!items.length) { idle++; continue; } idle = 0; B[d % K] = []; pending -= items.length;
        for (const i of items) { if (f[i] !== d) continue; const x = i % W;
          if (x > 0) relax(i - 1, d); if (x < W - 1) relax(i + 1, d); if (i >= W) relax(i - W, d); if (i < N - W) relax(i + W, d); }
      }
    }
    for (const i of marks) xb[i] = 0;
    return f;
  },
  // dirección de descenso del campo para una posición en píxeles
  flowDir(G, f, x, y) {
    const W = G.md.W; const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= W || ty >= G.md.H) return null;
    const i = ty * W + tx; let best = f[i], bx = 0, by = 0;
    if (best === UNREACH) { // fuera del campo: buscar vecino alcanzable
      best = UNREACH - 1;
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = tx + dx, ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= G.md.H) continue;
      const j = ny * W + nx; if (G.nav[j]) continue;
      if (dx && dy && (G.nav[ty * W + nx] || G.nav[ny * W + tx])) continue;
      const v = f[j] + (dx && dy ? 0.4 : 0);
      if (v < best) { best = v; bx = dx; by = dy; }
    }
    if (!bx && !by) return null;
    const cx = (tx + bx + 0.5) * TILE, cy = (ty + by + 0.5) * TILE;
    const ddx = cx - x, ddy = cy - y, L = Math.hypot(ddx, ddy) || 1;
    return [ddx / L, ddy / L];
  },
  // traza un camino aproximado siguiendo el campo (solo para mostrarlo)
  trace(G, f, x, y, maxSteps) {
    const pts = [[x, y]]; let px = x, py = y;
    for (let s = 0; s < (maxSteps || 300); s++) {
      const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE); const v = f[ty * G.md.W + tx];
      if (v === 0 || v === UNREACH) break;
      const d = Nav.flowDir(G, f, px, py); if (!d) break;
      px += d[0] * TILE; py += d[1] * TILE; if (s % 3 === 2) pts.push([px, py]);
    }
    pts.push([px, py]); return pts;
  },
  // ¿siguen conectados los puntos clave si se bloquean estas casillas?
  connectivityOK(G, extra) {
    const W = G.md.W, H = G.md.H, N = W * H;
    const blk = i => G.nav[i] !== 0 || extra.has(i);
    const keyPts = [];
    for (const f of ['rev', 'pol']) for (const sp of G.fac[f].spawns) { const nf = Nav.nearestFree(G, sp.tx, sp.ty, 6); if (nf) keyPts.push(nf[1] * W + nf[0]); } // (puede haber un coche encima)
    if (!keyPts.length) return { ok: true };
    const start = keyPts[0]; if (blk(start)) return { ok: false, why: 'Bloquea un acceso de aparición' };
    const seen = new Uint8Array(N); const q = G._cq || (G._cq = new Int32Array(N)); let h = 0, t = 0; q[t++] = start; seen[start] = 1;
    while (h < t) { const i = q[h++]; const x = i % W;
      if (x > 0 && !seen[i - 1] && !blk(i - 1)) { seen[i - 1] = 1; q[t++] = i - 1; }
      if (x < W - 1 && !seen[i + 1] && !blk(i + 1)) { seen[i + 1] = 1; q[t++] = i + 1; }
      if (i >= W && !seen[i - W] && !blk(i - W)) { seen[i - W] = 1; q[t++] = i - W; }
      if (i < N - W && !seen[i + W] && !blk(i + W)) { seen[i + W] = 1; q[t++] = i + W; } }
    for (const k of keyPts) if (!seen[k]) return { ok: false, why: 'Bloquearía todos los accesos de aparición' };
    for (const m of G.members) { if (m.down) continue; const tx = Math.floor(m.x / TILE), ty = Math.floor(m.y / TILE); const i = ty * W + tx; if (extra.has(i)) continue; if (!seen[i] && !G.nav[i]) return { ok: false, why: 'Encerraría a unidades' }; }
    for (const s of G.sectors) { const nf = Nav.nearestFree(G, s.cx, s.cy, 6); if (!nf) continue; const i = nf[1] * W + nf[0]; if (!seen[i] && !extra.has(i)) return { ok: false, why: 'Dejaría un sector inaccesible' }; } // el centro puede caer sobre un coche aparcado
    return { ok: true };
  }
};

