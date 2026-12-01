// =====================================================================
// ARRANQUE
// =====================================================================
// =====================================================================
// RELOJ — 1 s de juego = 30 s del día; empieza a las 18:00 y anochece hacia las 21:30
// =====================================================================
const Clock = {
  START: 18 * 60, RATE: 0.5,
  min(g, t) { return g.cfg.mission === 'tut' || g.cfg.mode === 'demo' ? 12 * 60 : (g.clockStart != null ? g.clockStart : Clock.START) + (t != null ? t : g.t) * Clock.RATE; },
  hhmm(g, t) { const m = Math.floor(Clock.min(g, t)) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  night(g) { if (g.blackoutT > g.t) return 1; const h = (Clock.min(g) / 60) % 24; if (h >= 21.5 || h < 6) return 1; if (h >= 20.5) return h - 20.5; if (h < 7) return 1 - (h - 6); return 0; },
};

