// =====================================================================
// DESTRUCCIÓN
// =====================================================================
const Destr = {
  damage(g, ob, dmg, byFac, x, y) {
    if (g.structs.includes(ob)) {
      if (ob.fac === byFac) return; const mp = Build.mid(g, ob); const hx = x != null ? x : mp[0], hy = y != null ? y : mp[1];
      if (ob.line) Build.damageCell(g, ob, dmg * (1 - 0.25 * (g.night || 0)), hx, hy); else ob.hp -= dmg;
      if (ob.fac === g.cfg.faction && g.t - (ob.alT || -99) > 20) { ob.alT = g.t; Sim.note(g, 'Atacan tu ' + STRUCT_TYPES[ob.type].name.toLowerCase(), 'bad', ob.fac, { x: mp[0], y: mp[1] }); }
      const sp = Build.objPoint(g, ob, hx, hy, 'hit'); Fx.spark(g, sp[0] + g.rng.range(-2, 2), sp[1] - 2, '#d8c8a0', 3);
      const gone = ob.line && ob.built ? ob.cbrk.every(b => b) : ob.hp <= 0;
      if (!ob.built && gone) { Sim.note(g, 'Proyecto de ' + STRUCT_TYPES[ob.type].name.toLowerCase() + ' destruido', ob.fac === g.cfg.faction ? 'bad' : 'good', null, { x: mp[0], y: mp[1] }); Build.remove(g, ob, true); g.fac[byFac].stats.destroyed++; }
      else if (gone) { Timeline.ev(g, 'destroyed', STRUCT_TYPES[ob.type].name + ' destruida', byFac, mp[0], mp[1]); Sim.note(g, STRUCT_TYPES[ob.type].name + ' destruida', ob.fac === g.cfg.faction ? 'bad' : 'good', null, { x: mp[0], y: mp[1] }); Build.remove(g, ob, !ob.line); g.fac[byFac].stats.destroyed++; g.events.push({ k: 'destroyed', fac: ob.fac, t: g.t }); }
      return;
    }
    if (g.props.includes(ob)) {
      const P = PROP_TYPES[ob.type]; ob.hp -= dmg; Fx.spark(g, (ob.x + ob.w / 2) * TILE, (ob.y + ob.h / 2) * TILE, '#cfd8e0', 3);
      if (ob.hp <= 0 && ob.state < 2) {
        ob.state = 2; g.fac[byFac].stats.destroyed++; if (byFac === 'rev') Opinion.add(g, P.fire ? -1.5 : -0.5, 'destrozos', (ob.x + .5) * TILE, (ob.y + .5) * TILE); Sfx.play(ob.type === 'bin' || ob.type === 'bench' ? 'crash' : 'glass', (ob.x + .5) * TILE, (ob.y + .5) * TILE);
        if (P.fire) { if (g.fires.length < 6) g.fires.push({ x: (ob.x + ob.w / 2) * TILE, y: (ob.y + ob.h / 2) * TILE, r: 12, t: 14 }); Sim.wallDecal(g, (ob.x + 0.5) * TILE, (ob.y - 1) * TILE, 'soot'); Sim.wallDecal(g, (ob.x + 0.5) * TILE, (ob.y + 2) * TILE, 'soot'); }
        else { ob.state = 3; Destr.addDebris(g, ob.x, ob.y, ob.w, ob.h); if (P.block) Nav.edit(g, Build.rectCells(g, ob.x, ob.y, ob.w, ob.h), i => { if (g.nav[i] === 2) g.nav[i] = Nav.baseV(g, i); }); }
      } else if (ob.hp < P.hp * 0.55 && ob.state === 0) ob.state = 1;
    }
  },
  dismantle(g, ob, fac) {
    const F = g.fac[fac];
    if (g.debris.includes(ob)) { g.debris.splice(g.debris.indexOf(ob), 1); Destr.rebuildSlow(g); Sim.note(g, 'Escombros retirados', 'info', fac); return; }
    if (g.props.includes(ob)) { const P = PROP_TYPES[ob.type]; const gain = Math.max(0, (fac === 'rev' ? P.mat : Math.floor(P.mat / 2)) - (ob.looted || 0)); ob.loot = 0; F.res.m += gain; Fx.text(g, (ob.x + 0.5) * TILE, ob.y * TILE - 4, '+' + gain + ' MAT', '#ffd34d');
      ob.state = 3; if (P.block) Nav.edit(g, Build.rectCells(g, ob.x, ob.y, ob.w, ob.h), i => { if (g.nav[i] === 2) g.nav[i] = Nav.baseV(g, i); }); }
  },
  addDebris(g, x, y, w, h, noRebuild) {
    g.debris.push({ id: newId(g), x, y, w, h, seed: (g.rng.next() * 1e6) | 0, hp: 1 });
    if (g.debris.length > 160) g.debris.shift();
    if (!noRebuild) Destr.rebuildSlow(g);
  },
  rebuildSlow(g) { const W = g.md.W; if (!g.slow) g.slow = new Uint8Array(W * g.md.H); g.slow.fill(0); for (const d of g.debris) for (let yy = d.y; yy < d.y + d.h; yy++) for (let xx = d.x; xx < d.x + d.w; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < g.md.H) g.slow[yy * W + xx] = 1; g.debrisDirty = true; }
};

