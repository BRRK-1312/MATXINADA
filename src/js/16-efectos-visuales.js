// =====================================================================
// EFECTOS VISUALES (no afectan a la simulación: usan Math.random)
// =====================================================================
const Fx = {
  cap() { return Settings.v.lowFx ? 160 : 700; },
  add(g, p) { if (g.particles.length >= Fx.cap()) g.particles.shift(); g.particles.push(p); },
  spark(g, x, y, c, n) { if (Settings.v.lowFx) n = 1; for (let i = 0; i < n; i++) Fx.add(g, { k: 'p', x, y, z: 3, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50, vz: 30 + Math.random() * 30, t: 0, T: 0.35, c }); },
  dust(g, x, y, n) { if (Settings.v.lowFx) n = Math.min(n, 2); for (let i = 0; i < n; i++) Fx.add(g, { k: 'p', x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 4, z: 0, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.5) * 14, vz: 8 + Math.random() * 10, t: 0, T: 0.6, c: Math.random() < 0.5 ? '#9a8f7a' : '#bdb39c' }); },
  swish(g, m) { Fx.add(g, { k: 'p', x: m.x + Math.cos(m.dir * Math.PI / 4) * 5, y: m.y + Math.sin(m.dir * Math.PI / 4) * 5, z: 3, vx: 0, vy: 0, vz: 0, t: 0, T: 0.12, c: '#ffffff' }); },
  puff(g, x, y) { const w = g.wind || { x: 0, y: 0 }; Fx.add(g, { k: 'puff', x, y, z: 0, vx: (Math.random() - 0.5) * 6 + w.x * 9, vy: -4 - Math.random() * 4 + w.y * 6, vz: 0, t: 0, T: 1.6 + Math.random(), c: Math.random() < 0.5 ? '#c9c9c9' : '#a9a9b0', r: 3 + Math.random() * 3 }); },
  flame(g, x, y, r) { const a = Math.random() * Math.PI * 2, d = Math.random() * r * 0.6; Fx.add(g, { k: 'flame', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: 0, vx: 0, vy: 0, vz: 18 + Math.random() * 14, t: 0, T: 0.5 + Math.random() * 0.4, c: '#ff9a2e' });
    if (Math.random() < 0.35) Fx.add(g, { k: 'puff', x, y: y - 6, z: 0, vx: (Math.random() - 0.5) * 4, vy: -8, vz: 0, t: 0, T: 2, c: '#55555c', r: 3 + Math.random() * 2 }); },
  arrest(g, m) { if (g.demo) return; let sp = g.fac.pol.spawns[0], tx = sp ? (sp.tx + .5) * TILE : m.x, ty = sp ? (sp.ty + .5) * TILE : m.y + 50; const d = Math.hypot(tx - m.x, ty - m.y) || 1;
    Fx.add(g, { k: 'arrest', x: m.x, y: m.y, z: 0, vx: (tx - m.x) / d * 14, vy: (ty - m.y) / d * 14, vz: 0, t: 0, T: 3.2, ty: m.type, v: m.var, v1: (m.var + 3) & 7, v2: (m.var + 5) & 7, dir: dir8(tx - m.x, ty - m.y) }); },
  text(g, x, y, s, c) { let n = 0; for (const f of g.particles) if (f.k === 'text' && f.t < 0.8 && Math.abs(f.x - x) < 34 && Math.abs(f.y - y) < 14) { if (f.s === s) return; n++; } if (n >= 2) return;
    Fx.add(g, { k: 'text', x, y: y - n * 9, z: 0, vx: 0, vy: -10, vz: 0, t: 0, T: 1.3, c, s }); },
  ring(g, x, y, r, c) { Fx.add(g, { k: 'ring', x, y, z: 0, vx: 0, vy: 0, vz: 0, t: 0, T: 0.7, c, r }); },
  update(g, dt) {
    for (const p of g.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'p') { p.z += p.vz * dt; p.vz -= 160 * dt; if (p.z < 0) { p.z = 0; p.vx *= 0.5; p.vy *= 0.5; p.vz = 0; } } else if (p.k === 'flame') p.z += p.vz * dt; }
    g.particles = g.particles.filter(p => p.t < p.T);
  }
};

