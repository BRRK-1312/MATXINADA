// =====================================================================
// RUMORES E INTENCIONES
// =====================================================================
// avisos de los vigías: movimiento aproximado de grupos rivales que se acercan y aún no se ven (posición con margen de error)
const RUMOR = { first: 30, gap: [25, 40], life: 40, far: 280, jit: 36, r: 6 };
// en línea, rumores y avisos se calculan para los dos bandos (igual en los dos equipos) y cada uno ve los suyos
const PerFac = {
  run(g, keys, fn) { if (!g.cfg.net) return fn(); const f0 = g.cfg.faction, by = g._by || (g._by = {});
    if (!by.rev) { for (const P of ['rev', 'pol']) { by[P] = {}; for (const k of keys) by[P][k] = g[k] == null ? g[k] : JSON.parse(JSON.stringify(g[k])); } }
    for (const P of ['rev', 'pol']) { for (const k of keys) g[k] = by[P][k]; g.cfg.faction = P; try { fn(); } finally { for (const k of keys) by[P][k] = g[k]; g.cfg.faction = f0; } }
    for (const k of keys) g[k] = by[f0][k]; },
  get(g, k) { return g.cfg.net && g._by && g._by[g.cfg.faction] ? g._by[g.cfg.faction][k] : g[k]; },
};
const Rumor = {
  on(g) { return g.cfg.mode !== 'demo' && g.cfg.mission !== 'tut' && !g.hs && !g.cfg.bench && Cx.on(g, 'rumor'); },
  init(g) { g.rumor = Rumor.on(g) ? { next: RUMOR.first, cur: null } : null; },
  update(g) { PerFac.run(g, ['rumor', 'info'], () => Rumor.update1(g)); },
  update1(g) { const R = g.rumor; if (!R) return; const P = g.cfg.faction, E = enemyOf(P);
    if (R.cur) { const C = R.cur; if (!Vis.seesPx(g, P, C.x, C.y) && g.t < C.t0 + RUMOR.life) return; R.cur = null; }
    if (g.t < R.next) return;
    let q = null, bd = RUMOR.far;
    for (const v of groupsOf(g, P)) if (UNIT_TYPES[v.type].scout && v.alive) for (const e of groupsOf(g, E)) if (!e.vis[P]) { const d = dist(v.x, v.y, e.x, e.y); if (d < bd) { bd = d; q = e; } }
    if (!q) { R.next = g.t + 8; return; }
    const jit = P === 'rev' && Locs.has(g, 'radio') ? 0 : RUMOR.jit; let x = q.x + g.rng.range(-jit, jit), y = q.y + g.rng.range(-jit, jit); if (Nav.blockedPx(g, x, y)) { x = q.x; y = q.y; }
    const S = sectorAtPx(g, x, y) || sectorAtPx(g, q.x, q.y); R.cur = { x, y, t0: g.t }; R.next = g.t + g.rng.range(...RUMOR.gap);
    if (g.info) g.info.vigT = g.t; Sim.note(g, 'Vigías (fiable): movimiento de ' + UNIT_TYPES[q.type].name + (S ? ' por ' + S.name : ''), 'warn', P, { x, y }); Tips.show(g, 'rumor'); },
  draw(b, g, inView) { const RS = PerFac.get(g, 'rumor'), C = RS && RS.cur; if (!C || !inView(C.x, C.y, RUMOR.r * TILE + 10)) return; const R = RUMOR.r * TILE, n = 70;
    for (let a = 0; a < n; a++) { if (a % 3) continue; const px = Math.round(C.x + Math.cos(a / n * 6.283) * R), py = Math.round(C.y + Math.sin(a / n * 6.283) * R); b.fillStyle = 'rgba(0,0,0,0.5)'; b.fillRect(px, py + 1, 2, 2); b.fillStyle = '#9fd4ff'; b.fillRect(px, py, 2, 2); }
    drawTiny(b, '?', Math.round(C.x) - 1, Math.round(C.y) - 3, '#9fd4ff', '#000'); },
};
// intenciones (órdenes de alto nivel): el grupo actúa solo hasta que le das una orden directa
const Plan = {
  set(g, gr, p) { gr.plan = p; gr.planT = -99; gr.planState = null; },
  label(g, gr) { const p = gr.plan; if (!p) return ''; if (p.k === 'defend') return 'defender ' + g.sectors[p.sid].name; if (p.k === 'escort') { const t = g.groups.find(x => x.id === p.gid); return t ? 'escoltar a ' + UNIT_TYPES[t.type].name : ''; } return 'presionar'; },
  go(g, gr, o) { o.plan = true; Orders.issue(g, [gr], o, false); gr.planT = g.t; },
  nearestFoe(g, gr, x, y, r) { let b = null, bd = r * r; for (const e of g.groups) if (!e.dead && e.fac !== gr.fac && (e.vis[gr.fac] || gr.fac !== g.cfg.faction)) { const d = dist2(e.x, e.y, x, y); if (d < bd) { bd = d; b = e; } } return b; },
  update(g) { for (const gr of g.groups) { if (gr.dead || !gr.plan || gr.trapped) continue; const p = gr.plan; const busy = gr.orders.length && g.t - gr.planT < 8;
    if (p.k === 'defend') { const S = g.sectors[p.sid], H = Sectors.heartPx(S); const foe = Plan.nearestFoe(g, gr, H[0], H[1], 100), att = gr.orders[0] && gr.orders[0].t === 'attack';
      if (foe && gr.morale > 30) { if (!(att && gr.orders[0].gid === foe.id)) Plan.go(g, gr, { t: 'attack', gid: foe.id }); } // solo ataca a quien está en su sector
      else if (att || (dist(gr.x, gr.y, H[0], H[1]) > 40 && !busy)) Plan.go(g, gr, { t: 'move', x: H[0], y: H[1] }); } // si el rival sale, no lo persigue: vuelve
    else if (p.k === 'press') { if (gr.morale < 35 && gr.planState !== 'back') { gr.planState = 'back'; const own = g.sectors.filter(s => s.owner === gr.fac && !s.locked).map(s => Sectors.heartPx(s)).sort((a, c) => dist(a[0], a[1], gr.x, gr.y) - dist(c[0], c[1], gr.x, gr.y))[0]; if (own) Plan.go(g, gr, { t: 'move', x: own[0], y: own[1] }); }
      else if (gr.planState === 'back' && gr.morale > 60) gr.planState = null;
      else if (gr.planState !== 'back' && !busy && dist(gr.x, gr.y, p.x, p.y) > 30) Plan.go(g, gr, { t: 'fight', x: p.x, y: p.y }); }
    else if (p.k === 'escort') { const t = g.groups.find(x => x.id === p.gid && !x.dead); if (!t) { gr.plan = null; continue; } const foe = Plan.nearestFoe(g, gr, t.x, t.y, 80);
      if (foe && gr.morale > 30) { if (!(gr.orders[0] && gr.orders[0].t === 'attack' && gr.orders[0].gid === foe.id)) Plan.go(g, gr, { t: 'attack', gid: foe.id }); }
      else if (!(gr.orders[0] && gr.orders[0].t === 'follow') && dist(gr.x, gr.y, t.x, t.y) > 36) Plan.go(g, gr, { t: 'follow', gid: t.id }); } } },
};

