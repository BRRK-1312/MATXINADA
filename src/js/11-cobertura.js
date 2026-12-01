// =====================================================================
// COBERTURA — el frente de una barrera, quién está a cubierto y quién la ha rodeado
// =====================================================================
const Cover = {
  // posición relativa a una barrera, en casillas: t a lo largo (0 = extremo A), d con signo (>0 delante, <0 detrás)
  rel(s, x, y) { const px = x / TILE, py = y / TILE, ux = s.bx - s.ax, uy = s.by - s.ay, L = Math.hypot(ux, uy) || 1;
    return { t: ((px - s.ax) * ux + (py - s.ay) * uy) / L, d: (px - s.ax) * s.nx + (py - s.ay) * s.ny, L }; },
  standing(g, s, t) { for (let k = 0; k < s.cells.length; k++) { if (s.cbrk[k]) continue; const p = Build.cellPx(g, s.cells[k]); if (Math.abs(Cover.rel(s, p[0], p[1]).t - t) <= 1.1) return true; } return false; },
  update(g) {
    for (const m of g.members) m.cov = 0;
    const P = g.cfg.faction;
    for (const s of g.structs) {
      if (!s.line || !s.built) continue; s.covN = 0;
      const mp = Build.mid(g, s), L = Math.hypot(s.bx - s.ax, s.by - s.ay); let flank = false; const cand = [];
      Sim.near(g, mp[0], mp[1], (L / 2 + 4.5) * TILE, e => { const q = Cover.rel(s, e.x, e.y); if (q.t < -1 || q.t > q.L + 1) return;
        if (e.fac === s.fac) { if (q.d < -0.15 && q.d > -3.2) cand.push([e, q.t]); } else if (q.d < -0.4 && q.d > -4) flank = true; });
      if (flank) { if (s.fac === P && g.t - (s.flNoteT || -99) > 20 && g.t - (s.flankT || -99) > 2) { s.flNoteT = g.t; Sim.note(g, 'Te han rodeado la ' + STRUCT_TYPES[s.type].name.toLowerCase() + ': ya no da cobertura', 'bad', P, { x: mp[0], y: mp[1] }); } s.flankT = g.t; }
      if (g.t - (s.flankT || -99) < 2) continue;
      for (const [e, t] of cand) if (Cover.standing(g, s, t)) { e.cov = s.id; s.covN++; }
    }
  },
  // «Mantener» junto a una barrera propia: los grupos se colocan en línea detrás, repartiéndose el ancho
  holdBehind(g, sel) {
    const by = new Map(), done = [];
    for (const gr of sel) { if (gr.dead || !gr.alive) continue; let best = null, bd = 6;
      for (const s of g.structs) { if (!s.line || !s.built || s.fac !== gr.fac) continue; const q = Cover.rel(s, gr.x, gr.y);
        if (q.t < -2 || q.t > q.L + 2 || Math.abs(q.d) >= bd) continue; if (q.d > 0.3 && !STRUCT_TYPES[s.type].low) continue; bd = Math.abs(q.d); best = s; }
      if (best) { if (!by.has(best)) by.set(best, []); by.get(best).push(gr); } }
    for (const [s, list] of by) {
      const ux = s.bx - s.ax, uy = s.by - s.ay, L = Math.hypot(ux, uy) || 1, ex = ux / L, ey = uy / L;
      list.sort((a, b) => Cover.rel(s, a.x, a.y).t - Cover.rel(s, b.x, b.y).t);
      const tot = list.reduce((a, gr) => a + Math.max(1, gr.alive), 0), span = L + 1; let pos = 0;
      for (const gr of list) { const w = span * Math.max(1, gr.alive) / tot, c = -0.5 + pos + w / 2; pos += w;
        let x = (s.ax + ex * c - s.nx * 1.5) * TILE, y = (s.ay + ey * c - s.ny * 1.5) * TILE;
        if (Nav.blockedPx(g, x, y)) { const nf = Nav.nearestFree(g, Math.floor(x / TILE), Math.floor(y / TILE), 3); if (!nf) continue; x = (nf[0] + .5) * TILE; y = (nf[1] + .5) * TILE; }
        Form.set(g, gr, 'linea'); Orders.issue(g, [gr], { t: 'move', x, y, face: Math.atan2(s.ny, s.nx), formW: Math.max(10, w * TILE - 4) }, false); done.push(gr); }
    }
    return done;
  },
};

