// =====================================================================
// ESTADO DE PARTIDA — creación, sectores, barrios, grupos
// =====================================================================
let G = null; // partida en curso
const MAP_CACHE = new Map(); // id -> md preparado

function getPreparedMap(mapId, vm) {
  const key = mapId + (vm && vm.privPatio ? '|p' : '');
  if (MAP_CACHE.has(key)) return MAP_CACHE.get(key);
  const md = prepareMap(vm); MAP_CACHE.set(key, md); return md;
}

function createGame(cfg, vm) {
  const md = getPreparedMap(cfg.mapId, vm);
  const g = {
    cfg: JSON.parse(JSON.stringify(cfg)), cfg0: JSON.parse(JSON.stringify(cfg)), md, rng: new RNG(cfg.seed), t: 0, tick: 0, paused: false, speed: 1,
    groups: [], members: [], leavers: [], structs: [], projectiles: [], clouds: [], fires: [], debris: [], decals: [], particles: [],
    nextId: 1, sectors: [], barrios: [], fac: {}, notes: [], over: null, events: [], navVersion: 0,
    objectives: [], mission: null, stats: { t0: Date.now() }, tutorial: null, sel: [], hot: {},
  };
  G = g;
  const pr = placeProps(md, new RNG(cfg.seed ^ 0x9e3779b9));
  g.props = pr.props; g.trees = pr.trees;
  chooseSpawns(g);
  buildSectors(g);
  buildBarrios(g);
  classifySectors(g);
  for (const f of ['rev', 'pol']) {
    g.fac[f] = { id: f, res: { a: 0, m: 0 }, spawns: g._spawns[f], ai: !!cfg.spect || (f !== cfg.faction && cfg.players !== 2), alert: 1, queue: [], deficit: false,
      stats: { recruited: 0, lost: 0, dispersed: 0, built: 0, destroyed: 0, incorporated: 0, groupsLost: 0 },
      vis: null, aiState: { t: 0, tasks: {} }, relevoT: 90 };
  }
  delete g._spawns;
  Nav.rebuild(g);
  Vis.init(g);
  // configuración inicial (misión o modo libre)
  const setup = cfg.scn ? Scenario.setup : cfg.mission ? MISSIONS[cfg.mission].setup : cfg.surv ? Survival.setup : freeSetup;
  g.fac.pol.aiState.pers = new RNG(cfg.seed ^ 0xc0ffee).pick(Object.keys(PERSONAS)); g.fac.rev.aiState.asm = new RNG(cfg.seed ^ 0xa55e).pick(Object.keys(ASSEMBLIES));
  g.opinion = Cx.on(g, 'opinion') ? OPINION.start : null; g.detained = 0; Hot.init(g); City.init(g); Protocol.init(g);
  setup(g);
  Locs.setup(g); Sim.recalcCaps(g);
  Npc.init(g); Rumor.init(g); Arrive.init(g); Press.init(g); Dem.init(g); Chars.init(g); Deleg.init(g); Pulso.init(g); Dil.init(g); Balc.init(g);
  if (g.deleg && g.objectives && !cfg.mission) g.objectives.push({ fac: 'pol', text: gg => gg.deleg.cur ? 'Delegación del Gobierno: ' + Deleg.text(gg) : 'Delegación del Gobierno: directrices cumplidas ' + gg.deleg.ok + ' · desautorizaciones ' + gg.deleg.ko });
  if (g.arr && g.objectives && !g.cfg.spect) g.objectives.unshift({ fac: 'all', text: gg => Info.text(gg) });
  if (g.objectives && cfg.mode !== 'demo' && g.opinion != null) g.objectives.push({ fac: 'all', text: gg => 'Opinión pública: ' + Math.round(gg.opinion) + ' (' + Opinion.label(gg) + ')' });
  if (Hot.on(g) && g.objectives) g.objectives.push({ fac: 'all', text: gg => Hot.objText(gg) || (Jornada.focus(gg) ? 'Puntos calientes: esperan a que termine el desalojo' : 'Puntos calientes: el próximo aparece en ' + fmtTime(Math.max(0, gg.hot2.next - gg.t))) });
  if (cfg.mission && cfg.mission !== 'tut') for (const f of ['rev', 'pol']) g.fac[f].res.m = Math.max(g.fac[f].res.m, START_MAT); // misiones: material para barricadas desde el principio
  CityCamp.apply(g); Campaign.applyCarry(g); // después del material mínimo, para que el sobrante heredado sume
  Phase.init(g); Timeline.init(g); HotSeat.init(g); Weather.init(g); if (cfg.scn) Scenario.post(g); Quick.apply(g);
  if (g.fac.pol.ai && cfg.mode !== 'demo' && cfg.faction === 'rev' && cfg.mission !== 'tut') { const Pz = PERSONAS[g.fac.pol.aiState.pers];
    g.objectives.push({ fac: 'rev', text: () => 'Informe: el comisario al mando es ' + Pz.name + ' — ' + Pz.desc });
    Sim.note(g, 'Informe: el comisario al mando es ' + Pz.name + ' (' + Pz.desc + ')', 'info', 'rev'); }
  if (g.fac.rev.ai && cfg.mode !== 'demo' && cfg.faction === 'pol' && !cfg.mission) { const Az = ASSEMBLIES[g.fac.rev.aiState.asm];
    g.objectives.push({ fac: 'pol', text: () => 'Informe: la asamblea que convoca es ' + Az.name + ' — ' + Az.desc });
    Sim.note(g, 'Informe: la asamblea que convoca es ' + Az.name + ' (' + Az.desc + ')', 'info', 'pol'); }
  const DB = DIFFICULTY[cfg.diff]; if (DB && DB.bonus && cfg.mode !== 'demo' && cfg.players !== 2) { const PF = g.fac[cfg.faction]; PF.res.a = Math.round(PF.res.a * DB.bonus); PF.res.m = Math.round(PF.res.m * DB.bonus); }
  Sim.recalcCaps(g);
  Vis.update(g);
  return g;
}

const MARCH = { n: 200, cap: 400 }; // gran marcha inicial (con la masa)
const capOf = gr => gr.maxN || UNIT_TYPES[gr.type].maxMembers; // tope de personas del grupo (contando la masa)
// MASA: en los grupos de manifestantes solo se simula una a una la gente de delante (hasta MASS.sim); el resto es una masa
// que cuenta para la presencia, se dibuja como un gentío y va pasando adelante cuando cae alguien
const MASS = { types: ['manif'], sim: 26, pres: 0.7, step: 0.6, draw: 320 };
const tot = gr => gr.alive + (gr.mass || 0);
const Mass = {
  on(type) { return MASS.types.includes(type); },
  people(g, f) { let n = 0; for (const gr of g.groups) if (!gr.dead && gr.fac === f) n += tot(gr); return n; },
  room(g, f) { return Math.max(0, (g.cfg.crowdMax || Math.round((g.cfg.unitLimit || 1200) * CROWD_K)) - Mass.people(g, f)); },
  // añade gente a un grupo: delante si hay hueco simulado (y no se pasa del límite de rendimiento), si no a la masa
  add(g, gr, n, casual) { let k = 0; n = Math.min(n, capOf(gr) - tot(gr), Mass.room(g, gr.fac)); if (n <= 0) return 0;
    while (k < n && gr.alive < MASS.sim && factionMembers(g, gr.fac) < factionLimit(g)) { const a = g.rng.next() * Math.PI * 2; let x = gr.x - Math.cos(gr.head) * 14 + Math.cos(a) * 8, y = gr.y - Math.sin(gr.head) * 14 + Math.sin(a) * 8;
      if (Nav.blockedPx(g, x, y)) { x = gr.x; y = gr.y; } const m = makeMember(g, gr, x, y); m.casual = casual == null ? g.rng.next() < 0.6 : casual; gr.alive++; k++; }
    gr.mass = (gr.mass || 0) + (n - k); return n; },
  // cada pocos ticks: la masa pasa adelante cuando cae gente de la primera línea
  tick(g, gr, dt) { if (!gr.mass || gr.alive >= MASS.sim || factionMembers(g, gr.fac) >= factionLimit(g)) return; gr.massStep = (gr.massStep || 0) + dt; if (gr.massStep < MASS.step) return; gr.massStep = 0;
    const a = g.rng.next() * Math.PI * 2; let x = gr.ax - Math.cos(gr.head) * 16 + Math.cos(a) * 6, y = gr.ay - Math.sin(gr.head) * 16 + Math.sin(a) * 6; if (Nav.blockedPx(g, x, y)) { x = gr.x; y = gr.y; }
    const m = makeMember(g, gr, x, y); m.casual = g.rng.next() < 0.5; gr.mass--; Form.layout(g, gr); },
  // presencia de la masa en el corazón de un sector, un punto caliente o una puerta
  presAt(g, f, x, y, r) { let n = 0; for (const gr of g.groups) if (!gr.dead && gr.fac === f && gr.mass && dist2(gr.x, gr.y, x, y) < r * r) n += gr.mass; return n; },
  // el gentío: cabezas detrás del grupo, en un área que crece con la masa
  // ancho de la calle (en casillas) a la altura del grupo, de lado a lado de su marcha
  width(g, x, y, head) { const px = -Math.sin(head), py = Math.cos(head); let n = 1; for (const sg of [1, -1]) for (let k = 1; k <= 14; k++) { if (Nav.blockedPx(g, x + px * k * TILE * sg, y + py * k * TILE * sg)) break; n++; } return n; },
  // huella de la masa: un rectángulo detrás del grupo que se estrecha y se alarga en calles estrechas
  fp(g, gr) { const n = gr.mass || 0; if (!n) { gr.fp = null; return; } const ax = gr.ax != null ? gr.ax : gr.x, ay = gr.ay != null ? gr.ay : gr.y;
    if (gr.wdt == null || g.t - (gr.wdtT || -9) > 1) { gr.wdt = Mass.width(g, ax, ay, gr.head); gr.wdtT = g.t; }
    const w = Math.max(12, Math.min(Math.min(110, Math.sqrt(n) * 4.6), gr.wdt * TILE - 4)), d = Math.min(260, Math.max(10, n * 8 / w));
    gr.fp = { ax, ay, c: Math.cos(gr.head), s: Math.sin(gr.head), w, d }; },
  inside(F, x, y) { const dx = x - F.ax, dy = y - F.ay, u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c; return u < -3 && u > -10 - F.d && Math.abs(v) < F.w / 2 ? [u, v] : null; },
  // un rival que se mete en la masa queda frenado y empujado hacia fuera; si son muchos, la gente se aprieta
  press(g, m, dt) { const L = g.massFp; if (!L || !L.length) return 1; let k = 1;
    for (const gr of L) { if (gr.fac === m.fac || gr.dead) continue; const q = Mass.inside(gr.fp, m.x, m.y); if (!q) continue; const F = gr.fp, dens = Math.min(1, (gr.mass || 0) / (F.w * F.d / 40));
      const cu = -10 - F.d / 2, ou = q[0] - cu, ov = q[1], L2 = Math.hypot(ou, ov) || 1; const ex = (ou / L2) * F.c - (ov / L2) * F.s, ey = (ou / L2) * F.s + (ov / L2) * F.c;
      const charge = m.g && m.g.type === 'movil' && m.g.abilityT > 0; m.kx += ex * (charge ? 20 : 60) * dens * dt * 10; m.ky += ey * (charge ? 20 : 60) * dens * dt * 10;
      k = Math.min(k, charge ? 0.7 : 0.35 + 0.4 * (1 - dens)); gr.pressN = (gr.pressN || 0) + 1; }
    return k; },
  draw(b, g, gr, inView) { const n = Math.min(gr.mass || 0, Math.round(MASS.draw * (Mass.drawK || 1))); if (!n || !gr.fp || !inView(gr.x, gr.y, 80 + gr.fp.d)) return;
    const F = gr.fp, c = F.c, s = F.s, w = F.w, d = F.d, ax = F.ax, ay = F.ay;
    // posiciones en coordenadas del grupo, guardadas mientras la huella no cambie mucho; se dibuja por colores (pocos cambios de estado)
    let C = gr._crowd; if (!C || C.n !== n || Math.abs(C.w - w) > 3 || Math.abs(C.d - d) > 6) { const R = mulberry32(gr.id * 7919), pts = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) { const u = -8 - R() * d; pts[k * 2] = u; pts[k * 2 + 1] = (R() - 0.5) * w * (0.75 + 0.25 * Math.min(1, -u / d * 2)); } gr._crowd = C = { n, w, d, pts, xy: new Int16Array(n * 2), ok: new Uint8Array(n) }; }
    const W = g.md.W, H = g.md.H, xy = C.xy, ok = C.ok, bob = !g.paused && gr.orders.length ? ((performance.now() / 260) | 0) & 1 : 0;
    for (let k = 0; k < n; k++) { const u = C.pts[k * 2], v = C.pts[k * 2 + 1], x = Math.round(ax + u * c - v * s), y = Math.round(ay + u * s + v * c), tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      xy[k * 2] = x; xy[k * 2 + 1] = y; ok[k] = tx >= 0 && ty >= 0 && tx < W && ty < H && !g.nav[ty * W + tx] && g.md.terr[ty * W + tx] !== T_BUILD ? 1 : 0; }
    b.fillStyle = 'rgba(0,0,0,0.22)'; b.beginPath(); for (let k = 0; k < n; k++) if (ok[k]) b.rect(xy[k * 2] - 1, xy[k * 2 + 1] + 1, 3, 1); b.fill();
    const cl = CLOTH, sk = PAL_SKIN;
    for (let q = 0; q < cl.length; q++) { b.fillStyle = cl[q]; b.beginPath(); for (let k = 0; k < n; k++) if (ok[k] && (k * 7 + gr.id) % cl.length === q) { const o = (k & 1) ? bob : 1 - bob; b.rect(xy[k * 2] - 1, xy[k * 2 + 1] - 2 - (gr.orders.length ? o : 0), 3, 3); } b.fill(); }
    for (let q = 0; q < sk.length; q++) { b.fillStyle = sk[q]; b.beginPath(); for (let k = 0; k < n; k++) if (ok[k] && (k * 3) % sk.length === q) { const o = (k & 1) ? bob : 1 - bob; b.rect(xy[k * 2], xy[k * 2 + 1] - 4 - (gr.orders.length ? o : 0), 2, 2); } b.fill(); }
    if (gr.fac === 'rev' && n >= 40 && (gr.combatT || 0) <= 0) { const t = '+' + gr.mass; drawTiny(b, t, Math.round(ax - c * (d * 0.5 + 8) - tinyWidth(t) / 2), Math.round(ay - s * (d * 0.5 + 8) - 2), '#f3eef7', '#000'); } },
};
const CROWD_K = 3; // personas por bando, contando la masa = límite de personajes × 3 (3.600 con el límite recomendado)
function freeSetup(g) {
  const sr = { bajo: [60, 60], medio: [120, 100], alto: [220, 150] }[g.cfg.startRes || 'medio']; // material inicial suficiente para construir desde el principio
  g.fac.rev.res = { a: sr[0], m: sr[1] }; g.fac.pol.res = { a: sr[0] + 30, m: sr[1] };
  ownNear(g, 'rev', 1); ownNear(g, 'pol', 1);
  // la revuelta del jugador sale como una gran marcha que él reparte por zonas; si la lleva la IA, en dos grupos como siempre
  const march = g.cfg.mode !== 'demo' && (g.cfg.faction === 'rev' || g.cfg.players === 2) && !g.cfg.bench;
  const rg = spreadSpawn(g, 'rev', march ? [['manif', MARCH.n], 'bloc', 'const', 'anim'] : ['manif', 'manif', 'bloc', 'const', 'anim']); spreadSpawn(g, 'pol', ['agentes', 'agentes', 'logistica']); // grupos separados al empezar
  if (march) { rg[0].maxN = MARCH.cap; Sim.note(g, 'La manifestación sale unida: divídela (' + Settings.keyName(Settings.v.keys.split) + ' o el botón Dividir) para repartirla por zonas', 'info', 'rev'); }
  g.objectives = victoryObjectives(g);
  if (g.cfg.barrios === 'todos') allOpen(g); /* también desbloquea los sectores, no solo los barrios */
}

// --------------------------------------------------------------------- puntos de aparición
function chooseSpawns(g) {
  const md = g.md, W = md.W, H = md.H, R = new RNG(g.cfg.seed ^ 0x7777);
  const walk = (x, y) => x >= 0 && y >= 0 && x < W && y < H && walkTerr(md.terr[y * W + x]) && !md.closed[y * W + x];
  const side = g.cfg.revSide != null ? g.cfg.revSide : R.int(0, 3); // 0 O,1 E,2 N,3 S
  const mx = side === 0 ? W * 0.13 : side === 1 ? W * 0.87 : W * 0.5, my = side === 2 ? H * 0.15 : side === 3 ? H * 0.85 : H * 0.5;
  let best = null, bd = Infinity;
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    if (!walk(x, y)) continue; const t = md.terr[y * W + x];
    // preferir plaza/zona peatonal con espacio libre alrededor
    let open = 0; for (let k = -2; k <= 2; k++) { if (walk(x + k, y)) open++; if (walk(x, y + k)) open++; }
    const d = dist(x, y, mx, my) - (t === T_PLAZA ? 14 : t === T_FOOT ? 6 : 0) - open * 1.5 + R.next() * 3;
    if (d < bd) { bd = d; best = [x, y]; }
  }
  if (!best) throw new Error('El mapa no tiene zonas transitables');
  // distancias geodésicas desde la revuelta
  const D = geodesic(md, [best[1] * W + best[0]]);
  let maxD = 0; for (let i = 0; i < D.length; i++) if (D[i] !== UNREACH && D[i] > maxD) maxD = D[i];
  const border = [];
  for (let x = 0; x < W; x++) { border.push([x, 0]); border.push([x, H - 1]); } for (let y = 1; y < H - 1; y++) { border.push([0, y]); border.push([W - 1, y]); }
  const cand = border.filter(([x, y]) => walk(x, y) && D[y * W + x] !== UNREACH);
  const roadC = cand.filter(([x, y]) => md.terr[y * W + x] === T_ROAD);
  const pool = (roadC.length >= 3 ? roadC : cand);
  const score = ([x, y]) => { const d = D[y * W + x] / maxD; return -Math.abs(d - 0.55); };
  pool.sort((a, b) => score(b) - score(a));
  const pol = [];
  for (const c of pool) { if (pol.length >= 2) break; if (pol.every(p => dist(p[0], p[1], c[0], c[1]) > 40)) pol.push(c); }
  if (!pol.length) { // sin borde transitable: el punto más lejano
    let fi = 0; for (let i = 0; i < D.length; i++) if (D[i] !== UNREACH && D[i] > D[fi] || D[fi] === UNREACH) fi = i; pol.push([fi % W, (fi / W) | 0]);
  }
  // meter el punto de aparición policial 2 casillas hacia dentro del mapa
  const inward = ([x, y]) => { const nx = clamp(x + (x === 0 ? 2 : x === W - 1 ? -2 : 0), 0, W - 1), ny = clamp(y + (y === 0 ? 2 : y === H - 1 ? -2 : 0), 0, H - 1); return walk(nx, ny) ? [nx, ny] : [x, y]; };
  g._spawns = { rev: [{ tx: best[0], ty: best[1] }], pol: pol.map(p => { const q = inward(p); return { tx: q[0], ty: q[1] }; }) };
  g.revDist = D;
}
function geodesic(md, sources) {
  const W = md.W, N = W * md.H; const f = new Uint16Array(N).fill(UNREACH); const q = new Int32Array(N); let h = 0, t = 0;
  for (const s of sources) { f[s] = 0; q[t++] = s; }
  const ok = j => walkTerr(md.terr[j]) && !md.closed[j];
  while (h < t) { const i = q[h++]; const d = f[i] + 1; const x = i % W;
    if (x > 0 && f[i - 1] === UNREACH && ok(i - 1)) { f[i - 1] = d; q[t++] = i - 1; }
    if (x < W - 1 && f[i + 1] === UNREACH && ok(i + 1)) { f[i + 1] = d; q[t++] = i + 1; }
    if (i >= W && f[i - W] === UNREACH && ok(i - W)) { f[i - W] = d; q[t++] = i - W; }
    if (i < N - W && f[i + W] === UNREACH && ok(i + W)) { f[i + W] = d; q[t++] = i + W; } }
  return f;
}

// --------------------------------------------------------------------- sectores
function buildSectors(g) {
  const md = g.md, W = md.W, H = md.H, N = W * H; const R = new RNG(g.cfg.seed ^ 0x5ec7);
  const walk = i => walkTerr(md.terr[i]) && !md.closed[i];
  const all = []; let plazaX = 0, plazaY = 0, plazaN = 0;
  for (let i = 0; i < N; i++) if (walk(i)) { all.push(i); if (md.terr[i] === T_PLAZA) { plazaX += i % W; plazaY += (i / W) | 0; plazaN++; } }
  const nS = clamp(Math.round(all.length / 2100), 8, 15);
  const cand = []; for (let k = 0; k < 3000; k++) cand.push(all[(R.next() * all.length) | 0]);
  const seeds = [];
  const first = plazaN ? [plazaX / plazaN, plazaY / plazaN] : [W / 2, H / 2];
  let bi = cand[0], bd = Infinity; for (const c of cand) { const d = dist(c % W, (c / W) | 0, first[0], first[1]) - (md.terr[c] === T_PLAZA ? 10 : 0); if (d < bd) { bd = d; bi = c; } }
  seeds.push(bi);
  while (seeds.length < nS) {
    let best = -1, bs = -1;
    for (const c of cand) { const x = c % W, y = (c / W) | 0; let mn = Infinity;
      for (const s of seeds) mn = Math.min(mn, dist(x, y, s % W, (s / W) | 0));
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y); const sc = mn + (md.terr[c] === T_PLAZA ? 6 : 0) - (edge < 8 ? 10 : 0);
      if (sc > bs) { bs = sc; best = c; } }
    seeds.push(best);
  }
  // reparto geodésico
  const sid = new Int8Array(N).fill(-1); const q = new Int32Array(N); let h = 0, t = 0;
  seeds.forEach((s, k) => { sid[s] = k; q[t++] = s; });
  while (h < t) { const i = q[h++]; const x = i % W; const s = sid[i];
    const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1];
    for (const j of nb) if (j >= 0 && sid[j] < 0 && walk(j)) { sid[j] = s; q[t++] = j; } }
  g.sid = sid;
  const sectors = seeds.map((s, k) => ({ id: k, cx: s % W, cy: (s / W) | 0, tiles: 0, owner: null, p: 0, contested: false, locked: false, barrio: 0,
    name: '', bonus: 'apoyo', nb: new Set(), pres: { rev: 0, pol: 0 }, sx: 0, sy: 0, minX: W, minY: H, maxX: 0, maxY: 0, holdT: 0 }));
  const nameCount = sectors.map(() => new Map());
  for (let i = 0; i < N; i++) { const s = sid[i]; if (s < 0) continue; const S = sectors[s]; S.tiles++; const x = i % W, y = (i / W) | 0;
    S.sx += x; S.sy += y; if (x < S.minX) S.minX = x; if (y < S.minY) S.minY = y; if (x > S.maxX) S.maxX = x; if (y > S.maxY) S.maxY = y;
    const rn = md.roadName[i]; if (rn >= 0) nameCount[s].set(rn, (nameCount[s].get(rn) || 0) + 1);
    if (x < W - 1 && sid[i + 1] >= 0 && sid[i + 1] !== s) { S.nb.add(sid[i + 1]); sectors[sid[i + 1]].nb.add(s); }
    if (y < H - 1 && sid[i + W] >= 0 && sid[i + W] !== s) { S.nb.add(sid[i + W]); sectors[sid[i + W]].nb.add(s); } }
  const used = new Map();
  for (const S of sectors) {
    let nm = null;
    for (const L of md.labels) { const i = Math.floor(L.y) * W + Math.floor(L.x); if (i >= 0 && i < N && sid[i] === S.id) { nm = L.text; break; } }
    if (!nm) { let bestN = -1, bc = 0; for (const [n, c] of nameCount[S.id]) if (c > bc) { bc = c; bestN = n; } if (bestN >= 0) nm = md.names[bestN]; }
    if (!nm) nm = 'Sector ' + (S.id + 1);
    const c = (used.get(nm) || 0) + 1; used.set(nm, c); S.name = c > 1 ? nm + ' · ' + c : nm;
    S.nb = [...S.nb];
  }
  // bonificaciones
  const kinds = ['apoyo', 'materiales', 'coord', 'apoyo', 'materiales', 'apoyo', 'coord'];
  sectors.forEach((S, k) => S.bonus = k === 0 ? 'clave' : kinds[(k + R.int(0, 6)) % kinds.length]);
  if (sectors.length >= 12) { let bi2 = 1, bm = 0; sectors.forEach((S, k) => { if (k && S.tiles > bm && S.bonus !== 'clave') { bm = S.tiles; bi2 = k; } }); sectors[bi2].bonus = 'clave'; }
  g.sectors = sectors;
}
function sectorAtPx(g, x, y) { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 0 || ty < 0 || tx >= g.md.W || ty >= g.md.H) return null; const s = g.sid[ty * g.md.W + tx]; return s >= 0 ? g.sectors[s] : null; }

function buildBarrios(g) {
  const W = g.md.W; const D = g.revDist;
  const S = g.sectors.slice().sort((a, b) => D[a.cy * W + a.cx] - D[b.cy * W + b.cx]);
  const nB = g.sectors.length >= 9 ? 3 : 2; const per = Math.ceil(S.length / nB);
  g.barrios = [];
  for (let b = 0; b < nB; b++) {
    const list = S.slice(b * per, (b + 1) * per); if (!list.length) continue;
    const counts = new Map(); for (const s of list) { const base = s.name.replace(/ · \d+$/, ''); counts.set(base, (counts.get(base) || 0) + s.tiles); }
    let nm = null, bc = 0; for (const [n, c] of counts) if (c > bc && !/^Sector /.test(n)) { bc = c; nm = n; }
    const B = { id: b, name: 'Barrio ' + (b + 1) + (nm ? ' · entorno de ' + nm : ''), sectors: list.map(s => s.id), unlocked: b === 0 };
    for (const s of list) s.barrio = b;
    g.barrios.push(B);
  }
  for (const s of g.sectors) s.locked = !g.barrios[s.barrio].unlocked;
}
function ownNear(g, f, n) { // asigna a la facción los n sectores más cercanos a su aparición
  const sp = g.fac[f].spawns[0]; const S = g.sectors.slice().sort((a, b) => dist(a.cx, a.cy, sp.tx, sp.ty) - dist(b.cx, b.cy, sp.tx, sp.ty));
  for (let k = 0; k < n && k < S.length; k++) { S[k].owner = f; S[k].p = f === 'rev' ? 100 : -100; }
}

// --------------------------------------------------------------------- grupos y personajes
function newId(g) { return g.nextId++; }
const HEX = (() => { const o = [[0, 0]]; for (let r = 1; r < 6; r++) for (let k = 0; k < 6 * r; k++) { const a = k / (6 * r) * Math.PI * 2 + r * 0.5; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; })();

function makeGroup(g, fac, type) {
  const T = UNIT_TYPES[type];
  const gr = { id: newId(g), fac, type, members: [], orders: [], morale: fac === 'pol' ? 72 : 64, cohesion: 1, fatigue: 0, abilityCD: 0, abilityT: 0,
    x: 0, y: 0, field: null, fieldKey: null, fieldDirty: false, action: 'En espera', combatT: 0, recruitT: 0, lowT: 0, dead: false,
    anchor: null, ax: null, ay: null, face: 0, head: 0, form: null, stance: null, formW: 0, hot: null, vis: { rev: false, pol: false }, lastSeen: {}, born: g.t, hitsT: 0 };
  g.groups.push(gr); return gr;
}
function makeMember(g, gr, x, y) {
  const T = UNIT_TYPES[gr.type];
  const m = { id: newId(g), g: gr, fac: gr.fac, type: gr.type, x, y, vx: 0, vy: 0, kx: 0, ky: 0, hp: T.hp, maxhp: T.hp, st: 100, dir: 2,
    anim: 'idle', animT: 0, atkT: g.rng.range(0, 0.6), target: null, tgtT: g.rng.range(0, 0.3), slot: gr.members.length, sx: x, sy: y,
    var: g.rng.int(0, 7), phase: g.rng.next() * 6, down: 0, stuck: 0, lastX: x, lastY: y, chargeHit: 0 };
  if (gr.fac === 'rev' && CASUAL[gr.type]) m.casual = g.rng.next() < CASUAL[gr.type]; // gente que acompaña
  gr.members.push(m); g.members.push(m); return m;
}
function spawnPoint(g, fac) {
  // prioridad: punto de reunión / puesto de mando terminado más reciente
  const st = g.structs.filter(s => s.fac === fac && s.built && (s.type === 'reunion' || s.type === 'mando'));
  if (st.length) { const s = st[st.length - 1]; return [(s.x + s.w / 2) * TILE, (s.y + s.h + 0.5) * TILE]; }
  { const L = Locs.openOf(g, fac === 'rev' ? 'gazte' : 'comi').filter(q => fac === 'rev' || g.sectors[q.sid].owner === 'pol').pop(); if (L) return [L.x, L.y]; } /* gaztetxe / comisaría */
  const sps = g.fac[fac].spawns; const sp = sps[(g.fac[fac].spawnRot = ((g.fac[fac].spawnRot || 0) + 1)) % sps.length];
  return [(sp.tx + 0.5) * TILE, (sp.ty + 0.5) * TILE];
}
function spawnGroupAt(g, fac, type, pos, count) {
  const T = UNIT_TYPES[type]; const gr = makeGroup(g, fac, type);
  let [px, py] = pos || spawnPoint(g, fac);
  // repartir grupos alrededor del punto para que no aparezcan amontonados
  const kk = g.groups.filter(o => o !== gr && !o.dead && o.fac === fac && dist(o.x, o.y, px, py) < 60).length;
  if (kk) for (let t = 0; t < 12; t++) { const h = HEX[(kk * 5 + t * 3) % HEX.length]; const qx = px + h[0] * 18, qy = py + h[1] * 18; if (!Nav.blockedPx(g, qx, qy) && Nav.los(g, px, py, qx, qy, 'move')) { px = qx; py = qy; break; } }
  const total = count || T.members, n = Mass.on(type) ? Math.min(total, MASS.sim) : total; gr.mass = total - n; let k = 0;
  for (let i = 0; i < HEX.length && k < n; i++) {
    const x = px + HEX[i][0] * 6 + g.rng.range(-1, 1), y = py + HEX[i][1] * 6 + g.rng.range(-1, 1);
    if (Nav.blockedPx(g, x, y)) continue; makeMember(g, gr, x, y); k++;
  }
  while (k < n) { makeMember(g, gr, px, py); k++; }
  Sim.updateGroupCenter(g, gr); gr.anchor = [gr.x, gr.y];
  // formación inicial mirando hacia el acceso rival
  Form.init(gr); const es = g.fac[enemyOf(fac)] && g.fac[enemyOf(fac)].spawns ? g.fac[enemyOf(fac)].spawns[0] : (g._spawns && g._spawns[enemyOf(fac)] && g._spawns[enemyOf(fac)][0]);
  gr.face = gr.head = es ? Math.atan2((es.ty + .5) * TILE - gr.y, (es.tx + .5) * TILE - gr.x) : 0; gr.ax = gr.x; gr.ay = gr.y; Form.layout(g, gr);
  return gr;
}
function factionMembers(g, f) { let n = 0; for (const m of g.members) if (m.fac === f && !m.down) n++; return n; }
function factionLimit(g) { return Math.floor((g.cfg.unitLimit || 500) / 2); }
function groupsOf(g, f) { return g.groups.filter(x => x.fac === f && !x.dead); }
function enemyOf(f) { return f === 'rev' ? 'pol' : 'rev'; }
function sectorsOwned(g, f) { return g.sectors.filter(s => s.owner === f).length; }
// lugares con peso propio: calles estrechas (fáciles de cerrar), plazas abiertas (difíciles de controlar) y edificios institucionales (cuentan doble)
const INST_KIND = { townhall: 'Ayuntamiento', courthouse: 'Juzgados', police: 'Comisaría', university: 'Universidad', college: 'Universidad', government: 'Edificio de gobierno', parliament: 'Parlamento' };
function classifySectors(g) { const md = g.md, W = md.W, H = md.H, N = W * H, walk = i => walkTerr(md.terr[i]) && !md.closed[i];
  // anchura de la calle en cada casilla: tramo transitable horizontal y vertical
  const run = (i, dx, dy) => { let n = 1, x = i % W, y = (i / W) | 0; for (let k = 1; k <= 5; k++) { const xx = x + dx * k, yy = y + dy * k; if (xx < 0 || yy < 0 || xx >= W || yy >= H || !walk(yy * W + xx)) break; n++; } for (let k = 1; k <= 5; k++) { const xx = x - dx * k, yy = y - dy * k; if (xx < 0 || yy < 0 || xx >= W || yy >= H || !walk(yy * W + xx)) break; n++; } return n; };
  const cnt = g.sectors.map(() => [0, 0]);
  for (let i = 0; i < N; i++) { const s = g.sid[i]; if (s < 0 || !walk(i)) continue; cnt[s][0]++; if (Math.min(run(i, 1, 0), run(i, 0, 1)) <= 4) cnt[s][1]++; }
  for (const S of g.sectors) { const [a, n] = cnt[S.id]; S.kind = null; if (a >= 150 && n / a >= 0.72) S.kind = 'estrecho';
    else { let tot = 0, ok = 0; const R = HEART_R; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; const x = S.cx + dx, y = S.cy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; tot++; if (walk(y * W + x)) ok++; }
      if (tot && ok / tot >= 0.85) S.kind = 'plaza'; } }
  // edificios institucionales (de OpenStreetMap); en el mapa ficticio, el edificio mayor fuera de la plaza clave hace de ayuntamiento
  for (const I of md.inst || []) { let nf = null; for (let r = 1; r <= 40 && !nf; r++) for (let dy = -r; dy <= r && !nf; dy++) for (let dx = -r; dx <= r && !nf; dx++) { const x = Math.round(I.x) + dx, y = Math.round(I.y) + dy; if (x >= 0 && y >= 0 && x < W && y < H && g.sid[y * W + x] >= 0) nf = [x, y]; } if (!nf) continue; const S = g.sectors[g.sid[nf[1] * W + nf[0]]]; if (S && !S.inst) S.inst = I.kind + (I.name ? ' · ' + I.name : ''); }
  if (!(md.inst && md.inst.length) && g.cfg.mapId === 'ficticio') { let best = null, bn = 0; for (const S of g.sectors) { if (S.bonus === 'clave') continue; let b = 0; for (let y = S.minY; y <= S.maxY; y++) for (let x = S.minX; x <= S.maxX; x++) if (md.terr[y * W + x] === T_BUILD) b++; if (b > bn) { bn = b; best = S; } } if (best) best.inst = 'Ayuntamiento'; } }
function sectorWeight(s) { return s.bonus === 'clave' || s.inst ? 2 : 1; }
function sectorScore(g, f) { let n = 0; for (const s of g.sectors) if (s.owner === f) n += sectorWeight(s); return n; }
function sectorTotalScore(g) { let n = 0; for (const s of g.sectors) n += sectorWeight(s); return n; }

