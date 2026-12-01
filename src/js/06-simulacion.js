// =====================================================================
// SIMULACIÓN — paso fijo: grupos, personajes, combate, moral, sectores,
// recursos, construcción, destrucción, efectos, victoria
// =====================================================================
const HASH = 16;
const Sim = {
  step(g) {
    if (g.over) return;
    const dt = TICK; g.t += dt; g.tick++;
    Sim.buildHash(g);
    // grupos pendientes de recalcular su campo de flujo (escalonado)
    let budget = 3; for (const gr of g.groups) if (gr.fieldDirty && budget > 0) { gr.fieldDirty = false; Sim.refreshField(g, gr); budget--; }
    for (const gr of g.groups) if (!gr.dead) Sim.updateGroup(g, gr, dt);
    for (const m of g.members) Sim.updateMember(g, m, dt);
    Sim.updateLeavers(g, dt);
    Sim.updateProjectiles(g, dt);
    Sim.updateEffects(g, dt);
    if (g.tick % 8 === 0) { Sim.slowTick(g, 8 * dt); }
    if (g.tick % 15 === 0) Vis.update(g);
    if (g.tick % 30 === 0) { Sim.secondTick(g); }
    if (g.tick % 60 === 0) Timeline.snap(g);
    Drone.update(g, dt); Npc.update(g, dt); Npc.aid(g, dt);
    if (g.hs) HotSeat.tick(g);
    for (const f of ['rev', 'pol']) if (g.fac[f].ai) AI.update(g, f, dt);
    if (g.tick % 30 === 15) Sim.cleanup(g);
    if (g.tutorial) Tutorial.update(g);
    for (const gr of g.groups) if (!gr.dead) gr.morale = clamp(gr.morale, 0, 100); // el combate y las habilidades pueden sumar o restar tras el límite
  },
  note(g, text, kind, fac, ex) { const n = { text, kind: kind || 'info', fac: fac || 'all', t: g.t, id: (g.noteId = (g.noteId || 0) + 1) };
    if (ex) { n.x = ex.x; n.y = ex.y; n.crit = !!ex.pause; if (!g.demo && (n.fac === 'all' || n.fac === g.cfg.faction)) { Alerts.ping(g, n.x, n.y); Tips.show(g, 'alert'); if (ex.pause) Alerts.autoPause(g, text); } }
    g.notes.push(n); if (g.notes.length > 60) g.notes.shift(); },

  // ------------------------------------------------------------------ índice espacial
  buildHash(g) {
    const cw = Math.ceil(g.md.W * TILE / HASH), ch = Math.ceil(g.md.H * TILE / HASH);
    if (!g.hHead || g.hHead.length !== cw * ch) { g.hHead = new Int32Array(cw * ch); g.hcw = cw; g.hch = ch; }
    if (!g.hNext || g.hNext.length < g.members.length) g.hNext = new Int32Array(g.members.length * 2 + 64);
    g.hHead.fill(-1);
    const ms = g.members;
    for (let i = 0; i < ms.length; i++) { const m = ms[i]; if (m.down || m.dead) continue; const cx = clamp((m.x / HASH) | 0, 0, cw - 1), cy = clamp((m.y / HASH) | 0, 0, ch - 1); const c = cy * cw + cx; g.hNext[i] = g.hHead[c]; g.hHead[c] = i; }
  },
  near(g, x, y, r, fn) { // llama fn(member) para los cercanos
    const cw = g.hcw, ch = g.hch; const x0 = clamp(((x - r) / HASH) | 0, 0, cw - 1), x1 = clamp(((x + r) / HASH) | 0, 0, cw - 1), y0 = clamp(((y - r) / HASH) | 0, 0, ch - 1), y1 = clamp(((y + r) / HASH) | 0, 0, ch - 1);
    const r2 = r * r, ms = g.members;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { let i = g.hHead[cy * cw + cx]; while (i >= 0) { const m = ms[i]; if (m && dist2(m.x, m.y, x, y) <= r2) { if (fn(m) === false) return; } i = g.hNext[i]; } }
  },

  // ------------------------------------------------------------------ grupos
  updateGroupCenter(g, gr) {
    let sx = 0, sy = 0, n = 0; for (const m of gr.members) if (!m.down) { sx += m.x; sy += m.y; n++; }
    if (n) { gr.x = sx / n; gr.y = sy / n; } gr.alive = n; return n;
  },
  goalOf(g, gr) { // punto objetivo del grupo en píxeles
    const o = gr.orders[0];
    if (!o) return gr.anchor;
    switch (o.t) {
      case 'move': case 'fight': case 'hold': return [o.x, o.y];
      case 'regroup': return [o.x, o.y];
      case 'attack': { const tg = g.groups.find(x => x.id === o.gid); if (!tg || tg.dead) return null; if (tg.vis[gr.fac]) { o.lx = tg.x; o.ly = tg.y; } return [o.lx, o.ly]; }
      case 'follow': { const tg = g.groups.find(x => x.id === o.gid); if (!tg || tg.dead || tg.fac !== gr.fac) return null; const d = 14 + Math.sqrt(tg.alive) * 3, px = tg.x - Math.cos(tg.head) * d, py = tg.y - Math.sin(tg.head) * d; return Nav.blockedPx(g, px, py) ? [tg.x, tg.y] : [px, py]; }
      case 'push': { const ob = Push.obj(g, o); return ob ? Push.behind(g, ob, o) : null; }
      case 'hit': case 'build': case 'interact': { const ob = Sim.objOf(g, o); if (!ob) return null; return [(ob.x + ob.w / 2) * TILE, (ob.y + ob.h / 2) * TILE]; }
    }
    return null;
  },
  objOf(g, o) {
    if (o.sid) return g.structs.find(s => s.id === o.sid) || null;
    if (o.pid) return g.props.find(p => p.id === o.pid && p.state < 3) || null;
    if (o.did) return g.debris.find(d => d.id === o.did) || null;
    return null;
  },
  refreshField(g, gr) {
    const o = gr.orders[0]; const goal = Sim.goalOf(g, gr);
    if (!goal) { gr.field = null; return; }
    let goals;
    if (o && (o.t === 'hit' || o.t === 'build' || o.t === 'interact')) {
      const ob = Sim.objOf(g, o); if (!ob) { gr.field = null; return; }
      goals = Build.adjGoals(g, ob);
      if (!goals.length) { const nf = Nav.nearestFree(g, ob.x, ob.y, 6); if (nf) goals.push(nf[1] * g.md.W + nf[0]); }
    } else {
      const nf = Nav.nearestFree(g, Math.floor(goal[0] / TILE), Math.floor(goal[1] / TILE), 10); if (!nf) { gr.field = null; return; }
      goals = [nf[1] * g.md.W + nf[0]];
    }
    gr.field = Nav.field(g, goals); gr.fieldGoal = goal.slice(); gr.fieldVer = g.navVersion;
    // ¿alcanzable?
    const tx = Math.floor(gr.x / TILE), ty = Math.floor(gr.y / TILE);
    if (gr.field[ty * g.md.W + tx] === UNREACH) {
      const nf = Nav.nearestFree(g, tx, ty, 4);
      if (!nf || gr.field[nf[1] * g.md.W + nf[0]] === UNREACH) { gr.unreach = (gr.unreach || 0) + 1; } else gr.unreach = 0;
    } else gr.unreach = 0;
  },
  groupSpeed(g, gr) {
    const T = UNIT_TYPES[gr.type]; let s = T.speed * (1 - gr.fatigue * 0.004) * (FORMS[gr.form] || FORMS.bloque).speed * (1 - clamp((gr.alive - 10) / 80, 0, 0.2));
    if (gr.mass) s *= clamp((gr.wdt || 6) / (2 + Math.sqrt(tot(gr)) * 0.6), 0.35, 1); // una multitud avanza más despacio cuanto más estrecha es la calle
    if (gr.type === 'movil' && gr.abilityT > 0) s *= 2.4;
    const i = Math.floor(gr.ay / TILE) * g.md.W + Math.floor(gr.ax / TILE);
    if (g.lowc[i]) s *= 0.35; else if (g.slow && g.slow[i]) s *= 0.6; else if (g.md.terr[i] === T_GRASS) s *= 0.92;
    if (gr.detainT > 0) s *= 0.05; // custodiando a un detenido
    if (Neigh.hostileFor(g, gr, g.sectors[g.sid[i]])) s *= 0.85;
    if (gr.type === 'movil' && City.on(g) && !g.city.traffic) s *= 0.8; // tráfico cortado
    { const Sk = g.sectors[g.sid[i]]; if (gr.type === 'movil' && Sk && Sk.kind === 'estrecho') s *= 0.7; } // calles estrechas // calles hostiles: el vecindario entorpece
    for (const c of g.clouds) if (c.fac !== gr.fac && dist2(gr.ax, gr.ay, c.x, c.y) < c.r * c.r) { s *= 0.8; break; }
    s *= 0.9; const o = gr.orders[0];
    if (o && o.sync && !gr._syncIn) { // avance en línea: todos al paso del más lento, y quien se adelanta espera
      let mn = s, far = 0; const rem = q => { const p = q.orders[0]; return p && p.sync === o.sync ? dist(q.ax, q.ay, p.x, p.y) : 0; };
      for (const q of g.groups) { if (q === gr || q.dead || !q.orders[0] || q.orders[0].sync !== o.sync) continue; q._syncIn = true; mn = Math.min(mn, Sim.groupSpeed(g, q)); q._syncIn = false; far = Math.max(far, rem(q)); }
      s = mn; if (far - rem(gr) > 14) s *= 0.3; }
    return s;
  },
  // punto de aproximación a un objeto (barricada, coche, proyecto…)
  objApproach(g, gr, o, ob) {
    if (o.ap && !Nav.blockedPx(g, o.ap[0], o.ap[1]) && !(ob.line && g.t - (o.apT || 0) > 3)) return o.ap;
    const p = Build.objPoint(g, ob, gr.ax, gr.ay, o.t); const x = p[0] + clamp(gr.ax - p[0], -6, 6), y = p[1] + clamp(gr.ay - p[1], -6, 6);
    const nf = Nav.nearestFree(g, Math.floor(x / TILE), Math.floor(y / TILE), 6); o.ap = nf ? [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE] : [gr.ax, gr.ay]; o.apT = g.t;
    return o.ap;
  },
  updateGroup(g, gr, dt) {
    const n = Sim.updateGroupCenter(g, gr);
    if (n === 0) { if (!gr.members.some(m => m.down > 0 && !m.dead)) { g.fac[gr.fac].stats.groupsLost++; Sim.note(g, UNIT_TYPES[gr.type].name + ': grupo fuera de combate', gr.fac === g.cfg.faction ? 'bad' : 'good', null, { x: gr.x, y: gr.y }); Sim.removeGroup(g, gr, 'vacío'); } return; }
    if (gr.abilityCD > 0) gr.abilityCD -= dt; if (gr.abilityT > 0) gr.abilityT -= dt;
    if (gr.combatT > 0) gr.combatT -= dt;
    if (gr.pendingAbility) { const pa = gr.pendingAbility; gr.pendingAbility = null; Abil.apply(g, gr, pa.target); }
    if (gr.ability2CD > 0) gr.ability2CD -= dt;
    if (gr.pendingAbility2) { const pa = gr.pendingAbility2; gr.pendingAbility2 = null; Abil.apply2(g, gr, pa.target); }
    if (!gr.form) Form.init(gr);
    if (gr.ax == null || isNaN(gr.ax)) { gr.ax = gr.x; gr.ay = gr.y; }
    if (gr.layoutN !== n || gr.layoutForm !== gr.form) Form.layout(g, gr);
    // retraso de la formación: distancia media de los integrantes a su hueco
    let lag = 0, cnt = 0; for (const m of gr.members) if (!m.down && !m.target && m.slx != null) { lag += dist(m.x, m.y, m.slx, m.sly); cnt++; } gr.lag = cnt ? lag / cnt : 0;
    const muro = gr.type === 'escudos' && gr.abilityT > 0;
    const o = gr.orders[0];
    if (!o) {
      if (gr.travelForm) Form.autoTravel(g, gr, null, 0);
      gr.action = gr.combatT > 0 ? 'Combatiendo' : gr.morale < 20 ? 'Vacilando' : 'En posición · ' + FORMS[gr.form].name.toLowerCase();
      gr.head = Form.turn(gr.head, gr.face, 2.2 * dt); gr.field = null; gr.anchor = [gr.ax, gr.ay];
      return;
    }
    const goal = Sim.goalOf(g, gr);
    if (!goal) { Sim.finishOrder(g, gr); return; }
    if (!gr.field || dist(goal[0], goal[1], gr.fieldGoal[0], gr.fieldGoal[1]) > 28) { if (g.tick % 10 === gr.id % 10 || !gr.field) Sim.refreshField(g, gr); }
    if (gr.unreach > 0 && o.t !== 'attack' && o.t !== 'follow') { if (gr.fac === g.cfg.faction) Sim.note(g, 'Destino inalcanzable para ' + UNIT_TYPES[gr.type].name, 'warn', gr.fac, { x: gr.x, y: gr.y }); gr.unreach = 0; Sim.finishOrder(g, gr); return; }
    let dest = goal; let ob = null;
    if (o.t === 'hit' || o.t === 'build' || o.t === 'interact') { ob = Sim.objOf(g, o); if (ob) dest = Sim.objApproach(g, gr, o, ob); }
    if (gr.ordT > 0) { gr.ordT -= dt; gr.action = 'Pasando la voz'; gr.anchor = [gr.ax, gr.ay]; return; }
    // --- avance del ancla de la formación
    const dd = dist(gr.ax, gr.ay, dest[0], dest[1]);
    Form.autoTravel(g, gr, o, dd);
    if (o.t === 'regroup') {
      gr.action = 'Reagrupándose'; gr.head = Form.turn(gr.head, gr.face, 2.2 * dt);
      if (gr.lag < 6 || (o.tt = (o.tt || 0) + dt) > 8) Sim.finishOrder(g, gr); return;
    }
    // rescate: con orden de avanzar y 15 s sin moverse, el ancla vuelve al grupo y se recalcula la ruta (p. ej., si saltó al otro lado de una valla)
    if ((o.t === 'move' || o.t === 'fight' && gr.combatT <= 0) && dd > 30) { if (gr._pt == null || dist(gr.x, gr.y, gr._px, gr._py) > 6) { gr._px = gr.x; gr._py = gr.y; gr._pt = g.t; }
      else if (g.t - gr._pt > 15) { gr.ax = gr.x; gr.ay = gr.y; gr.fieldDirty = true; gr._pt = g.t; } } else gr._pt = null;
    if (dd > 2.5 && !muro) {
      let dir = null;
      if (dd < 140 && Nav.los(g, gr.ax, gr.ay, dest[0], dest[1], 'move')) dir = [(dest[0] - gr.ax) / dd, (dest[1] - gr.ay) / dd];
      else if (gr.field) dir = Nav.flowDir(g, gr.field, gr.ax, gr.ay);
      if (!dir) dir = [(dest[0] - gr.ax) / dd, (dest[1] - gr.ay) / dd];
      const want = Math.atan2(dir[1], dir[0]);
      const finalFace = o.face != null ? o.face : want;
      gr.head = Form.turn(gr.head, dd < 20 ? finalFace : want, 2.2 * dt);
      let k = gr.lag > 28 ? 0.1 : gr.lag > 16 ? 0.55 : 1;
      if (k < 1) { gr.lagT = (gr.lagT || 0) + dt; if (gr.lagT > 6) k = 1; } else gr.lagT = 0; // no esperar indefinidamente a un rezagado enganchado
      if (o.t === 'fight' && gr.combatT > 0) k = 0; // el avance combativo se detiene a pelear
      if (o.t === 'attack' && gr.combatT > 0) k *= 0.4;
      const step = Math.min(Sim.groupSpeed(g, gr) * k * (o.t === 'follow' && dd > 24 ? 1.25 : 1) * dt, dd); // quien escolta acelera si se queda atrás
      const nx = gr.ax + dir[0] * step, ny = gr.ay + dir[1] * step;
      if (!Nav.blockedPx(g, nx, ny)) { gr.ax = nx; gr.ay = ny; }
      else { const nf = Nav.nearestFree(g, Math.floor(nx / TILE), Math.floor(ny / TILE), 3); if (nf) { gr.ax = (nf[0] + .5) * TILE; gr.ay = (nf[1] + .5) * TILE; } }
    } else if (!muro) { gr.ax = dest[0]; gr.ay = dest[1]; if (o.face != null) gr.head = Form.turn(gr.head, o.face, 2.2 * dt); }
    gr.anchor = [gr.ax, gr.ay];
    const headOk = o.face == null || Math.abs(((o.face - gr.head + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.25;
    switch (o.t) {
      case 'move': case 'fight': case 'hold':
        gr.action = o.t === 'fight' ? (gr.combatT > 0 ? 'Combatiendo' : 'Avance combativo') : 'Desplazándose en ' + FORMS[gr.form].name.toLowerCase() + (gr.travelForm ? ' (auto)' : '');
        if (dd <= 2.5 && headOk && (gr.lag < 10 || (o.nearT = (o.nearT || 0) + dt) > 5)) Sim.finishOrder(g, gr);
        break;
      case 'follow': { const tg = g.groups.find(x => x.id === o.gid); if (!tg || tg.dead) { Sim.finishOrder(g, gr); break; } gr.action = 'Acompañando a ' + UNIT_TYPES[tg.type].name; if (dd <= 2.5) gr.head = Form.turn(gr.head, tg.head, 2.2 * dt); break; }
      case 'push': { const ob = Push.obj(g, o); if (!ob) { Sim.finishOrder(g, gr); break; }
        const c = Push.center(g, ob); gr.action = 'Empujando ' + Push.name(ob);
        if (dist(c[0], c[1], o.x, o.y) < TILE * 0.9) { Sim.finishOrder(g, gr); break; }
        if (dd < 12 && gr.lag < 16 && gr.combatT <= 0) { o.pp = (o.pp || 0) + Push.speed(ob) * dt;
          if (o.pp >= TILE) { o.pp = 0; if (Push.step(g, gr, o, ob)) o.stuck = 0; else if ((o.stuck = (o.stuck || 0) + 1) >= 3) { if (gr.fac === g.cfg.faction) Sim.note(g, 'No se puede empujar más: algo lo bloquea', 'warn', gr.fac, { x: c[0], y: c[1] }); Sim.finishOrder(g, gr); } } }
        break; }
      case 'attack': { const tg = g.groups.find(x => x.id === o.gid); if (!tg || tg.dead) { Sim.finishOrder(g, gr); break; } gr.action = 'Atacando a ' + UNIT_TYPES[tg.type].name;
        if (!tg.vis[gr.fac] && dd < 20) { Sim.finishOrder(g, gr); } break; }
      case 'hit': { if (!ob || (ob.hp <= 0) || (o.pid && ob.state >= 2)) { Sim.finishOrder(g, gr); break; } gr.action = 'Derribando ' + (o.sid ? STRUCT_TYPES[ob.type].name.toLowerCase() : PROP_TYPES[ob.type].name.toLowerCase()); break; }
      case 'build': { const s = ob; if (!s || s.fac !== gr.fac || (s.built && (s.hp >= s.maxhp || g.fac[gr.fac].res.m < 1))) { Sim.finishOrder(g, gr); break; } gr.action = s.built ? 'Reparando' : 'Construyendo ' + Math.floor(s.prog * 100) + '%'; break; }
      case 'interact': { if (!ob) { Sim.finishOrder(g, gr); break; } gr.action = o.did ? 'Retirando escombros' : 'Desmontando ' + PROP_TYPES[ob.type].name.toLowerCase(); break; }
    }
  },
  finishOrder(g, gr) {
    const o = gr.orders.shift();
    if (o && (o.t === 'move' || o.t === 'fight' || o.t === 'regroup' || o.t === 'hold')) { gr.face = o.face != null ? o.face : gr.head;
      if (o.face == null && !gr.orders.length && !g.fac[gr.fac].ai) { let b = null, bd = 220 * 220; for (const e of g.groups) if (!e.dead && e.fac !== gr.fac && e.vis[gr.fac]) { const d = dist2(e.x, e.y, gr.x, gr.y); if (d < bd) { bd = d; b = e; } } if (b) gr.face = Math.atan2(b.y - gr.y, b.x - gr.x); } }
    else gr.face = gr.head;
    gr.field = null; gr.anchor = [gr.ax, gr.ay];
    if (gr.orders.length) Sim.refreshField(g, gr);
    for (const m of gr.members) if (m.target && m.target.obj) m.target = null;
  },
  removeGroup(g, gr, why) {
    gr.dead = true; gr.members.length = 0;
    g.sel = g.sel.filter(x => x !== gr);
    for (const k in g.hot) g.hot[k] = g.hot[k].filter(x => x !== gr);
  },
  // dispersión (revuelta) o retirada (policía)
  disperse(g, gr) {
    if (gr.dead) return;
    const T = UNIT_TYPES[gr.type];
    const F = g.fac[gr.fac];
    for (let k = 0; k < Math.min(gr.mass || 0, 40); k++) { const a = g.rng.next() * 6.283; g.leavers.push({ x: gr.x - Math.cos(gr.head) * 14 + Math.cos(a) * 10, y: gr.y - Math.sin(gr.head) * 14 + Math.sin(a) * 10, fac: gr.fac, type: gr.type, var: k, dir: 2, phase: 0, t: g.rng.next() * 2, tx: gr.x + Math.cos(a) * 200, ty: gr.y + Math.sin(a) * 200, run: true }); }
    for (const m of gr.members) if (!m.down) { if (gr.fac === 'rev' && g.rng.next() < 0.35) Traces.add(g, g.rng.next() < 0.5 ? 'sign' : 'flyer', m.x + (g.rng.next() - .5) * 6, m.y); Sim.makeLeaver(g, m, gr.fac === 'pol', gr.fac === 'rev'); }
    Timeline.ev(g, 'disp', T.name + (gr.fac === 'rev' ? ' se dispersa' : ' se retira'), enemyOf(gr.fac), gr.x, gr.y);
    if (gr.fac === 'rev') Returns.add(g, gr);
    Pickup.onDisperse(g, gr);
    if (gr.fac === 'rev') { Sim.note(g, T.name + ' se dispersa' + (gr.fac === g.cfg.faction ? '' : ' (revuelta)'), gr.fac === g.cfg.faction ? 'bad' : 'good', null, { x: gr.x, y: gr.y }); F.res.a += gr.alive * 1.0; }
    else { Sim.note(g, T.name + ' se retira por falta de moral' + (gr.fac === g.cfg.faction ? '' : ' (policía)'), gr.fac === g.cfg.faction ? 'bad' : 'good', null, { x: gr.x, y: gr.y }); F.res.a += T.cost.a * 0.2; }
    F.stats.groupsLost++; g.fac[enemyOf(gr.fac)].stats.dispersed++;
    Sim.panic(g, gr, gr.x, gr.y, 80, 6);
    for (const m of gr.members) m.dead = true;
    Sim.removeGroup(g, gr, 'disperso');
  },
  panic(g, src, x, y, r, amount) { for (const o of g.groups) if (o !== src && !o.dead && o.fac === src.fac && dist2(o.x, o.y, x, y) < r * r) o.morale -= amount; },
  makeLeaver(g, m, toSpawn, scatter) {
    m.dead = true; m.down = 0;
    let tx, ty;
    if (scatter) { const a = Math.atan2(m.y - m.g.y, m.x - m.g.x) + (g.rng.next() - 0.5) * 2.4; tx = m.x + Math.cos(a) * 160; ty = m.y + Math.sin(a) * 160; } // huyen en todas direcciones
    else if (toSpawn && g.fac[m.fac].spawns.length) { const sp = g.fac[m.fac].spawns[0]; tx = (sp.tx + 0.5) * TILE; ty = (sp.ty + 0.5) * TILE; }
    else { // borde más cercano
      const W = g.md.W * TILE, H = g.md.H * TILE; const ds = [m.x, W - m.x, m.y, H - m.y]; const k = ds.indexOf(Math.min(...ds));
      tx = k === 0 ? -20 : k === 1 ? W + 20 : m.x; ty = k === 2 ? -20 : k === 3 ? H + 20 : m.y; }
    g.leavers.push({ x: m.x, y: m.y, fac: m.fac, type: m.type, var: m.var, dir: m.dir, phase: m.phase, t: 0, tx, ty, run: !!scatter });
    if (g.leavers.length > 220) g.leavers.shift();
  },

  // ------------------------------------------------------------------ personajes
  updateMember(g, m, dt) {
    if (m.dead) return;
    if (m.down > 0) { const wait = m.medic && !m.detained && (m.waitT = (m.waitT || 0) + dt) < 12; m.down -= wait ? 0 : dt; if (wait && m.down < 0.3) m.down = 0.3; // espera (un tiempo) a que Cuidados o Logística lo levante
    if (!Nav.blockedPx(g, m.x + m.kx * dt, m.y)) m.x += m.kx * dt; else m.kx = 0; if (!Nav.blockedPx(g, m.x, m.y + m.ky * dt)) m.y += m.ky * dt; else m.ky = 0; m.kx *= 0.85; m.ky *= 0.85; if (m.down <= 0) { if (m.vip === 'port') Chars.lose(g, m, !!m.detained); if (m.detained) { m.dead = true; Fx.arrest(g, m); g.detained = (g.detained || 0) + 1; g.fac.rev.stats.detained = (g.fac.rev.stats.detained || 0) + 1; Opinion.add(g, DETAIN.op, 'detenciones', m.x, m.y); Fx.text(g, m.x, m.y - 8, I18n.t('DETENIDO'), '#9fd4ff'); } else { Sim.makeLeaver(g, m, m.fac === 'pol'); Hurt.add(g, m); } m.g.members = m.g.members.filter(x => x !== m); } return; }
    const gr = m.g, T = UNIT_TYPES[m.type];
    m.animT -= dt; m.atkT -= dt; m.tgtT -= dt; if (m.rangedT > 0) m.rangedT -= dt; if (m.chargeHit > 0) m.chargeHit -= dt;
    m.st = Math.min(100, m.st + dt * (gr.combatT > 0 ? 6 : 18));
    if ((m.anim === 'hit' || m.anim === 'block' || m.anim === 'strike') && m.animT <= 0) m.anim = 'idle';
    const o = gr.orders[0]; const ot = o ? o.t : 'idle';
    const muro = gr.type === 'escudos' && gr.abilityT > 0;
    // --- fase de ataque en curso
    if (m.anim === 'windup') {
      if (m.animT <= 0) { Sim.resolveStrike(g, m); m.anim = 'strike'; m.animT = 0.16; m.atkT = T.interval * g.rng.range(0.9, 1.15); }
      Sim.integrate(g, m, 0, 0, dt); return;
    }
    // --- adquisición de objetivo
    if (m.tgtT <= 0) { m.tgtT = 0.25 + g.rng.next() * 0.15; Sim.acquire(g, m, ot, o); }
    let vx = 0, vy = 0; const spd = Sim.speedOf(g, m, gr);
    const tg = m.target;
    if (tg && tg.m) {
      const e = tg.m;
      if (e.dead || e.down) { m.target = null; }
      else {
        const dx = e.x - m.x, dy = e.y - m.y, d = Math.hypot(dx, dy);
        m.dir = dir8(dx, dy);
        if (T.ranged && d > T.ranged.min && d <= T.ranged.range && (m.rangedT || 0) <= 0 && m.st > 6 && Nav.los(g, m.x, m.y, e.x, e.y, 'sight')) {
          Sim.throwStone(g, m, e); vx = 0; vy = 0; }
        else if (T.ranged && d > T.ranged.min && d <= T.ranged.range && ot !== 'attack' && Nav.los(g, m.x, m.y, e.x, e.y, 'sight')) { vx = 0; vy = 0; } // mantiene la distancia entre lanzamientos
        else if (d > T.range) { if (!muro) { const st = (ot === 'fight' || ot === 'attack') ? 'agresiva' : gr.stance; const lim = ot === 'attack' ? 110 : st === 'agresiva' ? 70 : 20; const ax = m.slx != null ? m.slx : gr.x, ay = m.sly != null ? m.sly : gr.y; if (dist(e.x, e.y, ax, ay) > lim + T.range) m.target = null; else { vx = dx / d * spd; vy = dy / d * spd; } } else m.target = null; }
        else if (m.atkT <= 0 && m.st > 6) { m.anim = 'windup'; m.animT = T.windup; m.st -= 8; m.strikeAt = e; gr.combatT = 3; if (!g.clash1 && e.fac !== m.fac) { g.clash1 = true; Moment.fire(g, 'clash', e.x, e.y); } }
      }
    } else if (tg && tg.obj) {
      const ob = tg.obj; // estructura, mobiliario o escombro
      const [cx, cy] = Build.objPoint(g, ob, m.x, m.y, tg.kind);
      const dx = cx - m.x, dy = cy - m.y, d = Math.hypot(dx, dy);
      if (d > 6) { const fd = gr.field && d > 10 ? Nav.flowDir(g, gr.field, m.x, m.y) : null; if (fd && !Nav.los(g, m.x, m.y, cx, cy, 'move')) { vx = fd[0] * spd; vy = fd[1] * spd; } else { vx = dx / (d || 1) * spd; vy = dy / (d || 1) * spd; } }
      else { m.dir = dir8(dx || 0.01, dy); if (m.atkT <= 0) { m.anim = 'windup'; m.animT = T.windup * (tg.kind === 'build' ? 0.8 : 1); m.strikeObj = tg; } }
    }
    if (!m.target && !muro) {
      // --- desplazamiento al hueco asignado
      if (m.slx == null || (g.tick + m.id) % 3 === 0) { const sl = Form.slot(g, gr, m); m.slx = sl[0]; m.sly = sl[1]; }
      const tx = m.slx, ty = m.sly;
      const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
      if (d > 1.5) {
        let dirv = null;
        if ((d > 18 || m.stuck > 0) && !Nav.los(g, m.x, m.y, tx, ty, 'move')) { if (gr.field) dirv = Nav.flowDir(g, gr.field, m.x, m.y); else { const tf = Nav.field(g, [Math.floor(gr.ay / TILE) * g.md.W + Math.floor(gr.ax / TILE)]); dirv = Nav.flowDir(g, tf, m.x, m.y); } }
        if (!dirv) dirv = [dx / d, dy / d];
        const s = d > 12 ? spd * 1.1 : spd * Math.max(0.3, d / 12);
        vx = dirv[0] * s * (m.crowd || 1); vy = dirv[1] * s * (m.crowd || 1);
      } else if (m.anim !== 'walk') m.dir = dir8(Math.cos(gr.head), Math.sin(gr.head)); // en su puesto mira al frente del grupo
    }
    // --- separación local
    let sx = 0, sy = 0, dens = 0;
    Sim.near(g, m.x, m.y, 6.5, e => { if (e === m) return; dens++; const dx = m.x - e.x, dy = m.y - e.y; const d2 = dx * dx + dy * dy || 0.01; const d = Math.sqrt(d2); const f = (6.5 - d) / 6.5;
      const k = e.fac === m.fac ? (m.stuck > 1 ? 6 : 26) : (UNIT_TYPES[e.type] && e.g && e.g.type === 'escudos' && e.g.abilityT > 0 ? 70 : 40); sx += dx / d * f * k; sy += dy / d * f * k;
      // carga de la unidad móvil
      if (gr.type === 'movil' && gr.abilityT > 0 && e.fac !== m.fac && m.chargeHit <= 0) { m.chargeHit = 0.5; if (g.phase && g.phase.k === 'conc') Phase.onHit(g, m.fac); e.kx += -dx / d * 120; e.ky += -dy / d * 120; if (e.g) { e.g.morale -= 1.2; e.g.combatT = 3; } e.anim = 'hit'; e.animT = 0.3; Fx.dust(g, e.x, e.y, 3); }
      // muro de escudos: empuja
      if (muro && e.fac !== m.fac) { e.kx += -dx / d * 30 * dt * 30; e.ky += -dy / d * 30 * dt * 30; }
    });
    m.crowd = (dens > 4 ? Math.max(0.55, 1 - (dens - 4) * 0.08) : 1) * Mass.press(g, m, dt); // atascos en multitudes y gente que tapona
    vx += sx; vy += sy;
    Sim.integrate(g, m, vx, vy, dt);
  },
  speedOf(g, m, gr) {
    const T = UNIT_TYPES[m.type]; let s = T.speed;
    s *= 1 - gr.fatigue * 0.004;
    if (gr.type === 'movil' && gr.abilityT > 0) s *= 2.4;
    const tx = Math.floor(m.x / TILE), ty = Math.floor(m.y / TILE); const i = ty * g.md.W + tx;
    if (g.lowc[i]) s *= 0.3; else if (g.slow && g.slow[i]) s *= 0.55; else if (g.md.terr[i] === T_GRASS) s *= 0.9;
    for (const c of g.clouds) if (c.fac !== m.fac && dist2(m.x, m.y, c.x, c.y) < c.r * c.r) { s *= 0.8; break; }
    return s;
  },
  integrate(g, m, vx, vy, dt) {
    vx += m.kx; vy += m.ky; m.kx *= 0.8; m.ky *= 0.8; if (Math.abs(m.kx) < 0.5) m.kx = 0; if (Math.abs(m.ky) < 0.5) m.ky = 0;
    const r = 2.4;
    let nx = m.x + vx * dt, ny = m.y + vy * dt;
    const blocked = (x, y) => Nav.blockedPx(g, x - r, y - r) || Nav.blockedPx(g, x + r, y - r) || Nav.blockedPx(g, x - r, y + r) || Nav.blockedPx(g, x + r, y + r);
    if (Nav.blockedPx(g, m.x, m.y)) { // dentro de un obstáculo: expulsar
      const nf = Nav.nearestFree(g, Math.floor(m.x / TILE), Math.floor(m.y / TILE), 8); if (nf) { m.x = (nf[0] + 0.5) * TILE; m.y = (nf[1] + 0.5) * TILE; } return;
    }
    // si el cuerpo ya roza una pared (tras un empujón), solo se comprueba el centro: así puede salir en vez de quedarse encajado
    const hit = blocked(m.x, m.y) ? (x, y) => Nav.blockedPx(g, x, y) : blocked;
    // si choca de lado con el canto de una pared, se desliza en el otro eje para rodearlo
    const side = (u, v, lat, fwd) => { const sv = Math.abs(u) * dt; for (const d of v >= 0 ? [1, -1] : [-1, 1]) if (!fwd(d * 3) && !lat(d * sv)) return d * sv; return 0; }; // hacia el lado por el que quedaría libre el paso
    if (!hit(nx, m.y)) m.x = nx; else if (!hit(m.x + vx * dt * 0.3, m.y)) m.x += vx * dt * 0.3; else if (Math.abs(vx) > 3) m.y += side(vx, vy, k => hit(m.x, m.y + k), k => hit(nx, m.y + k));
    if (!hit(m.x, ny)) m.y = ny; else if (!hit(m.x, m.y + vy * dt * 0.3)) m.y += vy * dt * 0.3; else if (Math.abs(vy) > 3) m.x += side(vy, vx, k => hit(m.x + k, m.y), k => hit(m.x + k, ny));
    m.x = clamp(m.x, 3, g.md.W * TILE - 3); m.y = clamp(m.y, 3, g.md.H * TILE - 3);
    const moved = Math.hypot(m.x - m.lastX, m.y - m.lastY); const want = Math.hypot(vx, vy);
    if (want > 6 && moved < want * dt * 0.25) m.stuck = Math.min(2, m.stuck + dt); else m.stuck = Math.max(0, m.stuck - dt * 0.5);
    m.lastX = m.x; m.lastY = m.y;
    if (moved > 0.15 && m.anim !== 'hit' && m.anim !== 'block' && m.anim !== 'strike') { m.anim = 'walk'; if (!m.target) m.dir = dir8(m.x - m.px0 || vx, m.y - m.py0 || vy); m.phase += moved * 0.55; }
    else if (m.anim === 'walk') m.anim = 'idle';
    m.px0 = m.x; m.py0 = m.y;
  },
  acquire(g, m, ot, o) {
    const gr = m.g, T = UNIT_TYPES[m.type];
    // objetos (construir, derribar, desmontar)
    if (o && (ot === 'hit' || ot === 'build' || ot === 'interact')) {
      const ob = Sim.objOf(g, o);
      if (ob && dist(m.x, m.y, (ob.x + ob.w / 2) * TILE, (ob.y + ob.h / 2) * TILE) < 60 + (ob.w + ob.h) * 4) {
        // defensa propia si un enemigo está encima
        let foe = null; Sim.near(g, m.x, m.y, 9, e => { if (e.fac !== m.fac && !e.dead && !e.down) { foe = e; return false; } });
        if (foe && ot !== 'build' && !(g.phase && g.phase.k === 'conc' && g.fac[m.fac].ai && gr.combatT <= 0)) { m.target = { m: foe }; return; }
        m.target = { obj: ob, kind: ot }; return;
      }
      if (m.target && m.target.obj) m.target = null;
    }
    let radius; const st = (ot === 'fight' || ot === 'attack') ? 'agresiva' : gr.stance;
    switch (ot) {
      case 'move': case 'hold': radius = st === 'agresiva' ? 12 : st === 'defensiva' ? 8 : 0; break; case 'regroup': radius = st === 'pasiva' ? 0 : 6; break;
      case 'fight': radius = T.aggro; break; case 'attack': radius = T.aggro * 1.3; break;
      case 'build': case 'interact': radius = 9; break; case 'hit': radius = 12; break;
      default: radius = st === 'agresiva' ? T.aggro * 0.8 : st === 'defensiva' ? 16 : 0;
    }
    if (UNIT_TYPES[m.type].aura && ot !== 'fight' && ot !== 'attack') radius = Math.min(radius, 12);
    if (T.ranged && st !== 'pasiva' && ot !== 'move' && ot !== 'regroup' && ot !== 'build' && ot !== 'interact') radius = Math.max(radius, T.ranged.range);
    if (g.phase && g.phase.k === 'conc' && g.fac[m.fac].ai && gr.combatT <= 0 && ot !== 'attack') radius = 0; // la IA no da el primer golpe en la concentración
    if (gr.sit) radius = 0; // sentada: nadie golpea
    if (g.h && g.h.peace && m.fac === 'rev' && ot !== 'fight' && ot !== 'attack') radius = 0; // marcha pacífica: solo golpea si se ordena combatir
    if (radius <= 0) { m.target = null; return; }
    if (gr.morale < 12 && ot !== 'fight' && ot !== 'attack') radius = 8;
    for (const c of g.clouds) if (c.fac !== m.fac && dist2(m.x, m.y, c.x, c.y) < c.r * c.r) { radius *= 0.5; break; }
    const pref = ot === 'attack' ? o.gid : null;
    // a una sentada solo se la carga si se ordena atacar a ese grupo en concreto
    const aiPol = m.fac === 'pol' && g.fac.pol.ai, desalS = aiPol && g.phase && g.phase.k === 'desal' && !g.phase.result && g.phase.target != null ? g.sectors[g.phase.target] : null;
    const sitOk = e => { if (m.fac !== 'pol' || !e.g) return true; if (desalS && sectorAtPx(g, e.x, e.y) === desalS) return true; // orden de desalojo: se entra
      if (e.g.sit) return !aiPol && !!(pref && e.g.id === pref); // a una sentada solo se la carga si quien juega lo ordena expresamente
      if (e.g.stance === 'pasiva' && aiPol && !Protocol.legal(g)) return false; return true; }; // la IA tampoco golpea a gente pacífica sin el aviso cumplido
    if (m.target && m.target.m) { const e = m.target.m; if (!e.dead && !e.down && sitOk(e) && dist(e.x, e.y, m.x, m.y) < radius + 8 && (!pref || e.g.id === pref || g.rng.next() < 0.7)) return; }
    let best = null, bd = Infinity;
    Sim.near(g, m.x, m.y, radius, e => {
      if (e.fac === m.fac || e.dead || e.down || !sitOk(e)) return;
      let d = dist2(e.x, e.y, m.x, m.y); if (pref && e.g.id === pref) d *= 0.4;
      // reparto de objetivos: preferir enemigos menos atacados
      if (d < bd) { if (!Nav.los(g, m.x, m.y, e.x, e.y, 'move')) return; bd = d; best = e; }
    });
    m.target = best ? { m: best } : null;
  },
  resolveStrike(g, m) {
    const T = UNIT_TYPES[m.type], gr = m.g;
    if (m.strikeAt && !m.strikeAt.dead && !m.strikeAt.down) {
      const e = m.strikeAt; m.strikeAt = null; const d = dist(m.x, m.y, e.x, e.y);
      if (d > T.range + 3.5 || !Nav.los(g, m.x, m.y, e.x, e.y, 'move')) { Fx.swish(g, m); return; }
      const eg = e.g, ET = UNIT_TYPES[e.type];
      const cat = Form.flank(eg, m.x, m.y); Form.noteFlank(g, eg, cat);
      const FA = FORMS[gr.form] || FORMS.bloque, FD = FORMS[eg.form] || FORMS.bloque;
      let dmg = T.dmg * (0.6 + 0.4 * (1 - gr.fatigue / 100)) * (0.8 + 0.2 * gr.cohesion) * (gr.morale < 20 ? 0.7 : 1) * g.rng.range(0.8, 1.2) * FA.dmg / FD.def * Form.FLANK_DMG[cat] * (gr.vet ? 1.1 : 1);
      // bloqueo (escudo frontal o esquiva); por la espalda no hay escudo que valga
      let block = ET.block + (cat === 0 ? FD.block : 0) + (eg.stance === 'pasiva' ? 0.15 : 0);
      const ang = Math.atan2(m.y - e.y, m.x - e.x), face = e.dir * Math.PI / 4; let da = Math.abs(((ang - face + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (ET.shield && da < 1.1 && cat < 2) block += ET.shield + (eg.form === 'linea' && cat === 0 ? 0.1 : 0);
      if (cat === 2) block *= 0.3;
      if (eg.type === 'escudos' && eg.abilityT > 0) block = Math.max(block, 0.85);
      if (e.anim === 'windup') block *= 0.4;
      if (e.st > 8 && g.rng.next() < block) {
        e.st -= 10; e.anim = 'block'; e.animT = 0.22; dmg *= 0.15; Sfx.play(ET.shield ? 'block' : 'hit', e.x, e.y); e.kx += (e.x - m.x) / (d || 1) * 25; e.ky += (e.y - m.y) / (d || 1) * 25; Fx.spark(g, (m.x + e.x) / 2, (m.y + e.y) / 2, '#fff7c0', 3);
      } else {
        if (g.rng.next() < 0.03) Traces.add(g, g.rng.next() < 0.5 ? 'bottle' : 'flyer', e.x, e.y); Sfx.play('hit', e.x, e.y);
        const kn = 55 * (cat === 0 && FA.knock ? FA.knock : 1) * (eg.sit ? 0.3 : 1); e.anim = 'hit'; e.animT = 0.25; e.kx += (e.x - m.x) / (d || 1) * kn; e.ky += (e.y - m.y) / (d || 1) * kn; Fx.spark(g, e.x, e.y - 3, '#ffd34d', 4);
        const mlost = (ET.maxMembers > 12 ? 0.35 : 0.55) * Form.FLANK_MORALE[cat] * (m.fac === 'pol' ? 0.3 + 0.7 * Protocol.dmg(g) : 1); eg.morale = Math.max(0, eg.morale - mlost); gr.morale = Math.min(100, gr.morale + 0.12); Causes.add(eg, cat ? 'flanco' : 'golpes', -mlost);
        if (m.fac === 'pol' && eg.sit) Opinion.add(g, 0.08, 'cargas contra una sentada', e.x, e.y);
        if (m.fac === 'pol' && eg.fac === 'rev' && eg.stance === 'pasiva') Opinion.add(g, g.esc && Protocol.legal(g) ? 0.015 : 0.05, 'cargas contra gente pacífica', e.x, e.y); // con el aviso cumplido, la ciudad lo entiende algo mejor
        if (g.rng.next() < 0.015) Sim.wallDecal(g, e.x, e.y, 'crack');
      }
      if (m.fac === 'pol') dmg *= Protocol.dmg(g); // protocolo: en fases bajas, empujones sin daño
      if (eg.type === 'bloc' && eg.abilityT > 0) dmg *= 0.5;
      if (eg.type === 'escudos' && eg.abilityT > 0) dmg *= 0.3;
      e.hp -= dmg; eg.combatT = 3; gr.combatT = 3; eg.hitsT = g.t; if (g.phase && g.phase.k === 'conc') Phase.onHit(g, m.fac);
      if (e.hp <= 0 && m.fac === 'pol' && e.fac === 'rev' && gr.detain && !(gr.detainT > 0)) { e.detained = true; gr.detainT = DETAIN.lock; } // detención
      if (e.hp <= 0) { e.down = 2.4; e.anim = 'down'; e.kx = (e.x - m.x) / (d || 1) * 40; e.ky = (e.y - m.y) / (d || 1) * 40; eg.morale -= clamp(40 / ET.maxMembers, 1.8, 6) * Form.FLANK_MORALE[cat]; Sim.panic(g, eg, e.x, e.y, 40, 0.4); gr.morale += 1.5; g.fac[e.fac].stats.lost++; Fx.dust(g, e.x, e.y, 6); if (m.target && m.target.m === e) m.target = null; }
      return;
    }
    const so = m.strikeObj; m.strikeObj = null; if (!so) return;
    const ob = so.obj; const F = g.fac[m.fac];
    if (so.kind === 'build') { // construir o reparar
      if (!g.structs.includes(ob)) return;
      if (!ob.built) { ob.prog += T.interval / ((ob.time || STRUCT_TYPES[ob.type].time) * 4); Fx.spark(g, m.x + (m.dir === 0 ? 3 : -3), m.y, '#c8a060', 2); if (ob.prog >= 1) Build.complete(g, ob); }
      else if (ob.line) { // repara el tramo dañado más cercano; un tramo caído vuelve a cerrar al 35 %
        const k = Build.nearestCell(g, ob, m.x, m.y, 'repair'); if (k < 0 || F.res.m < 1) return;
        const before = ob.chp[k]; ob.chp[k] = Math.min(ob.cmax, ob.chp[k] + 9);
        if (ob.cbrk[k] && ob.chp[k] >= ob.cmax * 0.35 && !Build.restoreCell(g, ob, k)) ob.chp[k] = Math.max(before, Math.min(ob.chp[k], ob.cmax * 0.34));
        if (ob.chp[k] > before) { F.res.m -= 1; Fx.spark(g, m.x, m.y, '#c8a060', 2); } Build.sumHp(ob); }
      else if (ob.hp < ob.maxhp && F.res.m >= 1) { F.res.m -= 1; ob.hp = Math.min(ob.maxhp, ob.hp + 9); Fx.spark(g, m.x, m.y, '#c8a060', 2); }
    } else if (so.kind === 'interact') {
      ob.dis = (ob.dis || 0) + T.interval / 12; Fx.dust(g, (ob.x + 0.5) * TILE, (ob.y + 0.5) * TILE, 2);
      if (ob.dis >= 1) Destr.dismantle(g, ob, m.fac);
    } else { // derribar
      let dmg = T.dmg * (T.demolish || 1) * g.rng.range(0.8, 1.2);
      Destr.damage(g, ob, dmg, m.fac, m.x, m.y);
    }
  },
  updateLeavers(g, dt) {
    for (const L of g.leavers) { L.t += dt; const dx = L.tx - L.x, dy = L.ty - L.y, d = Math.hypot(dx, dy) || 1; const s = L.run ? 30 : 16;
      let nx = L.x + dx / d * s * dt, ny = L.y + dy / d * s * dt; if (!Nav.blockedPx(g, nx, L.y)) L.x = nx; if (!Nav.blockedPx(g, L.x, ny)) L.y = ny; L.dir = dir8(dx, dy); L.phase += s * dt * 0.55; }
    g.leavers = g.leavers.filter(L => L.t < 6);
  },

  // ------------------------------------------------------------------ proyectiles y efectos
  updateProjectiles(g, dt) {
    for (const p of g.projectiles) {
      p.t += dt; const k = Math.min(1, p.t / p.T);
      const nx = lerp(p.x0, p.tx, k), ny = lerp(p.y0, p.ty, k);
      if (Nav.sightBlockT(g, Math.floor(nx / TILE), Math.floor(ny / TILE)) && p.z < 14) { p.done = true; Sim.land(g, p, p.x, p.y, true); continue; }
      p.x = nx; p.y = ny; p.z = Math.sin(k * Math.PI) * p.h;
      if (k >= 1) { p.done = true;
        if (Nav.sightBlockT(g, Math.floor(p.x / TILE), Math.floor(p.y / TILE))) { // cae sobre un tejado: rueda hasta la calle más cercana del recorrido
          for (let q = 1; q >= 0; q -= 0.04) { const x = lerp(p.x0, p.tx, q), y = lerp(p.y0, p.ty, q); if (!Nav.sightBlockT(g, Math.floor(x / TILE), Math.floor(y / TILE))) { p.x = x; p.y = y; break; } } }
        Sim.land(g, p, p.x, p.y, false); }
    }
    g.projectiles = g.projectiles.filter(p => !p.done);
  },
  throwStone(g, m, e) {
    const R2 = UNIT_TYPES[m.type].ranged; m.rangedT = R2.cd * g.rng.range(0.85, 1.3); m.st -= 6;
    // apunta adelantando un poco el movimiento del objetivo, con error
    const d = dist(m.x, m.y, e.x, e.y); const T = d / R2.speed;
    const tx = e.x + (e.x - (e.px0 || e.x)) * 30 * T * 0.5 + g.rng.range(-4, 4), ty = e.y + (e.y - (e.py0 || e.y)) * 30 * T * 0.5 + g.rng.range(-4, 4);
    g.projectiles.push({ kind: 'stone', x0: m.x, y0: m.y - 6, x: m.x, y: m.y - 6, tx, ty: ty - 4, t: 0, T: Math.max(0.2, T), h: 6 + d * 0.08, z: 0, fac: m.fac, sx: m.x, sy: m.y });
    m.anim = 'strike'; m.animT = 0.2; m.dir = dir8(e.x - m.x, e.y - m.y); m.g.combatT = 3;
  },
  land(g, p, x, y, wall) {
    if (p.kind === 'humo') return Abil.landSmoke(g, p, x, y);
    if (p.kind === 'molotov') return Abil.landMolotov(g, p, x, y);
    // piedra: alcanza al personaje rival más cercano al punto de caída
    Sfx.play('stone', x, y);
    if (wall) { Fx.spark(g, x, y, '#bdb39c', 2); if (g.rng.next() < 0.1) Sim.wallDecal(g, x, y, 'crack'); return; }
    let best = null, bd = 6 * 6;
    Sim.near(g, x, y + 4, 7, e => { if (e.fac === p.fac || e.dead || e.down) return; const d2 = dist2(e.x, e.y - 4, x, y); if (d2 < bd) { bd = d2; best = e; } });
    if (!best) { Fx.dust(g, x, y + 4, 2); return; }
    const e = best, ET = UNIT_TYPES[e.type], eg = e.g; const dmg = UNIT_TYPES.bloc.ranged.dmg * g.rng.range(0.8, 1.2);
    const ang = Math.atan2(p.sy - e.y, p.sx - e.x), face = e.dir * Math.PI / 4; const da = Math.abs(((ang - face + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const cat = Form.flank(eg, p.sx, p.sy); Form.noteFlank(g, eg, cat);
    // a cubierto tras una barrera (y el tiro viene de delante): parte de las piedras dan en la barrera y el resto hace la mitad de daño
    let coverK = 1; if (e.cov) { const sb = g.structs.find(q => q.id === e.cov); if (sb && Cover.rel(sb, p.sx, p.sy).d > 0) { if (g.rng.next() < 0.4 + 0.2 * (g.night || 0)) { const cp = Build.objPoint(g, sb, x, y, 'hit'); Fx.spark(g, cp[0], cp[1] - 3, '#d8c8a0', 2); return; } coverK = 0.5; } }
    let block = ET.block * 0.5; if (ET.shield && da < 1.2 && cat < 2) block += ET.shield + 0.1; if (eg.type === 'escudos' && eg.abilityT > 0 && cat < 2) block = 0.95;
    if (g.rng.next() < block) { e.anim = 'block'; e.animT = 0.2; Fx.spark(g, e.x, e.y - 6, '#e8f4ff', 3); return; }
    let k = (FORMS[eg.form] || FORMS.bloque).proj * Form.FLANK_DMG[cat] * coverK; if (eg.type === 'escudos' && eg.abilityT > 0) k *= 0.3;
    e.hp -= dmg * k; eg.hitsT = g.t; if (g.phase && g.phase.k === 'conc') Phase.onHit(g, p.fac); e.anim = 'hit'; e.animT = 0.22; e.kx += Math.cos(ang + Math.PI) * 30; e.ky += Math.sin(ang + Math.PI) * 30; eg.morale -= 0.4; eg.combatT = 3; Fx.spark(g, e.x, e.y - 6, '#d8d0c0', 3);
    if (e.hp <= 0) { e.down = 2.4; e.anim = 'down'; eg.morale -= clamp(40 / ET.maxMembers, 1.8, 6); g.fac[e.fac].stats.lost++; Fx.dust(g, e.x, e.y, 5); }
  },
  updateEffects(g, dt) {
    const wd = Weather.wind(g); g.wind = wd; const rain = g.weather && g.weather.rain;
    for (const c of g.clouds) { c.t -= dt * (rain ? 1.5 : 1); c.x += wd.x * 2 * dt; c.y += wd.y * 2 * dt; if (g.tick % 4 === 0 && !Settings.v.lowFx) Fx.puff(g, c.x + (Math.random() * 2 - 1) * c.r * 0.7, c.y + (Math.random() * 2 - 1) * c.r * 0.7); } // solo visual: no toca el azar de la simulación
    g.clouds = g.clouds.filter(c => c.t > 0);
    for (const f of g.fires) { f.t -= dt * (rain ? 2 : 1); if (f.t <= 0) Traces.add(g, 'burn', f.x, f.y); if (g.tick % 3 === 0 || (f.molotov && !Settings.v.lowFx)) Fx.flame(g, f.x, f.y, f.r);
      if (f.molotov && g.tick % 10 === 0) { // quema barreras y prende coches cercanos
        for (const s of g.structs.slice()) { const cp = Build.objPoint(g, s, f.x, f.y, 'hit'); if (dist2(cp[0], cp[1], f.x, f.y) < f.r * f.r) Destr.damage(g, s, 7, enemyOf(s.fac), f.x, f.y); }
        for (const p of g.props) if (p.state < 2 && PROP_TYPES[p.type].fire && dist2((p.x + p.w / 2) * TILE, (p.y + p.h / 2) * TILE, f.x, f.y) < (f.r + 6) * (f.r + 6)) Destr.damage(g, p, 12, f.fac || 'rev', f.x, f.y);
        if (g.tick % 60 === 0) Sim.wallDecal(g, f.x, f.y, 'soot'); } }
    g.fires = g.fires.filter(f => f.t > 0);
    Fx.update(g, dt);
  },
  wallDecal(g, x, y, kind, text, color) {
    const W = g.md.W, tx0 = Math.floor(x / TILE), ty0 = Math.floor(y / TILE);
    for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const tx = tx0 + dx, ty = ty0 + dy; if (tx < 0 || ty < 0 || tx >= W || ty >= g.md.H) continue;
      if (g.md.terr[ty * W + tx] !== T_BUILD) continue;
      if (ty + 1 < g.md.H && g.md.terr[(ty + 1) * W + tx] === T_BUILD) continue; // solo fachadas visibles (cara sur)
      if (g.decals.some(d => d.tx === tx && d.ty === ty && d.kind === kind)) return;
      const S = sectorAtPx(g, x, y); g.decals.push({ tx, ty, kind, text: text || '', color: color || '#000', v: (g.rng.next() * 8) | 0, sid: S ? S.id : -1 });
      if (g.decals.length > 500) g.decals.shift(); g.decalsDirty = true; return;
    }
  },

  // ------------------------------------------------------------------ cada 0,25 s: moral, cohesión, fatiga, sectores
  slowTick(g, dt) {
    g.massFp = []; for (const gr of g.groups) { if (gr.dead || !gr.mass) { gr.fp = null; continue; } Mass.fp(g, gr); if (gr.mass >= 10) g.massFp.push(gr); } // huellas de la masa
    { const nt = Clock.night(g), was = g.night || 0;
      if (was < 0.5 && nt >= 0.5) { Sim.note(g, 'Cae la noche (' + Clock.hhmm(g) + '): se ve menos, se suma menos gente y las barricadas pesan más', 'warn'); Tips.show(g, 'night'); Timeline.ev(g, 'night', 'Cae la noche', null); }
      else if (was >= 0.5 && nt < 0.5) { Sim.note(g, 'Amanece (' + Clock.hhmm(g) + ')', 'info'); Timeline.ev(g, 'night', 'Amanece', null); }
      g.night = nt; }
    Cover.update(g);
    const auras = [];
    for (const gr of g.groups) { if (gr.dead) continue; const A = UNIT_TYPES[gr.type].aura; if (A) auras.push({ gr, A, mult: gr.type === 'anim' && gr.abilityT > 0 ? 3 : 1 }); }
    for (const s of g.structs) if (s.built && (s.type === 'apoyo_e' || s.type === 'relevo_e' || s.type === 'reunion' || s.type === 'mando' || s.type === 'altavoz')) {
      const r = s.type === 'altavoz' ? 64 : 40; const A = s.type === 'apoyo_e' || s.type === 'relevo_e' ? { r, morale: 1.4, fatigue: 3, heal: 1 } : { r, morale: s.type === 'altavoz' ? 1.0 : 0.6, recruit: s.type === 'altavoz' ? 1.5 : 0 };
      auras.push({ s, x: (s.x + s.w / 2) * TILE, y: (s.y + s.h / 2) * TILE, fac: s.fac, A, mult: 1 });
    }
    for (const s of g.structs) if (s.built && s.type === 'olla' && s.fed !== false) auras.push({ s, x: (s.x + s.w / 2) * TILE, y: (s.y + s.h / 2) * TILE, fac: s.fac, A: { r: 48, morale: 0.5, fatigue: 6, heal: 0.6 }, mult: 1 });
    if (g.locs) for (const L of g.locs) { if (L.st !== 'open' || !Locs.act(g, L)) continue; if (L.kind === 'gazte' || L.kind === 'comi') auras.push({ x: L.x, y: L.y, fac: LOC_KINDS[L.kind].fac, A: { r: 40, morale: 0.8, fatigue: 2, heal: 0.5 }, mult: 1 }); else if (L.kind === 'vecin') auras.push({ x: L.x, y: L.y, fac: 'rev', A: { r: 40, morale: 0.5 }, mult: 1 }); }
    for (const gr of g.groups) {
      if (gr.dead || !gr.alive) continue;
      const T = UNIT_TYPES[gr.type]; const F = g.fac[gr.fac];
      // cohesión
      let close = 0, moving = 0; const cr = (18 + Math.sqrt(gr.alive) * 6) * (gr.form === 'dispersa' ? 1.7 : 1); for (const m of gr.members) if (!m.down) { if (dist2(m.x, m.y, gr.x, gr.y) < cr * cr) close++; if (m.anim === 'walk') moving++; }
      let coh = close / gr.alive;
      // amenaza: miembros enemigos cercanos frente a propios
      let foes = 0, mates = 0; Sim.near(g, gr.x, gr.y, 52, e => { if (e.fac !== gr.fac) foes++; else mates++; });
      let dm = 0; const dmA = (k, v) => { dm += v; Causes.add(gr, k, v * dt); }; // aporte con su causa (se muestra sobre el grupo)
      let auraCoh = 0, recruitMult = 1;
      for (const a of auras) {
        const fac = a.gr ? a.gr.fac : a.fac; if (fac !== gr.fac) continue; const ax = a.gr ? a.gr.x : a.x, ay = a.gr ? a.gr.y : a.y;
        if (dist2(ax, ay, gr.x, gr.y) > a.A.r * a.A.r) continue;
        dmA('animo', (a.A.morale || 0) * a.mult); if (a.A.cohesion) auraCoh = Math.max(auraCoh, a.A.cohesion * a.mult);
        if (a.A.fatigue) gr.fatigue -= a.A.fatigue * a.mult * dt; if (a.A.recruit) recruitMult = Math.max(recruitMult, a.A.recruit * a.mult);
        if (a.A.heal) for (const m of gr.members) if (!m.down && m.hp < m.maxhp) m.hp = Math.min(m.maxhp, m.hp + a.A.heal * a.mult * dt);
      }
      coh = Math.min(1, coh + auraCoh); gr.cohesion = lerp(gr.cohesion, coh, 0.3); gr.recruitMult = recruitMult;
      const S = sectorAtPx(g, gr.x, gr.y);
      if (gr.combatT <= 0 && gr.cohesion > 0.6) dmA('calma', gr.morale < 60 ? 1.2 : 0.2);
      if (foes > mates * 1.5 && foes > 3) dmA('superados', -2);
      if (gr.cohesion < 0.5) dmA('dispersion', -1.5);
      // rodeados: golpes por varios lados en los últimos 3 s
      if (gr.hitDirs && g.t - gr.hitDirs[2] < 3 && g.t - gr.hitDirs[1] < 3) dmA('rodeados', -2);
      // contagio del pánico: grupos aliados que vacilan cerca
      for (const o2 of g.groups) if (o2 !== gr && !o2.dead && o2.fac === gr.fac && o2.morale < 20 && dist2(o2.x, o2.y, gr.x, gr.y) < 50 * 50) dmA('panico', -0.5);
      if (gr.fatigue > 70) dmA('cansancio', -1);
      if (gr.sit) dmA('sentada', 0.6);
      if (gr.pressN > 24) dmA('apretados', -0.8 * Math.min(3, gr.pressN / 96)); gr.pressN = 0; // la policía se mete en la masa: la gente se aprieta
      if (S && S.owner === gr.fac) dmA('casa', 0.5);
      if (Neigh.friendlyFor(g, gr, S)) dmA('vecinos', 0.6); // caceroladas o apoyo vecinal
      let cv = 0; for (const m of gr.members) if (!m.down && m.cov) cv++;
      gr.covered = cv > 0 && cv >= gr.alive * 0.4; if (gr.covered) { dmA('cubierto', 1.2 * (1 + 0.5 * (g.night || 0))); if (gr.fac === g.cfg.faction) Tips.show(g, 'cover'); }
      if (F.deficit) dmA('sinapoyo', -0.6);
      if (gr.trapped) dmA('encapsulados', -2.5); // encapsulados: la moral se hunde
      if (gr.fac === 'rev' && gr.combatT <= 0) { let pp = 0; Sim.near(g, gr.x, gr.y, 90, e => { if (e.fac !== gr.fac) pp++; }); if (pp >= 4) dmA('presion', -0.3 * (1 + 0.5 * (g.night || 0))); } // presión policial sin choque
      for (const c of g.clouds) if (c.fac !== gr.fac && dist2(gr.x, gr.y, c.x, c.y) < c.r * c.r) { dmA('gas', -2.5 * FORMS[gr.form].proj); gr.fatigue += 3 * dt; break; }
      for (const f of g.fires) if (dist2(gr.x, gr.y, f.x, f.y) < (f.r + 14) * (f.r + 14)) dmA('fuego', -2);
      gr.morale += dm * dt; Causes.show(g, gr);
      // fatiga
      if (gr.combatT > 0) gr.fatigue += 1.2 * dt; else if (moving > gr.alive * 0.4) gr.fatigue += (gr.type === 'bloc' ? 0.2 : 0.3) * dt * (gr.type === 'movil' && gr.abilityT > 0 ? 8 : 1); else gr.fatigue -= 3 * dt;
      gr.fatigue = clamp(gr.fatigue, 0, 100); if (gr.detainT > 0) gr.detainT -= dt; Crowd.tick(g, gr, dt); Mass.tick(g, gr, dt);
      if (gr.type === 'bloc' && gr.abilityT > 0) gr.morale = Math.max(gr.morale, 30);
      gr.morale = clamp(gr.morale, 0, 100);
      if (gr.morale <= 5) { gr.lowT += dt; if (gr.lowT >= 5) { Sim.disperse(g, gr); continue; } } else gr.lowT = Math.max(0, gr.lowT - dt);
      // fuego: daño leve
      for (const f of g.fires) for (const m of gr.members) if (!m.down && dist2(m.x, m.y, f.x, f.y) < f.r * f.r) { m.hp -= (f.molotov ? 3.5 : 1.5) * FORMS[gr.form].proj * dt; const a = Math.atan2(m.y - f.y, m.x - f.x); m.kx += Math.cos(a) * 60 * dt * 10; m.ky += Math.sin(a) * 60 * dt * 10; if (m.hp <= 0) { m.down = 2.4; m.anim = 'down'; g.fac[m.fac].stats.lost++; } }
    }
    Alerts.scan(g);
    Sectors.update(g, dt);
  },

  // ------------------------------------------------------------------ cada segundo
  secondTick(g) {
    for (const f of ['rev', 'pol']) {
      const F = g.fac[f];
      let ia = f === 'rev' ? 1.0 : 0.75 * (1 + 0.12 * (F.alert - 1)), im = f === 'rev' ? 0.1 : 0.12;
      for (const s of g.sectors) if (s.owner === f) { if (s.bonus === 'apoyo') ia += 0.4; else if (s.bonus === 'materiales') im += 0.25; else if (s.bonus === 'clave') ia += 0.2; }
      for (const s of g.structs) if (s.fac === f && s.built && s.type === 'altavoz') ia += 0.2;
      ia += Locs.income(g, f);
      ia *= f === 'rev' ? Opinion.revMult(g) : Opinion.polMult(g); // opinión pública
      if (f === 'pol' && g.arr) ia += Mass.people(g, 'rev') * 0.0012; // cuanto mayor es la protesta, más dotación policial
      if (f === 'pol' && g.matchT > g.t) ia *= 0.7; // efectivos desviados al estadio
      let up = 0; for (const gr of g.groups) if (!gr.dead && gr.fac === f) up += UNIT_TYPES[gr.type].upkeep;
      F.inc = { a: ia - up, m: im };
      const a0 = F.res.a, m0 = F.res.m; F.res.a += ia - up; F.res.m += im;
      F.res.a = capRes(F.res.a, a0, RES_CAP.a); F.res.m = capRes(F.res.m, m0, RES_CAP.m);
      const wasDef = F.deficit; F.deficit = F.res.a < 0; if (F.res.a < 0) F.res.a = 0;
      if (F.deficit && !wasDef && f === g.cfg.faction) Tips.show(g, 'deficit'), Sim.note(g, f === 'rev' ? 'Sin apoyo: el mantenimiento de grupos supera los ingresos y la moral cae' : 'Sin presupuesto: la moral de las unidades cae', 'warn', f);
      // cola de incorporación de grupos
      if (f === 'pol' && Arrive.on(g)) for (let i = 1; i < F.queue.length; i++) F.queue[i].t -= City.on(g) && !g.city.traffic ? 0.67 : 1; // la policía despacha unidades en paralelo
      if (F.queue.length) { const q = F.queue[0]; q.t -= f === 'pol' && City.on(g) && !g.city.traffic ? 0.67 : 1; if (q.t <= 0) { F.queue.shift(); const gr = spawnGroupAt(g, f, q.type, null);
        if (f === 'pol') Sfx.play('siren', gr.x, gr.y);
        if (f !== g.cfg.faction) Sim.note(g, (f === 'pol' ? 'Llegan refuerzos policiales: ' : 'Se organiza un nuevo grupo de la revuelta: ') + UNIT_TYPES[q.type].name, 'warn', null, { x: gr.x, y: gr.y });
        else Sim.note(g, UNIT_TYPES[q.type].name + ' listos', 'good', f, { x: gr.x, y: gr.y }); Auto.onSpawn(g, f, gr); } }
    }
    // policía: relevos programados y nivel de alerta
    const P = g.fac.pol; P.relevoT -= 1;
    if (P.relevoT <= 0) { P.relevoT = 90; const a0 = P.res.a, m0 = P.res.m; P.res.a = capRes(a0 + 60, a0, RES_CAP.a); P.res.m = capRes(m0 + 25, m0, RES_CAP.m); Sim.note(g, 'Relevo policial programado: +60 presupuesto, +25 material', 'info'); }
    const alertT = Math.min(4, 1 + Math.floor(sectorsOwned(g, 'rev') / 2) + Math.floor(g.t / 240));
    if (alertT > P.alert) { P.alert = alertT; if (g.cfg.faction === 'pol' && P.alert === 2) Tips.show(g, 'escudos'); Sim.note(g, 'Nivel de alerta policial ' + P.alert + (P.alert === 2 ? ': disponibles los Escudos' : P.alert === 3 ? ': disponible la Unidad móvil' : ''), 'warn'); }
    // incorporación de participantes
    const lim = factionLimit(g);
    for (const gr of g.groups) {
      if (gr.dead || gr.type !== 'manif' || gr.combatT > 0 || g.arr) continue; // con llegada de gente, los sectores propios aceleran la llegada (Arrive.rate)
      const S = sectorAtPx(g, gr.x, gr.y); if (!S || S.owner !== 'rev' || S.locked) { gr.recruitT = 0; continue; } if (Npc.shut(g, S) && g.rng.next() < 0.5) continue; // persianas bajadas
      if (tot(gr) >= capOf(gr) || Mass.room(g, 'rev') <= 0) continue;
      gr.recruitT += Opinion.revMult(g) * City.recruitMult(g) * Quick.recruitMult(g) * (gr.recruitMult || 1) * (gr.abilityT > 0 ? 2 : 1) * Phase.recruitMult(g);
      if (gr.recruitT >= 4 && g.fac.rev.res.a >= 0.5) { gr.recruitT = 0; g.fac.rev.res.a -= 0.5;
        Mass.add(g, gr, 1, true); g.fac.rev.stats.incorporated++;
        if (gr.fac === g.cfg.faction && g.t - (g.lastJoinNote || -99) > 25) { g.lastJoinNote = g.t; Sim.note(g, 'Se suman vecinos a los manifestantes', 'good', 'rev'); } }
    }
    // pintadas
    for (const gr of g.groups) if (!gr.dead && gr.fac === 'rev' && gr.combatT <= 0 && g.rng.next() < 0.1) { const S = sectorAtPx(g, gr.x, gr.y); if (S && S.owner === 'rev') { const m = g.rng.pick(gr.members); if (m) { const r = g.rng.next(); Sim.wallDecal(g, m.x, m.y, r < 0.5 ? 'graf' : r < 0.8 ? 'poster' : 'sticker', g.rng.pick(GRAFFITI), g.rng.pick(['#ff4f8b', '#ffe14d', '#7dffb0', '#ffffff', '#b48cff'])); } } } // pintadas, carteles y pegatinas
    // constructores ociosos: reparan lo propio dañado cerca si no hay rivales al lado
    for (const gr of g.groups) { if (gr.dead || !UNIT_TYPES[gr.type].builder || gr.orders.length || gr.combatT > 0 || g.fac[gr.fac].res.m < 1) continue;
      let best = null, bd = 120 * 120;
      for (const s of g.structs) { if (s.fac !== gr.fac || !s.built || s.hp >= s.maxhp * 0.9) continue; const cx = (s.x + s.w / 2) * TILE, cy = (s.y + s.h / 2) * TILE; const d = dist2(cx, cy, gr.x, gr.y); if (d >= bd) continue;
        let foe = false; Sim.near(g, cx, cy, 56, e => { if (e.fac !== gr.fac) { foe = true; return false; } }); if (!foe) { bd = d; best = s; } }
      if (best) { Orders.issue(g, [gr], { t: 'build', sid: best.id, auto: true }, false);
        if (gr.fac === g.cfg.faction && g.t - (g.lastRepairNote || -99) > 30) { g.lastRepairNote = g.t; Sim.note(g, UNIT_TYPES[gr.type].name + ' reparan ' + STRUCT_TYPES[best.type].name.toLowerCase() + ' por su cuenta', 'info', gr.fac, { x: (best.x + best.w / 2) * TILE, y: (best.y + best.h / 2) * TILE }); } } }
    Opinion.tick(g); Peel.update(g); Hot.update(g); JEvents.update(g); Arrive.update(g); Shift.update(g); if (g.tick % 90 === 0) Drift.update(g); Info.update(g); Press.update(g); Pulso.update(g); Dil.update(g); Chars.update(g); Deleg.update(g); City.update(g); Locs.tick(g); Npc.shops(g); Rumor.update(g); Plan.update(g);
    Phase.update(g); Returns.update(g); Encap.check(g); Weather.update(g); Pickup.update(g); Auto.update(g);
    for (const gr of g.groups) if (!gr.dead && gr.type === 'manif' && gr.combatT <= 0 && g.rng.next() < 0.05) { const m = gr.members[(g.rng.next() * gr.members.length) | 0]; if (m && !m.down) Traces.add(g, 'flyer', m.x, m.y); }
    for (const f of ['rev', 'pol']) if (g.fac[f].droneCD > 0) g.fac[f].droneCD -= 1;
    for (const s of g.structs) { const U = STRUCT_TYPES[s.type].upkeepM; if (!U || !s.built) continue; const F = g.fac[s.fac], was = s.fed !== false; s.fed = F.res.m >= U; if (s.fed) F.res.m -= U;
      if (was && !s.fed && s.fac === g.cfg.faction) { const mp = Build.mid(g, s); Sim.note(g, STRUCT_TYPES[s.type].name + ': sin material, se apaga', 'warn', s.fac, { x: mp[0], y: mp[1] }); } }
    // Información descubierta: si la revuelta la tiene encima, la opinión se vuelve en su contra
    for (const gr of g.groups) { if (gr.dead || gr.type !== 'infor' || g.t - (gr.outT || -99) < 25) continue; let near = 0; Sim.near(g, gr.x, gr.y, 18, e => { if (e.fac === 'rev') near++; });
      if (near >= 3 && g.rng.next() < 0.2) { gr.outT = g.t; gr.morale = Math.max(0, gr.morale - 25); Opinion.add(g, 2, 'agentes de paisano descubiertos', gr.x, gr.y);
        Sim.note(g, 'La revuelta descubre a agentes de paisano entre la gente', g.cfg.faction === 'rev' ? 'good' : 'bad', null, { x: gr.x, y: gr.y }); } }
    // mantenimiento: sin constructores propios cerca, las estructuras pierden integridad poco a poco
    for (const s of g.structs.slice()) {
      if (!s.built) continue; const S = STRUCT_TYPES[s.type]; const mp = Build.mid(g, s);
      s.decay = !g.groups.some(gr => !gr.dead && gr.fac === s.fac && UNIT_TYPES[gr.type].builder && dist2(gr.x, gr.y, mp[0], mp[1]) < MAINT_R * MAINT_R);
      if (!s.decay) continue;
      if (s.fac === g.cfg.faction) Tips.show(g, 'decay');
      const rate = S.block ? 0.0025 : 0.0012;
      if (s.line) { for (let k = 0; k < s.cells.length; k++) if (!s.cbrk[k]) { s.chp[k] -= s.cmax * rate; if (s.chp[k] <= 0) Build.breakCell(g, s, k, true); } Build.sumHp(s); }
      else s.hp -= s.maxhp * rate;
      if (s.hp <= 0) { Sim.note(g, S.name + ' se viene abajo por falta de mantenimiento', 'bad', s.fac, { x: mp[0], y: mp[1] }); Build.remove(g, s, !s.line); }
    }
    Sectors.unlockCheck(g);
    Sim.recalcCaps(g);
    if (g.script) g.script(g); // guion de misión
    Victory.check(g);
  },
  recalcCaps(g) {
    for (const f of ['rev', 'pol']) {
      let c = 6; for (const s of g.sectors) if (s.owner === f && s.bonus === 'coord') c++;
      for (const s of g.structs) if (s.fac === f && s.built && (s.type === 'reunion' || s.type === 'mando')) c++;
      if (f === 'rev') { for (const k of LOC_REV) c += Locs.openOf(g, k).length; for (const s of g.structs) if (s.fac === f && s.built && s.type === 'altavoz') c++; } /* la organización (locales, asambleas) permite coordinar más grupos */
      else { c += Math.max(0, g.fac.pol.alert - 1); if (g.arr) c += Math.floor(Mass.people(g, 'rev') / 150); if (g.fac.pol.extraCap > g.t) c += REINF.n; } /* más alerta y más gente en la calle, más mandos */
      g.fac[f].cap = Math.min(c, 24);
    }
  },
  coordUsed(g, f) { let n = g.fac[f].queue.length + (g.fac[f].hidden ? g.fac[f].hidden.length : 0); // los grupos diluidos siguen ocupando coordinación
    for (const gr of g.groups) if (!gr.dead && gr.fac === f) n += UNIT_TYPES[gr.type].coord; return n; },
  cleanup(g) {
    g.members = g.members.filter(m => !m.dead);
    g.groups = g.groups.filter(gr => !gr.dead);
    for (const gr of g.groups) gr.members = gr.members.filter(m => !m.dead);
  },
  // incorporar un grupo nuevo (jugador e IA usan la misma función)
  recruit(g, f, type) {
    const T = UNIT_TYPES[type], F = g.fac[f];
    if (T.faction !== f) return { ok: false, why: 'Tipo no disponible' };
    if (T.unlockAlert && F.alert < T.unlockAlert) return { ok: false, why: 'Requiere nivel de alerta ' + T.unlockAlert };
    if (g.cfg.mission && MISSIONS[g.cfg.mission].lockTypes && MISSIONS[g.cfg.mission].lockTypes.includes(type)) return { ok: false, why: 'No disponible en esta misión' };
    if (type === 'manif' && Arrive.on(g)) return { ok: false, why: 'La gente llega sola: usa Convocar' };
    if (F.res.a < T.cost.a) return { ok: false, why: 'Faltan ' + Math.ceil(T.cost.a - F.res.a) + ' de ' + FACTIONS[f].res.a.toLowerCase() };
    if (Sim.coordUsed(g, f) + T.coord > F.cap) return { ok: false, why: FACTIONS[f].res.c + ' al máximo (' + F.cap + ')' };
    const pend = F.queue.reduce((a, q) => a + UNIT_TYPES[q.type].members, 0);
    if (factionMembers(g, f) + pend + T.members > factionLimit(g)) return { ok: false, why: 'Límite de personajes alcanzado (' + factionLimit(g) + ')' };
    F.res.a -= T.cost.a; const dispatch = f === 'pol' && Arrive.on(g) ? ARR.dispatch[0] + g.rng.int(0, ARR.dispatch[1] - ARR.dispatch[0]) : 0; // la policía viene de una comisaría: tarda y no se sabe exactamente cuánto
    F.queue.push({ type, t: dispatch || (f === 'rev' && Locs.has(g, 'radio') ? LOC.radioT : 5), eta: dispatch ? Math.round(dispatch / 5) * 5 : 0 }); F.stats.recruited++;
    return { ok: true };
  },
  unrecruit(g, f, i) { const F = g.fac[f], q = F.queue[i]; if (!q) return false; F.queue.splice(i, 1); F.res.a += UNIT_TYPES[q.type].cost.a; F.stats.recruited--; return true; },
};

