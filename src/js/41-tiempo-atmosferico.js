// =====================================================================
// TIEMPO ATMOSFÉRICO — viento que arrastra el humo y lluvia ocasional
// =====================================================================
const Weather = {
  init(g) { if (g.cfg.mode === 'demo' || g.cfg.mission === 'tut' || !Cx.on(g, 'weather')) { g.weather = { rain: false, start: 1e9, end: 0 }; return; } const R = new RNG(g.cfg.seed ^ 0x7a1);
    const on = R.next() < 0.6, start = 240 + R.next() * 300; g.weather = { rain: false, start: on ? start : 1e9, end: on ? start + 60 + R.next() * 60 : 0, wa: R.next() * 6.283 }; },
  wind(g) { const w = g.weather || {}; const a = (w.wa || 0) + Math.sin(g.t / 90) * 0.8, k = 0.6 + 0.4 * Math.sin(g.t / 47); return { x: Math.cos(a) * k, y: Math.sin(a) * k }; },
  update(g) { const w = g.weather; if (!w) return; const now = g.t >= w.start && g.t < w.end;
    if (now !== w.rain) { w.rain = now; Sim.note(g, now ? 'Empieza a llover: el fuego dura menos, los molotov pierden fuerza, se suma menos gente y se ve algo menos' : 'Deja de llover', now ? 'warn' : 'info'); Timeline.ev(g, 'rain', now ? 'Empieza a llover' : 'Deja de llover', null); if (now) Tips.show(g, 'rain'); } },
};
// huellas en el suelo: octavillas, cascos de botella, quemaduras y carteles tirados
// =====================================================================
// RECOGIDA AL PASO — los grupos van juntando material y apoyo sin pararse
// =====================================================================
const PICK = { R: 18, perGroup: 2, propShare: 0.5, debris: 3, drop: 3, bag: 4, bagEvery: 40, bagMax: 3, dropTTL: 150 };
const Pickup = {
  lootOf(p) { if (p.loot == null) p.loot = Math.round(PROP_TYPES[p.type].mat * PICK.propShare); return p.loot; },
  give(g, gr, k, v) { const F = g.fac[gr.fac]; if (k === 'a') F.res.a += v; else F.res.m += v;
    if (gr.fac === g.cfg.faction || g.hs) { gr._pk = (gr._pk || 0) + v; gr._pkK = k; } },
  // cada segundo
  update(g) {
    g.drops = (g.drops || []).filter(d => g.t - d.t < PICK.dropTTL);
    const R2 = PICK.R * PICK.R;
    for (const gr of g.groups) { if (gr.dead || !gr.alive || gr.combatT > 0) continue; let got = 0;
      for (const p of g.props) { if (got >= PICK.perGroup || p.state >= 3) continue; const px = (p.x + p.w / 2) * TILE, py = (p.y + p.h / 2) * TILE; if (dist2(px, py, gr.x, gr.y) > R2) continue;
        if (Pickup.lootOf(p) <= 0) continue; const v = Math.min(p.loot, PICK.perGroup - got); p.loot -= v; p.looted = (p.looted || 0) + v; got += v; Pickup.give(g, gr, 'm', v); }
      for (const d of g.debris) { if (got >= PICK.perGroup) break; if (d.loot == null) d.loot = PICK.debris; if (d.loot <= 0) continue; if (dist2((d.x + d.w / 2) * TILE, (d.y + d.h / 2) * TILE, gr.x, gr.y) > R2) continue;
        const v = Math.min(d.loot, PICK.perGroup - got); d.loot -= v; got += v; Pickup.give(g, gr, 'm', v); }
      for (let i = g.drops.length - 1; i >= 0; i--) { const d = g.drops[i]; if (d.fac && d.fac !== gr.fac) continue; if (dist2(d.x, d.y, gr.x, gr.y) > R2 * 1.5) continue; g.drops.splice(i, 1); Pickup.give(g, gr, d.k, d.v); }
      if (gr._pk) { const shown = gr._pk; gr._pk = 0; Fx.text(g, gr.x, gr.y - 14, '+' + Math.round(shown) + (gr._pkK === 'a' ? ' ' + (gr.fac === 'rev' ? 'APOYO' : 'PRESUP.') : ' MAT'), gr._pkK === 'a' ? '#ff8fb5' : '#ffd34d'); }
    }
    // los vecinos bajan bolsas en los sectores de la revuelta con gente cerca
    if (g.t - (g._bagT || 0) >= PICK.bagEvery) { g._bagT = g.t;
      if (g.drops.filter(d => d.k === 'a').length < PICK.bagMax) { const own = g.sectors.filter(q => q.owner === 'rev' && !q.contested && g.groups.some(gr => !gr.dead && gr.fac === 'rev' && dist(gr.x / TILE, gr.y / TILE, q.cx, q.cy) < 25));
        if (own.length) { const S = g.rng.pick(own); const nf = Nav.nearestFree(g, S.cx + g.rng.int(-6, 6), S.cy + g.rng.int(-6, 6), 6); if (nf) g.drops.push({ k: 'a', v: PICK.bag, x: (nf[0] + .5) * TILE, y: (nf[1] + .5) * TILE, t: g.t, fac: 'rev' }); } } }
    // constructores ociosos y con poco material: desmontan mobiliario cercano en sector propio
    for (const gr of g.groups) { if (gr.dead || !UNIT_TYPES[gr.type].builder || gr.orders.length || gr.combatT > 0 || g.fac[gr.fac].ai || g.fac[gr.fac].res.m >= 40) continue;
      if (g.t - (gr._idleSince || (gr._idleSince = g.t)) < 8) continue;
      let best = null, bd = 90 * 90;
      for (const p of g.props) { if (p.state >= 3 || !(p.type === 'bin' || p.type === 'car' || p.type === 'bench')) continue; const S = g.sectors[g.sid[p.y * g.md.W + p.x]]; if (!S || S.owner !== gr.fac) continue;
        const d = dist2((p.x + .5) * TILE, (p.y + .5) * TILE, gr.x, gr.y); if (d < bd) { bd = d; best = p; } }
      if (best) { Orders.issue(g, [gr], { t: 'interact', pid: best.id, auto: true }, false); gr._idleSince = null; } }
    for (const gr of g.groups) if (!gr.dead && gr.orders.length) gr._idleSince = null;
  },
  // al dispersarse un grupo deja material en el suelo para quien pase
  onDisperse(g, gr) { (g.drops = g.drops || []).push({ k: 'm', v: PICK.drop, x: gr.x, y: gr.y, t: g.t, fac: null }); },
  draw(b, g, inView) { for (const d of g.drops || []) { const X = Math.round(d.x), Y = Math.round(d.y); if (!inView(X, Y, 8)) continue; const bl = (g.t - d.t) > PICK.dropTTL - 15 && Math.floor(g.t * 3) % 2;
    if (bl) continue; if (d.k === 'a') { b.fillStyle = '#000'; b.fillRect(X - 3, Y - 2, 7, 6); b.fillStyle = '#ff8fb5'; b.fillRect(X - 2, Y - 1, 5, 4); b.fillStyle = '#fff'; b.fillRect(X - 1, Y - 3, 3, 2); }
    else { b.fillStyle = '#000'; b.fillRect(X - 3, Y - 3, 7, 6); b.fillStyle = '#c88a3a'; b.fillRect(X - 2, Y - 2, 5, 4); b.fillStyle = '#ffd34d'; b.fillRect(X - 2, Y, 5, 1); } } },
};
const Auto = {
  known(g, f) { const foe = enemyOf(f), out = []; for (const e of g.groups) { if (e.dead || e.fac !== foe) continue; if (e.vis[f]) out.push({ g: e, x: e.x, y: e.y, n: e.alive, vis: true }); } return out; },
  update(g) {
    for (const f of ['rev', 'pol']) { const F = g.fac[f]; if (F.ai) continue; const mine = groupsOf(g, f); if (!mine.length) continue; let known = null; const K = () => known || (known = Auto.known(g, f));
      // habilidades en automático
      const auto = mine.filter(gr => gr.autoAbil && gr.abilityCD <= 0); if (auto.length) AI.abilities(g, f, auto, K(), { ability: 1 }, { allies: mine, player: true });
      // retirada automática con la moral baja
      for (const gr of mine) {
        if (gr.noRet || gr.trapped || gr.combatT <= 0 || gr.morale >= 25 || UNIT_TYPES[gr.type].scout) continue; if (g.t - (gr._retT || -99) < 20) continue;
        const sp = AI.safePoint(g, f, gr, K()); if (!sp || dist(sp[0], sp[1], gr.x, gr.y) < 40) continue;
        gr._retT = g.t; Orders.issue(g, [gr], { t: 'move', x: sp[0], y: sp[1], auto: true }, false);
        if (f === g.cfg.faction) Sim.note(g, UNIT_TYPES[gr.type].name + ' se retira a reagruparse', 'warn', f, { x: gr.x, y: gr.y }); }
    }
  },
  // los grupos nuevos van solos al punto de reunión
  onSpawn(g, f, gr) { const R = g.fac[f].rally; if (!R || g.fac[f].ai) return; Orders.issue(g, [gr], { t: 'move', x: R[0], y: R[1] }, false); },
};
const Traces = {
  // al recuperar un sector, la policía borra a medias las pintadas y carteles y deja cinta en el suelo
  retake(g, S) { if (g.cfg.mode === 'demo') return; for (const d of g.decals) if (d.sid === S.id && (d.kind === 'graf' || d.kind === 'poster' || d.kind === 'sticker') && g.rng.next() < 0.75) d.kind = 'clean';
    const [hx, hy] = Sectors.heartPx(S); for (let k = 0; k < 3; k++) { const x = hx + g.rng.range(-50, 50), y = hy + g.rng.range(-50, 50); if (!Nav.blockedPx(g, x, y)) Traces.add(g, 'tape', x, y); } },
  add(g, k, x, y) { if (g.cfg.mode === 'demo') return; const T = g.ground || (g.ground = []); T.push([k, Math.round(x), Math.round(y), (g.rng.next() * 8) | 0]); if (T.length > 500) T.shift(); },
};

