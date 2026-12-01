// =====================================================================
// BARRERAS MÓVILES — contenedores y vallas policiales que se empujan
// =====================================================================
const Push = {
  obj(g, o) { return o.sid ? g.structs.find(s => s.id === o.sid && s.built && !s.cbrk.some(Boolean)) || null : g.props.find(p => p.id === o.pid && p.state < 2) || null; },
  can(g, fac, ob) { return ob.line ? ob.fac === fac && ob.built && STRUCT_TYPES[ob.type].push && !ob.cbrk.some(Boolean) : PROP_TYPES[ob.type].push && ob.state < 2; },
  name(ob) { return ob.line ? 'la ' + STRUCT_TYPES[ob.type].name.toLowerCase() : 'el ' + PROP_TYPES[ob.type].name.toLowerCase(); },
  cells(g, ob) { return ob.line ? ob.cells : Build.rectCells(g, ob.x, ob.y, ob.w, ob.h); },
  center(g, ob) { return ob.line ? Build.mid(g, ob) : [(ob.x + ob.w / 2) * TILE, (ob.y + ob.h / 2) * TILE]; },
  speed(ob) { return ob.line ? 6 : 10; },
  // dónde se coloca el grupo: detrás del objeto respecto al destino
  behind(g, ob, o) {
    const c = Push.center(g, ob); let dx = o.x - c[0], dy = o.y - c[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let ext = 5; if (ob.line) { const ux = ob.bx - ob.ax, uy = ob.by - ob.ay, Lu = Math.hypot(ux, uy) || 1; ext = Math.abs(ux * dx + uy * dy) / 2 * TILE + 5; }
    const x = c[0] - dx * (ext + 9), y = c[1] - dy * (ext + 9); if (!Nav.blockedPx(g, x, y)) return [x, y];
    const nf = Nav.nearestFree(g, Math.floor(x / TILE), Math.floor(y / TILE), 4); return nf ? [(nf[0] + .5) * TILE, (nf[1] + .5) * TILE] : [x, y];
  },
  // avanza una casilla hacia el destino (por las calles); no puede pisar rivales ni dejar zonas incomunicadas
  step(g, gr, o, ob) {
    const W = g.md.W, H = g.md.H; const own = Push.cells(g, ob); const ownSet = new Set(own);
    const f = Nav.distField(g, [Math.floor(o.y / TILE) * W + Math.floor(o.x / TILE)], null, null, ownSet);
    const score = cs => { let t = 0; for (const c of cs) { const v = f[c]; if (v === UNREACH) return Infinity; t += v; } return t / cs.length; };
    const foeOn = j => { let hit = false; Sim.near(g, (j % W + .5) * TILE, (((j / W) | 0) + .5) * TILE, 7, m => { if (m.fac !== gr.fac && Math.floor(m.y / TILE) * W + Math.floor(m.x / TILE) === j) { hit = true; return false; } }); return hit; };
    let best = null, bs = score(own) - 0.01;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = []; let ok = true;
      for (const c of own) { const x = c % W + dx, y = ((c / W) | 0) + dy; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) { ok = false; break; } const j = y * W + x;
        if (!ownSet.has(j) && (g.nav[j] || g.lowc[j] || g.scell[j] || foeOn(j))) { ok = false; break; } nc.push(j); }
      if (!ok) continue; const sc = score(nc); if (sc < bs) { bs = sc; best = { dx, dy, nc }; }
    }
    if (!best) return false;
    const v = ob.line ? 3 : 2, nset = new Set(best.nc);
    for (const c of own) g.nav[c] = Nav.baseV(g, c); const ck = Nav.connectivityOK(g, nset); for (const c of own) g.nav[c] = v;
    if (!ck.ok) return false;
    Nav.edit(g, [...new Set(own.concat(best.nc))], c => { g.nav[c] = nset.has(c) ? v : Nav.baseV(g, c); });
    if (ob.line) { for (const c of ob.cells) if (g.scell[c] === ob.id) g.scell[c] = 0; ob.cells = best.nc; for (const c of ob.cells) g.scell[c] = ob.id;
      ob.ax += best.dx; ob.bx += best.dx; ob.ay += best.dy; ob.by += best.dy; Build.bbox(g, ob); }
    else { ob.x += best.dx; ob.y += best.dy; }
    const c = Push.center(g, ob); Fx.dust(g, c[0], c[1] + 3, 2);
    return true;
  },
};

