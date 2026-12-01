// =====================================================================
// PARTIDA RÁPIDA: 12 MINUTOS, CONDICIONES AL AZAR Y PUNTUACIÓN
// =====================================================================
const QUICK_EV = {
  huelga: { name: 'Huelga general', desc: 'toda la jornada se suma más gente' },
  prensa: { name: 'Prensa internacional', desc: 'dos equipos de televisión más: lo que pasa ante las cámaras pesa el doble en la opinión' },
  lluvia: { name: 'Temporal', desc: 'llueve casi toda la partida y la gente se va antes' },
  tension: { name: 'Ambiente caldeado', desc: 'la policía empieza en fase de carga con el aviso dado' },
  calma: { name: 'Jornada tranquila', desc: 'sin evento especial' },
};
const QUICK_CLOCK = [[8 * 60, 'mañana'], [12 * 60, 'mediodía'], [18 * 60, 'tarde (hora punta)'], [22 * 60, 'noche']];
const Quick = {
  start(fac, daily) { const seed = daily ? hashStr('matxinada-' + daily) : (Math.random() * 1e9) | 0, R = new RNG(seed ^ 0x9e3779b9);
    Game.start({ mode: 'free', faction: fac, diff: 'normal', startRes: 'medio', unitLimit: 1200, victory: 'presion', presLimit: 720, barrios: 'todos', seed, mapId: daily ? 'ficticio' : MapLib.selected(), timeLimit: 720, quick: { ev: R.pick(Object.keys(QUICK_EV)), clock: R.int(0, QUICK_CLOCK.length - 1), daily: daily || null } }); },
  today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  dailyBest() { const b = Store.get('dailyBest', null); return b && b.date === Quick.today() ? b : { date: Quick.today(), rev: 0, pol: 0, tries: 0 }; },
  apply(g) { const Q = g.cfg.quick; if (!Q) return; g.clockStart = QUICK_CLOCK[Q.clock][0];
    if (Q.ev === 'prensa') for (let i = 0; i < 2; i++) { const h = Sectors.heartPx(g.rng.pick(g.sectors)); g.npcs.push({ id: newId(g), k: 'prensa', x: h[0], y: h[1], tx: null, ty: null, dir: 2, phase: 0, var: g.rng.int(0, 7) }); }
    if (Q.ev === 'lluvia') g.weather = Object.assign(g.weather || {}, { rain: false, start: 30, end: 1e9 });
    if (Q.ev === 'tension') { g.esc.lvl = 2; g.esc.warn = -PROTO.warnT; }
    const P = PERSONAS[g.fac.pol.aiState.pers];
    Sim.note(g, 'Partida rápida: ' + QUICK_EV[Q.ev].name + ' (' + QUICK_EV[Q.ev].desc + ') · ' + QUICK_CLOCK[Q.clock][1] + ' · comisario ' + P.name, 'info'); },
  recruitMult(g) { return g.cfg.quick && g.cfg.quick.ev === 'huelga' ? 1.3 : 1; },
  score(g) { const P = g.over.player || g.cfg.faction, E = enemyOf(P), w = g.over.winner === P; const op = P === 'rev' ? g.opinion - 50 : 50 - g.opinion;
    const parts = [['victoria', w ? 100 : 0], ['puntos de sector', sectorScore(g, P) * 8], ['puntos calientes', (g.hotWins ? g.hotWins[P] : 0) * 15], ['opinión pública', Math.round(op * 0.6)], ['grupos rivales fuera de combate', g.fac[E].stats.groupsLost * 4], ['grupos propios perdidos', -g.fac[P].stats.groupsLost * 3], ['rapidez', w ? Math.round(Math.max(0, 720 - g.t) / 12) : 0]];
    return { total: Math.max(0, parts.reduce((a, p) => a + p[1], 0)), parts }; },
  record(g) { const S = Quick.score(g), P = g.over.player || g.cfg.faction;
    if (g.cfg.quick.daily) { const b = Quick.dailyBest(); if (b.date !== g.cfg.quick.daily) return Object.assign(S, { rec: false, best: S.total }); b.tries = (b.tries || 0) + 1; const rec = S.total > (b[P] || 0); if (rec) b[P] = S.total; Store.set('dailyBest', b); return Object.assign(S, { rec, best: b[P], daily: true }); }
    const best = Store.get('quickBest', { rev: 0, pol: 0 }); const rec = S.total > (best[P] || 0); if (rec) { best[P] = S.total; Store.set('quickBest', best); } return Object.assign(S, { rec, best: best[P] }); },
  html(g) { if (!g.cfg.quick || !g.over) return ''; const S = g.quickScore || (g.quickScore = Quick.record(g));
    return '<p><b>' + (S.daily ? 'Reto diario ' + g.cfg.quick.daily + ' · ' : '') + 'Puntuación: ' + S.total + '</b>' + (S.rec ? ' · ¡nuevo récord!' : ' · récord: ' + S.best) + '</p><p class="dim">' + S.parts.filter(p => p[1]).map(p => p[0] + ' ' + (p[1] > 0 ? '+' : '') + p[1]).join(' · ') + '</p>'; },
};

