// =====================================================================
// SUPERVIVENCIA — la acampada sin fin: cada noche llega más policía
// =====================================================================
const SURV = { day: 90, night: 140 };
const Survival = {
  start() { Game.start({ mode: 'surv', surv: true, faction: 'rev', diff: Store.get('campDiff', 'normal'), startRes: 'medio', unitLimit: 1200, victory: 'surv', barrios: 'todos', seed: (Math.random() * 1e9) | 0, mapId: MapLib.selected(), timeLimit: 0 }); },
  wave(n) { const t = ['agentes', 'agentes', 'escudos']; for (let k = 1; k < n; k++) t.push(k % 3 === 0 ? 'movil' : k % 2 ? 'escudos' : 'agentes', 'agentes'); if (n >= 3) t.push('logistica'); if (n >= 4) t.push('infor'); return t.slice(0, 18); },
  setup(g) { allOpen(g); g.fac.rev.res = { a: 120, m: 140 }; g.fac.pol.res = { a: 200, m: 40 }; g.fac.pol.alert = 4; g.fac.pol.aiOff = true; g.fac.pol.relevoT = 1e9;
    const sp = g.fac.rev.spawns[0]; const key = g.sectors.slice().sort((a, b) => (b.bonus === 'clave') - (a.bonus === 'clave') || dist(a.cx, a.cy, sp.tx, sp.ty) - dist(b.cx, b.cy, sp.tx, sp.ty))[0];
    key.bonus = 'clave'; setOwner(key, 'rev'); g.keySector = key.id; const h = Sectors.heartPx(key);
    for (const t of ['manif', 'manif', 'const', 'apoyo', 'anim', 'bloc']) spawnGroupAt(g, 'rev', t, [h[0] + g.rng.range(-20, 20), h[1] + g.rng.range(-20, 20)]);
    g.h = { night: 0, phase: 'dia', t0: 0 }; const setClock = (gg, m) => { gg.clockStart = m - gg.t * Clock.RATE; }; setClock(g, 10 * 60);
    g.script = gg => { const H = gg.h, dt = gg.t - H.t0;
      if (H.phase === 'dia' && dt >= SURV.day) { H.phase = 'noche'; H.t0 = gg.t; H.night++; setClock(gg, 23 * 60); gg.fac.pol.aiOff = false; if (gg.esc) gg.esc = { lvl: Math.min(3, 1 + H.night), warn: -PROTO.warnT, lastT: gg.t };
        const ps = spawnPoint(gg, 'pol'), mx = ps[0] + (h[0] - ps[0]) * 0.55, my = ps[1] + (h[1] - ps[1]) * 0.55, nf = Nav.nearestFree(gg, Math.floor(mx / TILE), Math.floor(my / TILE), 12);
        for (const t of Survival.wave(H.night)) spawnGroupAt(gg, 'pol', t, nf ? [(nf[0] + 0.5) * TILE + gg.rng.range(-24, 24), (nf[1] + 0.5) * TILE + gg.rng.range(-24, 24)] : null);
        Sim.note(gg, 'Noche ' + H.night + ': la policía intenta desalojar la acampada', 'bad', null, { x: h[0], y: h[1], pause: true }); Timeline.ev(gg, 'desal', 'Noche ' + H.night, 'pol', h[0], h[1]); }
      else if (H.phase === 'noche' && dt >= SURV.night) { H.phase = 'dia'; H.t0 = gg.t; setClock(gg, 10 * 60); gg.fac.pol.aiOff = true; const ps = spawnPoint(gg, 'pol'); Orders.issue(gg, groupsOf(gg, 'pol'), { t: 'move', x: ps[0], y: ps[1], auto: true }, false);
        for (const q of groupsOf(gg, 'pol')) { for (const m of q.members) m.dead = true; Sim.removeGroup(gg, q, 'relevo'); } Sim.cleanup(gg); // la policía se retira del todo
        gg.fac.rev.res.a += 70 + Math.round((gg.opinion == null ? 50 : gg.opinion) - 50) + H.night * 10; gg.fac.rev.res.m += 40; Sim.note(gg, 'Amanece: resistes la noche ' + H.night + '. Llega gente nueva y material a la acampada', 'good', 'rev'); } };
    g.noElim = true;
    g.winFn = gg => { const S = gg.sectors[gg.keySector]; const lost = holdTimer(gg, 'lost', gg.h.phase === 'noche' && S.owner !== 'rev'); if (lost >= 25) return { w: 'pol', why: 'La acampada cae en la noche ' + gg.h.night + ' (has resistido ' + (gg.h.night - 1) + ')' };
      if (!groupsOf(gg, 'rev').length && gg.fac.rev.res.a < 30) return { w: 'pol', why: 'No queda nadie en la acampada' }; return null; };
    g.objectives = [{ fac: 'rev', text: gg => (gg.h.phase === 'dia' ? 'Día ' + (gg.h.night + 1) + ': refuerza la acampada (anochece en ' + fmtTime(Math.max(0, SURV.day - (gg.t - gg.h.t0))) + ')' : 'Noche ' + gg.h.night + ': mantén ' + gg.sectors[gg.keySector].name + ' (amanece en ' + fmtTime(Math.max(0, SURV.night - (gg.t - gg.h.t0))) + ')') }, { fac: 'rev', text: () => 'Cada noche llega más policía. Derrota si de noche pierdes la plaza 25 s seguidos · récord: ' + Store.get('survBest', 0) + ' noches' }, { fac: 'rev', text: () => 'Consejo: de día levanta barricadas y una olla popular; la gente nueva llega al amanecer' }];
    g.mainObj = gg => ({ text: gg.h.phase === 'dia' ? 'Supervivencia · día ' + (gg.h.night + 1) : 'Supervivencia · noche ' + gg.h.night, p: (gg.t - gg.h.t0) / (gg.h.phase === 'dia' ? SURV.day : SURV.night) }); },
  record(g) { if (!g.cfg.surv || g.replay || g.survRec != null) return; const n = Math.max(0, g.h.night - 1), best = Store.get('survBest', 0); g.survRec = { n, rec: n > best }; if (n > best) Store.set('survBest', n); },
  html(g) { if (!g.cfg.surv || !g.over) return ''; Survival.record(g); const r = g.survRec; return '<p><b>Noches resistidas: ' + r.n + '</b>' + (r.rec ? ' · ¡nuevo récord!' : ' · récord: ' + Store.get('survBest', 0)) + '</p>'; },
};

