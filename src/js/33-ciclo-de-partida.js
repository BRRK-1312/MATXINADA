// =====================================================================
// CICLO DE PARTIDA
// =====================================================================
const Game = {
  start(cfg) {
    const vm = MapLib.getVM(cfg.mapId); if (!vm) { Menus.alert('El mapa seleccionado ya no está disponible.'); return; }
    Menus.loading('Generando escenario…');
    setTimeout(() => {
      try { createGame(cfg, vm); Game.enter(); }
      catch (e) { console.error(e); Menus.alert('No se pudo crear la partida: ' + e.message); Menus.main(); }
    }, 30);
  },
  enter() {
    R.cam.z = Settings.v.zoom; R.fitBuf(); R.buildTerrain(G);
    const sp = G.fac[G.cfg.faction].spawns[0]; R.centerOn((sp.tx + 0.5) * TILE, (sp.ty + 0.5) * TILE);
    $('menu').hidden = true; $('hud').hidden = false; $('tutBox').hidden = true; $('hsCover').hidden = true; Menus.closeModal(); UI.mode = null; UI.selStruct = null; UI.selLoc = null; UI.buildMenuOpen = false; UI.inspect = null; $('objPanel').hidden = true;
    $('attrib').innerHTML = escapeHtml(G.md.vmap.attribution) + (G.md.vmap.source === 'ficticio' ? '' : ' · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">openstreetmap.org/copyright</a>');
    G.lastAuto = G.t; G.seeAll = !!(G.cfg.spect || G.replay);
    if (!G.replay && !G.hs && !G.cfg.spect && G.cfg.mission !== 'tut' && G.cfg.mode !== 'editor' && !G.loaded) G.rec = { cfg: JSON.parse(JSON.stringify(G.cfg0)), log: [] };
    Sim.note(G, G.replay ? 'Repetición: T cambia la velocidad (×1, ×2, ×4) · ESPACIO pausa' : G.cfg.spect ? 'Modo espectador: la IA juega contra sí misma · T cambia la velocidad · ESPACIO pausa' : 'Pulsa ESPACIO para la pausa táctica · O muestra los objetivos', 'info');
    UI.refresh();
  },
  restart() { if (!G) return; const cfg = JSON.parse(JSON.stringify(G.cfg)); Game.start(cfg); },
  quit() { Editor.close(); if (G && G.net) { Net.send({ t: 'bye' }); Net.st = null; setTimeout(() => Net.close(), 300); } if (G && !G.over) Rec.store(G); G = null; $('hud').hidden = true; $('modal').noClose = false; Menus.closeModal(); Menus.main(); },
  loop: { last: 0, acc: 0, frames: 0, fpsT: 0, fps: 0, simMs: 0 },
};

