// =====================================================================
// CONSTRUCCIÓN
// =====================================================================
const Build = {
  rect(type, tx, ty, rot) { const S = STRUCT_TYPES[type]; const w = rot ? S.h : S.w, h = rot ? S.w : S.h; return { x: tx - Math.floor((w - 1) / 2), y: ty - Math.floor((h - 1) / 2), w, h }; },
  rectCells(g, x, y, w, h) { const W = g.md.W, out = []; for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) out.push(yy * W + xx); return out; },
  fp(g, s) { return s.line ? s.cells : Build.rectCells(g, s.x, s.y, s.w, s.h); },
  live(s) { return s.cells.filter((c, k) => !s.cbrk[k]); },
  mid(g, s) { return s.line ? [(s.ax + s.bx) / 2 * TILE, (s.ay + s.by) / 2 * TILE] : [(s.x + s.w / 2) * TILE, (s.y + s.h / 2) * TILE]; },
  cellPx(g, c) { const W = g.md.W; return [(c % W + .5) * TILE, (((c / W) | 0) + .5) * TILE]; },
  // huella en la rejilla: ocupación siempre; bloqueo o barricada baja si está terminada
  stamp(g, s) { const S = STRUCT_TYPES[s.type]; for (const c of Build.fp(g, s)) g.scell[c] = s.id;
    if (!s.built || !S.block) return;
    for (const c of (s.line ? Build.live(s) : Build.fp(g, s))) { if (S.low) g.lowc[c] = 1; else g.nav[c] = 3; } },
  setCells(g, s, cells, on) { const S = STRUCT_TYPES[s.type]; Nav.edit(g, cells, c => { if (S.low) g.lowc[c] = on ? 1 : 0; else g.nav[c] = on ? 3 : Nav.baseV(g, c); }); },
  sumHp(s) { let h = 0; for (let k = 0; k < s.cells.length; k++) if (!s.cbrk[k]) h += Math.max(0, s.chp[k]); s.hp = h; },
  bbox(g, s) { const W = g.md.W; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const c of s.cells) { const x = c % W, y = (c / W) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } s.x = x0; s.y = y0; s.w = x1 - x0 + 1; s.h = y1 - y0 + 1; },
  // tramo más cercano: 'live' en pie (o cualquiera si es un proyecto), 'repair' dañado o caído, 'any' cualquiera
  nearestCell(g, s, x, y, mode) { let best = -1, bd = Infinity;
    for (let k = 0; k < s.cells.length; k++) { if (mode === 'live' && s.built && s.cbrk[k]) continue; if (mode === 'repair' && !s.cbrk[k] && s.chp[k] >= s.cmax) continue;
      const p = Build.cellPx(g, s.cells[k]); const d = dist2(p[0], p[1], x, y); if (d < bd) { bd = d; best = k; } }
    return best; },
  // punto de contacto con un objeto para golpearlo, levantarlo o repararlo
  objPoint(g, ob, x, y, kind) {
    if (ob.line) { const k = Build.nearestCell(g, ob, x, y, kind === 'build' ? (ob.built ? 'repair' : 'any') : 'live');
      if (k >= 0) { const c = ob.cells[k], W = g.md.W, X = (c % W) * TILE, Y = ((c / W) | 0) * TILE; return [clamp(x, X, X + TILE), clamp(y, Y, Y + TILE)]; } }
    return [clamp(x, ob.x * TILE, (ob.x + ob.w) * TILE), clamp(y, ob.y * TILE, (ob.y + ob.h) * TILE)];
  },
  // casillas libres alrededor de un objeto (destinos del campo de flujo)
  adjGoals(g, ob) { const W = g.md.W, out = new Set();
    if (ob.line) { for (const c of ob.cells) { const x = c % W, y = (c / W) | 0; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!Nav.blockedT(g, x + d[0], y + d[1])) out.add((y + d[1]) * W + x + d[0]); } }
    else for (let y = ob.y - 1; y <= ob.y + ob.h; y++) for (let x = ob.x - 1; x <= ob.x + ob.w; x++) if (!Nav.blockedT(g, x, y)) out.add(y * W + x);
    if (!out.size) { const nf = Nav.nearestFree(g, ob.x, ob.y, 6); if (nf) out.add(nf[1] * W + nf[0]); }
    return [...out]; },

  // ------------------------------------------------------------------ barreras lineales
  raster(ax, ay, bx, by) { // casillas de una línea (8-conexa: corta el paso en 4 direcciones)
    let x0 = Math.floor(ax), y0 = Math.floor(ay); const x1 = Math.floor(bx), y1 = Math.floor(by);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy; const out = [];
    for (let n = 0; n < 200; n++) { out.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    return out;
  },
  // plan entre dos puntos (en casillas). Los extremos que caen en fachadas se recortan; el mobiliario que bloquea y las barreras propias se integran
  linePlan(g, fac, type, ax, ay, bx, by, flip) {
    const S = STRUCT_TYPES[type], W = g.md.W, H = g.md.H;
    let pts = Build.raster(ax, ay, bx, by); if (pts.length > LINE_MAX) pts = pts.slice(0, LINE_MAX);
    const wk = p => p[0] >= 1 && p[1] >= 1 && p[0] < W - 1 && p[1] < H - 1 && walkTerr(g.md.terr[p[1] * W + p[0]]) && !g.md.closed[p[1] * W + p[0]];
    while (pts.length && !wk(pts[0])) pts.shift(); while (pts.length && !wk(pts[pts.length - 1])) pts.pop();
    if (!pts.length) return null;
    const all = [], cells = []; let why = null;
    for (const pt of pts) { const i = pt[1] * W + pt[0]; all.push(i);
      if (!wk(pt)) { why = why || 'Atraviesa un edificio o agua'; continue; }
      const sid = g.scell[i]; if (sid) { const o = g.structs.find(q => q.id === sid); if (o && o.fac === fac && o.line) continue; why = why || 'Se superpone con otra estructura'; continue; }
      if (g.nav[i] === 2) continue; if (g.nav[i]) { why = why || 'Hay un obstáculo'; continue; }
      cells.push(i); }
    const A = pts[0], B = pts[pts.length - 1];
    const p = { line: true, type, fac, flip: !!flip, ax: A[0] + .5, ay: A[1] + .5, bx: B[0] + .5, by: B[1] + .5, all, cells, why,
      cost: cells.length * S.costCell, time: cells.length * S.timeCell, len: (Math.hypot(B[0] - A[0], B[1] - A[1]) + 1) * M_PER_TILE };
    Build.orient(g, p); return p;
  },
  // ajuste automático: perpendicular a la calle, de lado a lado (busca la dirección en la que la calle es más estrecha)
  autoLine(g, fac, type, wx, wy, flip) {
    const W = g.md.W, H = g.md.H;
    const open = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) return false; const i = Y * W + X; return walkTerr(g.md.terr[i]) && !g.md.closed[i]; };
    if (!open(wx, wy)) return null;
    const ray = (dx, dy) => { let d = 0; while (d < 30 && open(wx + dx * (d + 0.5), wy + dy * (d + 0.5))) d += 0.5; return d; };
    let best = null;
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 16, dx = Math.cos(a), dy = Math.sin(a); const r1 = ray(dx, dy), r2 = ray(-dx, -dy); if (!best || r1 + r2 < best.r1 + best.r2 - 0.01) best = { dx, dy, r1, r2 }; }
    let r1 = Math.max(0, best.r1 - 0.25), r2 = Math.max(0, best.r2 - 0.25); const half = (LINE_MAX - 1) / 2; let partial = false;
    if (r1 + r2 > LINE_MAX - 1) { partial = true; const c = clamp((r1 - r2) / 2, -(r2 - half), r1 - half); r1 = half + c; r2 = half - c; r1 = Math.min(r1, best.r1); r2 = Math.min(r2, best.r2); }
    const p = Build.linePlan(g, fac, type, wx - best.dx * r2, wy - best.dy * r2, wx + best.dx * r1, wy + best.dy * r1, flip);
    if (p) { p.auto = true; p.partial = partial; }
    return p;
  },
  // el frente mira hacia el lado por el que llega el rival (por las calles); R lo invierte
  orient(g, p) {
    let ux = p.bx - p.ax, uy = p.by - p.ay; const L = Math.hypot(ux, uy); if (L < 0.5) { ux = 1; uy = 0; } else { ux /= L; uy /= L; }
    let nx = -uy, ny = ux; const mx = (p.ax + p.bx) / 2, my = (p.ay + p.by) / 2; p.mx = mx; p.my = my;
    const sp = g.fac && g.fac[enemyOf(p.fac)] && g.fac[enemyOf(p.fac)].spawns[0];
    if (sp) { let a = UNREACH, b = UNREACH;
      if (g.nav && g.fieldCache) { const f = Nav.field(g, [sp.ty * g.md.W + sp.tx]); const smp = k => { const nf = Nav.nearestFree(g, Math.floor(mx + nx * 2.5 * k), Math.floor(my + ny * 2.5 * k), 1); return nf ? f[nf[1] * g.md.W + nf[0]] : UNREACH; }; a = smp(1); b = smp(-1); }
      if (a > b || (a === b && (sp.tx + .5 - mx) * nx + (sp.ty + .5 - my) * ny < 0)) { nx = -nx; ny = -ny; } }
    if (p.flip) { nx = -nx; ny = -ny; }
    p.nx = nx; p.ny = ny;
  },
  checkLine(g, fac, p) {
    const S = STRUCT_TYPES[p.type], F = g.fac[fac], W = g.md.W; const r = { ok: false, p }; const no = why => { r.why = why; return r; };
    if (S.faction !== fac) return no('Estructura de la otra facción');
    if (p.why) return no(p.why);
    if (p.all.length < LINE_MIN) return no('Demasiado corta: arrastra para alargarla');
    if (!p.cells.length) return no('Ese tramo ya está cerrado');
    if (F.res.m < p.cost) return no('Faltan ' + Math.ceil(p.cost - F.res.m) + ' de ' + FACTIONS[fac].res.m.toLowerCase());
    for (const i of p.cells) if (g.slow && g.slow[i]) return no('Hay escombros: retíralos antes');
    const sec = g.sectors[g.sid[p.cells[p.cells.length >> 1]]]; if (sec && sec.owner === enemyOf(fac)) return no('Sector controlado por el rival');
    for (const f of ['rev', 'pol']) for (const sp of g.fac[f].spawns) for (const i of p.cells) if (Math.abs(sp.tx - i % W) < 4 && Math.abs(sp.ty - ((i / W) | 0)) < 4) return no('Demasiado cerca de un acceso de aparición');
    if (!S.low) {
      const extra = new Set(p.cells); for (const s of g.structs) if (!s.built && STRUCT_TYPES[s.type].block && !STRUCT_TYPES[s.type].low) for (const c of Build.fp(g, s)) extra.add(c);
      const key = [...extra].join(',') + '|' + g.navVersion + '|' + (g.tick >> 4);
      let c = Build._ck === key ? Build._cv : null; if (!c) { c = Nav.connectivityOK(g, extra); Build._ck = key; Build._cv = c; }
      if (!c.ok) return no(c.why);
    }
    r.ok = true; return r;
  },
  // valor de la posición: cuánto rodeo impone al rival para llegar desde su acceso a lo que la barrera protege
  score(g, fac, p) {
    if (!p || !p.cells.length) return null; const W = g.md.W;
    const key = p.type + ':' + p.cells.join(',') + '|' + g.navVersion; if (Build._sk === key) return Build._sv;
    let tgt = null, bd = 1e9; for (const s of g.sectors) if (s.owner === fac) { const d = dist(s.cx, s.cy, p.mx, p.my); if (d < bd) { bd = d; tgt = s; } }
    if (!tgt || bd > 45) tgt = g.sectors[g.sid[p.cells[p.cells.length >> 1]]] || tgt;
    if (!tgt) return null;
    const ti = Nav.nearestFree(g, tgt.cx, tgt.cy, 6); if (!ti) return null; const goal = ti[1] * W + ti[0];
    const f0 = Nav.field(g, [goal]); const xs = new Set(p.cells); const low = STRUCT_TYPES[p.type].low;
    const f1 = Nav.distField(g, [goal], low ? null : xs, low ? xs : null, null);
    let best = null; for (const sp of g.fac[enemyOf(fac)].spawns) { const si = sp.ty * W + sp.tx; const a = f0[si]; if (a === UNREACH) continue; if (!best || a < best.a) best = { a, b: f1[si], sp }; }
    if (!best) return null;
    const extra = best.b === UNREACH ? Infinity : Math.max(0, best.b - best.a) * M_PER_TILE;
    const spx = (best.sp.tx + .5) * TILE, spy = (best.sp.ty + .5) * TILE;
    const r = { extra, cls: extra >= 120 ? 'alto' : extra >= 40 ? 'medio' : 'bajo', tgt, old: Nav.trace(g, f0, spx, spy, 700), neu: best.b === UNREACH ? null : Nav.trace(g, f1, spx, spy, 700) };
    Build._sk = key; Build._sv = r; return r;
  },
  valueText(p, sc) {
    if (!sc) return ''; const low = STRUCT_TYPES[p.type].low, m = Math.round(sc.extra);
    if (sc.extra === Infinity) return 'Corta el acceso del rival';
    if (low) return sc.extra >= 4 ? 'Frena al rival: +' + m + ' m equivalentes' : 'Frena poco: no está en su camino';
    return sc.cls === 'alto' ? 'Cuello de botella: rodeo de +' + m + ' m' : sc.cls === 'medio' ? 'Valor medio: rodeo de +' + m + ' m' : 'Poco valor: hay alternativas cerca, +' + m + ' m';
  },
  // estructuras guardadas antes de las barreras lineales
  fromRect(g, q) {
    const S = STRUCT_TYPES[q.type]; const cells = Build.rectCells(g, q.x, q.y, q.w, q.h), n = cells.length; const ratio = q.maxhp ? clamp(q.hp / q.maxhp, 0, 1) : 1;
    Object.assign(q, { line: true, cells, cmax: S.hpCell, chp: new Array(n).fill(S.hpCell * (q.built ? ratio : 0.25)), cbrk: new Array(n).fill(0), maxhp: n * S.hpCell, time: n * S.timeCell,
      paid: q.paid != null ? q.paid : n * S.costCell, ax: q.x + .5, ay: q.y + .5, bx: q.x + q.w - .5, by: q.y + q.h - .5 });
    const p = { fac: q.fac, ax: q.ax, ay: q.ay, bx: q.bx, by: q.by }; Build.orient(g, p); q.nx = p.nx; q.ny = p.ny; Build.sumHp(q);
  },

  // ------------------------------------------------------------------ comprobación y colocación
  check(g, fac, type, tx, ty, rot) {
    if (tx && tx.line) return Build.checkLine(g, fac, tx);
    const S = STRUCT_TYPES[type]; const F = g.fac[fac]; const r = Build.rect(type, tx, ty, rot); const W = g.md.W;
    if (S.faction !== fac) return { ok: false, why: 'Estructura de la otra facción', r };
    if (S.unlockSectors && sectorsOwned(g, fac) < S.unlockSectors) return { ok: false, why: 'Requiere controlar ' + S.unlockSectors + ' sectores', r };
    if (F.res.m < S.cost) return { ok: false, why: 'Faltan ' + Math.ceil(S.cost - F.res.m) + ' de ' + FACTIONS[fac].res.m.toLowerCase(), r };
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= g.md.H - 1) return { ok: false, why: 'Fuera del mapa', r };
      const i = y * W + x; const t = g.md.terr[i];
      if (!walkTerr(t) || g.md.closed[i]) return { ok: false, why: 'Terreno no transitable (' + T_NAMES[t].toLowerCase() + ')', r };
      if (g.scell[i]) return { ok: false, why: 'Se superpone con otra estructura', r };
      if (g.nav[i]) return { ok: false, why: 'Hay un obstáculo', r };
      if (g.slow && g.slow[i]) return { ok: false, why: 'Hay escombros: retíralos antes', r };
    }
    const sec = g.sectors[g.sid[ty * W + tx]];
    if (sec && sec.owner === enemyOf(fac)) return { ok: false, why: 'Sector controlado por el rival', r };
    for (const f of ['rev', 'pol']) for (const sp of g.fac[f].spawns) if (Math.abs(sp.tx - tx) < 4 && Math.abs(sp.ty - ty) < 4) return { ok: false, why: 'Demasiado cerca de un acceso de aparición', r };
    return { ok: true, r };
  },
  // rectangulares: place(g, fac, type, tx, ty, rot, builders) · lineales: place(g, fac, type, plan, builders)
  place(g, fac, type, tx, ty, rot, builders) {
    const S = STRUCT_TYPES[type]; let s;
    if (tx && tx.line) { const p = tx; builders = ty; const c = Build.checkLine(g, fac, p); if (!c.ok) return c;
      g.fac[fac].res.m -= p.cost; const n = p.cells.length;
      s = { id: newId(g), fac, type, line: true, cells: p.cells.slice(), chp: new Array(n).fill(S.hpCell * 0.25), cbrk: new Array(n).fill(0), cmax: S.hpCell,
        ax: p.ax, ay: p.ay, bx: p.bx, by: p.by, nx: p.nx, ny: p.ny, time: p.time, hp: 0, maxhp: n * S.hpCell, prog: 0, built: false, paid: p.cost, seen: { [fac]: true }, wait: false };
      Build.bbox(g, s); Build.sumHp(s);
    } else { const c = Build.check(g, fac, type, tx, ty, rot); if (!c.ok) return c; g.fac[fac].res.m -= S.cost;
      s = { id: newId(g), fac, type, x: c.r.x, y: c.r.y, w: c.r.w, h: c.r.h, rot: !!rot, hp: S.hp * 0.25, maxhp: S.hp, prog: 0, built: false, paid: S.cost, seen: { [fac]: true }, wait: false }; }
    g.structs.push(s); Build.stamp(g, s);
    for (const gr of builders || []) if (UNIT_TYPES[gr.type].builder && gr.fac === fac) Orders.issue(g, [gr], { t: 'build', sid: s.id }, false);
    return { ok: true, s };
  },
  // aparta a un personaje propio del sitio donde se cierra la barrera (hacia atrás)
  pushOut(g, s, m) {
    if (s.line) { m.x -= s.nx * TILE * 1.3; m.y -= s.ny * TILE * 1.3; return; }
    if (s.w > s.h) m.y = m.y < (s.y + s.h / 2) * TILE ? s.y * TILE - 5 : (s.y + s.h) * TILE + 5; else m.x = m.x < (s.x + s.w / 2) * TILE ? s.x * TILE - 5 : (s.x + s.w) * TILE + 5;
  },
  complete(g, s) {
    const S = STRUCT_TYPES[s.type]; const W = g.md.W; const cells = Build.fp(g, s);
    if (S.block && !S.low) { // ¿hay personajes encima?
      const set = new Set(cells);
      for (const m of g.members) { if (m.dead || m.down) continue; const i = Math.floor(m.y / TILE) * W + Math.floor(m.x / TILE); if (!set.has(i)) continue;
        if (m.fac === s.fac) Build.pushOut(g, s, m); else { s.prog = 0.99; s.wait = true; s.waitWhy = 'Hay rivales encima'; return; } }
      const c = Nav.connectivityOK(g, set); if (!c.ok) { s.prog = 0.99; s.wait = true; s.waitWhy = c.why; return; }
    }
    s.wait = false; s.prog = 1; s.built = true; g.fac[s.fac].stats.built++;
    if (s.line) { s.chp.fill(s.cmax); s.cbrk.fill(0); Build.sumHp(s); } else s.hp = s.maxhp;
    if (S.block) Build.setCells(g, s, cells, true);
    Sim.recalcCaps(g);
    const mp = Build.mid(g, s);
    Sim.note(g, S.name + ' terminada', s.fac === g.cfg.faction ? 'good' : 'warn', s.fac, { x: mp[0], y: mp[1] }); if (S.block) Timeline.ev(g, 'built', S.name + ' terminada', s.fac, mp[0], mp[1]);
    g.events.push({ k: 'built', fac: s.fac, type: s.type, t: g.t });
  },
  cancel(g, s) { // devuelve recursos según el avance
    const n = Build.refundText(s); g.fac[s.fac].res.m += n; Build.remove(g, s, false); return n;
  },
  refundText(s) { const ratio = s.built ? 0.25 : s.prog <= 0 ? 1 : 0.5; return Math.floor((s.paid != null ? s.paid : STRUCT_TYPES[s.type].cost) * ratio); },
  remove(g, s, debris) {
    const i = g.structs.indexOf(s); if (i < 0) return; g.structs.splice(i, 1);
    const S = STRUCT_TYPES[s.type], fp = Build.fp(g, s), W = g.md.W;
    for (const c of fp) if (g.scell[c] === s.id) g.scell[c] = 0;
    if (s.built && S.block) Build.setCells(g, s, s.line ? Build.live(s) : fp, false);
    if (debris) { if (s.line) { for (let k = 0; k < s.cells.length; k++) if (!s.cbrk[k]) Destr.addDebris(g, s.cells[k] % W, (s.cells[k] / W) | 0, 1, 1, true); Destr.rebuildSlow(g); } else Destr.addDebris(g, s.x, s.y, s.w, s.h); }
    for (const gr of g.groups) if (gr.orders.length && gr.orders[0].sid === s.id) Sim.finishOrder(g, gr);
    if (G && UI.selStruct === s) UI.selStruct = null;
    Sim.recalcCaps(g);
  },
  // ------------------------------------------------------------------ daño por tramos y brechas
  damageCell(g, s, dmg, x, y) {
    const k = Build.nearestCell(g, s, x, y, 'live'); if (k < 0) return;
    s.chp[k] -= dmg; if (s.built && s.chp[k] <= 0) Build.breakCell(g, s, k, false); Build.sumHp(s);
  },
  breakCell(g, s, k, quiet) {
    s.cbrk[k] = 1; s.chp[k] = 0; const c = s.cells[k], W = g.md.W;
    Build.setCells(g, s, [c], false);
    Destr.addDebris(g, c % W, (c / W) | 0, 1, 1);
    const p = Build.cellPx(g, c); Fx.dust(g, p[0], p[1], 5); Sfx.play('crash', p[0], p[1]);
    if (quiet || s.cbrk.every(b => b)) return;
    const P = g.cfg.faction;
    if (g.t - (s.brT || -99) > 10 && (s.fac === P || s.seen[P])) { s.brT = g.t;
      if (s.fac === P) { Tips.show(g, 'breach'); Sim.note(g, 'Brecha en tu ' + STRUCT_TYPES[s.type].name.toLowerCase() + ': ya se puede pasar por ese tramo', 'bad', P, { x: p[0], y: p[1] }); }
      else Sim.note(g, 'Brecha abierta en la ' + STRUCT_TYPES[s.type].name.toLowerCase() + ' rival', 'good', P, { x: p[0], y: p[1] }); }
  },
  restoreCell(g, s, k) {
    const c = s.cells[k], W = g.md.W, S = STRUCT_TYPES[s.type]; const [px, py] = Build.cellPx(g, c);
    const on = m => Math.floor(m.y / TILE) * W + Math.floor(m.x / TILE) === c;
    let foe = false; Sim.near(g, px, py, 7, m => { if (m.fac !== s.fac && on(m)) { foe = true; return false; } }); if (foe) return false;
    if (!S.low) { const ck = Nav.connectivityOK(g, new Set([c])); if (!ck.ok) return false; Sim.near(g, px, py, 7, m => { if (m.fac === s.fac && on(m)) Build.pushOut(g, s, m); }); }
    s.cbrk[k] = 0;
    const di = g.debris.findIndex(d => d.w === 1 && d.h === 1 && d.y * W + d.x === c); if (di >= 0) { g.debris.splice(di, 1); Destr.rebuildSlow(g); }
    Build.setCells(g, s, [c], true); return true;
  },
};

