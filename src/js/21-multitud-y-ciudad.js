// =====================================================================
// MULTITUD Y CIUDAD
// =====================================================================
// gente que acompaña: aporta presencia pero se va antes; la masa tarda en recibir las órdenes y no las cumple al milímetro
const CASUAL = { manif: 0.45, anim: 0.3, apoyo: 0.3 }; // proporción de acompañantes al formarse el grupo
const ORDER_DELAY = { manif: 1.6, anim: 1.2, apoyo: 1.2, vigia: 0.4, bloc: 0.3, const: 0.4, agentes: 0.35, escudos: 0.4, movil: 0.25, logistica: 0.4, infor: 0.3 }; // segundos con cohesión media
const Crowd = {
  mass(gr) { return gr.fac === 'rev' && CASUAL[gr.type] > 0; },
  delay(gr) { const b = ORDER_DELAY[gr.type] || 0.3; return b * (1.4 - 0.8 * (gr.cohesion != null ? gr.cohesion : 0.5)); },
  casuals(gr) { let n = 0; for (const m of gr.members) if (m.casual && !m.dead && !m.down) n++; return n; },
  // cada pocos ticks: con moral baja, lluvia o aviso de disolución, parte de los acompañantes se va a casa
  tick(g, gr, dt) { if (gr.fac !== 'rev' || gr.trapped || tot(gr) <= 3 || !Cx.on(g, 'crowd')) return; let r = 0;
    if (gr.morale < 45) r += (45 - gr.morale) / 45 * 0.06; if (g.weather && g.weather.rain) r += 0.004;
    if (Protocol.warned(g)) r += 0.012; if (r <= 0) return;
    let left = 0; for (const m of gr.members) { if (!m.casual || m.dead || m.down || gr.alive - left <= 3) continue; if (g.rng.next() < r * dt) { Sim.makeLeaver(g, m, false, true); left++; } }
    if (gr.mass) { gr.massLeave = (gr.massLeave || 0) + gr.mass * r * dt * 0.3; const k = Math.min(gr.mass, Math.floor(gr.massLeave)); if (k) { gr.massLeave -= k; gr.mass -= k; left += k; } } // también se va gente de detrás
    if (left && g.arr) g.arr.left = (g.arr.left || 0) + left;
    if (left) { gr.members = gr.members.filter(m => !m.dead); if (gr.fac === g.cfg.faction && g.t - (gr.leaveNoteT || -99) > 20) { gr.leaveNoteT = g.t; Fx.text(g, gr.x, gr.y - 26, I18n.t('se van a casa'), '#ffd34d'); } } },
};
const City = {
  init(g) { g.city = { transit: true, traffic: true, busyT: 0, calmT: 0, rush: false }; },
  rush(g) { const h = (Clock.min(g) / 60) % 24; return (h >= 17.5 && h < 20) || (h >= 7.5 && h < 9); },
  on(g) { return g.city && g.cfg.mode !== 'demo' && g.cfg.mission !== 'tut' && Cx.on(g, 'city'); },
  update(g) { if (!City.on(g)) return; const C = g.city; let busy = 0; for (const gr of g.groups) if (!gr.dead && gr.combatT > 0) busy++;
    if (busy >= 4) { C.busyT++; C.calmT = 0; } else { C.calmT++; C.busyT = 0; }
    if (C.transit && C.busyT >= 30) { C.transit = false; Sim.note(g, 'Ciudad: se corta el transporte público y llega menos gente', 'warn'); }
    else if (!C.transit && C.calmT >= 120) { C.transit = true; Sim.note(g, 'Ciudad: se restablece el transporte público', 'info'); }
    const rv = sectorsOwned(g, 'rev');
    if (C.traffic && rv >= 3) { C.traffic = false; Sim.note(g, 'Ciudad: tráfico cortado; la Unidad móvil y los refuerzos policiales tardan más', g.cfg.faction === 'rev' ? 'good' : 'warn'); }
    else if (!C.traffic && rv < 2) { C.traffic = true; Sim.note(g, 'Ciudad: se reabre el tráfico', 'info'); }
    C.rush = City.rush(g); },
  // momento del día: hora punta, transporte, noche y lluvia se resumen en un solo factor de afluencia (cuánta gente se suma)
  moment(g) { const on = City.on(g), why = []; let k = 1;
    if (on && g.city.rush) { k *= 1.4; why.push('hora punta'); }
    if (on && !g.city.transit) { k *= 0.7; why.push('sin transporte'); }
    const n = g.night || 0; if (n > 0) { k *= 1 - 0.6 * n; if (n >= 0.5) why.push('noche'); }
    if (g.weather && g.weather.rain) { k *= 0.75; why.push('lluvia'); }
    if (g.strikeT > g.t) { k *= LOC.strikeK; why.push('huelga'); }
    if (g.matchT > g.t) { k *= 1.3; why.push('partido'); }
    return { k, why }; },
  recruitMult(g) { return City.moment(g).k; },
  label(g) { if (!City.on(g)) return ''; const C = g.city, M = City.moment(g), L = []; if (g.esc && g.cfg.mode === 'free' || g.esc && g.esc.lvl < 2) L.push(Protocol.label(g));
    L.push('afluencia ' + (M.k >= 1.15 ? 'alta' : M.k <= 0.85 ? 'baja' : 'normal') + (M.why.length ? ' (' + M.why.join(', ') + ')' : '')); if (!C.traffic) L.push('tráfico cortado'); return L.join(' · '); },
};

