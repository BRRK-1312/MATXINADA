// =====================================================================
// BANCO DE PRUEBAS — partidas IA contra IA para medir el equilibrio
// =====================================================================
const Bench = {
  cfgFor(o, k) { return { mode: 'free', faction: 'rev', diff: o.diff || 'normal', startRes: o.startRes || 'medio', unitLimit: 1200, victory: o.victory || 'presion', barrios: 'progresivo', seed: ((o.seed0 || 1000) + k * 7919) >>> 0, mapId: o.mapId || 'ficticio', timeLimit: o.timeLimit || 720, presLimit: o.presLimit, cplx: o.cplx, bench: true }; },
  start(o, k) { const prev = G; let g; try { g = createGame(Bench.cfgFor(o, k), MapLib.getVM(o.mapId || 'ficticio')); } finally { G = prev; }
    for (const f of ['rev', 'pol']) g.fac[f].ai = true; g.cfg.faction = 'rev'; g._bench = { ms: 0, steps: 0, desalT: null }; return g; },
  // avanza n pasos; devuelve true al terminar
  advance(g, n) { const prev = G; G = g; try { const t0 = performance.now(); for (let i = 0; i < n && !g.over; i++) { Sim.step(g); g.paused = false; if (g.phase && g.phase.k === 'desal' && g._bench.desalT == null) g._bench.desalT = g.t; } g._bench.ms += performance.now() - t0; g._bench.steps += n; } finally { G = prev; }
    return !!g.over || g.t >= (g.cfg.victory === 'presion' ? Press.limit(g) : g.cfg.timeLimit || 720) + 5; },
  stats(g) { const P = g.phase || {}, S = P.target != null ? g.sectors[P.target] : null;
    return { seed: g.cfg.seed, diff: g.cfg.diff, map: g.cfg.mapId, ganador: g.over ? g.over.winner : '—', motivo: g.over ? g.over.why : 'sin decidir', min: +(g.t / 60).toFixed(1),
      desalojo: P.result || (P.target != null ? 'en curso' : 'no hubo'), desalojoMin: g._bench.desalT != null ? +(g._bench.desalT / 60).toFixed(1) : '', sectorDesalojo: S ? S.name : '',
      ventaja: g.over ? g.over.winner : (sectorScore(g, 'rev') > sectorScore(g, 'pol') ? 'rev' : sectorScore(g, 'pol') > sectorScore(g, 'rev') ? 'pol' : '='), secRev: sectorsOwned(g, 'rev'), secPol: sectorsOwned(g, 'pol'), grRevPerdidos: g.fac.rev.stats.groupsLost, grPolPerdidos: g.fac.pol.stats.groupsLost,
      primerGolpe: P.first || '', lluvia: g.weather && g.weather.rain ? 'sí' : 'no', msPaso: +(g._bench.ms / Math.max(1, g._bench.steps)).toFixed(2) }; },
  summary(rows) { const n = rows.length || 1, c = (f) => rows.filter(f).length, pc = v => Math.round(v / n * 100) + '%';
    const dz = rows.filter(r => r.desalojo === 'pol' || r.desalojo === 'rev');
    return { n: rows.length, revGana: pc(c(r => r.ganador === 'rev')), polGana: pc(c(r => r.ganador === 'pol')), sinDecidir: pc(c(r => r.ganador === '—')), ventajaRev: pc(c(r => r.ventaja === 'rev')),
      desalojos: dz.length, desalojoPol: dz.length ? Math.round(dz.filter(r => r.desalojo === 'pol').length / dz.length * 100) + '%' : '—', desalojoRev: dz.length ? Math.round(dz.filter(r => r.desalojo === 'rev').length / dz.length * 100) + '%' : '—',
      primerGolpePol: pc(c(r => r.primerGolpe === 'pol')), minMedio: +(rows.reduce((a, r) => a + r.min, 0) / n).toFixed(1), msPaso: +(rows.reduce((a, r) => a + r.msPaso, 0) / n).toFixed(2) }; },
  csv(rows) { if (!rows.length) return ''; const k = Object.keys(rows[0]); return [k.join(';'), ...rows.map(r => k.map(x => String(r[x]).replace(/;/g, ',')).join(';'))].join('\n'); },
  menu() {
    const maps = MapLib.list();
    Menus.modal(`<h2>Banco de pruebas</h2><p class="dim">La IA juega contra sí misma en modo libre, sin dibujar nada, tantas partidas como pidas. Sirve para ver si el juego está equilibrado: quién gana, cómo acaban los desalojos y cuánto dura cada partida. Cada partida tarda unos segundos.</p>
      <div class="frow"><span>Partidas</span><select id="bN"><option>5</option><option selected>10</option><option>20</option><option>50</option></select></div>
      <div class="frow"><span>Dificultad</span><select id="bD">${Object.keys(DIFFICULTY).map(k => `<option value="${k}"${k === 'normal' ? ' selected' : ''}>${DIFFICULTY[k].name}</option>`).join('')}</select></div>
      <div class="frow"><span>Mapa</span><select id="bM">${maps.map(m => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('')}</select></div>
      <div class="frow"><span>Duración</span><select id="bT"><option value="600">10 min</option><option value="720" selected>12 min</option><option value="900">15 min</option></select></div>
      <div class="frow"><span>Semilla inicial</span><input id="bS" type="number" value="1000" style="width:90px"></div>
      <div id="bOut" class="tlev" style="max-height:260px"></div>`,
      [['Empezar', () => Bench.runUI()], ['Exportar CSV', () => Bench.download()], ['Cerrar', () => { Bench.stop = true; Menus.closeModal(); }]]);
    $('modal').querySelector('.box').classList.add('wide');
  },
  runUI() { if (Bench.busy) return; const o = { n: +$('bN').value, diff: $('bD').value, mapId: $('bM').value, timeLimit: +$('bT').value, seed0: +$('bS').value | 0 };
    Bench.rows = []; Bench.stop = false; Bench.busy = true; let k = 0, g = null; const out = $('bOut');
    const draw = (msg) => { const S = Bench.summary(Bench.rows);
      out.innerHTML = `<div><b>${escapeHtml(msg)}</b></div>` + (Bench.rows.length ? `<div>Gana la revuelta <b>${S.revGana}</b> · la policía <b>${S.polGana}</b> · sin decidir ${S.sinDecidir} · con ventaja territorial al final, la revuelta ${S.ventajaRev}</div><div>Desalojos: ${S.desalojos} · los gana la policía <b>${S.desalojoPol}</b>, resiste la revuelta <b>${S.desalojoRev}</b></div><div>Primer golpe de la policía: ${S.primerGolpePol} · duración media ${S.minMedio} min · ${S.msPaso} ms por paso</div>` : '') +
        Bench.rows.slice().reverse().map(r => `<div class="${r.ganador === 'rev' ? 'r' : r.ganador === 'pol' ? 'p' : 'n'}">#${r.seed} · ${r.ganador === 'rev' ? 'Revuelta' : r.ganador === 'pol' ? 'Policía' : 'Sin decidir'} (${r.min} min) · desalojo: ${r.desalojo === 'pol' ? 'desalojada' : r.desalojo === 'rev' ? 'resiste' : r.desalojo} · sectores ${r.secRev}/${r.secPol}</div>`).join(''); };
    const tick = () => { if (Bench.stop || !$('bOut')) { Bench.busy = false; return; }
      if (!g) { if (k >= o.n) { Bench.busy = false; draw('Terminado: ' + Bench.rows.length + ' partidas'); return; } g = Bench.start(o, k); }
      const t0 = performance.now(); let done = false; while (performance.now() - t0 < 40 && !(done = Bench.advance(g, 30)));
      if (done) { Bench.rows.push(Bench.stats(g)); g = null; k++; }
      else draw('Partida ' + (k + 1) + '/' + o.n + ' · minuto ' + Math.floor(g.t / 60));
      if (done) draw('Partida ' + Math.min(k + 1, o.n) + '/' + o.n);
      setTimeout(tick, 0); };
    draw('Preparando…'); setTimeout(tick, 0); },
  download() { if (!Bench.rows || !Bench.rows.length) { UI.flash ? UI.flash('Primero lanza unas partidas') : 0; return; } const b = new Blob([Bench.csv(Bench.rows)], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'matxinada_banco.csv'; a.click(); },
};

