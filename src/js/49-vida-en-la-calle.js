// =====================================================================
// VIDA EN LA CALLE — tráfico y peatones (solo decorado: no afectan a la simulación)
// los coches desaparecen cuando se corta el tráfico y los peatones huyen de los enfrentamientos
// =====================================================================
const CIV = { cars: 9, peds: 18, carSpd: 28, pedSpd: 9 };
const Civ = {
  on(g) { return !!(g && g.city && Cx.on(g, 'city') && g.cfg.mission !== 'tut' && !g.editor && !Settings.v.lowFx && (Mass.drawK || 1) > 0.5); },
  tile(g, x, y) { const W = g.md.W; if (x < 0 || y < 0 || x >= W || y >= g.md.H) return -1; return y * W + x; },
  road(g, x, y) { const i = Civ.tile(g, x, y); return i >= 0 && g.md.terr[i] === T_ROAD && !g.nav[i] && !g.lowc[i] && !(g.slow && g.slow[i]); },
  walk(g, x, y) { const i = Civ.tile(g, x, y); if (i < 0 || g.nav[i] || g.md.closed[i]) return false; const t = g.md.terr[i]; return t === T_WALK || t === T_PLAZA || t === T_FOOT; },
  rnd(g, fn, tries) { for (let k = 0; k < (tries || 60); k++) { const x = (Math.random() * g.md.W) | 0, y = (Math.random() * g.md.H) | 0; if (fn(g, x, y)) return [x, y]; } return null; },
  calmAt(g, x, y, r) { for (const gr of g.groups) if (!gr.dead && (gr.combatT > 0 || g.fires.length) && dist2(gr.x, gr.y, x, y) < r * r) return false; for (const f of g.fires) if (dist2(f.x, f.y, x, y) < r * r) return false; return true; },
  update(g, dt) { if (!g || !Civ.on(g)) { if (g) g.civ = null; return; } if (!g.civ) g.civ = { cars: [], peds: [] }; const C = g.civ; if (dt <= 0) return;
    const traffic = !g.city || g.city.traffic, wantCars = traffic ? CIV.cars : 0, night = (g.night || 0) > 0.5;
    if (C.cars.length < wantCars && Math.random() < dt * 0.8) { const p = Civ.rnd(g, Civ.road); if (p && Civ.calmAt(g, (p[0] + .5) * TILE, (p[1] + .5) * TILE, 120)) C.cars.push({ x: (p[0] + .5) * TILE, y: (p[1] + .5) * TILE, dx: 1, dy: 0, c: ['#b03030', '#3050a0', '#d0d0d0', '#2a2a2a', '#d0a030', '#3a7a5a'][(Math.random() * 6) | 0], t: 0, a: 0 }); }
    for (const c of C.cars) { if (!traffic || c.leave) { c.leave = true; c.a = Math.max(0, c.a - dt * 0.8); if (c.a <= 0) c.dead = true; }
      else c.a = Math.min(1, c.a + dt * 1.5);
      const ahead = (c.x + c.dx * 10), aheadY = (c.y + c.dy * 10); let stop = false;
      for (const m of g.members) if (!m.dead && Math.abs(m.x - ahead) < 7 && Math.abs(m.y - aheadY) < 7) { stop = true; break; }
      if (!stop) { c.x += c.dx * CIV.carSpd * dt; c.y += c.dy * CIV.carSpd * dt; c.wait = 0; } else if ((c.wait = (c.wait || 0) + dt) > 4) { c.dx = -c.dx; c.dy = -c.dy; c.wait = 0; } // da la vuelta si alguien corta la calle
      const tx = Math.floor(c.x / TILE), ty = Math.floor(c.y / TILE), cx = (tx + .5) * TILE, cy = (ty + .5) * TILE;
      if (Math.abs(c.x - cx) < 1.2 && Math.abs(c.y - cy) < 1.2 && (c.lt !== tx + ',' + ty)) { c.lt = tx + ',' + ty; c.x = cx; c.y = cy;
        const opts = [[c.dx, c.dy], [c.dy, -c.dx], [-c.dy, c.dx]].filter(d => Civ.road(g, tx + d[0], ty + d[1]));
        const d = opts.length ? (Math.random() < 0.75 && opts[0][0] === c.dx && opts[0][1] === c.dy ? opts[0] : opts[(Math.random() * opts.length) | 0]) : [-c.dx, -c.dy];
        c.dx = d[0]; c.dy = d[1]; if (!Civ.road(g, tx + c.dx, ty + c.dy) && !opts.length) c.leave = true; }
      if (c.x < 0 || c.y < 0 || c.x > g.md.W * TILE || c.y > g.md.H * TILE) c.dead = true; }
    C.cars = C.cars.filter(c => !c.dead);
    const wantPeds = Math.round(CIV.peds * (night ? 0.4 : 1) * (g.weather && g.weather.rain ? 0.5 : 1));
    if (C.peds.length < wantPeds && Math.random() < dt * 1.5) { const p = Civ.rnd(g, Civ.walk); if (p) { const x = (p[0] + .5) * TILE, y = (p[1] + .5) * TILE; if (Civ.calmAt(g, x, y, 100)) C.peds.push({ x, y, tx: x, ty: y, a: 0, c: ['#c84a5a', '#3a7ad8', '#e8c040', '#5aa85a', '#9a5ad8', '#e07a30', '#d8d8d8'][(Math.random() * 7) | 0], s: PAL_SKIN[(Math.random() * PAL_SKIN.length) | 0], ph: Math.random() * 6 }); } }
    for (const p of C.peds) { const calm = Civ.calmAt(g, p.x, p.y, 70);
      if (!calm || p.flee) { p.flee = true; p.a -= dt * 0.7; } else p.a = Math.min(1, p.a + dt);
      if (p.a <= 0 && p.flee) { p.dead = true; continue; }
      const d = dist(p.x, p.y, p.tx, p.ty); if (d < 2) { const nx = p.x + (Math.random() - .5) * 60, ny = p.y + (Math.random() - .5) * 60; if (Civ.walk(g, Math.floor(nx / TILE), Math.floor(ny / TILE)) && Nav.los(g, p.x, p.y, nx, ny, 'move')) { p.tx = nx; p.ty = ny; } }
      else { const s = CIV.pedSpd * (p.flee ? 2.4 : 1) * dt; p.x += (p.tx - p.x) / d * Math.min(s, d); p.y += (p.ty - p.y) / d * Math.min(s, d); p.ph += dt * 7; } }
    C.peds = C.peds.filter(p => !p.dead); },
  draw(b, g, inView) { const C = g.civ; if (!C) return; const night = (g.night || 0) > 0.5;
    for (const c of C.cars) { if (!inView(c.x, c.y, 16)) continue; const hor = c.dx !== 0, w = hor ? 12 : 7, h = hor ? 7 : 12, X = Math.round(c.x - w / 2), Y = Math.round(c.y - h / 2); b.globalAlpha = c.a;
      b.fillStyle = 'rgba(0,0,0,0.3)'; b.fillRect(X + 1, Y + 2, w, h); b.fillStyle = OUTLINE; b.fillRect(X - 1, Y - 1, w + 2, h + 2); b.fillStyle = c.c; b.fillRect(X, Y, w, h); b.fillStyle = '#9ac0d8'; if (hor) b.fillRect(X + (c.dx > 0 ? 7 : 2), Y + 1, 3, h - 2); else b.fillRect(X + 1, Y + (c.dy > 0 ? 7 : 2), w - 2, 3);
      if (night) { b.fillStyle = '#fff6b0'; if (hor) { const fx = c.dx > 0 ? X + w : X - 1; b.fillRect(fx, Y + 1, 1, 1); b.fillRect(fx, Y + h - 2, 1, 1); } else { const fy = c.dy > 0 ? Y + h : Y - 1; b.fillRect(X + 1, fy, 1, 1); b.fillRect(X + w - 2, fy, 1, 1); } }
      b.globalAlpha = 1; }
    for (const p of C.peds) { if (!inView(p.x, p.y, 10)) continue; const X = Math.round(p.x), Y = Math.round(p.y), st = (Math.floor(p.ph) & 1); b.globalAlpha = Math.max(0, p.a) * 0.9;
      b.fillStyle = 'rgba(0,0,0,0.25)'; b.fillRect(X - 1, Y + 1, 4, 1); b.fillStyle = '#2a2a34'; b.fillRect(X, Y - 1, 1, 2 - st); b.fillRect(X + 1, Y - 1, 1, 1 + st); b.fillStyle = p.c; b.fillRect(X, Y - 4, 2, 3); b.fillStyle = p.s; b.fillRect(X, Y - 6, 2, 2); b.globalAlpha = 1; } },
};
// sucesos de jornada (modo libre): apagón y partido de fútbol, espaciados con el resto de sucesos
const JEVENTS = {
  apagon: { name: 'Apagón', dur: 90, desc: 'se va la luz en todo el barrio: es noche cerrada, las farolas no alumbran y se ve muy poco' },
  partido: { name: 'Partido de fútbol', dur: 150, desc: 'hay partido: las calles se llenan (se suma más gente) y parte de la policía está en el estadio (menos presupuesto)' },
};
const JEvents = {
  on(g) { return g.cfg.mode === 'free' && !g.cfg.mission && !g.cfg.scn && !g.cfg.bench && Cx.on(g, 'events'); },
  update(g) { if (!JEvents.on(g)) return; const E = g.jev || (g.jev = { next: 200 + new RNG(g.cfg.seed ^ 0xe7e).int(0, 200), done: [] });
    if (g.t < E.next || E.done.length >= 2) return; if (!Jornada.free(g)) { E.next = g.t + JORNADA.wait; return; }
    const left = Object.keys(JEVENTS).filter(k => !E.done.includes(k)); if (!left.length) return; const k = g.rng.pick(left), K = JEVENTS[k]; E.done.push(k); E.next = g.t + 240 + g.rng.int(0, 120); Jornada.mark(g);
    if (k === 'apagon') g.blackoutT = g.t + K.dur; else g.matchT = g.t + K.dur;
    Sim.note(g, 'Suceso: ' + K.name + ' — ' + K.desc, 'warn'); Timeline.ev(g, 'event', K.name, null); },
};
