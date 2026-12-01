// =====================================================================
// CAMPAÑA DE CIUDAD — un mapa de barrios a lo largo de varios días; la opinión, el material y los veteranos pasan de un día al siguiente
// =====================================================================
const CC_BARRIOS = [
  { name: 'Casco Viejo', x: 30, y: 38, nb: [1, 2, 3] }, { name: 'Ensanche', x: 66, y: 26, nb: [0, 3, 4] }, { name: 'La Ribera', x: 10, y: 66, nb: [0, 5] },
  { name: 'El Mercado', x: 46, y: 62, nb: [0, 1, 5, 6] }, { name: 'La Estación', x: 88, y: 50, nb: [1, 6] }, { name: 'Las Huertas', x: 26, y: 88, nb: [2, 3] }, { name: 'Los Tilos', x: 70, y: 84, nb: [3, 4] },
];
const CC = { win: 5, days: 10 };
const CityCamp = {
  get() { return Store.get('cityCamp', null); },
  save(s) { Store.set('cityCamp', s); },
  create(fac, diff) { const s = { fac, diff, day: 1, op: 50, mat: 0, vets: 0, seed: (Math.random() * 1e9) | 0, own: CC_BARRIOS.map(() => null), log: [], done: null }; s.own[0] = 'rev'; s.own[1] = 'pol'; CityCamp.save(s); return s; },
  count(s, f) { return s.own.filter(o => o === f).length; },
  canAttack(s, i) { const f = s.fac; return s.own[i] !== f && CC_BARRIOS[i].nb.some(j => s.own[j] === f); },
  start(i) { const s = CityCamp.get(); if (!s || s.done || !CityCamp.canAttack(s, i) || (s.pending && s.pending.length)) return;
    Game.start({ mode: 'free', faction: s.fac, diff: s.diff, startRes: 'medio', unitLimit: 1200, victory: 'presion', presLimit: 720, barrios: 'todos', seed: (s.seed + i * 7919 + s.day * 104729) >>> 0, mapId: MapLib.selected(), timeLimit: 720, revSide: (i + s.day) % 4, cplx: 'completo',
      cityCamp: { chars: s.chars || null, mods: s.mods || null, b: i, day: s.day, op: s.op, mat: s.mat, vets: s.vets, det: s.det || 0, polHurt: !!(s.lastHurt && s.lastHurt.pol > 15) } }); },
  apply(g) { const C = g.cfg.cityCamp; if (!C) return; if (g.opinion != null) g.opinion = clamp(C.op, 0, 100); const P = g.cfg.faction, E = enemyOf(P);
    g.fac[P].res.m += C.mat; const k = (1 + 0.1 * (C.day - 1)) * (C.polHurt && E === 'pol' ? 0.9 : 1);
    CCDec.apply(g, C); if (Chars.tr(g, 'comi', 'condecorado')) g.fac.pol.res.a += 40;
    if (C.det && P === 'rev') { const cost = Math.min(30, C.det); /* la abogada rebaja los gastos */ g.fac.rev.res.a = Math.max(0, g.fac.rev.res.a - cost); Sim.note(g, 'Gastos legales por ' + C.det + ' detenidos de días anteriores: −' + cost + ' apoyo', 'warn', 'rev'); }
    if (C.det && g.opinion != null) g.opinion = clamp(g.opinion + Math.min(5, C.det * 0.15), 0, 100); // solidaridad con los detenidos g.fac[E].res.a = Math.round(g.fac[E].res.a * k); g.fac[E].res.m = Math.round(g.fac[E].res.m * k);
    const vets = groupsOf(g, P).filter(q => !UNIT_TYPES[q.type].builder).slice(0, C.vets); for (const q of vets) { q.vet = true; q.morale = 100; }
    Sim.note(g, 'Campaña de ciudad · día ' + C.day + ' · ' + CC_BARRIOS[C.b].name + ': opinión ' + Math.round(C.op) + (C.mat ? ', +' + C.mat + ' material' : '') + (vets.length ? ', ' + vets.length + ' veteranos (★)' : '') + (C.day > 1 ? ' · el rival llega con un ' + Math.round((k - 1) * 100) + ' % más de recursos' : ''), 'info', P); },
  result(g) { const C = g.cfg.cityCamp; if (!C || g.replay || g.ccDone) return; g.ccDone = true; const s = CityCamp.get(); if (!s || s.day !== C.day) return; const P = g.cfg.faction, E = enemyOf(P), w = g.over.winner;
    s.own[C.b] = w || s.own[C.b]; const msg = [CC_BARRIOS[C.b].name + ': ' + (w === P ? 'lo ganas' : w ? 'lo gana el rival' : 'nadie se impone')];
    s.op = g.opinion == null ? s.op : Math.round(50 + (g.opinion - 50) * 0.7); s.mat = Math.min(50, Math.floor(g.fac[P].res.m * 0.5)); s.vets = Math.min(2, groupsOf(g, P).filter(q => q.morale >= 50 && !UNIT_TYPES[q.type].builder).length);
    const against = P === 'rev' ? s.op < OPINION.lo : s.op > OPINION.hi; // la ciudad se vuelve en tu contra: el rival avanza además por su cuenta
    if (against) { const fr = CC_BARRIOS.map((b, i) => i).filter(i => s.own[i] === P && CC_BARRIOS[i].nb.some(j => s.own[j] === E) && CityCamp.count(s, P) > 1); if (fr.length) { const i = fr[(s.day * 31) % fr.length]; s.own[i] = E; msg.push('la opinión está en tu contra y pierdes ' + CC_BARRIOS[i].name); } }
    const H = g.hurt || { rev: 0, pol: 0 }; s.det = (s.det || 0) + (g.detained || 0); s.lastHurt = H; const ch = Chars.carry(g); if (ch) { ch.freed = (s.chars && s.chars.freed) || 0; CCDec.traits(g, ch); s.chars = ch; if (ch.portDet) msg.push('la portavoz sigue detenida'); }
    s.mods = null;
    if (H[P] > 30 && s.vets > 0) { s.vets--; msg.push(H[P] + ' heridos propios: un grupo veterano no puede volver'); }
    if (H.pol > 15) msg.push(H.pol + ' agentes heridos: la policía llega mañana algo más débil');
    if (g.detained) msg.push(g.detained + ' detenidos pasan a disposición judicial');
    try { msg.push('titular: «' + Paper.content(g).head + '»'); } catch (e) { }
    s.log.push('Día ' + s.day + ': ' + msg.join('; ')); s.day++; s.lastCards = s.pending0 || []; s.pending = CCDec.pick(s); s.pending0 = s.pending.slice();
    if (CityCamp.count(s, P) >= CC.win) s.done = 'win'; else if (CityCamp.count(s, E) >= CC.win || !CityCamp.count(s, P)) s.done = 'lose'; else if (s.day > CC.days) s.done = CityCamp.count(s, P) > CityCamp.count(s, E) ? 'win' : 'lose';
    g.ccMsg = msg.join('; '); CityCamp.save(s); },
  html(g) { if (!g.cfg.cityCamp || !g.over) return ''; CityCamp.result(g); const s = CityCamp.get(); return '<p><b>Campaña de ciudad · ' + escapeHtml(g.ccMsg || '') + '</b>' + (s && s.done ? ' · ' + (s.done === 'win' ? '¡la ciudad es tuya!' : 'la campaña está perdida') : '') + '</p>'; },
  map(s) { const fc = f => f === 'rev' ? FACTIONS.rev.color : f === 'pol' ? FACTIONS.pol.color : '#8a8494';
    let svg = '<svg viewBox="0 0 100 100" class="ccmap" preserveAspectRatio="none">'; const seen = new Set();
    CC_BARRIOS.forEach((b, i) => b.nb.forEach(j => { const k = Math.min(i, j) + '-' + Math.max(i, j); if (seen.has(k)) return; seen.add(k); svg += `<line x1="${b.x}" y1="${b.y}" x2="${CC_BARRIOS[j].x}" y2="${CC_BARRIOS[j].y}" stroke="#4a4058" stroke-width="0.8"/>`; })); svg += '</svg>';
    return '<div class="ccwrap">' + svg + CC_BARRIOS.map((b, i) => { const can = !s.done && CityCamp.canAttack(s, i); return `<button class="ccb${can ? ' can' : ''}" data-cc="${i}" ${can ? '' : 'disabled'} style="left:${b.x}%;top:${b.y}%;border-color:${fc(s.own[i])}"><b style="color:${fc(s.own[i])}">${escapeHtml(b.name)}</b><span>${s.own[i] ? FACTIONS[s.own[i]].name : 'en disputa'}${can ? ' · luchar aquí' : ''}</span></button>`; }).join('') + '</div>'; },
};

