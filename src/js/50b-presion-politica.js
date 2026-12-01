// =====================================================================
// PRESIÓN POLÍTICA — reivindicación, presión y normalidad, finales
// =====================================================================
// presión política: la calle empuja una reivindicación concreta; la policía busca que todo vuelva a la normalidad
const DEMANDS = [
  { k: 'desahucios', name: 'Que paren los desahucios del barrio', short: 'los desahucios', win: 'paraliza los desahucios del barrio' },
  { k: 'ambulatorio', name: 'Que no cierren el ambulatorio', short: 'el ambulatorio', win: 'mantiene abierto el ambulatorio' },
  { k: 'plan', name: 'Retirada del plan urbanístico', short: 'el plan urbanístico', win: 'retira el plan urbanístico' },
  { k: 'gaztetxe', name: 'Que no derriben el gaztetxe', short: 'el gaztetxe', win: 'renuncia a derribar el gaztetxe' },
  { k: 'billete', name: 'Que no suban el billete del transporte', short: 'el precio del billete', win: 'congela el precio del billete' },
];
const PRESS = { full: 1800, op: 0.18 };
const Press = {
  on(g) { return !!(g && ((g.cfg.mode === 'free' && !g.cfg.mission && !g.cfg.scn && g.cfg.victory !== 'dispersion' && g.cfg.victory !== 'surv') || (g.cfg.mission && MISSIONS[g.cfg.mission] && MISSIONS[g.cfg.mission].press))); },
  init(g) { g.press = null; if (!Press.on(g)) return; const R = mulberry32((g.cfg.seed ^ 0xde3a) >>> 0);
    const d = g.cfg.dem && DEMANDS.find(q => q.k === g.cfg.dem) || DEMANDS[Math.floor(R() * DEMANDS.length)];
    g.press = { dem: d.k, pres: 10, norm: 10, marks: {} };
    if (!g.demo && !g.cfg.bench) Sim.note(g, 'Reivindicación de la jornada: ' + d.name, 'info'); },
  dem(g) { return DEMANDS.find(q => q.k === (g.press && g.press.dem)) || DEMANDS[0]; },
  limit(g) { return g.cfg.presLimit || PRESS.full; },
  // lo que dice la prensa y la opinión pública también empuja: a favor de la revuelta, presión; en contra, normalidad
  onOpinion(g, v) { const P = g.press; if (!P || g.over) return; const k = PRESS.op * PRESS.full / Press.limit(g); if (v > 0) P.pres = Math.min(100, P.pres + v * k); else P.norm = Math.min(100, P.norm - v * k); },
  rates(g) { const k = PRESS.full / Press.limit(g), total = Math.max(1, sectorTotalScore(g)), people = Mass.people(g, 'rev') * (g.arr ? 1 : 3) /* sin llegada de gente los grupos son pequeños: misma escala */, op = g.opinion == null ? 50 : g.opinion;
    const sec = sectorScore(g, 'rev') / total, ps = sectorScore(g, 'pol') / total, inst = g.sectors.filter(q => q.inst && q.owner === 'rev').length;
    const sit = Math.min(3, g.groups.filter(q => !q.dead && q.fac === 'rev' && q.sit).length), locs = (g.locs || []).filter(L => LOC_REV.includes(L.kind) && L.st === 'open').length;
    const up = 0.06 * Math.min(1, people / 800) + 0.06 * sec + 0.035 * Math.max(0, op - 50) / 50 + 0.015 * inst + 0.012 * sit + 0.006 * Math.min(4, locs);
    // poca gente en la calle: la gente tarda lo mismo en llegar sea cual sea la duración, así que esto va al ritmo del reloj real (sin escalar)
    const few = g.t < 60 ? 0 : people < 150 ? 0.09 : people < 350 ? 0.05 : people < 600 ? 0.015 : 0;
    const down = 0.1 * ps + (g.t > Press.limit(g) / 3 ? 0.025 : 0) /* el cansancio: cuanto más dura, más cuesta mantener la calle */ + few / k + 0.05 * Math.max(0, 55 - op) / 55;
    const lk = clamp((Press.limit(g) - 720) / 1080, 0, 1), long = 1 - 0.35 * lk; // en jornadas largas la gente, los sucesos y los dilemas se acumulan: la presión sube algo más despacio
    const dr = Dem.rule(g); return { pres: (up + dr.p - (people < 250 ? 0.055 : 0.03)) * k * long, norm: (down + dr.n - (people > 900 ? 0.04 : 0.02)) * k * (1 + 0.2 * lk) }; },
  update(g) { const P = g.press; if (!P || g.over) return; const r = Press.rates(g); Dem.update(g); P.pres = clamp(P.pres + r.pres, 0, 100); P.norm = clamp(P.norm + r.norm, 0, 100); P.r = r;
    const me = g.cfg.faction;
    for (const [key, v, txt, fac] of [['p50', P.pres, 'El Ayuntamiento dice que «escucha» a los vecinos: la presión se nota', 'rev'], ['p80', P.pres, 'Se filtra que el gobierno estudia ceder: un último empujón', 'rev'], ['n50', P.norm, 'Las tiendas vuelven a abrir: la normalidad gana terreno', 'pol'], ['n80', P.norm, 'La protesta pierde fuelle: poca gente sigue en la calle', 'pol']])
      if (v >= +key.slice(1) && !P.marks[key]) { P.marks[key] = true; if (!g.demo) { Sim.note(g, txt, fac === me ? 'good' : 'warn'); Timeline.ev(g, 'event', txt, fac); } } },
  // final de la partida según la presión (solo con la condición «Presión política»)
  result(g) { const P = g.press; if (!P) return null; const D = Press.dem(g), op = g.opinion == null ? 50 : g.opinion;
    if (P.pres >= 100) return { w: 'rev', why: 'Concesión: el gobierno ' + D.win + (op < 35 ? ', aunque buena parte de la ciudad está en contra' : ''), out: 'concesion' };
    if (P.norm >= 100) return op > 65 ? { w: 'pol', why: 'Normalidad restablecida, pero la ciudad está con la revuelta: victoria pírrica', out: 'pirrica' } : { w: 'pol', why: 'Normalidad restablecida: la protesta se desmoviliza', out: 'normalidad' };
    if (g.t >= Press.limit(g)) return P.pres > P.norm ? { w: 'rev', why: 'Negociación a medias: se abre una mesa sobre ' + D.short + ' (presión ' + Math.round(P.pres) + ' a ' + Math.round(P.norm) + ')', out: 'mesa' } : { w: 'pol', why: 'Sin acuerdo: la jornada se diluye sin conseguir nada (normalidad ' + Math.round(P.norm) + ' a ' + Math.round(P.pres) + ')', out: 'nada' };
    return null; },
  hud(g) { const P = g.press; if (!P) return ''; const a = Math.round(P.pres), b = Math.round(P.norm);
    return `<b style="color:var(--rev)">${a}</b><span class="prbar"><span class="pa" style="width:${a / 2}%"></span><span class="pb" style="width:${b / 2}%"></span></span><b style="color:var(--pol)">${b}</b>`; },
  tip(g) { const P = g.press, r = P.r || { pres: 0, norm: 0 }, sg = v => (v >= 0 ? '+' : '') + (v * 60).toFixed(1) + '/min';
    return 'Reivindicación: ' + Press.dem(g).name + '\nPresión política ' + Math.round(P.pres) + ' (' + sg(r.pres) + ') · Normalidad ' + Math.round(P.norm) + ' (' + sg(r.norm) + ')\n\nLa presión sube con mucha gente en la calle, sectores e instituciones tomadas, sentadas, locales abiertos y la opinión pública a favor. La normalidad sube con los sectores de la policía, con poca gente en la calle y con la opinión en contra. Lo que pasa ante la prensa empuja una u otra.' + (g.cfg.victory === 'presion' ? '\nA 100 se acaba la partida; al llegar el tiempo límite gana quien tenga más.' : ''); },
};
