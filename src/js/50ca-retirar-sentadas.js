// =====================================================================
// RETIRAR UNA SENTADA A PULSO — la respuesta no violenta de la policía
// =====================================================================
// Con el aviso de disolución cumplido (o sin protocolo en esta partida), una unidad policial pegada a una sentada se va
// llevando a la gente de uno en uno, sin golpes. Es lento y cuesta un poco de opinión, mucho menos que una carga.
const PEEL = { r: 26, perSec: 2, op: 0.04 };
const Peel = {
  ok(g) { return !g.esc || Protocol.legal(g); },
  update(g) { if (!Asamblea.on(g) && !g.esc) return; const legal = Peel.ok(g);
    for (const s of g.groups) { if (s.dead || s.fac !== 'rev' || !s.sit) continue; let n = 0, P = null;
      for (const q of g.groups) if (!q.dead && q.fac === 'pol' && q.combatT <= 0 && q.alive >= 3 && !UNIT_TYPES[q.type].builder && dist2(q.x, q.y, s.x, s.y) < (PEEL.r + 14) ** 2) { n += PEEL.perSec; P = q; }
      if (!n) { s.peelNote = false; continue; }
      if (!legal) { if (!s.peelNote && P.fac === g.cfg.faction && !g.demo) { s.peelNote = true; Sim.note(g, 'Para retirar la sentada a pulso hace falta el aviso de disolución cumplido', 'warn', 'pol', { x: s.x, y: s.y }); } continue; }
      let k = 0; for (let i = 0; i < n; i++) { if (s.mass > 0) { s.mass--; k++; continue; } const m = s.members.find(q => !q.dead && !q.down && !q.vip); if (!m || s.alive <= 2) break; Sim.makeLeaver(g, m, false, true); k++; }
      if (!k) continue; s.members = s.members.filter(m => !m.dead); if (g.arr) g.arr.left = (g.arr.left || 0) + k; Opinion.add(g, PEEL.op * k, 'sentada retirada a pulso', s.x, s.y);
      if (!s.peelNote && !g.demo) { s.peelNote = true; Sim.note(g, 'La policía retira la sentada a pulso, de uno en uno', g.cfg.faction === 'pol' ? 'info' : 'warn', null, { x: s.x, y: s.y }); Tips.show(g, 'peel'); Moment.fire(g, 'peel', s.x, s.y); } } },
};
