const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); const errs = [];
  const mk = async () => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push('C ' + m.text()); }); await p.goto('file://' + require('path').resolve(__dirname, '../dist/matxinada.html') + ''); await p.waitForTimeout(1200); return p; };
  const A = await mk(), B = await mk();
  const offer = await A.evaluate(async () => { NET.gatherMs = 1500; const cfg = { mode: 'free', faction: 'rev', players: 2, net: { host: 'pol' }, diff: 'normal', startRes: 'medio', unitLimit: 1200, victory: 'presion', barrios: 'todos', seed: 4321, mapId: 'ficticio', timeLimit: 720 }; return await Net.host(cfg); });
  const ans = await B.evaluate(async (o) => { NET.gatherMs = 1500; return await Net.join(o); }, offer);
  await A.evaluate(async (a) => Net.accept(a), ans);
  await A.waitForTimeout(4000);
  const st = async p => p.evaluate(() => G && G.net ? { me: Net.st && Net.st.me, fac: G.cfg.faction, tick: G.tick, t: Math.round(G.t), hash: Net.hash(G), desync: Net.st && Net.st.desync } : 'no game');
  console.log('A', JSON.stringify(await st(A)), 'B', JSON.stringify(await st(B)), 'offerLen', offer.length);
  // órdenes en los dos lados
  await A.evaluate(() => { const g = groupsOf(G, 'pol')[0]; Orders.issue(G, [g], { t: 'move', x: g.x + 120, y: g.y }, false); Sim.recruit(G, 'pol', 'agentes'); });
  await B.evaluate(() => { const g = groupsOf(G, 'rev').find(q => q.type === 'manif'); Orders.issue(G, [g], { t: 'move', x: g.x - 80, y: g.y + 40 }, false); const s = groupsOf(G, 'rev').filter(q => q.type === 'manif'); s.forEach(q => q.asmCD = 0); Asamblea.propose(G, s, 'marcha', s[0].x + 60, s[0].y); });
  await A.waitForTimeout(8000);
  console.log('A', JSON.stringify(await st(A)), 'B', JSON.stringify(await st(B)));
  // pausa de uno: el otro espera
  await A.evaluate(() => { G.paused = true; }); await A.waitForTimeout(2000); const b1 = await st(B); await A.waitForTimeout(1500); const b2 = await st(B); console.log('paused: B tick', b1.tick, b2.tick, await B.evaluate(() => Net.wait));
  await A.evaluate(() => { G.paused = false; }); await A.waitForTimeout(3000);
  // misma situación exacta en un tick común
  const fa = await A.evaluate(() => { G.paused = true; return null; }); await A.waitForTimeout(1500);
  console.log('A', JSON.stringify(await st(A)), 'B', JSON.stringify(await st(B)));
  console.log(errs.slice(0, 10).join('\n') || 'no errors'); await b.close(); })();
