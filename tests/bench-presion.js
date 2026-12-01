const { chromium } = require('playwright');
(async () => { const file = require('path').resolve(__dirname, '../dist/matxinada.html'), n = +process.argv[2] || 6, lim = +process.argv[3] || 0, cx = process.argv[4] || undefined;
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(0,3).join('|')));
  await p.goto('file://' + file); await p.waitForTimeout(1200);
  const r = await p.evaluate(([n, lim, cx]) => { const rows = []; const o = { diff: 'normal', mapId: 'ficticio', timeLimit: 720, seed0: 1000, victory: 'presion', cplx: cx, presLimit: lim || undefined };
    for (let k = 0; k < n; k++) { const g = Bench.start(o, k); if (lim) g.cfg.presLimit = lim; const tr = []; let last = 0; while (!Bench.advance(g, 300)) { if (g.t - last >= 120) { last = g.t; tr.push(Math.round(g.press.pres) + '/' + Math.round(g.press.norm) + '(' + Mass.people(g, 'rev') + ',' + Math.round(g.opinion) + ')'); } }
      rows.push([(g.over||{}).winner, Math.round(g.t / 60), (g.over||{}).why, tr.join(' ')].join(' | ')); } return rows; }, [n, lim, cx]);
  console.log(r.join('\n')); console.log(errs.join('\n') || 'no errors'); await b.close(); })();
