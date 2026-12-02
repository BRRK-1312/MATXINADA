// =====================================================================
// VICTORIA, OBJETIVOS Y MISIONES
// =====================================================================
// =====================================================================
// LOCALES: edificios con función. La revuelta los abre (uno por sector); la policía protege sus sedes y los negocios que la financian
// =====================================================================
const LOC_KINDS = {
  gazte: { fac: 'rev', name: 'Gaztetxe', tag: 'GAZTETXEA', cost: 60, time: 20, desc: 'Edificio okupado. Hace de punto de reunión: los grupos nuevos y la gente dispersada llegan aquí, cuenta como salida de un cerco y da +1 coordinación. Quien está cerca recupera salud, moral y fatiga. La policía puede desalojarlo.' },
  sindi: { fac: 'rev', name: 'Sede sindical', tag: 'SINDIKATUA', cost: 70, time: 20, legal: true, inc: 0.2, desc: 'Apoyo constante. Una vez por partida puede convocar huelga: afluencia alta durante 2 minutos. Local legal: la policía solo puede precintarlo con el protocolo en Carga, y le cuesta opinión.' },
  vecin: { fac: 'rev', name: 'Asociación de vecinos', tag: 'AUZO ELKARTEA', cost: 50, time: 15, legal: true, desc: 'La opinión pública se inclina poco a poco hacia la revuelta, los vecinos avisan de quien pasa por delante y el sector no se pierde por abandono. Local legal: la policía solo puede precintarlo con el protocolo en Carga, y le cuesta opinión.' },
  radio: { fac: 'rev', name: 'Radio libre', tag: 'IRRATI LIBREA', cost: 60, time: 20, desc: 'Las incorporaciones llegan en 3 s en vez de 5 y los avisos de los vigías dan la posición exacta. La policía puede precintarla.' },
  comi: { fac: 'pol', name: 'Comisaría', tag: 'POLIZIA', desc: 'Las unidades nuevas salen de aquí mientras el sector sea de la policía, y quien está cerca se recupera. Aquí están los detenidos: una concentración delante acaba sacándolos.' },
  gov: { fac: 'pol', name: 'Sede gubernamental', tag: 'GOBERNUA', inc: 0.35, desc: 'Aporta presupuesto a la policía. Con una concentración delante deja de aportarlo y escalar el protocolo cuesta opinión.' },
  salon: { fac: 'priv', name: 'Salón de juego', tag: 'APUSTUAK', inc: 0.2, desc: 'Negocio que aporta presupuesto a la policía mientras está abierto. La revuelta puede cerrarlo con un piquete o destrozándolo.' },
  banco: { fac: 'priv', name: 'Sucursal bancaria', tag: 'BANKUA', inc: 0.2, desc: 'Negocio que aporta presupuesto a la policía mientras está abierto. La revuelta puede cerrarlo con un piquete o destrozándolo.' },
  inmo: { fac: 'priv', name: 'Inmobiliaria', tag: 'HIGIEZINAK', inc: 0.2, desc: 'Negocio que aporta presupuesto a la policía mientras está abierto. La revuelta puede cerrarlo con un piquete o destrozándolo.' },
};
const LOC_REV = ['gazte', 'sindi', 'vecin', 'radio'];
// tiempos en segundos; «Op» = puntos de opinión pública (positivo: hacia la revuelta)
const LOC = { evict: 20, seal: 30, sealLvl: 2, evictOp: 1, sealOp: 4, lock: 90, picket: 30, pickOp: 1, smash: 8, smashOp: -4, reopen: 90, pressN: 12, press: 30, free: 4, pressOp: 3, strike: 120, strikeK: 1.3, vecOp: 0.03, vecMax: 56, writCost: 40, writT: 60, writLife: 120, writOp: 1, escortK: 3, radioT: 3 };
const Locs = {
  on(g) { return (g.cfg.mode === 'free' && !g.cfg.mission && !g.cfg.scn && Cx.on(g, 'locs')) || !!(g.cfg.mission && MISSIONS[g.cfg.mission] && MISSIONS[g.cfg.mission].locs); },
  // un edificio singular por sector: sedes (de OpenStreetMap si las hay), negocios repartidos y, el resto, locales disponibles
  setup(g) { g.locs = []; g.locBy = []; if (!Locs.on(g)) return; const md = g.md, W = md.W, H = md.H, rng = new RNG((g.cfg.seed ^ 0x10ca1) >>> 0);
    const street = (x, y) => x >= 0 && y >= 0 && x < W && y < H && walkTerr(md.terr[y * W + x]) && !md.closed[y * W + x];
    const build = (x, y) => x >= 0 && y >= 0 && x < W && y < H && md.terr[y * W + x] === T_BUILD;
    // puerta: la casilla de calle pegada a un edificio más cercana a (cx, cy)
    const door = (cx, cy, sid, R) => { let best = null, bd = 1e9; for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { if (!street(x, y) || g.sid[y * W + x] < 0 || (sid != null && g.sid[y * W + x] !== sid)) continue; const d = (x - cx) ** 2 + (y - cy) ** 2; if (d >= bd || (sid != null && d < 16)) continue; /* a cuatro casillas o más del banderín del sector */
      for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) if (build(x + dx, y + dy)) { best = [x, y, dx, dy]; bd = d; break; } } return best; };
    const instDoor = new Map(); for (const I of md.inst || []) { const d = door(Math.round(I.x), Math.round(I.y), null, 16); if (d && !instDoor.has(g.sid[d[1] * W + d[0]])) instDoor.set(g.sid[d[1] * W + d[0]], d); }
    let nInst = 0;
    for (const S of g.sectors) { const di = S.inst && instDoor.get(S.id), d = (di && dist(di[0], di[1], S.cx, S.cy) <= 12 ? di : null) || door(S.cx, S.cy, S.id, 10) || door(S.cx, S.cy, S.id, 24); if (!d) continue; /* la puerta, cerca del banderín: si no, nadie la pisa */
      const kind = S.inst && nInst < 3 ? (/Comisar/.test(S.inst) ? 'comi' : 'gov') : null; if (kind) nInst++;
      const L = { id: g.locs.length, sid: S.id, tx: d[0], ty: d[1], dx: d[2], dy: d[3], x: (d[0] + .5) * TILE, y: (d[1] + .5) * TILE, r: clamp(Math.ceil(dist(d[0], d[1], S.cx, S.cy)) + 3, 8, 16), kind, st: kind ? 'open' : 'free', prog: 0, n: { rev: 0, pol: 0 } };
      g.locs.push(L); g.locBy[S.id] = L; }
    const homeOf = f => g.sectors.find(s => s.owner === f), rh = homeOf('rev'), ph = homeOf('pol');
    const freeL = () => g.locs.filter(L => !L.kind && !(rh && L.sid === rh.id)), set = (L, k) => { L.kind = k; L.st = 'open'; };
    if (!g.locs.some(L => L.kind === 'comi')) { const L = (ph && g.locBy[ph.id] && !g.locBy[ph.id].kind ? g.locBy[ph.id] : null) || freeL()[0]; if (L) set(L, 'comi'); }
    if (!g.locs.some(L => L.kind === 'gov')) { const c = freeL().filter(L => !(ph && L.sid === ph.id)); const L = c.find(q => g.sectors[q.sid].bonus === 'clave') || (c.length ? c[rng.int(0, c.length - 1)] : null); if (L) set(L, 'gov'); }
    const c = freeL().filter(L => !(ph && L.sid === ph.id)); for (let i = c.length - 1; i > 0; i--) { const j = rng.int(0, i), t = c[i]; c[i] = c[j]; c[j] = t; }
    const nb = Math.min(c.length, clamp(Math.round(c.length / 4), 2, 5)); for (let i = 0; i < nb; i++) set(c[i], ['salon', 'banco', 'inmo'][i % 3]);
    if (g.objectives && g.locs.length) g.objectives.push({ fac: 'all', text: gg => Locs.objText(gg) });
  },
  label(L) { const K = LOC_KINDS[L.st === 'proj' ? L.want : L.kind]; return K ? K.name : 'Local disponible'; },
  act(g, L) { return !g.sectors[L.sid].locked; },
  near(g, L) { const n = { rev: 0, pol: 0 }, r2 = (L.r * TILE) ** 2; for (const m of g.members) if (!m.dead && !m.down && dist2(m.x, m.y, L.x, L.y) < r2) n[m.fac]++; n.rev += Mass.presAt(g, 'rev', L.x, L.y, L.r * TILE); return n; },
  openOf(g, kind) { return g.locs ? g.locs.filter(L => L.st === 'open' && L.kind === kind && Locs.act(g, L)) : []; },
  has(g, kind) { return Locs.openOf(g, kind).length > 0; },
  income(g, f) { let v = 0; if (!g.locs) return 0; for (const L of g.locs) { if (L.st !== 'open' || !Locs.act(g, L)) continue; const K = LOC_KINDS[L.kind]; if (!K.inc) continue; if (f === 'rev' ? K.fac === 'rev' : K.fac === 'priv' || (K.fac === 'pol' && !L.pressed)) v += K.inc; } return v; },
  pressed(g) { return !!(g.locs && g.locs.some(L => L.kind === 'gov' && L.pressed)); },
  // por qué la revuelta no puede abrir aquí (null = puede)
  why(g, L, kind) { const K = LOC_KINDS[kind], S = g.sectors[L.sid]; if (!K || K.fac !== 'rev') return 'no disponible'; if (S.locked) return 'barrio aún no movilizado';
    if (!(L.st === 'free' || L.st === 'shut')) return 'el edificio está ocupado'; if (L.lockT > g.t) return 'precintado: quedan ' + Math.ceil(L.lockT - g.t) + ' s';
    if (S.owner === 'pol') return 'el sector es de la policía'; if (g.fac.rev.res.a < K.cost) return 'faltan ' + Math.ceil(K.cost - g.fac.rev.res.a) + ' de apoyo'; return null; },
  start(g, L, kind) { const why = Locs.why(g, L, kind); if (why) return why; g.fac.rev.res.a -= LOC_KINDS[kind].cost; L.st = 'proj'; L.want = kind; L.prog = 0; return null; },
  cancel(g, L) { if (L.st !== 'proj') return; const F = g.fac.rev; F.res.a = capRes(F.res.a + LOC_KINDS[L.want].cost, F.res.a, RES_CAP.a); L.st = L.kind ? 'shut' : 'free'; L.want = null; L.prog = 0; },
  open(g, L) { const S = g.sectors[L.sid]; L.kind = L.want; L.want = null; L.st = 'open'; L.prog = 0; L.ev = 0; L.pk = 0; L.task = null; L.strike = false; const F = g.fac.rev; F.stats.locOpen = (F.stats.locOpen || 0) + 1;
    const at = { x: L.x, y: L.y }, nm = LOC_KINDS[L.kind].name; Sim.note(g, 'Abre sus puertas: ' + nm + ' (' + S.name + ')', 'good', 'rev', at); Sim.note(g, 'La revuelta abre un local: ' + nm + ' (' + S.name + ')', 'warn', 'pol', at);
    Timeline.ev(g, 'loc', nm + ': abre', 'rev', L.x, L.y); Sfx.play('cheer', L.x, L.y); Sim.recalcCaps(g); Tips.show(g, 'locOpen'); },
  close(g, L) { if (L.st !== 'open' || LOC_KINDS[L.kind].fac !== 'rev') return; L.kind = null; L.st = 'free'; L.ev = 0; Sim.recalcCaps(g); },
  evict(g, L) { Dem.onEvict(g, L); const S = g.sectors[L.sid], K = LOC_KINDS[L.kind], at = { x: L.x, y: L.y }, verb = K.legal || L.kind === 'radio' ? 'precintado' : 'desalojado';
    Opinion.add(g, K.legal ? (Locs.writOn(g, L) ? LOC.writOp : LOC.sealOp) : LOC.evictOp, K.legal ? 'precinto de locales' : 'desalojos', L.x, L.y); L.writT = 0; L.writNote = false; const F = g.fac.pol; F.stats.locEvict = (F.stats.locEvict || 0) + 1;
    Sim.note(g, K.name + ' (' + S.name + '): ' + verb + ' por la policía', 'bad', 'rev', at); Sim.note(g, K.name + ' (' + S.name + '): ' + verb, 'good', 'pol', at); Timeline.ev(g, 'loc', K.name + ': ' + verb, 'pol', L.x, L.y);
    L.kind = null; L.st = 'free'; L.ev = 0; L.blocked = false; L.lockT = g.t + LOC.lock; Sim.recalcCaps(g); },
  shut(g, L, smash) { const S = g.sectors[L.sid], K = LOC_KINDS[L.kind], at = { x: L.x, y: L.y }; L.st = 'shut'; L.pk = 0; L.re = 0; L.task = null; const F = g.fac.rev; F.stats.locShut = (F.stats.locShut || 0) + 1;
    Opinion.add(g, smash ? LOC.smashOp : LOC.pickOp, smash ? 'destrozos en negocios' : 'piquetes', L.x, L.y); if (smash) { Fx.dust(g, L.x, L.y, 8); Sfx.play('crackle', L.x, L.y); }
    Sim.note(g, K.name + ' (' + S.name + '): ' + (smash ? 'destrozado, echa la persiana' : 'cierra por el piquete'), 'good', 'rev', at); Sim.note(g, K.name + ' (' + S.name + '): ' + (smash ? 'destrozado por la revuelta' : 'cerrado por un piquete'), 'bad', 'pol', at);
    Timeline.ev(g, 'loc', K.name + ': ' + (smash ? 'destrozado' : 'cerrado'), 'rev', L.x, L.y); },
  // órdenes de la policía: el juzgado autoriza el precinto de un local legal sin pasar a Carga (lento, barato en opinión)
  writWhy(g, L) { const K = LOC_KINDS[L.kind]; if (!K || L.st !== 'open' || !K.legal) return 'solo para locales legales abiertos'; if (L.writT) return g.t < L.writT ? 'la orden ya está pedida' : 'la orden ya está concedida'; if (g.fac.pol.res.a < LOC.writCost) return 'faltan ' + Math.ceil(LOC.writCost - g.fac.pol.res.a) + ' de presupuesto'; return null; },
  writ(g, L) { const why = Locs.writWhy(g, L); if (why) return why; g.fac.pol.res.a -= LOC.writCost; L.writT = g.t + LOC.writT; const S = g.sectors[L.sid], nm = LOC_KINDS[L.kind].name, at = { x: L.x, y: L.y };
    Sim.note(g, 'Orden judicial pedida: ' + nm + ' (' + S.name + '). Llegará en ' + LOC.writT + ' s', 'info', 'pol', at); Sim.note(g, 'Un juzgado estudia precintar ' + nm + ' (' + S.name + '): prepara gente para la puerta', 'warn', 'rev', at); return null; },
  writOn(g, L) { return !!(L.writT && g.t >= L.writT && g.t < L.writT + LOC.writLife); },
  // envía a la puerta las unidades policiales libres más cercanas
  dispatch(g, L, n) { const free = groupsOf(g, 'pol').filter(gr => !gr.trapped && !(gr.combatT > 0) && !UNIT_TYPES[gr.type].builder).sort((a, b) => dist2(a.x, a.y, L.x, L.y) - dist2(b.x, b.y, L.x, L.y)).slice(0, n);
    if (!free.length) return null; Orders.issue(g, free, { t: 'move', x: L.x, y: L.y }, false); return free; },
  strike(g, L) { if (L.st !== 'open' || L.kind !== 'sindi') return 'no disponible'; if (L.strike) return 'esta sede ya la ha convocado'; if (g.strikeT > g.t) return 'ya hay una huelga en marcha';
    L.strike = true; g.strikeT = g.t + LOC.strike; Sim.note(g, 'Huelga convocada: durante ' + LOC.strike + ' s se suma más gente a los grupos de la revuelta', g.cfg.faction === 'rev' ? 'good' : 'warn'); Timeline.ev(g, 'loc', 'Huelga convocada', 'rev', L.x, L.y); return null; },
  // cada segundo: aperturas, desalojos, piquetes y concentraciones según quién está delante de cada puerta
  tick(g) { if (!g.locs || !g.locs.length) return; if (g.t > 20) Tips.show(g, 'locs');
    for (const L of g.locs) { const S = g.sectors[L.sid]; if (S.locked) continue; const n = L.n = Locs.near(g, L), K = LOC_KINDS[L.kind], at = { x: L.x, y: L.y };
      if (L.st === 'proj') {
        if (n.rev > 0 && n.pol === 0) { L.prog++; if (L.prog >= LOC_KINDS[L.want].time) Locs.open(g, L); }
        else if (n.pol > 0 && n.rev === 0) { L.prog -= 2; if (L.prog < 0) { Sim.note(g, 'La policía impide la apertura: ' + LOC_KINDS[L.want].name + ' (' + S.name + ')', 'bad', 'rev', at); L.st = L.kind ? 'shut' : 'free'; L.want = null; L.prog = 0; } } }
      else if (L.st === 'open' && K.fac === 'rev') {
        if (L.kind === 'vecin' && g.opinion != null && g.opinion < LOC.vecMax) { g.opinion = Math.min(LOC.vecMax, g.opinion + LOC.vecOp); g.opLog = g.opLog || {}; g.opLog['asociaciones de vecinos'] = (g.opLog['asociaciones de vecinos'] || 0) + LOC.vecOp; }
        if (L.writT && !L.writNote && g.t >= L.writT) { L.writNote = true; Sim.note(g, 'Orden judicial concedida: ya se puede precintar ' + K.name + ' (' + S.name + ') durante ' + LOC.writLife + ' s', 'good', 'pol', at); Sim.note(g, 'El juzgado autoriza el precinto de ' + K.name + ' (' + S.name + '): defiende la puerta', 'bad', 'rev', { x: L.x, y: L.y, pause: true }); }
        if (n.pol > 0 && n.rev === 0) { const ok = !K.legal || g.esc.lvl >= LOC.sealLvl || Locs.writOn(g, L); L.blocked = !ok;
          if (ok) { if (!L.ev) { Sim.note(g, 'La policía va a ' + (K.legal || L.kind === 'radio' ? 'precintar' : 'desalojar') + ' un local: ' + K.name + ' (' + S.name + '). Lleva gente a la puerta para impedirlo', 'bad', 'rev', { x: L.x, y: L.y, pause: true }); Sim.note(g, (K.legal || L.kind === 'radio' ? 'Precinto' : 'Desalojo') + ' en marcha: ' + K.name + ' (' + S.name + ')', 'info', 'pol', at); }
            L.ev = (L.ev || 0) + 1; if (L.ev >= (K.legal ? LOC.seal : LOC.evict)) Locs.evict(g, L); } }
        else { L.ev = Math.max(0, (L.ev || 0) - 2); L.blocked = false; } }
      else if (L.st === 'open' && K.fac === 'priv') {
        if (L.task === 'smash' && n.rev > 0) { L.pk = (L.pk || 0) + LOC.picket / LOC.smash; Fx.dust(g, L.x, L.y, 2); if (L.pk >= LOC.picket) Locs.shut(g, L, true); }
        else if (n.rev > 0 && n.pol === 0) { if (!L.pk) Sim.note(g, 'Piquete ante un negocio: ' + K.name + ' (' + S.name + '). Con una unidad delante no podrán cerrarlo', 'warn', 'pol', at); L.pk = (L.pk || 0) + 1; if (L.pk >= LOC.picket) Locs.shut(g, L, false); }
        else if (!n.rev) L.pk = Math.max(0, (L.pk || 0) - 1); }
      else if (L.st === 'shut') { if ((S.owner === 'pol' || n.pol > 0) && !n.rev) { L.re = (L.re || 0) + (n.pol > 0 ? LOC.escortK : 1); if (L.re >= LOC.reopen) { L.st = 'open'; L.re = 0; Sim.note(g, K.name + ' (' + S.name + '): vuelve a abrir', g.cfg.faction === 'pol' ? 'good' : 'warn', null, at); } } else L.re = 0; }
      else if (L.st === 'open' && K.fac === 'pol') { const pr = n.rev >= LOC.pressN && n.rev > n.pol; L.pressed = pr;
        if (!pr) L.press = 0;
        else { L.press = (L.press || 0) + 1; if (L.press === 1) { Sim.note(g, 'Concentración ante un edificio: ' + K.name + ' (' + S.name + ')', g.cfg.faction === 'pol' ? 'warn' : 'info', null, at); Tips.show(g, 'locPress'); }
          if (L.press % LOC.press === 0) { if (L.kind === 'comi' && g.detained > 0) { const k = Math.min(g.detained, LOC.free); g.detained -= k; Opinion.add(g, 1, 'detenidos liberados', L.x, L.y); const gr = Hot.spawnRev(g, 'manif', k, L); if (!gr) g.fac.rev.res.a += 8 * k;
              Sim.note(g, 'La concentración saca de comisaría a ' + k + (k === 1 ? ' persona detenida' : ' personas detenidas'), g.cfg.faction === 'rev' ? 'good' : 'bad', null, at); }
            else Opinion.add(g, 1, 'concentraciones ante sedes', L.x, L.y); } } }
    }
    if (g.fac.rev.ai && Math.floor(g.t) % 6 === 0) Locs.ai(g);
    if (g.fac.pol.ai && Math.floor(g.t) % 6 === 3 && g.esc.lvl < LOC.sealLvl && g.fac.pol.res.a >= LOC.writCost + 60) { const L = g.locs.find(q => q.st === 'open' && LOC_KINDS[q.kind].legal && !q.writT && g.sectors[q.sid].owner !== 'rev'); if (L) Locs.writ(g, L); }
  },
  // IA de la revuelta: abre locales en sus sectores cuando le sobra apoyo y convoca la huelga de día
  ai(g) { const F = g.fac.rev, cnt = k => g.locs.filter(q => (q.st === 'open' && q.kind === k) || (q.st === 'proj' && q.want === k)).length;
    if (!g.locs.some(q => q.st === 'proj')) for (const L of g.locs) { if (!(L.st === 'free' || L.st === 'shut') || L.lockT > g.t) continue; const S = g.sectors[L.sid]; if (S.locked || S.owner !== 'rev' || !L.n.rev || L.n.pol) continue;
      const kind = !cnt('gazte') ? 'gazte' : !cnt('sindi') ? 'sindi' : LOC_REV.slice().sort((a, b) => cnt(a) - cnt(b))[0]; /* primero un gaztetxe (hace de punto de reunión), luego la sede sindical (ingresos) */ if (F.res.a >= LOC_KINDS[kind].cost + (Sim.coordUsed(g, 'rev') >= F.cap || !cnt('gazte') || AI.asm(g).locs ? 0 : 30)) { Locs.start(g, L, kind); break; } }
    const sd = g.locs.find(L => L.st === 'open' && L.kind === 'sindi' && !L.strike); if (sd && !(g.night >= 0.5) && g.t > 240 && !(g.strikeT > g.t)) Locs.strike(g, sd); },
  // peso extra de un sector para la IA de cada bando
  aiW(g, s, f) { const L = g.locBy && g.locBy[s.id]; if (!L) return 0; const K = LOC_KINDS[L.kind];
    if (f === 'pol') return L.st === 'proj' || (L.st === 'open' && K.fac === 'rev') ? 2 : L.pk > 0 || L.press > 0 ? 1 : 0;
    return L.st === 'open' && K.fac === 'priv' ? 0.4 : L.st === 'free' && s.owner !== 'pol' ? 0.2 : 0; },
  objText(g) { let rv = 0, bo = 0, bt = 0; for (const L of g.locs) { if (!Locs.act(g, L) || !L.kind) continue; const K = LOC_KINDS[L.kind]; if (K.fac === 'rev' && L.st === 'open') rv++; if (K.fac === 'priv') { bt++; if (L.st === 'open') bo++; } }
    return 'Locales de la revuelta: ' + rv + ' · negocios abiertos: ' + bo + '/' + bt + (g.detained > 0 ? ' · detenidos en comisaría: ' + g.detained : ''); },
  // textos de la ficha
  stateText(g, L) { const K = LOC_KINDS[L.kind], S = g.sectors[L.sid];
    if (S.locked) return 'barrio aún no movilizado';
    if (L.st === 'proj') return 'abriendo: ' + Math.floor(L.prog / LOC_KINDS[L.want].time * 100) + '%' + (L.n.pol ? ' · la policía lo impide' : L.n.rev ? '' : ' · falta un grupo en la puerta');
    if (L.st === 'free') return L.lockT > g.t ? 'precintado: quedan ' + Math.ceil(L.lockT - g.t) + ' s' : 'la revuelta puede abrir aquí un local';
    if (L.st === 'shut') return 'cerrado' + (L.re > 0 ? ' · reabre en ' + (LOC.reopen - L.re) + ' s' : ' · la revuelta puede okuparlo');
    if (K.fac === 'rev') return L.ev > 0 ? (K.legal || L.kind === 'radio' ? 'precinto' : 'desalojo') + ' en marcha: ' + Math.floor(L.ev / (K.legal ? LOC.seal : LOC.evict) * 100) + '%' : L.blocked ? 'la policía necesita el protocolo en ' + ESC[LOC.sealLvl].name + ' o una orden judicial para precintarlo' : Locs.writOn(g, L) ? 'abierto · orden judicial de precinto: quedan ' + Math.ceil(L.writT + LOC.writLife - g.t) + ' s' : L.writT && g.t < L.writT ? 'abierto · orden judicial en trámite: ' + Math.ceil(L.writT - g.t) + ' s' : 'abierto';
    if (K.fac === 'priv') return L.pk > 0 ? (L.task === 'smash' ? 'lo están destrozando: ' : 'piquete: ') + Math.floor(L.pk / LOC.picket * 100) + '%' + (L.n.pol && L.task !== 'smash' ? ' · parado por la policía' : '') : 'abierto';
    return L.pressed ? 'concentración delante' + (L.kind === 'comi' ? (g.detained > 0 ? ' · ' + g.detained + ' detenidos dentro' : ' · sin detenidos') : ' · presupuesto congelado') : 'abierta' + (L.kind === 'comi' && g.detained > 0 ? ' · ' + g.detained + ' detenidos dentro' : ''); },
  prog(L) { const K = LOC_KINDS[L.kind]; return L.st === 'proj' ? [L.prog / LOC_KINDS[L.want].time, '#e0457b'] : L.ev > 0 ? [L.ev / (K.legal ? LOC.seal : LOC.evict), '#3fa7ff'] : L.pk > 0 ? [L.pk / LOC.picket, '#ffd34d'] : L.press > 0 ? [(L.press % LOC.press) / LOC.press, '#ff7050'] : L.re > 0 ? [L.re / LOC.reopen, '#9fd4ff'] : null; },
  pick(g, wx, wy) { if (!g.locs) return null; for (const L of g.locs) { if (!Locs.act(g, L)) continue; const sx = L.x + L.dx * TILE * 1.4, sy = L.y + L.dy * TILE * 1.4; if ((Math.abs(wx - sx) < 22 && Math.abs(wy - sy) < 8) || dist2(wx, wy, L.x, L.y) < 81) return L; } return null; },
  // rótulo en la fachada, barra de progreso y, si está seleccionado o señalado, el círculo de «delante de la puerta»
  draw(b, g, inView) { if (!g.locs) return; const sel = typeof UI !== 'undefined' ? UI.selLoc : null, hov = typeof UI !== 'undefined' ? UI.hoverLoc : null;
    for (const L of g.locs) { if (!Locs.act(g, L) || !inView(L.x, L.y, L.r * TILE + 40)) continue; const K = LOC_KINDS[L.st === 'proj' ? L.want : L.kind];
      const tag = L.st === 'shut' ? 'ITXITA' : K ? K.tag : L.lockT > g.t ? 'ZIGILATUA' : 'ALOKAGAI', w = tag.length * 4 + 5, cx = Math.round(L.x + L.dx * TILE * 1.4), cy = Math.round(L.y + L.dy * TILE * 1.4), x0 = cx - (w >> 1), y0 = cy - 5;
      const bg = L.st === 'shut' ? '#5a5560' : !K ? '#cfc8b8' : K.fac === 'rev' ? '#e0457b' : K.fac === 'pol' ? '#2a4a7a' : '#ffd34d', fg = L.st === 'shut' ? '#c8c0d0' : !K || K.fac === 'priv' ? '#1a1408' : '#ffffff';
      b.fillStyle = '#1a141f'; b.fillRect(Math.round(L.x) - 2 + L.dx * 4, Math.round(L.y) - 2 + L.dy * 4, 5, 5); // puerta
      b.fillStyle = '#000'; b.fillRect(x0 - 1, y0 - 1, w + 2, 11); b.fillStyle = bg; b.fillRect(x0, y0, w, 9);
      if (L.st === 'proj') { b.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = (Math.floor(performance.now() / 120) % 6) - 6; k < w; k += 6) b.fillRect(x0 + Math.max(0, k), y0, Math.min(3, w - Math.max(0, k)), 9); }
      drawTiny(b, tag, x0 + 3, y0 + 2, fg, null);
      const p = Locs.prog(L); if (p) { b.fillStyle = '#000'; b.fillRect(x0 - 1, y0 + 10, w + 2, 4); b.fillStyle = p[1]; b.fillRect(x0, y0 + 11, Math.round(w * clamp(p[0], 0, 1)), 2); }
      if (L === sel || L === hov || p) { const R = L.r * TILE, n = 96; b.fillStyle = L === sel ? '#ffffff' : p ? p[1] : 'rgba(255,255,255,0.6)'; for (let a = 0; a < n; a += 2) b.fillRect(Math.round(L.x + Math.cos(a / n * 6.283) * R), Math.round(L.y + Math.sin(a / n * 6.283) * R), 2, 2); }
      if (L === sel) { b.fillStyle = '#fff'; b.fillRect(x0 - 3, y0 - 3, 4, 1); b.fillRect(x0 - 3, y0 - 3, 1, 4); b.fillRect(x0 + w - 1, y0 - 3, 4, 1); b.fillRect(x0 + w + 2, y0 - 3, 1, 4); b.fillRect(x0 - 3, y0 + 11, 4, 1); b.fillRect(x0 - 3, y0 + 8, 1, 4); b.fillRect(x0 + w - 1, y0 + 11, 4, 1); b.fillRect(x0 + w + 2, y0 + 8, 1, 4); } } },
};

const Victory = {
  check(g) {
    if (g.over || !g.winFn || g.demo) return;
    const v = g.vic || (g.vic = { elimRev: 0, elimPol: 0 });
    // eliminación (común a todos los modos)
    for (const f of ['rev', 'pol']) {
      const k = f === 'rev' ? 'elimRev' : 'elimPol';
      const alive = groupsOf(g, f).length + g.fac[f].queue.length + (g.fac[f].hidden ? g.fac[f].hidden.length : 0);
      const cheapest = Math.min(...FACTION_TYPES[f].filter(t => !UNIT_TYPES[t].scout).map(t => UNIT_TYPES[t].cost.a));
      if (alive === 0 && !g.noElim && (g.cfg.victory === 'dispersion' || g.fac[f].res.a < cheapest)) v[k]++; else v[k] = 0;
    }
    let res = null;
    if (v.elimRev >= 15) res = { w: 'pol', why: 'La revuelta se ha dispersado por completo' };
    else if (v.elimPol >= 15) res = { w: 'rev', why: 'No quedan unidades policiales en la zona' };
    if (!res) res = g.winFn(g);
    if (res) Victory.end(g, res);
  },
  end(g, res) {
    g.over = { winner: res.w, why: res.why, t: g.t, player: g.cfg.faction, win: res.w === g.cfg.faction, out: res.out || null }; Timeline.snap(g); Timeline.ev(g, 'end', res.why, res.w);
    if (g.net) return; // en línea, el final lo muestra Net.runTurn desde el punto de vista de cada jugador
    if (g.replay) { Rec.ended(g); return; }
    if (g.cfg.mission && g.over.win && !g.cfg.spect) { Campaign.complete(g.cfg.mission); Campaign.carry(g); }
    Rec.store(g); CityCamp.result(g); Survival.record(g);
    UI.showEnd(g);
  }
};

// reserva máxima: lo que entra por encima se pierde (si ya se partía de más, no se recorta)
const RES_CAP = { a: 250, m: 150 };
const START_MAT = 100; // material mínimo al empezar una misión
function capRes(v, v0, cap) { return v > cap ? Math.max(cap, Math.min(v, v0)) : v; }

function holdTimer(g, key, cond, dt) { g.vic = g.vic || {}; g.vic[key] = cond ? (g.vic[key] || 0) + (dt || 1) : 0; return g.vic[key]; }

function victoryObjectives(g) {
  const total = sectorTotalScore(g); const need = Math.ceil(total * 0.6);
  // el control territorial y el tiempo límite se funden en la presión política (en modo libre)
  if (g.cfg.mode === 'free' && !g.cfg.mission && !g.cfg.scn && (!g.cfg.victory || g.cfg.victory === 'territorio' || g.cfg.victory === 'tiempo')) { if (g.cfg.victory === 'tiempo' && !g.cfg.presLimit) g.cfg.presLimit = g.cfg.timeLimit || 720; g.cfg.victory = 'presion'; }
  const kind = g.cfg.victory || 'territorio';
  const limit = kind === 'tiempo' ? (g.cfg.timeLimit || 720) : 0;
  g.timeLimit = limit;
  // la meta de la revuelta baja 1 punto cada 2 min desde el minuto 15 (mínimo 45 %); la policía gana si la deja sin sectores fuera de su acceso
  const needMin = Math.ceil(total * 0.45);
  const home = new Set(g.fac.rev.spawns.map(q => sectorAtPx(g, (q.tx + .5) * TILE, (q.ty + .5) * TILE)).filter(Boolean));
  g.vicNeed = gg => Math.max(needMin, need - Math.floor(Math.max(0, gg.t - 900) / 120));
  g.vicOut = gg => gg.sectors.filter(q => q.owner === 'rev' && !home.has(q)).length; // sectores de la revuelta fuera de su acceso
  g.mainObj = mainObjFree(kind, need, total, limit);
  if (kind === 'territorio') {
    g.winFn = gg => {
      const hr = holdTimer(gg, 'revHold', sectorScore(gg, 'rev') >= gg.vicNeed(gg));
      const hp = holdTimer(gg, 'polHold', gg.t > 480 && gg.vicOut(gg) === 0);
      if (hr >= 45) return { w: 'rev', why: 'La revuelta controla la mayoría de los sectores' };
      if (hp >= 60) return { w: 'pol', why: 'La revuelta ha quedado reducida a su acceso' };
      if (gg.t >= 1800) { const r = sectorScore(gg, 'rev'), q = sectorScore(gg, 'pol'); return r > q ? { w: 'rev', why: 'A la media hora la revuelta tiene más puntos de sector (' + r + ' a ' + q + ')' } : { w: 'pol', why: 'A la media hora la policía tiene tantos o más puntos de sector (' + q + ' a ' + r + ')' }; }
      return null;
    };
    return [
      { fac: 'rev', text: gg => 'Revuelta: controlar ' + gg.vicNeed(gg) + '/' + total + ' puntos de sector durante 45 s (★ vale 2) — ahora ' + sectorScore(gg, 'rev') + (gg.vic && gg.vic.revHold ? ' · ' + Math.floor(gg.vic.revHold) + ' s' : '') },
      { fac: 'all', text: () => 'Desde el minuto 15 la meta de la revuelta baja 1 punto cada 2 minutos (mínimo ' + needMin + ')' },
      { fac: 'all', text: gg => 'Si nadie gana antes, en el minuto 30 gana quien tenga más puntos de sector (empate: policía) — quedan ' + fmtTime(Math.max(0, 1800 - gg.t)) },
      { fac: 'pol', text: gg => 'Policía: desde el minuto 8, dejar a la revuelta sin sectores fuera de su acceso durante 60 s' + (gg.vic && gg.vic.polHold ? ' · ' + Math.floor(gg.vic.polHold) + ' s' : '') },
      { fac: 'all', text: () => 'Ambos: pierde quien se quede sin grupos durante 15 s' },
      { fac: 'all', text: gg => 'Barrios activos: ' + gg.barrios.filter(b => b.unlocked).length + '/' + gg.barrios.length + ' (la revuelta extiende la movilización al controlar la mitad de los sectores activos)' },
    ];
  }
  if (kind === 'presion') {
    g.winFn = gg => Press.result(gg);
    return [
      { fac: 'all', text: gg => gg.press ? 'Reivindicación: ' + Press.dem(gg).name : '' },
      { fac: 'all', text: gg => Dem.objText(gg) },
      { fac: 'rev', text: gg => gg.press ? 'Revuelta: llevar la presión política a 100 (ahora ' + Math.round(gg.press.pres) + ')' : '' },
      { fac: 'pol', text: gg => gg.press ? 'Policía: llevar la normalidad a 100 (ahora ' + Math.round(gg.press.norm) + ')' : '' },
      { fac: 'all', text: gg => 'Al acabar el tiempo gana quien tenga más (quedan ' + fmtTime(Math.max(0, Press.limit(gg) - gg.t)) + ')' },
      { fac: 'all', text: () => 'Ambos: pierde quien se quede sin grupos durante 15 s' },
    ];
  }
  if (kind === 'dispersion') {
    g.winFn = () => null;
    return [{ fac: 'all', text: () => 'Dispersión: gana quien deje al rival sin grupos durante 15 s' }];
  }
  // tiempo
  g.winFn = gg => {
    if (gg.t >= limit) { const s = sectorScore(gg, 'rev'); return s >= Math.ceil(total * 0.4) ? { w: 'rev', why: 'Al acabar el tiempo la revuelta mantiene ' + s + ' puntos de sector' } : { w: 'pol', why: 'Al acabar el tiempo la revuelta solo mantiene ' + s + ' puntos de sector' }; }
    return null;
  };
  return [
    { fac: 'all', text: gg => 'Tiempo límite ' + fmtTime(limit) + ' — quedan ' + fmtTime(limit - gg.t) },
    { fac: 'rev', text: gg => 'Revuelta: tener al final al menos ' + Math.ceil(total * 0.4) + ' puntos de sector (ahora ' + sectorScore(gg, 'rev') + ')' },
    { fac: 'pol', text: () => 'Policía: impedirlo' },
  ];
}

// ---------------------------------------------------------------------
// utilidades de misión
function nearestSectors(g, f, n, filter) { const sp = g.fac[f].spawns[0]; return g.sectors.filter(s => !filter || filter(s)).sort((a, b) => dist(a.cx, a.cy, sp.tx, sp.ty) - dist(b.cx, b.cy, sp.tx, sp.ty)).slice(0, n); }
function setOwner(s, f) { s.owner = f; s.p = f === 'rev' ? 100 : f === 'pol' ? -100 : 0; }
// punto de paso entre un sector y un acceso: devuelve casilla y orientación para una barrera
function chokeToward(g, fromTx, fromTy, toTx, toTy, along) {
  const f = Nav.field(g, [toTy * g.md.W + toTx]); const path = Nav.trace(g, f, (fromTx + 0.5) * TILE, (fromTy + 0.5) * TILE, 220);
  const k = Math.min(path.length - 2, Math.max(1, Math.floor(path.length * (along || 0.25))));
  if (path.length < 3) return null; const a = path[k - 1], b = path[k + 1] || path[k];
  const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
  return { tx: Math.floor(path[k][0] / TILE), ty: Math.floor(path[k][1] / TILE), rot: dx > dy };
}
function prebuild(g, f, type, tx, ty, rot) {
  const F = g.fac[f]; const save = F.res.m; F.res.m = 9999;
  if (STRUCT_TYPES[type].line) { // barrera de lado a lado de la calle, en la casilla o junto a ella
    for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const p = Build.autoLine(g, f, type, tx + dx + .5, ty + dy + .5, false); if (!p || !Build.checkLine(g, f, p).ok) continue;
      const res = Build.place(g, f, type, p, []); F.res.m = save; res.s.prog = 1; Build.complete(g, res.s); res.s.seen = { rev: true, pol: true }; g.fac[f].stats.built--; return res.s; }
    F.res.m = save; return null; }
  for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    for (const rr of [rot, !rot]) { const c = Build.check(g, f, type, tx + dx, ty + dy, rr); if (c.ok) { const res = Build.place(g, f, type, tx + dx, ty + dy, rr, []); F.res.m = save; res.s.prog = 1; Build.complete(g, res.s); res.s.seen = { rev: true, pol: true }; g.fac[f].stats.built--; return res.s; } }
  }
  F.res.m = save; return null;
}

const MISSIONS = {
  tut: { fac: 'rev', order: 0, title: 'Tutorial: primeros pasos',
    intro: 'Lo básico en siete pasos: seleccionar, mover, pausar, capturar, construir e incorporar grupos. Las formaciones, los flancos y las habilidades se explican durante el juego, cuando aparecen.',
    setup(g) { g.fac.rev.res = { a: 120, m: 60 }; g.fac.pol.res = { a: 0, m: 0 }; g.fac.pol.relevoT = 9999; g.fac.pol.aiOff = true;
      ownNear(g, 'rev', 1); spreadSpawn(g, 'rev', ['manif', 'manif', 'bloc', 'const']); // grupos separados para que se distinga cada uno al empezar
      g.tutorial = Tutorial.create(g); g.noElim = true; g.winFn = gg => gg.tutorial && gg.tutorial.done ? { w: 'rev', why: 'Tutorial completado' } : null;
      g.objectives = [{ fac: 'rev', text: gg => 'Sigue las instrucciones del tutorial (' + (gg.tutorial.step + 1) + '/' + Tutorial.steps.length + ')' }];
      g.mainObj = gg => ({ text: 'Tutorial · paso ' + Math.min(gg.tutorial.step + 1, Tutorial.steps.length) + '/' + Tutorial.steps.length, p: gg.tutorial.step / Tutorial.steps.length }); } },
  r1: { fac: 'rev', order: 1, crowd: true, title: 'Revuelta 1 · Primera concentración',
    intro: 'Una concentración vecinal empieza en la plaza. Captura tres sectores antes de que pasen 8 minutos sin que la gente se disperse.',
    setup(g) { g.fac.rev.res = { a: 90, m: 20 }; g.fac.pol.res = { a: 40, m: 10 };
      ownNear(g, 'rev', 1); ownNear(g, 'pol', 1);
      for (const t of ['manif', 'manif', 'anim', 'bloc', 'const']) spawnGroupAt(g, 'rev', t, null); // con constructores para levantar barricadas desde el principio
      spawnGroupAt(g, 'pol', 'agentes', null);
      g.winFn = gg => { if (sectorsOwned(gg, 'rev') >= 3) return { w: 'rev', why: 'Tres sectores bajo control: la concentración crece' }; if (gg.t > 480) return { w: 'pol', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 480;
      g.objectives = [{ fac: 'rev', text: gg => 'Controlar 3 sectores (ahora ' + sectorsOwned(gg, 'rev') + ')' }, { fac: 'rev', text: gg => 'Tiempo restante ' + fmtTime(480 - gg.t) }, { fac: 'rev', text: () => 'Consejo: los manifestantes aportan mucha presencia; la animación mantiene la moral' }];
      g.mainObj = gg => ({ text: 'Controla 3 sectores: ' + sectorsOwned(gg, 'rev') + '/3 · quedan ' + fmtTime(480 - gg.t), p: sectorsOwned(gg, 'rev') / 3 }); } },
  r2: { fac: 'rev', order: 2, title: 'Revuelta 2 · Barricadas en la plaza',
    intro: 'La plaza clave está en vuestras manos. La policía intentará recuperarla. Levanta barricadas en los accesos y resiste 4 minutos.',
    setup(g) { g.fac.rev.res = { a: 70, m: 150 }; g.fac.pol.res = { a: 200, m: 20 }; g.fac.pol.alert = 2;
      const key = g.sectors.slice().sort((a, b) => (b.bonus === 'clave') - (a.bonus === 'clave') || dist(a.cx, a.cy, g.fac.rev.spawns[0].tx, g.fac.rev.spawns[0].ty) - dist(b.cx, b.cy, g.fac.rev.spawns[0].tx, g.fac.rev.spawns[0].ty))[0];
      key.bonus = 'clave'; setOwner(key, 'rev'); g.keySector = key.id; key.locked = false; g.barrios[key.barrio].unlocked = true;
      ownNear(g, 'pol', 1);
      const pos = [(key.cx + 0.5) * TILE, (key.cy + 0.5) * TILE];
      for (const t of ['manif', 'bloc', 'const', 'const', 'apoyo']) spawnGroupAt(g, 'rev', t, pos);
      for (const t of ['agentes', 'agentes', 'escudos', 'escudos']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const S = gg.sectors[gg.keySector]; const lost = holdTimer(gg, 'lost', S.owner !== 'rev');
        if (lost >= 15) return { w: 'pol', why: 'La policía ha recuperado la plaza' }; if (gg.t >= 240) return { w: 'rev', why: 'La plaza ha resistido' }; return null; };
      g.timeLimit = 240;
      g.objectives = [{ fac: 'rev', text: gg => 'Mantener ' + gg.sectors[gg.keySector].name + ' durante ' + fmtTime(240 - gg.t) }, { fac: 'rev', text: gg => 'Derrota si la pierdes 15 s seguidos' + (gg.vic && gg.vic.lost ? ' (' + Math.floor(gg.vic.lost) + ' s)' : '') }, { fac: 'rev', text: () => 'Consejo: Constructores + B para barricadas; el rival necesita rodearlas o derribarlas' }];
      g.mainObj = gg => { const S = gg.sectors[gg.keySector], l = gg.vic && gg.vic.lost; return { text: 'Mantén ' + S.name + ' · quedan ' + fmtTime(240 - gg.t) + (l ? ' · ¡la pierdes! ' + Math.floor(l) + '/15 s' : ''), p: gg.t / 240 }; }; } },
  r3: { fac: 'rev', order: 3, crowd: true, title: 'Revuelta 3 · La marea se extiende',
    intro: 'La movilización debe saltar a otros barrios. Controla la mitad de los sectores activos para extenderla y alcanza la mayoría territorial.',
    setup(g) { g.cfg.barrios = 'progresivo'; g.fac.rev.res = { a: 120, m: 60 }; g.fac.pol.res = { a: 160, m: 40 };
      ownNear(g, 'rev', 1); ownNear(g, 'pol', 1);
      for (const t of ['manif', 'manif', 'bloc', 'const', 'anim', 'apoyo']) spawnGroupAt(g, 'rev', t, null);
      for (const t of ['agentes', 'agentes', 'agentes', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.cfg.victory = 'territorio'; g.objectives = victoryObjectives(g);
      const base = g.winFn; g.winFn = gg => base(gg) || (gg.t >= 960 ? { w: 'pol', why: 'Se acabó el tiempo' } : null); g.timeLimit = 960; } },
  p1: { fac: 'pol', order: 1, title: 'Policía 1 · Restablecer el paso',
    intro: 'La revuelta ocupa tres sectores con barricadas. Recupéralos todos en 12 minutos. Los Escudos derriban barricadas el doble de rápido.',
    setup(g) { g.fac.pol.res = { a: 120, m: 30 }; g.fac.rev.res = { a: 60, m: 40 }; g.fac.pol.alert = 2;
      const rs = nearestSectors(g, 'rev', 3); for (const s of rs) { setOwner(s, 'rev'); s.locked = false; g.barrios[s.barrio].unlocked = true; }
      ownNear(g, 'pol', 1);
      const sp = g.fac.pol.spawns[0];
      for (const s of rs) { const c = chokeToward(g, s.cx, s.cy, sp.tx, sp.ty, 0.18); if (c) prebuild(g, 'rev', 'barr_r', c.tx, c.ty, c.rot); }
      for (const t of ['manif', 'manif', 'bloc', 'const']) spawnGroupAt(g, 'rev', t, null);
      for (const t of ['agentes', 'agentes', 'escudos', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const h = holdTimer(gg, 'clear', sectorsOwned(gg, 'rev') === 0); if (h >= 20) return { w: 'pol', why: 'Paso restablecido en todos los sectores' }; if (gg.t >= 720) return { w: 'rev', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 720;
      g.objectives = [{ fac: 'pol', text: gg => 'Sectores en manos de la revuelta: ' + sectorsOwned(gg, 'rev') + ' (deben ser 0 durante 20 s)' }, { fac: 'pol', text: gg => 'Tiempo restante ' + fmtTime(720 - gg.t) }, { fac: 'pol', text: () => 'Consejo: clic derecho sobre una barricada para derribarla' }];
      g.mainObj = gg => { const n = sectorsOwned(gg, 'rev'), c = (gg.vic && gg.vic.clear) || 0; return n ? { text: 'Recupera los sectores de la revuelta: le quedan ' + n, p: Math.max(0, 1 - n / 3) } : { text: 'Paso restablecido: aguanta ' + Math.floor(c) + '/20 s', p: c / 20 }; }; } },
  p2: { fac: 'pol', order: 2, title: 'Policía 2 · Puntos asignados',
    intro: 'Mando asigna tres puntos. Debes controlarlos a la vez durante 150 segundos acumulados antes de 12 minutos.',
    setup(g) { g.fac.pol.res = { a: 150, m: 50 }; g.fac.rev.res = { a: 110, m: 50 };
      ownNear(g, 'rev', 1); ownNear(g, 'pol', 1);
      const act = g.sectors.filter(s => !s.locked && s.owner !== 'rev');
      const sp = g.fac.pol.spawns[0]; act.sort((a, b) => dist(a.cx, a.cy, sp.tx, sp.ty) - dist(b.cx, b.cy, sp.tx, sp.ty));
      g.assigned = act.slice(0, 3).map(s => s.id); for (const id of g.assigned) g.sectors[id].assigned = true;
      for (const t of ['manif', 'manif', 'manif', 'bloc', 'anim', 'const']) spawnGroupAt(g, 'rev', t, null);
      for (const t of ['agentes', 'agentes', 'agentes', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const all = gg.assigned.every(id => gg.sectors[id].owner === 'pol'); gg.vic = gg.vic || {}; if (all) gg.vic.acc = (gg.vic.acc || 0) + 1;
        if ((gg.vic.acc || 0) >= 150) return { w: 'pol', why: 'Los puntos asignados se han mantenido' }; if (gg.t >= 720) return { w: 'rev', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 720;
      g.objectives = [{ fac: 'pol', text: gg => 'Controlar a la vez: ' + gg.assigned.map(id => gg.sectors[id].name + (gg.sectors[id].owner === 'pol' ? ' ✔' : '')).join(', ') }, { fac: 'pol', text: gg => 'Tiempo acumulado ' + Math.floor((gg.vic && gg.vic.acc) || 0) + '/150 s · quedan ' + fmtTime(720 - gg.t) }];
      g.mainObj = gg => { const a = (gg.vic && gg.vic.acc) || 0; return { text: 'Controla a la vez los 3 puntos asignados: ' + Math.floor(a) + '/150 s', p: a / 150 }; }; } },
  p3: { fac: 'pol', order: 3, title: 'Policía 3 · Disolución',
    intro: 'La revuelta se ha extendido. Haz que 8 de sus grupos se dispersen y deja su control en un sector como máximo, en 15 minutos.',
    setup(g) { g.cfg.barrios = 'todos'; for (const b of g.barrios) b.unlocked = true; for (const s of g.sectors) s.locked = false;
      g.fac.pol.res = { a: 200, m: 60 }; g.fac.rev.res = { a: 180, m: 80 }; g.fac.pol.alert = 3;
      for (const s of nearestSectors(g, 'rev', 4)) setOwner(s, 'rev'); ownNear(g, 'pol', 1);
      for (const t of ['manif', 'manif', 'manif', 'bloc', 'bloc', 'anim', 'apoyo', 'const']) spawnGroupAt(g, 'rev', t, null);
      for (const t of ['agentes', 'agentes', 'escudos', 'movil', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const lost = gg.fac.rev.stats.groupsLost; if (lost >= 8 && sectorsOwned(gg, 'rev') <= 1) return { w: 'pol', why: 'La revuelta se ha disuelto' }; if (gg.t >= 900) return { w: 'rev', why: 'La revuelta sigue activa al acabar el tiempo' }; return null; };
      g.timeLimit = 900;
      g.objectives = [{ fac: 'pol', text: gg => 'Grupos de la revuelta dispersados: ' + gg.fac.rev.stats.groupsLost + '/8' }, { fac: 'pol', text: gg => 'Sectores de la revuelta: ' + sectorsOwned(gg, 'rev') + ' (máximo 1)' }, { fac: 'pol', text: gg => 'Tiempo restante ' + fmtTime(900 - gg.t) }];
      g.mainObj = gg => ({ text: 'Dispersa 8 grupos (' + gg.fac.rev.stats.groupsLost + '/8) y deja a la revuelta en 1 sector como mucho (' + sectorsOwned(gg, 'rev') + ')', p: gg.fac.rev.stats.groupsLost / 8 }); } },
  r4: { fac: 'rev', order: 4, title: 'Revuelta 4 · La noche',
    intro: 'Son las diez de la noche y la ciudad se apaga. Aguanta hasta las dos de la madrugada controlando al menos dos sectores. De noche se ve poco: la policía usará el dron y los móviles delatan a tu gente.',
    setup(g) { g.clockStart = 22 * 60; allOpen(g); g.fac.rev.res = { a: 130, m: 90 }; g.fac.pol.res = { a: 170, m: 40 }; g.fac.pol.alert = 3;
      ownNear(g, 'rev', 2); ownNear(g, 'pol', 1);
      { const own = g.sectors.filter(q => q.owner === 'rev'); // un grupo de manifestantes empieza en el corazón de cada uno de sus dos sectores
        ['manif', 'manif', 'bloc', 'bloc', 'const', 'anim', 'vigia'].forEach((t, i) => { const q = own.length && i < 2 ? own[i % own.length] : null; spawnGroupAt(g, 'rev', t, q ? Sectors.heartPx(q) : null); }); }
      for (const t of ['agentes', 'agentes', 'movil', 'escudos', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const n = sectorsOwned(gg, 'rev'); const z = holdTimer(gg, 'none', n === 0);
        if (z >= 30) return { w: 'pol', why: 'La revuelta se ha quedado sin calles en plena noche' };
        if (gg.t >= 480) return n >= 2 ? { w: 'rev', why: 'Amanece con ' + n + ' sectores en manos de la revuelta' } : { w: 'pol', why: 'A las dos de la madrugada la revuelta solo controla ' + n + (n === 1 ? ' sector' : ' sectores') }; return null; };
      g.timeLimit = 480;
      g.objectives = [{ fac: 'rev', text: gg => 'A las 02:00 controla al menos 2 sectores (ahora ' + sectorsOwned(gg, 'rev') + ' · son las ' + Clock.hhmm(gg) + ')' }, { fac: 'rev', text: () => 'Derrota si te quedas sin sectores 30 s' }, { fac: 'rev', text: () => 'Consejo: los Vigías ven lejos de noche; las barricadas frenan a la Unidad móvil' }];
      g.mainObj = gg => ({ text: 'Aguanta hasta las 02:00 (' + Clock.hhmm(gg) + ') con 2 sectores o más: ' + sectorsOwned(gg, 'rev'), p: gg.t / 480 }); } },
  r5: { fac: 'rev', order: 5, title: 'Revuelta 5 · Romper el cerco',
    intro: 'La policía ha encapsulado a la manifestación en una plaza. Rompe el cerco y lleva al menos tres grupos hasta el punto de encuentro antes de 7 minutos, sin perder más de tres grupos.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 60, m: 40 }; g.fac.pol.res = { a: 120, m: 30 }; g.fac.pol.alert = 3;
      const sp = g.fac.rev.spawns[0]; const dest = nearestSectors(g, 'rev', 1)[0]; setOwner(dest, 'rev'); g.meetSector = dest.id;
      const cand = g.sectors.filter(q => q !== dest).map(q => ({ q, d: dist(q.cx, q.cy, sp.tx, sp.ty) })).filter(o => o.d > 45 && o.d < 110).sort((a, b) => a.d - b.d);
      const plaza = q => { const nf = Nav.nearestFree(g, q.cx, q.cy, 4); return nf && g.md.terr[nf[1] * g.md.W + nf[0]] === T_PLAZA ? 1 : 0; }; cand.sort((a, b) => plaza(b.q) - plaza(a.q) || a.d - b.d);
      const S = (cand[0] || { q: g.sectors.find(q => q !== dest) }).q; setOwner(S, null); g.trapSector = S.id;
      const nf = Nav.nearestFree(g, S.cx, S.cy, 10); const c = nf ? [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE] : [(S.cx + .5) * TILE, (S.cy + .5) * TILE];
      for (const t of ['manif', 'manif', 'manif', 'bloc', 'bloc', 'anim']) spawnGroupAt(g, 'rev', t, c).stance = 'pasiva'; // la concentración empieza pacífica: tú decides cuándo empujar
      // el cordón se coloca en las bocacalles que salen de la plaza
      const ring = ['escudos', 'escudos', 'agentes', 'agentes', 'agentes', 'movil']; const ex = cordonExits(g, c, CORDON_R);
      ring.forEach((t, k) => { const e = ex.length ? ex[k % ex.length] : null; let p = e ? [e.x, e.y] : null;
        if (!e) { const a = k / ring.length * Math.PI * 2; const q = Nav.nearestFree(g, Math.floor((c[0] + Math.cos(a) * 72) / TILE), Math.floor((c[1] + Math.sin(a) * 72) / TILE), 4); if (q) p = [(q[0] + .5) * TILE, (q[1] + .5) * TILE]; }
        if (e && k >= ex.length) { const a = Math.atan2(e.y - c[1], e.x - c[0]); p = [e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14]; if (Nav.blockedPx(g, p[0], p[1])) p = [e.x, e.y]; }
        const gr = spawnGroupAt(g, 'pol', t, p); gr.cordonT = 150; Form.set(g, gr, 'linea'); Orders.issue(g, [gr], { t: 'hold', x: p ? p[0] : gr.x, y: p ? p[1] : gr.y, face: Math.atan2(c[1] - gr.y, c[0] - gr.x), formW: e ? clamp(e.w * TILE + 8, 18, 70) : undefined }, false); });
      const inDest = gg => gg.groups.filter(q => !q.dead && q.fac === 'rev' && q.alive >= 3 && sectorAtPx(gg, q.x, q.y) === gg.sectors[gg.meetSector]).length;
      g.winFn = gg => { const lost = gg.fac.rev.stats.groupsLost; if (lost > 3) return { w: 'pol', why: 'El cerco ha dispersado a la manifestación' };
        if (inDest(gg) >= 3) return { w: 'rev', why: 'La manifestación rompe el cerco y se reagrupa en ' + gg.sectors[gg.meetSector].name }; if (gg.t >= 420) return { w: 'pol', why: 'El cerco ha aguantado' }; return null; };
      g.timeLimit = 420;
      g.objectives = [{ fac: 'rev', text: gg => 'Lleva 3 grupos a ' + gg.sectors[gg.meetSector].name + ' (ahora ' + inDest(gg) + ')' }, { fac: 'rev', text: gg => 'Grupos perdidos: ' + gg.fac.rev.stats.groupsLost + '/3 como máximo' }, { fac: 'rev', text: () => 'Consejo: concentra a los Black bloc en un solo punto del cordón y que la masa salga detrás' }];
      g.mainObj = gg => ({ text: 'Rompe el cerco y reúne 3 grupos en ' + gg.sectors[gg.meetSector].name + ': ' + inDest(gg) + '/3 · quedan ' + fmtTime(420 - gg.t), p: inDest(gg) / 3 }); } },
  p4: { fac: 'pol', order: 4, title: 'Policía 4 · Desalojo',
    intro: 'Hay orden judicial de desalojar una plaza ocupada y atrincherada. Recupérala por completo en 10 minutos sin que te dispersen más de nueve unidades.',
    setup(g) { allOpen(g); g.fac.pol.res = { a: 260, m: 50 }; g.fac.rev.res = { a: 90, m: 80 }; g.fac.pol.alert = 3;
      const sp = g.fac.pol.spawns[0]; const S = g.sectors.slice().sort((a, b) => (b.bonus === 'clave') - (a.bonus === 'clave') || Math.abs(dist(a.cx, a.cy, sp.tx, sp.ty) - 70) - Math.abs(dist(b.cx, b.cy, sp.tx, sp.ty) - 70))[0];
      S.bonus = 'clave'; setOwner(S, 'rev'); g.keySector = S.id; ownNear(g, 'pol', 1);
      for (const ps of g.fac.pol.spawns) for (const al of [0.12, 0.3]) { const c = chokeToward(g, S.cx, S.cy, ps.tx, ps.ty, al); if (c) prebuild(g, 'rev', 'barr_r', c.tx, c.ty, c.rot); }
      const nf = Nav.nearestFree(g, S.cx, S.cy, 10); const c = nf ? [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE] : null;
      for (const t of ['manif', 'manif', 'manif', 'bloc', 'bloc', 'const', 'apoyo']) spawnGroupAt(g, 'rev', t, c);
      for (const t of ['escudos', 'escudos', 'agentes', 'agentes', 'agentes', 'movil', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const S2 = gg.sectors[gg.keySector]; const h = holdTimer(gg, 'held', S2.owner === 'pol');
        if (h >= 20) return { w: 'pol', why: S2.name + ' desalojada' }; if (gg.fac.pol.stats.groupsLost > 9) return { w: 'rev', why: 'La policía ha perdido demasiadas unidades' }; if (gg.t >= 600) return { w: 'rev', why: S2.name + ' resiste' }; return null; };
      g.timeLimit = 600;
      g.objectives = [{ fac: 'pol', text: gg => 'Recupera ' + gg.sectors[gg.keySector].name + ' y mantenla 20 s' + (gg.vic && gg.vic.held ? ' (' + Math.floor(gg.vic.held) + ' s)' : '') }, { fac: 'pol', text: gg => 'Unidades perdidas: ' + gg.fac.pol.stats.groupsLost + '/9 como máximo · quedan ' + fmtTime(600 - gg.t) }, { fac: 'pol', text: () => 'Consejo: reúne a todas las unidades antes de entrar; los Escudos abren las barricadas' }];
      g.mainObj = gg => { const S2 = gg.sectors[gg.keySector]; return { text: 'Desaloja ' + S2.name + ' · ' + (S2.owner === 'pol' ? 'mantenla ' + Math.floor((gg.vic && gg.vic.held) || 0) + '/20 s' : 'quedan ' + fmtTime(600 - gg.t)), p: (100 - S2.p) / 200 }; }; } },
  p5: { fac: 'pol', order: 5, title: 'Policía 5 · El puente',
    intro: 'La revuelta se concentra al otro lado del río y quiere cruzar al centro. Defiende tu orilla durante 8 minutos: si la revuelta mantiene un sector de tu orilla 20 segundos, has perdido.',
    setup(g) { allOpen(g); const B = Bridge.setup(g); g.fac.pol.res = { a: 170, m: 70 }; g.fac.rev.res = { a: 200, m: 70 }; g.fac.pol.alert = 3;
      for (const q of nearestSectors(g, 'rev', 2, q => Bridge.side(g, q) === 'rev')) setOwner(q, 'rev'); const mine = g.sectors.filter(q => Bridge.side(g, q) === 'pol').sort((a, b) => dist(a.cx, a.cy, B.x, B.y) - dist(b.cx, b.cy, B.x, B.y)); for (const q of mine) setOwner(q, 'pol');
      for (const t of ['manif', 'manif', 'manif', 'manif', 'bloc', 'bloc', 'const', 'anim']) spawnGroupAt(g, 'rev', t, null);
      // dos grupos de Escudos empiezan apostados en los puentes más cercanos a la revuelta (en tu orilla, mirando al río)
      { const rs = g.fac.rev.spawns[0], ps = g.fac.pol.spawns[0];
        const posts = B.pts.slice().sort((p1, p2) => dist(p1[0], p1[1], rs.tx, rs.ty) - dist(p2[0], p2[1], rs.tx, rs.ty)).map(q => {
          const L = dist(q[0], q[1], ps.tx, ps.ty) || 1; for (const k of [5, 7, 9, 4]) { const nf = Nav.nearestFree(g, Math.round(q[0] + (ps.tx - q[0]) / L * k), Math.round(q[1] + (ps.ty - q[1]) / L * k), 3);
            if (nf && g.bridge && Bridge.sideOf(g.bridge, nf[0], nf[1]) === 'pol') return [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE, (q[0] + .5) * TILE, (q[1] + .5) * TILE]; } return null; }).filter(Boolean);
        ['escudos', 'escudos', 'agentes', 'agentes'].forEach((t, i) => { const p = i < 2 ? posts[i] : null; const gr = spawnGroupAt(g, 'pol', t, p ? [p[0], p[1]] : null);
          if (p) { Form.set(g, gr, 'linea'); Orders.issue(g, [gr], { t: 'hold', x: p[0], y: p[1], face: Math.atan2(p[3] - p[1], p[2] - p[0]) }, false); } });
        spawnGroupAt(g, 'pol', 'logistica', null); }
      const crossed = gg => gg.sectors.filter(q => q.owner === 'rev' && Bridge.side(gg, q) === 'pol');
      g.winFn = gg => { const c = crossed(gg); const h = holdTimer(gg, 'cross', c.length > 0); if (h >= 20) return { w: 'rev', why: 'La revuelta ha cruzado y controla ' + c[0].name }; if (gg.t >= 480) return { w: 'pol', why: 'La orilla ha resistido' }; return null; };
      g.timeLimit = 480; g.fac.rev.aiHoldT = 90;
      g.objectives = [{ fac: 'pol', text: gg => gg.t < 90 ? 'La revuelta se concentra en la otra orilla: cruzará en ' + fmtTime(90 - gg.t) : 'La revuelta intenta cruzar' }, { fac: 'pol', text: gg => 'Que la revuelta no mantenga 20 s ningún sector de tu orilla' + (gg.vic && gg.vic.cross ? ' (¡' + Math.floor(gg.vic.cross) + ' s!)' : '') + ' · quedan ' + fmtTime(480 - gg.t) }, { fac: 'pol', text: () => gBridgeTxt(B) }, { fac: 'pol', text: () => 'Consejo: la Logística puede levantar vallas; los Escudos con el muro sellan un puente' }];
      g.mainObj = gg => ({ text: gg.t < 90 ? 'Prepara la defensa · la revuelta cruzará en ' + fmtTime(90 - gg.t) : 'Defiende tu orilla · quedan ' + fmtTime(480 - gg.t), p: gg.t / 480 });
      for (const q of B.pts) Sim.note(g, 'Paso sobre el río', 'info', 'pol', { x: (q[0] + .5) * TILE, y: (q[1] + .5) * TILE }); } },
  // ---------------------------------------------------------------- relato: «La jornada» (cadena aparte, de la revuelta)
  h1: { fac: 'rev', chain: 'h', order: 1, crowd: true, title: 'La jornada 1 · Manifestación autorizada',
    intro: 'Una manifestación autorizada recorre el barrio. 1) Lleva la marcha por los tres tramos marcados en el mapa (círculos 1, 2 y 3): basta con que llegue al centro de cada uno. 2) Es pacífica: tu gente no golpea salvo que tú ordenes combatir, y si atacas a la policía, la Delegación la disuelve. 3) Al final la policía cerrará la cabecera: vuelve a CASA con al menos tres grupos (divide la marcha con J o dilúyela con Z si está rodeada).',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 90, m: 60 }; g.fac.pol.res = { a: 140, m: 40 }; g.fac.pol.alert = 3; g.fac.pol.aiOff = true; g.esc = { lvl: 0, warn: null, lastT: -999 };
      const wp = hRoute(g, 3); ownNear(g, 'rev', 1); const home = nearestSectors(g, 'rev', 1)[0];
      const rg = spreadSpawn(g, 'rev', [['manif', MARCH.n], 'anim', 'apoyo']); rg[0].maxN = MARCH.cap; // la manifestación sale como una gran marcha
      for (const id of wp) { const h = Sectors.heartPx(g.sectors[id]); let pos = null; // la escolta se aparta a un lado y deja libre el centro del tramo
        for (const a of [0, 1.57, 3.14, 4.71]) { const nf = Nav.nearestFree(g, Math.floor((h[0] + Math.cos(a) * 70) / TILE), Math.floor((h[1] + Math.sin(a) * 70) / TILE), 3); if (nf) { pos = [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE]; break; } }
        const gr = spawnGroupAt(g, 'pol', 'agentes', pos || [h[0] + 70, h[1]]); gr.stance = 'pasiva'; Orders.issue(g, [gr], { t: 'hold', x: gr.x, y: gr.y }, false); }
      const polHp = gg => { let n = 0; for (const m of gg.members) if (m.fac === 'pol' && !m.dead) n += m.hp; return n; };
      g.h = { stage: 'marcha', wp, k: 0, home: home.id, hp0: polHp(g), hitT: -99, peace: true, route: true };
      { const S0 = g.sectors[wp[0]]; Sim.note(g, 'Recorrido: el tramo 1 está en ' + S0.name + ' (círculo amarillo; pulsa este aviso para verlo)', 'info', 'rev', { x: (S0.cx + .5) * TILE, y: (S0.cy + .5) * TILE }); }
      g.script = gg => { const H = gg.h;
        if (H.stage === 'cerco' && !H.hint && gg.t - H.t1 > 40 && groupsOf(gg, 'rev').filter(q => q.alive >= 3).length < 3) { H.hint = true; Sim.note(gg, 'Te faltan grupos para volver a CASA: selecciona la marcha y divídela (J); cada parte cuenta como un grupo', 'warn', 'rev'); }
        if (H.stage !== 'marcha') return; const S = gg.sectors[H.wp[H.k]];
        if (S.pres.rev >= 8) { H.k++; const N = H.k < H.wp.length ? gg.sectors[H.wp[H.k]] : null; Sim.note(gg, 'Recorrido: tramo ' + H.k + ' de ' + H.wp.length + ' completado' + (N ? ' · siguiente: ' + N.name : ''), 'good', 'rev', N ? { x: (N.cx + .5) * TILE, y: (N.cy + .5) * TILE } : { x: (S.cx + .5) * TILE, y: (S.cy + .5) * TILE }); }
        const hp = polHp(gg), hit = hp < H.hp0 - 5; H.hp0 = Math.max(hp, H.hp0 - 5); // golpes de la revuelta a la escolta
        if (hit && gg.t - H.hitT > 20) { H.hitT = gg.t; Opinion.add(gg, -4, 'la revuelta golpea primero'); Sim.note(gg, H.k >= 1 ? 'Tu gente golpea a la policía: la Delegación disuelve la marcha' : 'Tu gente golpea a la policía: mala imagen. Si vuelve a pasar, disolverán la marcha', 'warn', 'rev'); }
        if (gg.t > 360 && H.k < H.wp.length) { H.stage = 'caducada'; return; }
        if (H.k >= H.wp.length || (hit && H.k >= 1)) { H.stage = 'cerco'; H.t1 = gg.t; H.peace = false; for (const q of groupsOf(gg, 'pol')) q.stance = 'defensiva'; const hh = Sectors.heartPx(gg.sectors[H.home]);
          Sim.note(gg, 'La policía cierra la cabecera. Vuelve a CASA (' + gg.sectors[H.home].name + ', marcada en el mapa) con al menos tres grupos en 5 minutos. Si la marcha está rodeada, divídela (J) o dilúyela (Z)', 'bad', null, { x: hh[0], y: hh[1], pause: true });
          gg.fac.pol.aiOff = false; Protocol.warn(gg); const last = Sectors.heartPx(gg.sectors[H.wp[Math.min(H.k, H.wp.length - 1)]]);
          for (const t of ['escudos', 'escudos', 'movil']) spawnGroupAt(gg, 'pol', t, [last[0] + gg.rng.range(-40, 40), last[1] + gg.rng.range(-40, 40)]);
          Tips.show(gg, 'dilute'); Sim.note(gg, 'Consejo: un grupo diluido (Z) no puede ser atacado y puede reaparecer en un sector propio', 'info', 'rev'); } };
      g.winFn = gg => { const H = gg.h; if (gg.fac.rev.stats.groupsLost > 3) return { w: 'pol', why: 'La manifestación se ha disuelto a golpes' }; if (H.stage === 'caducada') return { w: 'pol', why: 'El recorrido no se ha completado a tiempo: caduca la autorización' }; if (H.stage !== 'cerco') return null;
        if (hInSector(gg, gg.sectors[H.home]) >= 3) return { w: 'rev', why: 'La manifestación se reagrupa a salvo en ' + gg.sectors[H.home].name };
        if (gg.t - H.t1 > 300) return { w: 'pol', why: 'La cabecera ha quedado atrapada' }; return null; };
      g.objectives = [{ fac: 'rev', text: gg => gg.h.stage === 'marcha' ? 'Recorrido: lleva la marcha al círculo del tramo ' + (gg.h.k + 1) + ' (' + gg.sectors[gg.h.wp[gg.h.k]].name + ') · ' + gg.h.k + '/' + gg.h.wp.length + ' · marcha pacífica: no ordenes combatir · quedan ' + fmtTime(Math.max(0, 360 - gg.t)) : 'Vuelve a ' + gg.sectors[gg.h.home].name + ' con 3 grupos: ' + hInSector(gg, gg.sectors[gg.h.home]) + '/3 · quedan ' + fmtTime(Math.max(0, 300 - (gg.t - gg.h.t1))) }, { fac: 'rev', text: () => 'Derrota si pierdes más de 3 grupos' }];
      g.mainObj = gg => gg.h.stage === 'marcha' ? { text: 'Manifestación: tramo ' + (gg.h.k + 1) + ' de ' + gg.h.wp.length, p: gg.h.k / gg.h.wp.length } : { text: 'Escapa del cerco: ' + hInSector(gg, gg.sectors[gg.h.home]) + '/3 grupos a salvo', p: hInSector(gg, gg.sectors[gg.h.home]) / 3 }; } },
  h2: { fac: 'rev', chain: 'h', order: 2, crowd: true, title: 'La jornada 2 · Piquetes al amanecer',
    intro: 'Día de huelga. A las 05:30 los piquetes cierran tres accesos. Mantén al menos dos hasta las 08:00: a las 06:30 llegará la policía y a partir de las 07:30 la hora punta traerá más gente.',
    setup(g) { g.clockStart = 5 * 60 + 30; allOpen(g); g.fac.rev.res = { a: 100, m: 150 }; g.fac.pol.res = { a: 160, m: 40 }; g.fac.pol.alert = 3; g.fac.pol.aiOff = true; g.esc = { lvl: 1, warn: null, lastT: -999 };
      ownNear(g, 'rev', 1); const gates = nearestSectors(g, 'rev', 4).slice(1, 4); for (const q of gates) { setOwner(q, 'rev'); q.assigned = true; }
      spreadSpawn(g, 'rev', ['manif', 'manif', 'const', 'const', 'bloc']); g.h = { gates: gates.map(q => q.id), arrived: false };
      g.script = gg => { if (!gg.h.arrived && gg.t >= 120) { gg.h.arrived = true; gg.fac.pol.aiOff = false; for (const t of ['agentes', 'agentes', 'escudos', 'logistica']) spawnGroupAt(gg, 'pol', t, null); Protocol.warn(gg); Sim.note(gg, 'Las 06:30: llega la policía para abrir los accesos', 'bad', null, { x: gg.groups[gg.groups.length - 1].x, y: gg.groups[gg.groups.length - 1].y, pause: true }); } };
      const held = gg => gg.h.gates.filter(id => gg.sectors[id].owner === 'rev').length;
      g.winFn = gg => { const z = holdTimer(gg, 'none', gg.t > 120 && held(gg) === 0); if (z >= 30) return { w: 'pol', why: 'Los piquetes han sido levantados' }; if (gg.t >= 300) return held(gg) >= 2 ? { w: 'rev', why: 'A las 08:00 los piquetes siguen en ' + held(gg) + ' accesos' } : { w: 'pol', why: 'A las 08:00 solo queda ' + held(gg) + ' acceso cerrado' }; return null; };
      g.timeLimit = 300;
      g.objectives = [{ fac: 'rev', text: gg => 'Accesos cerrados: ' + held(gg) + '/3 (necesitas 2 a las 08:00; son las ' + Clock.hhmm(gg) + ')' }, { fac: 'rev', text: () => 'Consejo: los Constructores levantan barricadas desde el primer minuto; la hora punta (07:30) suma gente' }];
      g.mainObj = gg => ({ text: 'Piquetes: ' + held(gg) + '/3 accesos · hasta las 08:00 (' + Clock.hhmm(gg) + ')', p: gg.t / 300 }); } },
  h3: { fac: 'rev', chain: 'h', order: 3, crowd: true, title: 'La jornada 3 · Acampada',
    intro: 'La plaza se convierte en acampada. Durante el día se organiza; cada noche la policía intenta desalojarla. Aguanta tres noches. La prensa está con vosotros y el grupo de Cuidados atiende a quien cae.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 80, m: 120 }; g.fac.pol.res = { a: 200, m: 40 }; g.fac.pol.alert = 4; g.fac.pol.aiOff = true;
      const key = g.sectors.slice().sort((a, b) => (b.bonus === 'clave') - (a.bonus === 'clave') || dist(a.cx, a.cy, g.fac.rev.spawns[0].tx, g.fac.rev.spawns[0].ty) - dist(b.cx, b.cy, g.fac.rev.spawns[0].tx, g.fac.rev.spawns[0].ty))[0];
      key.bonus = 'clave'; setOwner(key, 'rev'); g.keySector = key.id; const h = Sectors.heartPx(key);
      for (const t of ['manif', 'manif', 'const', 'apoyo', 'anim']) spawnGroupAt(g, 'rev', t, [h[0] + g.rng.range(-20, 20), h[1] + g.rng.range(-20, 20)]);
      g.h = { night: 0, phase: 'dia', t0: 0 }; const DAY = 100, NIGHT = 140; const setClock = (gg, m) => { gg.clockStart = m - gg.t * Clock.RATE; };
      setClock(g, 10 * 60);
      const waves = [['agentes', 'agentes', 'escudos'], ['agentes', 'agentes', 'escudos', 'escudos', 'movil'], ['escudos', 'escudos', 'escudos', 'escudos', 'escudos', 'movil', 'movil', 'movil', 'agentes', 'agentes', 'agentes', 'agentes', 'agentes']]; /* noche 3: más dura que una acampada que no se ha reforzado de día */
      g.script = gg => { const H = gg.h, dt = gg.t - H.t0;
        if (H.phase === 'dia' && dt >= DAY) { H.phase = 'noche'; H.t0 = gg.t; H.night++; setClock(gg, 23 * 60); gg.fac.pol.aiOff = false; gg.esc = { lvl: Math.min(3, H.night), warn: -PROTO.warnT, lastT: gg.t };
          const sp = spawnPoint(gg, 'pol'), mx = sp[0] + (h[0] - sp[0]) * 0.6, my = sp[1] + (h[1] - sp[1]) * 0.6, nf = Nav.nearestFree(gg, Math.floor(mx / TILE), Math.floor(my / TILE), 12); // llegan en furgones a mitad de camino
          for (const t of waves[H.night - 1]) spawnGroupAt(gg, 'pol', t, nf ? [(nf[0] + 0.5) * TILE, (nf[1] + 0.5) * TILE] : null); Sim.note(gg, 'Noche ' + H.night + ' de 3: la policía intenta desalojar la acampada', 'bad', null, { x: h[0], y: h[1], pause: true }); }
        else if (H.phase === 'noche' && dt >= NIGHT && H.night < 3) { H.phase = 'dia'; H.t0 = gg.t; setClock(gg, 10 * 60); gg.fac.pol.aiOff = true; const sp = spawnPoint(gg, 'pol'); Orders.issue(gg, groupsOf(gg, 'pol'), { t: 'move', x: sp[0], y: sp[1] }, false);
          gg.fac.rev.res.a += 60 + Math.round(gg.opinion - 50); Sim.note(gg, 'Amanece: la policía se retira y llega gente nueva a la acampada (+apoyo según la opinión pública)', 'good', 'rev'); } };
      g.winFn = gg => { const S = gg.sectors[gg.keySector]; const lost = holdTimer(gg, 'lost', gg.h.phase === 'noche' && S.owner !== 'rev'); if (lost >= 25) return { w: 'pol', why: 'La acampada ha sido desalojada en la noche ' + gg.h.night };
        if (gg.h.night === 3 && gg.h.phase === 'noche' && gg.t - gg.h.t0 >= NIGHT) return { w: 'rev', why: 'La acampada resiste tres noches' }; return null; };
      g.objectives = [{ fac: 'rev', text: gg => (gg.h.phase === 'dia' ? 'Día: organiza la acampada (anochece en ' + fmtTime(Math.max(0, DAY - (gg.t - gg.h.t0))) + ')' : 'Noche ' + gg.h.night + '/3: mantén ' + gg.sectors[gg.keySector].name + ' (amanece en ' + fmtTime(Math.max(0, NIGHT - (gg.t - gg.h.t0))) + ')') }, { fac: 'rev', text: () => 'Derrota si de noche pierdes la plaza 25 s seguidos' }];
      g.mainObj = gg => ({ text: gg.h.phase === 'dia' ? 'Acampada · día ' + (gg.h.night + 1) : 'Acampada · noche ' + gg.h.night + '/3', p: ((gg.h.night - (gg.h.phase === 'dia' ? 0 : 1)) * (DAY + NIGHT) + (gg.t - gg.h.t0) + (gg.h.phase === 'noche' ? DAY : 0)) / (3 * (DAY + NIGHT)) }); } },
  h4: { fac: 'rev', chain: 'h', order: 4, title: 'La jornada 4 · El pacto se rompe',
    intro: 'Tras días de acampada se pacta una salida ordenada hacia tu barrio, a partir de los dos minutos. Salir antes rompe el pacto. Los rumores dicen que la policía no lo respetará. Lleva al menos tres grupos a casa.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 70, m: 80 }; g.fac.pol.res = { a: 220, m: 40 }; g.fac.pol.alert = 4; g.fac.pol.aiOff = true; g.esc = { lvl: 0, warn: -PROTO.warnT, lastT: -999 };
      ownNear(g, 'rev', 1); const home = nearestSectors(g, 'rev', 1)[0];
      const P = g.sectors.filter(q => q !== home).sort((a, b) => dist(b.cx, b.cy, home.cx, home.cy) - dist(a.cx, a.cy, home.cx, home.cy))[0]; setOwner(P, 'rev'); g.keySector = P.id;
      const c = Sectors.heartPx(P); for (const t of ['manif', 'manif', 'manif', 'anim', 'apoyo', 'bloc']) spawnGroupAt(g, 'rev', t, [c[0] + g.rng.range(-24, 24), c[1] + g.rng.range(-24, 24)]);
      const ex = cordonExits(g, c, CORDON_R); ['agentes', 'agentes', 'escudos'].forEach((t, k) => { const e = ex[k % Math.max(1, ex.length)]; const gr = spawnGroupAt(g, 'pol', t, e ? [e.x, e.y] : null); gr.stance = 'pasiva'; Orders.issue(g, [gr], { t: 'hold', x: gr.x, y: gr.y }, false); });
      g.h = { home: home.id, broke: false, rumor: false, open: false };
      g.script = gg => { const H = gg.h;
        if (!H.rumor && gg.t >= 80) { H.rumor = true; Sim.note(gg, 'Rumor: dicen que la policía no va a respetar el pacto', 'warn', 'rev'); }
        if (!H.open && gg.t >= 120) { H.open = true; Sim.note(gg, 'Se abre la salida pactada: id hacia ' + gg.sectors[H.home].name, 'good', 'rev'); }
        const early = !H.open && groupsOf(gg, 'rev').some(q => sectorAtPx(gg, q.x, q.y) !== gg.sectors[gg.keySector] && dist(q.x, q.y, c[0], c[1]) > 90);
        if (early && !H.broke) Sim.note(gg, 'Salís antes de tiempo: la revuelta rompe el pacto', 'bad', 'rev');
        if (!H.broke && (gg.t >= 160 || early)) { H.broke = true; gg.fac.pol.aiOff = false; gg.esc.lvl = 3; for (const q of groupsOf(gg, 'pol')) q.stance = 'agresiva'; Opinion.add(gg, early ? -10 : 10, early ? 'la revuelta rompe el pacto' : 'pacto roto'); const hh = Sectors.heartPx(gg.sectors[H.home]), mid = [(hh[0] + c[0]) / 2, (hh[1] + c[1]) / 2];
          for (const t of ['movil', 'movil', 'escudos']) { const nf = Nav.nearestFree(gg, Math.floor(mid[0] / TILE), Math.floor(mid[1] / TILE), 10); spawnGroupAt(gg, 'pol', t, nf ? [(nf[0] + .5) * TILE + gg.rng.range(-20, 20), (nf[1] + .5) * TILE] : null); }
          if (!early) Sim.note(gg, '¡La policía rompe el pacto! La Unidad móvil corta el camino a casa', 'bad', null, { x: mid[0], y: mid[1], pause: true }); } };
      g.winFn = gg => { if (gg.fac.rev.stats.groupsLost > 4) return { w: 'pol', why: 'La salida termina en desbandada' }; const n = hInSector(gg, gg.sectors[gg.h.home]);
        if (gg.h.broke && n >= 3) return { w: 'rev', why: 'Tres grupos llegan a casa pese a la ruptura del pacto' }; if (gg.t >= 360) return { w: 'pol', why: 'No llegan suficientes grupos a casa' }; return null; };
      g.timeLimit = 360;
      g.objectives = [{ fac: 'rev', text: gg => (gg.h.broke ? '¡Pacto roto! ' : gg.h.open ? 'Salida abierta: ' : 'Esperad en la plaza a que se abra la salida (' + fmtTime(Math.max(0, 120 - gg.t)) + '); luego ') + 'lleva 3 grupos a ' + gg.sectors[gg.h.home].name + ' (' + hInSector(gg, gg.sectors[gg.h.home]) + '/3) · quedan ' + fmtTime(Math.max(0, 360 - gg.t)) }, { fac: 'rev', text: () => 'Derrota si pierdes más de 4 grupos' }];
      g.mainObj = gg => ({ text: (gg.h.broke ? 'Huida' : 'Salida pactada') + ': ' + hInSector(gg, gg.sectors[gg.h.home]) + '/3 grupos en casa', p: hInSector(gg, gg.sectors[gg.h.home]) / 3 }); } },
  // ---------------------------------------------------------------- escuela: lecciones cortas, siempre disponibles
  e1: { fac: 'rev', chain: 'e', order: 1, title: 'Escuela 1 · Flancos',
    intro: 'Un muro de Escudos cierra la calle y de frente apenas le haces daño. Fija a los Escudos con un grupo y manda otro por una calle lateral para golpearles por el flanco o la espalda. Dispérsalos en 5 minutos.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 30, m: 20 }; g.fac.pol.res = { a: 0, m: 0 }; g.fac.pol.aiOff = true; g.fac.pol.relevoT = 1e9; g.noElim = true; ownNear(g, 'rev', 1);
      const rs = g.fac.rev.spawns[0], ps = g.fac.pol.spawns[0], c = chokeToward(g, rs.tx, rs.ty, ps.tx, ps.ty, 0.35);
      const pg = spawnGroupAt(g, 'pol', 'escudos', c ? [(c.tx + .5) * TILE, (c.ty + .5) * TILE] : null); pg.morale = 100; Form.set(g, pg, 'linea');
      Orders.issue(g, [pg], { t: 'hold', x: pg.x, y: pg.y, face: Math.atan2((rs.ty + .5) * TILE - pg.y, (rs.tx + .5) * TILE - pg.x), auto: true }, false); g.lessonG = pg.id;
      spreadSpawn(g, 'rev', ['bloc', 'bloc', 'manif', 'manif']);
      g.winFn = gg => gg.fac.pol.stats.groupsLost >= 1 ? { w: 'rev', why: 'Los Escudos se retiran: los has cogido por el flanco' } : gg.fac.rev.stats.groupsLost >= 2 ? { w: 'pol', why: 'Has perdido dos grupos atacando de frente' } : gg.t >= 300 ? { w: 'pol', why: 'Se acabó el tiempo' } : null;
      g.timeLimit = 300;
      g.objectives = [{ fac: 'rev', text: () => 'Dispersa el grupo de Escudos (de frente bloquea casi todo; por el flanco recibe +30 % de daño y por la espalda +60 %)' }, { fac: 'rev', text: () => 'Consejo: los manifestantes en postura Pasiva fijan su atención de frente mientras el Black bloc rodea la manzana' }];
      g.mainObj = gg => { const t = gg.groups.find(q => q.id === gg.lessonG); return { text: 'Flancos: dispersa a los Escudos' + (t ? ' (moral ' + Math.round(t.morale) + ')' : ''), p: t ? 1 - t.morale / 100 : 1 }; }; } },
  e2: { fac: 'rev', chain: 'e', order: 2, title: 'Escuela 2 · Barricadas y cobertura',
    intro: 'Tienes un minuto antes de que llegue la policía. Levanta barricadas en las calles por las que vendrá (fíjate en el valor que marca la vista previa) y coloca a tu gente detrás con Mantener (H). Aguanta 3 minutos y medio.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 40, m: 160 }; g.fac.pol.res = { a: 0, m: 0 }; g.fac.pol.aiHoldT = 60; g.fac.pol.relevoT = 1e9; g.fac.pol.alert = 1;
      const S = nearestSectors(g, 'rev', 1)[0]; setOwner(S, 'rev'); g.keySector = S.id; const h = Sectors.heartPx(S);
      for (const t of ['const', 'const', 'bloc', 'manif']) spawnGroupAt(g, 'rev', t, h);
      for (const t of ['agentes', 'agentes', 'agentes']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const l = holdTimer(gg, 'lost', gg.sectors[gg.keySector].owner !== 'rev'); if (l >= 15) return { w: 'pol', why: 'La policía ha tomado el sector' }; if (gg.t >= 210) return { w: 'rev', why: 'Las barricadas han aguantado' }; return null; };
      g.timeLimit = 210;
      g.objectives = [{ fac: 'rev', text: gg => 'Mantén ' + gg.sectors[gg.keySector].name + ' hasta ' + fmtTime(210) + (gg.t < 60 ? ' · la policía llega en ' + fmtTime(60 - gg.t) : '') }, { fac: 'rev', text: () => 'Consejo: Constructores + B · clic en la calle ajusta la barrera de acera a acera; el naranja es la ruta que tendrá que dar el rival' }, { fac: 'rev', text: () => 'Consejo: Mantener (H) junto a tu barricada coloca al grupo a cubierto detrás de ella' }];
      g.mainObj = gg => ({ text: gg.t < 60 ? 'Prepárate: la policía llega en ' + fmtTime(60 - gg.t) : 'Aguanta: quedan ' + fmtTime(210 - gg.t), p: gg.t / 210 }); } },
  e3: { fac: 'pol', chain: 'e', order: 3, title: 'Escuela 3 · Encapsular',
    intro: 'Una concentración pacífica ocupa una plaza. Cierra cada bocacalle con una unidad (están marcadas con ◎) hasta que no le quede salida y mantenla encapsulada 15 segundos.',
    setup(g) { allOpen(g); g.fac.pol.res = { a: 0, m: 0 }; g.fac.rev.res = { a: 0, m: 0 }; g.fac.rev.aiOff = true; g.fac.pol.relevoT = 1e9; g.fac.pol.alert = 3; g.noElim = true;
      const sp = g.fac.pol.spawns[0]; const S = g.sectors.slice().sort((a, b) => Math.abs(dist(a.cx, a.cy, sp.tx, sp.ty) - 55) - Math.abs(dist(b.cx, b.cy, sp.tx, sp.ty) - 55))[0];
      const c = Sectors.heartPx(S); for (const t of ['manif', 'manif']) { const q = spawnGroupAt(g, 'rev', t, c); q.stance = 'pasiva'; }
      const ex = cordonExits(g, c, CORDON_R); const n = clamp(ex.length + 1, 4, 7);
      for (let k = 0; k < n; k++) spawnGroupAt(g, 'pol', k % 2 ? 'agentes' : 'escudos', null);
      for (const e of ex) Sim.note(g, 'Bocacalle', 'info', 'pol', { x: e.x, y: e.y });
      g.winFn = gg => { const v = holdTimer(gg, 'trap', gg.groups.some(q => !q.dead && q.fac === 'rev' && q.trapped)); if (v >= 15) return { w: 'pol', why: 'Concentración encapsulada' }; if (gg.t >= 300) return { w: 'rev', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 300;
      g.objectives = [{ fac: 'pol', text: gg => 'Encapsula la concentración 15 s' + (gg.vic && gg.vic.trap ? ' (' + Math.floor(gg.vic.trap) + ' s)' : '') + ' · quedan ' + fmtTime(300 - gg.t) }, { fac: 'pol', text: () => 'Consejo: arrastra con el botón derecho para cerrar una calle con una línea; un grupo encapsulado tiene un anillo rojo discontinuo' }, { fac: 'pol', text: () => 'Ojo: encapsular sube la opinión a favor de la revuelta' }];
      g.mainObj = gg => ({ text: 'Encapsular: ' + Math.floor((gg.vic && gg.vic.trap) || 0) + '/15 s', p: ((gg.vic && gg.vic.trap) || 0) / 15 }); } },
  e4: { fac: 'pol', chain: 'e', order: 4, title: 'Escuela 4 · Protocolo y opinión',
    intro: 'Una concentración pacífica ocupa un sector. Recupéralo sin que la ciudad se ponga del lado de la revuelta (opinión por debajo de 62). Da el aviso de disolución, espera a que se cumpla y sube el protocolo paso a paso: saltarse los pasos cuesta opinión.',
    setup(g) { allOpen(g); g.fac.pol.res = { a: 0, m: 0 }; g.fac.rev.res = { a: 0, m: 0 }; g.fac.rev.aiOff = true; g.fac.pol.relevoT = 1e9; g.fac.pol.alert = 3; g.noElim = true;
      g.esc = { lvl: 0, warn: null, lastT: -999 }; const sp = g.fac.pol.spawns[0];
      const S = g.sectors.slice().sort((a, b) => Math.abs(dist(a.cx, a.cy, sp.tx, sp.ty) - 50) - Math.abs(dist(b.cx, b.cy, sp.tx, sp.ty) - 50))[0]; setOwner(S, 'rev'); g.keySector = S.id;
      const c = Sectors.heartPx(S); for (const t of ['manif', 'manif', 'manif']) { const q = spawnGroupAt(g, 'rev', t, c); q.stance = 'pasiva'; }
      for (const t of ['agentes', 'agentes', 'escudos', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const S2 = gg.sectors[gg.keySector]; if (gg.opinion >= 70) return { w: 'rev', why: 'La ciudad se ha puesto del lado de la concentración' }; if (S2.owner === 'pol' && gg.opinion < 62) return { w: 'pol', why: S2.name + ' recuperado sin perder a la ciudad' }; if (gg.t >= 480) return { w: 'rev', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 480;
      g.objectives = [{ fac: 'pol', text: gg => 'Recupera ' + gg.sectors[gg.keySector].name + ' con la opinión por debajo de 62 (ahora ' + Math.round(gg.opinion) + ') · quedan ' + fmtTime(480 - gg.t) }, { fac: 'pol', text: gg => 'Protocolo: ' + (gg.esc ? ESC[gg.esc.lvl].name : '') + ' · en la página de Jefatura: aviso de disolución, luego escalar' }, { fac: 'pol', text: () => 'Consejo: tras el aviso, parte de la gente se marcha sola; en Presencia no hay golpes, solo empuja la presencia' }];
      g.mainObj = gg => ({ text: 'Protocolo: recupera el sector · opinión ' + Math.round(gg.opinion), p: (100 - gg.sectors[gg.keySector].p) / 200 }); } },
  e5: { fac: 'rev', chain: 'e', order: 5, title: 'Escuela 5 · Locales', locs: true,
    intro: 'Cada sector tiene un edificio. Abre un gaztetxe en un local libre (rótulo ALOKAGAI: clic en él y elige en la tarjeta, con un grupo delante de la puerta) y cierra un negocio con un piquete. Tienes 7 minutos.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 160, m: 40 }; g.fac.pol.res = { a: 0, m: 0 }; g.fac.pol.aiOff = true; g.fac.pol.relevoT = 1e9; g.noElim = true; ownNear(g, 'rev', 2);
      spreadSpawn(g, 'rev', ['manif', 'manif', 'bloc', 'const']); spawnGroupAt(g, 'pol', 'agentes', null);
      g.winFn = gg => { const F = gg.fac.rev.stats; if ((F.locOpen || 0) >= 1 && (F.locShut || 0) >= 1) return { w: 'rev', why: 'Local abierto y negocio cerrado' }; if (gg.t >= 420) return { w: 'pol', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 420;
      g.objectives = [{ fac: 'rev', text: gg => 'Abre un local (' + ((gg.fac.rev.stats.locOpen || 0) ? '✔' : 'pendiente') + ') y cierra un negocio (' + ((gg.fac.rev.stats.locShut || 0) ? '✔' : 'pendiente') + ') · quedan ' + fmtTime(420 - gg.t) }, { fac: 'rev', text: () => 'Consejo: haz clic en el rótulo de un edificio para ver su ficha; el círculo punteado es «delante de la puerta»' }];
      g.mainObj = gg => { const F = gg.fac.rev.stats, n = ((F.locOpen || 0) ? 1 : 0) + ((F.locShut || 0) ? 1 : 0); return { text: 'Locales: ' + n + '/2', p: n / 2 }; }; } },
};
Object.assign(MISSIONS, {
  e6: { fac: 'rev', chain: 'e', order: 6, title: 'Escuela 6 · La calle', crowd: true,
    intro: 'Aquí la gente no se compra: llega por los accesos (▸) y el metro (M). Haz tres cosas en 8 minutos: convoca a la gente a un punto (botón Convocar de la barra de la Asamblea, o tecla K), consigue que la asamblea acepte una propuesta (selecciona manifestantes y pulsa Proponer marcha) y haz una sentada con al menos 250 personas en la calle.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 120, m: 20 }; g.fac.pol.res = { a: 0, m: 0 }; g.fac.pol.aiOff = true; g.fac.pol.relevoT = 1e9; g.noElim = true; ownNear(g, 'rev', 2);
      spreadSpawn(g, 'rev', ['manif', 'manif', 'anim']); spawnGroupAt(g, 'pol', 'agentes', null);
      const done = gg => { const F = gg.fac.rev.stats; return [(F.conv || 0) > 0, (F.asmOk || 0) > 0, (F.sitBig || 0) > 0]; };
      g.winFn = gg => { if (groupsOf(gg, 'rev').some(q => q.sit) && Mass.people(gg, 'rev') >= 250) gg.fac.rev.stats.sitBig = 1; const d = done(gg); if (d.every(Boolean)) return { w: 'rev', why: 'Sabes mover a la gente de la calle' }; if (gg.t >= 480) return { w: 'pol', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 480;
      g.objectives = [{ fac: 'rev', text: gg => { const d = done(gg); return 'Convocar ' + (d[0] ? '✔' : '·') + ' · asamblea que acepte ' + (d[1] ? '✔' : '·') + ' · sentada con 250 en la calle ' + (d[2] ? '✔' : '·') + ' · quedan ' + fmtTime(480 - gg.t); } },
        { fac: 'rev', text: () => 'Consejo: la asamblea acepta más con buena moral y con la portavoz (★) en el grupo' }];
      g.mainObj = gg => { const n = done(gg).filter(Boolean).length; return { text: 'La calle: ' + n + '/3', p: n / 3 }; }; } },
  e7: { fac: 'pol', chain: 'e', order: 7, title: 'Escuela 7 · Delegación del Gobierno', crowd: true, deleg: true,
    intro: 'La Delegación del Gobierno manda directrices: no cargar durante un rato, evitar imágenes ante la prensa, despejar una calle… Cumple dos antes de 9 minutos. Si te desautoriza dos veces, pierdes.',
    setup(g) { allOpen(g); g.fac.pol.res = { a: 120, m: 40 }; g.fac.rev.res = { a: 60, m: 20 }; g.fac.pol.alert = 2; g.noElim = true; ownNear(g, 'rev', 2); ownNear(g, 'pol', 1);
      spreadSpawn(g, 'rev', ['manif', 'manif']); for (const t of ['agentes', 'agentes', 'escudos', 'logistica']) spawnGroupAt(g, 'pol', t, null);
      g.winFn = gg => { const D = gg.deleg; if (!D) return null; if (D.ok >= 2) return { w: 'pol', why: 'Dos directrices cumplidas: la Delegación confía en ti' }; if (D.ko >= 2) return { w: 'rev', why: 'La Delegación del Gobierno te ha desautorizado dos veces' }; if (gg.t >= 540) return { w: 'rev', why: 'Se acabó el tiempo' }; return null; };
      g.timeLimit = 540;
      g.objectives = [{ fac: 'pol', text: gg => 'Directrices cumplidas ' + (gg.deleg ? gg.deleg.ok : 0) + '/2 · desautorizaciones ' + (gg.deleg ? gg.deleg.ko : 0) + '/2 · quedan ' + fmtTime(540 - gg.t) }];
      g.mainObj = gg => ({ text: 'Delegación: ' + (gg.deleg ? gg.deleg.ok : 0) + '/2', p: (gg.deleg ? gg.deleg.ok : 0) / 2 }); } },
});
// primera jornada guiada: la fantasía central de la revuelta en siete pasos
const PJ_STEPS = [
  { text: 'La manifestación sale unida. Haz <b>clic</b> sobre la gente para seleccionarla.', eu: 'Manifestazioa batera irteten da. Egin <b>klik</b> jendearen gainean hautatzeko.', check: g => g.sel.some(q => q.fac === 'rev') },
  { text: 'Divídela en dos con el botón <b>Dividir</b> de la tarjeta de abajo (o la tecla J): dos grupos llegan a más calles.', eu: 'Zatitu bitan beheko txarteleko <b>Dividir</b> botoiarekin (edo J teklarekin): bi taldek kale gehiagotara iristen dira.', check: g => groupsOf(g, 'rev').filter(q => q.type === 'manif').length >= 2 },
  { text: 'Arriba ves la <b>presión política</b> (rosa) y la <b>normalidad</b> (azul). Ganas si la presión llega a 100, y los sectores la empujan. Lleva un grupo con <b>clic derecho</b> al banderín de un sector neutral y quédate hasta que sea tuyo.', eu: 'Goian <b>presio politikoa</b> (arrosa) eta <b>normaltasuna</b> (urdina) ikusten dituzu. Presioa 100era iristen bada irabazten duzu, eta sektoreek bultzatzen dute. Eraman talde bat <b>eskuineko klikarekin</b> sektore neutral baten banderara eta geratu zurea izan arte.', check: g => sectorsOwned(g, 'rev') >= 2 },
  { text: 'Aquí la gente no se compra: llega sola por los accesos (▸) y el metro (M). Llámala: pulsa <b>Convocar</b> (a la derecha, en la barra de la Asamblea, o la tecla K) y elige un punto.', eu: 'Hemen jendea ez da erosten: berez iristen da sarbideetatik (▸) eta metrotik (M). Deitu: sakatu <b>Convocar</b> (eskuinean, Batzarraren barran, edo K tekla) eta aukeratu puntu bat.', check: g => (g.fac.rev.stats.conv || 0) > 0 },
  { text: 'A la gente no se le ordena: se le propone. Selecciona manifestantes, pulsa <b>Proponer marcha</b> y haz clic en el destino. Cada grupo vota sí, mitad o no; con la portavoz (★) dentro aceptan más.', eu: 'Jendeari ez zaio agintzen: proposatu egiten zaio. Hautatu manifestariak, sakatu <b>Proponer marcha</b> eta egin klik helmugan. Talde bakoitzak bozkatzen du; bozeramailea (★) barruan dela gehiago onartzen dute.', check: g => (g.fac.rev.stats.asmOk || 0) > 0 },
  { text: '¡Llega la policía! Selecciona manifestantes y pulsa <b>Sentada</b>: si cargan contra gente sentada, la ciudad se pone de tu parte.', eu: 'Polizia dator! Hautatu manifestariak eta sakatu <b>Sentada</b>: jende eserien aurka kargatzen badute, hiria zure alde jartzen da.',
    enter: g => { g.fac.pol.aiOff = false; g.fac.pol.res.a = 0; spawnGroupAt(g, 'pol', 'agentes', null); }, check: g => groupsOf(g, 'rev').some(q => q.sit) },
  { text: 'Ahora, a subir la presión hasta 35: gente en la calle, sectores y opinión a favor. Truco: pon el ratón encima de cualquier cosa y pulsa <b>F1</b> para ver qué es.', eu: 'Orain, igo presioa 35era: jendea kalean, sektoreak eta iritzia alde. Trikimailua: jarri sagua edozeren gainean eta sakatu <b>F1</b> zer den ikusteko.', check: g => g.press && g.press.pres >= 35 },
];
Object.assign(MISSIONS, {
  pj: { fac: 'rev', chain: 'x', order: 0, crowd: true, press: true, title: 'Primera jornada (guiada)',
    intro: 'Diez minutos guiados con lo esencial: dividir la manifestación, tomar un sector, convocar, proponer a la asamblea, hacer una sentada y subir la presión política. Empieza por aquí.',
    setup(g) { allOpen(g); g.fac.rev.res = { a: 120, m: 30 }; g.fac.pol.res = { a: 0, m: 0 }; g.fac.pol.relevoT = 9999; g.fac.pol.aiOff = true; g.cfg.presLimit = 600;
      ownNear(g, 'rev', 1); const rg = spreadSpawn(g, 'rev', [['manif', MARCH.n], 'anim']); if (rg[0]) rg[0].maxN = MARCH.cap;
      g.tutorial = Tutorial.create(g, 'pj'); g.noElim = true; g.winFn = gg => gg.tutorial && gg.tutorial.done ? { w: 'rev', why: 'Primera jornada completada: ya sabes mover a la gente' } : null;
      g.objectives = [{ fac: 'rev', text: gg => 'Sigue los pasos de la primera jornada (' + Math.min(gg.tutorial.step + 1, PJ_STEPS.length) + '/' + PJ_STEPS.length + ')' }];
      g.mainObj = gg => ({ text: 'Primera jornada · paso ' + Math.min(gg.tutorial.step + 1, PJ_STEPS.length) + '/' + PJ_STEPS.length, p: gg.tutorial.step / PJ_STEPS.length }); } },
});
// recorrido de n sectores encadenados que se alejan del acceso de la revuelta
function hRoute(g, n) { const sp = g.fac.rev.spawns[0]; let cur = nearestSectors(g, 'rev', 1)[0]; const out = [], used = new Set([cur.id]);
  for (let k = 0; k < n; k++) { const nb = cur.nb.map(i => g.sectors[i]).filter(q => !used.has(q.id)).sort((a, b) => dist(b.cx, b.cy, sp.tx, sp.ty) - dist(a.cx, a.cy, sp.tx, sp.ty)); const nx = nb[0] || g.sectors.find(q => !used.has(q.id)); if (!nx) break; out.push(nx.id); used.add(nx.id); cur = nx; } return out; }
function hInSector(g, S) { return groupsOf(g, 'rev').filter(q => q.alive >= 3 && sectorAtPx(g, q.x, q.y) === S).length; }
function gBridgeTxt(B) { return B.bridge ? 'Puentes sobre el río: ' + B.n + ' (avisos ◎ al empezar); ojo con los vados y los extremos del río' : 'Este mapa no tiene puentes: la frontera es la línea del río o, si no hay río, una línea entre las dos bases'; }
// bocacalles a cierta distancia (en casillas) de un punto: grupos de casillas libres en el borde de la zona alcanzable
const CORDON_R = 18;
function cordonExits(g, c, R) { const W = g.md.W, N = W * g.md.H; const s0 = Nav.nearestFree(g, Math.floor(c[0] / TILE), Math.floor(c[1] / TILE), 6); if (!s0) return [];
  const d = new Int16Array(N).fill(-1), q = [s0[1] * W + s0[0]]; d[q[0]] = 0; const rim = [];
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (d[i] >= R) { rim.push(i); continue; } const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && d[j] < 0 && !g.nav[j] && !g.md.closed[j]) { d[j] = d[i] + 1; q.push(j); } }
  const set = new Set(rim), seen = new Set(), out = [];
  for (const i of rim) { if (seen.has(i)) continue; const st = [i], cl = []; seen.add(i); while (st.length) { const j = st.pop(); cl.push(j); const x = j % W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (x + dx < 0 || x + dx >= W) continue; const k = j + dy * W + dx; if (set.has(k) && !seen.has(k)) { seen.add(k); st.push(k); } } }
    let sx = 0, sy = 0; for (const j of cl) { sx += j % W; sy += (j / W) | 0; } sx /= cl.length; sy /= cl.length; let bj = cl[0], bd = 1e9; for (const j of cl) { const d = dist(j % W, (j / W) | 0, sx, sy); if (d < bd) { bd = d; bj = j; } } // una casilla real del borde
    out.push({ x: (bj % W + .5) * TILE, y: (((bj / W) | 0) + .5) * TILE, w: Math.min(cl.length, 9) }); }
  return out.sort((a, b) => b.w - a.w).slice(0, 6); }
function allOpen(g) { g.cfg.barrios = 'todos'; for (const b of g.barrios) b.unlocked = true; for (const q of g.sectors) q.locked = false; }
// puentes: casillas transitables con agua a ambos lados; si el mapa no tiene río, una línea entre las dos bases
const Bridge = {
  find(g) { const md = g.md, W = md.W, H = md.H, T = md.terr; const ok = i => walkTerr(T[i]) && !md.closed[i];
    const wAt = (x, y) => x >= 0 && y >= 0 && x < W && y < H && T[y * W + x] === T_WATER;
    const cell = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!ok(i)) continue; let l = 0, r = 0, u = 0, d = 0;
      for (let k = 1; k <= 5; k++) { if (wAt(x - k, y)) l = 1; if (wAt(x + k, y)) r = 1; if (wAt(x, y - k)) u = 1; if (wAt(x, y + k)) d = 1; }
      if (l && r) cell[i] = 1; else if (u && d) cell[i] = 2; }
    const seen = new Uint8Array(W * H), out = [];
    for (let i = 0; i < W * H; i++) { if (!cell[i] || seen[i]) continue; const st = [i]; seen[i] = 1; const cl = [];
      while (st.length) { const j = st.pop(); cl.push(j); const x = j % W; for (const n of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (n >= 0 && n < W * H && cell[n] && !seen[n]) { seen[n] = 1; st.push(n); } }
      if (cl.length >= 6) { let sx = 0, sy = 0, v = 0; for (const j of cl) { sx += j % W; sy += (j / W) | 0; v += cell[j] === 1 ? 1 : -1; } out.push({ cells: cl, x: sx / cl.length, y: sy / cl.length, ax: v > 0 ? 0 : 1, ay: v > 0 ? 1 : 0 }); } }
    return out; },
  // línea del río: para cada columna (o fila) la posición media del agua, interpolando los huecos
  river(g) { const { W, H, terr } = g.md; let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < W * H; i++) if (terr[i] === T_WATER) { n++; const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (n < 40) return null; const hor = x1 - x0 >= y1 - y0, L = hor ? W : H, sum = new Float64Array(L), cnt = new Float64Array(L);
    for (let i = 0; i < W * H; i++) if (terr[i] === T_WATER) { const x = i % W, y = (i / W) | 0; sum[hor ? x : y] += hor ? y : x; cnt[hor ? x : y]++; }
    const rv = new Float32Array(L); let last = -1;
    for (let u = 0; u < L; u++) if (cnt[u]) { const v = sum[u] / cnt[u]; if (last < 0) for (let k = 0; k < u; k++) rv[k] = v; else for (let k = last + 1; k < u; k++) rv[k] = rv[last] + (v - rv[last]) * (k - last) / (u - last); rv[u] = v; last = u; }
    for (let k = last + 1; k < L; k++) rv[k] = rv[last]; return { hor, rv }; },
  sideOf(b, tx, ty) { if (b.rv) { const u = b.hor ? tx : ty, v = b.hor ? ty : tx; return Math.sign(v - b.rv[clamp(Math.round(u), 0, b.rv.length - 1)]) === b.polSign ? 'pol' : 'rev'; }
    return (tx - b.x) * b.ax + (ty - b.y) * b.ay > 0 ? 'pol' : 'rev'; },
  setup(g) { const W = g.md.W, H = g.md.H, bs = Bridge.find(g), rvr = Bridge.river(g); const B = { bridge: bs.length > 0, n: bs.length, pts: bs.map(b => [Math.round(b.x), Math.round(b.y)]) };
    const sp0 = g.fac.pol.spawns[0], rp0 = g.fac.rev.spawns[0]; let b;
    if (rvr) { // la policía defiende la orilla con más sectores (el centro); la revuelta llega desde la otra
      b = { rv: rvr.rv, hor: rvr.hor, polSign: 1 }; let pos = 0, neg = 0; for (const q of g.sectors) { const sd = Math.sign((rvr.hor ? q.cy : q.cx) - rvr.rv[rvr.hor ? q.cx : q.cy]); if (sd > 0) pos++; else neg++; } b.polSign = pos >= neg ? 1 : -1;
      const main = bs.length ? bs.slice().sort((p, q) => dist(p.x, p.y, W / 2, H / 2) - dist(q.x, q.y, W / 2, H / 2))[0] : { x: rvr.hor ? W / 2 : rvr.rv[H >> 1], y: rvr.hor ? rvr.rv[W >> 1] : H / 2 };
      const put = (sgn, ds) => { for (const d of ds) { const u = rvr.hor ? main.x : main.y, v = rvr.rv[clamp(Math.round(u), 0, rvr.rv.length - 1)] + sgn * d; const q = Nav.nearestFree(g, Math.round(rvr.hor ? u : v), Math.round(rvr.hor ? v : u), 6); if (q && Bridge.sideOf(b, q[0], q[1]) === (sgn === b.polSign ? 'pol' : 'rev')) return { tx: q[0], ty: q[1] }; } return null; };
      const ps = put(b.polSign, [30, 24, 18, 40]), rs = put(-b.polSign, [40, 32, 24, 18, 12, 8]); if (ps) g.fac.pol.spawns = [ps]; if (rs) g.fac.rev.spawns = [rs]; B.x = main.x; B.y = main.y; }
    else { const x = (sp0.tx + rp0.tx) / 2, y = (sp0.ty + rp0.ty) / 2, L = dist(sp0.tx, sp0.ty, rp0.tx, rp0.ty) || 1; b = { x, y, ax: (sp0.tx - rp0.tx) / L, ay: (sp0.ty - rp0.ty) / L }; B.x = x; B.y = y; }
    g.bridge = b; for (const q of g.sectors) q._side = null; return B; },
  side(g, q) { if (q._side) return q._side; if (!g.bridge) return null; const nf = Nav.nearestFree(g, q.cx, q.cy, 6) || [q.cx, q.cy]; return (q._side = Bridge.sideOf(g.bridge, nf[0], nf[1])); },
};
const Campaign = {
  progress() { return Store.get('campaign', { done: [] }); },
  complete(id) { const p = Campaign.progress(); if (!p.done.includes(id)) p.done.push(id); Store.set('campaign', p); },
  unlocked(id) { const M = MISSIONS[id]; if (id === 'tut' || M.order === 1 || M.chain === 'e') return true; const ch = q => q.chain || q.fac; const prev = Object.keys(MISSIONS).find(k => ch(MISSIONS[k]) === ch(M) && MISSIONS[k].order === M.order - 1); return Campaign.progress().done.includes(prev); },
  // continuidad: la siguiente misión de la misma facción hereda parte de la opinión, del material y hasta dos grupos veteranos
  carry(g) { const f = g.cfg.faction, nx = Campaign.next(g.cfg.mission); if (!nx || g.cfg.mission === 'tut' || MISSIONS[g.cfg.mission].chain === 'e') return;
    Store.set('campCarry', { fac: f, next: nx, op: g.opinion, m: Math.floor(g.fac[f].res.m), vets: Math.min(2, groupsOf(g, f).filter(q => q.morale >= 50 && !UNIT_TYPES[q.type].builder).length) }); },
  applyCarry(g) { const cfg = g.cfg; if (!cfg.mission || cfg.mission === 'tut') return; const c = cfg._carry !== undefined ? cfg._carry : Store.get('campCarry', null); g.cfg0._carry = c; if (!c || c.next !== cfg.mission || c.fac !== cfg.faction) return;
    g.opinion = clamp(OPINION.start + (c.op - OPINION.start) * 0.5, 0, 100); const bonus = Math.min(50, Math.round(c.m * 0.5)); g.fac[cfg.faction].res.m += bonus;
    const vets = groupsOf(g, cfg.faction).filter(q => !UNIT_TYPES[q.type].builder).slice(0, c.vets); for (const q of vets) { q.vet = true; q.morale = 100; q.cohesion = 1; }
    Sim.note(g, 'Continuidad de campaña: opinión ' + Math.round(g.opinion) + ', +' + bonus + ' material' + (vets.length ? ', ' + vets.length + (vets.length > 1 ? ' grupos veteranos (★)' : ' grupo veterano (★)') : ''), 'good', cfg.faction); },
  next(id) { const M = MISSIONS[id]; if (id === 'tut') return 'r1'; const ch = q => q.chain || q.fac; return Object.keys(MISSIONS).find(k => ch(MISSIONS[k]) === ch(M) && MISSIONS[k].order === M.order + 1) || null; }
};

