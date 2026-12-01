// =====================================================================
// MOMENTOS DESTACADOS — un segundo de cámara lenta, zum y un rótulo en lo que importa
// =====================================================================
// Solo es presentación: la simulación hace los mismos pasos, solo más despacio un instante. No en línea ni en el banco.
const MOMENTS = {
  clash: { t: '¡PRIMER CHOQUE!', s: 'siren' }, port: { t: '¡DETIENEN A LA PORTAVOZ!', s: 'siren' }, asm: { t: '¡LA ASAMBLEA DICE SÍ!', s: 'cheer' },
  punta: { t: 'HORA PUNTA', s: 'siren' }, desal: { t: 'ORDEN DE DESALOJO', s: 'siren' }, peel: { t: 'RETIRAN LA SENTADA', s: 'siren' },
};
const Moment = {
  fire(g, k, x, y) { if (!g || g.demo || g.cfg.bench || g.net || g.replay && g.replay.seek != null || Settings.v.moments === false || !MOMENTS[k]) return;
    if (g.moment && performance.now() - g.moment.t0 < 4000) return; g.momentDone = g.momentDone || {}; if (g.momentDone[k] && k !== 'asm') return; g.momentDone[k] = true;
    g.moment = { k, x, y, t0: performance.now(), sp: null, z0: null }; },
  frame(g) { const M = g && g.moment; if (!M) return; const el = $('momentBox'), e = (performance.now() - M.t0) / 1000;
    if (M.sp == null) { M.sp = g.speed; M.z0 = R.cam.z; g.speed = Math.min(g.speed, 0.35); el.textContent = I18n.t(MOMENTS[M.k].t); el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); Sfx.play(MOMENTS[M.k].s, M.x, M.y);
      if (M.x != null && !Settings.v.calmCam) { M.zoomed = true; R.cam.z = Math.min(8, M.z0 + 1); R.fitBuf(); R.centerOn(M.x, M.y); Director.userT = performance.now(); } } // zum de un paso entero: el pixel art no admite zum fraccionario
    if (e >= 1.7) { g.speed = M.sp; if (M.zoomed) { R.cam.z = M.z0; R.fitBuf(); R.centerOn(M.x, M.y); } el.hidden = true; g.moment = null; } },
};
