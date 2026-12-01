// =====================================================================
// VISIBILIDAD (información limitada para la IA y para el jugador)
// =====================================================================
const VIS_CELL = 4;
const Vis = {
  init(g) { g.vcw = Math.ceil(g.md.W / VIS_CELL); g.vch = Math.ceil(g.md.H / VIS_CELL); for (const f of ['rev', 'pol']) g.fac[f].vis = new Uint8Array(g.vcw * g.vch); },
  stamp(g, v, x, y, r) { const cx = Math.floor(x / TILE / VIS_CELL), cy = Math.floor(y / TILE / VIS_CELL); const r2 = r * r, R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > r2) continue; const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < g.vcw && Y < g.vch) v[Y * g.vcw + X] = 1; } },
  update(g) {
    Vis.lights(g);
    for (const f of ['rev', 'pol']) {
      const v = g.fac[f].vis; v.fill(0);
      for (const m of g.members) if (m.fac === f && !m.dead && !m.down) Vis.stamp(g, v, m.x, m.y, Vis.radius(g, m));
      if (g.drone && g.drone.fac === f) Vis.stamp(g, v, g.drone.x, g.drone.y, g.drone.on ? DRONE.r : 2);
      for (const s of g.structs) if (s.fac === f) { const mp = Build.mid(g, s); Vis.stamp(g, v, mp[0], mp[1], 2); }
      for (const s of g.sectors) if (s.owner === f) Vis.stamp(g, v, (s.cx + 0.5) * TILE, (s.cy + 0.5) * TILE, 1);
      if (g.locs) for (const L of g.locs) if (L.st === 'open' && Locs.act(g, L)) { const lf = LOC_KINDS[L.kind].fac; if (lf === f || (lf === 'priv' && f === 'pol')) Vis.stamp(g, v, L.x, L.y, L.kind === 'vecin' ? 5 : 2); }
    }
    for (const gr of g.groups) { if (gr.dead) continue; for (const f of ['rev', 'pol']) { if (f === gr.fac) { gr.vis[f] = true; continue; }
      let vis = false; const v = g.fac[f].vis; for (const m of gr.members) if (!m.down && v[Math.floor(m.y / TILE / VIS_CELL) * g.vcw + Math.floor(m.x / TILE / VIS_CELL)]) { vis = true; break; }
      if (!vis && Neigh.hostileFor(g, gr, sectorAtPx(g, gr.x, gr.y))) vis = true; // los vecinos lo delatan
      if (!vis && f === 'pol') for (const q of g.groups) if (!q.dead && q.type === 'infor' && q.abilityT > 0 && dist2(q.x, q.y, gr.x, gr.y) < 200 * 200) { vis = true; break; } // Información identifica
      gr.vis[f] = vis; if (vis) gr.lastSeen[f] = { x: gr.x, y: gr.y, t: g.t, n: gr.alive }; } }
    for (const s of g.structs) for (const f of ['rev', 'pol']) if (!s.seen[f] && Vis.seesPx(g, f, ...Build.mid(g, s))) { s.seen[f] = true; if (f === g.cfg.faction && s.fac !== f && STRUCT_TYPES[s.type].block) Tips.show(g, 'barrier'); }
  },
  // radio de visión (celdas): de noche menos, salvo bajo una farola; los vigías quietos ven mucho más
  radius(g, m) { return Vis.radius0(g, m) * (g.weather && g.weather.rain ? 0.85 : 1); },
  radius0(g, m) { const gr = m.g, T = UNIT_TYPES[m.type];
    if (T.scout) return !gr.orders.length && gr.combatT <= 0 ? (gr.abilityT > 0 ? 8 : 6) : 3;
    if ((g.night || 0) < 0.5) return 3;
    return g.lit && g.lit[Math.floor(m.y / TILE / VIS_CELL) * g.vcw + Math.floor(m.x / TILE / VIS_CELL)] ? 3 : 2; },
  lights(g) { const L = g.lit || (g.lit = new Uint8Array(g.vcw * g.vch)); L.fill(0); if ((g.night || 0) < 0.5) return;
    if (!(g.blackoutT > g.t)) for (const p of g.props) if (p.type === 'lamp' && p.state < 2) Vis.stamp(g, L, (p.x + .5) * TILE, (p.y + .5) * TILE, 1);
    for (const f of g.fires) Vis.stamp(g, L, f.x, f.y, 1); },
  seesTile(g, f, tx, ty) { const v = g.fac[f].vis; return !!v[Math.floor(ty / VIS_CELL) * g.vcw + Math.floor(tx / VIS_CELL)]; },
  seesPx(g, f, x, y) { return Vis.seesTile(g, f, Math.floor(x / TILE), Math.floor(y / TILE)); }
};

