const { chromium } = require('playwright');
(async () => {
  const file = process.argv[2] || require('path').resolve(__dirname, '../dist/matxinada.html');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n').slice(0,3).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + file); await p.waitForTimeout(1500);
  const extra = process.argv[3] || '';
  const r = await p.evaluate(async (extra) => {
    const out = {};
    const run = (cfg, secs) => { Game.start(cfg); return new Promise(res => setTimeout(() => { try { G.paused = false; for (let i = 0; i < secs * 30 && !G.over; i++) Sim.step(G); UI.update(0.2); R.frame(G, 0); R.drawMini(G); res({ t: G.t, over: G.over && G.over.why, groups: G.groups.length }); } catch (e) { res({ err: e.message + ' ' + e.stack.split('\n').slice(0,4).join(' | ') }); } }, 400)); };
    out.free = await run({ mode: 'free', faction: 'rev', diff: 'normal', startRes: 'medio', unitLimit: 500, victory: 'territorio', barrios: 'progresivo', seed: 123, mapId: 'ficticio', timeLimit: 720 }, 600);
    out.freePol = await run({ mode: 'free', faction: 'pol', diff: 'dificil', startRes: 'medio', unitLimit: 500, victory: 'territorio', barrios: 'progresivo', seed: 7, mapId: 'ficticio', timeLimit: 720 }, 300);
    for (const m of ['tut','r1','r5','p4','p5','h1','h3']) out[m] = await run({ mode: 'campaign', mission: m, faction: MISSIONS[m].fac, diff: 'normal', seed: 1000, mapId: 'ficticio', unitLimit: 500, barrios: 'progresivo', startRes: 'medio', victory: 'mision' }, 120);
    if (extra) { try { out.extra = await (new Function('run', 'return (async()=>{' + extra + '})()'))(run); } catch (e) { out.extra = 'ERR ' + e.message + ' ' + e.stack; } }
    return out;
  }, extra);
  console.log(JSON.stringify(r, null, 1)); console.log(errs.slice(0, 15).join('\n') || 'no errors');
  await b.close();
})();
