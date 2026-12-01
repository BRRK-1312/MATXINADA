// =====================================================================
// PROTOCOLO POLICIAL ESCALONADO
// =====================================================================
// fases: cada una permite más fuerza; subir con el aviso de disolución cumplido no cuesta opinión, saltárselo sí
const ESC = [
  { k: 'presencia', name: 'Presencia', dmg: 0, abil: ['muro', 'relevo'], desc: 'sin golpes: solo presencia y muro de escudos' },
  { k: 'empujones', name: 'Empujones', dmg: 0.4, abil: ['muro', 'relevo'], desc: 'empujones y golpes leves' },
  { k: 'carga', name: 'Carga', dmg: 1, abil: ['muro', 'relevo', 'carga'], desc: 'cargas y Unidad móvil' },
  { k: 'antidisturbios', name: 'Material antidisturbios', dmg: 1, abil: ['muro', 'relevo', 'carga', 'humo'], desc: 'también humo disuasorio' },
];
const PROTO = { warnT: 60, stepT: 45, noWarnOp: 6, rushOp: 3 };
const Protocol = {
  init(g) { if (!Cx.on(g, 'protocol')) { g.esc = null; return; } const free = g.cfg.mode === 'free' && !g.cfg.mission; g.esc = { lvl: free ? 0 : 2, warn: free ? null : -PROTO.warnT, lastT: -999 }; },
  warned(g) { const E = g.esc; return !!(E && E.warn != null && g.t - E.warn < (E.wt || PROTO.warnT)); }, // aviso en curso: parte de la gente se marcha
  legal(g) { const E = g.esc; return !!(E && E.warn != null && g.t - E.warn >= (E.wt || PROTO.warnT)); },
  warn(g) { const E = g.esc; if (!E) return 'no disponible'; if (E.warn != null) return 'el aviso ya se ha dado'; E.warn = g.t; E.wt = Npc.mediation(g) ? 40 : PROTO.warnT;
    if (E.wt < PROTO.warnT) Sim.note(g, 'Mediación: con observadores delante, el aviso se cumple en ' + E.wt + ' s', 'info');
    Sim.note(g, 'Aviso de disolución: la policía ordena dispersarse; dentro de ' + E.wt + ' s podrá escalar sin coste de opinión', 'warn'); Timeline.ev(g, 'warn', 'Aviso de disolución', 'pol'); return null; },
  raise(g) { const E = g.esc; if (!E) return 'no disponible'; if (E.lvl >= ESC.length - 1) return 'ya está en la fase máxima';
    if (!Protocol.legal(g)) Opinion.add(g, PROTO.noWarnOp, 'escalada sin aviso'); else if (g.t - E.lastT < PROTO.stepT) Opinion.add(g, PROTO.rushOp, 'escalada precipitada');
    if (Locs.pressed(g)) Opinion.add(g, LOC.pressOp, 'escalada con la sede rodeada');
    E.lvl++; E.lastT = g.t; Sim.note(g, 'Protocolo policial: ' + ESC[E.lvl].name + ' (' + ESC[E.lvl].desc + ')', g.cfg.faction === 'pol' ? 'info' : 'warn'); Timeline.ev(g, 'esc', ESC[E.lvl].name, 'pol'); return null; },
  lower(g) { const E = g.esc; if (!E || E.lvl === 0) return 'ya está en la fase mínima'; E.lvl--; E.lastT = g.t; Sim.note(g, 'Protocolo policial: se rebaja a ' + ESC[E.lvl].name, 'info'); return null; },
  dmg(g) { return g.esc ? ESC[g.esc.lvl].dmg : 1; },
  allows(g, id) { return !g.esc || !['carga', 'humo'].includes(id) || ESC[g.esc.lvl].abil.includes(id); },
  need(id) { const i = ESC.findIndex(e => e.abil.includes(id)); return i < 0 ? '' : ESC[i].name; },
  label(g) { return g.esc ? 'protocolo: ' + ESC[g.esc.lvl].name.toLowerCase() : ''; },
  // IA policial: aviso, espera y escalada paso a paso; el comisario agresivo a veces se lo salta
  ai(g, Pz, calm, desal) { const E = g.esc; if (!E) return; if (desal && !Protocol.legal(g)) E.warn = g.t - PROTO.warnT; // orden judicial
    const want = calm ? 0 : Pz && Pz.hunt ? 3 : 2; if (E.lvl >= want) return;
    if (!Protocol.legal(g)) { if (E.warn == null) Protocol.warn(g); else if (Pz && Pz.hunt && g.rng.next() < 0.04) Protocol.raise(g); }
    else if (g.t - E.lastT >= PROTO.stepT) Protocol.raise(g); },
};

