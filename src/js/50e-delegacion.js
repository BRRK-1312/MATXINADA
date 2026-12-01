// =====================================================================
// DELEGACIÓN DEL GOBIERNO — directrices a la policía
// =====================================================================
// Delegación del Gobierno: manda directrices a la policía; cumplirlas da presupuesto y normalidad, saltárselas cuesta
const DELEG = { first: 120, gap: [200, 260] };
const DELEG_KINDS = {
  nocarga: { name: 'No cargar contra la gente durante 90 s', dur: 90 },
  sede: { name: 'Que no haya concentración ante la Delegación durante 120 s', dur: 120 },
  trafico: { name: 'Despejar el tráfico en {} antes de 150 s', dur: 150 },
  imagen: { name: 'Nada de cargas cerca de la prensa durante 120 s', dur: 120 },
};
const Deleg = {
  init(g) { const M = g.cfg.mission && MISSIONS[g.cfg.mission]; g.deleg = Press.on(g) || (M && M.deleg) ? { next: M && M.deleg ? 20 : DELEG.first, cur: null, ok: 0, ko: 0 } : null; },
  text(g) { const D = g.deleg, C = D && D.cur; if (!C) return ''; return DELEG_KINDS[C.k].name.replace('{}', C.sid != null ? g.sectors[C.sid].name : '') + ' · quedan ' + Math.max(0, Math.ceil(C.t0 + DELEG_KINDS[C.k].dur - g.t)) + ' s'; },
  polHits(g, near) { return g.groups.some(q => !q.dead && q.fac === 'pol' && q.combatT > 0 && q.orders[0] && (q.orders[0].t === 'fight' || q.orders[0].t === 'attack') && (!near || near(q))); },
  update(g) { const D = g.deleg; if (!D || g.over) return; const P = g.cfg.faction, CN = g.chars ? 'al comisario ' + g.chars.comi : 'a la jefatura';
    if (!D.cur) { if (g.t < D.next) return; const ks = ['nocarga', 'imagen', 'trafico'].concat((g.locs || []).some(L => L.kind === 'gov') ? ['sede'] : []); const k = ks[g.rng.int(0, ks.length - 1)];
      const C = D.cur = { k, t0: g.t, bad: false }; if (k === 'trafico') { const own = g.sectors.filter(q => q.owner === 'rev' && !q.locked); const S = own.length ? own[g.rng.int(0, own.length - 1)] : null; if (!S) { D.cur = null; D.next = g.t + 30; return; } C.sid = S.id; }
      if (!g.demo) { Sim.note(g, 'Delegación del Gobierno ' + CN + ': ' + Deleg.text(g).replace(/ · quedan.*/, ''), 'warn', 'pol'); Tips.show(g, 'deleg'); } return; }
    const C = D.cur, K = DELEG_KINDS[C.k], end = g.t >= C.t0 + K.dur;
    if (C.k === 'nocarga' && Deleg.polHits(g)) C.bad = true;
    if (C.k === 'imagen' && Deleg.polHits(g, q => Npc.near(g, 'prensa', q.x, q.y, NPCS.pressR))) C.bad = true;
    if (C.k === 'sede' && (g.locs || []).some(L => L.kind === 'gov' && L.pressed)) C.bad = true;
    if (!C.bad && !end) return; let ok = !C.bad; if (C.k === 'trafico') ok = end && g.sectors[C.sid].owner !== 'rev';
    D.cur = null; D.next = g.t + g.rng.range(DELEG.gap[0], DELEG.gap[1]);
    if (ok) { D.ok++; g.fac.pol.res.a += 50; if (g.press) g.press.norm = Math.min(100, g.press.norm + 5); if (!g.demo) Sim.note(g, 'La Delegación del Gobierno está satisfecha: +50 presupuesto, la normalidad avanza', 'good', 'pol'); }
    else { D.ko++; g.fac.pol.res.a = Math.max(0, g.fac.pol.res.a - (Chars.tr(g, 'comi', 'cuestionado') ? 50 : 30) * (D.hard ? 2 : 1)); D.hard = false; for (const q of groupsOf(g, 'pol')) q.morale = Math.max(0, q.morale - 5); if (g.press) g.press.pres = Math.min(100, g.press.pres + 3);
      if (!g.demo) { Sim.note(g, 'La Delegación del Gobierno desautoriza ' + CN + ': −30 presupuesto y menos moral', 'bad', 'pol'); Sim.note(g, 'Redes: la Delegación del Gobierno y la policía no se ponen de acuerdo', 'good', 'rev'); }
      Timeline.ev(g, 'event', 'La Delegación desautoriza a la policía', 'rev'); } },
};
