// =====================================================================
// INTELIGENCIA ARTIFICIAL — usa las mismas funciones, costes y tiempos
// que el jugador y solo ve lo que su facción tiene a la vista
// =====================================================================
const AI = {
  update(g, f, dt) {
    const F = g.fac[f]; if (F.aiOff || g.over) return;
    if (F.aiHoldT && g.t < F.aiHoldT) return; // misión: el rival se concentra antes de moverse
    const st = F.aiState; st.t -= dt; if (st.t > 0) return;
    const D = DIFFICULTY[g.cfg.bench && f === g.cfg.faction ? 'normal' : g.cfg.diff || 'normal']; st.t = D.react * (0.85 + g.rng.next() * 0.3); /* banco de pruebas: el bando del jugador juega siempre en Normal; la dificultad es la del rival */
    const foe = enemyOf(f);
    const mine = groupsOf(g, f);
    const calm = !!(g.phase && g.phase.k === 'conc'); const Pz = f === 'pol' ? PERSONAS[F.aiState.pers] : null; const desalT = g.phase && g.phase.k === 'desal' && !g.phase.result ? g.phase.target : null;
    // enemigos conocidos: visibles ahora o vistos hace poco
    const known = [];
    for (const e of g.groups) { if (e.dead || e.fac !== foe) continue; if (e.vis[f]) known.push({ g: e, x: e.x, y: e.y, n: e.alive, vis: true });
      else { const ls = e.lastSeen[f]; if (ls && g.t - ls.t < 15) known.push({ g: e, x: ls.x, y: ls.y, n: ls.n, vis: false }); } }
    const str = gr => (gr.alive + (gr.mass || 0) * 0.25) * (UNIT_TYPES[gr.type].hp / 40) * (UNIT_TYPES[gr.type].dmg / 5 + 0.5) * (0.4 + gr.morale / 100);
    AI.recruit(g, f, mine);
    AI.abilities(g, f, mine, known, D);
    AI.builders(g, f, mine, known, D);
    for (const sc of mine.filter(x => UNIT_TYPES[x.type].scout)) AI.scout(g, f, sc, known);
    // dron: cuando pierde de vista a la revuelta, o de noche
    if (f === 'pol' && g.t > 60 && Drone.can(g, f).ok && (!known.some(k => k.vis) || (g.night > 0.5 && g.rng.next() < 0.15))) {
      let tgt = null; const ls = known.find(k => !k.vis); if (ls) tgt = [ls.x, ls.y]; else { const rs = g.sectors.filter(q => q.owner === foe); if (rs.length) { const q = g.rng.pick(rs); tgt = [(q.cx + .5) * TILE, (q.cy + .5) * TILE]; } }
      if (tgt) Drone.launch(g, f, tgt[0], tgt[1]); }
    const support = mine.filter(x => UNIT_TYPES[x.type].aura && !UNIT_TYPES[x.type].builder || x.type === 'logistica' && !x.orders.some(o => o.t === 'build'));
    const combat = mine.filter(x => !UNIT_TYPES[x.type].aura && !UNIT_TYPES[x.type].builder && !UNIT_TYPES[x.type].scout);
    if (f === 'rev' && D.focus >= 0.5 && !calm) AI.feint(g, f, combat, known, st);
    const tasks = st.tasks;
    // punto caliente: los dos grupos más cercanos van a por él (el resto sigue con la batalla por los sectores)
    const HC = g.hot2 && g.hot2.cur, hotIds = new Set();
    if (HC) for (const q of combat.filter(q => !q.trapped && q.combatT <= 0 && !(q.cordonT && g.t < q.cordonT)).sort((a, b) => dist(a.x, a.y, HC.x, HC.y) - dist(b.x, b.y, HC.x, HC.y)).slice(0, combat.length >= 4 ? 2 : 1)) hotIds.add(q.id);
    if (f === 'pol') Protocol.ai(g, Pz, calm, desalT != null);
    // detenciones: el comisario agresivo las practica
    if (f === 'pol') for (const q of mine) if (DETAIN_TYPES.includes(q.type)) q.detain = !!(Pz && Pz.hunt);
    const perSector = 1 + Math.round(D.focus * 2);
    const load = new Map(); for (const gr of combat) { const tk = tasks[gr.id]; if (tk && tk.sid != null) load.set(tk.sid, (load.get(tk.sid) || 0) + 1); }
    // desalojo coordinado: la policía se agrupa fuera del sector y entra a la vez cuando tiene fuerza suficiente
    let dz = null;
    // fuera del desalojo, la policía también se agrupa antes de entrar en un sector defendido (en vez de llegar de uno en uno)
    const pushT = desalT != null ? desalT : f === 'pol' && !calm ? AI.pushTarget(g, f, st, combat, known, str) : null;
    if (f === 'pol' && pushT != null) { const S = g.sectors[pushT], cx = (S.cx + .5) * TILE, cy = (S.cy + .5) * TILE;
      if (!st.desal || st.desal.sid !== pushT) { const sp = F.spawns[0], a = Math.atan2((sp.ty + .5) * TILE - cy, (sp.tx + .5) * TILE - cx);
        let pt = null; for (const R of [120, 100, 140, 80]) { const nf = Nav.nearestFree(g, Math.floor((cx + Math.cos(a) * R) / TILE), Math.floor((cy + Math.sin(a) * R) / TILE), 6); if (nf) { pt = [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE]; break; } }
        st.desal = { sid: pushT, k: 'stage', t0: g.t, pt: pt || [cx, cy] }; }
      dz = st.desal; const S2 = g.sectors[pushT];
      if (dz.k === 'stage') { let ours = 0, theirs = 0, mor = 0, nk = 0; for (const o of combat) if (dist(o.x, o.y, dz.pt[0], dz.pt[1]) < 90) ours += str(o); for (const k of known) if (sectorAtPx(g, k.x, k.y) === S2) { theirs += str(k.g) * (k.n / Math.max(1, k.g.alive)); mor += k.g.morale; nk++; }
        const left = desalT != null ? g.phase.deadline - g.t : 1e9;
        // el negociador solo entra cuando la moral de los defensores ya ha caído (o tras esperar mucho)
        const waitPz = desalT == null && Pz && Pz.contain && nk && mor / nk >= 50 && g.t - dz.t0 < 120;
        if (!waitPz && (ours >= theirs * 0.9 || left < 100 || g.t - dz.t0 > 70)) { dz.k = 'assault'; dz.t1 = g.t; } } }
    for (const gr of combat) {
      const tk = tasks[gr.id] || (tasks[gr.id] = { kind: null, t: 0 });
      if (gr.sit) continue; // sentada: se queda
      if (gr.plan && f === 'rev' && gr.type === 'manif' && !(gr.morale < D.retreatMorale && gr.combatT > 0)) continue; // guarnición: defiende su sector
      if (dz && !hotIds.has(gr.id) && !gr.trapped && !(gr.cordonT && g.t < gr.cordonT) && !(gr.morale < D.retreatMorale && gr.combatT > 0) && !UNIT_TYPES[gr.type].builder) {
        const S = g.sectors[dz.sid];
        if (dz.k === 'stage' && gr.combatT <= 0) { if (dist(gr.x, gr.y, dz.pt[0], dz.pt[1]) > 40 && !(tk.kind === 'stage' && g.t - tk.t < 8)) { Orders.issue(g, [gr], { t: 'move', x: dz.pt[0], y: dz.pt[1], face: Math.atan2((S.cy + .5) * TILE - dz.pt[1], (S.cx + .5) * TILE - dz.pt[0]) }, false); tk.kind = 'stage'; tk.t = g.t; } continue; }
        if (dz.k === 'assault' && tk.kind !== 'assault') { const pt = AI.sectorPoint(g, S, gr.id); Orders.issue(g, [gr], { t: 'fight', x: pt[0], y: pt[1] }, false); tk.kind = 'assault'; tk.t = g.t; tk.sid = S.id; continue; }
        if (dz.k === 'assault' && gr.combatT <= 0 && (!gr.orders.length || g.t - tk.t > 20)) { const pt = AI.sectorPoint(g, S, gr.id); Orders.issue(g, [gr], { t: 'fight', x: pt[0], y: pt[1] }, false); tk.t = g.t; continue; }
      }
      // encapsulados: romper el cerco contra el rival más cercano
      if (gr.trapped && !calm) { let b = null, bd2 = 1e9; for (const k of known) if (k.vis) { const d = dist(k.x, k.y, gr.x, gr.y); if (d < bd2) { bd2 = d; b = k; } }
        if (b && !(gr.orders[0] && gr.orders[0].t === 'attack' && gr.orders[0].gid === b.g.id)) Orders.issue(g, [gr], { t: 'attack', gid: b.g.id }, false); tk.kind = 'breakout'; tk.t = g.t; continue; }
      // retirada
      if (gr.morale < D.retreatMorale + (Pz ? Pz.retreat : 0) && gr.combatT > 0) {
        const safe = AI.safePoint(g, f, gr, known); if (safe && tk.kind !== 'retreat') { Orders.issue(g, [gr], { t: 'move', x: safe[0], y: safe[1] }, false); tk.kind = 'retreat'; tk.t = g.t; tk.sid = null; }
        continue;
      }
      if (tk.kind === 'retreat' && g.t - tk.t < 8) continue;
      if (hotIds.has(gr.id) && !(gr.cordonT && g.t < gr.cordonT)) { if (!(tk.kind === 'hot' && g.t - tk.t < 12)) { Orders.issue(g, [gr], { t: calm ? 'move' : 'fight', x: HC.x + g.rng.range(-20, 20), y: HC.y + g.rng.range(-20, 20) }, false); tk.kind = 'hot'; tk.t = g.t; tk.sid = null; } continue; }
      if (gr.cordonT && g.t < gr.cordonT) continue; // cordón de misión: mantiene la posición
      if (st.feint && st.feint.gid === gr.id && g.t < st.feint.until) continue; // amago en curso
      if (tk.kind === 'stopguard' && g.t - tk.t < 150 && gr.combatT <= 0) continue; // cortando un acceso
      if (tk.kind === 'flank' && g.t - tk.t < 14 && gr.morale > D.retreatMorale + 10) continue; // rodeando para atacar por el flanco
      if (tk.kind === 'portSafe' && g.t - tk.t < 20) continue; // poniendo a salvo a la portavoz
      // comisario agresivo: persigue a los grupos que vacilan
      if (Pz && Pz.hunt && (gr.type === 'movil' || gr.type === 'agentes') && gr.combatT <= 0 && !calm) { let w = null, wd = 260; for (const k of known) if (k.vis && k.g.morale < 40 && !AI.restrain(g, gr, k.g)) { const d = dist(k.x, k.y, gr.x, gr.y); if (d < wd) { wd = d; w = k; } }
        if (w) { if (!(gr.orders[0] && gr.orders[0].gid === w.g.id)) Orders.issue(g, [gr], { t: 'attack', gid: w.g.id }, false); tk.kind = 'hunt'; tk.t = g.t; continue; } }
      // manifestantes: evitan el choque y se quedan donde pueden sumar gente
      if (gr.type === 'manif') {
        let ours = 0, theirs = 0, near = false;
        for (const k of known) if (dist(k.x, k.y, gr.x, gr.y) < 100) { theirs += str(k.g); near = true; }
        if (near) { for (const o of mine) if (o !== gr && !UNIT_TYPES[o.type].aura && dist(o.x, o.y, gr.x, gr.y) < 100) ours += str(o);
          if (ours < theirs * 1.2) { const safe = AI.safePoint(g, f, gr, known); if (safe && dist(safe[0], safe[1], gr.x, gr.y) > 30) { Orders.issue(g, [gr], { t: 'move', x: safe[0], y: safe[1] }, false); tk.kind = 'retreat'; tk.t = g.t; tk.sid = null; continue; } } }
        const here = sectorAtPx(g, gr.x, gr.y);
        if (here && here.owner === f && !here.contested && gr.alive < capOf(gr) && !near && g.t - tk.t < 45 && !gr.orders.length) continue;
      }
      if (gr.orders.length && gr.orders[0].t === 'hit' && tk.kind === 'demolish') continue;
      // a cubierto: con amenaza a media distancia, parapetarse tras una barrera propia cercana
      { let nearK = 1e9; for (const k of known) nearK = Math.min(nearK, dist(k.x, k.y, gr.x, gr.y));
        if (tk.kind === 'cover' && g.t - tk.t < 25 && nearK > 50) continue;
        if (tk.kind !== 'cover' && nearK < 200 && nearK > 60 && gr.combatT <= 0 && Cover.holdBehind(g, [gr]).length) { tk.kind = 'cover'; tk.t = g.t; tk.sid = null; continue; } }
      // enfrentamiento cercano
      let best = null, bd = 1e9;
      for (const k of known) { const d = dist(k.x, k.y, gr.x, gr.y); if (d < 96 && d < bd) { bd = d; best = k; } }
      if (best && calm && gr.combatT <= 0) best = null; // concentración: nadie da el primer golpe
      // comisario negociador: rodea a distancia y solo remata a quien ya vacila
      if (best && Pz && Pz.contain && best.g.morale >= 25 && gr.combatT <= 0) { const a = Math.atan2(gr.y - best.y, gr.x - best.x); const nf = Nav.nearestFree(g, Math.floor((best.x + Math.cos(a) * 85) / TILE), Math.floor((best.y + Math.sin(a) * 85) / TILE), 4);
        if (nf && dist(gr.x, gr.y, (nf[0] + .5) * TILE, (nf[1] + .5) * TILE) > 20 && !(gr.orders[0] && gr.orders[0].t === 'move' && g.t - tk.t < 6)) Orders.issue(g, [gr], { t: 'move', x: (nf[0] + .5) * TILE, y: (nf[1] + .5) * TILE, face: Math.atan2(best.y - gr.y, best.x - gr.x) }, false);
        tk.kind = 'contain'; tk.t = g.t; tk.sid = null; continue; }
      if (best) {
        let ours = 0, theirs = 0;
        for (const o of mine) if (dist(o.x, o.y, best.x, best.y) < 90) ours += str(o);
        for (const k of known) if (dist(k.x, k.y, best.x, best.y) < 70) theirs += str(k.g) * (k.n / Math.max(1, k.g.alive));
        if (ours >= theirs * (1.1 - D.focus * 0.35) * (Pz ? Pz.engage : f === 'rev' ? AI.asm(g).engage : 1)) {
          if (f === 'pol' && AI.restrain(g, gr, best.g)) { AI.contain(g, gr, best.g, tk); continue; } // también a mitad del choque: retirarse antes de que salga en las noticias
          if (best.vis) { if (!(gr.orders[0] && gr.orders[0].t === 'attack' && gr.orders[0].gid === best.g.id)) Orders.issue(g, [gr], { t: 'attack', gid: best.g.id }, false); }
          else Orders.issue(g, [gr], { t: 'fight', x: best.x, y: best.y }, false);
          tk.kind = 'engage'; tk.t = g.t; tk.sid = null; continue;
        } else if (gr.combatT <= 0 && dist(best.x, best.y, gr.x, gr.y) < 60) { // demasiado fuertes: esperar refuerzos en posición
          const safe = AI.safePoint(g, f, gr, known); if (safe) { Orders.issue(g, [gr], { t: 'move', x: safe[0], y: safe[1] }, false); tk.kind = 'retreat'; tk.t = g.t; } continue;
        }
      }
      // objetivo territorial (un grupo comprometido en un asalto no se reasigna enseguida: evita que vaya y venga entre dos destinos)
      if (tk.kind === 'assault' && g.t - tk.t < 20 && gr.orders.length) continue;
      const cur = tk.sid != null ? g.sectors[tk.sid] : null;
      const needNew = !cur || cur.locked || (cur.owner === f && !cur.contested && g.t - tk.t > 6) || g.t - tk.t > 40 || !gr.orders.length && (!cur || dist(gr.x, gr.y, (cur.cx + .5) * TILE, (cur.cy + .5) * TILE) > 30);
      if (!needNew && !(f === 'pol' && desalT != null && tk.desal !== desalT)) continue; if (desalT != null) tk.desal = desalT;
      if (cur && tk.sid != null) load.set(tk.sid, Math.max(0, (load.get(tk.sid) || 1) - 1));
      if (f === 'rev' && D.focus >= 0.5) { // la revuelta avanza como una sola marea hacia un objetivo común
        const obj = AI.revObjective(g, f, mine, known, str);
        if (obj) { const pt = AI.sectorPoint(g, obj, gr.id); AI.revOrder(g, gr, { t: calm ? 'move' : 'fight', x: pt[0], y: pt[1], face: AI.faceAt(g, f, pt, known) }); tk.kind = 'capture'; tk.sid = obj.id; tk.t = g.t; }
        continue;
      }
      let bs = null, bsc = -1e9;
      for (const s of g.sectors) {
        if (s.locked) continue;
        let sc = (s.bonus === 'clave' || s.inst ? 2.2 : 1) + Locs.aiW(g, s, f);
        if (s.owner === f) { if (!s.contested && !(s.decay && s.p < 60)) continue; sc += s.contested ? 2.5 : 1.2; } else if (s.owner === foe) sc += 0.8; else sc += 0.5; // propio: en disputa o perdiéndose por abandono
        if (s.assigned && f === 'pol') sc += 2;
        if (f === 'pol' && g.deleg && g.deleg.cur) { const C = g.deleg.cur; if (C.k === 'trafico' && C.sid === s.id) sc += 4; if (C.k === 'sede' && (g.locs || []).some(L => L.kind === 'gov' && L.sid === s.id)) sc += 3.5; }
        if (calm && s.owner === foe) continue;
        if (desalT === s.id) sc += f === 'pol' ? 6 : 3;
        const d = dist(gr.x / TILE, gr.y / TILE, s.cx, s.cy); sc -= d / 55;
        let threat = 0; for (const k of known) if (dist(k.x / TILE, k.y / TILE, s.cx, s.cy) < 18) threat += str(k.g);
        sc -= threat / (str(gr) * 3 + 1) * (desalT === s.id && f === 'pol' ? 0.25 : 1); // con orden de desalojo la policía se concentra aunque haya mucha gente
        if (desalT !== s.id) sc -= (load.get(s.id) || 0) >= perSector ? 3 : (load.get(s.id) || 0) * 0.4;
        if (sc > bsc) { bsc = sc; bs = s; }
      }
      if (bs) { let pt = AI.sectorPoint(g, bs, gr.id), ot = 'fight';
        if (Pz && Pz.contain && bs.owner === foe && desalT !== bs.id && bs.pres && bs.pres[foe] > 0) { const sp2 = F.spawns[0], cx = (bs.cx + .5) * TILE, cy = (bs.cy + .5) * TILE, a = Math.atan2((sp2.ty + .5) * TILE - cy, (sp2.tx + .5) * TILE - cx);
          const nf = Nav.nearestFree(g, Math.floor((cx + Math.cos(a) * 80) / TILE), Math.floor((cy + Math.sin(a) * 80) / TILE), 5); if (nf) { pt = [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE]; ot = 'move'; } }
        if (calm || (f === 'pol' && g.deleg && g.deleg.cur && (g.deleg.cur.k === 'nocarga' || g.deleg.cur.k === 'imagen' && Npc.near(g, 'prensa', pt[0], pt[1], NPCS.pressR)))) ot = 'move';
        if (f === 'rev') AI.revOrder(g, gr, { t: ot, x: pt[0], y: pt[1], face: AI.faceAt(g, f, pt, known) }); else Orders.issue(g, [gr], { t: ot, x: pt[0], y: pt[1], face: AI.faceAt(g, f, pt, known) }, false); tk.kind = 'capture'; tk.sid = bs.id; tk.t = g.t; load.set(bs.id, (load.get(bs.id) || 0) + 1); }
    }
    AI.extras(g, f, mine, combat, known, D, calm);
    // apoyo: acompañar al grupo que más lo necesita
    for (const sp of support) {
      let tgt = null, bscore = -1e9;
      for (const c of combat) { const sc = (c.combatT > 0 ? 50 : 0) + (100 - c.morale) - dist(c.x, c.y, sp.x, sp.y) / 8; if (sc > bscore) { bscore = sc; tgt = c; } }
      if (!tgt) { // sin grupos de combate: quedarse en sector propio
        if (!sp.orders.length && g.t - (sp.aiT || 0) > 15) { const s = g.sectors.find(s2 => s2.owner === f && !s2.locked) || g.sectors.find(s2 => !s2.locked); if (s) { Orders.issue(g, [sp], { t: 'fight', x: (s.cx + .5) * TILE, y: (s.cy + .5) * TILE }, false); sp.aiT = g.t; } }
        continue; }
      const d = dist(tgt.x, tgt.y, sp.x, sp.y);
      if (d > 36 && (!sp.orders.length || g.t - (sp.aiT || 0) > 4)) { const a = Math.atan2(sp.y - tgt.y, sp.x - tgt.x); Orders.issue(g, [sp], { t: 'move', x: tgt.x + Math.cos(a) * 18, y: tgt.y + Math.sin(a) * 18 }, false); sp.aiT = g.t; }
    }
  },
  asm(g) { return ASSEMBLIES[g.fac.rev.aiState.asm] || ASSEMBLIES.combativa; },
  // ¿sale caro cargar contra este grupo ahora? (directriz de la Delegación, prensa o fotógrafa delante, sentada sin aviso cumplido)
  restrain(g, gr, tgt) { if (gr.fac !== 'pol' || !tgt) return false; if (g.cfg.diff === 'facil' && g.rng.next() < 0.5) return false;
    if (g.phase && g.phase.k === 'desal' && !g.phase.result && g.phase.target != null && sectorAtPx(g, tgt.x, tgt.y) === g.sectors[g.phase.target]) return false; // orden de desalojo: se entra
    const C = g.deleg && g.deleg.cur; if (C && C.k === 'nocarga') return true;
    const press = Npc.near(g, 'prensa', tgt.x, tgt.y, NPCS.pressR); if (press && (C && C.k === 'imagen' || tgt.sit)) return true;
    const ch = g.chars, n = ch && ch.nid != null && (g.npcs || []).find(q => q.id === ch.nid); if (n && dist2(n.x, n.y, tgt.x, tgt.y) < 40 * 40) return true;
    if (tgt.sit) return true; // contra una sentada no se carga: se rodea y se espera
    if (tgt.stance === 'pasiva' && !(Protocol.legal && Protocol.legal(g))) return true;
    return false; },
  // contener: ponerse a distancia, mirando al grupo, sin golpear
  contain(g, gr, tgt, tk) { const R0 = tgt.sit && Peel.ok(g) && !UNIT_TYPES[gr.type].builder ? 18 : 75, a = Math.atan2(gr.y - tgt.y, gr.x - tgt.x), nf = Nav.nearestFree(g, Math.floor((tgt.x + Math.cos(a) * R0) / TILE), Math.floor((tgt.y + Math.sin(a) * R0) / TILE), 4);
    if (nf && dist(gr.x, gr.y, (nf[0] + .5) * TILE, (nf[1] + .5) * TILE) > 18 && !(tk.kind === 'restrain' && g.t - tk.t < 6)) Orders.issue(g, [gr], { t: 'move', x: (nf[0] + .5) * TILE, y: (nf[1] + .5) * TILE, face: Math.atan2(tgt.y - gr.y, tgt.x - gr.x) }, false);
    tk.kind = 'restrain'; tk.t = g.t; tk.sid = null; },
  // revuelta: a los manifestantes se les propone; si la asamblea no está para votar, la orden va directa (y tarda en correr)
  revOrder(g, gr, o) { if (gr.fac === 'rev' && gr.type === 'manif' && Asamblea.on(g) && Crowd.mass(gr) && !((gr.asmCD || 0) > g.t) && (o.t === 'move' || o.t === 'fight') && o.x != null) { Asamblea.propose(g, [gr], o.t === 'fight' ? 'carga' : 'marcha', o.x, o.y); return; }
    Orders.issue(g, [gr], o, false); },
  // comportamientos tácticos extra: formaciones según la situación, flanqueo, dividir la marcha, diluirse y empujar contenedores
  extras(g, f, mine, combat, known, D, calm) {
    const st = g.fac[f].aiState, vis = known.filter(k => k.vis);
    if (f === 'rev' && AI.asm(g).manifStance) for (const gr of mine) if (gr.type === 'manif' && gr.combatT <= 0) gr.stance = AI.asm(g).manifStance;
    const near = gr => { let b = null, bd = 1e9; for (const k of vis) { const d = dist(k.x, k.y, gr.x, gr.y); if (d < bd) { bd = d; b = k; } } return [b, bd]; };
    // 1) formación según la situación
    for (const gr of mine) { if (gr.travelForm || (gr.type === 'escudos' && gr.abilityT > 0) || UNIT_TYPES[gr.type].scout) continue; const [e, d] = near(gr); let want = null;
      if (d < 160) { const o = gr.orders[0], attacking = o && (o.t === 'attack' || o.t === 'fight');
        if (gr.type === 'escudos') want = 'linea';
        else if ((gr.type === 'bloc' || gr.type === 'movil') && attacking && d < 90) want = 'cuna';
        else if (e && e.g.type === 'bloc' && d > 30 && gr.combatT <= 0 && !UNIT_TYPES[gr.type].builder) want = 'dispersa'; // bajo una lluvia de piedras
        else if (gr.type === 'manif' || gr.type === 'agentes') want = gr.combatT > 0 ? 'bloque' : null; }
      else if (d > 240 && gr.combatT <= 0 && gr.form !== (DEFAULT_FORM[gr.type] || ['bloque'])[0] && g.t - (gr.aiFormT || 0) > 10) want = (DEFAULT_FORM[gr.type] || ['bloque'])[0];
      if (want && want !== gr.form && g.t - (gr.aiFormT || -99) > 4) { gr.aiFormT = g.t; Form.set(g, gr, want); } }
    if (calm) return;
    // 2) flanqueo: con un rival trabado de frente, otro grupo libre lo rodea y le ataca por detrás
    if (D.focus >= 0.55 && g.t - (st.flankT || -99) > 12) for (const k of vis) { const e = k.g; if (!(e.combatT > 0) || e.alive < 4) continue; if (f === 'pol' && combat[0] && AI.restrain(g, combat[0], e)) continue;
      const front = combat.filter(q => q.combatT > 0 && dist(q.x, q.y, e.x, e.y) < 50); if (!front.length) continue;
      const free = combat.filter(q => q.combatT <= 0 && !front.includes(q) && q.morale > 50 && !q.trapped && dist(q.x, q.y, e.x, e.y) < 260 && (!st.tasks[q.id] || st.tasks[q.id].kind !== 'retreat')).sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0];
      if (!free) continue; const bx = e.x - Math.cos(e.head) * 34, by = e.y - Math.sin(e.head) * 34; if (Nav.blockedPx(g, bx, by)) continue;
      Orders.issue(g, [free], { t: 'fight', x: bx, y: by, face: e.head }, false); Orders.issue(g, [free], { t: 'attack', gid: e.id }, true);
      st.tasks[free.id] = { kind: 'flank', t: g.t, sid: null }; st.flankT = g.t; Timeline.ev(g, 'feint', (f === 'rev' ? 'La revuelta' : 'La policía') + ' rodea a ' + UNIT_TYPES[e.type].name + ' por la espalda', f, bx, by); break; }
    if (f === 'pol' && g.arr && !calm) { const people = Mass.people(g, 'rev');
      if (people > 300 && !Reinf.can(g) && g.fac.pol.res.a >= REINF.cost + 40) Reinf.call(g);
      // cortar el acceso por el que más gente llega, con una unidad que no esté peleando
      // cortar accesos: cuantos más, cuanto peor va la jornada para la policía (la gente que no llega no presiona)
      const behind = g.press && g.press.pres > g.press.norm, guards = combat.filter(z => st.tasks[z.id] && st.tasks[z.id].kind === 'stopguard' && g.t - st.tasks[z.id].t < 150).length;
      const wantG = people > 250 && combat.length >= 4 ? Math.min(g.arr.stops.length, 1 + (behind ? Math.floor(combat.length / 4) : 0) + (people > 700 ? 1 : 0)) : 0;
      if (guards < wantG && g.t - (st.stopT || -99) > (behind ? 20 : 60)) { const A = g.arr, q = A.stops.filter(z => !z.closed && !combat.some(c => st.tasks[c.id] && st.tasks[c.id].kind === 'stopguard' && dist2(c.x, c.y, z.x, z.y) < 90 * 90)).sort((a, b) => (b.used || 0) - (a.used || 0))[0];
        const u = q && combat.filter(z => (z.type === 'agentes' || z.type === 'escudos') && z.combatT <= 0 && !z.trapped && !(st.tasks[z.id] && st.tasks[z.id].kind === 'stopguard')).sort((a, b) => dist2(a.x, a.y, q.x, q.y) - dist2(b.x, b.y, q.x, q.y))[0];
        if (u) { Orders.issue(g, [u], { t: 'hold', x: q.x, y: q.y }, false); st.tasks[u.id] = { kind: 'stopguard', t: g.t, sid: null }; st.stopT = g.t; } } }
    if (f !== 'rev') return;
    const F = g.fac.rev;
    // convocar a la gente hacia el sector objetivo
    if (g.arr && !Arrive.can(g) && F.res.a >= 70 && g.rng.next() < 0.3) { const HC = g.hot2 && g.hot2.cur, tg = HC ? [HC.x, HC.y] : st.obj != null ? Sectors.heartPx(g.sectors[st.obj]) : (() => { const big = mine.filter(q => q.type === 'manif').sort((a, b) => tot(b) - tot(a))[0]; return big ? [big.x, big.y] : null; })(); if (tg) Arrive.convoke(g, tg[0], tg[1]); }
    // ante las cámaras y con la policía cerca, cualquier asamblea se sienta: una carga ahí le sale cara a la policía
    if (Asamblea.on(g)) for (const gr of mine) { if (gr.type !== 'manif' || gr.trapped) continue; let pol = 1e9; for (const k of vis) pol = Math.min(pol, dist(k.x, k.y, gr.x, gr.y));
      if (!gr.sit && pol < 120 && gr.combatT <= 0 && gr.morale > 35 && g.t - (gr.aiSitEnd || -999) > 90 && Npc.near(g, 'prensa', gr.x, gr.y, NPCS.pressR)) { Act.sit(g, [gr], true); gr.aiSitT = g.t; }
      else if (gr.sit && gr.aiSitT && (pol > 240 || gr.morale < 25 || g.t - gr.aiSitT > 75) && g.t - gr.aiSitT > 20) { Act.sit(g, [gr], false); gr.aiSitT = 0; gr.aiSitEnd = g.t; } }
    // la portavoz no va en primera línea: si su grupo tiene la policía encima, se repliega
    { const pm = Chars.port(g), pg = pm && pm.g; if (pg && !pg.dead && pg.fac === 'rev' && !pg.sit && !pg.trapped) { let pol = 1e9; for (const k of vis) pol = Math.min(pol, dist(k.x, k.y, pg.x, pg.y));
      const tk = st.tasks[pg.id] || (st.tasks[pg.id] = { kind: null, t: 0 }); if (pol < 90 && tk.kind !== 'portSafe') { const safe = AI.safePoint(g, f, pg, known); if (safe) { Orders.issue(g, [pg], { t: 'move', x: safe[0], y: safe[1] }, false); tk.kind = 'portSafe'; tk.t = g.t; tk.sid = null; } } else if (tk.kind === 'portSafe' && pol > 200) tk.kind = null; } }
    // asamblea pacifista: sentada cuando llega la policía a un sector propio; se levanta cuando se va
    if (AI.asm(g).manifStance) for (const gr of mine) { if (gr.type !== 'manif') continue; let pol = 1e9; for (const k of vis) pol = Math.min(pol, dist(k.x, k.y, gr.x, gr.y)); const S = sectorAtPx(g, gr.x, gr.y);
      if (!gr.sit && pol < 110 && S && S.owner === 'rev' && gr.combatT <= 0) Act.sit(g, [gr], true); else if (gr.sit && pol > 220) Act.sit(g, [gr], false); }
    // guarniciones: un trozo de la masa se queda defendiendo cada sector ganado que se ha quedado vacío
    if (g.t - (st.garT || -99) > 15) { const own = g.sectors.filter(S => S.owner === 'rev' && !S.locked && S.pres.rev <= 0 && !mine.some(q => q.plan && q.plan.k === 'defend' && q.plan.sid === S.id));
      const S = own.sort((a, b) => (b.bonus === 'clave') - (a.bonus === 'clave') || a.p - b.p)[0];
      if (S) { const H = Sectors.heartPx(S), big = mine.filter(q => q.type === 'manif' && !q.plan && !q.trapped && q.combatT <= 0 && tot(q) >= 50).sort((a, b) => dist2(a.x, a.y, H[0], H[1]) - dist2(b.x, b.y, H[0], H[1]))[0];
        if (big && Sim.coordUsed(g, 'rev') + 1 <= F.cap) { const r = Groups.split(g, big); if (r.ok) { Plan.set(g, r.ng, { k: 'defend', sid: S.id }); r.ng.planT = -99; st.garT = g.t; } }
        else { const free = mine.filter(q => q.type === 'manif' && !q.plan && !q.trapped && q.combatT <= 0 && tot(q) >= 20).sort((a, b) => dist2(a.x, a.y, H[0], H[1]) - dist2(b.x, b.y, H[0], H[1]))[0]; if (free && mine.filter(q => q.type === 'manif' && !q.plan).length > 1) { Plan.set(g, free, { k: 'defend', sid: S.id }); st.garT = g.t; } } } }
    // 3) dividir la gran marcha (o un grupo muy grande) para cubrir más sectores
    if (g.t - (st.splitT || -99) > 25) { const big = mine.find(q => q.type === 'manif' && tot(q) >= 60 && q.combatT <= 0 && !q.trapped);
      if (big && Sim.coordUsed(g, 'rev') + 1 <= F.cap) { const r = Groups.split(g, big); if (r.ok) st.splitT = g.t; } }
    // 4) diluirse cuando un grupo vacila y aún puede escapar; reaparecer cuando está listo
    for (const gr of mine) if (gr.morale < 28 && gr.combatT <= 0 && gr.type !== 'const' && !Dilute.can(g, gr) && g.rng.next() < 0.5) { Dilute.go(g, gr); break; }
    if (F.hidden && F.hidden.length) { let cx = 0, cy = 0; for (const q of mine) { cx += q.x; cy += q.y; } const c = mine.length ? [cx / mine.length, cy / mine.length] : null;
      for (let i = 0; i < F.hidden.length; i++) { const p = Dilute.where(g, c || [F.hidden[i].x, F.hidden[i].y]); if (p && Dilute.wait(g, F.hidden[i], p) <= 0) { Dilute.back(g, i, c || p); break; } } }
    // 5) empujar un contenedor para taponar la calle por la que llega la policía
    if (g.t - (st.pushT || -99) > 40) for (const b of mine.filter(q => UNIT_TYPES[q.type].builder && !q.orders.length && q.combatT <= 0)) {
      const S = sectorAtPx(g, b.x, b.y); if (!S || S.owner !== 'rev') continue; const h = Sectors.heartPx(S);
      let e = null, ed = 260; for (const k of known) { const d = dist(k.x, k.y, h[0], h[1]); if (d < ed) { ed = d; e = k; } } if (!e) continue;
      let pr = null, pd = 90; for (const p of g.props) { if (!Push.can(g, 'rev', p)) continue; const d = dist((p.x + .5) * TILE, (p.y + .5) * TILE, b.x, b.y); if (d < pd) { pd = d; pr = p; } } if (!pr) continue;
      const dx = h[0] + (e.x - h[0]) * 0.4, dy = h[1] + (e.y - h[1]) * 0.4, nf = Nav.nearestFree(g, Math.floor(dx / TILE), Math.floor(dy / TILE), 3); if (!nf) continue;
      Orders.issue(g, [b], { t: 'push', pid: pr.id, x: (nf[0] + .5) * TILE, y: (nf[1] + .5) * TILE }, false); st.pushT = g.t; break; }
  },
  // sector de la revuelta contra el que concentrar el ataque (ni bloqueado ni el de su acceso); se mantiene 150 s como máximo
  pushTarget(g, f, st, combat, known, str) {
    const foe = enemyOf(f), p = st.push;
    if (p && p.sid != null && g.t < p.until) { const S = g.sectors[p.sid]; if (S.owner === foe && !S.locked) return p.sid; p.until = 0; p.cool = g.t + 10; }
    if (p && g.t < p.cool) return null;
    if (combat.length < 3) return null;
    const home = g.fac[foe].spawns.map(q => sectorAtPx(g, (q.tx + .5) * TILE, (q.ty + .5) * TILE));
    let cx = 0, cy = 0, army = 0; for (const o of combat) { cx += o.x; cy += o.y; army += str(o); } cx /= combat.length; cy /= combat.length;
    let best = null, bs = -1e9;
    for (const S of g.sectors) { if (S.owner !== foe || S.locked || home.includes(S)) continue;
      let sc = (S.bonus === 'clave' || S.inst ? 2 : 1) + Locs.aiW(g, S, f); sc -= dist(cx / TILE, cy / TILE, S.cx, S.cy) / 50;
      let th = 0; for (const k of known) if (dist(k.x / TILE, k.y / TILE, S.cx, S.cy) < 18) th += str(k.g); sc -= th / (army + 1);
      if (sc > bs) { bs = sc; best = S; } }
    st.push = best ? { sid: best.id, until: g.t + 150, cool: g.t + 170 } : { sid: null, until: 0, cool: g.t + 15 };
    if (best) st.desal = null;
    return best ? best.id : null;
  },
  revObjective(g, f, mine, known, str) {
    const st = g.fac[f].aiState; const cur = st.obj != null ? g.sectors[st.obj] : null;
    if (cur && !cur.locked && !(cur.owner === f && !cur.contested && cur.p >= 95) && g.t - st.objT < 50) return cur;
    let cx = 0, cy = 0, n = 0; for (const gr of mine) { cx += gr.x; cy += gr.y; n++; } if (!n) return null; cx /= n; cy /= n;
    let army = 0; for (const gr of mine) army += str(gr);
    let best = null, bs = -1e9;
    const calm = !!(g.phase && g.phase.k === 'conc'), desalT = g.phase && g.phase.k === 'desal' && !g.phase.result ? g.phase.target : null;
    for (const s of g.sectors) { if (s.locked) continue; let sc = (s.bonus === 'clave' || s.inst ? 2 : 1) + Locs.aiW(g, s, f);
      if (calm && s.owner && s.owner !== f) continue; if (desalT === s.id) sc += 3;
      if (s.owner === f) { if (!s.contested && !(s.decay && s.p < 60)) continue; sc += s.contested ? 3 : 1.4; } else if (s.owner) sc += 0.6; else sc += 1;
      sc -= dist(cx / TILE, cy / TILE, s.cx, s.cy) / 40;
      let threat = 0; for (const k of known) if (dist(k.x / TILE, k.y / TILE, s.cx, s.cy) < 20) threat += str(k.g); sc -= threat / (army + 1) * 2;
      // preferir sectores vecinos de los propios
      if (s.nb.some(id => g.sectors[id].owner === f)) sc += 0.8;
      if (sc > bs) { bs = sc; best = s; } }
    if (best) { st.obj = best.id; st.objT = g.t; }
    return best;
  },
  faceAt(g, f, pt, known) { // mirar hacia la amenaza conocida más cercana o hacia el acceso rival
    let b = null, bd = 200; for (const k of known) { const d = dist(k.x, k.y, pt[0], pt[1]); if (d < bd) { bd = d; b = k; } }
    if (b) return Math.atan2(b.y - pt[1], b.x - pt[0]); const sp = g.fac[enemyOf(f)].spawns[0]; return Math.atan2((sp.ty + .5) * TILE - pt[1], (sp.tx + .5) * TILE - pt[0]); },
  sectorPoint(g, s, salt) { const R = new RNG(s.id * 977 + salt); for (let k = 0; k < 8; k++) { const tx = s.cx + R.int(-5, 5), ty = s.cy + R.int(-5, 5); if (!Nav.blockedT(g, tx, ty) && g.sid[ty * g.md.W + tx] === s.id) return [(tx + .5) * TILE, (ty + .5) * TILE]; } return [(s.cx + .5) * TILE, (s.cy + .5) * TILE]; },
  safePoint(g, f, gr, known) {
    if (known && known.length) { // sector propio o neutral lejos de las amenazas
      let best = null, bs = -1e9;
      for (const s of g.sectors) { if (s.owner && s.owner !== f) continue; const x = (s.cx + .5) * TILE, y = (s.cy + .5) * TILE; let md = 1e9; for (const k of known) md = Math.min(md, dist(k.x, k.y, x, y)); const sc = Math.min(md, 220) - dist(x, y, gr.x, gr.y) * 0.5 + (s.owner === f ? 40 : 0); if (sc > bs) { bs = sc; best = [x, y]; } }
      if (best) return best;
    }
    let best = null, bd = 1e9;
    for (const s of g.structs) if (s.fac === f && s.built && !STRUCT_TYPES[s.type].block) { const d = dist((s.x + 1) * TILE, (s.y + 1) * TILE, gr.x, gr.y); if (d < bd) { bd = d; best = [(s.x + 1) * TILE, (s.y + 2.5) * TILE]; } }
    for (const s of g.sectors) if (s.owner === f && !s.contested) { const d = dist((s.cx + .5) * TILE, (s.cy + .5) * TILE, gr.x, gr.y) + 30; if (d < bd && d > 40) { bd = d; best = [(s.cx + .5) * TILE, (s.cy + .5) * TILE]; } }
    if (!best) { const sp = g.fac[f].spawns[0]; best = [(sp.tx + .5) * TILE, (sp.ty + .5) * TILE]; }
    return best;
  },
  recruit(g, f, mine) {
    const F = g.fac[f]; if (F.queue.length >= (f === 'pol' && g.arr ? 3 : 1)) return;
    const Pz = f === 'pol' ? PERSONAS[g.fac.pol.aiState.pers] : null;
    const want = Object.assign({}, f === 'rev' ? AI.asm(g).want : Pz ? Pz.want : { agentes: 0.45, escudos: 0.3, movil: 0.15, logistica: 0.1 });
    const big = mine.length >= 6; const maxT = { const: big ? 2 : 1, apoyo: big ? 2 : 1, anim: big ? 2 : 1, logistica: big ? 2 : 1, vigia: 1, infor: 1 };
    if (f === 'rev' && Arrive.on(g)) delete want.manif; // la gente no se compra: llega
    if (f === 'pol' && F.alert >= 2 && (g.night || 0) > 0.3) want.infor = 0.15; else if (f === 'pol') want.infor = want.infor || 0.04;
    const count = {}; for (const gr of mine) count[gr.type] = (count[gr.type] || 0) + 1; const tot = mine.length + 1;
    if (f === 'rev' && (g.night || 0) > 0.3 && !count.vigia) want.vigia = 0.5; // de noche, alguien que vigile
    const opts = Object.keys(want).filter(t => { const T = UNIT_TYPES[t]; return !(T.unlockAlert && F.alert < T.unlockAlert) && (count[t] || 0) < (maxT[t] || 99) && !(g.cfg.mission && MISSIONS[g.cfg.mission].lockTypes && MISSIONS[g.cfg.mission].lockTypes.includes(t)); });
    opts.sort((a, b) => ((count[a] || 0) / tot - want[a]) - ((count[b] || 0) / tot - want[b])); // primero el tipo que más falta
    const t = opts[0]; if (!t) return;
    if (F.res.a >= UNIT_TYPES[t].cost.a) Sim.recruit(g, f, t);
  },
  abilities(g, f, mine, known, D, opt) {
    opt = opt || {}; const allies = opt.allies || mine;
    for (const gr of mine) {
      if (gr.abilityCD > 0 || g.rng.next() > D.ability * (f === 'pol' && !opt.player && PERSONAS[g.fac.pol.aiState.pers] ? PERSONAS[g.fac.pol.aiState.pers].ability : 1)) continue;
      const A = UNIT_TYPES[gr.type].ability;
      if (g.phase && g.phase.k === 'conc' && (A.id === 'carga' || A.id === 'humo' || A.id === 'muro')) continue; // en la concentración nada ofensivo
      const near = known.filter(k => k.vis && dist(k.x, k.y, gr.x, gr.y) < 90);
      let use = false, target = null;
      switch (A.id) {
        case 'humo': { let b = null; for (const k of near) if (dist(k.x, k.y, gr.x, gr.y) < A.range && k.n >= 4 && (!b || k.n > b.n)) b = k; if (b) { use = true; target = [b.x, b.y]; } break; }
        case 'muro': use = gr.combatT > 0 && near.reduce((a, k) => a + k.n, 0) > gr.alive; break;
        case 'carga': { const b = near.find(k => dist(k.x, k.y, gr.x, gr.y) < 70); if (b) { use = true; Orders.issue(g, [gr], { t: 'attack', gid: b.g.id }, false); } break; }
        case 'aguante': use = gr.combatT > 0 && (gr.morale < 55 || gr.members.reduce((a, m) => a + m.hp / m.maxhp, 0) / Math.max(1, gr.alive) < 0.7); break;
        case 'consigna': { const s = sectorAtPx(g, gr.x, gr.y); use = !!s && !s.locked && s.owner !== 'rev' && gr.combatT <= 0; break; }
        case 'batukada': case 'avituallamiento': case 'relevo': { const al = allies.filter(o => dist(o.x, o.y, gr.x, gr.y) < 50); use = al.some(o => o.morale < 45 || o.fatigue > 60 || o.combatT > 0); break; }
        case 'acopio': use = gr.combatT <= 0; break;
        case 'otear': use = !gr.orders.length && g.rng.next() < 0.3; break;
        case 'identificar': use = (g.fac.rev.hidden && g.fac.rev.hidden.length > 0) || near.length > 0 || g.rng.next() < 0.15; break;
      }
      if (use) Abil.request(g, gr, target);
    }
    // cóctel molotov del black bloc: contra grupos numerosos o muros de escudos visibles
    if (opt.player) return;
    for (const gr of mine) { const A2 = UNIT_TYPES[gr.type].ability2; if (!A2 || (g.phase && g.phase.k === 'conc') || (gr.ability2CD || 0) > 0 || g.fac[f].res.m < A2.cost + 10 || g.rng.next() > D.ability * (f === 'rev' ? AI.asm(g).molotov : 1)) continue;
      let b = null, bs = 0; for (const k of known) { if (!k.vis) continue; const d = dist(k.x, k.y, gr.x, gr.y); if (d > A2.range || d < 30) continue; const sc = k.n + (k.g.type === 'escudos' && k.g.abilityT > 0 ? 8 : 0); if (sc > bs) { bs = sc; b = k; } }
      if (b && bs >= 5) Abil.request(g, gr, [b.x, b.y], 2); }
  },
  // vigías: se apostan a medio camino hacia el acceso rival y se apartan si se acerca alguien
  scout(g, f, gr, known) {
    if (known.some(k => dist(k.x, k.y, gr.x, gr.y) < 70)) { if (g.t - (gr.aiT || 0) > 4) { const sp = AI.safePoint(g, f, gr, known); if (sp) Orders.issue(g, [gr], { t: 'move', x: sp[0], y: sp[1] }, false); gr.aiT = g.t; } return; }
    if (gr.orders.length) return;
    if (!gr.post || g.t - (gr.postT || 0) > 90) { const own = g.sectors.filter(q => q.owner === f), esp = g.fac[enemyOf(f)].spawns[0];
      if (own.length && esp) { const S = own[g.rng.int(0, own.length - 1)]; const path = Nav.trace(g, Nav.field(g, [esp.ty * g.md.W + esp.tx]), (S.cx + .5) * TILE, (S.cy + .5) * TILE, 200); const pt = path[Math.floor(path.length * 0.35)]; if (pt) { gr.post = pt; gr.postT = g.t; } } }
    if (gr.post && dist(gr.x, gr.y, gr.post[0], gr.post[1]) > 16) Orders.issue(g, [gr], { t: 'move', x: gr.post[0], y: gr.post[1] }, false);
  },
  // finta: un grupo amaga sobre otro sector para atraer a la policía mientras el resto va al objetivo real
  feint(g, f, combat, known, st) {
    const fe = st.feint;
    if (fe && g.t < fe.until) { const gr = combat.find(x => x.id === fe.gid); if (!gr || gr.morale < 35) fe.until = g.t; return; }
    if ((fe && g.t < fe.next) || combat.length < 3) return;
    const obj = st.obj != null ? g.sectors[st.obj] : null;
    const cand = combat.filter(x => x.type !== 'manif' && x.alive >= 4 && x.combatT <= 0).sort((a, b) => (b.type === 'bloc') - (a.type === 'bloc'))[0];
    let best = null, bs = -1e9;
    if (cand) for (const s of g.sectors) { if (s.locked || s.owner === f || s === obj) continue; if (obj && dist(s.cx, s.cy, obj.cx, obj.cy) < 25) continue;
      let sc = -dist(s.cx, s.cy, cand.x / TILE, cand.y / TILE) / 30; for (const k of known) if (dist(k.x / TILE, k.y / TILE, s.cx, s.cy) < 30) sc += 1; if (sc > bs) { bs = sc; best = s; } }
    if (!best) { st.feint = { gid: null, until: 0, next: g.t + 30 }; return; }
    const pt = AI.sectorPoint(g, best, cand.id); Orders.issue(g, [cand], { t: 'fight', x: pt[0], y: pt[1] }, false);
    st.feint = { gid: cand.id, until: g.t + 40, next: g.t + 100 };
    Timeline.ev(g, 'feint', 'Finta de la revuelta: ' + UNIT_TYPES[cand.type].name + ' amaga sobre ' + best.name, 'rev', pt[0], pt[1]);
  },
  // mejor barrera en el camino entre un sector propio y el acceso rival: de lado a lado de la calle, donde más rodeo impone
  // se evalúa por pasos (una posición candidata en cada reacción) para no dar tirones:
  // devuelve undefined mientras sigue evaluando, y al final el plan o null
  barrierPlan(g, f, S, espawn) {
    const st = g.fac[f].aiState, W = g.md.W; let J = st.barJob;
    if (!J || J.sid !== S.id) { const path = Nav.trace(g, Nav.field(g, [espawn.ty * W + espawn.tx]), (S.cx + .5) * TILE, (S.cy + .5) * TILE, 260);
      if (path.length < 4) { st.barJob = null; return null; }
      st.barJob = { sid: S.id, pts: [0.05, 0.12, 0.2, 0.3].map(al => [al, path[Math.min(path.length - 1, Math.max(1, Math.floor(path.length * al)))]]), k: 0, best: null }; return undefined; }
    if (J.k < J.pts.length) { const [al, pt] = J.pts[J.k++]; const types = f === 'rev' ? ['barr_r', 'barr_l'] : ['valla'];
      if (!g.structs.some(q => q.fac === f && STRUCT_TYPES[q.type].block && dist(...Build.mid(g, q), pt[0], pt[1]) < 12 * TILE))
        for (const t of types) { const p = Build.autoLine(g, f, t, pt[0] / TILE, pt[1] / TILE, false); if (!p || p.partial || !Build.checkLine(g, f, p).ok) continue;
          let v; if (STRUCT_TYPES[t].low) { if (al > 0.12) continue; v = 30; } else { const sc = Build.score(g, f, p); if (!sc || sc.extra < 40) continue; v = Math.min(sc.extra, 400) - p.cost * 0.1; }
          if (!J.best || v > J.best.v) J.best = { p, v }; break; }
      return undefined; }
    st.barJob = null; return J.best ? J.best.p : null;
  },
  // ¿compensa derribar una barrera rival o es mejor rodearla? (rodeo de un lado a otro de la barrera)
  worthDemolish(g, f, s) {
    const ev = s.aiEval || (s.aiEval = {}); const e = ev[f]; if (e && g.t - e.t < 10) return e.v;
    let v = true;
    if (s.line) { const W = g.md.W, mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2;
      const a = Nav.nearestFree(g, Math.floor(mx + s.nx * 2.5), Math.floor(my + s.ny * 2.5), 2), b = Nav.nearestFree(g, Math.floor(mx - s.nx * 2.5), Math.floor(my - s.ny * 2.5), 2);
      if (a && b) { const d = Nav.field(g, [b[1] * W + b[0]])[a[1] * W + a[0]]; const detour = d === UNREACH ? Infinity : (d - Math.hypot(a[0] - b[0], a[1] - b[1])) * M_PER_TILE;
        v = STRUCT_TYPES[s.type].low ? (s.covN || 0) >= 3 || detour > 60 : detour > 60; } }
    ev[f] = { t: g.t, v }; return v;
  },
  builders(g, f, mine, known, D) {
    const F = g.fac[f]; const foe = enemyOf(f);
    for (const b of mine) if (UNIT_TYPES[b.type].builder && b.combatT > 0 && known.some(k => dist(k.x, k.y, b.x, b.y) < 70)) { const safe = AI.safePoint(g, f, b, known); if (safe) Orders.issue(g, [b], { t: 'move', x: safe[0], y: safe[1] }, false); }
    const builders = mine.filter(x => UNIT_TYPES[x.type].builder && !x.orders.length);
    // reacción a barreras del rival que ha visto: derribarlas
    // barreras del rival que ha visto: derribarlas solo si rodearlas sale caro
    const enemyBarriers = g.structs.filter(s => s.fac === foe && s.seen[f] && STRUCT_TYPES[s.type].block);
    for (const s of enemyBarriers) {
      const mp = Build.mid(g, s); const S = sectorAtPx(g, mp[0], mp[1]); if (S && S.locked) continue;
      const already = mine.some(x => x.orders[0] && x.orders[0].t === 'hit' && x.orders[0].sid === s.id); if (already) continue;
      const cands = mine.filter(x => !UNIT_TYPES[x.type].aura && !UNIT_TYPES[x.type].builder && x.combatT <= 0).sort((a, b) => ((b.type === 'escudos' || b.type === 'bloc') - (a.type === 'escudos' || a.type === 'bloc')) || dist(a.x, a.y, mp[0], mp[1]) - dist(b.x, b.y, mp[0], mp[1]));
      if (!cands[0] || dist(cands[0].x, cands[0].y, mp[0], mp[1]) >= 260) continue;
      if (s.built && !AI.worthDemolish(g, f, s)) continue;
      Orders.issue(g, [cands[0]], { t: 'hit', sid: s.id }, false); F.aiState.tasks[cands[0].id] = { kind: 'demolish', t: g.t };
    }
    // proyectos propios sin constructor: asignar
    for (const s of g.structs) if (s.fac === f && !s.built && !mine.some(x => x.orders[0] && x.orders[0].sid === s.id)) { const b = builders.shift(); if (b) Orders.issue(g, [b], { t: 'build', sid: s.id }, false); }
    for (const b of builders) {
      const own = g.sectors.filter(s => s.owner === f && !s.locked);
      const espawn = g.fac[foe].spawns[0];
      const myStructs = g.structs.filter(s => s.fac === f);
      const nBar = myStructs.filter(s => STRUCT_TYPES[s.type].block).length;
      let done = false;
      // 1) barrera perpendicular a la calle, en el cuello de botella del acceso al sector propio más expuesto
      const Pz = f === 'pol' ? PERSONAS[F.aiState.pers] : null;
      if (F.aiState.barJob) { const S = g.sectors[F.aiState.barJob.sid]; const p = AI.barrierPlan(g, f, S, espawn); if (p) { const r = Build.place(g, f, p.type, p, [b]); if (r.ok) done = true; } }
      else if (nBar < (Pz ? Pz.maxBar : 2) + own.length && own.length && g.rng.next() < (Pz ? Pz.barrier : 0.7) && g.t - (F.aiState.barT || -99) > 10) {
        F.aiState.barT = g.t;
        const S = own.slice().sort((a, c) => dist(a.cx, a.cy, espawn.tx, espawn.ty) - dist(c.cx, c.cy, espawn.tx, espawn.ty))[0];
        AI.barrierPlan(g, f, S, espawn); // empieza la evaluación
      }
      // 1b) revuelta: punto de reunión en el corazón de un sector propio que se está perdiendo por abandono
      if (!done && f === 'rev' && structsOf(g, f).includes('reunion') && F.res.m >= STRUCT_TYPES.reunion.cost) {
        const S = own.find(q => q.decay && q.p < 95 && !g.structs.some(st => st.fac === f && !st.built && sectorAtPx(g, ...Build.mid(g, st)) === q));
        if (S) for (let k = 0; k < 10 && !done; k++) { const r = Build.place(g, f, 'reunion', S.cx + g.rng.int(-4, 4), S.cy + g.rng.int(-4, 4), false, [b]); if (r.ok) done = true; }
      }
      // 2) instalación de apoyo en un sector propio
      if (!done && own.length && g.rng.next() < 0.5) {
        const types = (f === 'rev' ? ['reunion', 'altavoz', 'apoyo_e', 'olla'] : ['mando', 'relevo_e']).filter(t2 => structsOf(g, f).includes(t2));
        const t = types.find(t2 => !myStructs.some(s => s.type === t2) && F.res.m >= STRUCT_TYPES[t2].cost);
        if (t) { const S = own.find(s => s.bonus === 'clave') || own[0]; for (let k = 0; k < 10 && !done; k++) { const r = Build.place(g, f, t, S.cx + g.rng.int(-4, 4), S.cy + g.rng.int(-4, 4), false, [b]); if (r.ok) done = true; } }
      }
      // 3) desmontar mobiliario o retirar escombros cercanos
      if (!done) {
        let best = null, bd = 140;
        const danger = (x, y) => known.some(k => dist(k.x, k.y, x, y) < 80);
        for (const d of g.debris) { if (danger((d.x + .5) * TILE, (d.y + .5) * TILE)) continue; const dd = dist((d.x + .5) * TILE, (d.y + .5) * TILE, b.x, b.y); if (dd < bd) { bd = dd; best = { did: d.id }; } }
        if (f === 'rev' || !best) for (const p of g.props) if (p.state < 3 && (p.type === 'bin' || p.type === 'car' || p.type === 'bench')) { const S = g.sectors[g.sid[p.y * g.md.W + p.x]]; if (!S || S.owner !== f || danger((p.x + .5) * TILE, (p.y + .5) * TILE)) continue; const dd = dist((p.x + .5) * TILE, (p.y + .5) * TILE, b.x, b.y); if (dd < bd) { bd = dd; best = { pid: p.id }; } }
        if (best) Orders.issue(g, [b], Object.assign({ t: 'interact' }, best), false);
        else if (own.length && g.rng.next() < 0.3) { const S = g.rng.pick(own); Orders.issue(g, [b], { t: 'move', x: (S.cx + .5) * TILE, y: (S.cy + .5) * TILE }, false); }
      }
    }
  }
};

