// =====================================================================
// INTERFAZ DE PARTIDA
// =====================================================================
const $ = id => document.getElementById(id);
const UI = {
  mode: null, drag: null, mouseS: [0, 0], mouseW: null, hoverGroup: null, selStruct: null, selLoc: null, hoverLoc: null, keys: new Set(), lastHot: { n: 0, t: 0 }, clickFx: null, panelT: 0,
  init() {
    const cv = $('game');
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', UI.onDown);
    window.addEventListener('mousemove', UI.onMove);
    window.addEventListener('mouseup', UI.onUp);
    cv.addEventListener('wheel', e => { if (!G) return; e.preventDefault(); R.setZoom(R.cam.z + (e.deltaY < 0 ? 1 : -1), e.clientX, e.clientY); }, { passive: false });
    window.addEventListener('keydown', UI.onKey);
    window.addEventListener('keyup', e => { UI.keys.delete(e.code); UI.altKey = e.altKey; });
    window.addEventListener('blur', () => UI.keys.clear());
    const mm = $('minimap');
    const miniMove = e => { const r = mm.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * G.md.W * TILE, y = (e.clientY - r.top) / r.height * G.md.H * TILE; return [x, y]; };
    mm.addEventListener('contextmenu', e => e.preventDefault());
    mm.addEventListener('mousedown', e => { if (!G) return; e.stopPropagation(); const p = miniMove(e); if (e.button === 2) { UI.contextOrder(p[0], p[1], e.shiftKey); return; } R.centerOn(p[0], p[1]); UI.miniDrag = true; });
    window.addEventListener('mousemove', e => { if (UI.miniDrag && G) { const p = miniMove(e); R.centerOn(p[0], p[1]); } });
    window.addEventListener('mouseup', () => UI.miniDrag = false);
    $('btnPause').onclick = () => UI.togglePause();
    $('btnSpeed').onclick = () => UI.toggleSpeed();
    $('btnObj').onclick = () => UI.toggleObjectives();
    $('btnMenu').onclick = () => Menus.gameMenu();
    $('btnHelp').onclick = () => Help.open();
    $('mainObj').onclick = () => UI.toggleObjectives();
    window.addEventListener('pointerdown', () => Sfx.resume()); window.addEventListener('keydown', () => Sfx.resume());
    $('hsGo').onclick = () => { if (G && G.hs) HotSeat.start(G); };
    $('hsMenu').onclick = () => { $('hsCover').hidden = true; Menus.gameMenu(); };
    $('objPanel').addEventListener('mousedown', e => { const d = e.target.closest('[data-nid]'); if (!d || !G) return; const n = G.notes.find(x => x.id === +d.dataset.nid); if (n && n.x != null) Alerts.go(G, n); });
    $('notes').addEventListener('mousedown', e => { const d = e.target.closest('[data-nid]'); if (!d || !G) return; const n = G.notes.find(x => x.id === +d.dataset.nid); if (n && n.x != null) Alerts.go(G, n); });
    $('dilBox').addEventListener('click', e => { const b = e.target.closest('[data-dil]'); if (!b || !G || !G.dil) return; const c = G.dil.cur[G.cfg.faction]; if (c) { Dil.choose(G, G.cfg.faction, c.id, +b.dataset.dil); Sfx.play('ack'); } });
    $('tipBox').addEventListener('click', e => { const b = e.target.closest('[data-tip]'); if (!b || !G) return; if (b.dataset.tip === 'off') { Settings.v.tips = false; Settings.save(); G.tipQ = []; } else if (G.tipQ) G.tipQ.shift(); });
    const pb = $('portraits');
    const cc = $('cmdCard');
    cc.addEventListener('click', e => { const b = e.target.closest('button'); if (b && G && !G.over) UI.cardClick(b, e); });
    cc.addEventListener('contextmenu', e => { e.preventDefault(); const b = e.target.closest('[data-act="ability"]'); if (b && G) { UI.toggleAuto(); UI.refresh(); } });
    cc.addEventListener('mouseover', e => { UI.tipEl = e.target.closest('button'); UI.cardTip(); });
    cc.addEventListener('mouseleave', () => { UI.tipEl = null; UI.cardTip(); });
    const fb = $('facBar'); fb.addEventListener('click', e => { const b = e.target.closest('button'); if (b && G && !G.over) UI.cardClick(b, e); }); fb.addEventListener('mouseover', e => { UI.tipEl = e.target.closest('button'); UI.cardTip(); }); fb.addEventListener('mouseleave', () => { UI.tipEl = null; UI.cardTip(); });
    $('selPanel').addEventListener('click', e => { const d = e.target.closest('.mc[data-gid]'); if (!d || !G) return; const gr = G.groups.find(x => x.id === +d.dataset.gid); if (!gr) return; G.sel = e.shiftKey ? G.sel.filter(x => x !== gr) : [gr]; UI.refresh(); });
    pb.addEventListener('mousedown', e => { if (!G) return; if (e.target.closest('[data-idle]')) { e.preventDefault(); UI.nextIdle(); return; } const u = e.target.closest('[data-unhide]'); if (u) { e.preventDefault(); UI.unhide(+u.dataset.unhide); return; }
      const uq = e.target.closest('[data-unq]'); if (uq) { e.preventDefault(); if (!UI.locked() && Sim.unrecruit(G, G.cfg.faction, +uq.dataset.unq)) { Sfx.play('tick'); Sim.note(G, 'Incorporación cancelada', 'info', G.cfg.faction); } UI.refresh(); return; }
      const d = e.target.closest('[data-gid]'); if (!d) return; e.preventDefault(); const gr = G.groups.find(x => x.id === +d.dataset.gid && !x.dead); if (!gr) return;
      if (e.shiftKey) G.sel = G.sel.includes(gr) ? G.sel.filter(x => x !== gr) : G.sel.concat([gr]); else G.sel = [gr]; UI.selStruct = null;
      const now = performance.now(); if (UI.lastPt === gr.id && now - UI.lastPtT < 350) UI.focusSel(); UI.lastPt = gr.id; UI.lastPtT = now; UI.refresh(); });
    pb.addEventListener('mousemove', e => { const d = e.target.closest('[data-gid]'); UI.hoverPortrait = d ? +d.dataset.gid : null; });
    pb.addEventListener('mouseleave', () => UI.hoverPortrait = null);
  },
  // ------------------------------------------------------------------ ratón
  pickMember(wx, wy, fac, r) { let best = null, bd = (r || 7) ** 2; for (const m of G.members) { if (m.dead || m.down) continue; if (fac && m.fac !== fac) continue; if (m.fac !== G.cfg.faction && !m.g.vis[G.cfg.faction]) continue; const d = dist2(m.x, m.y - 5, wx, wy); if (d < bd) { bd = d; best = m; } } return best; },
  pickStruct(wx, wy) { const tx = wx / TILE, ty = wy / TILE; for (const s of G.structs) if (s.line) { if (!(s.fac === G.cfg.faction || s.seen[G.cfg.faction])) continue; const q = Cover.rel(s, wx, wy); if (q.t >= -0.7 && q.t <= q.L + 0.7 && Math.abs(q.d) <= 0.9) return s; } else if ((s.fac === G.cfg.faction || s.seen[G.cfg.faction]) && tx >= s.x - 0.3 && tx < s.x + s.w + 0.3 && ty >= s.y - 0.5 && ty < s.y + s.h + 0.3) return s; return null; },
  pickProp(wx, wy) { const tx = wx / TILE, ty = wy / TILE; for (const p of G.props) if (p.state < 3 && tx >= p.x - 0.2 && tx < p.x + p.w + 0.2 && ty >= p.y - 0.2 && ty < p.y + p.h + 0.2) return p; return null; },
  pickDebris(wx, wy) { const tx = wx / TILE, ty = wy / TILE; for (const d of G.debris) if (tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h) return d; return null; },
  onDown(e) {
    if (!G || G.over) return; UI.mouseS = [e.clientX, e.clientY]; UI.mouseW = R.screenToWorld(e.clientX, e.clientY);
    if (e.button === 1) { e.preventDefault(); UI.pan = { x: e.clientX, y: e.clientY, cx: R.cam.x, cy: R.cam.y }; return; }
    if (G.editor) { e.preventDefault(); Editor.click(UI.mouseW.slice(), e.button === 2); return; }
    if (e.button === 2) { if (UI.mode && UI.mode.k === 'rally') { Act.rally(G, G.cfg.faction, null); UI.mode = null; Sim.note(G, 'Punto de reunión quitado', 'info', G.cfg.faction); UI.refresh(); return; } if (UI.mode && UI.mode.k !== 'order') { UI.mode = null; UI.bdrag = null; UI.refresh(); return; } UI.rdrag = { s0: [e.clientX, e.clientY], w0: UI.mouseW.slice(), active: false, shift: e.shiftKey, push: UI.ownSel().length ? UI.pickPushable(UI.mouseW[0], UI.mouseW[1]) : null }; return; }
    if (e.button !== 0) return;
    if (UI.mode && UI.mode.k === 'build') { if (STRUCT_TYPES[UI.mode.type].line) { UI.bdrag = { s0: [e.clientX, e.clientY], w0: UI.mouseW.slice(), active: false }; return; } UI.placeBuild(e.shiftKey); return; }
    if (UI.mode && UI.locked()) { UI.mode = null; UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'conv') { const r = Arrive.convoke(G, UI.mouseW[0], UI.mouseW[1]); if (r) UI.flash('No se puede convocar: ' + r); UI.mode = null; UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'rally') { Act.rally(G, G.cfg.faction, UI.mouseW.slice()); UI.mode = null; UI.clickFx = { x: UI.mouseW[0], y: UI.mouseW[1], t: performance.now(), c: '#ff8fb5' }; Sim.note(G, 'Los grupos nuevos irán al punto de reunión', 'good', G.cfg.faction); UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'deploy') { Deploy.apply(UI.mode.id, UI.ownSel(), UI.mouseW.slice(), e.shiftKey); UI.clickFx = { x: UI.mouseW[0], y: UI.mouseW[1], t: performance.now(), c: '#7dffb0' }; if (!e.shiftKey) UI.mode = null; UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'drone') { const r = Drone.launch(G, G.cfg.faction, UI.mouseW[0], UI.mouseW[1]); if (!r.ok) UI.flash('Dron: ' + r.why); UI.mode = null; UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'ability') { const gr = UI.mode.gr; const r = Abil.request(G, gr, UI.mouseW.slice(), UI.mode.which); if (!r.ok) UI.flash(r.why); else UI.mode = null; UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'order') { UI.orderAt(UI.mode.t, UI.mouseW[0], UI.mouseW[1], e.shiftKey); if (!e.shiftKey) UI.mode = null; UI.refresh(); return; }
    if (UI.mode && UI.mode.k === 'plan') { UI.planAt(UI.mode.t, UI.mouseW[0], UI.mouseW[1]); UI.mode = null; UI.refresh(); return; }
    UI.drag = { s0: [e.clientX, e.clientY], w0: UI.mouseW.slice(), active: false, shift: e.shiftKey };
  },
  onMove(e) {
    UI.mouseS = [e.clientX, e.clientY]; UI.altKey = e.altKey; if (!G) return; UI.mouseW = R.screenToWorld(e.clientX, e.clientY);
    if (UI.bdrag && !UI.bdrag.active && Math.hypot(e.clientX - UI.bdrag.s0[0], e.clientY - UI.bdrag.s0[1]) > 6) UI.bdrag.active = true;
    if (UI.pan) { R.cam.x = UI.pan.cx - (e.clientX - UI.pan.x) / R.cam.z; R.cam.y = UI.pan.cy - (e.clientY - UI.pan.y) / R.cam.z; R.clampCam(); }
    if (UI.drag && !UI.drag.active && Math.hypot(e.clientX - UI.drag.s0[0], e.clientY - UI.drag.s0[1]) > 5) UI.drag.active = true;
    if (UI.rdrag && !UI.rdrag.active && Math.hypot(e.clientX - UI.rdrag.s0[0], e.clientY - UI.rdrag.s0[1]) > 10 && G.sel.some(gr => gr.fac === G.cfg.faction)) UI.rdrag.active = true;
    if (UI.rdrag && UI.rdrag.active && !UI.rdrag.push && !UI.locked()) UI.rdrag.plan = UI.planLine(UI.ownSel(), UI.rdrag.w0, UI.mouseW);
  },
  onUp(e) {
    if (e.button === 1) { UI.pan = null; return; }
    if (e.button === 0 && UI.bdrag) { if (G && !G.over && UI.mode && UI.mode.k === 'build') UI.placeLine(e.shiftKey); UI.bdrag = null; return; }
    if (e.button === 2) { const rd = UI.rdrag; UI.rdrag = null; if (!rd || !G || G.over) return;
      if (UI.locked()) return;
      if (rd.push && rd.active) { UI.pushTo(rd.push, UI.mouseW, rd.shift); UI.refresh(); return; }
      const t = UI.mode && UI.mode.k === 'order' ? UI.mode.t : 'move';
      if (rd.active && rd.plan && t !== 'pmarcha') { for (const p of rd.plan) Orders.issue(G, [p.gr], { t, x: p.x, y: p.y, face: p.face, formW: p.formW }, rd.shift); UI.clickFx = { x: (rd.w0[0] + UI.mouseW[0]) / 2, y: (rd.w0[1] + UI.mouseW[1]) / 2, t: performance.now(), c: '#7dffb0' }; }
      else UI.contextOrder(rd.w0[0], rd.w0[1], rd.shift);
      if (UI.mode && UI.mode.k === 'order' && !rd.shift) UI.mode = null; UI.refresh(); return; }
    if (e.button !== 0 || !UI.drag || !G) { UI.drag = null; return; }
    const d = UI.drag; UI.drag = null; const P = G.cfg.faction;
    if (d.active) {
      const [x0, y0] = d.w0, [x1, y1] = UI.mouseW; const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
      const set = new Set(d.shift ? G.sel : []);
      for (const gr of G.groups) if (!gr.dead && gr.fac === P && gr.members.some(m => !m.down && m.x >= ax && m.x <= bx && m.y >= ay && m.y <= by)) set.add(gr);
      G.sel = [...set]; UI.selStruct = null;
    } else {
      const m = UI.pickMember(UI.mouseW[0], UI.mouseW[1], null, 8);
      if (m && m.fac === P) { if (d.shift) { G.sel = G.sel.includes(m.g) ? G.sel.filter(x => x !== m.g) : G.sel.concat([m.g]); } else G.sel = [m.g]; UI.selStruct = null;
        if (performance.now() - (UI.lastClick || 0) < 300 && UI.lastClickG === m.g) G.sel = G.groups.filter(gr => !gr.dead && gr.fac === P && gr.type === m.g.type && Math.abs(gr.x - R.cam.x - R.cv.width / R.cam.z / 2) < R.cv.width / R.cam.z / 2 && Math.abs(gr.y - R.cam.y - R.cv.height / R.cam.z / 2) < R.cv.height / R.cam.z / 2);
        UI.lastClick = performance.now(); UI.lastClickG = m.g; }
      else if (m) { UI.inspect = m.g; if (!d.shift) G.sel = []; UI.selStruct = null; }
      else { const s = UI.pickStruct(UI.mouseW[0], UI.mouseW[1]), L = s ? null : Locs.pick(G, UI.mouseW[0], UI.mouseW[1]); if (s) { UI.selStruct = s; if (!d.shift) G.sel = []; } else if (L) { G.sel = []; UI.selStruct = null; UI.inspect = null; UI.selLoc = L; Tips.show(G, 'locs'); } else if (!d.shift) { G.sel = []; UI.selStruct = null; UI.inspect = null; UI.selLoc = null; } }
    }
    UI.refresh();
  },
  // qué hará el clic derecho en este punto (lo usan el cursor, el recuadro de información y la orden)
  intentAt(wx, wy) { // (las consecuencias de un ataque las añade Cons.list en el tooltip)
    const P = G.cfg.faction; const sel = UI.ownSel(); if (!sel.length) return null;
    const builders = sel.filter(gr => UNIT_TYPES[gr.type].builder), nm = t => UNIT_TYPES[t].name;
    const em = UI.pickMember(wx, wy, enemyOf(P), 8);
    if (em) return { k: 'attack', em, label: 'atacar a ' + nm(em.g.type) };
    const own = UI.pickMember(wx, wy, P, 8);
    if (own) { const fol = sel.filter(gr => UNIT_TYPES[gr.type].aura && gr !== own.g); if (fol.length) return { k: 'follow', tg: own.g, fol, label: 'acompañar a ' + nm(own.g.type) }; }
    const s = UI.pickStruct(wx, wy);
    if (s && s.fac !== P) return { k: 'attack', s, label: 'derribar ' + STRUCT_TYPES[s.type].name.toLowerCase() };
    if (s && builders.length && (!s.built || s.hp < s.maxhp)) return { k: 'build', s, label: (s.built ? 'reparar ' : 'construir ') + STRUCT_TYPES[s.type].name.toLowerCase() };
    const db = UI.pickDebris(wx, wy);
    if (db && builders.length) return { k: 'dismantle', db, label: 'retirar escombros' };
    const pr = UI.pickProp(wx, wy);
    if (pr) { const PT = PROP_TYPES[pr.type], n = PT.name.toLowerCase(); return builders.length ? { k: 'dismantle', pr, label: 'desmontar ' + n + ' (+' + (P === 'rev' ? PT.mat : Math.floor(PT.mat / 2)) + ' mat.)' + (builders.length < sel.length ? ' · el resto lo destroza' : '') } : { k: 'attack', pr, label: 'destrozar ' + n }; }
    const fight = UI.mode && UI.mode.k === 'order' && UI.mode.t === 'fight';
    return { k: fight ? 'attack' : 'move', label: fight ? 'avanzar combatiendo' : 'mover', loc: Locs.pick(G, wx, wy) };
  },
  contextOrder(wx, wy, shift) {
    if (UI.locked()) return;
    const it = UI.intentAt(wx, wy); if (!it) return; const P = G.cfg.faction; const sel = UI.ownSel(); if (it.loc) { wx = it.loc.x; wy = it.loc.y; } /* clic derecho en un edificio: a su puerta */
    const builders = sel.filter(gr => UNIT_TYPES[gr.type].builder), others = sel.filter(gr => !UNIT_TYPES[gr.type].builder);
    UI.clickFx = { x: wx, y: wy, t: performance.now(), c: CURSOR_COL[it.k] };
    switch (it.k) {
      case 'attack':
        if (it.em) Orders.issue(G, sel, { t: 'attack', gid: it.em.g.id }, shift); else if (it.s) Orders.issue(G, sel, { t: 'hit', sid: it.s.id }, shift); else if (it.pr) Orders.issue(G, sel, { t: 'hit', pid: it.pr.id }, shift); else break;
        return;
      case 'follow': { Orders.issue(G, it.fol, { t: 'follow', gid: it.tg.id }, shift); const rest = sel.filter(gr => !it.fol.includes(gr) && gr !== it.tg); if (rest.length) UI.orderAt('move', wx, wy, shift, rest);
        Sim.note(G, [...new Set(it.fol.map(gr => UNIT_TYPES[gr.type].name))].join(', ') + ' acompaña a ' + UNIT_TYPES[it.tg.type].name, 'info', P); UI.clickFx.c = CURSOR_COL.follow; return; }
      case 'build': Orders.issue(G, builders, { t: 'build', sid: it.s.id }, shift); if (others.length) Orders.issue(G, others, { t: 'move', x: wx, y: wy + 14 }, shift); return;
      case 'dismantle':
        if (it.db) { Orders.issue(G, builders, { t: 'interact', did: it.db.id }, shift); if (others.length) Orders.issue(G, others, { t: 'move', x: wx, y: wy }, shift); }
        else { Orders.issue(G, builders, { t: 'interact', pid: it.pr.id }, shift); if (others.length) Orders.issue(G, others, { t: 'hit', pid: it.pr.id }, shift); }
        return;
    }
    UI.orderAt(UI.mode && UI.mode.k === 'order' ? UI.mode.t : 'move', wx, wy, shift);
  },
  orderAt(t, wx, wy, shift, only) {
    if (UI.locked()) return;
    const sel = only || UI.ownSel(); if (!sel.length) return;
    if (t === 'pmarcha') { Asamblea.propose(G, sel, 'marcha', wx, wy); UI.clickFx = { x: wx, y: wy, t: performance.now(), c: '#ffe14d' }; return; }
    for (const p of UI.planClick(sel, [wx, wy], shift)) Orders.issue(G, [p.gr], { t, x: p.x, y: p.y, face: p.face }, shift);
    UI.clickFx = { x: wx, y: wy, t: performance.now(), c: t === 'fight' ? '#ff6050' : t === 'hold' ? '#9fd4ff' : '#7dffb0' };
  },
  ownSel() { return G.sel.filter(gr => !gr.dead && gr.fac === G.cfg.faction); },
  // posición de partida de cada grupo (al encadenar órdenes, su último destino)
  startOf(gr, shift) { if (shift) for (let i = gr.orders.length - 1; i >= 0; i--) { const o = gr.orders[i]; if (o.x != null) return [o.x, o.y]; } return [gr.x, gr.y]; },
  snap(x, y, fx, fy) { if (!Nav.blockedPx(G, x, y)) return [x, y]; const nf = Nav.nearestFree(G, Math.floor(x / TILE), Math.floor(y / TILE), 6); return nf ? [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE] : [fx, fy]; },
  // clic: los grupos conservan su disposición relativa y miran en la dirección de la marcha
  planClick(sel, P, shift) {
    let cx = 0, cy = 0; const st = sel.map(gr => UI.startOf(gr, shift)); st.forEach(s => { cx += s[0]; cy += s[1]; }); cx /= sel.length; cy /= sel.length;
    let mx = 0; st.forEach(s => mx = Math.max(mx, dist(s[0], s[1], cx, cy))); const sc = mx > 110 ? 110 / mx : 1;
    const face = dist(cx, cy, P[0], P[1]) > 6 ? Math.atan2(P[1] - cy, P[0] - cx) : null;
    return sel.map((gr, i) => { const p = UI.snap(P[0] + (st[i][0] - cx) * sc, P[1] + (st[i][1] - cy) * sc, P[0], P[1]); return { gr, x: p[0], y: p[1], face: face != null ? face : gr.head }; });
  },
  // arrastre: despliegue a lo largo de la línea, mirando hacia el lado contrario al de llegada
  planLine(sel, A, B) {
    if (!sel.length) return []; const L = Math.max(1, dist(A[0], A[1], B[0], B[1])); const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L; let px = -uy, py = ux;
    let cx = 0, cy = 0; for (const gr of sel) { cx += gr.x; cy += gr.y; } cx /= sel.length; cy /= sel.length;
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; if ((mx - cx) * px + (my - cy) * py < 0) { px = -px; py = -py; }
    const face = Math.atan2(py, px);
    const order = sel.slice().sort((a, b) => ((a.x - A[0]) * ux + (a.y - A[1]) * uy) - ((b.x - A[0]) * ux + (b.y - A[1]) * uy));
    const tot = order.reduce((s, gr) => s + Math.max(1, gr.alive), 0); let pos = 0; const out = [];
    for (const gr of order) { const w = L * Math.max(1, gr.alive) / tot; const c = pos + w / 2; pos += w;
      const p = UI.snap(A[0] + ux * c, A[1] + uy * c, A[0], A[1]); out.push({ gr, x: p[0], y: p[1], face, formW: Math.max(10, w - (order.length > 1 ? 8 : 0)) }); }
    return out;
  },
  setForm(form) { if (UI.locked()) return; for (const gr of UI.ownSel()) Form.set(G, gr, form); UI.refresh(); },
  setStance(st) { if (UI.locked()) return; for (const gr of UI.ownSel()) Form.setStance(gr, st); UI.refresh(); },
  cycleForm() { const s = UI.ownSel(); if (!s.length) return; const nx = FORM_ORDER[(FORM_ORDER.indexOf(s[0].form) + 1) % FORM_ORDER.length]; UI.setForm(nx); Sim.note(G, 'Formación: ' + FORMS[nx].name, 'info', G.cfg.faction); },
  cycleStance() { const s = UI.ownSel(); if (!s.length) return; const nx = STANCE_ORDER[(STANCE_ORDER.indexOf(s[0].stance) + 1) % STANCE_ORDER.length]; UI.setStance(nx); Sim.note(G, 'Postura: ' + STANCES[nx].name, 'info', G.cfg.faction); },
  placeBuild(shift) {
    if (UI.locked()) return;
    const m = UI.mode; const tx = Math.floor(UI.mouseW[0] / TILE), ty = Math.floor(UI.mouseW[1] / TILE);
    const builders = G.sel.filter(gr => UNIT_TYPES[gr.type].builder && gr.fac === G.cfg.faction);
    const r = Build.place(G, G.cfg.faction, m.type, tx, ty, m.rot, builders);
    if (!r.ok) { UI.flash(r.why); return; }
    if (!builders.length) Sim.note(G, 'Proyecto colocado sin constructores: selecciona un grupo constructor y haz clic derecho sobre él', 'warn', G.cfg.faction);
    if (!shift) UI.mode = null; UI.refresh();
  },
  // plan de barrera según el ratón: tramo encadenado, arrastre o ajuste automático a la calle
  buildPlan() {
    const m = UI.mode; if (!m || !UI.mouseW) return null; const P = G.cfg.faction; const mx = UI.mouseW[0] / TILE, my = UI.mouseW[1] / TILE;
    let A = m.chain || (UI.bdrag && UI.bdrag.active ? [UI.bdrag.w0[0] / TILE, UI.bdrag.w0[1] / TILE] : null);
    if (!A) return Build.autoLine(G, P, m.type, mx, my, m.flip);
    let dx = mx - A[0], dy = my - A[1]; const L = Math.hypot(dx, dy);
    if (UI.altKey || UI.keys.has('AltLeft') || UI.keys.has('AltRight')) { // 8 direcciones, en pasos de casilla entera (diagonales limpias)
      const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, ux = Math.round(Math.cos(a)), uy = Math.round(Math.sin(a)); const n = Math.min(LINE_MAX - 1, Math.round(L / Math.hypot(ux, uy)));
      A = [Math.floor(A[0]) + .5, Math.floor(A[1]) + .5]; return Build.linePlan(G, P, m.type, A[0], A[1], A[0] + ux * n, A[1] + uy * n, m.flip); }
    if (L > LINE_MAX - 1) { dx *= (LINE_MAX - 1) / L; dy *= (LINE_MAX - 1) / L; }
    return Build.linePlan(G, P, m.type, A[0], A[1], A[0] + dx, A[1] + dy, m.flip);
  },
  placeLine(shift) {
    if (UI.locked()) return;
    const P = G.cfg.faction; const p = UI.buildPlan(); if (!p) { UI.flash('Coloca la barrera sobre una calle'); return; }
    const builders = G.sel.filter(gr => UNIT_TYPES[gr.type].builder && gr.fac === P);
    const r = Build.place(G, P, p.type, p, builders); if (!r.ok) { UI.flash(r.why); return; }
    if (!builders.length) Sim.note(G, 'Proyecto colocado sin constructores: selecciona un grupo constructor y haz clic derecho sobre él', 'warn', P);
    if (shift) UI.mode.chain = [p.bx, p.by]; else UI.mode = null; UI.refresh();
  },
  pickPushable(wx, wy) { const P = G.cfg.faction; const pr = UI.pickProp(wx, wy); if (pr && Push.can(G, P, pr)) return { kind: 'p', ob: pr };
    const s = UI.pickStruct(wx, wy); if (s && s.line && Push.can(G, P, s)) return { kind: 's', ob: s }; return null; },
  // empujar: lo hace el grupo seleccionado más cercano al objeto
  pushTo(po, w, shift) {
    if (UI.locked()) return;
    const sel = UI.ownSel().filter(gr => !(gr.type === 'escudos' && gr.abilityT > 0)); if (!sel.length) return;
    const c = Push.center(G, po.ob); sel.sort((a, b) => dist2(a.x, a.y, c[0], c[1]) - dist2(b.x, b.y, c[0], c[1]));
    const d = UI.snap(w[0], w[1], c[0], c[1]);
    Orders.issue(G, [sel[0]], Object.assign({ t: 'push', x: d[0], y: d[1] }, po.kind === 'p' ? { pid: po.ob.id } : { sid: po.ob.id }), shift);
    Sim.note(G, UNIT_TYPES[sel[0].type].name + ': a empujar ' + Push.name(po.ob), 'info', G.cfg.faction);
    UI.clickFx = { x: d[0], y: d[1], t: performance.now(), c: '#ffe14d' };
  },
  cycleGroup(back) { if (!G) return; const L = groupsOf(G, G.cfg.faction); if (!L.length) return; const cur = G.sel.length === 1 ? L.indexOf(G.sel[0]) : -1;
    const gr = L[(cur + (back ? -1 : 1) + L.length) % L.length]; G.sel = [gr]; R.centerOn(gr.x, gr.y); UI.refresh(); },
  rallyAction() { if (UI.locked()) return; UI.mode = { k: 'rally' }; Sim.note(G, 'Punto de reunión: haz clic en el mapa (clic derecho lo quita)', 'info', G.cfg.faction); UI.refresh(); },
  toggleAuto() { const s = UI.ownSel(); if (!s.length) return; const on = !s.every(q => q.autoAbil); Act.set(G, s, 'autoAbil', on);
    Sim.note(G, (on ? 'Habilidad automática: ' : 'Habilidad manual: ') + (s.length === 1 ? UNIT_TYPES[s[0].type].ability.name : s.length + ' grupos'), 'info', G.cfg.faction); UI.refresh(); },
  // cuánto tardaría la selección propia en tomar el sector, ya en su corazón y sin oposición
  opinionSummary(g) { if (g.opinion == null) return ''; const L = Object.entries(g.opLog || {}).filter(e => Math.abs(e[1]) >= 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4);
    const eu = Settings.v.lang === 'eu', T = x => I18n.t(x);
    return '<p data-noi18n>' + (eu ? 'Amaierako iritzi publikoa: ' : 'Opinión pública al final: ') + '<b>' + Math.round(g.opinion) + '</b> (' + T(Opinion.label(g)) + ')' + (L.length ? (eu ? ' · gehien eragin zuena: ' : ' · lo que más pesó: ') + L.map(e => T(e[0]) + ' ' + (e[1] > 0 ? '+' : '−') + Math.round(Math.abs(e[1]))).join(', ') : '') + '</p>'; },
  captureEstimate(S) { if (S.locked) return ''; const P = G.cfg.faction; if (S.owner === P) return ''; const sel = G.sel.filter(gr => !gr.dead && gr.fac === P); if (!sel.length) return '';
    let v = 0; for (const gr of sel) for (const m of gr.members) if (!m.dead && !m.down) v += UNIT_TYPES[m.type].presence * (FORMS[gr.form] || FORMS.bloque).presence; if (!v) return '';
    const need = P === 'rev' ? 100 - S.p : S.p + 100, t = Math.ceil(need / Math.min(9, 2 + Math.sqrt(v) * 1.1));
    return '<br><span class="dim">Tu selección, en el corazón y sin oposición: ~' + t + ' s</span>'; },
  planAt(k, wx, wy) { const sel = UI.ownSel(); if (!sel.length) return; let p = null;
    if (k === 'defend') { const S = sectorAtPx(G, wx, wy); if (!S || S.locked) return UI.flash('Elige un sector activo'); p = { k, sid: S.id }; }
    else if (k === 'press') p = { k, x: wx, y: wy };
    else { const m = UI.pickMember(wx, wy, G.cfg.faction, 10); const t = m && m.g; if (!t || sel.includes(t)) return UI.flash('Elige otro grupo propio'); p = { k, gid: t.id }; }
    for (const gr of sel) Plan.set(G, gr, Object.assign({}, p)); Sim.note(G, 'Intención: ' + Plan.label(G, sel[0]), 'info', G.cfg.faction); UI.clickFx = { x: wx, y: wy, t: performance.now(), c: '#ffe14d' }; },
  sitAction() { if (UI.locked() || G.cfg.faction !== 'rev') return; const sel = UI.ownSel().filter(q => q.type === 'manif' || q.type === 'anim'); if (!sel.length) return; const on = !sel.every(q => q.sit);
    Act.sit(G, sel, on); Sim.note(G, on ? 'Sentada: la gente se sienta en el sitio' : 'La gente se levanta', 'info', 'rev'); if (on) Tips.show(G, 'sit'); UI.refresh(); },
  diluteAction() { if (UI.locked()) return; const sel = G.sel.filter(gr => !gr.dead && gr.fac === G.cfg.faction); if (G.cfg.faction !== 'rev' || !sel.length) return;
    let ok = 0, why = null; for (const gr of sel) { const r = Dilute.go(G, gr); if (r) why = r; else ok++; }
    if (ok) { Sim.note(G, ok + (ok > 1 ? ' grupos se diluyen' : ' grupo se diluye') + ' entre el vecindario; reaparece desde su casilla en la fila de grupos', 'info', 'rev'); Tips.show(G, 'dilute'); } if (why) UI.flash('No se puede diluir: ' + why); UI.refresh(); },
  detainAction() { if (UI.locked()) return; const sel = G.sel.filter(gr => !gr.dead && gr.fac === G.cfg.faction && DETAIN_TYPES.includes(gr.type)); if (G.cfg.faction !== 'pol' || !sel.length) return;
    const on = !sel.every(q => q.detain); Act.set(G, sel, 'detain', on); Sim.note(G, on ? 'Detenciones activadas: quien caiga ante estos grupos quedará detenido (sube la opinión a favor de la revuelta)' : 'Detenciones desactivadas', 'info', 'pol'); UI.refresh(); },
  splitSel() { if (UI.locked()) return; const s = UI.ownSel(); if (s.length !== 1) { UI.flash('Selecciona un solo grupo para dividirlo'); return; } const r = Groups.split(G, s[0]); if (!r.ok) { UI.flash(r.why); return; } if (r.net) return;
    G.sel = [s[0], r.ng]; Sim.note(G, UNIT_TYPES[s[0].type].name + ': dividido en dos grupos de ' + s[0].alive + ' y ' + r.ng.alive, 'info', G.cfg.faction); UI.refresh(); },
  mergeSel() { if (UI.locked()) return; const s = UI.ownSel(); if (s.length < 2) { UI.flash('Selecciona dos o más grupos del mismo tipo'); return; } const r = Groups.merge(G, s); if (!r.ok) { UI.flash(r.why); return; }
    G.sel = [r.main]; Sim.note(G, UNIT_TYPES[r.main.type].name + ': se suman ' + r.moved + ' personas (' + r.main.alive + ' en total)', 'info', G.cfg.faction); UI.refresh(); },
  deployAction(id) { if (UI.locked()) return; if (UI.ownSel().length < 2) { UI.flash('Selecciona dos o más grupos para desplegarlos'); return; } UI.mode = { k: 'deploy', id }; Sim.note(G, 'Despliegue «' + Deploy.label(id) + '»: haz clic en el destino (los grupos miran en la dirección de la marcha)', 'info', G.cfg.faction); UI.refresh(); },
  saveDeploy(slot) { if (Deploy.save(slot, UI.ownSel())) Sim.note(G, 'Despliegue guardado como «Mío ' + slot + '»', 'good', G.cfg.faction); else UI.flash('Selecciona dos o más grupos colocados como quieras guardarlos'); UI.refresh(); },
  droneAction() { if (UI.locked() || G.cfg.faction !== 'pol') return; const c = Drone.can(G, 'pol'); if (!c.ok) { UI.flash('Dron: ' + c.why); return; }
    UI.mode = { k: 'drone' }; Sim.note(G, 'Dron: haz clic en la zona que quieres vigilar', 'info', 'pol'); UI.refresh(); },
  // dos jugadores: no se dan órdenes mientras corre la simulación ni con la pantalla de relevo
  locked() { return !!(G && ((G.hs && G.hs.stage !== 'plan') || G.seeAll)); },
  flash(msg) { Sfx.play('deny'); Sim.note(G, msg, 'warn', G.cfg.faction); },
  // ------------------------------------------------------------------ teclado
  onKey(e) {
    if (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (Menus.capture) { e.preventDefault(); Menus.capture(e.code); return; }
    if (!G || $('hud').hidden) return;
    if (!$('hsCover').hidden) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); HotSeat.start(G); } else if (e.code === 'Escape') { e.preventDefault(); $('hsCover').hidden = true; Menus.gameMenu(); } return; }
    if (e.code === 'Escape') { e.preventDefault(); if (UI.mode && UI.mode.chain) { UI.mode.chain = null; UI.refresh(); } else if (UI.mode) { UI.mode = null; UI.bdrag = null; UI.refresh(); } else if (!$('modal').hidden) Menus.closeModal(); else if (UI.buildMenuOpen || UI.pop) { UI.buildMenuOpen = false; UI.pop = null; UI.refresh(); } else if (UI.selLoc) { UI.selLoc = null; UI.refresh(); } else Menus.gameMenu(); return; }
    if (!$('modal').hidden) return;
    const K = Settings.v.keys; const code = e.code;
    if ((code === 'AltLeft' || code === 'AltRight') && UI.mode && UI.mode.k === 'build') { e.preventDefault(); UI.altKey = true; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) e.preventDefault();
    UI.keys.add(code);
    const dm = /^Digit([1-9])$/.exec(code);
    // con una página de la tarjeta abierta, los números eligen su opción
    if (dm && !e.ctrlKey && !e.altKey && !e.metaKey && !UI.assignNext && (UI.pop || UI.buildMenuOpen)) { const b = $('cmdCard').querySelector('[data-n="' + dm[1] + '"]'); if (b) { e.preventDefault(); UI.cardClick(b, e); return; } }
    if (dm) { const n = +dm[1]; e.preventDefault();
      if (e.ctrlKey || e.altKey || e.metaKey || UI.assignNext) { UI.assignNext = false; for (const gr of G.groups) if (gr.hot === n && gr.fac === G.cfg.faction) gr.hot = null; G.hot[n] = G.sel.slice(); for (const gr of G.sel) gr.hot = n; if (G.tutorial) G.tutorial.flags.hotkeySet = true; Sim.note(G, 'Selección asignada a la tecla ' + n, 'info', G.cfg.faction); }
      else { const list = (G.hot[n] || []).filter(gr => !gr.dead); if (list.length) { if (e.shiftKey) G.sel = [...new Set(G.sel.concat(list))]; else G.sel = list; if (G.tutorial && G.tutorial.flags.hotkeySet) G.tutorial.flags.hotkey = true;
        const now = performance.now(); if (UI.lastHot.n === n && now - UI.lastHot.t < 350) UI.focusSel(); UI.lastHot = { n, t: now }; } }
      UI.refresh(); return; }
    if ((e.ctrlKey || e.metaKey) && code === 'KeyA') { e.preventDefault(); UI.selectAll(); return; }
    if (e.ctrlKey || e.metaKey) return;
    if (code === 'KeyK' && G.sel.length) { UI.assignNext = true; Sim.note(G, 'Pulsa un número (1-9) para asignar la selección', 'info', G.cfg.faction); return; }
    const act = Object.keys(K).find(k => K[k] === code);
    switch (act) {
      case 'pause': UI.togglePause(); break;
      case 'speed': UI.toggleSpeed(); break;
      case 'objectives': UI.toggleObjectives(); break;
      case 'ability': UI.abilityAction(); break;
      case 'ability2': UI.ability2Action(); break;
      case 'form': if (UI.propMode()) UI.doAction('pmarcha'); else UI.cycleForm(); break;
      case 'stance': if (UI.propMode()) UI.doAction('presistir'); else UI.cycleStance(); break;
      case 'bando': { const b = $('facBar').querySelector('[data-conv],[data-reinf]'); if (b) UI.cardClick(b, e); } break;
      case 'hold': UI.doAction('hold', e.shiftKey); break;
      case 'stop': UI.doAction('stop'); break;
      case 'regroup': UI.doAction('regroup'); break;
      case 'fight': UI.doAction('fight'); break;
      case 'build': UI.toggleBuildMenu(); break;
      case 'rotate': if (UI.mode && UI.mode.k === 'build') { if (STRUCT_TYPES[UI.mode.type].line) UI.mode.flip = !UI.mode.flip; else UI.mode.rot = !UI.mode.rot; } break;
      case 'focus': UI.focusSel(); break;
      case 'drone': if (G.cfg.faction === 'rev') UI.sitAction(); else UI.droneAction(); break;
      case 'cycle': UI.cycleGroup(e.shiftKey); break;
      case 'rally': UI.rallyAction(); break;
      case 'split': UI.splitSel(); break;
      case 'merge': UI.mergeSel(); break;
      case 'dilute': UI.diluteAction(); break;
      case 'detain': UI.detainAction(); break;
      case 'recruit': if (!UI.locked()) { UI.pop = UI.pop === 'rec' ? null : 'rec'; UI.buildMenuOpen = false; UI.refresh(); } break;
      case 'idle': UI.nextIdle(); break;
      case 'alert': e.preventDefault(); UI.lastAlert(); break;
      case 'mute': Settings.v.mute = !Settings.v.mute; Settings.save(); Sfx.setVol(); Sim.note(G, Settings.v.mute ? 'Sonido silenciado (M)' : 'Sonido activado (M)', 'info', G.cfg.faction); break;
    }
    if (code === 'Delete' && UI.selStruct && UI.selStruct.fac === G.cfg.faction) UI.cancelStruct();
    if (UI.buildMenuOpen && /^Numpad([1-9])$/.test(code)) { const t = structsOf(G, G.cfg.faction)[+code.slice(6) - 1]; if (t) UI.startBuild(t); }
    if (code === 'F1') { e.preventDefault(); const id = G && !G.demo ? Codex.under() : null; if (id && (CODEX[id] || id.startsWith('u_'))) Codex.open(id); else Help.open(); return; }
    if (code === 'F3') { Settings.v.fps = !Settings.v.fps; Settings.save(); }
  },
  focusSel() { const s = G.sel.filter(gr => !gr.dead); if (!s.length) return; let x = 0, y = 0; for (const gr of s) { x += gr.x; y += gr.y; } R.centerOn(x / s.length, y / s.length); },
  togglePause() { if (!G || G.over) return; if (G.hs) { if (G.hs.stage === 'plan') HotSeat.endPlan(G); return; } G.paused = !G.paused; G.autoPauseWhy = null; UI.refresh(); },
  toggleSpeed() { G.speed = G.seeAll ? (G.speed >= 4 ? 1 : G.speed * 2) : G.speed === 1 ? 2 : 1; UI.refresh(); },
  toggleObjectives() { const p = $('objPanel'); p.hidden = !p.hidden; UI.refreshObjectives(); },
  doAction(a, shift) {
    if (UI.locked()) return;
    const sel = G.sel.filter(gr => !gr.dead && gr.fac === G.cfg.faction); if (!sel.length) return;
    if ((a === 'stop' || a === 'hold') && sel.some(gr => gr.plan)) { Act.set(G, sel, 'plan', null); Sim.note(G, 'Intención cancelada', 'info', G.cfg.faction); }
    if (a === 'stop') Orders.stop(G, sel);
    else if (a === 'regroup') Orders.issue(G, sel, { t: 'regroup' }, false);
    else if (a === 'hold') { Orders.stop(G, sel); Act.set(G, sel, 'hold', true); for (const gr of sel) Form.setStance(gr, 'defensiva'); const cov = Cover.holdBehind(G, sel);
      Sim.note(G, cov.length ? (cov.length > 1 ? cov.length + ' grupos se parapetan' : UNIT_TYPES[cov[0].type].name + ' se parapeta') + ' tras la barricada, en postura defensiva' : 'Mantienen la posición en postura defensiva', 'info', G.cfg.faction); }
    else if (a === 'fight') { UI.mode = { k: 'order', t: 'fight' }; Sim.note(G, 'Combatir: haz clic en el destino; los grupos atacarán lo que encuentren', 'info', G.cfg.faction); }
    else if (a === 'move') { UI.mode = { k: 'order', t: 'move' }; }
    else if (a === 'pmarcha') { UI.mode = { k: 'order', t: 'pmarcha' }; Sim.note(G, 'Proponer marcha: haz clic en el destino', 'info', G.cfg.faction); }
    else if (a === 'presistir') Asamblea.propose(G, sel, 'resistir');
    UI.refresh();
  },
  abilityAction() {
    if (UI.locked()) return;
    const sel = G.sel.filter(gr => !gr.dead && gr.fac === G.cfg.faction); if (!sel.length) return;
    for (const gr of sel) { const A = UNIT_TYPES[gr.type].ability;
      if (A.target) { if (gr.abilityCD <= 0) { UI.mode = { k: 'ability', gr }; Sim.note(G, A.name + ': elige el punto de destino (alcance marcado)', 'info', G.cfg.faction); return; } continue; }
      const r = Abil.request(G, gr); if (!r.ok && sel.length === 1) UI.flash(A.name + ': ' + r.why); }
    UI.refresh();
  },
  ability2Action() {
    if (UI.locked()) return;
    const sel = G.sel.filter(gr => !gr.dead && gr.fac === G.cfg.faction && UNIT_TYPES[gr.type].ability2); if (!sel.length) return;
    const gr = sel.find(x => (x.ability2CD || 0) <= 0) || sel[0]; const A = UNIT_TYPES[gr.type].ability2;
    if ((gr.ability2CD || 0) > 0) { UI.flash(A.name + ': en recuperación (' + Math.ceil(gr.ability2CD) + ' s)'); return; }
    if (A.cost && G.fac[gr.fac].res.m < A.cost) { UI.flash(A.name + ': faltan materiales (' + A.cost + ')'); return; }
    UI.mode = { k: 'ability', gr, which: 2 }; Sim.note(G, A.name + ': elige el punto de destino (alcance marcado)', 'info', G.cfg.faction); UI.refresh();
  },
  toggleBuildMenu() { if (UI.locked()) return; if (!G.sel.some(gr => UNIT_TYPES[gr.type].builder) && !UI.buildMenuOpen) { UI.buildMenuOpen = true; } else UI.buildMenuOpen = !UI.buildMenuOpen; UI.refresh(); },
  startBuild(type) { if (UI.locked()) return; UI.mode = { k: 'build', type, rot: false, flip: false, chain: null }; UI.buildMenuOpen = false; if (STRUCT_TYPES[type].line) Tips.show(G, 'line'); UI.refresh(); },
  cancelStruct() { if (UI.locked()) return; const s = UI.selStruct; if (!s) return; const n = Build.cancel(G, s); Sim.note(G, (s.built ? 'Desmontada: ' : 'Proyecto cancelado: ') + STRUCT_TYPES[s.type].name + ' (+' + n + ' ' + FACTIONS[s.fac].res.m.toLowerCase() + ')', 'info', s.fac); UI.selStruct = null; UI.refresh(); },
  // ------------------------------------------------------------------ cámara (por fotograma)
  camera(dt) {
    if (!G) return; const K = Settings.v.keys; const sp = 420 * Settings.v.camSpeed / R.cam.z * dt * (R.cam.z / 2 + 0.5);
    let dx = 0, dy = 0;
    if (UI.keys.has(K.left) || UI.keys.has('ArrowLeft')) dx -= sp; if (UI.keys.has(K.right) || UI.keys.has('ArrowRight')) dx += sp;
    if (UI.keys.has(K.up) || UI.keys.has('ArrowUp')) dy -= sp; if (UI.keys.has(K.down) || UI.keys.has('ArrowDown')) dy += sp;
    if ((Settings.v.edge || window.innerHeight >= screen.height - 1) && !Settings.v.calmCam && document.hasFocus()) /* en pantalla completa, siempre */ { const [mx, my] = UI.mouseS; if (mx < 6) dx -= sp; if (mx > R.cv.width - 6) dx += sp; if (my < 6) dy -= sp; if (my > R.cv.height - 6) dy += sp; }
    if (dx || dy) { R.cam.x += dx; R.cam.y += dy; R.clampCam(); }
  },
  // ------------------------------------------------------------------ paneles HTML
  refresh() { UI.panelT = 0; },
  update(dt) {
    if (!G) return;
    UI.panelT -= dt; R.padT = $('hud').hidden ? 0 : $('topbar').offsetHeight * (Settings.v.uiScale || 1); R.padB = $('hud').hidden ? 0 : $('cmdCard').offsetHeight * (Settings.v.uiScale || 1);
    // hover
    const overCv = document.elementFromPoint(UI.mouseS[0], UI.mouseS[1]) === R.cv;
    if (UI.hoverPortrait) UI.hoverGroup = G.groups.find(x => x.id === UI.hoverPortrait && !x.dead) || null;
    else if (UI.mouseW && overCv) { const m = UI.pickMember(UI.mouseW[0], UI.mouseW[1], null, 8); UI.hoverGroup = m ? m.g : null; } else UI.hoverGroup = null;
    UI.intent = UI.mouseW && overCv && !G.over && (!UI.mode || UI.mode.k === 'order') ? UI.intentAt(UI.mouseW[0], UI.mouseW[1]) : null;
    UI.cursor(overCv);
    UI.tooltip();
    UI.notes();
    UI.tipBox(); Dil.box(); UI.stack();
    $('pauseBanner').hidden = (!G.paused && !(G.hs && G.hs.stage === 'run')) || !!G.over || !!(G.hs && G.hs.stage === 'cover'); $('pauseFrame').hidden = !G.paused || !!G.over || !!G.editor;
    if (G.hs && G.hs.stage === 'cover' && $('hsCover').hidden && $('modal').hidden && !G.over) HotSeat.cover(G);
    const pbt = G.hs ? (G.hs.stage === 'run' ? '▶ SIMULANDO · quedan ' + Math.ceil(G.hs.runT) + ' s · mira lo que pasa' : '✎ TURNO DE ' + FACTIONS[G.cfg.faction].name.toUpperCase() + ' — da tus órdenes y pulsa ESPACIO para terminar el turno') : G.autoPauseWhy ? 'PAUSA: ' + G.autoPauseWhy + ' · ESPACIO reanuda' : 'PAUSA · ESPACIO reanuda'; if ($('pauseBanner').textContent !== pbt) $('pauseBanner').textContent = pbt;
    $('fps').hidden = !Settings.v.fps;
    if (G.tutorial) UI.tutorialBox();
    if (UI.panelT > 0) return; UI.panelT = 0.15;
    UI.topbar(); UI.bottomPanel(); UI.portraits(); UI.mainObjective();
    for (const gr of G.sel) { if (gr.dead || gr.fac !== G.cfg.faction) continue; const T = UNIT_TYPES[gr.type]; if (T.aura) Tips.show(G, 'support'); if (T.builder) Tips.show(G, 'builder'); }
    if (!$('objPanel').hidden) UI.refreshObjectives();
  },
  cursor(overCv) {
    let c = 'crosshair';
    if (overCv && !UI.pan && !(UI.drag && UI.drag.active)) {
      if (UI.mode && UI.mode.k === 'build') c = CURSORS.build;
      else if (UI.mode && UI.mode.k === 'ability') c = 'crosshair';
      else if (UI.intent) c = CURSORS[UI.intent.k];
      else if (UI.hoverGroup && UI.hoverGroup.fac === G.cfg.faction) c = 'pointer';
    }
    if (UI.curC !== c) { R.cv.style.cursor = c; UI.curC = c; }
  },
  // ------------------------------------------------------------------ fila de ejército: ociosos · grupos · en camino · diluidos
  // ocioso: parado, sin órdenes ni intención, fuera de combate y fuera del corazón de un sector (ahí está haciendo presencia)
  idleGroups() { const P = G.cfg.faction, r2 = (HEART_R * TILE) ** 2; return groupsOf(G, P).filter(gr => { if (gr.orders.length || gr.plan || gr.combatT > 0 || gr.trapped) return false; const S = sectorAtPx(G, gr.x, gr.y); if (!S) return true; const h = Sectors.heartPx(S); return dist2(gr.x, gr.y, h[0], h[1]) > r2; }); },
  nextIdle() { const L = UI.idleGroups(); if (!L.length) { UI.flash('No hay grupos ociosos'); return; } const gr = L[(L.indexOf(G.sel[0]) + 1) % L.length]; G.sel = [gr]; UI.selStruct = null; UI.focusSel(); UI.refresh(); },
  selectAll() { G.sel = groupsOf(G, G.cfg.faction).slice(); UI.selStruct = null; UI.refresh(); },
  lastAlert() { const P = G.cfg.faction; for (let i = G.notes.length - 1; i >= 0; i--) { const n = G.notes[i]; if (n.x != null && (n.fac === 'all' || n.fac === P)) { Alerts.go(G, n); return; } } },
  unhide(i) { if (UI.locked()) return; const c = [R.cam.x + R.cv.width / R.cam.z / 2, R.cam.y + R.cv.height / R.cam.z / 2]; const r = Dilute.back(G, i, c); if (r) UI.flash('No pueden reaparecer: ' + r); UI.refresh(); },
  portraits() {
    const P = G.cfg.faction, F = G.fac[P]; const idle = UI.idleGroups().length;
    let h = `<div class="pt idle${idle ? '' : ' none'}" data-idle="1" title="${escapeHtml('Grupos ociosos: parados, sin órdenes y fuera del centro de un sector [' + Settings.keyName(Settings.v.keys.idle) + ']')}"><span class="ico">${ico('hold')}</span><span class="n">${idle}</span></div>`;
    for (const gr of groupsOf(G, P)) { const T = UNIT_TYPES[gr.type]; let hp = 0; for (const m of gr.members) if (!m.down) hp += m.hp / m.maxhp; hp = gr.alive ? hp / gr.alive : 0;
      const mc = mCol(gr.morale, 0); const st = gr.lowT > 0 ? ' crit' : gr.trapped ? ' trap' : gr.morale < 20 ? ' warnp' : '';
      h += `<div class="pt${G.sel.includes(gr) ? ' sel' : ''}${st}" data-gid="${gr.id}" title="${escapeHtml(T.name + ' · ' + tot(gr) + ' integrantes · moral ' + Math.round(gr.morale) + ' · salud ' + Math.round(hp * 100) + '% · ' + gr.action)}"><span class="hk">${gr.hot || ''}</span>${gr.combatT > 0 ? '<i class="cmb"></i>' : ''}<span class="ico ico-${gr.type}"></span><span class="n">${tot(gr)}</span><span class="bar"><span style="width:${gr.morale | 0}%;background:${mc}"></span></span><span class="bar"><span style="width:${Math.round(hp * 100)}%;background:#9fd4ff"></span></span></div>`; }
    F.queue.forEach((q, i) => { h += `<div class="pt ghost" data-unq="${i}" title="${escapeHtml('En camino: ' + UNIT_TYPES[q.type].name + ' · clic para cancelar y recuperar el coste')}"><span class="ico ico-${q.type}"></span><span class="n">${q.eta ? '~' + Math.max(5, Math.round(q.t / 5) * 5) + 's' : i === 0 ? Math.ceil(q.t) + 's' : '…'}</span></div>`; });
    if (P === 'rev' && F.hidden && F.hidden.length) { const wp = Dilute.where(G, [R.cam.x + R.cv.width / R.cam.z / 2, R.cam.y + R.cv.height / R.cam.z / 2]);
      F.hidden.forEach((q, i) => { const w = Dilute.wait(G, q, wp); h += `<div class="pt ghost${w > 0 || !wp ? '' : ' ready'}" data-unhide="${i}" title="${escapeHtml('Diluidos: ' + UNIT_TYPES[q.type].name + ' ×' + q.n + ' · clic para reaparecer en el punto de reunión o sector propio más cercano a la vista')}"><span class="ico ico-${q.type}"></span><span class="n">${w > 0 ? w + 's' : wp ? '✓' : '—'}</span></div>`; }); }
    const el = $('portraits'); if (el._h !== h) { el.innerHTML = h; el._h = h; }
    const bh = $('bottomPanel').offsetHeight; el.style.bottom = (bh + 6) + 'px'; $('fps').style.bottom = (bh + el.offsetHeight + 12) + 'px';
  },
  mainObjective() {
    const el = $('mainObj'); const mo = G.mainObj ? G.mainObj(G) : null; if (!mo) { el.hidden = true; return; }
    el.hidden = false; const p = clamp(mo.p || 0, 0, 1);
    const h = `<div class="mot">★ ${escapeHtml(mo.text)}</div><span class="bar"><span style="width:${Math.round(p * 100)}%;background:var(--warn)"></span></span>`;
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
  },
  tipBox() {
    const el = $('tipBox'); const q = G.tipQ || [];
    if (!q.length || !Settings.v.tips || G.over) { el.hidden = true; return; }
    el.hidden = false; el.style.top = 'auto'; el.style.setProperty('bottom', ($('bottomPanel').offsetHeight + (innerWidth <= 700 ? 160 : 12)) + 'px', 'important');
    const eu = Settings.v.lang === 'eu' && TIPS_EU[q[0]]; const h = `<div class="ph">Consejo${q.length > 1 ? ' (' + q.length + ')' : ''}</div><div${eu ? ' data-noi18n' : ''}>${eu || TIPS[q[0]]}</div><div class="acts"><button data-tip="ok">Entendido</button><button data-tip="off">No mostrar más consejos</button></div>`;
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
  },
  topbar() {
    const P = G.cfg.faction, F = G.fac[P], FA = FACTIONS[P];
    const inc = F.inc || { a: 0, m: 0 }; const sg = v => (v >= 0 ? '+' : '') + v.toFixed(1);
    $('topbar').classList.toggle('fac-pol', P === 'pol');
    const put = (id, h, t) => { const e = $(id); if (e._h !== h) { e.innerHTML = h; e._h = h; } e.title = t; };
    put('resA', `${ico(P === 'pol' ? 'coin' : 'heart')}<b>${Math.floor(F.res.a)}</b><i class="${inc.a < 0 ? 'neg' : ''}">${F.res.a >= RES_CAP.a && inc.a >= 0 ? 'máx.' : sg(inc.a) + '/s'}</i>`, FA.res.a + ': ' + FA.resHelp.a + ' · Reserva máxima ' + RES_CAP.a + ': por encima, los ingresos normales se pierden');
    put('resM', `${ico('brick')}<b>${Math.floor(F.res.m)}</b><i>${F.res.m >= RES_CAP.m ? 'máx.' : sg(inc.m) + '/s'}</i>`, FA.res.m + ': ' + FA.resHelp.m + ' · Reserva máxima ' + RES_CAP.m + ': por encima, los ingresos normales se pierden');
    put('resC', `${ico('nodes')}<b>${Sim.coordUsed(G, P)}/${F.cap}</b>`, FA.res.c + ': ' + FA.resHelp.c);
    if (P === 'pol') put('resX', `${ico('siren')}<b>${F.alert}/4</b>`, 'Nivel de alerta: más presupuesto y nuevas unidades. Sube con el tiempo y con los sectores de la revuelta.');
    if (G.opinion != null) put('resO', `${ico('opinion')}<b>${Math.round(G.opinion)}</b><span class="opbar"><span style="left:${G.opinion.toFixed(0)}%"></span></span>`, Settings.v.lang === 'eu' ? 'Iritzi publikoa: ' + I18n.t(Opinion.label(G)) + ' (0 = poliziaren alde, 100 = matxinadaren alde). Iritzia altua denean matxinadak diru gehiago jasotzen du eta jende gehiago batzen zaio, eta bere sektoreetan auzokideek laguntzen dute; baxua denean, alderantziz. Igotzen dute jende baketsuaren aurkako kargek, kapsulatzeek eta atxiloketek; jaisten dute molotovek, hondamenek eta lehenengo jotzeak.' : 'Opinión pública: ' + Opinion.label(G) + ' (0 = con la policía, 100 = con la revuelta). Con opinión alta la revuelta ingresa e incorpora más deprisa y en sus sectores los vecinos ayudan; con opinión baja, al revés. La suben las cargas contra gente pacífica, los encapsulamientos y las detenciones; la bajan los molotov, los destrozos y atacar primero.');
    else $('resO').innerHTML = '';
    if (G.press) put('resP', Press.hud(G), Press.tip(G)); else $('resP').innerHTML = '';
    if (G.opinion != null) { const L = Object.entries(G.opLog || {}).filter(e => Math.abs(e[1]) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5), eu = Settings.v.lang === 'eu';
      if (L.length) $('resO').title += '\n\n' + (eu ? 'Gehien eragin duena:' : 'Lo que más ha pesado hasta ahora:') + '\n' + L.map(e => (e[1] > 0 ? '▲ +' : '▼ −') + Math.abs(e[1]).toFixed(1) + '  ' + I18n.t(e[0])).join('\n'); }
    if (P === 'rev') put('resX', `${ico('flag')}<b>${sectorsOwned(G, 'rev')}/${G.sectors.length}</b>`, 'Sectores que controlas: cada uno da su bonificación.');
    const sub = (G.phase ? Phase.label(G).replace(/^Fase: /, '') : G.cfg.mission ? MISSIONS[G.cfg.mission].title.replace(/^.*· /, '') : '') + ' · ' + fmtTime(G.t) + (G.timeLimit ? ' / ' + fmtTime(G.timeLimit) : '');
    const ch = `<b>${Clock.hhmm(G)}${(G.night || 0) >= 0.5 ? ' ☾' : ''}</b><small>${escapeHtml(sub)}</small>${City.label(G) ? `<small class="city">${escapeHtml(City.label(G))}</small>` : ''}`; const ce = $('clock'); if (ce._h !== ch) { ce.innerHTML = ch; ce._h = ch; }
    ce.title = 'Hora del día (1 s de juego = 30 s) · tiempo de partida';
    $('btnSpeed').textContent = '×' + G.speed;
    const bp = $('btnPause'), ph = G.hs ? (G.hs.stage === 'run' ? '▶ ' + Math.ceil(G.hs.runT) + ' s' : 'Terminar turno') : ico(G.paused ? 'play' : 'pause');
    if (bp._h !== ph) { bp.innerHTML = ph; bp._h = ph; bp.classList.toggle('txt', !!G.hs); }
    $('facBadge').textContent = FA.name; $('facBadge').style.background = FA.color;
    $('modeLabel').textContent = G.cfg.mission ? MISSIONS[G.cfg.mission].title : 'Modo libre';
  },
  // ------------------------------------------------------------------ barra inferior: tarjeta de órdenes · selección · minimapa
  // botón de la tarjeta. o: { a: atributos data, ic: icono, n: nombre, d: descripción, k: tecla, c: coste (ficha), b: cifra en la esquina, w: por qué no se puede, cls, x: extra }
  // acciones del bando: siempre a mano en la barra lateral, tenga lo que tenga seleccionado
  facSlots(P, F, C, kn) { const slot = new Array(15).fill('');
      if (P === 'pol' && Arrive.on(G)) { const w = Reinf.can(G); slot[8] = C({ a: 'data-reinf="1"', ic: ico('van'), k: kn('bando'), n: 'Refuerzos de otra comisaría', d: 'Llegan tres unidades de agentes en unos ' + REINF.eta + ' s y no ocupan mando durante ' + Math.round(REINF.dur / 60) + ' minutos. La revuelta se entera.', c: REINF.cost + ' presupuesto · cada ' + REINF.cd + ' s', b: REINF.cost, w }); }
      if (P === 'pol') { const c = Drone.can(G, P); slot[9] = C({ a: 'data-drone="1"', ic: ico('drone'), n: 'Dron de vigilancia', d: 'Revela una zona amplia durante ' + DRONE.dur + ' s, también de noche. Disponible desde alerta ' + DRONE.alert + '.', k: kn('drone'), b: DRONE.cost, w: c.ok ? null : c.why }); }
      if (P === 'rev' && Arrive.on(G)) { const w = Arrive.can(G); slot[11] = C({ a: 'data-conv="1"', ic: ico('megafono'), k: kn('bando'), n: 'Convocar', d: 'Llama a la gente a un punto del mapa por redes y megafonía: durante ' + ARR.convT + ' s llega el ' + Math.round((ARR.convK - 1) * 100) + ' % más de gente y va hacia allí. Si no hay ningún grupo, se forma uno espontáneo.', c: ARR.convCost + ' apoyo · cada ' + ARR.convCd + ' s', b: ARR.convCost, w, cls: G.arr && G.arr.convT > G.t ? 'on' : '' }); }
      slot[10] = C({ a: 'data-rally="1"', ic: ico('rally'), n: 'Punto de reunión', d: 'Los grupos nuevos van allí solos. Clic derecho en el mapa lo quita.', k: kn('rally'), cls: F.rally ? 'on' : '' });
      if (P === 'pol' && G.esc) { const E = G.esc, nx = ESC[E.lvl + 1], legal = Protocol.legal(G), w = E.warn != null && !legal ? Math.ceil((E.wt || PROTO.warnT) - (G.t - E.warn)) : 0;
        slot[11] = C({ a: 'data-proto="warn"', ic: ico('megapol'), n: 'Aviso de disolución', d: 'La gente tiene ' + PROTO.warnT + ' s para irse (parte se marcha); después podrás escalar sin coste de opinión', c: 'Protocolo: ' + ESC[E.lvl].name, cls: E.warn != null ? 'on' : '', b: w ? w + 's' : E.warn != null ? '✓' : null });
        if (nx) slot[12] = C({ a: 'data-proto="up"', ic: ico('siren'), n: 'Escalar a ' + nx.name, d: nx.desc, c: legal ? (G.t - E.lastT < PROTO.stepT ? 'Escalada precipitada: cuesta ' + PROTO.rushOp + ' de opinión' : 'Sin coste: el aviso está cumplido') : 'Sin aviso cumplido: cuesta ' + PROTO.noWarnOp + ' de opinión', cls: legal ? '' : 'hot', b: '▲' });
        if (E.lvl > 0) slot[13] = C({ a: 'data-proto="down"', ic: ico('peace'), n: 'Rebajar a ' + ESC[E.lvl - 1].name, b: '▼' }); }
    return slot.filter(Boolean); },
  facBar() { const el = $('facBar'); if (!el || !G) return; const P = G.cfg.faction, F = G.fac[P], K = Settings.v.keys, kn = k => Settings.keyName(K[k]), C = UI.cbtn;
    const acts = UI.facSlots(P, F, C, kn); acts.push(C({ a: 'data-pop="rec"', ic: ico('plus'), n: P === 'rev' ? 'Incorporar grupos' : 'Incorporar unidades', s: 'Incorporar', d: 'Abre la página para incorporar grupos nuevos (después, un número del 1 al 9).', k: kn('recruit'), cls: UI.pop === 'rec' ? 'on' : '' }));
    patchHTML(el, `<div class="cph">${P === 'rev' ? 'Asamblea' : 'Jefatura'}</div><div class="fbg">${acts.join('')}</div>`); },
  cbtn(o) { const at = (k, v) => v ? ` data-${k}="${escapeHtml(String(v))}"` : '';
    return `<button class="cb${o.cls ? ' ' + o.cls : ''}${o.w ? ' dis' : ''}" ${o.a}${at('tn', o.n)}${at('td', o.d)}${at('tk', o.k)}${at('tc', o.c)}${at('tw', o.w)} aria-label="${escapeHtml(o.n)}">${o.ic}<span class="cl">${escapeHtml(UI.short(o))}</span>${o.k ? `<span class="ck">${escapeHtml(o.k)}</span>` : ''}${o.b != null ? `<span class="cc">${o.b}</span>` : ''}${o.x || ''}</button>`; },
  // etiqueta corta de cada botón (la descripción larga sigue en el recuadro de ayuda)
  short(o) { if (o.s) return o.s; const n = String(o.n || ''); const M = [['Incorporar con el teclado', '1-9'], ['Proponer resistir', 'Resistir'], ['Proponer marcha', 'Proponer'], ['Punto de reunión', 'Reunión'], ['Aviso de disolución', 'Aviso'], ['Refuerzos de otra comisaría', 'Refuerzos'], ['Dron de vigilancia', 'Dron'], ['Combatir', 'Atacar'], ['Guardar como Mío', 'Guardar'], ['Escalar a', 'Escalar'], ['Rebajar a', 'Rebajar'], ['Incorporar ', null], ['Postura ', null], ['Formación ', null], ['Detenciones', 'Arrestos'], ['Reagrupar', 'Reagrupar']];
    for (const [k, v] of M) if (n.startsWith(k)) { const r = v || n.slice(k.length); return r.charAt(0).toUpperCase() + r.slice(1).split(' ')[0]; }
    const w = n.split(/[ :·(]/)[0]; return w.length > 11 ? w.slice(0, 10) + '.' : w; },
  // en vertical, el panel de abajo crece: retratos, botones táctiles y consejos se colocan encima de él
  stack() { const narrow = innerWidth <= 700, h = $('bottomPanel').offsetHeight; if (narrow === UI._narrow && h === UI._bh) return; UI._narrow = narrow; UI._bh = h;
    for (const [id, off] of [['portraits', 6], ['touchBar', 70]]) { const el = $(id); if (narrow) el.style.setProperty('bottom', (h + off) + 'px', 'important'); else el.style.removeProperty('bottom'); } },
  propMode() { const own = UI.ownSel(); return G.cfg.faction === 'rev' && Asamblea.on(G) && own.length > 0 && own.every(q => q.type === 'manif'); },
  cardClick(b, e) {
    const d = b.dataset, P = G.cfg.faction; Sfx.play('tick'); if (d.why) { UI.flash(I18n.t(d.why)); return; }
    if (d.back) { UI.pop = null; UI.buildMenuOpen = false; }
    else if (d.loc && P === 'pol') { const L = UI.selLoc; if (!L || UI.locked()) return;
      if (d.loc === 'writ') { const why = Locs.writ(G, L); if (why) UI.flash('No se puede pedir: ' + why); }
      else { const n = d.loc === 'evict' || LOC_KINDS[L.kind].fac === 'pol' ? 2 : 1, sent = Locs.dispatch(G, L, n); if (!sent) UI.flash('No hay unidades libres'); else { G.sel = sent; UI.selLoc = null; Sim.note(G, [...new Set(sent.map(q => UNIT_TYPES[q.type].name))].join(', ') + ': a la puerta de ' + Locs.label(L), 'info', 'pol', { x: L.x, y: L.y }); UI.clickFx = { x: L.x, y: L.y, t: performance.now(), c: CURSOR_COL.move }; } } }
    else if (d.loc) { const L = UI.selLoc; if (!L || UI.locked() || P !== 'rev') return;
      if (d.loc === 'open') { const why = Locs.start(G, L, d.kind); if (why) UI.flash('No se puede abrir: ' + why); else Sim.note(G, LOC_KINDS[d.kind].name + ': ' + (L.n.rev ? 'abriendo' : 'lleva un grupo a la puerta para abrirlo'), 'info', 'rev', { x: L.x, y: L.y }); }
      else if (d.loc === 'cancel') Locs.cancel(G, L); else if (d.loc === 'close') Locs.close(G, L);
      else if (d.loc === 'strike') { const why = Locs.strike(G, L); if (why) UI.flash('No se puede convocar: ' + why); }
      else if (d.loc === 'smash') Act.locTask(G, L, L.task === 'smash' ? null : 'smash'); }
    else if (d.act) { const a = d.act;
      if (a === 'sit') UI.sitAction(); else if (a === 'ability') UI.abilityAction(); else if (a === 'ability2') UI.ability2Action(); else if (a === 'build') UI.toggleBuildMenu(); else if (a === 'cancel') UI.cancelStruct(); else if (a === 'split') UI.splitSel(); else if (a === 'merge') UI.mergeSel(); else if (a === 'dilute') UI.diluteAction(); else if (a === 'detain') UI.detainAction();
      else if (a === 'rotate') { if (UI.mode && UI.mode.k === 'build') { if (STRUCT_TYPES[UI.mode.type].line) UI.mode.flip = !UI.mode.flip; else UI.mode.rot = !UI.mode.rot; } }
      else if (a === 'cancelmode') { UI.mode = null; UI.bdrag = null; }
      else UI.doAction(a); }
    else if (d.pop) { UI.pop = UI.pop === d.pop ? null : d.pop; UI.buildMenuOpen = false; }
    else if (d.plan) { UI.pop = null; const k = d.plan; if (k === 'none') { Act.set(G, UI.ownSel(), 'plan', null); } else { UI.mode = { k: 'plan', t: k }; Sim.note(G, k === 'defend' ? 'Intención: haz clic en el sector que quieres defender' : k === 'press' ? 'Intención: haz clic en el punto que quieres presionar' : 'Intención: haz clic en el grupo propio que quieres escoltar', 'info', P); } }
    else if (d.build) UI.startBuild(d.build);
    else if (d.dep) { UI.pop = null; UI.deployAction(d.dep); }
    else if (d.savedep) { UI.pop = null; UI.saveDeploy(d.savedep); }
    else if (d.form) { UI.pop = null; UI.setForm(d.form); }
    else if (d.stance) { UI.pop = null; UI.setStance(d.stance); }
    else if (d.auto) { const s = UI.ownSel(); if (s.length) { if (d.auto === 'abil') UI.toggleAuto(); else { const on = s.some(q => q.noRet); Act.set(G, s, 'noRet', !on); } } }
    else if (d.rec) { if (UI.locked()) return; const n = e && e.shiftKey ? 5 : 1; let done = 0, r = null; for (let i = 0; i < n; i++) { r = Sim.recruit(G, P, d.rec); if (!r.ok) break; done++; }
      if (!done) UI.flash(r.why); else Sim.note(G, UNIT_TYPES[d.rec].name + (done > 1 ? ' ×' + done : '') + ' en camino (5 s)', 'info', P); }
    else if (d.rally) UI.rallyAction();
    else if (d.reinf) { if (UI.locked()) return; const w = Reinf.call(G); if (w) UI.flash('No se pueden pedir refuerzos: ' + w); }
    else if (d.conv) { if (UI.locked()) return; const w = Arrive.can(G); if (w) UI.flash('No se puede convocar: ' + w); else { UI.mode = { k: 'conv' }; Sim.note(G, 'Convocatoria: haz clic en el punto al que llamas a la gente', 'info', 'rev'); } }
    else if (d.proto) { if (UI.locked()) return; const k = d.proto, r = k === 'warn' ? Protocol.warn(G) : k === 'up' ? Protocol.raise(G) : Protocol.lower(G); if (r) UI.flash(r); }
    else if (d.drone) UI.droneAction();
    UI.refresh();
  },
  // ficha explicativa del botón bajo el ratón (nombre, tecla, coste, qué hace y por qué no se puede)
  cardTip() { const tt = $('cardTip'), b = UI.tipEl; if (!b || !b.isConnected || !b.dataset.tn || $('hud').hidden) { tt.hidden = true; return; }
    const d = b.dataset, h = `<div class="th"><b>${escapeHtml(d.tn)}</b>${d.tk ? `<kbd>${escapeHtml(d.tk)}</kbd>` : ''}${d.tc ? `<span class="tc">${escapeHtml(d.tc)}</span>` : ''}</div>${d.td ? `<div>${escapeHtml(d.td)}</div>` : ''}${d.tw ? `<div class="tw">${escapeHtml(d.tw)}</div>` : ''}`;
    if (tt._h !== h) { tt.innerHTML = h; tt._h = h; } tt.hidden = false; tt.style.bottom = ($('bottomPanel').offsetHeight + $('portraits').offsetHeight + 14) + 'px'; },
  bottomPanel() {
    const P = G.cfg.faction, F = G.fac[P]; const sel = G.sel.filter(gr => !gr.dead); const own = sel.filter(gr => gr.fac === P); const K = Settings.v.keys, kn = k => Settings.keyName(K[k]), C = UI.cbtn;
    const sk = sel.map(q => q.id).join(','); if (UI._psk !== sk) { UI._psk = sk; UI.pop = null; }
    const kbar = (label, v, col) => `<span>${label}</span><span class="kbar"><span style="width:${clamp(v, 0, 100) | 0}%;background:${col}"></span></span>`;
    const resM = FACTIONS[P].res.m.toLowerCase(), back = C({ a: 'data-back="1"', ic: ico('cancel'), n: 'Volver', k: 'Esc' });
    if (sel.length || UI.selStruct || (UI.mode && UI.mode.k === 'build') || (UI.selLoc && !(G.locs || []).includes(UI.selLoc))) UI.selLoc = null;
    const slot = new Array(15).fill(''); let card = '', page = 'Órdenes';
    // ---- panel de selección
    if (UI.mode && UI.mode.k === 'build') {
      const S = STRUCT_TYPES[UI.mode.type]; card = `<div class="kcard" style="--fc:var(--warn)"><div class="kname">Colocando: ${S.name}${UI.mode.chain ? ' · encadenando tramos' : ''}</div><div class="kact">`;
      if (S.line) { const p = UI.curPlan, c = UI.buildCheck, sc = UI.buildScore;
        if (p && !p.why) card += `Longitud ${Math.round(p.len)} m · ${p.cells.length} tramos · coste ${p.cost} · obra ${p.time} s${p.partial ? ' · <span class="neg">no cubre toda la calle</span>' : ''}<br>`;
        card += c && !c.ok ? '<span class="neg">No válida: ' + escapeHtml(c.why) + '</span>' : sc ? '<b>' + escapeHtml(Build.valueText(p, sc)) + '</b> <span class="dim">(gris: ruta actual del rival · naranja: con la barrera)</span>' : '';
        card += `<br>Clic: de acera a acera · arrastra para dibujarla (Alt: 8 direcciones) · R: frente · Shift: encadena · clic derecho/Esc: ${UI.mode.chain ? 'deja de encadenar' : 'cancela'}`; }
      else card += `${UI.buildCheck && !UI.buildCheck.ok ? '<span class="neg">No válida: ' + UI.buildCheck.why + '</span>' : 'Posición válida: clic izquierdo para confirmar'} · clic derecho/Esc cancela`;
      card += '</div></div>';
    } else if (UI.selLoc) {
      const L = UI.selLoc, LK = LOC_KINDS[L.st === 'proj' ? L.want : L.kind], S = G.sectors[L.sid], pg = Locs.prog(L), fc = L.st === 'shut' || !LK ? '#8a8494' : LK.fac === 'priv' ? '#e0a800' : FACTIONS[LK.fac].color;
      const who = !LK ? 'Sin dueño' : LK.fac === 'priv' ? 'Negocio privado' : FACTIONS[LK.fac].name;
      card = `<div class="kcard one" style="--fc:${fc}"><div class="kport"><span class="ico kloc">${ico('loc')}</span></div><div class="kmain"><div class="kname">${escapeHtml(Locs.label(L))}</div>
        <div class="kact">${escapeHtml(S.name)} · ${who} · ${escapeHtml(Locs.stateText(G, L))}</div>
        <div class="kmeta">${escapeHtml(LK ? LK.desc : 'Edificio vacío. La revuelta puede abrir aquí un gaztetxe, una sede sindical, una asociación de vecinos o una radio libre: elige en la tarjeta y ten un grupo delante de la puerta hasta que abra.')}</div>${L.st === 'open' && LK && P === 'pol' && LK.fac === 'rev' ? '<div class="kmeta"><b>' + (LK.legal ? 'Para precintarlo: protocolo en ' + ESC[LOC.sealLvl].name + ' u orden judicial, y una unidad delante de la puerta sin gente de la revuelta.' : L.kind === 'radio' ? 'Para precintarlo, mantén una unidad delante de la puerta sin gente de la revuelta.' : 'Para desalojarlo, mantén una unidad delante de la puerta sin gente de la revuelta.') + '</b></div>' : L.st === 'open' && LK && P === 'rev' && LK.fac === 'pol' ? '<div class="kmeta"><b>La presión cuenta con ' + LOC.pressN + ' personas o más delante de la puerta, y más que policías.</b></div>' : ''}</div>
        <div class="kbars">${pg ? kbar(L.st === 'proj' ? 'apertura' : L.ev > 0 ? (LK.legal || L.kind === 'radio' ? 'precinto' : 'desalojo') : L.pk > 0 ? 'cierre' : L.press > 0 ? 'presión' : 'reapertura', pg[0] * 100, pg[1]) : ''}<span>delante</span><span class="kfront"><b style="color:var(--rev)">${L.n.rev}</b> revuelta · <b style="color:var(--pol)">${L.n.pol}</b> policía</span></div></div>`;
    } else if (UI.selStruct) {
      const st = UI.selStruct, S = STRUCT_TYPES[st.type];
      const builder = G.groups.find(gr => !gr.dead && gr.orders[0] && gr.orders[0].t === 'build' && gr.orders[0].sid === st.id);
      card = `<div class="kcard one" style="--fc:${FACTIONS[st.fac].color}"><div class="kport"><span class="ico ico-s-${st.type}"></span></div><div class="kmain"><div class="kname">${S.name}</div><div class="kact">${FACTIONS[st.fac].name}`;
      if (!st.built) card += ` · obra ${Math.floor(st.prog * 100)}% · ${st.wait ? '<span class="neg">en espera: ' + escapeHtml(st.waitWhy || 'hay personajes encima') + '</span>' : builder ? 'constructores trabajando' : '<span class="neg">sin constructores: selecciona Constructores y clic derecho aquí</span>'}`;
      if (st.line) { const br = st.cbrk.filter(Boolean).length, fl = st.built && G.t - (st.flankT || -99) < 2;
        card += ` · ${Math.round((Math.hypot(st.bx - st.ax, st.by - st.ay) + 1) * M_PER_TILE)} m${br ? ' · <span class="neg">' + br + (br > 1 ? ' brechas' : ' brecha') + '</span>' : ''}${st.built ? (fl ? ' · <span class="neg">rodeada: no da cobertura</span>' : st.covN ? ' · ' + st.covN + ' a cubierto' : '') : ''}`; }
      if (st.built && st.decay) card += ' · <span class="neg">pierde integridad</span>';
      card += `</div><div class="kmeta">${escapeHtml(S.desc)}</div></div><div class="kbars">${kbar('integridad', st.hp / st.maxhp * 100, '#2fae73')}${st.built ? '' : kbar('obra', st.prog * 100, '#e0a800')}</div></div>`;
    } else if (sel.length === 1 || (!sel.length && UI.inspect && !UI.inspect.dead)) {
      const gr = sel[0] || UI.inspect, T = UNIT_TYPES[gr.type];
      let hp = 0; for (const m of gr.members) if (!m.down) hp += m.hp / m.maxhp; hp = gr.alive ? hp / gr.alive * 100 : 0;
      const spd = (Sim.groupSpeed(G, gr) / 0.9 / TILE * M_PER_TILE).toFixed(1);
      card = `<div class="kcard one" style="--fc:${FACTIONS[gr.fac].color}"><div class="kport"><span class="ico ico-${gr.type}"></span><em>×${tot(gr)}</em></div>
        <div class="kmain"><div class="kname">${T.name}${gr.vet ? ' ★' : ''}${gr.hot ? `<sup>${gr.hot}</sup>` : ''}${gr.detain ? ' <sup>DET</sup>' : ''}</div>
        <div class="kact">${gr.fac === P ? '' : FACTIONS[gr.fac].name + ' · '}${escapeHtml(gr.action)}${Crowd.mass(gr) ? ' · ' + Crowd.casuals(gr) + ' acompañan' : ''}${gr.plan ? ' · <b>intención: ' + escapeHtml(Plan.label(G, gr)) + '</b>' : ''}${gr.trapped ? ' · <span class="neg">encapsulados</span>' : ''}${gr.morale < 20 ? ' · <span class="neg">vacilando: si la moral llega a 0 se ' + (gr.fac === 'rev' ? 'dispersa' : 'retira') + '</span>' : ''}</div>
        ${gr.fac === P && gr.mcRate && gr.mcRate.length ? '<div class="kmeta kcause">Moral: ' + gr.mcRate.map(e => '<b class="' + (e[1] > 0 ? 'cpos' : 'cneg') + '">' + (e[1] > 0 ? '+' : '−') + Math.abs(e[1]).toFixed(1) + '/s</b> ' + escapeHtml(MORALE_CAUSES[e[0]] || e[0])).join(' · ') + '</div>' : ''}<div class="kmeta">${escapeHtml(T.desc)}</div><div class="kmeta">${gr.fac === P ? 'Formación: ' + FORMS[gr.form].name.toLowerCase() + ' · Postura: ' + STANCES[gr.stance].name.toLowerCase() + ' · ' : ''}Velocidad ${spd} m/s</div></div>
        <div class="kbars">${kbar('moral', gr.morale, mCol(gr.morale, 1))}${kbar('salud', hp, '#2fae73')}${kbar('cohesión', gr.cohesion * 100, '#8a5cd0')}${kbar('fatiga', gr.fatigue, '#e07a1e')}</div></div>`;
    } else if (sel.length > 1) {
      card = `<div class="kcard many" style="--fc:${FACTIONS[P].color}"><div class="kname">${sel.length} grupos <em>×${sel.reduce((a, q) => a + tot(q), 0)}</em></div><div class="multi">` +
        sel.map(gr => `<div class="mc" data-gid="${gr.id}" title="${escapeHtml(UNIT_TYPES[gr.type].name + ' · clic: solo este grupo · Shift+clic: quitarlo de la selección')}"><span class="ico ico-${gr.type}"></span><span class="n">${tot(gr)}</span><span class="bar"><span style="width:${gr.morale | 0}%;background:${mCol(gr.morale, 1)}"></span></span></div>`).join('') + '</div></div>';
    } else {
      const gs = groupsOf(G, P); card = `<div class="kcard base" style="--fc:${FACTIONS[P].color}"><div class="kname">${P === 'rev' ? 'Asamblea de barrio' : 'Jefatura'}</div><div class="kact">${gs.length} grupo${gs.length === 1 ? '' : 's'} · ${gs.reduce((a, q) => a + tot(q), 0)} personas · ${sectorsOwned(G, P)} sector${sectorsOwned(G, P) === 1 ? '' : 'es'}${F.queue.length ? ' · en camino: ' + F.queue.map(q => UNIT_TYPES[q.type].short).join(', ') : ''}</div>
        <div class="kmeta">Arrastra para seleccionar grupos y da órdenes con el clic derecho. En la tarjeta de la izquierda puedes incorporar grupos nuevos.</div></div>`;
    }
    // ---- tarjeta de órdenes: 5 × 3 casillas con posición fija
    if (UI.mode && UI.mode.k === 'build') {
      page = 'Colocar'; slot[0] = C({ a: 'data-act="rotate"', ic: ico('regroup'), n: 'Girar o cambiar el frente', k: kn('rotate') }); slot[14] = C({ a: 'data-act="cancelmode"', ic: ico('cancel'), n: 'Cancelar', k: 'Esc' });
    } else if (UI.buildMenuOpen) {
      page = 'Construir';
      structsOf(G, P).forEach((t, i) => { const S = STRUCT_TYPES[t]; const minC = S.line ? S.costCell * LINE_MIN : S.cost; let why = null; if (S.unlockSectors && sectorsOwned(G, P) < S.unlockSectors) why = 'Requiere ' + S.unlockSectors + ' sectores'; else if (F.res.m < minC) why = 'Faltan ' + Math.ceil(minC - F.res.m) + ' ' + resM;
        const info = S.line ? `${S.costCell} ${resM} y ${S.timeCell} s por tramo de 2 m · ${S.low ? 'frena (se salta despacio)' : 'corta el paso'}${S.push ? ' · se empuja' : ''}` : `${S.cost} ${resM} · ${S.time} s · ${S.block ? 'bloquea el paso' : 'no bloquea'}`;
        slot[i] = C({ a: `data-build="${t}" data-n="${i + 1}"`, ic: `<span class="ico ico-s-${t}"></span>`, n: S.name, d: S.desc, c: info, k: String(i + 1), b: S.line ? S.costCell : S.cost, w: why }); });
      slot[14] = back;
    } else if (UI.selLoc) {
      const L = UI.selLoc, LK = LOC_KINDS[L.kind]; page = 'Edificio';
      if (P === 'rev' && (L.st === 'free' || L.st === 'shut')) LOC_REV.forEach((k, i) => { const Q = LOC_KINDS[k]; slot[i] = C({ a: `data-loc="open" data-kind="${k}"`, ic: ico('loc_' + k), n: 'Abrir: ' + Q.name, d: Q.desc, c: Q.cost + ' apoyo · ' + Q.time + ' s con un grupo delante de la puerta', b: Q.cost, w: Locs.why(G, L, k) }); });
      else if (P === 'rev' && L.st === 'proj') slot[0] = C({ a: 'data-loc="cancel"', ic: ico('cancel'), n: 'Cancelar la apertura', d: 'Devuelve el apoyo gastado.' });
      else if (P === 'rev' && L.st === 'open' && LK.fac === 'rev') { if (L.kind === 'sindi') slot[0] = C({ a: 'data-loc="strike"', ic: ico('loc_sindi'), n: 'Convocar huelga', d: 'Durante 2 minutos se suma más gente a los grupos de la revuelta en sus sectores. Cada sede puede convocarla una vez.', w: L.strike ? 'esta sede ya la ha convocado' : G.strikeT > G.t ? 'ya hay una huelga en marcha' : null });
        slot[4] = C({ a: 'data-loc="close"', ic: ico('cancel'), n: 'Cerrar el local', d: 'Deja el edificio libre para abrir otro tipo de local. No devuelve el apoyo.' }); }
      else if (P === 'pol' && L.st === 'open' && LK.fac === 'rev') { const legal = LK.legal, verb = legal || L.kind === 'radio' ? 'Precintar' : 'Desalojar';
        slot[0] = C({ a: 'data-loc="evict"', ic: ico('stop'), n: verb, d: 'Envía a la puerta las dos unidades libres más cercanas. Con policía delante y nadie de la revuelta, ' + (legal ? 'el precinto tarda ' + LOC.seal + ' s' : 'tarda ' + LOC.evict + ' s') + '.' + (legal ? ' Un local legal solo se precinta con el protocolo en ' + ESC[LOC.sealLvl].name + ' o con orden judicial.' : ''), c: legal && G.esc.lvl < LOC.sealLvl && !Locs.writOn(G, L) ? (L.writT && G.t < L.writT ? 'la orden judicial llega en ' + Math.ceil(L.writT - G.t) + ' s: las unidades esperarán en la puerta' : 'ahora no podrán precintar: falta el protocolo en ' + ESC[LOC.sealLvl].name + ' o una orden judicial') : null });
        if (legal) slot[1] = C({ a: 'data-loc="writ"', ic: ico('loc'), n: 'Pedir orden judicial', d: 'Tarda ' + LOC.writT + ' s. Después, durante ' + LOC.writLife + ' s, se puede precintar sin pasar a ' + ESC[LOC.sealLvl].name + ' y la opinión pública apenas se mueve (+' + LOC.writOp + ' en vez de +' + LOC.sealOp + '). La revuelta se entera y puede llenar la puerta.', c: LOC.writCost + ' presupuesto', b: LOC.writCost, w: Locs.writWhy(G, L) }); }
      else if (P === 'pol' && L.st === 'open' && LK.fac === 'priv') slot[0] = C({ a: 'data-loc="guard"', ic: ico('hold'), n: 'Custodiar', d: 'Envía a la puerta la unidad libre más cercana. Con policía delante, un piquete no avanza (destrozarlo sí).' });
      else if (P === 'pol' && L.st === 'shut' && LK && LK.fac === 'priv') slot[0] = C({ a: 'data-loc="reopen"', ic: ico('loc'), n: 'Reabrir con escolta', d: 'Envía a la puerta la unidad libre más cercana. Con policía delante y nadie de la revuelta, reabre en ' + Math.ceil(LOC.reopen / LOC.escortK) + ' s en vez de ' + LOC.reopen + ', aunque el sector no sea tuyo.' });
      else if (P === 'pol' && L.st === 'open' && LK.fac === 'pol') slot[0] = C({ a: 'data-loc="guard"', ic: ico('hold'), n: 'Reforzar la puerta', d: 'Envía a la puerta las dos unidades libres más cercanas. Con más policías que gente de la revuelta delante, la concentración no cuenta.' });
      else if (P === 'rev' && L.st === 'open' && LK.fac === 'priv') slot[0] = C({ a: 'data-loc="smash"', cls: L.task === 'smash' ? 'on' : '', ic: ico('loc_smash'), n: 'Destrozarlo', d: 'Con un grupo delante lo cierra en ' + LOC.smash + ' s aunque haya policía, pero la opinión pública baja ' + (-LOC.smashOp) + ' puntos. Sin esta orden la gente monta un piquete: ' + LOC.picket + ' s sin policía delante y la opinión sube ' + LOC.pickOp + '.' });
    } else if (UI.selStruct) {
      const st = UI.selStruct; page = 'Estructura'; if (st.fac === P) slot[0] = C({ a: 'data-act="cancel"', ic: ico('cancel'), n: st.built ? 'Desmontar' : 'Cancelar proyecto', d: 'Devuelve ' + Build.refundText(st), k: 'Supr' });
    } else if (own.length && UI.pop === 'form') {
      page = 'Formación'; const allF = f => own.every(q => q.form === f);
      FORM_ORDER.forEach((f, i) => { slot[i] = C({ a: `data-form="${f}" data-n="${i + 1}"`, ic: formGlyph(f), n: FORMS[f].name, d: FORMS[f].desc, k: String(i + 1), cls: allF(f) ? 'on' : '' }); }); slot[14] = back;
    } else if (own.length && UI.pop === 'stance') {
      page = 'Postura'; const allS = v => own.every(q => q.stance === v);
      STANCE_ORDER.forEach((v, i) => { slot[i] = C({ a: `data-stance="${v}" data-n="${i + 1}"`, ic: ico(v === 'agresiva' ? 'fight' : v === 'pasiva' ? 'peace' : 'hold'), n: 'Postura ' + STANCES[v].name.toLowerCase(), d: STANCES[v].desc, k: String(i + 1), cls: allS(v) ? 'on' : '' }); });
      [['defend', 'Defender sector', 'Clic en un sector: el grupo vuelve a su centro y ataca a quien entre; no persigue más allá'], ['press', 'Presionar', 'Clic en un punto: avanza combatiendo hasta allí; si su moral baja de 35 se repliega a un sector propio y, recuperado, vuelve'], ['escort', 'Escoltar', 'Clic en un grupo propio: lo acompaña a todas partes y ataca a quien se le acerque'], ['none', 'Sin intención', 'El grupo deja de actuar solo']]
        .forEach((a, i) => { slot[5 + i] = C({ a: `data-plan="${a[0]}" data-n="${4 + i}"`, ic: ico(a[0] === 'none' ? 'cancel' : 'plan'), n: a[1], d: a[2], c: a[0] === 'none' ? '' : 'Actúa solo hasta tu próxima orden', k: String(4 + i), cls: a[0] !== 'none' && own.every(q => q.plan && q.plan.k === a[0]) ? 'on' : '' }); });
      slot[10] = C({ a: 'data-auto="abil" data-n="8"', ic: ico('abil'), n: 'Habilidad automática', d: 'El grupo usa su habilidad cuando conviene (también: clic derecho en el botón de la habilidad)', k: '8', cls: own.every(q => q.autoAbil) ? 'on' : '' });
      slot[11] = C({ a: 'data-auto="ret" data-n="9"', ic: ico('regroup'), n: 'Retirada automática', d: 'Con la moral por debajo de 25 en combate, se retira solo a reagruparse', k: '9', cls: own.every(q => !q.noRet) ? 'on' : '' });
      slot[14] = back;
    } else if (own.length > 1 && UI.pop === 'dep') {
      page = 'Despliegue';
      slot[6] = C({ a: 'data-dep="linea" data-n="7"', ic: ico('hold'), n: TEMPLATES.linea.name, d: TEMPLATES.linea.desc, k: '7' });
      ['cordon', 'tenaza', 'retag', '1', '2', '3'].forEach((id, i) => { slot[i] = C({ a: `data-dep="${id}" data-n="${i + 1}"`, ic: ico('deploy'), n: Deploy.label(id), d: TEMPLATES[id] ? TEMPLATES[id].desc : 'Tu despliegue guardado ' + id, k: String(i + 1) }); });
      [1, 2, 3].forEach((k, i) => { slot[10 + i] = C({ a: `data-savedep="${k}" data-n="${7 + i}"`, ic: ico('plus'), n: 'Guardar como Mío ' + k, d: 'Guarda la disposición actual de los grupos seleccionados', k: String(7 + i) }); });
      slot[14] = back;
    } else if (!own.length || UI.pop === 'rec') {
      // página del bando: incorporar, punto de reunión, protocolo y dron. Los números solo funcionan tras pulsar la tecla de incorporar
      const armed = UI.pop === 'rec'; page = (P === 'rev' ? 'Asamblea' : 'Jefatura') + (armed ? ' · elige con 1-9' : '');
      FACTION_TYPES[P].filter(t => !(t === 'manif' && Arrive.on(G))).forEach((t, i) => { const T = UNIT_TYPES[t]; let why = null;
        if (T.unlockAlert && F.alert < T.unlockAlert) why = 'Requiere alerta ' + T.unlockAlert;
        else if (G.cfg.mission && MISSIONS[G.cfg.mission].lockTypes && MISSIONS[G.cfg.mission].lockTypes.includes(t)) why = 'No disponible';
        else if (t === 'manif' && Arrive.on(G)) why = 'La gente llega sola: usa Convocar';
        else if (F.res.a < T.cost.a) why = 'Faltan ' + Math.ceil(T.cost.a - F.res.a);
        else if (Sim.coordUsed(G, P) + T.coord > F.cap) why = FACTIONS[P].res.c + ' completa';
        const nq = F.queue.filter(q => q.type === t).length;
        slot[i] = C({ a: `data-rec="${t}"` + (armed ? ` data-n="${i + 1}"` : ''), ic: `<span class="ico ico-${t}"></span>`, n: 'Incorporar ' + T.name, d: T.desc, c: T.members + ' personas · ' + T.cost.a + ' ' + FACTIONS[P].res.a.toLowerCase() + ' · Shift+clic: ×5', k: armed ? String(i + 1) : '', b: T.cost.a, w: why, x: nq ? `<span class="cq">${nq}</span>` : '' }); });
      slot[14] = armed ? back : C({ a: 'data-pop="rec"', ic: '<b class="cnum">1-9</b>', n: 'Incorporar con el teclado', d: 'Pulsa esta tecla y después el número del grupo.', k: kn('recruit') });
    } else {
      const one = own.length === 1 ? own[0] : null, T1 = one ? UNIT_TYPES[one.type] : null, om = UI.mode && UI.mode.k === 'order' ? UI.mode.t : null;
      const allF = f => own.every(q => q.form === f), allS = v => own.every(q => q.stance === v);
      slot[0] = C({ a: 'data-act="move"', ic: ico('move'), n: 'Mover', d: 'Clic derecho en el destino. Shift encadena órdenes; arrastrando con el botón derecho eliges el frente y el ancho.', cls: om === 'move' ? 'on' : '' });
      slot[1] = C({ a: 'data-act="fight"', ic: ico('fight'), n: 'Combatir', d: 'Avanza hasta el punto atacando a lo que encuentre por el camino.', k: kn('fight'), cls: om === 'fight' ? 'on' : 'hot' });
      slot[2] = C({ a: 'data-act="hold"', ic: ico('hold'), n: 'Mantener', d: 'Se detiene, forma y pasa a postura defensiva. Junto a una barricada, se parapeta.', k: kn('hold') });
      slot[3] = C({ a: 'data-act="stop"', ic: ico('stop'), n: 'Detener', d: 'Cancela todas las órdenes y la intención.', k: kn('stop') });
      slot[4] = C({ a: 'data-act="regroup"', ic: ico('regroup'), n: 'Reagrupar', d: 'Se repliega al sector propio más cercano para recuperar moral.', k: kn('regroup') });
      slot[5] = C({ a: 'data-pop="form"', ic: FORM_ORDER.find(allF) ? formGlyph(FORM_ORDER.find(allF)) : ico('form'), n: 'Formación', d: 'Cómo se coloca el grupo. La tecla pasa a la siguiente; el botón abre todas.', c: FORM_ORDER.find(allF) ? 'Ahora: ' + FORMS[FORM_ORDER.find(allF)].name.toLowerCase() : '', k: kn('form') });
      slot[6] = C({ a: 'data-pop="stance"', ic: ico(allS('agresiva') ? 'fight' : allS('pasiva') ? 'peace' : 'stance'), n: 'Postura', d: 'Actitud, actuar solo (defender, presionar, escoltar) y automatismos. La tecla pasa a la siguiente actitud; el botón abre todo.', c: STANCE_ORDER.find(allS) ? 'Ahora: ' + STANCES[STANCE_ORDER.find(allS)].name.toLowerCase() : '', k: kn('stance'), cls: own.some(q => q.plan) ? 'gold' : '' });
      if (P === 'rev' && Asamblea.on(G) && own.every(q => q.type === 'manif')) { const cd = Math.max(0, ...own.map(q => Math.ceil((q.asmCD || 0) - G.t))), pc = Math.round(own.reduce((a, q) => a + Asamblea.chance(G, q, 'marcha'), 0) / own.length * 100);
        slot[5] = C({ a: 'data-act="pmarcha"', ic: ico('vote'), k: kn('form'), n: 'Proponer marcha', d: 'Propones a la asamblea ir a un punto (haz clic en el destino). Cada grupo decide: sí, la mitad o no. Si acepta, sale con ánimo y obedece rápido durante un minuto. Ayudan la moral, la cohesión y tener a la portavoz (★) en el grupo.', c: 'Probabilidad de sí: ' + pc + ' %', cls: om === 'pmarcha' ? 'on' : '', x: cd ? `<span class="kcd">${cd} s</span>` : '' });
        slot[6] = C({ a: 'data-act="presistir"', ic: ico('arms'), k: kn('stance'), n: 'Proponer resistir', d: 'Propones quedarse aquí y aguantar en postura defensiva. Con la policía cerca cuesta más convencer.', c: 'Probabilidad de sí: ' + Math.round(own.reduce((a, q) => a + Asamblea.chance(G, q, 'resistir'), 0) / own.length * 100) + ' %', x: cd ? `<span class="kcd">${cd} s</span>` : '' }); }
      if (one && one.alive >= 4) slot[7] = C({ a: 'data-act="split"', ic: ico('split'), n: 'Dividir', d: 'Parte el grupo en dos mitades. El grupo nuevo ocupa una coordinación más.', k: kn('split') });
      else if (own.length > 1 && own.every(q => q.type === own[0].type)) slot[7] = C({ a: 'data-act="merge"', ic: ico('merge'), n: 'Fusionar', d: 'Une los grupos del mismo tipo en uno.', k: kn('merge') });
      else slot[7] = C({ a: 'data-why="Dividir: selecciona un solo grupo de 4 o más. Fusionar: selecciona varios del mismo tipo"', ic: ico('split'), n: 'Dividir', d: 'Selecciona un solo grupo de 4 o más para dividirlo, o varios del mismo tipo para fusionarlos.', w: 'Uno para dividir, varios para fusionar' });
      if (P === 'rev') slot[8] = C({ a: 'data-act="dilute"', ic: ico('dilute'), n: 'Diluirse', d: 'El grupo desaparece entre el vecindario y puede reaparecer en un punto de reunión o en un sector propio; tarda ' + DILUTE.minT + ' s más el tiempo de cruzar la distancia. No en combate.', k: kn('dilute') });
      const dt2 = own.filter(q => DETAIN_TYPES.includes(q.type)); if (P === 'pol' && dt2.length) { const on = dt2.every(q => q.detain); slot[8] = C({ a: 'data-act="detain"', ic: ico('detain'), n: 'Detenciones', d: 'Quien cae ante este grupo queda detenido y no vuelve; cada detención lo inmoviliza ' + DETAIN.lock + ' s y sube la opinión a favor de la revuelta.', c: on ? 'Activadas' : 'Desactivadas', k: kn('detain'), cls: on ? 'on' : '' }); }
      if (P === 'rev' && own.every(q => q.type === 'manif' || q.type === 'anim')) { const on = own.every(q => q.sit); slot[9] = C({ a: 'data-act="sit"', ic: ico('peace'), n: on ? 'Levantarse' : 'Sentada', d: 'La gente se sienta en el sitio: no golpea, la empujan mucho menos, cuenta un 40 % más para el sector y la moral sube. Cargar contra una sentada pesa mucho en la opinión pública. Cualquier orden de moverse la levanta.', k: kn('drone'), cls: on ? 'on' : '' }); }
      else if (P === 'rev') slot[9] = C({ a: 'data-why="Solo con manifestantes o animación seleccionados"', ic: ico('sit'), n: 'Sentada', d: 'Solo con manifestantes o animación seleccionados.', w: 'Solo manifestantes o animación' });
      if (own.length > 1) slot[13] = C({ a: 'data-pop="dep"', ic: ico('deploy'), n: 'Despliegue', d: 'Coloca a los grupos seleccionados en cordón, tenaza, retaguardia o en una disposición tuya.' });
      const A = (one ? T1 : UNIT_TYPES[own[0].type]).ability, cdv = one ? (one.abilityCD > 0 ? Math.ceil(one.abilityCD) + ' s' : one.abilityT > 0 ? 'activa' : '') : '', au = own.every(q => q.autoAbil);
      slot[10] = C({ a: 'data-act="ability"', ic: ico('abil'), n: A.name, d: A.desc, c: 'Clic derecho: automática ' + (au ? '(activada)' : '(desactivada)'), k: kn('ability'), cls: 'gold' + (au ? ' auto' : '') + (one && one.abilityCD > 0 ? ' dis' : ''), x: (cdv ? `<span class="kcd">${cdv}</span>` : '') + (au ? '<span class="kau">AUTO</span>' : '') });
      if (one && T1.ability2) slot[11] = C({ a: 'data-act="ability2"', ic: ico('fire'), n: T1.ability2.name, d: T1.ability2.desc, c: T1.ability2.cost + ' ' + resM, k: kn('ability2'), cls: 'gold' + ((one.ability2CD || 0) > 0 ? ' dis' : ''), x: (one.ability2CD || 0) > 0 ? `<span class="kcd">${Math.ceil(one.ability2CD)} s</span>` : '' });
      if (!own.some(q => UNIT_TYPES[q.type].builder)) slot[12] = C({ a: 'data-why="Solo los constructores y Logística levantan estructuras"', ic: ico('build'), n: 'Construir', d: 'Barricadas y puestos: los levantan los constructores (revuelta) y Logística (policía).', w: P === 'rev' ? 'Solo constructores' : 'Solo Logística' });
      else slot[12] = C({ a: 'data-act="build"', ic: ico('build'), n: 'Construir', d: 'Barricadas y puestos. Los levantan los constructores.', k: kn('build') });
      if (own.length <= 1) slot[13] = C({ a: 'data-why="Selecciona dos o más grupos para desplegarlos juntos"', ic: ico('deploy'), n: 'Despliegue', d: 'Coloca a varios grupos en cordón, tenaza o retaguardia. Selecciona dos o más grupos.', w: 'Selecciona varios grupos' });
      if (slot[5] && /pmarcha/.test(slot[5])) slot[14] = C({ a: 'data-pop="form"', ic: ico('form'), n: 'Formación y postura', s: 'Formación', d: 'Con manifestantes, Formación y Postura pasan aquí: en su sitio están las propuestas a la asamblea.' });
    }
    const grid = `<div class="cph">${page}</div><div class="cgrid">${slot.map(s => s || '<span class="cb0"></span>').join('')}</div>`;
    $('bottomPanel').classList.toggle('fac-pol', P === 'pol');
    patchHTML($('selPanel'), card); patchHTML($('cmdCard'), grid); UI.facBar(); UI.cardTip();
  },
  refreshObjectives() {
    if (!G) return; const P = G.cfg.faction;
    let h = Arrive.chart(G) + '<div class="ph">Objetivos</div>';
    for (const o of G.objectives) h += `<div class="obj ${o.fac === P || o.fac === 'all' ? '' : 'other'}">${escapeHtml(o.text(G))}</div>`;
    h += '<div class="ph">Barrios</div>' + G.barrios.map(b => `<div class="obj">${b.unlocked ? '🔓' : '🔒'} ${escapeHtml(b.name)} · ${b.sectors.filter(id => G.sectors[id].owner === 'rev').length}R/${b.sectors.filter(id => G.sectors[id].owner === 'pol').length}P de ${b.sectors.length}</div>`).join('');
    const NL = G.notes.filter(n => n.fac === 'all' || n.fac === P).slice(-40).reverse();
    h += '<div class="ph">Registro de avisos</div><div class="nlog">' + NL.map(n => `<div class="obj${n.x != null ? ' click' : ''}"${n.x != null ? ` data-nid="${n.id}"` : ''}><span class="dim">${Clock.hhmm(G, n.t)}</span> <span class="${n.kind === 'bad' ? 'neg' : n.kind === 'good' ? 'good' : n.kind === 'warn' ? 'warn' : ''}">${escapeHtml(n.text)}</span>${n.x != null ? ' ◎' : ''}</div>`).join('') + '</div>';
    const F = G.fac[P].stats; h += `<div class="ph">Estadísticas</div><div class="obj">Grupos incorporados ${F.recruited} · personajes fuera de combate ${F.lost} · grupos rivales dispersados ${F.dispersed} · construido ${F.built} · destruido ${F.destroyed}${P === 'rev' ? ' · vecinos sumados ' + F.incorporated : ''}</div>`;
    const el = $('objPanel'); if (el._h !== h) { el.innerHTML = h; el._h = h; }
  },
  tooltip() {
    const tt = $('tooltip'); if (!UI.mouseW || UI.drag || !$('modal').hidden || (UI.mode && UI.mode.k === 'build')) { tt.hidden = true; return; }
    const [wx, wy] = UI.mouseW; let h = ''; UI.hoverLoc = null;
    const el = document.elementFromPoint(UI.mouseS[0], UI.mouseS[1]); if (el !== R.cv) { tt.hidden = true; return; }
    const npc = Npc.at(G, wx, wy); if (npc && !UI.hoverGroup) h = `<b>${NPC_T[npc.k].name}</b> · ${NPC_T[npc.k].desc}`;
    else if (UI.hoverGroup) { const gr = UI.hoverGroup; h = `<b>${UNIT_TYPES[gr.type].name}</b> (${FACTIONS[gr.fac].name}) · ${tot(gr)}${gr.mass ? ' (' + gr.alive + ' delante)' : ''} · moral ${Math.round(gr.morale)} · ${gr.action}`; }
    else {
      const p = UI.pickProp(wx, wy); const s = UI.pickStruct(wx, wy); const d = UI.pickDebris(wx, wy);
      if (s) { h = `<b>${STRUCT_TYPES[s.type].name}</b> (${FACTIONS[s.fac].name}) · ${s.built ? 'integridad ' + Math.round(s.hp / s.maxhp * 100) + '%' : 'proyecto ' + Math.floor(s.prog * 100) + '%'}`;
        if (s.line && s.built) { const br = s.cbrk.filter(Boolean).length; if (br) h += ` · <span class="neg">${br} ${br > 1 ? 'brechas' : 'brecha'}</span>`; if (STRUCT_TYPES[s.type].low) h += ' · se salta despacio'; }
        if (s.built && s.decay && s.fac === G.cfg.faction) h += ' · <span class="neg">sin mantenimiento</span>'; }
      else if (p) h = `<b>${PROP_TYPES[p.type].name}</b> · ${['intacto', 'dañado', 'destruido'][Math.min(2, p.state)]}${PROP_TYPES[p.type].block ? ' · bloquea' : ''} · constructores: desmontar (+${PROP_TYPES[p.type].mat} mat.)`;
      if (UI.ownSel().length) { const po = UI.pickPushable(wx, wy); if (po) { h += '<br><span class="warn">Arrastra con clic derecho para empujarl' + (po.kind === 'p' ? 'o' : 'a') + ' a otro sitio</span>'; Tips.show(G, 'push'); } }
      else if (d) h = '<b>Escombros</b> · frenan el paso · los constructores pueden retirarlos';
      const S = sectorAtPx(G, wx, wy);
      if (S) { const B = SECTOR_BONUS[S.bonus]; h += (h ? '<br>' : '') + `<b>${escapeHtml(S.name)}</b> · ${S.owner ? FACTIONS[S.owner].name : 'neutral'}${S.locked ? ' · 🔒 ' + escapeHtml(G.barrios[S.barrio].name) + ' (aún no movilizado)' : ''}${S.contested ? ' · <span class="neg">DISPUTADO</span>' : ''}<br>Al controlarlo: ${B.name} — ${B.desc}<br>Control ${Math.round(Math.abs(S.p))}% ${S.p >= 0 ? 'revuelta' : 'policía'} · en el corazón R ${S.pres.rev.toFixed(0)} / P ${S.pres.pol.toFixed(0)}${S.decay ? '<br><span class="neg">Abandonado: sin gente ni estructuras de la revuelta, pierde control</span>' : ''}${S.inst ? '<br><b>Edificio institucional: ' + escapeHtml(S.inst) + '</b> (cuenta doble para ganar)' : ''}${S.kind === 'estrecho' ? '<br>Calles estrechas: fáciles de cerrar; la Unidad móvil va lenta' : S.kind === 'plaza' ? '<br>Plaza abierta: cuesta más controlarla' : ''}${S.shutT > G.t ? '<br>Comercios con la persiana bajada: se suma menos gente' : ''}${UI.captureEstimate(S)}`; }
      const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE); if (tx >= 0 && ty >= 0 && tx < G.md.W && ty < G.md.H) { const rn = G.md.roadName[ty * G.md.W + tx]; if (rn >= 0) h += '<br><span class="dim">' + escapeHtml(G.md.names[rn]) + '</span>'; }
    }
    { const HL = UI.hoverGroup ? null : Locs.pick(G, wx, wy); UI.hoverLoc = HL; if (HL) h = '<b>' + escapeHtml(Locs.label(HL)) + '</b> · ' + escapeHtml(Locs.stateText(G, HL)) + '<br><span class="dim">' + (UI.ownSel().length ? 'Clic derecho: llevar el grupo a la puerta' : 'Clic para ver el edificio') + '</span>' + (h ? '<br>' + h : ''); }
    if (UI.intent && UI.intent.k !== 'move') { const cw = UI.intent.k === 'attack' ? Cons.list(G, G.cfg.faction, wx, wy, UI.intent.em && UI.intent.em.g) : [];
      h = '<b class="warn">Clic derecho: ' + escapeHtml(UI.intent.label) + '</b>' + cw.map(t => '<br><span class="neg">⚠ ' + escapeHtml(t) + '</span>').join('') + (h ? '<br>' + h : ''); }
    if (!h) { tt.hidden = true; return; }
    tt.hidden = false; if (tt._h !== h) { tt.innerHTML = h; tt._h = h; }
    tt.style.left = Math.min(UI.mouseS[0] + 16, window.innerWidth - tt.offsetWidth - 8) + 'px'; tt.style.top = Math.min(UI.mouseS[1] + 18, window.innerHeight - tt.offsetHeight - 8) + 'px';
  },
  notes() {
    const P = G.cfg.faction; const now = G.t; const dur = n => n.crit ? 16 : n.x != null ? 12 : 7; // prioridad: crítico (pausa) · táctico (◎) · ambiente (solo en el registro)
    const all = G.notes.filter(n => (n.fac === 'all' || n.fac === P) && now - n.t < dur(n));
    // los repetidos se juntan («×2»)
    const list = []; for (const n of all) { const o = list.find(q => q.text === n.text); if (o) { o.k++; o.n = n; } else list.push({ text: n.text, k: 1, n }); }
    // avisos con voz propia: la revuelta los recibe en un canal de móvil y la policía por la emisora
    const sender = n => P === 'rev' ? (/^Vigías/.test(n.text) ? 'Vigías' : /prensa|telediario|cámaras|opinión/i.test(n.text) ? 'Prensa' : n.kind === 'good' ? 'Asamblea' : n.kind === 'bad' ? 'Urgente' : 'Coordinadora')
      : (/dron/i.test(n.text) ? 'Dron' : n.kind === 'bad' ? 'Central · prioridad' : 'Central');
    const poster = q => { const n = q.n; return `<div class="note ${P === 'rev' ? 'msg' : 'radio'} k-${n.kind}${n.crit ? ' crit' : ''}${n.x != null ? ' click' : ''}"${n.x != null ? ` data-nid="${n.id}" title="Ir al lugar"` : ''} style="opacity:${clamp(dur(n) - (now - n.t), 0, 1)}"><div class="mh"><b>${sender(n)}</b><span>${Clock.hhmm(G, n.t)}${n.x != null ? ' ◎' : ''}</span></div><div class="mt">${Settings.v.cb ? ({ bad: '⚠ ', good: '✓ ', warn: '! ' }[n.kind] || '') : ''}${escapeHtml(n.text)}${q.k > 1 ? ' ×' + q.k : ''}</div></div>`; };
    const tact = list.filter(q => q.n.kind !== 'info' || q.n.x != null), imp = list.filter(q => q.n.kind !== 'info'), show = (imp.length >= 2 ? imp : tact).slice($('tipBox').hidden || window.innerHeight > 800 ? -2 : -1), rest = list.filter(q => !show.includes(q));
    let h = show.map(poster).reverse().join('');
    if (rest.length) h += UI.notesOpen ? rest.slice(-6).reverse().map(q => `<div class="note small${q.n.x != null ? ' click' : ''}"${q.n.x != null ? ` data-nid="${q.n.id}"` : ''}>${escapeHtml(q.text)}${q.k > 1 ? ' ×' + q.k : ''}</div>`).join('') + '<button class="nmore" data-nmore="1">▴ ocultar</button>' : `<button class="nmore" data-nmore="1">+${rest.length} ▾</button>`;
    const el = $('notes'); if (el._h !== h) { el.innerHTML = h; el._h = h; const b = el.querySelector('[data-nmore]'); if (b) b.onmousedown = e => { e.stopPropagation(); UI.notesOpen = !UI.notesOpen; el._h = null; }; }
  },
  tutorialBox() {
    const T = G.tutorial; const el = $('tutBox'); el.hidden = T.done;
    if (T.done) return; const TL = Tutorial.list(G), eu = Settings.v.lang === 'eu' && (T.set === 'pj' ? TL[T.step].eu : TUT_EU[T.step]); const h = `<div class="ph">${T.set === 'pj' ? I18n.t('Primera jornada') : 'Tutorial'} · paso ${T.step + 1}/${TL.length}</div><div${eu ? ' data-noi18n' : ''}>${eu || TL[T.step].text}</div>`;
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
  },
  showEnd(g) {
    const o = g.over; const P = g.hs ? 'rev' : g.cfg.faction; const F = g.fac[P].stats; const E = g.fac[enemyOf(P)].stats;
    const next = g.cfg.mission && o.win ? Campaign.next(g.cfg.mission) : null;
    const head = g.hs || g.seeAll ? `<h2 class="win">GANA ${o.winner === 'rev' ? 'LA REVUELTA' : 'LA POLICÍA'}</h2>` : `<h2 class="${o.win ? 'win' : 'lose'}">${o.win ? 'VICTORIA' : 'DERROTA'}</h2>`;
    Menus.modal(`${head}<p>${escapeHtml(o.why)}</p>${Epi.html(g)}<div class="paperbtns"><button id="paperData" type="button">Ver datos de la partida</button><button id="paperDl" type="button">Descargar portada</button>${g.rec && g.rec.saved && !g.replay && RLink.can(g.rec.saved) ? '<button id="paperLink" type="button">Copiar enlace de la repetición</button>' : ''}${!g.replay ? '<button id="fbCopy" type="button">Copiar resumen para comentarios</button><button id="fbOpen" type="button">Dejar un comentario</button>' : ''}</div><div class="paperwrap"><canvas id="paperCv"></canvas></div><div id="endData" hidden>
      <table class="stats"><tr><th></th><th>${FACTIONS[P].name}</th><th>${FACTIONS[enemyOf(P)].name}</th></tr>
      <tr><td>Grupos incorporados</td><td>${F.recruited}</td><td>${E.recruited}</td></tr><tr><td>Personajes fuera de combate</td><td>${F.lost}</td><td>${E.lost}</td></tr>
      <tr><td>Grupos rivales dispersados</td><td>${F.dispersed}</td><td>${E.dispersed}</td></tr><tr><td>Estructuras construidas</td><td>${F.built}</td><td>${E.built}</td></tr><tr><td>Elementos destruidos</td><td>${F.destroyed}</td><td>${E.destroyed}</td></tr>
      <tr><td>Sectores al final</td><td>${sectorsOwned(g, P)}</td><td>${sectorsOwned(g, enemyOf(P))}</td></tr>${g.locs && g.locs.length ? `<tr><td>Locales abiertos · locales desalojados · negocios cerrados</td><td colspan="2">${g.fac.rev.stats.locOpen || 0} · ${g.fac.pol.stats.locEvict || 0} · ${g.fac.rev.stats.locShut || 0}</td></tr>` : ''}${g.hotWins ? `<tr><td>Puntos calientes ganados</td><td>${g.hotWins[P]}</td><td>${g.hotWins[enemyOf(P)]}</td></tr>` : ''}${g.hurt ? `<tr><td>Heridos que acaban en el hospital</td><td>${g.hurt[P]}</td><td>${g.hurt[enemyOf(P)]}</td></tr>` : ''}<tr><td>Detenciones</td><td colspan="2">${g.fac.rev.stats.detained || 0}</td></tr><tr><td>Personas atendidas por Cuidados y Logística</td><td colspan="2">${g.medicSaved || 0}</td></tr></table>${Quick.html(g)}${CityCamp.html(g)}${Survival.html(g)}${UI.opinionSummary(g)}<p class="dim">Duración ${fmtTime(o.t)} (de las ${Clock.hhmm(g, 0)} a las ${Clock.hhmm(g, o.t)}) · semilla ${g.cfg.seed}</p>${g.tl && g.tl.snaps.length > 1 ? `<div class="tlwrap"><h3>Cómo fue la partida</h3>
      <div class="tlleg">Línea continua: sectores de cada bando · discontinua: moral media · franjas azules: noche · marcas abajo: momentos clave (pulsa para verlos en el mapa)</div>
      <canvas id="tlChart" width="640" height="150"></canvas><div class="tlctl"><button id="tlPlay" type="button">▶</button><input id="tlSlider" type="range" min="0" value="0"><span id="tlTime"></span>${g.rec && g.rec.saved && !g.replay ? '<button id="tlRp" type="button" title="Abre la repetición y avanza hasta el momento elegido en la línea de tiempo">Ver en la repetición</button>' : ''}</div>
      <div class="tlrow"><canvas id="tlMap" width="${g.md.W * 2}" height="${g.md.H * 2}"></canvas><div class="tlev" id="tlEv"></div></div></div>` : ''}</div>`,
      [next ? ['Siguiente misión', () => Menus.briefing(next)] : null, g.cfg.cityCamp ? ['Volver al mapa de la ciudad', () => { G = null; $('hud').hidden = true; $('modal').noClose = false; Menus.closeModal(); Menus.cityCamp(); }] : null,
        g.cfg.quick ? ['Otra partida rápida', () => { Menus.closeModal(); Quick.start(g.cfg.faction); }] : null, g.cfg.surv ? ['Otra supervivencia', () => { Menus.closeModal(); Survival.start(); }] : null,
        g.rec && g.rec.saved ? ['Ver la repetición', () => { const o = g.rec.saved; $('modal').noClose = false; Menus.closeModal(); Rec.play(o); }] : null,
        g.cfg.cityCamp ? null : ['Reintentar (misma configuración)', () => Game.restart()], ['Menú principal', () => Game.quit()]].filter(Boolean), true);
    UI.endTimeline(g); $('modal').querySelector('.box').classList.add('wide');
    const pc = $('paperCv'); try { Paper.render(g, pc); } catch (e) { console.error(e); pc.remove(); }
    if ($('paperLink')) $('paperLink').onclick = () => RLink.copy(g.rec.saved);
    if ($('fbCopy')) { $('fbCopy').onclick = () => Fb.copy(g); $('fbOpen').onclick = () => { Fb.copy(g); Fb.open(); }; }
    $('paperData').onclick = () => { const d = $('endData'); d.hidden = !d.hidden; $('paperData').textContent = I18n.t(d.hidden ? 'Ver datos de la partida' : 'Ocultar datos'); if (!d.hidden) d.scrollIntoView({ block: 'start' }); };
    $('paperDl').onclick = () => Paper.download(pc);
    { const box = $('modal').querySelector('.box'); box.scrollTop = 0; requestAnimationFrame(() => { box.scrollTop = 0; }); } // la portada se ve desde arriba
  },
  endTimeline(g) {
    const tl = g.tl; if (!tl || tl.snaps.length < 2 || !$('tlChart')) return; $('modal').querySelector('.box').classList.add('wide');
    const S = tl.snaps, T = Math.max(1, S[S.length - 1].t), nS = g.sectors.length;
    const cv = $('tlChart'), x = cv.getContext('2d'), Wc = cv.width, Hc = cv.height, pad = 24, base = Hc - 18;
    const X = t => pad + (Wc - pad - 8) * t / T, Y = (v, max) => base - (base - 8) * v / max;
    x.fillStyle = '#14121a'; x.fillRect(0, 0, Wc, Hc);
    x.fillStyle = 'rgba(60,70,150,0.28)'; for (let i = 0; i < S.length; i++) { if (S[i].nt < 5) continue; let j = i; while (j + 1 < S.length && S[j + 1].nt >= 5) j++; x.fillRect(Math.round(X(S[i].t)), 0, Math.round(X(S[j].t)) - Math.round(X(S[i].t)) + 1, base); i = j; }
    x.strokeStyle = '#3a3448'; x.lineWidth = 1; x.beginPath(); x.moveTo(pad, base + .5); x.lineTo(Wc, base + .5); x.stroke();
    x.fillStyle = '#8a80a0'; x.font = '10px monospace'; const step = Math.max(1, Math.round(T / 60 / 8)); for (let m = 0; m * 60 <= T; m += step) x.fillText(m + "'", X(m * 60) - 4, Hc - 4);
    x.fillText(String(nS), 2, 12); x.fillText('0', 8, base);
    const line = (fn, max, col, dash) => { x.strokeStyle = col; x.setLineDash(dash || []); x.lineWidth = 2; x.beginPath(); S.forEach((sn, i) => { const px = X(sn.t), py = Y(fn(sn), max); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke(); x.setLineDash([]); };
    const cnt = (sn, c) => { let n = 0; for (const ch of sn.so) if (ch === c) n++; return n; };
    line(sn => sn.m[0], 100, 'rgba(255,79,139,0.55)', [3, 3]); line(sn => sn.m[1], 100, 'rgba(63,167,255,0.55)', [3, 3]);
    line(sn => cnt(sn, 'r'), nS, '#ff4f8b'); line(sn => cnt(sn, 'p'), nS, '#3fa7ff');
    const key = tl.ev.filter(e => e.k !== 'sector');
    for (const e of key) { x.fillStyle = e.fac === 'rev' ? '#ff4f8b' : e.fac === 'pol' ? '#3fa7ff' : '#ffe14d'; x.fillRect(Math.round(X(e.t)) - 1, base + 2, 3, 6); }
    $('tlEv').innerHTML = key.length ? key.map(e => `<div class="${e.fac === 'rev' ? 'r' : e.fac === 'pol' ? 'p' : 'n'}" data-t="${e.t}"><b>${fmtTime(e.t)}</b> ${escapeHtml(e.text)}</div>`).join('') : '<div class="dim">Sin momentos destacados</div>';
    const sl = $('tlSlider'); sl.max = S.length - 1; sl.value = S.length - 1;
    const draw = i => UI.drawReplay(g, S[i]); sl.oninput = () => draw(+sl.value); draw(S.length - 1);
    const at = t => { let i = S.findIndex(sn => sn.t >= t); if (i < 0) i = S.length - 1; sl.value = i; draw(i); };
    let evPos = null; $('tlEv').onclick = e => { const d = e.target.closest('[data-t]'); if (d) { at(+d.dataset.t); const ev = key.find(q => q.t === +d.dataset.t); evPos = ev && ev.x != null ? [ev.x, ev.y] : null; } };
    if ($('tlRp')) $('tlRp').onclick = () => { const sn = S[+sl.value], t = sn ? sn.t : 0; Menus.closeModal(); Rec.play(g.rec.saved, Math.max(0, t - 8), evPos); };
    cv.onclick = e => { const r = cv.getBoundingClientRect(); at(((e.clientX - r.left) / r.width * Wc - pad) / (Wc - pad - 8) * T); };
    let timer = null; const stop = () => { clearInterval(timer); timer = null; if ($('tlPlay')) $('tlPlay').textContent = '▶'; };
    $('tlPlay').onclick = () => { if (timer) { stop(); return; } if (+sl.value >= S.length - 1) sl.value = 0; $('tlPlay').textContent = '❚❚';
      timer = setInterval(() => { if (!$('tlSlider')) { stop(); return; } const v = +sl.value + 1; if (v >= S.length) { stop(); return; } sl.value = v; draw(v); }, 70); };
  },
  drawReplay(g, sn) {
    const cv = $('tlMap'); if (!cv) return; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const k = cv.width / g.md.W;
    x.drawImage(R.miniBase, 0, 0, cv.width, cv.height);
    if (sn.nt >= 5) { x.fillStyle = 'rgba(6,8,30,0.4)'; x.fillRect(0, 0, cv.width, cv.height); }
    g.sectors.forEach((sec, i) => { const o = sn.so[i]; x.fillStyle = o === 'r' ? '#ff4f8b' : o === 'p' ? '#3fa7ff' : '#e8e0c8'; x.fillRect((sec.cx - 2) * k, (sec.cy - 2) * k, 5 * k, 5 * k); x.strokeStyle = '#000'; x.lineWidth = 1; x.strokeRect((sec.cx - 2) * k, (sec.cy - 2) * k, 5 * k, 5 * k); });
    for (let i = 0; i < sn.gp.length; i += 4) { x.fillStyle = sn.gp[i + 2] ? '#ffb0cc' : '#a8d8ff'; const r = Math.max(1.6, Math.sqrt(sn.gp[i + 3]) * 0.7) * k; x.beginPath(); x.arc(sn.gp[i] * k, sn.gp[i + 1] * k, r, 0, 6.283); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1; x.stroke(); }
    const near = (g.tl.ev || []).filter(e => e.k !== 'sector' && e.x != null && Math.abs(e.t - sn.t) <= 6);
    for (const e of near) { x.strokeStyle = '#ffe14d'; x.lineWidth = 2; x.beginPath(); x.arc(e.x / TILE * k, e.y / TILE * k, 9, 0, 6.283); x.stroke(); }
    $('tlTime').textContent = fmtTime(sn.t) + ' · ' + Clock.hhmm(g, sn.t) + ' · revuelta ' + sn.n[0] + ' personas, moral ' + sn.m[0] + ' · policía ' + sn.n[1] + ', moral ' + sn.m[1];
  },
};

