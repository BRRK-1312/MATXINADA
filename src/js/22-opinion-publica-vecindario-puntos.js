// =====================================================================
// OPINIÓN PÚBLICA, VECINDARIO, PUNTOS CALIENTES, DILUIRSE Y DETENCIONES
// =====================================================================
// opinión: 0 = la ciudad con la policía · 100 = la ciudad con la revuelta; tiende a volver a 50
const OPINION = { start: 50, drift: 0.035, hi: 60, lo: 40, fatigue: 10 }; // fatigue: puntos ya acumulados por un mismo motivo a partir de los cuales cada incidente nuevo pesa la mitad
const Opinion = {
  add(g, v, why, x, y) { if (g.demo || g.opinion == null) return; v *= Npc.opMult(g, v, why, x, y);
    if (why && g.opLog && g.opLog[why]) v /= 1 + Math.abs(g.opLog[why]) / OPINION.fatigue; /* la prensa se cansa: cada incidente del mismo tipo pesa menos que el anterior */
    const o0 = g.opinion; g.opinion = clamp(g.opinion + v, 0, 100); Press.onOpinion(g, g.opinion - o0);
    if (why) { g.opLog = g.opLog || {}; g.opLog[why] = (g.opLog[why] || 0) + v; }
    for (const th of [30, 70]) if ((o0 < th) !== (g.opinion < th)) {
      const txt = g.opinion >= 70 ? 'Opinión pública: la ciudad se pone del lado de la revuelta' : g.opinion < 30 ? 'Opinión pública: la ciudad da la espalda a la revuelta' : 'Opinión pública: la ciudad vuelve a estar dividida';
      Sim.note(g, txt, (g.opinion > o0) === (g.cfg.faction === 'rev') ? 'good' : 'warn'); Tips.show(g, 'opinion'); } },
  revMult(g) { return g.opinion == null ? 1 : 0.7 + 0.6 * g.opinion / 100; }, // ingresos e incorporación de la revuelta (×0,7 a ×1,3)
  polMult(g) { return g.opinion == null ? 1 : 1.3 - 0.6 * g.opinion / 100; }, // presupuesto policial (×1,3 a ×0,7)
  tick(g) { if (g.opinion != null) g.opinion += clamp(OPINION.start - g.opinion, -OPINION.drift, OPINION.drift); },
  label(g) { const o = g.opinion; return o >= 70 ? 'con la revuelta' : o >= OPINION.hi ? 'favorable a la revuelta' : o > OPINION.lo ? 'dividida' : o > 30 ? 'favorable a la policía' : 'con la policía'; },
};
// vecindario: con opinión a favor, los vecinos ayudan en los sectores de su lado
const Neigh = {
  side(g) { return g.opinion == null ? null : g.opinion >= OPINION.hi ? 'rev' : g.opinion <= OPINION.lo ? 'pol' : null; },
  hostileFor(g, gr, S) { const sd = Neigh.side(g); return !!(sd && S && S.owner === sd && gr.fac !== sd); }, // calles hostiles: avanza más despacio y los vecinos lo delatan
  friendlyFor(g, gr, S) { const sd = Neigh.side(g); return !!(sd && S && S.owner === sd && gr.fac === sd); }, // caceroladas o apoyo vecinal: sube la moral
};

// causas de los cambios de moral: se acumulan y se muestran sobre los grupos propios
const MORALE_CAUSES = { apretados: 'apretados', sentada: 'sentada', golpes: 'golpes', flanco: 'flanco', calma: 'calma', superados: 'superados', dispersion: 'dispersión', rodeados: 'rodeados', panico: 'pánico', cansancio: 'cansancio', casa: 'en casa', cubierto: 'a cubierto', sinapoyo: 'sin apoyo', encapsulados: 'encapsulados', presion: 'presión policial', gas: 'gas', fuego: 'fuego', animo: 'ánimo', vecinos: 'apoyo vecinal' };
const Causes = {
  add(gr, k, v) { if (!gr.mc) gr.mc = {}; gr.mc[k] = (gr.mc[k] || 0) + v; },
  show(g, gr) { if (!gr.mc || gr.fac !== g.cfg.faction || g.demo) return; const el = g.t - (gr.mcT || 0); if (el < 4) return; gr.mcT = g.t;
    gr.mcRate = Object.entries(gr.mc).map(([k, v]) => [k, v / el]).filter(e => Math.abs(e[1]) >= 0.15).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3); // para la ficha del grupo
    let bk = null, bv = 0; for (const k in gr.mc) if (Math.abs(gr.mc[k]) > Math.abs(bv)) { bv = gr.mc[k]; bk = k; } gr.mc = {};
    if (bk && (bv <= -2 || (bv >= 2 && (g.sel.includes(gr) || bv >= 10)))) Fx.text(g, gr.x, gr.y - 18, (bv > 0 ? '+' : '-') + Math.round(Math.abs(bv)) + ' ' + I18n.t(MORALE_CAUSES[bk] || bk), bv > 0 ? '#7dffb0' : '#ff8070'); },
};

// reparto inicial: grupos separados para que se distinga cada uno
function spreadSpawn(g, fac, types) { // cada tipo puede ir como [tipo, personas]
  const [bx, by] = spawnPoint(g, fac), used = [], out = [];
  for (const it of types) { const [t, n] = Array.isArray(it) ? it : [it, null]; let pos = null;
    for (let r = 0; r < 120 && !pos; r += 6) for (let a = 0; a < 6.28 && !pos; a += 0.35) { const x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r;
      if (!Nav.blockedPx(g, x, y) && used.every(u => dist(u[0], u[1], x, y) > 62) && Nav.los(g, bx, by, x, y, 'move')) pos = [x, y]; }
    used.push(pos || [bx, by]); out.push(spawnGroupAt(g, fac, t, pos, n)); }
  return out;
}

// guion de la jornada (modo libre): un solo foco a la vez (punto caliente u orden de desalojo) y al menos JORNADA.gap s entre sucesos
const JORNADA = { gap: 30, wait: 20 };
const Jornada = {
  focus(g) { return !!(g.hot2 && g.hot2.cur) || !!(g.phase && g.phase.k === 'desal' && g.phase.target != null && !g.phase.result); },
  free(g) { return !Jornada.focus(g) && g.t - (g.jLast == null ? -999 : g.jLast) >= JORNADA.gap; },
  mark(g) { g.jLast = g.t; },
};
// puntos calientes (modo libre): un lugar que hay que controlar durante 90 s; cada variante da un premio distinto
const HOTSPOT = { first: 300, every: 240, dur: 90, r: 7 };
const HOT_KINDS = {
  telediario: { name: 'Directo del telediario', desc: 'las cámaras graban aquí: quien lo controle gana el relato y la opinión pública' },
  asamblea: { name: 'Asamblea vecinal', desc: 'si la revuelta la mantiene se suma gente; si la policía la disuelve, gana presupuesto' },
  visita: { name: 'Visita oficial', desc: 'una autoridad recorre la zona: si la policía asegura el lugar gana presupuesto; si la revuelta lo ocupa, la visita se suspende y la opinión se inclina a su favor' },
  pleno: { name: 'Pleno municipal', desc: 'se vota algo que afecta al barrio: una concentración ante el edificio institucional gana opinión y apoyo; si la policía la impide, gana presupuesto' },
  furgoneta: { name: 'Furgoneta de detenidos', desc: 'si la revuelta la controla libera a los detenidos; si no, la policía los traslada' },
};
const Hot = {
  on(g) { return g.cfg.mode === 'free' && !g.cfg.mission && !g.cfg.scn && Cx.on(g, 'hot'); },
  init(g) { if (!Hot.on(g)) return; g.hot2 = { next: HOTSPOT.first, cur: null }; g.hotWins = { rev: 0, pol: 0 }; },
  pick(g) { const homes = ['rev', 'pol'].flatMap(f => g.fac[f].spawns.map(q => sectorAtPx(g, (q.tx + .5) * TILE, (q.ty + .5) * TILE)));
    const cands = g.sectors.filter(s => !s.locked && !homes.includes(s)); if (!cands.length) return null;
    // preferencia: sectores en disputa o neutrales, luego cualquiera
    const pref = cands.filter(s => s.contested || !s.owner); return g.rng.pick(pref.length ? pref : cands); },
  update(g) { const H = g.hot2; if (!H) return;
    if (!H.cur) { if (g.t < H.next) return; if (!Jornada.free(g)) { H.next = g.t + JORNADA.wait; return; } let S = Hot.pick(g); if (!S) { H.next = g.t + 60; return; } Jornada.mark(g);
      const instS = g.sectors.filter(q => q.inst && !q.locked);
      const kinds = ['telediario', 'asamblea'].concat(g.detained > 0 ? ['furgoneta'] : [], Cx.on(g, 'events') ? ['visita'].concat(instS.length ? ['pleno'] : []) : []); const k = g.rng.pick(kinds);
      if (k === 'pleno') S = g.rng.pick(instS);
      H.cur = { k, sid: S.id, x: (S.cx + .5) * TILE, y: (S.cy + .5) * TILE, t0: g.t, rev: 0, pol: 0 };
      Sim.note(g, 'Punto caliente: ' + HOT_KINDS[k].name + ' (' + S.name + ') — ' + HOT_KINDS[k].desc, 'warn', null, { x: H.cur.x, y: H.cur.y, pause: true }); Tips.show(g, 'hotspot'); return; }
    const C = H.cur; const pr = Hot.presence(g, C); if (pr.rev > pr.pol) C.rev++; else if (pr.pol > pr.rev) C.pol++;
    if (g.t - C.t0 >= HOTSPOT.dur) Hot.resolve(g, C); },
  presence(g, C) { const r = { rev: 0, pol: 0 }, R2 = (HOTSPOT.r * TILE) ** 2; for (const m of g.members) if (!m.dead && !m.down && dist2(m.x, m.y, C.x, C.y) < R2) r[m.fac] += UNIT_TYPES[m.type].presence; r.rev += Mass.presAt(g, 'rev', C.x, C.y, Math.sqrt(R2)) * MASS.pres; return r; },
  resolve(g, C) { const H = g.hot2; H.cur = null; H.next = g.t + (g.arr ? 300 : HOTSPOT.every); const K = HOT_KINDS[C.k]; const S = g.sectors[C.sid];
    const w = C.rev > C.pol ? 'rev' : C.pol > C.rev ? 'pol' : null; let txt;
    if (!w) txt = 'nadie se impone';
    else { g.hotWins[w]++; Timeline.ev(g, 'hot', K.name + ': ' + FACTIONS[w].name.toLowerCase(), w, C.x, C.y);
      if (C.k === 'telediario') { Opinion.add(g, w === 'rev' ? 10 : -10, 'telediario'); txt = w === 'rev' ? 'el relato es para la revuelta (opinión +10)' : 'el relato es para la policía (opinión -10)'; }
      else if (C.k === 'asamblea') { if (w === 'rev') { g.fac.rev.res.a += 60; const gr = Hot.spawnRev(g, 'manif', 10, C); txt = gr ? 'la asamblea suma gente (+60 apoyo y un grupo de manifestantes)' : 'la asamblea suma gente (+60 apoyo)'; }
        else { g.fac.pol.res.a += 60; Opinion.add(g, -4, 'asamblea disuelta'); txt = 'la policía la disuelve (+60 presupuesto)'; } }
      else if (C.k === 'visita') { if (w === 'pol') { g.fac.pol.res.a += 80; Opinion.add(g, -3, 'visita oficial'); txt = 'la visita transcurre con normalidad (+80 presupuesto)'; }
        else { Opinion.add(g, 5, 'visita suspendida'); for (const q of groupsOf(g, 'pol')) q.morale = Math.max(0, q.morale - 10); txt = 'la visita se suspende: la policía pierde moral (opinión +5)'; } }
      else if (C.k === 'pleno') { if (w === 'rev') { Opinion.add(g, 6, 'pleno municipal'); g.fac.rev.res.a += 40; txt = 'la concentración llena el pleno (opinión +6, +40 apoyo)'; }
        else { g.fac.pol.res.a += 50; txt = 'la policía mantiene despejado el pleno (+50 presupuesto)'; } }
      else { if (w === 'rev') { const n = Math.min(g.detained, 14); g.detained -= n; Opinion.add(g, 3, 'detenidos liberados'); const gr = n >= 2 ? Hot.spawnRev(g, 'manif', n, C) : null; txt = (gr ? 'la revuelta libera a los detenidos y se unen: ' : 'la revuelta libera a los detenidos: ') + n; }
        else { g.fac.pol.res.a += 40; txt = 'la policía traslada a los detenidos (+40 presupuesto)'; } } }
    txt = K.name + ' (' + S.name + '): ' + txt;
    Sim.note(g, txt, !w ? 'info' : w === g.cfg.faction ? 'good' : 'bad', null, { x: C.x, y: C.y }); },
  spawnRev(g, type, n, C) { n = Math.min(n, factionLimit(g) - factionMembers(g, 'rev')); if (n < 2 || Sim.coordUsed(g, 'rev') + UNIT_TYPES[type].coord > g.fac.rev.cap) return null; const gr = spawnGroupAt(g, 'rev', type, [C.x, C.y], n); Auto.onSpawn(g, 'rev', gr); return gr; },
  draw(b, g, inView) { const C = g.hot2 && g.hot2.cur; if (!C || !inView(C.x, C.y, HOTSPOT.r * TILE + 10)) return; const R = HOTSPOT.r * TILE, n = 90, on = Math.floor(performance.now() / 300) & 1;
    for (let a = 0; a < n; a++) { if (a % 4 > 1) continue; const px = Math.round(C.x + Math.cos(a / n * 6.283) * R), py = Math.round(C.y + Math.sin(a / n * 6.283) * R); b.fillStyle = 'rgba(0,0,0,0.6)'; b.fillRect(px, py + 1, 2, 2); b.fillStyle = on ? '#ffe14d' : '#ff9a2e'; b.fillRect(px, py, 2, 2); }
    const left = Math.max(0, Math.ceil(HOTSPOT.dur - (g.t - C.t0))); drawTiny(b, String(left), Math.round(C.x) - 4, Math.round(C.y - R - 8), '#ffe14d', '#000'); },
  objText(g) { const C = g.hot2 && g.hot2.cur; if (!C) return null; const K = HOT_KINDS[C.k]; return 'Punto caliente: ' + K.name + ' (' + g.sectors[C.sid].name + ') · quedan ' + fmtTime(Math.max(0, HOTSPOT.dur - (g.t - C.t0))) + ' · revuelta ' + C.rev + ' s / policía ' + C.pol + ' s'; },
};

// diluirse (revuelta): el grupo se disuelve entre el vecindario y puede reaparecer en un punto de reunión o en un sector propio
const DILUTE = { minT: 20, coh: 0.2, walk: 12 }; // reaparecer lejos lleva más tiempo: la gente cruza la ciudad dispersa
const Dilute = {
  can(g, gr) { if (gr.fac !== 'rev' || gr.dead || gr.trapped || gr.combatT > 0 || gr.alive < 2) return 'en combate o encapsulado';
    let foe = false; Sim.near(g, gr.x, gr.y, 60, e => { if (e.fac !== gr.fac && !e.down) { foe = true; return false; } }); return foe ? 'hay policía demasiado cerca' : null; },
  go(g, gr) { const why = Dilute.can(g, gr); if (why) return why; const F = g.fac.rev; F.hidden = F.hidden || [];
    F.hidden.push({ id: gr.id, type: gr.type, n: tot(gr), morale: gr.morale, cohesion: gr.cohesion, t: g.t, x: gr.x, y: gr.y });
    for (const m of gr.members) if (!m.dead) { Fx.dust(g, m.x, m.y, 2); m.dead = true; } Sim.removeGroup(g, gr, 'diluido'); return null; },
  where(g, near) { const ru = g.structs.filter(q => q.fac === 'rev' && q.built && q.type === 'reunion'); const d = p => dist(p[0], p[1], near[0], near[1]);
    const pts = ru.map(q => { const mp = Build.mid(g, q); return [mp[0], mp[1] + 14]; }).concat(g.sectors.filter(s => s.owner === 'rev' && !s.locked).map(s => Sectors.heartPx(s))).concat((g.locs || []).filter(L => L.st === 'open' && LOC_KINDS[L.kind].fac === 'rev').map(L => [L.x, L.y]));
    return pts.sort((a, b) => d(a) - d(b))[0] || null; },
  wait(g, h, p) { return Math.max(0, Math.ceil(DILUTE.minT + (h.x != null && p ? dist(h.x, h.y, p[0], p[1]) / DILUTE.walk : 0) - (g.t - h.t))); },
  back(g, i, near) { const F = g.fac.rev, h = F.hidden && F.hidden[i]; if (!h) return 'no existe';
    const p = Dilute.where(g, near || [g.md.W * TILE / 2, g.md.H * TILE / 2]); if (!p) return 'no hay punto de reunión ni sector propio'; const w = Dilute.wait(g, h, p); if (w > 0) return 'aún están de camino (' + w + ' s)';
    const n = Mass.on(h.type) ? h.n : Math.min(h.n, factionLimit(g) - factionMembers(g, 'rev')); if (n < 1) return 'límite de personajes';
    F.hidden.splice(i, 1); const gr = spawnGroupAt(g, 'rev', h.type, p, n); gr.morale = h.morale; gr.cohesion = Math.max(0.3, h.cohesion - DILUTE.coh);
    Sim.note(g, UNIT_TYPES[h.type].name + ' reaparecen', 'good', 'rev', { x: gr.x, y: gr.y }); return null; },
};

// detenciones (policía): la gente de la revuelta que cae ante un grupo con el modo activado queda detenida y no vuelve
const DETAIN = { lock: 4, op: 0.35 };
const DETAIN_TYPES = ['agentes', 'escudos', 'movil'];

