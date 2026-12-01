// =====================================================================
// DRON POLICIAL — revela una zona amplia durante 20 s, también de noche
// =====================================================================
const DRONE = { cost: 30, cd: 60, dur: 20, r: 6, speed: 160, alert: 2 };
const Drone = {
  can(g, f) { const F = g.fac[f]; if (f !== 'pol') return { ok: false, why: '' }; if (F.alert < DRONE.alert) return { ok: false, why: 'Requiere alerta ' + DRONE.alert };
    if (g.drone) return { ok: false, why: 'Ya hay un dron en el aire' }; if ((F.droneCD || 0) > 0) return { ok: false, why: 'Recarga ' + Math.ceil(F.droneCD) + ' s' };
    if (F.res.a < DRONE.cost) return { ok: false, why: 'Faltan ' + Math.ceil(DRONE.cost - F.res.a) }; return { ok: true }; },
  launch(g, f, x, y) { const c = Drone.can(g, f); if (!c.ok) return c; const F = g.fac[f]; F.res.a -= DRONE.cost; F.droneCD = DRONE.cd; if (f === 'pol' && (g.night || 0) > 0.5) Opinion.add(g, 1, 'dron de noche');
    const sp = F.spawns[0]; g.drone = { fac: f, x: (sp.tx + .5) * TILE, y: (sp.ty + .5) * TILE, tx: x, ty: y, t: DRONE.dur, a: 0, on: false };
    Timeline.ev(g, 'drone', 'Dron policial sobre ' + ((sectorAtPx(g, x, y) || {}).name || 'la zona'), 'pol', x, y);
    if (f !== g.cfg.faction) { Tips.show(g, 'drone'); Sim.note(g, 'Se oye un dron policial sobrevolando la zona', 'warn', g.cfg.faction, { x, y }); }
    return { ok: true }; },
  update(g, dt) { const d = g.drone; if (!d) return;
    if (!d.on) { const dx = d.tx - d.x, dy = d.ty - d.y, L = Math.hypot(dx, dy); if (L < 4) d.on = true; else { const k = Math.min(L, DRONE.speed * dt) / L; d.x += dx * k; d.y += dy * k; } return; }
    d.a += dt * 0.8; d.x = d.tx + Math.cos(d.a) * 12; d.y = d.ty + Math.sin(d.a) * 8; d.t -= dt; if (d.t <= 0) g.drone = null; },
};

