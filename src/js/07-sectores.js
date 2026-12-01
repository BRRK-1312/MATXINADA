// =====================================================================
// SECTORES
// =====================================================================
// captura (A+B+C): solo cuenta la presencia en el corazón del sector; con los dos bandos, tira y afloja según la ventaja neta;
// la revuelta pierde poco a poco los sectores donde no le queda gente ni estructuras; la policía no puede tomar un corazón con revuelta dentro
const HEART_R = 8, REV_DECAY = 0.35; // radio del corazón (casillas) y pérdida de control por segundo de un sector abandonado
const Sectors = {
  heartPx(s) { return [(s.cx + .5) * TILE, (s.cy + .5) * TILE]; },
  update(g, dt) {
    for (const s of g.sectors) { s.pres.rev = 0; s.pres.pol = 0; s.any = s.any || { rev: 0, pol: 0 }; s.any.rev = 0; s.any.pol = 0; s.held = false; }
    const W = g.md.W, R2 = (HEART_R * TILE) ** 2;
    for (const m of g.members) { if (m.dead || m.down) continue; const tx = Math.floor(m.x / TILE), ty = Math.floor(m.y / TILE); const sid = g.sid[ty * W + tx]; if (sid < 0) continue;
      const gr = m.g; let p = UNIT_TYPES[m.type].presence * ((FORMS[gr.form] || FORMS.bloque).presence) * (gr.sit ? 1.4 : 1); if (gr.type === 'manif' && gr.abilityT > 0) p *= 2; if (gr.morale < 20) p *= 0.5;
      const S = g.sectors[sid]; S.any[m.fac] += p; if (dist2(m.x, m.y, (S.cx + .5) * TILE, (S.cy + .5) * TILE) < R2) S.pres[m.fac] += p; }
    for (const gr of g.groups) { if (gr.dead || !gr.mass) continue; const S = sectorAtPx(g, gr.x, gr.y); if (!S) continue; // la masa cuenta donde está el grupo
      let p = gr.mass * MASS.pres * UNIT_TYPES[gr.type].presence * ((FORMS[gr.form] || FORMS.bloque).presence) * (gr.sit ? 1.4 : 1); if (gr.type === 'manif' && gr.abilityT > 0) p *= 2; if (gr.morale < 20) p *= 0.5;
      S.any[gr.fac] += p; if (dist2(gr.x, gr.y, (S.cx + .5) * TILE, (S.cy + .5) * TILE) < R2) S.pres[gr.fac] += p; }
    for (const st of g.structs) if (st.fac === 'rev' && st.built) { const mp = Build.mid(g, st); const S = sectorAtPx(g, mp[0], mp[1]); if (S) S.held = true; }
    if (g.locs) for (const L of g.locs) if (L.st === 'open' && L.kind === 'vecin') g.sectors[L.sid].held = true;
    for (const s of g.sectors) {
      const r = s.pres.rev, p = s.pres.pol * (g.phase && g.phase.k === 'desal' && !g.phase.result && g.phase.target === s.id ? DESAL_PRES : 1); s.contested = false; // la orden de desalojo da ventaja legal a la policía en ese sector
      s.decay = s.owner === 'rev' && !s.any.rev && !s.held;
      if (s.locked) continue;
      const before = s.owner, p0 = s.p;
      const rate = v => Math.min(9, 2 + Math.sqrt(v) * 1.1) * (s.kind === 'plaza' ? 0.7 : 1); // captura: de neutral a control total en 12-40 s; las plazas abiertas cuestan más
      if (r > 0 && p > 0) { s.contested = true; const d = r - p; s.p += Math.sign(d) * rate(Math.abs(d)) * Math.abs(d) / (r + p) * dt; }
      else if (r > 0) s.p += rate(r) * dt;
      else if (p > 0) s.p -= rate(p) * dt;
      else { const base = s.decay ? 0 : s.owner === 'rev' ? 100 : s.owner === 'pol' ? -100 : 0, sp = s.decay ? REV_DECAY : 2; s.p += clamp(base - s.p, -sp * dt, sp * dt); }
      // con revuelta en el corazón, la policía solo puede neutralizar (no pasa de 0 hacia su lado)
      if (r > 0 && s.owner !== 'pol' && s.p < p0) s.p = Math.max(s.p, Math.min(p0, 0));
      s.p = clamp(s.p, -100, 100);
      if (s.p >= 100) s.owner = 'rev'; else if (s.p <= -100) s.owner = 'pol';
      else if (s.owner === 'rev' && s.p <= 0) s.owner = null; else if (s.owner === 'pol' && s.p >= 0) s.owner = null;
      if (before !== s.owner) {
        g.sectorOwnDirty = true;
        const pf = g.cfg.faction;
        const sp = { x: (s.cx + .5) * TILE, y: (s.cy + .5) * TILE, pause: before === pf }; if (s.owner === pf) Tips.show(g, 'sector');
        if (s.owner) Sim.note(g, s.name + ': controlado por ' + FACTIONS[s.owner].name.toLowerCase(), s.owner === pf ? 'good' : 'bad', null, sp);
        else Sim.note(g, s.name + (before === 'rev' && !r && !p ? ': abandonado, vuelve a ser neutral' : ': neutralizado'), before === pf ? 'bad' : 'good', null, sp);
        if (s.owner) { g.events.push({ k: 'capture', fac: s.owner, sid: s.id, t: g.t }); if (s.owner === 'rev') Sfx.play('cheer', sp.x, sp.y); }
        if (before === 'rev' && s.owner === 'pol') Traces.retake(g, s); // la policía limpia a medias y acordona
        Timeline.ev(g, 'sector', s.name + ': ' + (s.owner ? FACTIONS[s.owner].name.toLowerCase() : 'neutral'), s.owner, sp.x, sp.y);
      }
      // aviso (una vez) cuando un sector propio de la revuelta empieza a perderse por abandono
      if (s.decay && s.p < 90 && !s.decayNoted && g.cfg.faction === 'rev') { s.decayNoted = true; Tips.show(g, 'decaySector'); Sim.note(g, s.name + ': sin gente ni estructuras, se pierde el control', 'warn', 'rev', { x: (s.cx + .5) * TILE, y: (s.cy + .5) * TILE }); }
      if (!s.decay) s.decayNoted = false;
    }
  },
  unlockCheck(g) {
    if (g.cfg.barrios === 'todos') return;
    const unlocked = g.sectors.filter(s => !s.locked); if (!unlocked.length) return;
    const own = unlocked.filter(s => s.owner === 'rev').length;
    if (own >= Math.ceil(unlocked.length * 0.5)) {
      const nb = g.barrios.find(b => !b.unlocked); if (!nb) return;
      nb.unlocked = true; for (const id of nb.sectors) g.sectors[id].locked = false; g.sectorOwnDirty = true;
      Tips.show(g, 'barrio'); Sim.note(g, 'La movilización se extiende: ' + nb.name, g.cfg.faction === 'rev' ? 'good' : 'warn');
    }
  }
};

