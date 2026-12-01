// =====================================================================
// FASES DEL MODO LIBRE — concentración, tensión y desalojo
// =====================================================================
const Phase = {
  init(g) { if (g.cfg.mode !== 'free' || !Cx.on(g, 'phase')) return; const R = new RNG(g.cfg.seed ^ 0x5eed);
    g.phase = { k: 'conc', t0: 0, first: null, evT: [140 + R.int(0, 60), 240 + R.int(0, 80)], evK: R.next() < 0.5 ? ['conv', 'ref'] : ['ref', 'conv'], done: [], target: null, result: null, deadline: 0 }; },
  recruitMult(g) { return g.phase && g.phase.k === 'conc' ? 1.5 : 1; },
  go(g, k, text, kind) { const P = g.phase; P.k = k; P.t0 = g.t; Jornada.mark(g);
    Sim.note(g, 'Fase de ' + PHASES[k].toLowerCase() + ': ' + text, kind || 'warn'); Timeline.ev(g, 'phase', 'Fase de ' + PHASES[k].toLowerCase() + ': ' + text, null); Tips.show(g, 'phase');
    if (k === 'desal') Phase.eviction(g); },
  // quien da el primer golpe en la concentración provoca la escalada y le da ventaja al rival
  onHit(g, fac) { const P = g.phase; if (!P || P.k !== 'conc' || P.first) return; P.first = fac;
    if (fac === 'pol') { Phase.go(g, 'tens', 'la policía carga contra una concentración pacífica y la indignación convoca a más gente'); Phase.convoke(g, 2); g.fac.rev.res.a += 40; Opinion.add(g, 8, 'carga contra la concentración'); }
    else { Phase.go(g, 'tens', 'la revuelta inicia los enfrentamientos y la policía eleva la alerta'); const F = g.fac.pol; F.alert = Math.min(4, F.alert + 1); F.res.a += 60; Opinion.add(g, -8, 'la revuelta golpea primero'); } },
  convoke(g, n) {
    const b = g.barrios.find(x => !x.unlocked); if (b) { b.unlocked = true; for (const id of b.sectors) g.sectors[id].locked = false; g.sectorOwnDirty = true; }
    if (g.arr) { g.arr.acc += 45 * n; Sim.note(g, 'La indignación convoca: llega más gente por los accesos' + (b ? ' (se abre ' + b.name + ')' : ''), g.cfg.faction === 'rev' ? 'good' : 'warn'); Timeline.ev(g, 'event', 'La indignación convoca a más gente', 'rev'); return; }
    let pos = null; const src = b ? g.sectors[b.sectors[0]] : null; if (src) { const nf = Nav.nearestFree(g, src.cx, src.cy, 8); if (nf) pos = [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE]; }
    let last = null; for (let k = 0; k < n; k++) last = spawnGroupAt(g, 'rev', 'manif', pos);
    Sim.note(g, 'Convocatoria: llega gente ' + (b ? 'de ' + b.name : 'de otros barrios') + ' (' + n + (n > 1 ? ' grupos' : ' grupo') + ' de manifestantes)', g.cfg.faction === 'rev' ? 'good' : 'warn', null, last ? { x: last.x, y: last.y } : null);
    Timeline.ev(g, 'event', 'Convocatoria: llega gente ' + (b ? 'de ' + b.name : 'de otros barrios'), 'rev', last && last.x, last && last.y); },
  reinforce(g) { const gr = spawnGroupAt(g, 'pol', 'agentes', null); g.fac.pol.res.a += 40;
    Sim.note(g, 'Llegan refuerzos de otra comisaría: una unidad de agentes', g.cfg.faction === 'pol' ? 'good' : 'warn', null, { x: gr.x, y: gr.y }); Timeline.ev(g, 'event', 'Refuerzos de otra comisaría', 'pol', gr.x, gr.y); },
  update(g) { // cada segundo
    const P = g.phase; if (!P || g.over) return;
    if (P.k === 'conc') { if (g.t >= 180 || sectorsOwned(g, 'rev') >= 4) Phase.go(g, 'tens', 'se acaba la calma y empiezan los empujones'); return; }
    for (let k = 0; k < 2; k++) if (!P.done[k] && g.t >= P.evT[k]) { if (!Jornada.free(g)) { P.evT[k] = g.t + JORNADA.wait; continue; } P.done[k] = true; if (g.arr) continue; /* con llegada de gente y refuerzos a petición, sobran */ Jornada.mark(g); if (P.evK[k] === 'conv') Phase.convoke(g, 1); else Phase.reinforce(g); }
    if (P.k === 'tens') { // la orden de desalojo espera a que termine el punto caliente en curso
      if ((g.t >= 480 || sectorScore(g, 'rev') >= sectorTotalScore(g) * 0.45) && !Jornada.focus(g)) Phase.go(g, 'desal', 'llega la orden de desalojo', 'bad');
      return; }
    if (P.k === 'desal' && P.target != null && !P.result) { const S = g.sectors[P.target]; if (S.owner !== 'rev') Phase.result(g, 'pol'); else if (g.t >= P.deadline) Phase.result(g, 'rev'); }
  },
  eviction(g) { const P = g.phase; const own = g.sectors.filter(q => q.owner === 'rev'); if (!own.length) return;
    // se desaloja el sector más valioso que no sea la base de la revuelta, con preferencia por el más expuesto a la policía
    const W = g.md.W, base = new Set(g.fac.rev.spawns.map(sp => g.sid[sp.ty * W + sp.tx])), ps = g.fac.pol.spawns[0];
    const val = q => (q.bonus === 'clave' || q.inst ? 2 : 1) * 100 + Math.min(60, q.tiles / 40) - (ps ? dist(q.cx, q.cy, ps.tx, ps.ty) * 0.35 : 0) - (base.has(q.id) && own.length > 1 ? 1000 : 0);
    own.sort((a, b) => val(b) - val(a)); const S = own[0]; P.target = S.id; P.deadline = g.t + 180;
    const F = g.fac.pol; F.res.a += 100; F.alert = Math.min(4, F.alert + 1);
    for (const t of DESAL_UNITS) spawnGroupAt(g, 'pol', t, null);
    const x = (S.cx + .5) * TILE, y = (S.cy + .5) * TILE;
    Sfx.play('siren', x, y);
    Sim.note(g, g.cfg.faction === 'rev' ? 'Orden de desalojo de ' + S.name + ': resiste 3 minutos' : 'Orden de desalojo: recupera ' + S.name + ' en 3 minutos', g.cfg.faction === 'rev' ? 'bad' : 'warn', null, { x, y, pause: true });
    Timeline.ev(g, 'desal', 'Orden de desalojo de ' + S.name, 'pol', x, y); Moment.fire(g, 'desal', x, y); },
  result(g, w) { const P = g.phase; P.result = w; const S = g.sectors[P.target], x = (S.cx + .5) * TILE, y = (S.cy + .5) * TILE;
    for (const gr of g.groups) if (!gr.dead) gr.morale = clamp(gr.morale + (gr.fac === w ? 12 : -15), 0, 100);
    if (w === 'rev') g.fac.pol.res.a = Math.max(0, g.fac.pol.res.a - 50);
    const txt = w === 'pol' ? S.name + ' desalojada: la revuelta pierde moral' : S.name + ' resiste el desalojo: la policía pierde moral y presupuesto';
    Sim.note(g, txt, w === g.cfg.faction ? 'good' : 'bad', null, { x, y }); Timeline.ev(g, 'desal', txt, w, x, y); },
  label(g) { const P = g.phase; if (!P) return ''; let t = 'Fase: ' + PHASES[P.k];
    if (P.k === 'desal' && P.target != null && !P.result) t += ' · ' + g.sectors[P.target].name + ' ' + fmtTime(P.deadline - g.t); return t; },
};
