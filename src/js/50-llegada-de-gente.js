// =====================================================================
// LLEGADA DE GENTE — la revuelta no se compra: la gente llega por los accesos y las paradas según la hora, el transporte,
// la opinión y lo que pasa; quien juega la convoca a un punto. La policía llega de las comisarías con tiempo de viaje
// =====================================================================
const ARR = { base: 2.4, bundle: 30, poolMax: 260, spont: 24, walk: 18, convK: 2.5, convT: 120, convCost: 30, convCd: 150, dispatch: [12, 30], noteGap: 90 };
const Arrive = {
  on(g) { return !!(g && (!g.cfg.mission || (MISSIONS[g.cfg.mission] && MISSIONS[g.cfg.mission].crowd)) && !g.cfg.scn && g.cfg.mode !== 'editor' && Cx.on(g, 'crowd')); },
  init(g) { g.arr = null; if (!Arrive.on(g)) return; const md = g.md, W = md.W, H = md.H, R2 = new RNG((g.cfg.seed ^ 0xa771e) >>> 0), stops = [];
    const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !md.closed[y * W + x] && walkTerr(md.terr[y * W + x]) && !g.nav[y * W + x];
    const pols = g.fac.pol.spawns.map(s => [s.tx, s.ty]), far = (x, y) => pols.every(p => dist(p[0], p[1], x, y) > Math.min(W, H) * 0.45);
    const edge = []; for (let x = 2; x < W - 2; x += 3) for (const y of [2, H - 3]) if (ok(x, y) && md.terr[y * W + x] === T_ROAD && far(x, y)) edge.push([x, y]);
    for (let y = 2; y < H - 2; y += 3) for (const x of [2, W - 3]) if (ok(x, y) && md.terr[y * W + x] === T_ROAD && far(x, y)) edge.push([x, y]);
    while (stops.length < 3 && edge.length) { const i = R2.int(0, edge.length - 1), e = edge.splice(i, 1)[0]; if (stops.every(s => dist(s.tx, s.ty, e[0], e[1]) > 25)) { const rn = md.roadName[e[1] * W + e[0]]; stops.push({ tx: e[0], ty: e[1], name: rn >= 0 ? md.names[rn] : 'el borde del barrio', metro: false }); } }
    const pl = g.sectors.filter(s => !far(s.cx, s.cy) ? false : (s.kind === 'plaza' || s.bonus === 'clave')).concat(g.sectors.filter(s => far(s.cx, s.cy)));
    for (const s of pl) { if (stops.length >= 5) break; const nf = Nav.nearestFree(g, s.cx + 3, s.cy + 3, 6); if (nf && stops.every(q => dist(q.tx, q.ty, nf[0], nf[1]) > 25)) stops.push({ tx: nf[0], ty: nf[1], name: 'el metro de ' + s.name.replace(/ · \d+$/, ''), metro: true }); }
    for (const s of stops) { s.x = (s.tx + .5) * TILE; s.y = (s.ty + .5) * TILE; s.pool = 0; }
    g.arr = { stops, acc: 0, convT: 0, cx: 0, cy: 0, convCD: 0, flows: [], pools: [], total: 0, noteT: -99 };
    if (g.cfg.mission && g.cfg.faction === 'rev') Sim.note(g, 'Irá llegando gente por los accesos (▸) y el metro (M). Con Convocar (barra de la Asamblea, a la derecha, o tecla K) la llamas a donde la necesites', 'info', 'rev'); },
  rate(g) { const A = g.arr, M = City.moment(g); let r = ARR.base * M.k * Opinion.revMult(g) * Phase.recruitMult(g) * Quick.recruitMult(g) * (1 + 0.05 * Math.min(8, sectorsOwned(g, 'rev'))) * Pulso.arrK(g);
    if (A.convT > g.t) r *= ARR.convK; if (Protocol.warned(g)) r *= 0.5; if (g.esc && g.esc.lvl >= 3) r *= 0.8; // el miedo también cuenta
    return r; },
  can(g) { const A = g.arr; if (!A) return 'no disponible en este modo'; if (A.convCD > g.t) return 'aún se está difundiendo la anterior (' + Math.ceil(A.convCD - g.t) + ' s)'; if (g.fac.rev.res.a < ARR.convCost) return 'faltan ' + Math.ceil(ARR.convCost - g.fac.rev.res.a) + ' de apoyo'; return null; },
  convoke(g, x, y) { const w = Arrive.can(g); if (w) return w; const A = g.arr; g.fac.rev.res.a -= ARR.convCost; A.convT = g.t + ARR.convT; A.convCD = g.t + ARR.convCd; A.cx = x; A.cy = y; g.fac.rev.stats.conv = (g.fac.rev.stats.conv || 0) + 1;
    const S = sectorAtPx(g, x, y); Sim.note(g, 'Convocatoria difundida: se llama a la gente a ' + (S ? S.name : 'la calle'), 'good', 'rev', { x, y }); Sim.note(g, 'Redes: la revuelta convoca a la gente en ' + (S ? S.name : 'la zona'), 'warn', 'pol', { x, y }); Timeline.ev(g, 'event', 'Convocatoria en ' + (S ? S.name : 'la calle'), 'rev', x, y); return null; },
  // grupo de manifestantes al que se une quien llega a un punto
  target(g, x, y, r) { let b = null, bd = r * r; for (const gr of g.groups) { if (gr.dead || gr.fac !== 'rev' || gr.type !== 'manif' || gr.trapped || tot(gr) >= capOf(gr)) continue; const d = dist2(gr.x, gr.y, x, y); if (d < bd) { bd = d; b = gr; } } return b; },
  pool(g, x, y, n) { let p = g.arr.pools.find(q => dist2(q.x, q.y, x, y) < 40 * 40); if (!p) { p = { x, y, n: 0, t0: g.t }; g.arr.pools.push(p); } p.n = Math.min(ARR.poolMax, p.n + n); return p; },
  update(g) { const A = g.arr; if (!A) return;
    // accesos cortados: con la policía delante de un acceso o una parada, la gente no puede entrar por ahí
    for (const q of A.stops) { const was = !!q.closed; q.closed = g.groups.some(gr => !gr.dead && gr.fac === 'pol' && gr.alive >= 4 && dist2(gr.x, gr.y, q.x, q.y) < 70 * 70);
      if (q.closed !== was && !g.demo) { Sim.note(g, (q.closed ? 'Acceso cortado por la policía: ' : 'Se reabre el acceso: ') + q.name, q.closed === (g.cfg.faction === 'pol') ? 'good' : 'warn', null, { x: q.x, y: q.y }); if (q.closed) Tips.show(g, 'closed'); } }
    const open = A.stops.filter(q => !q.closed), closedK = open.length ? (0.4 + 0.6 * open.length / A.stops.length) : 0.15;
    if (open.length < A.stops.length && g.tick % 900 < 30) Opinion.add(g, 0.15 * (A.stops.length - open.length), 'accesos cortados');
    const room = Mass.room(g, 'rev'); A.acc += Arrive.rate(g) * closedK; A.last = Arrive.rate(g) * closedK;
    if (A.acc >= 1 && room > 0) { const n = Math.min(Math.floor(A.acc), ARR.bundle, room); A.acc -= n; A.total += n;
      const SS = open.length ? open : A.stops, conv = A.convT > g.t, st = conv ? SS.slice().sort((a, b) => dist2(a.x, a.y, A.cx, A.cy) - dist2(b.x, b.y, A.cx, A.cy))[0] : SS[g.rng.int(0, SS.length - 1)];
      if (st) { let tx, ty, gid = null; if (conv) { const t = Arrive.target(g, A.cx, A.cy, 120); tx = t ? t.x : A.cx; ty = t ? t.y : A.cy; gid = t ? t.id : null; }
        else { const t = Arrive.target(g, st.x, st.y, 420); if (t) { tx = t.x; ty = t.y; gid = t.id; } else { tx = st.x; ty = st.y; } }
        st.used = (st.used || 0) + n; const d = dist(st.x, st.y, tx, ty); A.flows.push({ n, x0: st.x, y0: st.y, x1: tx, y1: ty, gid, t: 0, T: Math.max(3, d / ARR.walk + 3), vis: d > 20 && Nav.los(g, st.x, st.y, tx, ty, 'move') });
        if (g.cfg.faction === 'rev' && g.t - A.noteT > ARR.noteGap && !g.demo) { A.noteT = g.t; Sim.note(g, 'Llega gente por ' + st.name, 'good', 'rev'); Tips.show(g, 'arrive'); } } }
    else if (room <= 0) A.acc = Math.min(A.acc, 2);
    for (const f of A.flows) { f.t += 1; if (f.t < f.T) continue; f.done = true; const gr = f.gid != null ? g.groups.find(q => q.id === f.gid && !q.dead && !q.trapped) : null;
      let left = f.n; if (gr) left -= Mass.add(g, gr, f.n); if (left > 0) { const t = Arrive.target(g, f.x1, f.y1, 90); if (t) left -= Mass.add(g, t, left); } if (left > 0) Arrive.pool(g, f.x1, f.y1, left);
      if (gr && gr.fac === g.cfg.faction && !g.demo) Fx.text(g, gr.x, gr.y - 30, '+' + f.n, '#ff8fb5'); }
    A.flows = A.flows.filter(f => !f.done);
    for (const p of A.pools) { if (p.n <= 0) { p.dead = true; continue; } const t = Arrive.target(g, p.x, p.y, 60); if (t) { p.n -= Mass.add(g, t, p.n); continue; }
      if (p.n >= ARR.spont && Sim.coordUsed(g, 'rev') + 1 <= g.fac.rev.cap) { const nf = Nav.nearestFree(g, Math.floor(p.x / TILE), Math.floor(p.y / TILE), 6); if (!nf) continue; const n = Math.min(p.n, capOf({ type: 'manif' }));
        const gr = spawnGroupAt(g, 'rev', 'manif', [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE], n); p.n -= n; g.fac.rev.stats.spont = (g.fac.rev.stats.spont || 0) + 1; const S = sectorAtPx(g, gr.x, gr.y);
        Sim.note(g, 'Se forma un grupo espontáneo de ' + n + ' personas' + (S ? ' en ' + S.name : ''), g.cfg.faction === 'rev' ? 'good' : 'warn', null, { x: gr.x, y: gr.y }); Timeline.ev(g, 'event', 'Grupo espontáneo de ' + n + ' personas', 'rev', gr.x, gr.y); Auto.onSpawn(g, 'rev', gr); continue; }
      if (g.t - p.t0 > 20) p.n -= Math.max(1, Math.round(p.n * 0.015)); } // sin nadie con quien juntarse, la gente se acaba yendo
    A.pools = A.pools.filter(p => !p.dead && p.n > 0);
    if (g.tick % 300 < 30) { const H = A.hist || (A.hist = []); H.push([Math.round(g.t), Mass.people(g, 'rev'), A.total - (A.lastTot || 0), (A.left || 0) - (A.lastLeft || 0)]); A.lastTot = A.total; A.lastLeft = A.left || 0; if (H.length > 240) H.shift(); } },
  // gráfico de la jornada: gente en la calle (línea) y, cada 10 s, cuánta llega (verde) y cuánta se va (rojo)
  chart(g) { const H = g.arr && g.arr.hist; if (!H || H.length < 2) return ''; const W = 300, Hh = 70, n = H.length, mx = Math.max(50, ...H.map(h => h[1])), mb = Math.max(10, ...H.map(h => Math.max(h[2], h[3]))), bw = W / n;
    let s = `<svg viewBox="0 0 ${W} ${Hh + 26}" width="100%" style="background:#14121a;border:1px solid var(--line)">`;
    H.forEach((h, i) => { const a = h[2] / mb * 22, l = h[3] / mb * 22; s += `<rect x="${(i * bw).toFixed(1)}" y="${(Hh + 24 - a).toFixed(1)}" width="${Math.max(0.6, bw * 0.45).toFixed(1)}" height="${a.toFixed(1)}" fill="#7dffb0"/><rect x="${(i * bw + bw * 0.5).toFixed(1)}" y="${(Hh + 24 - l).toFixed(1)}" width="${Math.max(0.6, bw * 0.45).toFixed(1)}" height="${l.toFixed(1)}" fill="#ff7050"/>`; });
    s += `<polyline fill="none" stroke="#ff8fb5" stroke-width="2" points="${H.map((h, i) => (i * bw + bw / 2).toFixed(1) + ',' + (Hh - h[1] / mx * (Hh - 6)).toFixed(1)).join(' ')}"/><text x="4" y="12" fill="#e8e0d0" font-size="10">${mx}</text></svg>`;
    return '<div class="ph">Afluencia de la jornada</div>' + s + '<div class="dim" style="font-size:11px">Línea: gente en la calle · verde: llega · rojo: se va (cada 10 s) · ritmo actual ' + ((g.arr.last || 0) * 60).toFixed(0) + ' personas/min' + (g.arr.stops.some(q => q.closed) ? ' · accesos cortados: ' + g.arr.stops.filter(q => q.closed).length : '') + '</div>'; },
  draw(b, g, inView) { const A = g.arr; if (!A) return;
    for (const s of A.stops) { if (!inView(s.x, s.y, 20)) continue; const X = Math.round(s.x), Y = Math.round(s.y); b.fillStyle = OUTLINE; b.fillRect(X - 4, Y - 13, 9, 9); b.fillStyle = s.metro ? '#e0457b' : '#f3eef7'; b.fillRect(X - 3, Y - 12, 7, 7); drawTiny(b, s.metro ? 'M' : '>', X - 1, Y - 11, s.metro ? '#ffffff' : '#1a1418'); b.fillStyle = '#5a5248'; b.fillRect(X, Y - 5, 1, 5);
      if (s.closed) { b.fillStyle = '#3fa7ff'; for (let k = -4; k <= 4; k++) { b.fillRect(X + k, Y - 8 + k, 1, 1); b.fillRect(X + k, Y - 8 - k, 1, 1); } } }
    for (const f of A.flows) { if (!f.vis) continue; const k = Math.min(1, f.t / f.T) + (performance.now() % 1000) / 1000 / f.T, x = f.x0 + (f.x1 - f.x0) * k, y = f.y0 + (f.y1 - f.y0) * k; if (!inView(x, y, 20)) continue; const m = Math.min(f.n, 10), R = mulberry32(f.n * 31 + Math.round(f.x0));
      for (let i = 0; i < m; i++) { const px = Math.round(x + (R() - .5) * 12), py = Math.round(y + (R() - .5) * 8); b.fillStyle = CLOTH[(i * 3 + f.n) % CLOTH.length]; b.fillRect(px, py - 3, 2, 3); b.fillStyle = PAL_SKIN[i % PAL_SKIN.length]; b.fillRect(px, py - 5, 2, 2); } }
    for (const p of A.pools) { if (!inView(p.x, p.y, 30)) continue; const m = Math.min(p.n, 40), R = mulberry32(Math.round(p.x * 7 + p.y));
      for (let i = 0; i < m; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * (6 + Math.sqrt(m) * 2), px = Math.round(p.x + Math.cos(a) * r), py = Math.round(p.y + Math.sin(a) * r * 0.7); if (Nav.blockedPx(g, px, py)) continue; b.fillStyle = CLOTH[(i * 5) % CLOTH.length]; b.fillRect(px, py - 3, 2, 3); b.fillStyle = PAL_SKIN[i % PAL_SKIN.length]; b.fillRect(px, py - 5, 2, 2); }
      const t = p.n + ' ' + I18n.t('esperando'); drawTiny(b, t, Math.round(p.x - tinyWidth(t) / 2), Math.round(p.y - 22), '#f3eef7', '#000'); }
    if (A.convT > g.t && inView(A.cx, A.cy, 60)) { const on = Math.floor(performance.now() / 350) & 1, R2 = 34; for (let a = 0; a < 60; a += 2) { const px = Math.round(A.cx + Math.cos(a / 60 * 6.283) * R2), py = Math.round(A.cy + Math.sin(a / 60 * 6.283) * R2); b.fillStyle = on ? '#ff8fb5' : '#ffffff'; b.fillRect(px, py, 2, 2); }
      const t = I18n.t('CONVOCATORIA') + ' ' + Math.ceil(A.convT - g.t); drawTiny(b, t, Math.round(A.cx - tinyWidth(t) / 2), Math.round(A.cy - R2 - 8), '#ff8fb5', '#000'); } },
};
// la masa se deja llevar: sin órdenes, los grupos de manifestantes se desvían hacia lo que pasa (cámaras, puntos calientes, convocatorias, un enfrentamiento)
const Drift = {
  update(g) { if (!Arrive.on(g)) return; const P = g.cfg.faction, r2 = R => R * R;
    for (const gr of g.groups) { if (gr.dead || gr.fac !== 'rev' || gr.type !== 'manif' || gr.orders.length || gr.plan || gr.sit || gr.hold || gr.trapped || gr.combatT > 0 || gr.morale < 30 || g.rng.next() > 0.35) continue;
      const S = sectorAtPx(g, gr.x, gr.y); if (S && S.owner === 'rev') { const h = Sectors.heartPx(S); if (dist2(gr.x, gr.y, h[0], h[1]) < r2(HEART_R * TILE)) continue; } // en el corazón de un sector propio se quedan
      let best = null, bs = 0; const cand = (x, y, w, why) => { const d = dist(x, y, gr.x, gr.y); if (d < 40 || d > 260) return; const sc = w / (d + 40); if (sc > bs) { bs = sc; best = { x, y, why }; } };
      const C = g.hot2 && g.hot2.cur; if (C) cand(C.x, C.y, 3, 'el punto caliente');
      if (g.arr && g.arr.convT > g.t) cand(g.arr.cx, g.arr.cy, 4, 'la convocatoria');
      for (const n of g.npcs || []) if (n.k === 'prensa') cand(n.x, n.y, 1.5, 'las cámaras');
      for (const o of g.groups) if (!o.dead && o !== gr && o.combatT > 0 && dist2(o.x, o.y, gr.x, gr.y) < r2(180)) cand(o.x, o.y, 1.2, 'el jaleo');
      if (!best) continue; const d = dist(best.x, best.y, gr.x, gr.y), k = Math.min(45, d - 30) / d; const x = gr.x + (best.x - gr.x) * k, y = gr.y + (best.y - gr.y) * k;
      Orders.issue(g, [gr], { t: 'move', x, y, auto: true }, false);
      if (gr.fac === P && !g.demo && g.t - (g.driftNoteT || -99) > 120) { g.driftNoteT = g.t; Sim.note(g, UNIT_TYPES[gr.type].name + ': sin órdenes, la gente se acerca a ' + best.why, 'info', P, { x: gr.x, y: gr.y }); Tips.show(g, 'drift'); } } },
};
// información imperfecta: cuánta gente hay según quién lo cuente, y rumores en redes (o por la emisora) que a veces son falsos
const INFO = { gap: [70, 110], trueRev: 0.65, truePol: 0.8, jit: 30 };
const Info = {
  r50(v) { return Math.max(50, Math.round(v / 50) * 50); },
  est(g) { const real = Mass.people(g, 'rev'), R = mulberry32((g.cfg.seed ^ Math.floor(g.t / 60)) >>> 0), a = R(), b = R(), c = R();
    return { real, org: Info.r50(real * (1.35 + 0.35 * a)), pol: Info.r50(real * (0.5 + 0.15 * b)), own: Info.r50(real * (0.88 + 0.24 * c)) }; },
  text(g) { const E = Info.est(g); return 'En la calle: unas ' + E.own.toLocaleString('es') + ' personas (según la organización ' + E.org.toLocaleString('es') + '; según la policía ' + E.pol.toLocaleString('es') + ')'; },
  update(g) { if (!Arrive.on(g) || g.demo || g.cfg.spect) return; PerFac.run(g, ['rumor', 'info'], () => Info.update1(g)); },
  update1(g) { const I = g.info || (g.info = { next: 60 });
    for (const e of I.log || []) if (!e.done && g.t - e.t > 25) { e.done = true; const P = g.cfg.faction; Sim.note(g, (P === 'rev' ? 'Redes: ' : 'Emisora: ') + (e.real ? 'confirmado' : 'era falso') + ' — ' + e.what + ' en ' + e.where, e.real ? 'info' : 'good', P); }
    if (g.t < I.next) return; if (g.t - (I.vigT == null ? -99 : I.vigT) < 30) { I.next = g.t + 30; return; } // si los vigías acaban de avisar, no se pisa con rumores
    I.next = g.t + g.rng.range(INFO.gap[0], INFO.gap[1]);
    const P = g.cfg.faction, foe = enemyOf(P), real = g.rng.next() < (P === 'rev' ? INFO.trueRev : INFO.truePol); let x, y, what;
    const fg = groupsOf(g, foe).sort((a, b) => tot(b) - tot(a)); const busy = fg.find(q => q.combatT > 0);
    if (real && fg.length) { const q = busy || fg[g.rng.int(0, Math.min(2, fg.length - 1))]; x = q.x; y = q.y; what = busy ? (P === 'rev' ? 'dicen que la policía está cargando' : 'enfrentamientos') : (P === 'rev' ? 'dicen que hay policía' : 'concentración numerosa'); }
    else { const S = g.rng.pick(g.sectors.filter(s => !s.locked)); if (!S) return; [x, y] = Sectors.heartPx(S); what = P === 'rev' ? g.rng.pick(['dicen que la policía está cargando', 'dicen que hay policía', 'dicen que hay detenciones']) : g.rng.pick(['concentración numerosa', 'grupo con material', 'enfrentamientos']); }
    x += g.rng.range(-INFO.jit, INFO.jit); y += g.rng.range(-INFO.jit, INFO.jit); const S = sectorAtPx(g, x, y);
    (I.log || (I.log = [])).push({ t: g.t, real, what, where: S ? S.name : 'la zona' }); Sim.note(g, (P === 'rev' ? 'Redes: ' : 'Emisora: ') + what + (S ? ' en ' + S.name : '') + ' (sin confirmar)', 'warn', P, { x, y }); Tips.show(g, 'rumorNet'); },
};
// heridos: quien cae y no se levanta acaba en el hospital; la ciudad lo nota
const Hurt = {
  add(g, m) { if (g.demo) return; const H = g.hurt || (g.hurt = { rev: 0, pol: 0 }); H[m.fac]++; Dem.onHurt(g, m);
    if (H[m.fac] % 10 === 0) Opinion.add(g, m.fac === 'rev' ? 0.8 : -0.8, m.fac === 'rev' ? 'heridos entre la gente' : 'agentes heridos', m.x, m.y);
    if (H[m.fac] % 25 === 0) Sim.note(g, H[m.fac] + (m.fac === 'rev' ? ' personas de la revuelta' : ' agentes') + ' han acabado en el hospital', m.fac === g.cfg.faction ? 'bad' : 'info'); },
};
// refuerzos de otra comisaría: llegan tres unidades de agentes que no ocupan mando durante un rato; caro y con aviso a la revuelta
const REINF = { cost: 90, cd: 240, eta: 45, n: 3, dur: 300 };
const Reinf = {
  can(g) { const F = g.fac.pol; if (!Arrive.on(g)) return 'no disponible en este modo'; if ((F.reinfCD || 0) > g.t) return 'ya se han pedido (' + Math.ceil(F.reinfCD - g.t) + ' s)'; if (F.res.a < REINF.cost) return 'faltan ' + Math.ceil(REINF.cost - F.res.a) + ' de presupuesto'; return null; },
  call(g) { const w = Reinf.can(g); if (w) return w; const F = g.fac.pol; F.res.a -= REINF.cost; F.reinfCD = g.t + REINF.cd; F.extraCap = g.t + REINF.dur;
    for (let k = 0; k < REINF.n; k++) F.queue.push({ type: 'agentes', t: REINF.eta + k * 3, eta: REINF.eta }); Sim.recalcCaps(g);
    Sim.note(g, 'Refuerzos de otra comisaría: tres unidades de agentes llegarán en unos ' + REINF.eta + ' s', g.cfg.faction === 'pol' ? 'good' : 'warn'); Timeline.ev(g, 'event', 'Refuerzos de otra comisaría', 'pol'); return null; },
};
// turnos policiales: tras unas horas en la calle, una unidad arrastra cansancio hasta que la releva Logística (habilidad Relevo)
const SHIFT = { len: 420, max: 55 };
const Shift = {
  update(g) { if (!Arrive.on(g)) return; for (const gr of g.groups) { if (gr.dead || gr.fac !== 'pol' || gr.born == null) continue; const s = g.t - gr.born - SHIFT.len; if (s <= 0) { gr.shiftNoted = false; continue; }
    gr.fatigue = Math.max(gr.fatigue, Math.min(SHIFT.max, s / 6));
    if (!gr.shiftNoted && gr.fac === g.cfg.faction) { gr.shiftNoted = true; Sim.note(g, UNIT_TYPES[gr.type].name + ': llevan muchas horas de turno y se cansan; Logística puede relevarlos (habilidad Relevo)', 'warn', 'pol', { x: gr.x, y: gr.y }); } } },
};
