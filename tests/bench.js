const { chromium } = require('playwright');
(async () => { const file = process.argv[2] || require('path').resolve(__dirname, '../dist/matxinada.html'), n = +process.argv[3] || 6;
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(0,3).join('|')));
  await p.goto('file://' + file); await p.waitForTimeout(1200);
  const r = await p.evaluate((n) => { const rows = []; const o = { diff: 'normal', mapId: 'ficticio', timeLimit: 720, seed0: 1000 };
    for (let k = 0; k < n; k++) { const g = Bench.start(o, k); while (!Bench.advance(g, 300)); rows.push(Bench.stats(g)); } return { s: Bench.summary(rows), rows: rows.map(r => [r.ganador, r.min, r.desalojo, r.secRev + '/' + r.secPol, r.grRevPerdidos, r.grPolPerdidos].join(' ')) }; }, n);
  console.log(JSON.stringify(r, null, 1)); console.log(errs.join('\n') || 'no errors'); await b.close(); })();
