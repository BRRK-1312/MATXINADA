// =====================================================================
// ENCAPSULAMIENTO — grupos sin salida ante una línea rival o barreras
// =====================================================================
const Encap = {
  CAP: 1400,
  check(g) {
    const W = g.md.W, H = g.md.H, N = W * H;
    const occ = { rev: g._eoR || (g._eoR = new Int32Array(N)), pol: g._eoP || (g._eoP = new Int32Array(N)) }; const oid = g._eoId = (g._eoId || 0) + 1; // sello: sin borrar las rejillas
    for (const m of g.members) { if (m.dead || m.down) continue; const o = occ[m.fac], tx = Math.floor(m.x / TILE), ty = Math.floor(m.y / TILE);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = tx + dx, y = ty + dy; if (x >= 0 && y >= 0 && x < W && y < H) o[y * W + x] = oid; } }
    const exits = { rev: new Set(), pol: new Set() };
    for (const f of ['rev', 'pol']) { for (const sp of g.fac[f].spawns) exits[f].add(sp.ty * W + sp.tx); if (f === 'rev') for (const L of Locs.openOf(g, 'gazte')) exits.rev.add(L.ty * W + L.tx); for (const s of g.structs) if (s.fac === f && s.built && (s.type === 'reunion' || s.type === 'mando')) for (const c of Build.fp(g, s)) exits[f].add(c); }
    { const ex2 = (g._eEx || (g._eEx = new Int32Array(N))), k0 = ((g._eExS || 0) + 1) * 2; for (const c of exits.rev) ex2[c] = k0; for (const c of exits.pol) if (ex2[c] !== k0) ex2[c] = k0 + 1; }
    const mark = g._eMk || (g._eMk = new Int32Array(N)), q = g._eQ && g._eQ.length >= Encap.CAP + 8 ? g._eQ : (g._eQ = new Int32Array(Encap.CAP + 8)), nav = g.nav; const exA = g._eEx || (g._eEx = new Int32Array(N)), exS = g._eExS = (g._eExS || 0) + 1;
    for (const gr of g.groups) {
      if (gr.dead || !gr.alive) continue;
      const foe = occ[enemyOf(gr.fac)], exK = gr.fac === 'rev' ? exS * 2 : exS * 2 + 1; const st = g._eSt = (g._eSt || 0) + 1;
      let tx = Math.floor(gr.x / TILE), ty = Math.floor(gr.y / TILE); if (Nav.blockedT(g, tx, ty)) { const nf = Nav.nearestFree(g, tx, ty, 3); if (!nf) continue; tx = nf[0]; ty = nf[1]; }
      let h = 0, t = 0, trapped = true; const s0 = ty * W + tx; q[t++] = s0; mark[s0] = st;
      while (h < t) { const i = q[h++], x = i % W, y = (i / W) | 0;
        if (x <= 1 || y <= 1 || x >= W - 2 || y >= H - 2 || exA[i] === exK || t >= Encap.CAP) { trapped = false; break; }
        let j = i - 1; if (mark[j] !== st && !nav[j] && foe[j] !== oid) { mark[j] = st; q[t++] = j; } j = i + 1; if (mark[j] !== st && !nav[j] && foe[j] !== oid) { mark[j] = st; q[t++] = j; }
        j = i - W; if (mark[j] !== st && !nav[j] && foe[j] !== oid) { mark[j] = st; q[t++] = j; } j = i + W; if (mark[j] !== st && !nav[j] && foe[j] !== oid) { mark[j] = st; q[t++] = j; } }
      if (trapped) { let near = 0; Sim.near(g, gr.x, gr.y, 110, e => { if (e.fac !== gr.fac) near++; }); trapped = near >= 3; } // sin rivales cerca es un callejón, no un cerco
      // histéresis: 3 s seguidos sin salida para quedar encapsulado, 2 s con salida para liberarse
      if (trapped) { gr.trapN = (gr.trapN || 0) + 1; gr.freeN = 0; } else { gr.freeN = (gr.freeN || 0) + 1; gr.trapN = 0; }
      // un cerco se forma sin choque; en plena melé no cuenta
      if (!gr.trapped && gr.trapN >= 3 && gr.combatT <= 0) Encap.set(g, gr, true); else if (gr.trapped && gr.freeN >= 2) Encap.set(g, gr, false);
    }
  },
  set(g, gr, on) { if (on === !!gr.trapped) return; gr.trapped = on; if (on && gr.fac === 'rev' && g.t - (gr.trapOpT ?? -99) >= 45) { gr.trapOpT = g.t; Opinion.add(g, 1.5, 'encapsulamientos', gr.x, gr.y); } /* entrar y salir del mismo cerco no es noticia nueva */ if (on && g.t - (gr.trapNoteT || -99) < 25) return; if (on) gr.trapNoteT = g.t; const P = g.cfg.faction, S = sectorAtPx(g, gr.x, gr.y), where = S ? ' en ' + S.name : '', T = UNIT_TYPES[gr.type];
    if (!on) { if (gr.fac === P) Sim.note(g, T.name + ': se abre una salida', 'good', P); return; }
    Timeline.ev(g, 'encap', T.name + (gr.fac === 'rev' ? ' de la revuelta' : ' de la policía') + ' encapsulados' + where, enemyOf(gr.fac), gr.x, gr.y);
    if (gr.fac === P) { Tips.show(g, 'encap'); Sim.note(g, 'Encapsulados: ' + T.name + where + '. Abre una salida o perderán la moral', 'bad', P, { x: gr.x, y: gr.y, pause: true }); }
    else if (gr.vis[P]) Sim.note(g, 'Has encapsulado a ' + T.name + where, 'good', P, { x: gr.x, y: gr.y }); },
};

