// =====================================================================
// DILEMAS — presiones internas de cada bando y el concejal mediador
// =====================================================================
// Cada pocos minutos un bando tiene que elegir. Quien juega elige en un recuadro (30 s; si no, se queda con la opción
// prudente); la IA elige sola según su carácter. Lo elegido es una orden del jugador: se graba en las repeticiones y viaja en línea.
const DIL = { first: 200, gap: [190, 270], wait: 30 };
const DILEMMAS = {
  sindicato: { fac: 'pol', title: 'El sindicato exige relevos', text: () => 'El sindicato policial denuncia turnos de doce horas y amenaza con filtrarlo a la prensa.', def: 1,
    opts: [{ l: 'Conceder relevos', d: '−40 de presupuesto; todas las unidades descansan (moral +10, sin cansancio).', fx: g => { g.fac.pol.res.a = Math.max(0, g.fac.pol.res.a - 40); for (const q of groupsOf(g, 'pol')) { q.morale = Math.min(100, q.morale + 10); q.fatigue = 0; } } },
      { l: 'Aguantar', d: 'Moral −10 en todas las unidades y el sindicato lo filtra (opinión +2 para la revuelta).', fx: g => { for (const q of groupsOf(g, 'pol')) q.morale = Math.max(0, q.morale - 10); Opinion.add(g, 2, 'el sindicato lo filtra'); } }],
    ai: g => g.fac.pol.res.a >= 140 ? 0 : 1 },
  manodura: { fac: 'pol', title: 'El jefe superior pide mano dura', text: () => '«Esto se acaba hoy», dice el jefe superior. Ofrece presupuesto a cambio de resultados rápidos.', def: 1,
    opts: [{ l: 'Obedecer', d: '+60 de presupuesto y alerta +1, pero la Delegación se lo apunta: la próxima desautorización cuesta el doble.', fx: g => { const F = g.fac.pol; F.res.a += 60; F.alert = Math.min(4, F.alert + 1); if (g.deleg) g.deleg.hard = true; } },
      { l: 'Prudencia', d: 'La Delegación lo valora: normalidad +4.', fx: g => { if (g.press) g.press.norm = Math.min(100, g.press.norm + 4); } }],
    ai: g => { const Pz = PERSONAS[g.fac.pol.aiState.pers]; return Pz && Pz.hunt ? 0 : 1; } },
  viral: { fac: 'pol', title: 'Vídeo viral de un agente', text: () => 'Circula un vídeo de un agente golpeando a un chaval que ya estaba en el suelo.', def: 0, when: g => g.t > 300,
    opts: [{ l: 'Apartar al agente', d: 'La unidad pierde a tres agentes, pero la ciudad lo valora (opinión −3, a favor de la policía).', fx: g => { const q = groupsOf(g, 'pol').filter(x => x.type === 'agentes' || x.type === 'movil').sort((a, b) => b.alive - a.alive)[0]; if (q) { let n = 0; for (const m of q.members) if (!m.dead && !m.down && n < 3 && q.alive - n > 3) { m.dead = true; n++; } q.members = q.members.filter(m => !m.dead); q.alive = q.members.length; } Opinion.add(g, -3, 'agente apartado'); } },
      { l: 'Defenderlo', d: 'Las unidades se sienten respaldadas (moral +8), pero la ciudad se indigna (opinión +4 para la revuelta).', fx: g => { for (const q of groupsOf(g, 'pol')) q.morale = Math.min(100, q.morale + 8); Opinion.add(g, 4, 'vídeo de un agente'); } }],
    ai: g => g.opinion != null && g.opinion > 45 ? 0 : 1 },
  encapuchados: { fac: 'rev', title: 'Encapuchados en la manifestación', text: () => 'Un grupo de encapuchados quiere romper los escaparates de un banco. La asamblea tiene que decidir.', def: 1,
    opts: [{ l: 'Dejarles', d: '+25 de material y la gente más dura se viene arriba, pero la ciudad se asusta (opinión −5).', fx: g => { g.fac.rev.res.m += 25; Opinion.add(g, -5, 'escaparates rotos'); for (const q of groupsOf(g, 'rev')) if (q.type === 'bloc') q.morale = Math.min(100, q.morale + 15); } },
      { l: 'Pararles', d: 'La protesta se mantiene limpia (opinión +2), aunque hay bronca interna (moral −5).', fx: g => { Opinion.add(g, 2, 'protesta pacífica'); for (const q of groupsOf(g, 'rev')) q.morale = Math.max(0, q.morale - 5); } }],
    ai: g => AI.asm(g).manifStance ? 1 : g.rng.next() < 0.5 ? 0 : 1 },
  oferta: { fac: 'rev', title: 'El Ayuntamiento ofrece una reunión', text: () => '«Si desconvocáis hoy, mañana os recibimos». Es la oferta del alcalde.', def: 1, when: g => g.press && g.press.pres > 35,
    opts: [{ l: 'Aceptar y desconvocar', d: 'Presión +6 ahora mismo, pero un tercio de la gente se va a casa.', fx: g => { if (g.press) g.press.pres = Math.min(100, g.press.pres + 6); for (const q of groupsOf(g, 'rev')) if (q.mass) q.mass = Math.floor(q.mass * 0.67); } },
      { l: 'Seguir en la calle', d: 'Nadie se mueve: moral +5 y la oferta sigue en el aire.', fx: g => { for (const q of groupsOf(g, 'rev')) q.morale = Math.min(100, q.morale + 5); } }],
    ai: g => g.press && g.press.pres > 85 ? 0 : 1 },
  concejal: { fac: 'both', title: 'Un concejal se ofrece a mediar', text: () => 'Un concejal de la oposición se planta entre los dos bandos con un megáfono y propone hablar.', def: 1, when: g => g.press && Math.abs(g.press.pres - g.press.norm) < 25 && g.t > Press.limit(g) * 0.35,
    opts: [{ l: 'Sentarse a hablar', d: 'Revuelta: presión +8, pero durante 3 minutos llega menos gente. Policía: normalidad +8, pero la Delegación pide no cargar.', fx: (g, f) => { if (f === 'rev') { g.press.pres = Math.min(100, g.press.pres + 8); if (g.pulso) { g.pulso.arrK = 0.75; g.pulso.arrUntil = g.t + 180; } } else { g.press.norm = Math.min(100, g.press.norm + 8); if (g.deleg) g.deleg.cur = { k: 'nocarga', t0: g.t, bad: false }; } } },
      { l: 'Ni hablar', d: 'Revuelta: moral +5. Policía: +20 de presupuesto.', fx: (g, f) => { if (f === 'rev') for (const q of groupsOf(g, 'rev')) q.morale = Math.min(100, q.morale + 5); else g.fac.pol.res.a += 20; } }],
    ai: (g, f) => { const P = g.press; return (f === 'rev' ? P.pres < P.norm : P.norm < P.pres) ? 0 : 1; } },
};
const Dil = {
  on(g) { return !!(g.press && !g.cfg.mission && !g.demo && Cx.on(g, 'events')); },
  init(g) { g.dil = Dil.on(g) ? { next: DIL.first, cur: {}, done: [], both: {} } : null; },
  update(g) { const D = g.dil; if (!D || g.over) return;
    for (const f of ['rev', 'pol']) { const c = D.cur[f]; if (c && g.t - c.t0 >= DIL.wait) Dil.apply(g, f, c.id, DILEMMAS[c.id].def, true); }
    if (D.cur.rev || D.cur.pol || g.t < D.next) return; if (!Jornada.free(g)) { D.next = g.t + JORNADA.wait; return; }
    const ids = Object.keys(DILEMMAS).filter(k => !D.done.includes(k) && (!DILEMMAS[k].when || DILEMMAS[k].when(g))); if (!ids.length) { D.next = g.t + 60; return; }
    const id = ids[g.rng.int(0, ids.length - 1)], M = DILEMMAS[id]; D.done.push(id); D.next = g.t + g.rng.range(DIL.gap[0], DIL.gap[1]); Jornada.mark(g); D.both = {};
    for (const f of M.fac === 'both' ? ['rev', 'pol'] : [M.fac]) { if (g.fac[f].ai) Dil.apply(g, f, id, M.ai(g, f), false); else { D.cur[f] = { id, t0: g.t }; if (f === g.cfg.faction) Sfx.play('tick'); } } },
  // elección del jugador (envuelta para repeticiones y juego en línea)
  choose(g, f, id, k) { const D = g.dil; if (!D || !D.cur[f] || D.cur[f].id !== id) return; Dil.apply(g, f, id, k, false); },
  apply(g, f, id, k, timeout) { const D = g.dil, M = DILEMMAS[id], o = M.opts[k]; if (!o) return; delete D.cur[f]; o.fx(g, f); (D.log || (D.log = [])).push(id + '→' + (k === 0 ? 'a' : 'b') + (timeout ? '(sin respuesta)' : ''));
    const txt = M.title + ': ' + (f === 'rev' ? 'la asamblea decide «' : 'jefatura decide «') + o.l.toLowerCase() + '»' + (timeout ? ' (sin respuesta a tiempo)' : '');
    if (!g.demo) { Sim.note(g, txt, 'info', M.fac === 'both' ? null : f); Timeline.ev(g, 'event', txt, f); }
    if (M.fac === 'both') { D.both[f] = k; if (D.both.rev === 0 && D.both.pol === 0) { g.press.pres = Math.min(100, g.press.pres + 3); g.press.norm = Math.min(100, g.press.norm + 3); if (!g.demo) Sim.note(g, 'Acuerdo de mínimos: los dos bandos se sientan con el concejal', 'good'); } } },
  box() { const el = $('dilBox'); if (!el) return; const D = G && G.dil, P = G && G.cfg.faction, c = D && D.cur[P];
    if (!c || G.over) { el.hidden = true; el._h = ''; return; } const M = DILEMMAS[c.id], left = Math.max(0, Math.ceil(DIL.wait - (G.t - c.t0)));
    const h = `<div class="ph">${P === 'rev' ? 'La asamblea decide' : 'Decisión de jefatura'} · ${left} s</div><b>${escapeHtml(M.title)}</b><p>${escapeHtml(M.text(G))}</p>${M.opts.map((o, k) => `<button data-dil="${k}"${k === M.def ? ' class="def"' : ''}>${escapeHtml(o.l)}</button><div class="dim">${escapeHtml(o.d)}</div>`).join('')}`;
    el.hidden = false; if (el._h !== h) { el.innerHTML = h; el._h = h; } },
};
// vecinos que graban desde el balcón: testigos fijos; lo que pasa delante pesa un 40 % más en la opinión
const Balc = {
  init(g) { g.balc = []; if (!Npc.on(g)) return; const R = mulberry32((g.cfg.seed ^ 0xba1c) >>> 0), W = g.md.W, H = g.md.H, md = g.md;
    const cand = g.sectors.filter(s => !s.locked).sort((a, b) => a.id - b.id);
    for (let k = 0; k < Math.min(3, cand.length) * 4 && g.balc.length < 3; k++) { const S = cand[Math.floor(R() * cand.length)]; if (g.balc.some(b => b.sid === S.id)) continue;
      for (let t = 0; t < 40; t++) { const x = S.cx + Math.floor((R() - 0.5) * 16), y = S.cy + Math.floor((R() - 0.5) * 16); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        if (md.terr[y * W + x] === T_BUILD && walkTerr(md.terr[(y + 1) * W + x]) && !md.closed[(y + 1) * W + x]) { g.balc.push({ sid: S.id, x: (x + .5) * TILE, y: (y + .5) * TILE + 2 }); break; } } } },
  near(g, x, y) { return !!(g.balc && g.balc.some(b => dist2(b.x, b.y, x, y) < 70 * 70)); },
  draw(b, g, inView) { if (!g.balc) return; const on = Math.floor(performance.now() / 500) & 1;
    for (const q of g.balc) { if (!inView(q.x, q.y, 20)) continue; const X = Math.round(q.x), Y = Math.round(q.y);
      b.fillStyle = OUTLINE; b.fillRect(X - 4, Y - 7, 9, 8); b.fillStyle = '#e8d8a8'; b.fillRect(X - 3, Y - 6, 7, 6); b.fillStyle = '#5a4030'; b.fillRect(X - 1, Y - 5, 3, 3); b.fillStyle = '#2a2a2a'; b.fillRect(X - 1, Y - 2, 3, 3);
      b.fillStyle = '#7a6a5a'; b.fillRect(X - 4, Y + 1, 9, 1); if (on) { b.fillStyle = '#ffffff'; b.fillRect(X + 2, Y - 4, 1, 1); } } },
};
