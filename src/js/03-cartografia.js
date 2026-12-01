// =====================================================================
// CARTOGRAFÍA — formato vectorial, generador ficticio, lectura OSM,
// rasterizado a casillas, mobiliario y conectividad
// =====================================================================
// Terreno
const T_GRASS = 0, T_ROAD = 1, T_WALK = 2, T_PLAZA = 3, T_BUILD = 4, T_WATER = 5, T_PATIO = 6, T_FOOT = 7;
const T_NAMES = ['Parque', 'Calzada', 'Acera', 'Plaza', 'Edificio', 'Agua', 'Patio', 'Zona peatonal'];

// ---------------------------------------------------------------------
// Generador de ciudad ficticia (mismo formato vectorial que OSM)
// ---------------------------------------------------------------------
const FICT_STREETS = ['Calle Mayor', 'Calle Nueva', 'Calle del Horno', 'Calle de los Tilos', 'Calle del Molino', 'Calle Ancha',
  'Calle Estrecha', 'Calle del Pozo', 'Calle de las Huertas', 'Calle del Tejar', 'Calle de la Fuente', 'Calle del Lino',
  'Calle de los Arcos', 'Calle del Puente', 'Kale Berria', 'Calle de la Ronda', 'Calle del Mercado', 'Calle de los Olmos',
  'Calle del Carmen Ficticio', 'Calle de la Imprenta', 'Calle del Ferial', 'Calle de las Eras'];
// ---- versión 2 del mapa ficticio: terreno con cuellos de botella reales
// casco antiguo: 2×2 manzanas sin cuadrícula, casas pequeñas, callejas estrechas y una plazuela con dos accesos
function fictOldTown(R, blocks, nx, ny, N, feats) {
  const ok = b => b.i >= 1 && b.j >= 1 && b.i + 1 <= nx - 3 && b.j + 1 <= ny - 4;
  const at = (i, j) => blocks.find(b => b.i === i && b.j === j);
  const cands = blocks.filter(b => ok(b) && [at(b.i, b.j), at(b.i + 1, b.j), at(b.i, b.j + 1), at(b.i + 1, b.j + 1)].every(q => q && !q.park && !q.plaza));
  if (!cands.length) return null;
  // lejos de la avenida diagonal (de N(1,ny-2) a N(nx-2,1))
  const A = N(1, ny - 2), B = N(nx - 2, 1);
  const dAv = (x, y) => { const dx = B[0] - A[0], dy = B[1] - A[1]; const t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(A[0] + t * dx - x, A[1] + t * dy - y); };
  cands.sort((p, q) => dAv(...N(q.i + 1, q.j + 1)) - dAv(...N(p.i + 1, p.j + 1)));
  const b0 = cands[Math.min(cands.length - 1, R.int(0, 2))]; const i0 = b0.i, j0 = b0.j;
  for (const q of [at(i0, j0), at(i0 + 1, j0), at(i0, j0 + 1), at(i0 + 1, j0 + 1)]) q.old = true;
  // fuera las calles interiores de la cuadrícula
  for (let k = feats.length - 1; k >= 0; k--) { const f = feats[k];
    if (f.gv && f.gv[0] === i0 + 1 && (f.gv[1] === j0 || f.gv[1] === j0 + 1)) feats.splice(k, 1);
    else if (f.gh && f.gh[1] === j0 + 1 && (f.gh[0] === i0 || f.gh[0] === i0 + 1)) feats.splice(k, 1); }
  // cuadrilátero de la zona (contraído para no pisar las calles que la rodean) y punto por coordenadas bilineales
  const c = [N(i0, j0), N(i0 + 2, j0), N(i0 + 2, j0 + 2), N(i0, j0 + 2)];
  const cx = (c[0][0] + c[2][0]) / 2, cy = (c[0][1] + c[2][1]) / 2;
  const q = c.map(p => { const dx = cx - p[0], dy = cy - p[1], L = Math.hypot(dx, dy) || 1; return [p[0] + dx / L * 12, p[1] + dy / L * 12]; });
  const P = (u, v) => [q[0][0] * (1 - u) * (1 - v) + q[1][0] * u * (1 - v) + q[2][0] * u * v + q[3][0] * (1 - u) * v, q[0][1] * (1 - u) * (1 - v) + q[1][1] * u * (1 - v) + q[2][1] * u * v + q[3][1] * (1 - u) * v];
  // casas: rejilla irregular
  const nu = 9, nv = 7; const us = [0], vs = [0];
  for (let k = 1; k < nu; k++) us.push(k / nu + R.range(-0.025, 0.025)); us.push(1);
  for (let k = 1; k < nv; k++) vs.push(k / nv + R.range(-0.03, 0.03)); vs.push(1);
  for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const p1 = P(us[a], vs[b]), p2 = P(us[a + 1], vs[b]), p3 = P(us[a + 1], vs[b + 1]), p4 = P(us[a], vs[b + 1]); feats.push({ k: 'b', p: [...p1, ...p2, ...p3, ...p4] }); }
  // callejas: dos de este a oeste y dos de norte a sur, serpenteantes, que salen a las calles de alrededor
  const lane = (fixed, isU, n) => { const pts = []; for (let k = 0; k <= 6; k++) { const t = -0.12 + k * (1.24 / 6); const w = fixed + (k > 0 && k < 6 ? R.range(-0.05, 0.05) : 0); pts.push(...(isU ? P(t, w) : P(w, t))); } feats.push({ k: 'al', p: pts, wd: 4, n }); };
  const names = ['Calleja del Horno', 'Calleja de las Tejas', 'Calleja del Arco', 'Calleja del Pozo'];
  lane(0.27, true, names[0]); lane(0.73, true, names[1]); lane(0.26, false, names[2]); lane(0.76, false, names[3]);
  // plazuela en el centro con dos accesos (oeste y sur)
  const pc = P(0.52, 0.5), r = 8; feats.push({ k: 'alp', p: [pc[0] - r, pc[1] - r, pc[0] + r, pc[1] - r, pc[0] + r, pc[1] + r, pc[0] - r, pc[1] + r] });
  feats.push({ k: 'al', p: [...P(0.26, 0.5), ...pc], wd: 4, n: 'Calleja del Pozo' }); feats.push({ k: 'al', p: [...pc, ...P(0.52, 0.73)], wd: 4, n: 'Calleja del Pozo' });
  feats.push({ k: 'n', x: pc[0], y: pc[1] - 3, n: 'Plazuela del Pozo' }); feats.push({ k: 'n', x: P(0.5, 0.15)[0], y: P(0.5, 0.15)[1], n: 'Casco Viejo' });
  return { i0, j0 };
}
// puentes, calles sin salida, calles suprimidas de verdad y una plaza con dos accesos
function fictIrregular(R, feats, blocks, nx, ny, N, W, H, inset, old) {
  const river = feats.find(f => f.k === 'wl'); const rp = river.p;
  const riverAt = x => { for (let i = 0; i + 3 < rp.length; i += 2) if (x >= rp[i] && x <= rp[i + 2]) return rp[i + 1] + (rp[i + 3] - rp[i + 1]) * (x - rp[i]) / (rp[i + 2] - rp[i]); return rp[1]; };
  const bridges = new Set([Math.round((nx - 1) * 0.3), Math.round((nx - 1) * 0.72)]);
  const fill = (ax, ay, bx, by, half, t0, t1) => { // edificios que cierran el pasillo de una calle entre t0 y t1 metros
    const L = Math.hypot(bx - ax, by - ay); if (t1 - t0 < 6) return; const ux = (bx - ax) / L, uy = (by - ay) / L, px = -uy * half, py = ux * half;
    for (let t = t0; t < t1 - 1; t += 14) { const e = Math.min(t1, t + 14); const p = [ax + ux * t, ay + uy * t], q = [ax + ux * e, ay + uy * e];
      feats.push({ k: 'b', p: [p[0] + px, p[1] + py, q[0] + px, q[1] + py, q[0] - px, q[1] - py, p[0] - px, p[1] - py] }); } };
  // pasillos de las calles suprimidas en la cuadrícula: se cierran con edificios (antes quedaban como patio transitable)
  const have = new Set(feats.filter(f => f.gv || f.gh).map(f => f.gv ? 'v' + f.gv : 'h' + f.gh));
  const inOld = (i, j) => old && i >= old.i0 && i <= old.i0 + 2 && j >= old.j0 && j <= old.j0 + 2;
  const corridor = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, L }; };
  for (let i = 1; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) if (!have.has('v' + [i, j]) && !inOld(i, j) && !inOld(i, j + 1)) { const c = corridor(N(i, j), N(i, j + 1)); if (Math.max(c.a[1], c.b[1]) < riverAt(c.a[0]) - 20) fill(c.a[0], c.a[1], c.b[0], c.b[1], 10, 11, c.L - 11); }
  for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) if (!have.has('h' + [i, j]) && !inOld(i, j) && !inOld(i + 1, j)) { const c = corridor(N(i, j), N(i + 1, j)); if (Math.max(c.a[1], c.b[1]) < riverAt(c.a[0]) - 20) fill(c.a[0], c.a[1], c.b[0], c.b[1], 10, 11, c.L - 11); }
  for (let k = feats.length - 1; k >= 0; k--) { const f = feats[k]; if (f.k !== 'r') continue;
    const [ax, ay, bx, by] = f.p;
    // calles verticales que cruzan el río: solo quedan dos puentes; el resto termina en la orilla
    if (f.gv) { const ry = riverAt((ax + bx) / 2), lo = Math.min(ay, by), hi = Math.max(ay, by);
      if (lo < ry - 6 && hi > ry + 6 && !bridges.has(f.gv[0])) { const top = ay < by ? [ax, ay] : [bx, by], bot = ay < by ? [bx, by] : [ax, ay];
        feats.splice(k, 1, Object.assign({}, f, { p: [top[0], top[1], (ax + bx) / 2, ry - 11] }), Object.assign({}, f, { p: [(ax + bx) / 2, ry + 11, bot[0], bot[1]] })); continue; } }
    // paseo junto al río: fuera (lo tapa el agua)
    if (f.gh && Math.abs(ay - riverAt(ax)) < 12 && Math.abs(by - riverAt(bx)) < 12) { feats.splice(k, 1); continue; }
    if (!(f.gv || f.gh)) continue; const g = f.gv || f.gh; const L = Math.hypot(bx - ax, by - ay);
    const inner = g[0] >= 1 && g[1] >= 1 && g[0] <= nx - 3 && g[1] <= ny - 4 && (ay < riverAt(ax) - 20 && by < riverAt(bx) - 20);
    if (!inner || L < 30) continue;
    const r = R.next();
    if (r < 0.10) { feats.splice(k, 1); fill(ax, ay, bx, by, 10, 11, L - 11); } // calle cerrada: manzanas unidas
    else if (r < 0.22) { const keep = L * R.range(0.4, 0.55); const fromA = R.chance(0.5); // calle sin salida
      if (fromA) { f.p = [ax, ay, ax + (bx - ax) * keep / L, ay + (by - ay) * keep / L]; fill(ax, ay, bx, by, 10, keep + 1, L - 11); }
      else { f.p = [bx + (ax - bx) * keep / L, by + (ay - by) * keep / L, bx, by]; fill(bx, by, ax, ay, 10, keep + 1, L - 11); } }
  }
  // Plaza Nueva: rodeada de edificios con solo dos accesos
  const pb = blocks.find(b => b.plaza === 'Plaza Nueva'); if (pb) {
    const o = inset(pb.c, 9), iq = inset(pb.c, 15); const gaps = new Set([R.int(0, 3)]); let g2; do { g2 = R.int(0, 3); } while (gaps.has(g2)); gaps.add(g2);
    for (let sd = 0; sd < 4; sd++) { const a = o[sd], b = o[(sd + 1) % 4], c = iq[(sd + 1) % 4], d = iq[sd];
      if (!gaps.has(sd)) { feats.push({ k: 'b', p: [...a, ...b, ...c, ...d] }); continue; }
      const m0 = 0.42, m1 = 0.58, lp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      feats.push({ k: 'b', p: [...a, ...lp(a, b, m0), ...lp(d, c, m0), ...d] }); feats.push({ k: 'b', p: [...lp(a, b, m1), ...b, ...c, ...lp(d, c, m1)] }); } }
}

function generateFictionalCity(seed, ver) {
  ver = ver || 2;
  const R = new RNG(seed ^ 0x51ab), R2 = new RNG(seed ^ 0x2a7e); // R2: solo para la versión 2 (no altera la 1)
  const W = 576, H = 416;
  const feats = [];
  // líneas de la cuadrícula
  const xs = [-30], ys = [-30];
  let x = R.range(8, 30); while (x < W + 30) { xs.push(x); x += R.range(44, 74); } xs.push(W + 30);
  let y = R.range(8, 30); while (y < H + 30) { ys.push(y); y += R.range(42, 66); } ys.push(H + 30);
  const nx = xs.length, ny = ys.length;
  const node = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
    node.push([Math.round((xs[i] + (edge ? 0 : R.range(-6, 6))) * 2) / 2, Math.round((ys[j] + (edge ? 0 : R.range(-6, 6))) * 2) / 2]);
  }
  const N = (i, j) => node[j * nx + i];
  // anchura de cada línea
  const wx = xs.map((_, i) => R.chance(0.25) ? 11 : R.chance(0.5) ? 7 : 6);
  const wy = ys.map((_, j) => R.chance(0.25) ? 11 : R.chance(0.5) ? 7 : 6);
  // calles suprimidas (fusionan manzanas)
  const removedH = new Set(), removedV = new Set();
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 2; i++) if (R.chance(0.12)) removedH.add(i + ',' + j);
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 2; j++) if (R.chance(0.12)) removedV.add(i + ',' + j);
  const namesV = xs.map(() => R.pick(FICT_STREETS)), namesH = ys.map(() => R.pick(FICT_STREETS));
  // tramos verticales: (i,j)->(i,j+1); horizontales (i,j)->(i+1,j)
  for (let i = 1; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) {
    if (removedV.has(i + ',' + j)) continue;
    const a = N(i, j), b = N(i, j + 1);
    feats.push({ k: 'r', p: [a[0], a[1], b[0], b[1]], wd: wx[i], n: namesV[i], c: wx[i] >= 7 || R.chance(0.7) ? 'car' : 'foot', gv: [i, j] });
  }
  for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (removedH.has(i + ',' + j)) continue;
    const a = N(i, j), b = N(i + 1, j);
    feats.push({ k: 'r', p: [a[0], a[1], b[0], b[1]], wd: wy[j], n: namesH[j], c: 'car', gh: [i, j] });
  }
  // avenida diagonal
  {
    const a = N(1, ny - 2), b = N(nx - 2, 1);
    feats.push({ k: 'r', p: [a[0], a[1], b[0], b[1]], wd: 12, n: 'Avenida del Río', c: 'car' });
  }
  // río con dos puentes (los puentes son las calles que lo cruzan)
  const riverY = H - R.range(26, 40);
  feats.push({ k: 'wl', p: [-20, riverY + R.range(-6, 6), W * 0.35, riverY + R.range(-8, 8), W * 0.7, riverY + R.range(-8, 8), W + 20, riverY + R.range(-6, 6)], wd: 14 });
  // manzanas
  const blocks = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    blocks.push({ i, j, c: [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)] });
  }
  // elegir parque y plazas
  const inner = blocks.filter(b => b.i > 0 && b.j > 0 && b.i < nx - 2 && b.j < ny - 3);
  const parkB = R.pick(inner); parkB.park = true;
  let plazaB; do { plazaB = R.pick(inner); } while (plazaB === parkB); plazaB.plaza = 'Plaza Nueva';
  let plaza2; do { plaza2 = R.pick(inner); } while (plaza2 === parkB || plaza2 === plazaB); plaza2.plaza = 'Plaza del Mercado';
  const inset = (c, d) => { // contrae un cuadrilátero d metros hacia su centro
    const cx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, cy = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4;
    return c.map(p => { const dx = cx - p[0], dy = cy - p[1], L = Math.hypot(dx, dy) || 1; return [p[0] + dx / L * d * 1.3, p[1] + dy / L * d * 1.3]; });
  };
  const old = ver >= 2 ? fictOldTown(R2, blocks, nx, ny, N, feats) : null;
  for (const b of blocks) {
    if (b.old) continue;
    if (b.park) { const q = inset(b.c, 6); feats.push({ k: 'pa', p: q.flat(), n: 'Parque de los Sauces' }); feats.push({ k: 'n', x: (q[0][0] + q[2][0]) / 2, y: (q[0][1] + q[2][1]) / 2, n: 'Parque de los Sauces' }); continue; }
    if (b.plaza) { const q = inset(b.c, 5); feats.push({ k: 'pl', p: q.flat(), n: b.plaza }); feats.push({ k: 'n', x: (q[0][0] + q[2][0]) / 2, y: (q[0][1] + q[2][1]) / 2, n: b.plaza });
      // soportales: algunos edificios en una esquina
      continue; }
    const outer = inset(b.c, 9);
    const depth = R.range(9, 14);
    // parcelas a lo largo de cada lado
    for (let s = 0; s < 4; s++) {
      const p0 = outer[s], p1 = outer[(s + 1) % 4];
      const ex = p1[0] - p0[0], ey = p1[1] - p0[1], L = Math.hypot(ex, ey); if (L < 8) continue;
      const ux = ex / L, uy = ey / L;
      // normal hacia dentro
      const cx = (outer[0][0] + outer[2][0]) / 2, cy = (outer[0][1] + outer[2][1]) / 2;
      let nx2 = -uy, ny2 = ux; if ((cx - p0[0]) * nx2 + (cy - p0[1]) * ny2 < 0) { nx2 = -nx2; ny2 = -ny2; }
      let t = 0;
      while (t < L - (ver >= 2 ? 0.5 : 3)) {
        const len = Math.min(L - t, R.range(9, 20));
        if (R.chance(0.08) && t > 4 && L - t > 10 && ver < 2) { t += 3; continue; } // pasaje al patio (en la versión 2 las manzanas son cerradas)
        const a = [p0[0] + ux * t, p0[1] + uy * t], bq = [p0[0] + ux * (t + len), p0[1] + uy * (t + len)];
        const d = depth + R.range(-2, 2);
        feats.push({ k: 'b', p: [a[0], a[1], bq[0], bq[1], bq[0] + nx2 * d, bq[1] + ny2 * d, a[0] + nx2 * d, a[1] + ny2 * d] });
        t += len;
      }
    }
    // patio interior: a veces zona verde
    if (R.chance(0.25)) { const q = inset(outer, depth + 4); feats.push({ k: 'pa', p: q.flat() }); }
  }
  if (ver >= 2) fictIrregular(R2, feats, blocks, nx, ny, N, W, H, inset, old);
  // eliminar edificios que pisan la avenida diagonal o el río
  const segDist = (px, py, p, i) => { const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3]; const dx = bx - ax, dy = by - ay; let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1); t = clamp(t, 0, 1); return Math.hypot(ax + t * dx - px, ay + t * dy - py); };
  const cutters = feats.filter(f => (f.k === 'r' && f.wd >= 12) || f.k === 'wl');
  const clean = feats.filter(f => {
    if (f.k !== 'b') return true;
    for (const c of cutters) { const lim = c.wd / 2 + (c.k === 'wl' ? 4 : 6.5);
      for (let v = 0; v < f.p.length; v += 2) for (let i = 0; i + 3 < c.p.length; i += 2) if (segDist(f.p[v], f.p[v + 1], c.p, i) < lim) return false;
      let cx = 0, cy = 0; for (let v = 0; v < f.p.length; v += 2) { cx += f.p[v]; cy += f.p[v + 1]; } cx /= f.p.length / 2; cy /= f.p.length / 2;
      for (let i = 0; i + 3 < c.p.length; i += 2) if (segDist(cx, cy, c.p, i) < lim) return false; }
    return true;
  });
  feats.length = 0; feats.push(...clean);
  // redondeo
  for (const f of feats) { if (f.p) f.p = f.p.map(v => Math.round(v * 2) / 2); delete f.gv; delete f.gh; }
  return { v: 1, gen: ver, name: 'Ciudad ficticia (escenario provisional)', source: 'ficticio', seed,
    attribution: 'Escenario generado proceduralmente. NO es cartografía real.',
    note: 'Ciudad inventada: no representa Vitoria-Gasteiz ni ningún lugar real.', w: W, h: H, feats };
}

// ---------------------------------------------------------------------
// Lectura de datos OSM (Overpass JSON, XML .osm, GeoJSON)
// ---------------------------------------------------------------------
function classifyTags(t) {
  if (!t) return null;
  if (t.building && t.building !== 'no') { const ik = INST_KIND[t.amenity] || (t.office === 'government' ? (t.government === 'legislative' ? 'parliament' : 'government') : null) || (/^(government|civic|townhall|public)$/.test(t.building) ? 'government' : null); return ik ? { k: 'b', inst: INST_KIND[ik] || ik } : { k: 'b' }; }
  if (t.highway) {
    const h = t.highway;
    if (t.tunnel === 'yes' || t.tunnel === 'building_passage' && false) return null;
    if (t.area === 'yes' && (h === 'pedestrian' || h === 'footway')) return { k: 'pl' };
    const W = { motorway: 14, trunk: 13, primary: 11, secondary: 10, tertiary: 8, unclassified: 7, residential: 7, living_street: 6, service: 4.5, motorway_link: 8, trunk_link: 8, primary_link: 8, secondary_link: 7, tertiary_link: 7 };
    const F = { pedestrian: 6, footway: 3, path: 3, cycleway: 3, steps: 3, track: 3, bridleway: 3, corridor: 0 };
    if (W[h]) return { k: 'r', wd: W[h], c: 'car' };
    if (F[h]) return { k: 'r', wd: F[h], c: 'foot' };
    return null;
  }
  if (t.place === 'square') return { k: 'pl' };
  if (t.area === 'yes' && t.highway === 'pedestrian') return { k: 'pl' };
  if (t.amenity === 'parking') return { k: 'pl', parking: true };
  if (/^(park|garden|playground|pitch|dog_park|common)$/.test(t.leisure || '') || /^(grass|recreation_ground|village_green|meadow|forest|flowerbed|allotments)$/.test(t.landuse || '') || /^(wood|scrub|grassland|heath)$/.test(t.natural || '')) return { k: 'pa' };
  if (t.natural === 'water' || t.landuse === 'reservoir' || t.landuse === 'basin' || t.waterway === 'riverbank') return { k: 'wa' };
  if (t.waterway === 'river') return { k: 'wl', wd: 12 };
  if (t.waterway === 'canal') return { k: 'wl', wd: 7 };
  if (t.waterway === 'stream') return { k: 'wl', wd: 3 };
  return null;
}
function mPerDeg(lat) { const p = lat * Math.PI / 180; return { lat: 111132.92 - 559.82 * Math.cos(2 * p), lon: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p) }; }

// elementos: lista de {tags, rings:[[lat,lon,...]], closed:bool, role} ya resueltos
function buildVectorMap(items, bbox, meta) {
  // bbox: {s,w,n,e}
  let { s, w, n, e } = bbox;
  const k = mPerDeg((s + n) / 2);
  let Wm = (e - w) * k.lon, Hm = (n - s) * k.lat;
  let cropped = false;
  if (Wm > MAX_AREA_M.w || Hm > MAX_AREA_M.h) { // recorte centrado
    const cLat = (s + n) / 2, cLon = (w + e) / 2;
    const hw = Math.min(Wm, MAX_AREA_M.w) / 2 / k.lon, hh = Math.min(Hm, MAX_AREA_M.h) / 2 / k.lat;
    w = cLon - hw; e = cLon + hw; s = cLat - hh; n = cLat + hh; cropped = true;
    Wm = (e - w) * k.lon; Hm = (n - s) * k.lat;
  }
  const P = (lat, lon) => [Math.round((lon - w) * k.lon * 2) / 2, Math.round((n - lat) * k.lat * 2) / 2];
  const feats = [];
  const inBox = (pts) => { // algún tramo toca el área (no basta con los vértices)
    if (pts.length === 2) return pts[0] > -40 && pts[0] < Wm + 40 && pts[1] > -40 && pts[1] < Hm + 40;
    for (let i = 0; i + 3 < pts.length; i += 2) { const x0 = Math.min(pts[i], pts[i + 2]), x1 = Math.max(pts[i], pts[i + 2]), y0 = Math.min(pts[i + 1], pts[i + 3]), y1 = Math.max(pts[i + 1], pts[i + 3]);
      if (x1 > -40 && x0 < Wm + 40 && y1 > -40 && y0 < Hm + 40) return true; }
    return false; };
  let counts = { b: 0, r: 0, pa: 0, pl: 0, wa: 0, wl: 0 };
  for (const it of items) {
    const cls = classifyTags(it.tags); if (!cls) continue;
    for (const ring of it.rings) {
      let pts = []; for (let i = 0; i < ring.length; i += 2) pts.push(...P(ring[i], ring[i + 1]));
      if (pts.length < 4 || !inBox(pts)) continue;
      const isArea = cls.k !== 'r' && cls.k !== 'wl';
      pts = simplifyPath(pts, cls.k === 'b' ? 0.6 : 1.0);
      if (isArea && pts.length < 6) continue;
      let kk = cls.k;
      if (kk === 'b' && it.role === 'inner') kk = 'bh';
      if ((kk === 'pa' || kk === 'pl' || kk === 'wa') && it.role === 'inner') continue;
      const f = { k: kk, p: pts };
      if (cls.wd) f.wd = cls.wd; if (cls.c) f.c = cls.c; if (cls.inst && kk === 'b') f.inst = cls.inst;
      if (it.tags.name) f.n = String(it.tags.name).slice(0, 40);
      feats.push(f); counts[cls.k] = (counts[cls.k] || 0) + 1;
      if ((kk === 'pl' || kk === 'pa') && it.tags.name && !cls.parking) { // etiqueta en el centroide
        let cx = 0, cy = 0; const m = pts.length / 2; for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cy += pts[i + 1]; }
        feats.push({ k: 'n', x: cx / m, y: cy / m, n: String(it.tags.name).slice(0, 40) });
      }
    }
  }
  return { vmap: { v: 1, privPatio: true, name: meta.name, source: meta.source, attribution: '© colaboradores de OpenStreetMap — datos bajo licencia ODbL (openstreetmap.org/copyright)',
    note: meta.note || '', date: meta.date || new Date().toISOString().slice(0, 10), bbox: { s, w, n, e }, w: Math.round(Wm), h: Math.round(Hm), feats }, counts, cropped };
}

function parseOverpassJSON(json) {
  if (!json || !Array.isArray(json.elements)) throw new Error('Respuesta sin elementos');
  const items = []; let bbox = { s: 90, w: 180, n: -90, e: -180 };
  const grow = (lat, lon) => { if (lat < bbox.s) bbox.s = lat; if (lat > bbox.n) bbox.n = lat; if (lon < bbox.w) bbox.w = lon; if (lon > bbox.e) bbox.e = lon; };
  for (const el of json.elements) {
    if (el.type === 'way' && el.geometry) {
      const r = []; for (const g of el.geometry) { if (!g) continue; r.push(g.lat, g.lon); grow(g.lat, g.lon); }
      items.push({ tags: el.tags || {}, rings: [r] });
    } else if (el.type === 'relation' && el.members) {
      for (const m of el.members) if (m.type === 'way' && m.geometry) {
        const r = []; for (const g of m.geometry) { if (!g) continue; r.push(g.lat, g.lon); }
        items.push({ tags: el.tags || {}, rings: [r], role: m.role });
      }
    }
  }
  if (json.bounds) bbox = { s: json.bounds.minlat, w: json.bounds.minlon, n: json.bounds.maxlat, e: json.bounds.maxlon };
  return { items, bbox };
}
function parseOSMXML(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('XML no válido');
  const nodes = new Map(); let bbox = null;
  const b = doc.querySelector('bounds'); if (b) bbox = { s: +b.getAttribute('minlat'), w: +b.getAttribute('minlon'), n: +b.getAttribute('maxlat'), e: +b.getAttribute('maxlon') };
  for (const nd of doc.getElementsByTagName('node')) nodes.set(nd.getAttribute('id'), [+nd.getAttribute('lat'), +nd.getAttribute('lon')]);
  const tagsOf = el => { const t = {}; for (const tg of el.getElementsByTagName('tag')) t[tg.getAttribute('k')] = tg.getAttribute('v'); return t; };
  const wayRing = new Map(); const items = [];
  for (const w of doc.getElementsByTagName('way')) {
    const r = []; for (const nd of w.getElementsByTagName('nd')) { const p = nodes.get(nd.getAttribute('ref')); if (p) r.push(p[0], p[1]); }
    wayRing.set(w.getAttribute('id'), r); items.push({ tags: tagsOf(w), rings: [r] });
  }
  for (const rel of doc.getElementsByTagName('relation')) {
    const t = tagsOf(rel); for (const m of rel.getElementsByTagName('member')) if (m.getAttribute('type') === 'way') {
      const r = wayRing.get(m.getAttribute('ref')); if (r) items.push({ tags: t, rings: [r], role: m.getAttribute('role') });
    }
  }
  if (!bbox) { bbox = { s: 90, w: 180, n: -90, e: -180 }; for (const p of nodes.values()) { bbox.s = Math.min(bbox.s, p[0]); bbox.n = Math.max(bbox.n, p[0]); bbox.w = Math.min(bbox.w, p[1]); bbox.e = Math.max(bbox.e, p[1]); } }
  return { items, bbox };
}
function parseGeoJSON(json) {
  const feats = json.type === 'FeatureCollection' ? json.features : json.type === 'Feature' ? [json] : null;
  if (!feats) throw new Error('GeoJSON sin FeatureCollection');
  const items = []; const bbox = { s: 90, w: 180, n: -90, e: -180 };
  const ring = coords => { const r = []; for (const c of coords) { r.push(c[1], c[0]); bbox.s = Math.min(bbox.s, c[1]); bbox.n = Math.max(bbox.n, c[1]); bbox.w = Math.min(bbox.w, c[0]); bbox.e = Math.max(bbox.e, c[0]); } return r; };
  for (const f of feats) {
    if (!f || !f.geometry) continue; const p = f.properties || {}; const tags = p.tags && typeof p.tags === 'object' ? p.tags : p;
    const g = f.geometry;
    if (g.type === 'Polygon') g.coordinates.forEach((c, i) => items.push({ tags, rings: [ring(c)], role: i ? 'inner' : 'outer' }));
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(poly => poly.forEach((c, i) => items.push({ tags, rings: [ring(c)], role: i ? 'inner' : 'outer' })));
    else if (g.type === 'LineString') items.push({ tags, rings: [ring(g.coordinates)] });
    else if (g.type === 'MultiLineString') g.coordinates.forEach(c => items.push({ tags, rings: [ring(c)] }));
  }
  return { items, bbox };
}
function validateVMap(vm) {
  if (!vm || typeof vm !== 'object' || !Array.isArray(vm.feats)) throw new Error('Mapa sin elementos');
  if (!(vm.w > 60 && vm.h > 60)) throw new Error('Área demasiado pequeña (mínimo 60 × 60 m)');
  if (vm.w > MAX_AREA_M.w + 1 || vm.h > MAX_AREA_M.h + 1) throw new Error('Área mayor que el límite de ' + MAX_AREA_M.w + ' × ' + MAX_AREA_M.h + ' m');
  for (const f of vm.feats) { if (typeof f.k !== 'string') throw new Error('Elemento sin tipo'); if (f.p && (!Array.isArray(f.p) || f.p.some(v => typeof v !== 'number' || !isFinite(v)))) throw new Error('Coordenadas no válidas'); }
  const nb = vm.feats.filter(f => f.k === 'b').length, nr = vm.feats.filter(f => f.k === 'r').length;
  if (nr < 3) throw new Error('La zona no contiene suficientes calles (' + nr + ')');
  return { nb, nr };
}

// ---------------------------------------------------------------------
// Rasterizado del mapa vectorial a casillas
// ---------------------------------------------------------------------
function rasterizeVMap(vm) {
  const W = Math.ceil(vm.w / M_PER_TILE), H = Math.ceil(vm.h / M_PER_TILE);
  const terr = new Uint8Array(W * H).fill(T_PATIO);
  const bid = new Int32Array(W * H);
  const roadName = new Int16Array(W * H).fill(-1);
  const names = []; const nameIdx = new Map();
  const nameId = n => { if (!n) return -1; if (!nameIdx.has(n)) { nameIdx.set(n, names.length); names.push(n); } return nameIdx.get(n); };
  const fillPoly = (p, fn) => {
    let minY = Infinity, maxY = -Infinity; for (let i = 1; i < p.length; i += 2) { minY = Math.min(minY, p[i]); maxY = Math.max(maxY, p[i]); }
    const n = p.length / 2;
    const t0 = Math.max(0, Math.floor(minY / M_PER_TILE)), t1 = Math.min(H - 1, Math.ceil(maxY / M_PER_TILE));
    const xsI = [];
    for (let ty = t0; ty <= t1; ty++) {
      const yc = (ty + 0.5) * M_PER_TILE; xsI.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = p[i * 2 + 1], yj = p[j * 2 + 1];
        if ((yi > yc) !== (yj > yc)) xsI.push(p[i * 2] + (yc - yi) / (yj - yi) * (p[j * 2] - p[i * 2]));
      }
      xsI.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xsI.length; q += 2) {
        const a = Math.max(0, Math.ceil(xsI[q] / M_PER_TILE - 0.5)), b = Math.min(W - 1, Math.floor(xsI[q + 1] / M_PER_TILE - 0.5));
        for (let tx = a; tx <= b; tx++) fn(ty * W + tx);
      }
    }
  };
  const thickLine = (p, width, fn) => {
    const r = width / 2;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3];
      const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) / M_PER_TILE)), x1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + r) / M_PER_TILE));
      const y0 = Math.max(0, Math.floor((Math.min(ay, by) - r) / M_PER_TILE)), y1 = Math.min(H - 1, Math.ceil((Math.max(ay, by) + r) / M_PER_TILE));
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const cx = (tx + 0.5) * M_PER_TILE, cy = (ty + 0.5) * M_PER_TILE;
        let t = ((cx - ax) * dx + (cy - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = ax + t * dx - cx, ey = ay + t * dy - cy;
        if (ex * ex + ey * ey <= r * r) fn(ty * W + tx);
      }
    }
  };
  const F = vm.feats;
  for (const f of F) if (f.k === 'pa') fillPoly(f.p, i => terr[i] = T_GRASS);
  for (const f of F) if (f.k === 'wa') fillPoly(f.p, i => terr[i] = T_WATER);
  for (const f of F) if (f.k === 'wl') thickLine(f.p, f.wd || 6, i => terr[i] = T_WATER);
  for (const f of F) if (f.k === 'pl') fillPoly(f.p, i => terr[i] = T_PLAZA);
  for (const f of F) if (f.k === 'r' && f.c === 'car') { const id = nameId(f.n); thickLine(f.p, f.wd + 5, i => { if (terr[i] !== T_ROAD) terr[i] = T_WALK; }); }
  for (const f of F) if (f.k === 'r' && f.c === 'car') { const id = nameId(f.n); thickLine(f.p, f.wd, i => { terr[i] = T_ROAD; if (id >= 0) roadName[i] = id; }); }
  for (const f of F) if (f.k === 'r' && f.c === 'foot') { const id = nameId(f.n); thickLine(f.p, Math.max(3, f.wd), i => { if (terr[i] !== T_ROAD && terr[i] !== T_WALK) terr[i] = T_FOOT; if (id >= 0 && roadName[i] < 0) roadName[i] = id; }); }
  let b = 0;
  const inst = [];
  for (const f of F) if (f.k === 'b') { b++; const id = b; fillPoly(f.p, i => { terr[i] = T_BUILD; bid[i] = id; }); if (f.inst) { let sx = 0, sy = 0; for (let k = 0; k < f.p.length; k += 2) { sx += f.p[k]; sy += f.p[k + 1]; } inst.push({ x: sx / (f.p.length / 2) / M_PER_TILE, y: sy / (f.p.length / 2) / M_PER_TILE, kind: f.inst, name: f.n || '' }); } }
  for (const f of F) if (f.k === 'bh') fillPoly(f.p, i => { if (terr[i] === T_BUILD) { terr[i] = T_PATIO; bid[i] = 0; } });
  for (const f of F) if (f.k === 'alp') fillPoly(f.p, i => { terr[i] = T_PLAZA; bid[i] = 0; });
  for (const f of F) if (f.k === 'al') { const id = nameId(f.n); thickLine(f.p, f.wd || 4, i => { if (terr[i] !== T_PLAZA) terr[i] = T_FOOT; bid[i] = 0; if (id >= 0) roadName[i] = id; }); }
  // los bordes del mapa siempre transitables si son calle; cerrar el borde exterior de agua no hace falta
  // etiquetas
  const labels = [];
  for (const f of F) if (f.k === 'n') labels.push({ x: f.x / M_PER_TILE, y: f.y / M_PER_TILE, text: f.n });
  // pasos de peatones en intersecciones de calles con tráfico
  const crossings = [];
  const nodeCount = new Map(); const keyOf = (x, y) => x.toFixed(1) + ',' + y.toFixed(1);
  for (const f of F) if (f.k === 'r' && f.c === 'car') for (let i = 0; i < f.p.length; i += 2) { const kk = keyOf(f.p[i], f.p[i + 1]); nodeCount.set(kk, (nodeCount.get(kk) || 0) + 1); }
  for (const f of F) if (f.k === 'r' && f.c === 'car' && f.wd >= 6) {
    const p = f.p, n = p.length / 2;
    for (const end of [0, n - 1]) {
      const kk = keyOf(p[end * 2], p[end * 2 + 1]);
      if ((nodeCount.get(kk) || 0) < 2) continue;
      const o = end === 0 ? 1 : n - 2; if (o < 0 || o >= n) continue;
      const dx = p[o * 2] - p[end * 2], dy = p[o * 2 + 1] - p[end * 2 + 1], L = Math.hypot(dx, dy); if (L < 14) continue;
      const d = 9; const cx = p[end * 2] + dx / L * d, cy = p[end * 2 + 1] + dy / L * d;
      crossings.push({ x: cx / M_PER_TILE * TILE, y: cy / M_PER_TILE * TILE, ux: dx / L, uy: dy / L, w: f.wd / M_PER_TILE * TILE });
    }
  }
  return { W, H, terr, bid, roadName, names, labels, crossings, nBuildings: b, inst };
}

// Componente conexa mayor de casillas transitables; el resto queda "cerrado"
function computeClosed(md, extraBlock) {
  const { W, H, terr } = md; const N = W * H;
  const comp = new Int32Array(N).fill(-1); let best = -1, bestSize = 0; let c = 0;
  const q = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (comp[s] >= 0 || !walkTerr(terr[s]) || (extraBlock && extraBlock[s])) continue;
    let h = 0, t = 0; q[t++] = s; comp[s] = c; let size = 0;
    while (h < t) { const i = q[h++]; size++; const x = i % W, y = (i / W) | 0;
      if (x > 0) tryP(i - 1); if (x < W - 1) tryP(i + 1); if (y > 0) tryP(i - W); if (y < H - 1) tryP(i + W); }
    function tryP(j) { if (comp[j] < 0 && walkTerr(terr[j]) && !(extraBlock && extraBlock[j])) { comp[j] = c; q[t++] = j; } }
    if (size > bestSize) { bestSize = size; best = c; } c++;
  }
  const closed = new Uint8Array(N); for (let i = 0; i < N; i++) if (walkTerr(terr[i]) && comp[i] !== best && !(extraBlock && extraBlock[i])) closed[i] = 1;
  return { closed, comp, best };
}
function walkTerr(t) { return t !== T_BUILD && t !== T_WATER; }

// Mobiliario urbano (dinámico, destructible) y árboles (estáticos)
function placeProps(md, rng) {
  const { W, H, terr } = md; const props = []; const trees = [];
  const occ = new Uint8Array(W * H);
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T_BUILD : terr[y * W + x];
  const nearRoad = (x, y) => at(x + 1, y) === T_ROAD || at(x - 1, y) === T_ROAD || at(x, y + 1) === T_ROAD || at(x, y - 1) === T_ROAD;
  const nearBuild = (x, y) => at(x + 1, y) === T_BUILD || at(x - 1, y) === T_BUILD || at(x, y + 1) === T_BUILD || at(x, y - 1) === T_BUILD;
  let id = 1;
  const add = (type, x, y, w, h, extra) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) occ[yy * W + xx] = 1; props.push(Object.assign({ id: id++, type, x, y, w, h, hp: PROP_TYPES[type].hp, state: 0, var: rng.int(0, 5) }, extra || {})); };
  const free = (x, y, w, h, allowed) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { if (xx < 1 || yy < 1 || xx >= W - 1 || yy >= H - 1) return false; if (occ[yy * W + xx] || md.closed[yy * W + xx]) return false; if (!allowed.includes(terr[yy * W + xx])) return false; } return true; };
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const t = terr[y * W + x]; const h = (x * 73856093 ^ y * 19349663) >>> 0;
    if (t === T_WALK) {
      if (nearRoad(x, y) && !nearBuild(x, y)) {
        if (h % 23 === 0 && free(x, y, 1, 1, [T_WALK])) add('lamp', x, y, 1, 1);
        else if (h % 41 === 1 && free(x, y, 1, 1, [T_WALK])) add('bin', x, y, 1, 1);
        else if (h % 17 === 2 && !occ[y * W + x]) trees.push({ x: x * TILE + 4, y: y * TILE + 4, r: 5 + (h % 3), v: h % 4 });
      }
    } else if (t === T_ROAD) {
      // aparcamiento junto a la acera, orientado según la calle
      if (h % 13 === 0) {
        const horiz = at(x, y - 1) === T_WALK || at(x, y + 1) === T_WALK;
        if (horiz && free(x, y, 2, 1, [T_ROAD]) && (at(x, y - 1) === T_WALK && at(x, y + 2) === T_ROAD && at(x, y + 3) === T_ROAD || at(x, y + 1) === T_WALK && at(x, y - 2) === T_ROAD && at(x, y - 3) === T_ROAD)) add('car', x, y, 2, 1, { rot: 0 });
        else if (!horiz && (at(x - 1, y) === T_WALK || at(x + 1, y) === T_WALK) && free(x, y, 1, 2, [T_ROAD]) && (at(x - 1, y) === T_WALK && at(x + 2, y) === T_ROAD && at(x + 3, y) === T_ROAD || at(x + 1, y) === T_WALK && at(x - 2, y) === T_ROAD && at(x - 3, y) === T_ROAD)) add('car', x, y, 1, 2, { rot: 1 });
      }
    } else if (t === T_PLAZA || t === T_FOOT) {
      if (h % 61 === 3 && free(x, y, 1, 1, [T_PLAZA, T_FOOT])) add('bench', x, y, 1, 1);
      else if (h % 47 === 5 && free(x, y, 1, 1, [T_PLAZA, T_FOOT])) add('lamp', x, y, 1, 1);
      else if (t === T_PLAZA && h % 29 === 7) trees.push({ x: x * TILE + 4, y: y * TILE + 4, r: 5, v: h % 4 });
      else if (t === T_PLAZA && h % 997 === 11 && free(x, y, 2, 2, [T_PLAZA])) add('kiosk', x, y, 2, 2);
    } else if (t === T_GRASS) {
      if (h % 11 === 0) trees.push({ x: x * TILE + 4, y: y * TILE + 4, r: 5 + (h % 4), v: h % 4 });
      else if (h % 53 === 1 && free(x, y, 1, 1, [T_GRASS])) add('bench', x, y, 1, 1);
    }
  }
  // garantizar que el mobiliario no aísla zonas
  for (let pass = 0; pass < 3; pass++) {
    const blk = new Uint8Array(W * H); for (const p of props) if (PROP_TYPES[p.type].block) for (let yy = p.y; yy < p.y + p.h; yy++) for (let xx = p.x; xx < p.x + p.w; xx++) blk[yy * W + xx] = 1;
    const { comp, best } = computeClosed(md, blk);
    const bad = new Set();
    for (let i = 0; i < W * H; i++) if (comp[i] >= 0 && comp[i] !== best && !md.closed[i]) bad.add(i);
    if (!bad.size) break;
    for (let k = props.length - 1; k >= 0; k--) { const p = props[k]; if (!PROP_TYPES[p.type].block) continue;
      let touch = false; for (let yy = p.y - 1; yy <= p.y + p.h && !touch; yy++) for (let xx = p.x - 1; xx <= p.x + p.w; xx++) if (bad.has(yy * W + xx)) { touch = true; break; }
      if (touch) props.splice(k, 1); }
  }
  return { props, trees };
}

// Carga completa de un mapa: rasterizado + cierre de zonas inaccesibles
function prepareMap(vm) {
  const md = rasterizeVMap(vm);
  const priv = vm.privPatio === true ? privatePatios(md) : null; // mapas importados: solares y patios sin cartografiar, cerrados
  md.closed = computeClosed(md, priv).closed; if (priv) for (let i = 0; i < priv.length; i++) if (priv[i]) md.closed[i] = 1;
  md.vmap = vm;
  return md;
}

