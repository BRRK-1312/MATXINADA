// =====================================================================
// LA GENTE DISPERSADA VUELVE — una hora de juego (2 min) después, al punto de reunión
// =====================================================================
const Returns = {
  // dónde vuelve la gente: puntos de reunión (misiones) o gaztetxes (modo libre)
  homes(g) { return g.structs.filter(q => q.fac === 'rev' && q.built && q.type === 'reunion').map(q => { const mp = Build.mid(g, q); return [mp[0], mp[1] + 14]; }).concat(Locs.openOf(g, 'gazte').map(L => [L.x, L.y])); },
  home(g) { return g.locs && g.locs.length ? 'al gaztetxe' : 'al punto de reunión'; },
  add(g, gr) { if (g.cfg.mode === 'demo') return; const hasR = Returns.homes(g).length > 0;
    const n = Math.round(tot(gr) * (hasR ? 0.5 : 0.2)); if (n < 2) return;
    (g.returns = g.returns || []).push({ t: g.t + 120, n, type: gr.type, tries: 0, hasR });
    if (g.cfg.faction === 'rev') { Tips.show(g, 'returns'); Sim.note(g, n + ' personas volverán dentro de una hora ' + (hasR ? Returns.home(g) : g.locs && g.locs.length ? '(sin gaztetxe vuelven muy pocas)' : '(sin punto de reunión vuelven muy pocas)'), 'info', 'rev'); } },
  update(g) { if (!g.returns || !g.returns.length) return;
    for (const r of g.returns.slice()) { if (r.t > g.t) continue;
      const ru = Returns.homes(g); let n = r.n, pos = null;
      if (ru.length) pos = ru[r.n % ru.length]; else if (r.hasR) n = Math.round(n * 0.4); // el punto de reunión ha caído mientras tanto
      n = Math.min(n, factionLimit(g) - factionMembers(g, 'rev'), UNIT_TYPES[r.type].maxMembers);
      if (n < 2) { g.returns.splice(g.returns.indexOf(r), 1); continue; }
      if (Sim.coordUsed(g, 'rev') + UNIT_TYPES[r.type].coord > g.fac.rev.cap && r.tries < 30) { r.tries++; r.t = g.t + 10; continue; } // espera a tener coordinación libre
      g.returns.splice(g.returns.indexOf(r), 1);
      const gr = spawnGroupAt(g, 'rev', r.type, pos, n);
      Sim.note(g, 'Vuelven ' + n + ' personas dispersadas' + (pos ? ' ' + Returns.home(g) : ''), g.cfg.faction === 'rev' ? 'good' : 'warn', null, { x: gr.x, y: gr.y });
      Timeline.ev(g, 'return', 'Vuelven ' + n + ' personas dispersadas', 'rev', gr.x, gr.y); } },
};

