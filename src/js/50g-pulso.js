// =====================================================================
// PULSO DE LA JORNADA — un director que reparte calma y tensión
// =====================================================================
// Cada 10 s mide la intensidad (choques en marcha y lo que se mueven la presión y la normalidad).
// Si la jornada se queda plana, mete un suceso; si se desmadra, da un respiro; hacia el 70 % del tiempo,
// el momento decisivo. Los sucesos favorecen un poco a quien va por detrás, sin regalar nada.
const PULSO = { every: 10, flat: 90, hot: 7, hotFor: 60, gap: 120, calm: 230, climax: 0.7 };
const PULSO_EV = {
  concierto: { fav: 'rev', name: 'Concierto improvisado', text: 'Una banda del barrio monta un concierto en {}: llega gente de todas partes' },
  viral: { fav: null, name: 'Vídeo viral', text: 'Un vídeo de la jornada se hace viral: {}' },
  futbol: { fav: 'pol', name: 'Partido en la tele', text: 'Juega el equipo de la ciudad: media calle se va al bar a verlo (llega menos gente durante 2 minutos)' },
  atasco: { fav: 'rev', name: 'Atasco monumental', text: 'Un atasco bloquea la ronda: las unidades policiales que vienen de camino tardan más' },
  caceroladas: { fav: 'rev', name: 'Cacerolada', text: 'Los balcones de {} se suman con una cacerolada: la gente se viene arriba' },
  comerciantes: { fav: 'pol', name: 'Los comerciantes protestan', text: 'Los comerciantes de {} piden que se abra la calle: la normalidad gana apoyos' },
  bocadillo: { fav: null, name: 'Pausa para el bocadillo', text: 'Todo el mundo necesita un respiro: los dos bandos se reorganizan' },
  decisivo: { fav: null, name: 'Hora punta', text: 'Llega la hora punta: sale muchísima gente del trabajo y la policía recibe refuerzos. Todo se decide ahora' },
};
const Pulso = {
  on(g) { return !!(g.press && !g.cfg.mission && Cx.on(g, 'events')); },
  init(g) { g.pulso = Pulso.on(g) ? { avg: 0, flatT: 0, hotT: 0, last: -999, climax: false, p0: 0, n0: 0, arrK: 1, arrUntil: 0, log: [] } : null; },
  // multiplicador de llegada de gente por sucesos en curso
  arrK(g) { const P = g.pulso; return P && P.arrUntil > g.t ? P.arrK : 1; },
  update(g) { const P = g.pulso; if (!P || g.over || g.t % PULSO.every >= 1) return; const Pr = g.press;
    let fight = 0; for (const q of g.groups) if (!q.dead && q.combatT > 0) fight++;
    const move = Math.abs(Pr.pres - P.p0) + Math.abs(Pr.norm - P.n0); P.p0 = Pr.pres; P.n0 = Pr.norm;
    const I = fight + move * 0.8; P.avg = P.avg * 0.7 + I * 0.3;
    P.flatT = P.avg < 1.5 ? P.flatT + PULSO.every : 0; P.hotT = P.avg > PULSO.hot ? P.hotT + PULSO.every : 0;
    const L = Press.limit(g);
    if (!P.climax && g.t >= L * PULSO.climax && !Jornada.focus(g)) { P.climax = true; Pulso.fire(g, 'decisivo'); return; }
    if (g.t - P.last < PULSO.gap || !Jornada.free(g)) return;
    if (P.hotT >= PULSO.hotFor) { Pulso.fire(g, 'bocadillo'); return; }
    if (P.flatT >= PULSO.flat || (g.t - Math.max(P.last, 60) > PULSO.calm && P.hotT === 0)) { // la jornada está plana (o hace mucho que no pasa nada nuevo): un suceso, mejor a favor de quien va por detrás
      const behind = Pr.pres + 8 < Pr.norm ? 'rev' : Pr.norm + 8 < Pr.pres ? 'pol' : null;
      const ks = Object.keys(PULSO_EV).filter(k => !['bocadillo', 'decisivo'].includes(k) && !P.log.includes(k) && (!behind || PULSO_EV[k].fav === behind || PULSO_EV[k].fav === null));
      const pool = ks.length ? ks : Object.keys(PULSO_EV).filter(k => !['bocadillo', 'decisivo'].includes(k));
      Pulso.fire(g, pool[g.rng.int(0, pool.length - 1)]); } },
  fire(g, k) { const P = g.pulso, E = PULSO_EV[k]; P.last = g.t; P.flatT = 0; P.hotT = 0; P.log.push(k); Jornada.mark(g);
    const own = g.sectors.filter(s => s.owner === 'rev' && !s.locked), S = own.length ? own[g.rng.int(0, own.length - 1)] : g.sectors.find(s => !s.locked), sn = S ? S.name.replace(/ · \d+$/, '') : 'el barrio', H = S ? Sectors.heartPx(S) : null;
    let txt = E.text.replace('{}', sn), x = H ? H[0] : null, y = H ? H[1] : null;
    if (k === 'concierto') { if (g.arr && H) Arrive.pool(g, H[0], H[1], 70); else if (H) { const gr = Hot.spawnRev && Hot.spawnRev(g, 'manif', 20, { x: H[0], y: H[1] }); } }
    else if (k === 'viral') { const behind = g.press.pres < g.press.norm ? 'rev' : 'pol', v = behind === 'rev' ? 6 : -6; Opinion.add(g, v, 'vídeo viral'); txt = E.text.replace('{}', behind === 'rev' ? 'una carga desproporcionada; la ciudad se indigna' : 'unos destrozos sin sentido; la ciudad se harta'); x = y = null; }
    else if (k === 'futbol') { P.arrK = 0.4; P.arrUntil = g.t + 120; x = y = null; }
    else if (k === 'atasco') { for (const q of g.fac.pol.queue) q.t += 20; P.arrK = 1; x = y = null; }
    else if (k === 'caceroladas') { for (const q of groupsOf(g, 'rev')) q.morale = Math.min(100, q.morale + 8); g.press.pres = Math.min(100, g.press.pres + 3); }
    else if (k === 'comerciantes') { g.press.norm = Math.min(100, g.press.norm + 5); }
    else if (k === 'bocadillo') { for (const q of g.groups) if (!q.dead) { q.morale = Math.min(100, q.morale + 6); q.fatigue = Math.max(0, (q.fatigue || 0) - 15); } x = y = null; }
    else if (k === 'decisivo') { if (g.arr) { g.arr.acc += 120; } const F = g.fac.pol; F.res.a += 60; F.alert = Math.min(4, F.alert + 1); Moment.fire(g, 'punta', x, y); }
    if (!g.demo) { Sim.note(g, E.name + ': ' + txt, 'warn', null, x != null ? { x, y, pause: k === 'decisivo' } : null); Timeline.ev(g, 'event', E.name, E.fav || null, x, y); } },
};
