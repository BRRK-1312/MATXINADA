// =====================================================================
// CAMPAÑA DE CIUDAD: DECISIONES ENTRE DÍAS Y RASGOS DE LOS PERSONAJES
// =====================================================================
// Al acabar cada día se plantean dos decisiones; lo que elijas cambia cómo empieza el día siguiente.
// Efectos posibles (mods): res (apoyo/presupuesto), mat, op (opinión, + a favor de la revuelta), pres / norm (al empezar),
// arrK (llegada de gente todo el día), units (grupos extra al empezar), morale (moral inicial), detFree (se pagan las fianzas)
const CC_CARDS = {
  rev: [
    { id: 'fianzas', when: s => (s.det || 0) > 0, title: 'Fianzas o material', text: s => 'Hay ' + s.det + ' detenidos de días anteriores y la caja da para una cosa.',
      opts: [{ l: 'Pagar fianzas', d: 'Los detenidos salen y no hay gastos legales mañana, pero no queda dinero para material.', m: { detFree: 1, mat: -20 } }, { l: 'Comprar material', d: '+30 de material para barricadas mañana; los gastos legales siguen.', m: { mat: 30 } }] },
    { id: 'reunion', title: 'El Ayuntamiento propone una reunión', text: () => 'El concejal de turno os invita a «hablar con calma» mañana por la mañana.',
      opts: [{ l: 'Ir a la reunión', d: 'La ciudad lo ve bien (opinión +5), pero parte de la gente piensa que ya está todo hecho y viene menos.', m: { op: 5, arrK: 0.85 } }, { l: 'Plantón', d: 'Empezáis con más presión (+10), pero a algunos les parece una chulería (opinión −3).', m: { pres: 10, op: -3 } }] },
    { id: 'carteles', title: 'Noche de carteles', text: () => 'Alguien propone pasar la noche pegando carteles por todo el barrio.',
      opts: [{ l: 'A pegar carteles', d: 'Mañana llega más gente (+20 %), pero se gasta material en cola y papel (−15).', m: { arrK: 1.2, mat: -15 } }, { l: 'A dormir', d: 'La gente descansa: un grupo veterano más mañana.', m: { vets: 1 } }] },
    { id: 'influencer', title: 'Un influencer quiere grabar', text: () => 'Un tiktoker con muchos seguidores quiere retransmitir la próxima jornada en directo.',
      opts: [{ l: 'Que grabe', d: 'Más ojos: opinión +4… y más gente que viene a salir en el vídeo (+10 %).', m: { op: 4, arrK: 1.1 } }, { l: 'Mejor no', d: 'Sin circo: +15 de apoyo de la gente de siempre.', m: { res: 15 } }] },
    { id: 'caja', title: 'Caja de resistencia', text: () => 'Las asociaciones vecinales ofrecen montar una caja de resistencia.',
      opts: [{ l: 'Aceptar', d: '+40 de apoyo mañana, pero la prensa habla de «subvenciones» (opinión −2).', m: { res: 40, op: -2 } }, { l: 'Rechazar', d: 'Orgullo intacto: moral alta al empezar.', m: { morale: 10 } }] },
  ],
  pol: [
    { id: 'horas', title: 'Horas extra', text: () => 'Jefatura pregunta si se pagan horas extra para mañana.',
      opts: [{ l: 'Pagarlas', d: 'Una unidad de agentes más al empezar (−30 de presupuesto).', m: { units: 1, res: -30 } }, { l: 'No', d: 'Se ahorra: +20 de presupuesto.', m: { res: 20 } }] },
    { id: 'rueda', title: 'Rueda de prensa', text: () => 'Los medios piden una rueda de prensa del comisario.',
      opts: [{ l: 'Dar la cara', d: 'La ciudad agradece las explicaciones (opinión −4, a favor de la policía), pero cuesta 20 de presupuesto en asesores.', m: { op: -4, res: -20 } }, { l: 'Sin comentarios', d: 'Nada cambia… salvo los memes.', m: { op: 1 } }] },
    { id: 'mano', title: 'El jefe superior pide mano dura', text: () => '«Mañana se acaba esto», dice por teléfono el jefe superior.',
      opts: [{ l: 'Obedecer', d: '+60 de presupuesto, pero la ciudad se huele lo que viene (opinión +3 para la revuelta).', m: { res: 60, op: 3 } }, { l: 'Prudencia', d: 'La Delegación lo valora: empiezas con más normalidad (+6).', m: { norm: 6 } }] },
    { id: 'sindicato', title: 'El sindicato pide descanso', text: () => 'El sindicato policial denuncia turnos imposibles.',
      opts: [{ l: 'Conceder descanso', d: 'Las unidades empiezan con la moral alta (+10).', m: { morale: 10 } }, { l: 'Negarlo', d: '+30 de presupuesto, pero las unidades empiezan desanimadas (−10 de moral).', m: { res: 30, morale: -10 } }] },
    { id: 'camaras', title: 'Cámaras corporales', text: () => 'Una ONG pide que los agentes lleven cámaras corporales.',
      opts: [{ l: 'Ponerlas', d: 'Transparencia: opinión −3 (a favor de la policía), −15 de presupuesto.', m: { op: -3, res: -15 } }, { l: 'No', d: 'Ahorro: +10 de presupuesto.', m: { res: 10 } }] },
  ],
};
const CC_TRAITS = { carismatica: 'carismática', premiada: 'premiada', implacable: 'implacable', condecorado: 'condecorado', cuestionado: 'cuestionado' };
const CCDec = {
  pick(s) { const L = CC_CARDS[s.fac].filter(c => !c.when || c.when(s)), R = mulberry32((s.seed ^ (s.day * 2654435761)) >>> 0), out = [];
    const pool = L.filter(c => !(s.lastCards || []).includes(c.id)); const src = pool.length >= 2 ? pool : L;
    while (out.length < 2 && src.length) out.push(src.splice(Math.floor(R() * src.length), 1)[0].id); return out; },
  card(s, id) { return CC_CARDS[s.fac].find(c => c.id === id); },
  html(s) { if (!s.pending || !s.pending.length) return ''; return '<h3>Antes del día ' + s.day + '</h3><div class="cols">' + s.pending.map(id => { const c = CCDec.card(s, id); if (!c) return '';
      return `<div class="mis"><b>${escapeHtml(c.title)}</b><span>${escapeHtml(c.text(s))}</span>${c.opts.map((o, k) => `<div class="row"><button data-ccd="${id}" data-cco="${k}">${escapeHtml(o.l)}</button><span class="dim">${escapeHtml(o.d)}</span></div>`).join('')}</div>`; }).join('') + '</div>'; },
  choose(id, k) { const s = CityCamp.get(); if (!s || !s.pending || !s.pending.includes(id)) return; const c = CCDec.card(s, id), o = c && c.opts[k]; if (!o) return;
    s.mods = s.mods || {}; for (const [key, v] of Object.entries(o.m)) s.mods[key] = key === 'arrK' ? (s.mods[key] || 1) * v : (s.mods[key] || 0) + v;
    if (o.m.detFree) s.det = 0; if (o.m.vets) s.vets = Math.min(3, (s.vets || 0) + o.m.vets);
    s.pending = s.pending.filter(x => x !== id); s.log.push('Día ' + s.day + ' · ' + c.title + ': ' + o.l.toLowerCase()); CityCamp.save(s); },
  // al empezar el día: aplicar lo decidido
  apply(g, C) { const M = C.mods; if (!M) return; const P = g.cfg.faction, F = g.fac[P], out = [];
    if (M.res) { F.res.a = Math.max(0, F.res.a + M.res); out.push((M.res > 0 ? '+' : '') + M.res + ' ' + FACTIONS[P].res.a.toLowerCase()); }
    if (M.mat) { F.res.m = Math.max(0, F.res.m + M.mat); out.push((M.mat > 0 ? '+' : '') + M.mat + ' material'); }
    if (M.op && g.opinion != null) g.opinion = clamp(g.opinion + M.op, 0, 100);
    if (g.press) { if (M.pres) g.press.pres = clamp(g.press.pres + M.pres, 0, 100); if (M.norm) g.press.norm = clamp(g.press.norm + M.norm, 0, 100); }
    if (M.arrK && g.pulso) { g.pulso.arrK = M.arrK; g.pulso.arrUntil = 1e9; }
    if (M.units) for (let k = 0; k < M.units; k++) spawnGroupAt(g, P, P === 'pol' ? 'agentes' : 'manif', null);
    if (M.morale) for (const q of groupsOf(g, P)) q.morale = clamp(q.morale + M.morale, 0, 100);
    Sim.note(g, 'Lo decidido anoche: ' + (out.length ? out.join(', ') : 'ya se nota en la calle'), 'info', P); },
  // rasgos que se ganan (o se pierden) jugando
  traits(g, ch) { const C = g.chars; if (!C || !ch) return; const tr = ch.tr = Object.assign({}, C.tr || {}); const P = g.over && g.over.winner;
    if (C.lostT != null && C.det) tr.port = ''; else if (P === 'rev' && C.lostT == null) tr.port = 'carismatica';
    if (C.fotoHits > 0) tr.foto = 'premiada';
    ch.freed = (ch.freed || 0) + (C.freed || 0); if (ch.freed >= 4) tr.abog = 'implacable';
    const D = g.deleg; if (D) { if (D.ko >= 2) tr.comi = 'cuestionado'; else if (D.ok >= 2) tr.comi = 'condecorado'; } },
  traitText(s) { const C = s.chars; if (!C) return ''; const tr = C.tr || {}, t = k => tr[k] ? ' (' + CC_TRAITS[tr[k]] + ')' : '';
    return 'Personajes: portavoz ' + CHAR_NAMES.port[C.pi % CHAR_NAMES.port.length] + t('port') + (C.portDet ? ' · la anterior sigue detenida' : '') + ' · fotógrafa ' + C.foto + t('foto') + ' · abogada ' + C.abog + t('abog') + ' · comisario ' + C.comi + t('comi'); },
};
