// =====================================================================
// ÓRDENES (comunes a jugador e IA)
// =====================================================================
const Orders = {
  issue(g, groups, order, append) {
    for (const gr of groups) {
      if (gr.dead) continue;
      if (gr.type === 'escudos' && gr.abilityT > 0 && order.t !== 'hold') continue; // el muro no se mueve
      let o = Object.assign({}, order);
      if (gr.sit && o.t !== 'hold') { gr.sit = false; gr.ordT = Math.max(gr.ordT || 0, 2); } // levantarse lleva un momento
      if (!o.auto) gr.hold = o.t === 'hold';
      if (!o.auto && !o.plan && (o.t === 'fight' || o.t === 'attack') && Crowd.mass(gr) && gr.morale < 45 && g.rng.next() < 0.6) { // la gente no carga si no lo ve claro
        if (gr.fac === g.cfg.faction && g.t - (g.refuseT || -99) > 8) { g.refuseT = g.t; Sim.note(g, UNIT_TYPES[gr.type].name + ': la gente no quiere cargar con la moral tan baja; avanza sin atacar', 'warn', gr.fac, { x: gr.x, y: gr.y }); }
        if (o.x == null) continue; o.t = 'move'; }
      if (o.x != null && Nav.blockedPx(g, o.x, o.y)) { const nf = Nav.nearestFree(g, Math.floor(o.x / TILE), Math.floor(o.y / TILE), 8); if (nf) { o.x = (nf[0] + .5) * TILE; o.y = (nf[1] + .5) * TILE; } } // destino dentro de un edificio: la casilla libre más cercana
      if (!o.plan && !o.auto && gr.plan && gr.fac === g.cfg.faction) { gr.plan = null; if (g.t - (g.planNoteT || -99) > 3) { g.planNoteT = g.t; Sim.note(g, 'Orden directa: ' + UNIT_TYPES[gr.type].name + ' deja su intención', 'info', gr.fac); } } // una orden directa cancela la intención
      const cur = gr.orders[0], same = cur && cur.t === o.t && (o.x != null ? cur.x != null && dist(cur.x, cur.y, o.x, o.y) < 24 : cur.gid === o.gid && cur.sid === o.sid);
      if (!append && !o.auto) { if (!same && !(gr.ordT > 0)) gr.ordT = Crowd.delay(gr) * Chars.delayK(g, gr); // la orden tarda en correr entre la gente (repetirla o insistir no reinicia la espera)
        if ((o.t === 'move' || o.t === 'fight') && o.x != null && Crowd.mass(gr)) { const j = (1 - gr.cohesion) * 14, bx = o.x, by = o.y; o.x += g.rng.range(-j, j); o.y += g.rng.range(-j, j); if (Nav.blockedPx(g, o.x, o.y)) { o.x = bx; o.y = by; } } }
      if (o.t === 'regroup') { const nf = Nav.nearestFree(g, Math.floor(gr.x / TILE), Math.floor(gr.y / TILE), 6) || [gr.x / TILE, gr.y / TILE]; o.x = (nf[0] + 0.5) * TILE; o.y = (nf[1] + 0.5) * TILE; append = false; gr.ax = o.x; gr.ay = o.y; o.face = gr.head; Form.layout(g, gr); }
      if (o.formW != null && !append) { gr.formW = o.formW; Form.layout(g, gr); }
      if ((o.t === 'build' || o.t === 'interact') && !UNIT_TYPES[gr.type].builder) continue;
      if (o.t === 'follow' && o.gid === gr.id) continue;
      if (o.t === 'attack') { const tg = g.groups.find(x => x.id === o.gid); if (!tg) continue; o.lx = tg.x; o.ly = tg.y; }
      if (append && gr.orders.length) gr.orders.push(o); else { gr.orders = [o]; gr.field = null; Sim.refreshField(g, gr); for (const m of gr.members) if (!(m.target && m.target.m && (o.t === 'fight' || o.t === 'attack'))) m.target = null; }
    }
    if (g.tutorial) Tutorial.onOrder(g, order);
  },
  stop(g, groups) { for (const gr of groups) { gr.orders.length = 0; const nf = Nav.nearestFree(g, Math.floor(gr.x / TILE), Math.floor(gr.y / TILE), 4); if (nf) { gr.ax = gr.x; gr.ay = gr.y; if (Nav.blockedPx(g, gr.ax, gr.ay)) { gr.ax = (nf[0] + .5) * TILE; gr.ay = (nf[1] + .5) * TILE; } } gr.face = gr.head; gr.anchor = [gr.ax, gr.ay]; gr.field = null; Form.layout(g, gr); for (const m of gr.members) m.target = null; } },
};

