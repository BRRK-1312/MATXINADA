// =====================================================================
// ASAMBLEA — propuestas que cada grupo vota
// =====================================================================
// asamblea: a la gente de la calle no se le ordena, se le propone. Cada grupo decide: sí, la mitad o no
const ASM = { cd: 20, boost: 60 };
const ASM_KINDS = { marcha: 'ir allí', resistir: 'resistir aquí', carga: 'avanzar a por ellos', retirada: 'replegarse' };
const Asamblea = {
  on(g) { return Arrive.on(g); },
  chance(g, gr, kind) { const cas = Crowd.casuals(gr) / Math.max(1, gr.alive);
    let p = 0.3 + gr.morale / 100 * 0.35 + (gr.cohesion != null ? gr.cohesion : 0.5) * 0.2 - cas * 0.15 - Math.min(0.15, tot(gr) / 2000);
    p += Chars.portIn(g, gr) ? (Chars.tr(g, 'port', 'carismatica') ? 0.28 : 0.2) : Chars.portLost(g) ? -0.1 : 0;
    const pol = g.groups.some(q => !q.dead && q.fac === 'pol' && dist2(q.x, q.y, gr.x, gr.y) < 130 * 130);
    p += { marcha: 0, resistir: 0.05, carga: -0.15, retirada: 0.1 }[kind] || 0; if (pol) p += kind === 'retirada' ? 0.15 : kind === 'carga' ? -0.1 : -0.05;
    return clamp(p, 0.1, 0.95); },
  propose(g, list, kind, x, y) { const out = { si: 0, mitad: 0, no: 0 };
    for (const gr of list) { if (!gr || gr.dead || gr.fac !== 'rev' || !Crowd.mass(gr)) continue; if ((gr.asmCD || 0) > g.t) continue; gr.asmCD = g.t + ASM.cd;
      const p = Asamblea.chance(g, gr, kind), r = g.rng.next(); let res = r < p ? 'si' : r < p + 0.3 ? 'mitad' : 'no', doers = [gr];
      if (res === 'mitad') { const s = tot(gr) >= 8 ? Groups.split(g, gr) : { ok: false }; if (s.ok) doers = [s.ng]; else res = r < p + 0.15 ? 'si' : 'no'; }
      out[res]++;
      if (res === 'no') { gr.morale = Math.max(0, gr.morale - 3); }
      else for (const d of doers) { Asamblea.exec(g, d, kind, x, y); d.morale = Math.min(100, d.morale + 4); d.asmT = g.t + ASM.boost; d.cohesion = Math.min(1, (d.cohesion || 0.5) + 0.1); d.cheerT = g.t + 2.5; }
      if (res === 'si' && gr.fac === g.cfg.faction && tot(gr) >= 150) Moment.fire(g, 'asm', gr.x, gr.y);
      if (gr.fac === g.cfg.faction && !g.demo) Fx.text(g, gr.x, gr.y - 34, I18n.t(res === 'si' ? '¡SÍ!' : res === 'mitad' ? 'MITAD' : 'NO'), res === 'si' ? '#7dffb0' : res === 'mitad' ? '#ffe14d' : '#ff7050'); }
    if (out.si + out.mitad) g.fac.rev.stats.asmOk = (g.fac.rev.stats.asmOk || 0) + 1;
    if (g.cfg.faction === 'rev' && !g.demo && out.si + out.mitad + out.no) Sim.note(g, 'Asamblea (' + ASM_KINDS[kind] + '): ' + [out.si ? out.si + ' sí' : '', out.mitad ? out.mitad + ' a medias' : '', out.no ? out.no + ' no' : ''].filter(Boolean).join(', '), out.no && !out.si ? 'warn' : 'info', 'rev');
    return out; },
  exec(g, gr, kind, x, y) {
    if (kind === 'marcha') Orders.issue(g, [gr], { t: 'move', x, y }, false);
    else if (kind === 'carga') Orders.issue(g, [gr], { t: 'fight', x, y }, false);
    else if (kind === 'retirada') Orders.issue(g, [gr], { t: 'regroup' }, false);
    else { Orders.stop(g, [gr]); gr.hold = true; Form.setStance(gr, 'defensiva'); } },
};
