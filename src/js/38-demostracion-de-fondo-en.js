// =====================================================================
// DEMOSTRACIÓN DE FONDO EN LOS MENÚS (IA contra IA)
// =====================================================================
const Demo = {
  start() {
    try { createGame({ mode: 'demo', faction: 'pol', diff: 'normal', seed: 7, mapId: 'ficticio', unitLimit: 300, barrios: 'todos', startRes: 'alto', victory: 'territorio' }, MapLib.getVM('ficticio'));
      G.demo = true; G.winFn = null; G.fac.pol.ai = true; G.fac.rev.ai = true; R.cam.z = 3; R.fitBuf(); R.buildTerrain(G);
      const s = G.sectors[0]; R.centerOn((s.cx + .5) * TILE, (s.cy + .5) * TILE); Demo.t = 0; }
    catch (e) { console.error(e); G = null; }
  },
  frame(dt) {
    Civ.update(G, dt); const L = Game.loop; L.acc += dt; let n = 0; while (L.acc >= TICK && n < 4) { Sim.step(G); L.acc -= TICK; n++; } if (n >= 4) L.acc = 0;
    if (!Settings.v.calmCam) { Demo.t += dt; R.cam.x += Math.cos(Demo.t * 0.05) * 9 * dt; R.cam.y += Math.sin(Demo.t * 0.037) * 6 * dt; R.clampCam(); }
    R.frame(G);
    if (G.t > 600) Demo.start();
  }
};

