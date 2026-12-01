// =====================================================================
// GUARDADO (con versión de formato y validación)
// =====================================================================
const Saves = {
  serialize(g) {
    const vmId = g.cfg.mapId;
    return {
      format: 'revuelta-save', version: SAVE_VERSION, date: new Date().toISOString(), cfg: g.cfg,
      map: { id: vmId, name: g.md.vmap.name, vm: vmId === 'ficticio' ? null : g.md.vmap },
      s: {
        t: g.t, tick: g.tick, rng: g.rng.s, nextId: g.nextId, speed: g.speed, vic: g.vic || null,
        fac: Object.fromEntries(['rev', 'pol'].map(f => { const F = g.fac[f]; return [f, { res: F.res, alert: F.alert, queue: F.queue, stats: F.stats, relevoT: F.relevoT, aiOff: !!F.aiOff, droneCD: F.droneCD || 0, spawnRot: F.spawnRot || 0, rally: F.rally || null, hidden: F.hidden || [] }]; })),
        sectors: g.sectors.map(s => [s.owner, Math.round(s.p * 10) / 10, s.locked ? 1 : 0]), barrios: g.barrios.map(b => b.unlocked ? 1 : 0),
        groups: g.groups.filter(gr => !gr.dead).map(gr => ({ mass: gr.mass || 0, sit: !!gr.sit, born: gr.born, id: gr.id, fac: gr.fac, type: gr.type, orders: gr.orders, morale: gr.morale, cohesion: gr.cohesion, fatigue: gr.fatigue, form: gr.form, stance: gr.stance, face: gr.face, head: gr.head, ax: gr.ax, ay: gr.ay, formW: gr.formW, travelForm: gr.travelForm || null, abilityCD: gr.abilityCD, ability2CD: gr.ability2CD || 0, abilityT: gr.abilityT, anchor: gr.anchor, hot: gr.hot, recruitT: gr.recruitT, lowT: gr.lowT, combatT: gr.combatT, autoAbil: !!gr.autoAbil, noRet: !!gr.noRet, cordonT: gr.cordonT || 0, detain: !!gr.detain, detainT: gr.detainT || 0, vet: !!gr.vet, plan: gr.plan || null, maxN: gr.maxN || null })),
        members: g.members.filter(m => !m.dead && !m.down).map(m => [m.id, m.g.id, Math.round(m.x * 10) / 10, Math.round(m.y * 10) / 10, Math.round(m.hp * 10) / 10, Math.round(m.st), m.dir, m.var, m.casual ? 1 : 0]),
        structs: g.structs.map(s => { const o = { id: s.id, fac: s.fac, type: s.type, x: s.x, y: s.y, w: s.w, h: s.h, rot: s.rot, hp: s.hp, maxhp: s.maxhp, prog: s.prog, built: s.built, seen: s.seen, paid: s.paid };
          if (s.line) Object.assign(o, { line: true, cells: s.cells, chp: s.chp.map(v => Math.round(v * 10) / 10), cbrk: s.cbrk, cmax: s.cmax, ax: s.ax, ay: s.ay, bx: s.bx, by: s.by, nx: s.nx, ny: s.ny, time: s.time }); return o; }),
        props: g.props.map(p => [p.id, Math.round(p.hp), p.state, p.dis || 0, p.x, p.y, p.loot == null ? -1 : p.loot, p.looted || 0]),
        debris: g.debris, decals: g.decals, fires: g.fires, clouds: g.clouds,
        tutorial: g.tutorial ? { step: g.tutorial.step, flags: g.tutorial.flags, done: g.tutorial.done, t9: g.tutorial.t9 || 0, entered: !!g.tutorial.entered } : null,
        phase: g.phase || null, press: g.press || null, chars: g.chars || null, deleg: g.deleg || null, pulso: g.pulso || null, dil: g.dil || null, balc: g.balc || null, clockStart: g.clockStart, h: g.h || null, rumor: g.rumor || null, npcs: (g.npcs || []).map(n => ({ id: n.id, k: n.k, x: n.x, y: n.y, dir: n.dir, var: n.var })), medicSaved: g.medicSaved || 0, jLast: g.jLast == null ? null : g.jLast, esc: g.esc || null, city: g.city || null, opinion: g.opinion, detained: g.detained || 0, hot2: g.hot2 || null, hotWins: g.hotWins || null, opLog: g.opLog || null, returns: g.returns || [], drone: g.drone || null, night: g.night || 0, tl: g.tl || null, hs: g.hs || null, weather: g.weather || null, drops: g.drops || [], ground: g.ground || [],
        locs: (g.locs || []).map(L => ({ kind: L.kind, st: L.st, want: L.want || null, prog: L.prog, ev: L.ev || 0, pk: L.pk || 0, re: L.re || 0, task: L.task || null, press: L.press || 0, strike: !!L.strike, lockT: L.lockT || 0, writT: L.writT || 0, writNote: !!L.writNote })), strikeT: g.strikeT || 0, arr: g.arr || null, hurt: g.hurt || null, jev: g.jev || null, blackoutT: g.blackoutT || 0, matchT: g.matchT || 0,
      }
    };
  },
  validate(o) {
    const fail = m => { throw new Error('Guardado no válido: ' + m); };
    if (!o || typeof o !== 'object') fail('no es un objeto');
    if (o.format !== 'revuelta-save') fail('formato desconocido');
    if (!Number.isInteger(o.version) || o.version < 1) fail('versión ausente');
    if (o.version > SAVE_VERSION) fail('creado con una versión más reciente del juego (' + o.version + ')');
    if (o.version < 3) fail('versión antigua (' + o.version + ') no compatible con esta (' + SAVE_VERSION + ')');
    const c = o.cfg; if (!c || !['rev', 'pol'].includes(c.faction) || !Number.isFinite(c.seed) || typeof c.mapId !== 'string' || !DIFFICULTY[c.diff]) fail('configuración incompleta');
    if (c.mission && !MISSIONS[c.mission]) fail('misión desconocida');
    const s = o.s; if (!s || !Number.isFinite(s.t) || !Array.isArray(s.groups) || !Array.isArray(s.members) || !Array.isArray(s.structs) || !Array.isArray(s.sectors)) fail('estado incompleto');
    const gids = new Set();
    for (const gr of s.groups) { if (!UNIT_TYPES[gr.type] || !['rev', 'pol'].includes(gr.fac) || !Number.isFinite(gr.morale)) fail('grupo dañado'); gids.add(gr.id); }
    for (const m of s.members) { if (!Array.isArray(m) || m.length < 8 || !gids.has(m[1]) || !m.slice(2, 6).every(Number.isFinite)) fail('personaje dañado'); }
    for (const st of s.structs) { if (!STRUCT_TYPES[st.type] || !Number.isFinite(st.x) || !Number.isFinite(st.hp)) fail('estructura dañada'); if (st.line && (!Array.isArray(st.cells) || !Array.isArray(st.chp) || !Array.isArray(st.cbrk) || st.cells.length !== st.chp.length)) fail('barrera dañada'); }
    if (c.mapId !== 'ficticio' && !MapLib.getVM(c.mapId)) { if (!o.map || !o.map.vm) fail('el mapa no está disponible'); validateVMap(o.map.vm); }
    return true;
  },
  load(o) {
    Saves.validate(o);
    const c = o.cfg; if (c.mapId === 'ficticio' && o.version < 5) c.mapId = 'ficticio_v1'; // el mapa ficticio cambió en la versión 5
    let vm = MapLib.getVM(c.mapId);
    if (vm && o.map && o.map.vm && !!o.map.vm.privPatio !== !!vm.privPatio) vm = o.map.vm; // se guardó con otra opción de patios
    if (!vm) { const id = MapLib.add(o.map.vm); c.mapId = id; vm = o.map.vm; }
    const g = createGame(c, vm); const s = o.s;
    if (s.sectors.length !== g.sectors.length) throw new Error('Guardado no válido: los sectores no coinciden con el mapa');
    g.t = s.t; g.tick = s.tick; g.rng.s = s.rng; g.nextId = s.nextId; g.speed = s.speed || 1; g.vic = s.vic || {};
    for (const f of ['rev', 'pol']) Object.assign(g.fac[f], s.fac[f]);
    s.sectors.forEach((a, i) => { g.sectors[i].owner = a[0]; g.sectors[i].p = a[1]; g.sectors[i].locked = !!a[2]; });
    s.barrios.forEach((u, i) => { if (g.barrios[i]) g.barrios[i].unlocked = !!u; });
    g.groups = []; g.members = [];
    const byId = new Map();
    for (const q of s.groups) { const gr = makeGroup(g, q.fac, q.type); g.nextId = s.nextId; Object.assign(gr, q); gr.members = []; gr.vis = { rev: false, pol: false }; gr.lastSeen = {}; gr.field = null; byId.set(gr.id, gr); }
    for (const a of s.members) { const gr = byId.get(a[1]); const m = makeMember(g, gr, clamp(a[2], 3, g.md.W * TILE - 3), clamp(a[3], 3, g.md.H * TILE - 3)); m.id = a[0]; m.hp = a[4]; m.st = a[5]; m.dir = a[6] & 7; m.var = a[7]; m.casual = !!a[8]; }
    g.nextId = s.nextId;
    g.structs = s.structs.map(q => Object.assign({ wait: false }, q));
    for (const q of g.structs) if (STRUCT_TYPES[q.type].line && !q.line) Build.fromRect(g, q); // guardados de la versión 3
    const pm = new Map(s.props.map(a => [a[0], a])); for (const p of g.props) { const a = pm.get(p.id); if (a) { p.hp = a[1]; p.state = a[2]; p.dis = a[3]; if (a.length > 4) { p.x = a[4]; p.y = a[5]; if (a[6] >= 0) p.loot = a[6]; p.looted = a[7]; } } }
    g.debris = s.debris || []; g.decals = s.decals || []; g.fires = s.fires || []; g.clouds = s.clouds || [];
    if (s.tutorial && g.tutorial) Object.assign(g.tutorial, s.tutorial);
    if (s.h) g.h = s.h; if (s.clockStart != null) g.clockStart = s.clockStart;
    if (s.rumor !== undefined) g.rumor = s.rumor; if (s.press !== undefined) g.press = s.press; if (s.chars !== undefined) g.chars = s.chars; if (s.deleg !== undefined) g.deleg = s.deleg; if (s.pulso !== undefined) g.pulso = s.pulso; if (s.dil !== undefined) g.dil = s.dil; if (s.balc !== undefined) g.balc = s.balc;
    if (s.city) g.city = s.city; if (s.esc) g.esc = s.esc; if (s.npcs) g.npcs = s.npcs.filter(n => NPC_T[n.k]).map(n => Object.assign({ tx: null, ty: null, phase: 0 }, n)); g.medicSaved = s.medicSaved || 0; if (s.jLast != null) g.jLast = s.jLast;
    if (s.opinion != null) g.opinion = s.opinion; g.detained = s.detained || 0; if (s.hot2) g.hot2 = s.hot2; if (s.hotWins) g.hotWins = s.hotWins; g.opLog = s.opLog || {};
    if (s.phase) g.phase = s.phase; if (s.weather) g.weather = s.weather; g.drops = s.drops || []; g.ground = s.ground || []; g.returns = s.returns || []; g.drone = s.drone || null; g.night = s.night || 0; if (s.tl) g.tl = s.tl;
    if (s.hs) { g.hs = s.hs; g.hs.stage = 'cover'; g.hs.idx = 0; g.hotBy = { rev: {}, pol: {} }; }
    if (s.locs && g.locs && s.locs.length === g.locs.length) s.locs.forEach((o, i) => Object.assign(g.locs[i], o)); else if (!s.locs && g.locs && g.locs.length) Sim.note(g, 'Partida guardada antes de que existieran los edificios: empiezan en su estado inicial', 'info'); if (s.arr) g.arr = s.arr; if (s.hurt) g.hurt = s.hurt; g.strikeT = s.strikeT || 0; g.jev = s.jev || null; g.blackoutT = s.blackoutT || 0; g.matchT = s.matchT || 0; Sim.recalcCaps(g);
    Destr.rebuildSlow(g); Nav.rebuild(g);
    for (const gr of g.groups) { Sim.updateGroupCenter(g, gr); if (!gr.anchor) gr.anchor = [gr.x, gr.y]; if (gr.ax == null) { gr.ax = gr.x; gr.ay = gr.y; } Form.layout(g, gr); if (gr.orders.length) Sim.refreshField(g, gr); }
    for (const gr of g.groups) if (gr.hot) { const H = g.hotBy ? g.hotBy[gr.fac] : g.hot; (H[gr.hot] = H[gr.hot] || []).push(gr); }
    if (g.hotBy) g.hot = g.hotBy[g.cfg.faction];
    Sim.recalcCaps(g); Vis.update(g); g.sectorOwnDirty = true; g.sel = []; g.paused = true; g.loaded = true;
    return g;
  },
  slotSave(slot) { const o = Saves.serialize(G); const ok = Store.set('save.' + slot, o); return ok; },
  slotInfo(slot) { const o = Store.get('save.' + slot, null); if (!o) return null; return { date: o.date, mode: o.cfg.mission ? MISSIONS[o.cfg.mission] && MISSIONS[o.cfg.mission].title : 'Modo libre', fac: FACTIONS[o.cfg.faction] && FACTIONS[o.cfg.faction].name, t: o.s && o.s.t, map: o.map && o.map.name }; },
};

