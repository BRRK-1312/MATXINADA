// =====================================================================
// ACTORES NEUTRALES: PRENSA (CÁMARAS) Y COMERCIOS · PRIMEROS AUXILIOS DE APOYO Y LOGÍSTICA
// =====================================================================
const NPC_T = {
  prensa: { name: 'Prensa', desc: 'cámaras que acuden a la acción: lo que pasa cerca pesa el doble en la opinión pública, para bien o para mal', base: 'vigia', vest: '#f3eee7', speed: 17 },
  obs: { name: 'Observadores de derechos humanos', desc: 'siguen a la policía: los excesos que ven pesan un 50 % más en la opinión; con ellos cerca, el aviso de disolución se cumple en 40 s en vez de 60 (mediación)', base: 'apoyo', vest: '#4aa3ff', speed: 16, tag: 'OBS' },
};
const NPCS = { pressR: 90, healT: 3, rest: 5, shutT: 90, fieldT: 6 };
const Npc = {
  on(g) { return g.cfg.mode !== 'demo' && g.cfg.mission !== 'tut' && !g.editor && Cx.on(g, 'npc'); },
  init(g) { g.npcs = []; if (!Npc.on(g)) return; const hearts = g.sectors.filter(s => !s.locked).map(s => Sectors.heartPx(s)); if (!hearts.length) return;
    for (let i = 0; i < 3; i++) { const h = g.rng.pick(hearts); g.npcs.push({ id: newId(g), k: i < 2 ? 'prensa' : 'obs', x: h[0] + g.rng.range(-10, 10), y: h[1] + g.rng.range(-10, 10), tx: null, ty: null, dir: 2, phase: 0, var: g.rng.int(0, 7), heal: null }); } },
  near(g, k, x, y, r) { if (!g.npcs) return false; for (const n of g.npcs) if (n.k === k && dist2(n.x, n.y, x, y) < r * r) return true; return false; },
  // multiplicador de la opinión según quién lo vea
  opMult(g, v, why, x, y) { if (x == null) return 1; return (Npc.near(g, 'prensa', x, y, NPCS.pressR) ? 2 : 1) * (v > 0 && Npc.near(g, 'obs', x, y, NPCS.pressR) ? 1.5 : 1) * (Balc.near(g, x, y) ? 1.4 : 1); },
  mediation(g) { if (!g.npcs) return false; for (const n of g.npcs) if (n.k === 'obs') for (const gr of g.groups) if (!gr.dead && gr.fac === 'pol' && dist2(gr.x, gr.y, n.x, n.y) < NPCS.pressR * NPCS.pressR) return true; return false; },
  pick(g, n) { // objetivo de cada actor
    let tg = null, bd = Infinity;
    for (const gr of g.groups) { if (gr.dead || (n.k === 'obs' && gr.fac !== 'pol')) continue; const w = (gr.combatT > 0 ? 0 : 1) * 400 + dist(gr.x, gr.y, n.x, n.y); if (w < bd) { bd = w; tg = gr; } }
    const C = g.hot2 && g.hot2.cur; if (C && !(tg && tg.combatT > 0)) return [C.x, C.y];
    if (!tg) return null; const a = Math.atan2(n.y - tg.y, n.x - tg.x) + (n.id % 3 - 1) * 0.9, off = 42; return [tg.x + Math.cos(a) * off, tg.y + Math.sin(a) * off]; },
  update(g, dt) { if (!g.npcs || !g.npcs.length) return;
    for (const n of g.npcs) {
      if (g.tick % 45 === n.id % 45 || n.tx == null) { const t = Npc.pick(g, n); if (t) { const nf = Nav.nearestFree(g, Math.floor(t[0] / TILE), Math.floor(t[1] / TILE), 4); if (nf) { n.tx = (nf[0] + .5) * TILE; n.ty = (nf[1] + .5) * TILE; } }
        if (n.tx != null && (!n.f || dist(n.fx, n.fy, n.tx, n.ty) > 24) && g.t - (n.fT || -99) > NPCS.fieldT && !Nav.los(g, n.x, n.y, n.tx, n.ty, 'move')) { n.fT = g.t; n.f = Nav.field(g, [Math.floor(n.ty / TILE) * g.md.W + Math.floor(n.tx / TILE)]); n.fx = n.tx; n.fy = n.ty; } }
      if (n.tx == null) continue; const d = dist(n.x, n.y, n.tx, n.ty);
      if (d > 3) { let dir = Nav.los(g, n.x, n.y, n.tx, n.ty, 'move') || !n.f ? [(n.tx - n.x) / d, (n.ty - n.y) / d] : Nav.flowDir(g, n.f, n.x, n.y); if (!dir) dir = [(n.tx - n.x) / d, (n.ty - n.y) / d];
        const sp = NPC_T[n.k].speed * dt, nx = n.x + dir[0] * sp, ny = n.y + dir[1] * sp; if (!Nav.blockedPx(g, nx, n.y)) n.x = nx; if (!Nav.blockedPx(g, n.x, ny)) n.y = ny; n.dir = dir8(dir[0], dir[1]); n.phase += dt * 8; n.walk = true; }
      else n.walk = false; } },
  // comercios: bajan la persiana donde hay enfrentamientos; durante un rato se suma menos gente
  shops(g) { if (!Npc.on(g)) return; for (const gr of g.groups) if (!gr.dead && gr.combatT > 0) { const S = sectorAtPx(g, gr.x, gr.y); if (!S) continue; if (!(S.shutT > g.t)) { if (!g.shutNoted) { g.shutNoted = true; Sim.note(g, S.name + ': los comercios bajan la persiana; durante un rato se suma menos gente', 'info', null, { x: (S.cx + .5) * TILE, y: (S.cy + .5) * TILE }); } } S.shutT = g.t + NPCS.shutT; } },
  shut(g, S) { return !!(S && S.shutT > g.t); },
  draw(b, n) { const T = NPC_T[n.k]; const sh = Sprites.char(T.base, n.var); const fr = n.walk ? FRAME_IX['walk' + (Math.floor(n.phase) & 3)] : 0; const X = Math.round(n.x), Y = Math.round(n.y);
    b.fillStyle = 'rgba(0,0,0,0.3)'; b.fillRect(X - 3, Y + 1, 7, 1); b.drawImage(sh, fr * CELL, n.dir * CELL, CELL, CELL, X - CX, Y - CY, CELL, CELL);
    b.fillStyle = T.vest; b.fillRect(X - 1, Y - 6, 3, 3);
    if (n.k === 'prensa') { b.fillStyle = '#111'; b.fillRect(X + 2, Y - 9, 3, 2); b.fillStyle = '#ff3030'; b.fillRect(X + 4, Y - 9, 1, 1); }
    drawTiny(b, T.tag || 'TV', X - (T.tag ? 5 : 3), Y - 17, T.tag ? '#9fd4ff' : '#ffffff', '#000'); },
  // primeros auxilios: Cuidados (revuelta) y Logística (policía) ponen en pie, de uno en uno, a quien de su bando cae en su radio
  aid(g, dt) { for (const gr of g.groups) { const A = UNIT_TYPES[gr.type].aura; if (gr.dead || !gr.alive || !A || !A.heal) continue;
      if (gr.aidRest > g.t) continue; let m = gr.aidM; const r2 = A.r * A.r;
      if (!m || m.dead || !(m.down > 0) || m.detained || dist2(m.x, m.y, gr.x, gr.y) > r2) { if (m) m.medic = false; m = null; let bd = r2;
        for (const o of g.members) if (o.fac === gr.fac && o.down > 0 && !o.dead && !o.detained && !o.medic && o.g && !o.g.dead) { const d = dist2(o.x, o.y, gr.x, gr.y); if (d < bd) { bd = d; m = o; } }
        gr.aidM = m; if (!m) continue; m.medic = true; m.healT = 0; }
      m.healT = (m.healT || 0) + dt;
      if (m.healT >= NPCS.healT) { m.down = 0; m.hp = m.maxhp * 0.4; m.anim = 'idle'; m.healT = 0; m.medic = false; gr.aidM = null; gr.aidRest = g.t + NPCS.rest; g.medicSaved = (g.medicSaved || 0) + 1; Fx.text(g, m.x, m.y - 10, '+', '#ff6060'); } } },
  at(g, x, y) { if (!g.npcs) return null; for (const n of g.npcs) if (dist2(n.x, n.y, x, y) < 36) return n; return null; },
};

