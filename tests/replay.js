const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(0,3).join('|')));
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/matxinada.html') + ''); await p.waitForTimeout(1200);
  const r = await p.evaluate(async () => {
    const hash = g => { let h = 0; for (const m of g.members) if (!m.dead) h = (h * 31 + Math.round(m.x * 10) + Math.round(m.y * 10) * 7 + Math.round(m.hp)) | 0; for (const s of g.sectors) h = (h * 31 + Math.round(s.p)) | 0; return [h, g.groups.length, g.structs.length, Math.round(g.fac.rev.res.a), g.opinion && g.opinion.toFixed(3)]; };
    const out = {};
    for (const fac of ['rev', 'pol']) {
      Game.start({ mode: 'free', faction: fac, diff: 'normal', startRes: 'alto', unitLimit: 500, victory: 'territorio', barrios: 'todos', seed: 4321, mapId: 'ficticio', timeLimit: 720 });
      await new Promise(r => setTimeout(r, 500)); const g = G; g.paused = false; const mine = () => groupsOf(g, fac);
      for (let t = 0; t < 30 * 240; t++) { Sim.step(g);
        if (t === 100) { const gs = mine(); const S = g.sectors[5]; Orders.issue(g, gs.slice(0, 2), { t: 'fight', x: (S.cx + .5) * 8, y: (S.cy + .5) * 8 }, false); Form.set(g, gs[0], 'cuna'); }
        if (t === 400) Sim.recruit(g, fac, fac === 'rev' ? 'bloc' : 'agentes');
        if (t === 900) { const b = mine().find(q => UNIT_TYPES[q.type].builder); if (b) { const p = Build.autoLine(g, fac, fac === 'rev' ? 'barr_l' : 'valla', b.x / 8 + 6, b.y / 8); if (p) Build.place(g, fac, p.type, p, [b]); } }
        if (t === 1500) { const gs = mine(); Act.set(g, gs, 'autoAbil', true); Abil.request(g, gs[0]); Orders.issue(g, gs.slice(-2), { t: 'move', x: gs[0].x + 60, y: gs[0].y }, false); }
        if (t === 2500 && fac === 'pol') { Protocol.warn(g); }
        if (t === 3000 && fac === 'rev') { const gs = mine(); if (gs[0].alive >= 4) Groups.split(g, gs[0]); }
        if (t === 4500 && fac === 'pol') Protocol.raise(g);
        if (g.over) break; }
      const h1 = hash(g); Rec.store(g); const rp = Store.get('lastReplay');
      Rec.play(rp); await new Promise(r => setTimeout(r, 600)); const g2 = G; let n = 0; while (g2.tick < g.tick && !g2.over && n++ < 30 * 300) Sim.step(g2);
      out[fac] = { log: rp.log.length, fns: rp.log.map(e => e.f).join(','), h1, h2: hash(g2), same: JSON.stringify(h1) === JSON.stringify(hash(g2)), ticks: [g.tick, g2.tick] };
    }
    return out; });
  console.log(JSON.stringify(r, null, 1)); console.log(errs.join('\n') || 'no errors'); await b.close(); })();
