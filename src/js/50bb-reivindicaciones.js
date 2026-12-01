// =====================================================================
// REIVINDICACIONES CON MECÁNICA PROPIA — cada jornada se juega distinto
// =====================================================================
// desahucios: dos portales que defender · ambulatorio: los heridos indignan el doble · gaztetxe: el local es el corazón
// billete: plantarse en el metro presiona pero cansa a los vecinos · plan: el pleno del Ayuntamiento lo decide todo
const DEM_EV = {
  desahucios: { k: 'comitiva', name: 'Comitiva judicial', text: 'Llega la comitiva judicial al portal de {}: si la policía controla ese sector en 2 minutos, el desahucio se ejecuta; si no, se aplaza', dur: 120 },
  ambulatorio: { k: 'sanitarios', name: 'Batas blancas', text: 'El personal del ambulatorio sale con sus batas y se suma a la protesta' },
  gaztetxe: { k: 'okupacion', name: 'Tapiado del gaztetxe', text: 'Llega una cuadrilla a tapiar el gaztetxe de {}: si la policía controla ese sector en 2 minutos, lo tapian; si no, se van por donde han venido', dur: 120 },
  billete: { k: 'huelgaBus', name: 'Huelga de conductores', text: 'Los conductores de autobús paran en solidaridad: mucha gente baja a la calle a pie durante 2 minutos' },
  plan: { k: 'pleno', name: 'Pleno extraordinario', text: 'El Ayuntamiento convoca un pleno extraordinario sobre el plan en {}: quien controle ese sector en 2 minutos se lleva el debate', dur: 120 },
};
const Dem = {
  // casillas clave de cada reivindicación (portales, el gaztetxe, la sede del pleno)
  init(g) { const P = g.press; if (!P) return; const D = Press.dem(g), R = mulberry32((g.cfg.seed ^ 0x7e11) >>> 0), W = g.md.W;
    const homes = new Set(['rev', 'pol'].flatMap(f => g.fac[f].spawns.map(q => g.sid[q.ty * W + q.tx])));
    const cand = g.sectors.filter(s => !homes.has(s.id)); if (!cand.length) return;
    const pick = n => { const c = cand.slice(), out = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(R() * c.length), 1)[0].id); return out; };
    P.evT = Math.round(Press.limit(g) * (0.35 + R() * 0.15)); // el suceso propio, a media jornada
    if (D.k === 'desahucios') P.spots = pick(2);
    else if (D.k === 'gaztetxe') { const L = (g.locs || []).find(q => q.kind === 'gazte'); P.spots = L ? [L.sid] : pick(1); }
    else if (D.k === 'plan') { const S = g.sectors.find(s => s.inst && !homes.has(s.id)) || g.sectors.find(s => s.bonus === 'clave' && !homes.has(s.id)); P.spots = S ? [S.id] : pick(1); }
    else P.spots = []; },
  label(g) { const D = Press.dem(g); return { desahucios: 'PORTAL', gaztetxe: 'GAZTETXE', plan: 'PLENO' }[D.k] || null; },
  // aportación por segundo, antes de escalar por la duración
  rule(g) { const P = g.press, D = Press.dem(g), r = { p: 0, n: 0 }; const own = id => g.sectors[id] && g.sectors[id].owner;
    if (D.k === 'desahucios') for (const id of P.spots || []) { if (own(id) === 'rev') r.p += 0.02; else if (own(id) === 'pol') r.n += 0.03; }
    else if (D.k === 'gaztetxe') { if ((g.locs || []).some(L => L.kind === 'gazte' && L.st === 'open')) r.p += 0.02; for (const id of P.spots || []) if (own(id) === 'pol') r.n += 0.02; }
    else if (D.k === 'plan') for (const id of P.spots || []) { if (own(id) === 'rev') r.p += 0.035; else if (own(id) === 'pol') r.n += 0.02; }
    else if (D.k === 'billete' && g.arr) { let n = 0; for (const s of g.arr.stops) if (s.metro && g.groups.some(q => !q.dead && q.fac === 'rev' && q.type === 'manif' && dist2(q.x, q.y, s.x, s.y) < 60 * 60)) n++;
      n = Math.min(2, n); r.p += 0.025 * n; if (n && g.tick % 300 < 30) Opinion.add(g, -0.3 * n, 'metro cortado'); }
    return r; },
  // los heridos de la revuelta indignan más si lo que se defiende es el ambulatorio
  onHurt(g, m) { const P = g.press; if (!P || Press.dem(g).k !== 'ambulatorio' || m.fac !== 'rev') return; P.pres = Math.min(100, P.pres + 0.12); },
  onEvict(g, L) { const P = g.press; if (!P || Press.dem(g).k !== 'gaztetxe' || L.kind !== 'gazte') return; P.pres = Math.max(0, P.pres - 12); P.norm = Math.min(100, P.norm + 6);
    Sim.note(g, 'Han desalojado el gaztetxe: la reivindicación se queda sin su casa (presión −12)', g.cfg.faction === 'rev' ? 'bad' : 'good'); },
  // suceso propio de la reivindicación (lo lanza el pulso de la jornada)
  fire(g) { const P = g.press, D = Press.dem(g), E = DEM_EV[D.k]; if (!E || P.evDone) return false; P.evDone = true;
    const sid = (P.spots || [])[Math.floor(g.rng.next() * Math.max(1, (P.spots || []).length))], S = sid != null ? g.sectors[sid] : null, H = S ? Sectors.heartPx(S) : null;
    if (E.dur && !S) return false;
    if (D.k === 'ambulatorio') { for (const q of groupsOf(g, 'rev')) q.morale = Math.min(100, q.morale + 10); P.pres = Math.min(100, P.pres + 5); Opinion.add(g, 3, 'batas blancas'); }
    else if (D.k === 'billete') { if (g.pulso) { g.pulso.arrK = 1.6; g.pulso.arrUntil = g.t + 120; } P.pres = Math.min(100, P.pres + 4); }
    if (E.dur) P.task = { k: E.k, sid, until: g.t + E.dur };
    const txt = E.name + ': ' + E.text.replace('{}', S ? S.name.replace(/ · \d+$/, '') : 'el barrio');
    if (!g.demo) { Sim.note(g, txt, 'warn', null, H ? { x: H[0], y: H[1], pause: !!E.dur } : null); Timeline.ev(g, 'event', E.name, null, H && H[0], H && H[1]); } return true; },
  update(g) { const P = g.press; if (!P || g.over) return;
    if (!P.evDone && P.evT && g.t >= P.evT) { if (Jornada.free(g)) { Jornada.mark(g); if (g.pulso) g.pulso.last = g.t; Dem.fire(g); } else P.evT = g.t + JORNADA.wait; }
    if (!P.task || g.t < P.task.until) return; const T = P.task, S = g.sectors[T.sid], w = S.owner === 'pol' ? 'pol' : 'rev'; P.task = null;
    const txt = { comitiva: w === 'pol' ? 'Desahucio ejecutado en ' + S.name + ' (normalidad +10)' : 'Desahucio aplazado en ' + S.name + ': la comitiva se va sin las llaves (presión +8)',
      okupacion: w === 'pol' ? 'Tapian el gaztetxe de ' + S.name + ' (normalidad +10)' : 'La cuadrilla se va: el gaztetxe de ' + S.name + ' sigue abierto (presión +8)',
      pleno: w === 'pol' ? 'El pleno aprueba el plan entre aplausos de los de siempre (normalidad +10)' : 'El pleno se suspende por el ruido de la calle: el plan, en el aire (presión +8)' }[T.k];
    if (w === 'pol') P.norm = Math.min(100, P.norm + 10); else P.pres = Math.min(100, P.pres + 8);
    if (!g.demo) { Sim.note(g, txt, w === g.cfg.faction ? 'good' : 'bad'); Timeline.ev(g, 'event', txt, w); } },
  objText(g) { const P = g.press; if (!P) return ''; const D = Press.dem(g), names = (P.spots || []).map(id => g.sectors[id].name).join(' y ');
    const base = { desahucios: 'Portales amenazados: ' + names + ' (cada uno que controle la revuelta suma presión; si son de la policía, normalidad)', ambulatorio: 'Ambulatorio: cada herido de la revuelta suma presión (la gente se indigna)',
      gaztetxe: 'Gaztetxe: abierto suma presión; si lo desalojan, la presión cae de golpe', billete: 'Billete: plantar manifestantes en las paradas de metro suma presión, pero cansa a los vecinos', plan: 'Sede del pleno: ' + names + ' (quien la controle empuja el plan a su lado)' }[D.k];
    const T = P.task; return base + (T ? ' · ' + DEM_EV[D.k].name + ' en ' + g.sectors[T.sid].name + ': ' + Math.ceil(T.until - g.t) + ' s' : ''); },
  draw(b, g, inView) { const P = g.press, lb = P && Dem.label(g); if (!lb || R.cam.z <= 1.5) return;
    for (const id of P.spots || []) { const S = g.sectors[id], H = Sectors.heartPx(S); if (!inView(H[0], H[1], 30)) continue; const hot = P.task && P.task.sid === id && (Math.floor(performance.now() / 400) & 1);
      const w = tinyWidth(lb) + 4, x0 = Math.round(H[0] - w / 2), y0 = Math.round(H[1]) - 30; b.fillStyle = OUTLINE; b.fillRect(x0 - 1, y0 - 1, w + 2, 9); b.fillStyle = hot ? '#ffe14d' : '#f3eef7'; b.fillRect(x0, y0, w, 7); drawTiny(b, lb, x0 + 2, y0 + 1, '#c0305a'); } },
};
