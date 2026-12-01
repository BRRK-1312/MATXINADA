// =====================================================================
// HABILIDADES
// =====================================================================
const Abil = {
  canUse(g, gr) { if (gr.dead || gr.abilityCD > 0) return false; return true; },
  // el jugador y la IA usan esta función; en pausa queda pendiente
  request(g, gr, target, which) {
    if (which === 2) return Abil.request2(g, gr, target);
    if (!Abil.canUse(g, gr)) return { ok: false, why: 'En recuperación (' + Math.ceil(gr.abilityCD) + ' s)' };
    const A = UNIT_TYPES[gr.type].ability;
    if (A.target) { if (!target) return { ok: false, why: 'Elige un punto' }; if (dist(gr.x, gr.y, target[0], target[1]) > A.range) return { ok: false, why: 'Fuera de alcance' }; }
    if (A.id === 'acopio' && gr.combatT > 0) return { ok: false, why: 'No se puede durante el combate' };
    if (gr.fac === 'pol' && !Protocol.allows(g, A.id)) return { ok: false, why: 'El protocolo no lo permite todavía (requiere la fase ' + Protocol.need(A.id) + ')' };
    gr.abilityCD = A.cd; gr.pendingAbility = { target };
    return { ok: true };
  },
  request2(g, gr, target) {
    const A = UNIT_TYPES[gr.type].ability2; if (!A || gr.dead) return { ok: false, why: 'Sin segunda habilidad' };
    if ((gr.ability2CD || 0) > 0) return { ok: false, why: 'En recuperación (' + Math.ceil(gr.ability2CD) + ' s)' };
    if (!target) return { ok: false, why: 'Elige un punto' }; if (dist(gr.x, gr.y, target[0], target[1]) > A.range) return { ok: false, why: 'Fuera de alcance' };
    const F = g.fac[gr.fac]; if (A.cost && F.res.m < A.cost) return { ok: false, why: 'Faltan ' + Math.ceil(A.cost - F.res.m) + ' materiales' };
    if (A.cost) F.res.m -= A.cost; gr.ability2CD = A.cd; gr.pendingAbility2 = { target }; return { ok: true };
  },
  apply2(g, gr, target) {
    let src = null, bd = Infinity; for (const m of gr.members) if (!m.down) { const d = dist2(m.x, m.y, target[0], target[1]); if (d < bd) { bd = d; src = m; } }
    if (!src) return; const d = dist(src.x, src.y, target[0], target[1]);
    Opinion.add(g, -2, 'cócteles molotov', src.x, src.y);
    g.projectiles.push({ kind: 'molotov', x0: src.x, y0: src.y - 6, x: src.x, y: src.y - 6, tx: target[0], ty: target[1], t: 0, T: 0.4 + d / 150, h: 12 + d * 0.14, z: 0, fac: gr.fac });
    src.anim = 'strike'; src.animT = 0.3; src.dir = dir8(target[0] - src.x, target[1] - src.y); gr.combatT = 3;
  },
  landMolotov(g, p, x, y) {
    if (g.fires.length >= 6) g.fires.shift();
    const rain = g.weather && g.weather.rain; g.fires.push({ x, y, r: rain ? 11 : 16, t: rain ? 4 : 7, molotov: true, fac: p.fac }); Sfx.play('fire', x, y); Fx.spark(g, x, y, '#9fe0a0', 4); Fx.spark(g, x, y, '#ffb030', 6);
  },
  apply(g, gr, target) {
    const A = UNIT_TYPES[gr.type].ability; const F = g.fac[gr.fac];
    gr.abilityT = A.dur || 0;
    const allies = () => g.groups.filter(o => !o.dead && o.fac === gr.fac && dist(o.x, o.y, gr.x, gr.y) < (UNIT_TYPES[gr.type].aura ? UNIT_TYPES[gr.type].aura.r : 50));
    switch (A.id) {
      case 'acopio': F.res.m += 15; Fx.text(g, gr.x, gr.y - 12, '+15 MAT', '#ffd34d'); break;
      case 'avituallamiento': for (const o of allies()) { o.morale = Math.min(100, o.morale + 25); o.fatigue = Math.max(0, o.fatigue - 40); } Fx.ring(g, gr.x, gr.y, 44, '#7dffb0'); break;
      case 'relevo': for (const o of allies()) o.born = g.t; for (const o of allies()) { o.morale = Math.min(100, o.morale + 20); o.fatigue = Math.max(0, o.fatigue - 50); for (const m of o.members) if (!m.down) m.hp = Math.min(m.maxhp, m.hp + m.maxhp * 0.2); } Fx.ring(g, gr.x, gr.y, 44, '#9fd4ff'); break;
      case 'humo': {
        let src = gr.members[0], bd = Infinity; for (const m of gr.members) if (!m.down) { const d = dist2(m.x, m.y, target[0], target[1]); if (d < bd) { bd = d; src = m; } }
        if (!src) return; const d = dist(src.x, src.y, target[0], target[1]);
        g.projectiles.push({ x0: src.x, y0: src.y, x: src.x, y: src.y, tx: target[0], ty: target[1], t: 0, T: 0.35 + d / 160, h: 10 + d * 0.12, z: 0, fac: gr.fac, kind: 'humo' }); 
        src.anim = 'strike'; src.animT = 0.3; src.dir = dir8(target[0] - src.x, target[1] - src.y);
        break; }
      case 'batukada': Fx.ring(g, gr.x, gr.y, 56, '#ffe14d'); break;
      case 'consigna': Fx.ring(g, gr.x, gr.y, 30, '#ff8fb5'); break;
      case 'aguante': Fx.ring(g, gr.x, gr.y, 20, '#cccccc'); break;
      case 'otear': Fx.ring(g, gr.x, gr.y, 30, '#b48cff'); break;
      case 'identificar': Fx.ring(g, gr.x, gr.y, 40, '#9fd4ff'); if (g.fac.rev.hidden) for (const h of g.fac.rev.hidden) h.t += 30; break;
      case 'muro': Orders.stop(g, [gr]); Fx.ring(g, gr.x, gr.y, 22, '#9fd4ff'); break;
      case 'carga': Fx.ring(g, gr.x, gr.y, 22, '#9fd4ff'); Sfx.play('whistle', gr.x, gr.y); break;
    }
  },
  landSmoke(g, p, x, y) { if (g.clouds.length >= 6) g.clouds.shift(); g.clouds.push({ x, y, r: 22, t: 6, fac: p.fac }); Fx.dust(g, x, y, 8); }
};

