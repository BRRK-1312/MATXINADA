// =====================================================================
// DOS JUGADORES EN EL MISMO ORDENADOR — rondas de planificación en pausa y simulación
// =====================================================================
const HotSeat = {
  on(g) { return !!(g && g.cfg.players === 2 && g.cfg.mode !== 'demo' && !g.cfg.net); },
  init(g) { if (!HotSeat.on(g)) return; g.hs = { round: 0, first: 'rev', idx: 0, stage: 'cover', runT: 0 }; g.hotBy = { rev: {}, pol: {} }; g.hot = g.hotBy[g.cfg.faction]; g.paused = true; },
  planner(g) { const h = g.hs, a = h.round % 2 === 0 ? h.first : enemyOf(h.first); return h.idx === 0 ? a : enemyOf(a); },
  view(g, f) { g.hotBy[g.cfg.faction] = g.hot; g.cfg.faction = f; g.hot = g.hotBy[f]; g.sel = []; g.sectorOwnDirty = true;
    if (typeof UI !== 'undefined') { UI.selStruct = null; UI.selLoc = null; UI.mode = null; UI.inspect = null; UI.refresh(); } },
  cover(g) { const h = g.hs, f = HotSeat.planner(g); HotSeat.view(g, f); h.stage = 'cover'; g.paused = true;
    const el = typeof document !== 'undefined' && document.getElementById('hsCover'); if (!el || !el.style) return; el.hidden = false;
    $('hsTitle').textContent = 'Ronda ' + (h.round + 1) + ' · turno de ' + FACTIONS[f].name; $('hsTitle').style.color = FACTIONS[f].color;
    $('hsText').textContent = h.idx === 0 ? 'El otro jugador no debe mirar. Da tus órdenes con el juego en pausa y pulsa ESPACIO (o «Terminar turno») para pasar el ordenador.'
      : 'Da tus órdenes con el juego en pausa. Al terminar, la partida correrá ' + (g.cfg.turnLen || 15) + ' segundos y tú verás lo que pasa.'; },
  start(g) { $('hsCover').hidden = true; g.hs.stage = 'plan'; UI.refresh(); },
  endPlan(g) { const h = g.hs; if (h.stage !== 'plan') return; if (h.idx === 0) { h.idx = 1; HotSeat.cover(g); return; }
    h.stage = 'run'; h.runT = g.cfg.turnLen || 15; g.paused = false; UI.refresh(); },
  tick(g) { const h = g.hs; if (!h || h.stage !== 'run' || g.over) return; h.runT -= TICK; if (h.runT <= 0) { h.round++; h.idx = 0; HotSeat.cover(g); } },
};

