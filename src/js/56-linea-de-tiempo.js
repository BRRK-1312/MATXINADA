// =====================================================================
// LÍNEA DE TIEMPO — para el resumen final y el minirepetidor
// =====================================================================
const Timeline = {
  init(g) { if (g.cfg.mode === 'demo') return; g.tl = { snaps: [], ev: [] }; Timeline.snap(g); },
  ev(g, k, text, fac, x, y) { if (!g.tl) return; g.tl.ev.push({ t: Math.round(g.t), k, text, fac: fac || null, x: x == null ? null : Math.round(x), y: y == null ? null : Math.round(y) }); if (g.tl.ev.length > 400) g.tl.ev.shift(); },
  snap(g) { if (!g.tl) return; const so = g.sectors.map(q => q.owner === 'rev' ? 'r' : q.owner === 'pol' ? 'p' : '.').join('');
    const mo = { rev: [0, 0], pol: [0, 0] }, gp = [];
    for (const gr of g.groups) if (!gr.dead && gr.alive) { const n = tot(gr); mo[gr.fac][0] += gr.morale * n; mo[gr.fac][1] += n; gp.push(Math.round(gr.x / TILE), Math.round(gr.y / TILE), gr.fac === 'rev' ? 1 : 0, n); }
    const S = g.tl.snaps; if (S.length && S[S.length - 1].t === Math.round(g.t)) S.pop();
    S.push({ t: Math.round(g.t), so, m: [mo.rev[1] ? Math.round(mo.rev[0] / mo.rev[1]) : 0, mo.pol[1] ? Math.round(mo.pol[0] / mo.pol[1]) : 0], n: [mo.rev[1], mo.pol[1]], gp, nt: Math.round((g.night || 0) * 10), o: g.opinion == null ? 50 : Math.round(g.opinion) }); },
};

