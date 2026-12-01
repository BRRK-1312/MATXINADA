// =====================================================================
// REPETICIONES EXACTAS — se guardan la configuración y las órdenes del jugador (tick a tick);
// como la simulación solo usa su propia semilla, al reproducirlas sale la misma partida
// =====================================================================
const Act = { // cambios directos del jugador que no pasan por otras funciones
  set(g, list, prop, val) { for (const q of list) if (q && !q.dead) q[prop] = val; },
  sit(g, list, on) { for (const q of list) { if (!q || q.dead || !(q.type === 'manif' || q.type === 'anim')) continue; q.sit = on; if (on) { q.orders = []; q.field = null; q.ax = q.x; q.ay = q.y; q.face = q.head; q.stance = 'pasiva'; for (const m of q.members) m.target = null; } } },
  rally(g, f, pos) { g.fac[f].rally = pos; },
  locTask(g, L, v) { L.task = v; },
};
const Rec = {
  depth: 0, inSim: 0, fns: {},
  WRAP: [['Orders', 'issue'], ['Orders', 'stop'], ['Build', 'place'], ['Build', 'cancel'], ['Sim', 'recruit'], ['Sim', 'unrecruit'], ['Abil', 'request'], ['Form', 'set'], ['Form', 'setStance'], ['Plan', 'set'],
    ['Dilute', 'go'], ['Dilute', 'back'], ['Groups', 'split'], ['Groups', 'merge'], ['Protocol', 'warn'], ['Protocol', 'raise'], ['Protocol', 'lower'], ['Locs', 'start'], ['Locs', 'cancel'], ['Locs', 'close'],
    ['Locs', 'strike'], ['Locs', 'writ'], ['Drone', 'launch'], ['Cover', 'holdBehind'], ['Act', 'set'], ['Act', 'rally'], ['Act', 'locTask'], ['Arrive', 'convoke'], ['Act', 'sit'], ['Reinf', 'call'], ['Asamblea', 'propose'], ['Dil', 'choose']],
  install() { const OBJ = { Orders, Build, Sim, Abil, Form, Plan, Dilute, Groups, Protocol, Locs, Drone, Cover, Act, Arrive, Reinf, Asamblea, Dil };
    for (const [o, n] of Rec.WRAP) { const obj = OBJ[o], orig = obj[n], key = o + '.' + n;
      obj[n] = function (...args) { if (G && G.net && Net.st && !Net.applying && Rec.depth === 0 && Rec.inSim === 0 && !G.over) { Net.local(key, args); return Net.fake(key); }
        if (G && G.rec && !G.replay && Rec.depth === 0 && Rec.inSim === 0) G.rec.log.push({ k: G.tick, f: key, a: args.map(x => Rec.ser(G, x)) });
        Rec.depth++; try { return orig.apply(this, args); } finally { Rec.depth--; } };
      Rec.fns[key] = obj[n]; }
    const step = Sim.step; Sim.step = function (g) { Rec.inSim++; try { if (g.replay) Rec.apply(g); return step.call(this, g); } finally { Rec.inSim--; } }; },
  ser(g, a) { if (a === g) return { $: 'g' }; if (a == null || typeof a !== 'object') return a; if (Array.isArray(a)) return a.map(x => Rec.ser(g, x));
    if (a.members && a.orders && a.fac) return { $: 'G', id: a.id }; if (g.structs.includes(a)) return { $: 'S', id: a.id }; if (g.locs && g.locs.includes(a)) return { $: 'L', id: a.id }; if (g.props.includes(a)) return { $: 'P', id: a.id };
    const o = {}; for (const k in a) { const v = a[k]; if (typeof v !== 'function') o[k] = Rec.ser(g, v); } return o; },
  de(g, a) { if (a == null || typeof a !== 'object') return a; if (Array.isArray(a)) return a.map(x => Rec.de(g, x));
    if (a.$ === 'g') return g; if (a.$ === 'G') return g.groups.find(q => q.id === a.id) || { id: a.id, dead: true, members: [], orders: [], fac: 'none', type: 'manif' };
    if (a.$ === 'S') return g.structs.find(q => q.id === a.id) || null; if (a.$ === 'L') return g.locs[a.id]; if (a.$ === 'P') return g.props.find(q => q.id === a.id) || null;
    const o = {}; for (const k in a) o[k] = Rec.de(g, a[k]); return o; },
  apply(g) { const R2 = g.replay; if (R2.end && g.t >= R2.end + 1 && !g.over) { g.over = { winner: null, why: 'Fin de la grabación', t: g.t, player: g.cfg.faction, win: false }; Rec.ended(g); return; }
    while (R2.i < R2.log.length && R2.log[R2.i].k <= g.tick) { const e = R2.log[R2.i++]; const fn = Rec.fns[e.f]; if (!fn) continue;
      try { fn.apply(null, e.a.map(x => Rec.de(g, x))); } catch (err) { console.warn('repetición: orden no aplicable', e.f, err); } } },
  store(g) { if (!g || !g.rec || g.t < 20) return; const o = { v: SAVE_VERSION, date: new Date().toISOString(), t: g.t, over: g.over ? { winner: g.over.winner, why: g.over.why } : null, cfg: g.rec.cfg, log: g.rec.log, map: g.cfg.mapId === 'ficticio' || g.cfg.mapId === 'ficticio_v1' ? null : g.md.vmap };
    if (!Store.set('lastReplay', o)) { o.map = null; Store.set('lastReplay', o); } g.rec.saved = o; },
  play(o, seek, pos) { if (!o || !o.cfg || !Array.isArray(o.log)) { Menus.alert('Repetición no válida'); return; }
    let vm = MapLib.getVM(o.cfg.mapId); if (!vm && o.map) { o.cfg.mapId = MapLib.add(o.map); vm = o.map; } if (!vm) { Menus.alert('El mapa de esta repetición no está en este navegador.'); return; }
    Menus.loading('Preparando la repetición…');
    setTimeout(() => { try { createGame(JSON.parse(JSON.stringify(o.cfg)), vm); G.replay = { log: o.log, i: 0, end: o.t, over: o.over, seek: seek > 1 ? seek : null, pos: pos || null }; G.noElim = G.noElim || false; Game.enter(); }
      catch (e) { console.error(e); Menus.alert('No se pudo reproducir: ' + e.message); Menus.main(); } }, 30); },
  ended(g) { Menus.modal(`<h2>Fin de la repetición</h2><p>${escapeHtml(g.over.why)}</p>${g.replay.over && g.replay.over.why !== g.over.why ? '<p class="neg">Aviso: la partida original acabó de otra forma (' + escapeHtml(g.replay.over.why) + '). Puede deberse a una versión distinta del juego.</p>' : ''}`,
    [['Ver otra vez', () => { const o = Store.get('lastReplay', null); Menus.closeModal(); if (o) Rec.play(o); }], ['Menú principal', () => Game.quit()]], true); },
  download(o) { downloadText('matxinada-repeticion-' + (o.date || '').slice(0, 16).replace(/[:T]/g, '-') + '.json', JSON.stringify(Object.assign({ format: 'matxinada-replay' }, o))); },
};
