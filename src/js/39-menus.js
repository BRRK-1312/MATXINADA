// =====================================================================
// MENÚS
// =====================================================================
const Menus = {
  capture: null,
  show(h) { const el = $('menu'); el.hidden = false; el.innerHTML = h; return el; },
  modal(h, buttons, noClose) {
    const el = $('modal'); el.hidden = false; el.innerHTML = `<div class="box">${h}<div class="mbtns"></div></div>`;
    const bb = el.querySelector('.mbtns'); for (const [label, fn] of buttons || []) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; bb.appendChild(b); }
    el.noClose = !!noClose;
  },
  closeModal() { const el = $('modal'); if (el.noClose && G && G.over) return; el.hidden = true; el.innerHTML = ''; },
  alert(msg) { Menus.modal('<p>' + escapeHtml(msg) + '</p>', [['Aceptar', () => { $('modal').noClose = false; Menus.closeModal(); }]]); },
  loading(msg) { Menus.modal('<p class="loading">' + escapeHtml(msg) + '</p>', []); },
  header(t) { return `<div class="mhead"><button class="back" data-go="main">◀ Volver</button><h2>${t}</h2></div>`; },
  wire(el) { el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => Menus[b.dataset.go]()); },
  main() {
    $('hsCover').hidden = true; if (!G || !G.demo) Demo.start();
    const mid = MapLib.selected(); const vm = MapLib.getVM(mid);
    const el = Menus.show(`<div class="title"><h1><img class="logo" src="${LOGO_PNG}" alt="MATXINADA!"></h1><p>Estrategia urbana en tiempo real con pausa táctica</p></div>
      <div class="mainbtns"><button data-go="campaign">Campaña</button><button data-go="quick">Partida rápida</button><button data-go="free">Modo libre</button><button data-go="cityCamp">Campaña de ciudad</button><button data-go="modes">Más modos</button><button data-go="city">Seleccionar ciudad</button><button data-go="help">Instrucciones · Argibideak</button><button data-go="loadMenu">Cargar partida</button><button data-go="lab">Laboratorio</button><button data-go="settings">Ajustes</button><button data-go="credits">Créditos</button></div>
      <div class="flyer mposter" aria-hidden="true"><span class="tape t1"></span><span class="tape t2"></span><div class="fk">DEIALDIA · CONVOCATORIA</div><div class="ptitle">KALERA!</div><div class="ptitle2">¡A LA CALLE!</div><div class="pd">${escapeHtml(Paper.date())} · 18:00</div><div class="pp">${escapeHtml(vm.name.replace(/ \(.*\)$/, ''))}</div><div class="ff">Auzo-batzarrak · Asambleas de barrio</div></div>
      <div class="mapinfo">Mapa seleccionado: <b>${escapeHtml(vm.name)}</b><br><span class="dim">${escapeHtml(vm.attribution)}</span>${vm.source === 'ficticio' ? '<br><span class="warn">El escenario incluido es ficticio. Para jugar en Vitoria-Gasteiz real, ve a «Seleccionar ciudad» y descárgalo de OpenStreetMap (requiere conexión una sola vez; después queda guardado).</span>' : ''}</div>`);
    Menus.wire(el);
  },
  bench() { Bench.menu(); },
  lab() { const el = Menus.show(Menus.header('Laboratorio') + `<div class="mis"><b>Escenarios propios</b><span>Crea tus propias situaciones con el editor: grupos, barricadas, sectores y condición de victoria. Se pueden compartir.</span><div class="row"><button data-go="scenarios">Abrir</button></div></div>
      <div class="mis"><b>Banco de pruebas</b><span>La IA juega contra sí misma sin dibujar, tantas partidas como pidas, para ver si el juego está equilibrado.</span><div class="row"><button data-go="bench">Abrir</button></div></div>`); Menus.wire(el); },
  scenarios() { Scenario.menu(); },
  campaign() {
    const p = Campaign.progress(); const diff = Store.get('campDiff', 'normal');
    const col = f => Object.keys(MISSIONS).filter(k => (MISSIONS[k].chain || MISSIONS[k].fac) === f && k !== 'tut').sort((a, b) => MISSIONS[a].order - MISSIONS[b].order).map(k => { const M = MISSIONS[k], u = Campaign.unlocked(k), d = p.done.includes(k);
      return `<button class="mis${u ? '' : ' dis'}" data-mis="${k}" ${u ? '' : 'disabled'}><b>${d ? '✔ ' : u ? '' : '🔒 '}${M.title}</b><span>${M.intro}</span></button>`; }).join('');
    const el = Menus.show(Menus.header('Campaña') + `<div class="row"><label>Dificultad de la IA <select id="cdiff">${Object.entries(DIFFICULTY).map(([k, v]) => `<option value="${k}" ${k === diff ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label>
      <span class="dim" id="cdiffd">${DIFFICULTY[diff].desc}</span></div><div class="row dim">Mapa: ${escapeHtml(MapLib.getVM(MapLib.selected()).name)} (cámbialo en «Seleccionar ciudad»)</div>
      <button class="mis" data-mis="pj"><b>${p.done.includes('pj') ? '✔ ' : '★ '}${MISSIONS.pj.title}</b><span>${MISSIONS.pj.intro}</span></button>
      <button class="mis" data-mis="tut"><b>${p.done.includes('tut') ? '✔ ' : ''}${MISSIONS.tut.title}</b><span>${MISSIONS.tut.intro}</span></button>
      <h3 style="color:#7dffb0">Escuela · lecciones cortas</h3><div class="cols"><div>${col('e').split('</button>').slice(0, 4).join('</button>')}</button></div><div>${col('e').split('</button>').slice(4, 7).join('</button>')}</button></div></div>
      <div class="cols"><div><h3 style="color:${FACTIONS.rev.color}">Revuelta</h3>${col('rev')}</div><div><h3 style="color:${FACTIONS.pol.color}">Policía</h3>${col('pol')}</div></div><h3 style="color:var(--warn)">Relato · La jornada</h3><div class="cols"><div>${col('h').split('</button>').slice(0, 2).join('</button>')}</button></div><div>${col('h').split('</button>').slice(2, 4).join('</button>')}</button></div></div>`);
    Menus.wire(el); $('cdiff').onchange = e => { Store.set('campDiff', e.target.value); $('cdiffd').textContent = DIFFICULTY[e.target.value].desc; };
    el.querySelectorAll('[data-mis]').forEach(b => b.onclick = () => Menus.briefing(b.dataset.mis));
  },
  briefing(id) {
    const M = MISSIONS[id];
    // revuelta: pasquín fotocopiado · policía: orden de servicio mecanografiada
    const doc = M.fac === 'rev'
      ? `<div class="flyer"><span class="tape t1"></span><span class="tape t2"></span><div class="fk">CONVOCATORIA · DEIALDIA</div><h2>${M.title}</h2><p>${M.intro}</p><div class="ff">Juegas con: <b>${FACTIONS[M.fac].name}</b> · ¡Difunde!</div></div>`
      : `<div class="sorder"><div class="oh"><span>Jefatura de Seguridad Ciudadana</span><span>Orden de servicio Nº ${100 + M.order * 37}/26</span></div><div class="orow"><b>Asunto:</b> <span>${M.title}</span></div><div class="orow"><b>Instrucciones:</b></div><p>${M.intro}</p><div class="osig"><span>Juegas con: ${FACTIONS[M.fac].name}</span><span>El comisario jefe</span></div><div class="ostamp">CONFIDENCIAL</div></div>`;
    Menus.modal(doc, [
      ['Comenzar', () => { $('modal').noClose = false; Menus.closeModal(); Game.start({ mode: 'campaign', mission: id, faction: M.fac, diff: id === 'tut' ? 'facil' : Store.get('campDiff', 'normal'), seed: 1000 + M.order * 17 + (M.fac === 'pol' ? 500 : 0), mapId: MapLib.selected(), unitLimit: 1200, barrios: 'progresivo', startRes: 'medio', victory: 'mision' }); }],
      ['Cancelar', () => { $('modal').noClose = false; Menus.closeModal(); if (G && G.over) Game.quit(); }]]);
    $('modal').querySelector('.box').classList.add('docbox');
  },
  cityCamp() { if (!G || !G.demo) Demo.start(); const s = CityCamp.get();
    if (!s) { const el = Menus.show(Menus.header('Campaña de ciudad') + `<p class="helptxt">Una campaña de varios días por los barrios de la ciudad. Cada día eliges un barrio vecino de uno tuyo y lo juegas (12 minutos en el mapa seleccionado). Quien gana se queda el barrio. La opinión pública, parte del material sobrante y hasta dos grupos veteranos pasan al día siguiente; el rival llega cada día con más recursos. Si la opinión se vuelve en tu contra, además pierdes un barrio de la frontera. Gana quien controle ${CC.win} de los 7 barrios (o más barrios al cabo de ${CC.days} días).</p>
      <div class="form"><label>Bando <select id="ccF"><option value="rev">Revuelta</option><option value="pol">Policía</option></select></label><label>Dificultad <select id="ccD">${Object.entries(DIFFICULTY).map(([k, v]) => `<option value="${k}"${k === 'normal' ? ' selected' : ''}>${v.name}</option>`).join('')}</select></label><button id="ccGo" class="big">Empezar la campaña</button></div>`);
      Menus.wire(el); $('ccGo').onclick = () => { CityCamp.create($('ccF').value, $('ccD').value); Menus.cityCamp(); }; return; }
    const P = s.fac, E = enemyOf(P);
    const el = Menus.show(Menus.header('Campaña de ciudad') + `<p>Juegas con <b style="color:${FACTIONS[P].color}">${FACTIONS[P].name}</b> · día ${Math.min(s.day, CC.days)} de ${CC.days} · barrios: tuyos ${CityCamp.count(s, P)}, del rival ${CityCamp.count(s, E)} (gana quien llegue a ${CC.win}) · opinión ${s.op} · material guardado ${s.mat} · veteranos ${s.vets}</p>
      ${s.done ? `<p class="${s.done === 'win' ? 'good' : 'neg'}"><b>${s.done === 'win' ? '¡Campaña ganada: la ciudad es tuya!' : 'Campaña perdida.'}</b></p>` : '<p class="dim">Elige un barrio resaltado (vecino de uno tuyo) para jugar el día.</p>'}
      ${Epi.camp(s)}${s.chars ? '<p class="dim">' + escapeHtml(CCDec.traitText(s)) + '</p>' : ''}${!s.done ? CCDec.html(s) : ''}${!s.done && s.pending && s.pending.length ? '<p class="warn">Decide antes de elegir barrio.</p>' : ''}
      ${CityCamp.map(s)}<h3>Diario</h3><div class="tlev" style="max-height:160px">${s.log.slice().reverse().map(l => `<div class="n">${escapeHtml(l)}</div>`).join('') || '<div class="dim">Aún no ha pasado nada.</div>'}</div>
      <div class="row"><button id="ccNew">Abandonar y empezar otra campaña</button></div>`);
    Menus.wire(el); el.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => CityCamp.start(+b.dataset.cc));
    el.querySelectorAll('[data-ccd]').forEach(b => b.onclick = () => { CCDec.choose(b.dataset.ccd, +b.dataset.cco); Menus.cityCamp(); });
    $('ccNew').onclick = () => { Store.del('cityCamp'); Menus.cityCamp(); }; },
  modes() { const rp = Store.get('lastReplay', null), best = Store.get('survBest', 0);
    const el = Menus.show(Menus.header('Más modos') + `<div class="mis"><b>Supervivencia · la acampada sin fin</b><span>Defiende una plaza día tras noche; cada noche llega más policía. Récord: ${best} noches.</span><div class="row"><button id="mSurv">Jugar</button></div></div>
      <div class="mis"><b>Reto diario</b><span>La misma partida rápida para todo el mundo hoy (${Quick.today()}).</span><div class="row"><button id="mDr">Con la revuelta</button><button id="mDp">Con la policía</button></div></div>
      <div class="mis"><b>En línea 1 contra 1 (beta)</b><span>Contra otra persona, cada una en su navegador: conexión directa con códigos para copiar y pegar.</span><div class="row"><button id="mNet">Jugar en línea</button></div></div>
      <div class="mis"><b>Espectador</b><span>La IA juega contra sí misma en el mapa seleccionado. Puedes mirarlo todo y acelerar con T (×1, ×2, ×4).</span><div class="row"><button id="mSp">Mirar una partida</button></div></div>
      <div class="mis"><b>Repeticiones</b><span>${rp ? 'Última partida grabada: ' + escapeHtml(rp.date.slice(0, 16).replace('T', ' ')) + ' · ' + fmtTime(rp.t) + (rp.over ? ' · ' + escapeHtml(rp.over.why) : '') : 'Todavía no hay ninguna partida grabada: cada partida se graba sola al terminar o al salir.'}</span>
      <div class="row">${rp ? '<button id="mRp">Ver la última</button><button id="mRd">Descargar</button>' + (RLink.can(rp) ? '<button id="mRl">Copiar enlace</button>' : '') : ''}<label class="filebtn">Abrir archivo de repetición… <input type="file" id="mRf" accept=".json" hidden></label></div><div id="mLog"></div></div>`);
    Menus.wire(el); $('mSurv').onclick = () => Survival.start(); $('mNet').onclick = () => Net.menu(); $('mDr').onclick = () => Quick.start('rev', Quick.today()); $('mDp').onclick = () => Quick.start('pol', Quick.today());
    $('mSp').onclick = () => Game.start({ mode: 'free', faction: 'rev', diff: 'normal', startRes: 'medio', unitLimit: 1200, victory: 'presion', barrios: 'progresivo', seed: (Math.random() * 1e6) | 0, mapId: MapLib.selected(), timeLimit: 720, spect: true });
    if (rp) { $('mRp').onclick = () => Rec.play(rp); $('mRd').onclick = () => Rec.download(rp); if ($('mRl')) $('mRl').onclick = () => RLink.copy(rp, t => { $('mLog').textContent = t; }); }
    $('mRf').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (o.format !== 'matxinada-replay') throw new Error('no es un archivo de repetición de MATXINADA'); Rec.play(o); } catch (err) { $('mLog').innerHTML = '<div class="neg">' + escapeHtml(err.message) + '</div>'; } }; },
  quick() { const best = Store.get('quickBest', { rev: 0, pol: 0 });
    Menus.modal(`<h2>Partida rápida</h2><p>12 minutos en el mapa seleccionado, con comisario, hora del día, clima y un evento al azar. Al acabar, una puntuación para comparar.</p><p class="dim">Récord: revuelta ${best.rev || 0} · policía ${best.pol || 0}</p>
      <h3>Reto diario · ${Quick.today()}</h3><p>Todo el mundo juega hoy la misma partida: misma ciudad ficticia, mismo comisario, misma hora, clima y evento. Mañana cambia.</p><p class="dim">Tu mejor puntuación de hoy: revuelta ${Quick.dailyBest().rev || 0} · policía ${Quick.dailyBest().pol || 0} (${Quick.dailyBest().tries || 0} intentos)</p>`,
      [['Jugar con la revuelta', () => { Menus.closeModal(); Quick.start('rev'); }], ['Jugar con la policía', () => { Menus.closeModal(); Quick.start('pol'); }], ['Reto diario: revuelta', () => { Menus.closeModal(); Quick.start('rev', Quick.today()); }], ['Reto diario: policía', () => { Menus.closeModal(); Quick.start('pol', Quick.today()); }], ['Volver', () => Menus.closeModal()]]); },
  free() {
    const last = Store.get('freeCfg', { faction: 'rev', diff: 'normal', startRes: 'medio', unitLimit: 1200, victory: 'presion', barrios: 'progresivo', seed: 12345, timeLimit: 720 });
    if (last.victory === 'presion' && last.presLimit === 720) last.victory = 'presion12'; else if (last.victory !== 'dispersion') last.victory = 'presion';
    const maps = MapLib.list(); const sel = MapLib.selected();
    const opt = (id, cur, list) => `<select id="${id}">${list.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    const el = Menus.show(Menus.header('Modo libre') + `<div class="form">
      <label>Mapa ${opt('fMap', sel, maps.map(m => [m.id, m.name]))}</label>
      <label>Facción ${opt('fFac', last.faction, [['rev', 'Revuelta'], ['pol', 'Policía']])}</label>
      <label>Dificultad ${opt('fDiff', last.diff, Object.entries(DIFFICULTY).map(([k, v]) => [k, v.name + ' — ' + v.desc]))}</label>
      <label>Recursos iniciales ${opt('fRes', last.startRes, [['bajo', 'Bajos'], ['medio', 'Medios'], ['alto', 'Altos']])}</label>
      <label>Límite de personajes (total) ${opt('fLim', last.unitLimit, [[600, '600 (equipos modestos)'], [1200, '1.200 (recomendado)'], [2400, '2.400 (multitud grande: equipos potentes)']])}</label>
      <label>Condición de victoria ${opt('fVic', last.victory, [['presion', 'Presión política (30 min)'], ['presion12', 'Presión política, partida corta (12 min)'], ['dispersion', 'Dispersión del rival']])}</label>
      <label>Barrios ${opt('fBar', last.barrios, [['progresivo', 'Progresivos (la revuelta los extiende)'], ['todos', 'Todos activos']])}</label>
      <label>Complejidad ${opt('fCx', last.cplx || 'completo', Object.entries(CPLX).map(([k, v]) => [k, v.name]))}</label><p class="dim" id="fCxD">${CPLX[last.cplx || 'completo'].desc}</p>
      <label>Jugadores ${opt('fPl', last.players == null ? 1 : last.players, [[1, '1 jugador contra la IA'], [0, 'Espectador: la IA contra sí misma'], [2, '2 jugadores en el mismo ordenador, por turnos']])}</label>
      <label>Simulación por ronda (2 jugadores) ${opt('fTurn', last.turnLen || 15, [[10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s']])}</label>
      <label>Semilla <span class="inl"><input id="fSeed" type="number" value="${last.seed}"><button id="fRnd" type="button">Aleatoria</button></span></label>
      <p class="dim">Con 2 jugadores, cada ronda tiene dos turnos de planificación en pausa (con una pantalla de relevo para no ver las órdenes del otro) y luego corre la simulación. La facción y la dificultad no se usan.</p>
      <p class="dim">La semilla determina sectores, accesos, mobiliario y decisiones aleatorias. La misma semilla y configuración reproducen la misma partida inicial.</p>
      <button id="fGo" class="big">Comenzar partida</button></div>`);
    Menus.wire(el);
    $('fRnd').onclick = () => $('fSeed').value = Math.floor(Math.random() * 1e6);
    $('fCx').onchange = () => $('fCxD').textContent = I18n.t(CPLX[$('fCx').value].desc);
    $('fGo').onclick = () => { const cfg = { mode: 'free', faction: $('fFac').value, diff: $('fDiff').value, startRes: $('fRes').value, unitLimit: +$('fLim').value, victory: $('fVic').value, barrios: $('fBar').value, seed: (+$('fSeed').value | 0) >>> 0, mapId: $('fMap').value, timeLimit: 720, players: +$('fPl').value, turnLen: +$('fTurn').value, cplx: $('fCx').value };
      if (cfg.victory === 'presion12') { cfg.victory = 'presion'; cfg.presLimit = 720; }
      if (cfg.players === 2) cfg.faction = 'rev'; if (cfg.players === 0) { cfg.spect = true; cfg.players = 1; }
      Store.set('freeCfg', cfg); MapLib.select(cfg.mapId); Game.start(cfg); };
  },
  city() {
    const maps = MapLib.list(); const sel = MapLib.selected();
    const st = Menus.cityState || (Menus.cityState = { lat: VITORIA_PRESET.lat, lon: VITORIA_PRESET.lon, w: VITORIA_PRESET.w, h: VITORIA_PRESET.h, name: VITORIA_PRESET.name, preview: null });
    const el = Menus.show(Menus.header('Seleccionar ciudad') + `<div class="cols"><div>
      <h3>Mapas disponibles</h3><div class="maplist">${maps.map(m => `<div class="mrow ${m.id === sel ? 'sel' : ''}"><button data-pick="${m.id}">${m.id === sel ? '● ' : ''}${escapeHtml(m.name)}</button><span class="dim">${m.date ? m.date + ' · ' : ''}${m.source === 'osm' ? 'OpenStreetMap' : m.source === 'ficticio' ? 'ficticio' : 'archivo'}</span><button data-ana="${m.id}" title="Analizar cuellos de botella">🔍</button>${m.builtin ? '' : `<button data-priv="${m.id}" title="Solares y patios sin cartografiar: cerrados (no se atraviesan) o abiertos">patios: ${m.priv ? 'cerrados' : 'abiertos'}</button><button data-exp="${m.id}" title="Exportar">⇩</button><button data-del="${m.id}" title="Borrar">✕</button>`}</div>`).join('')}</div>
      <h3>Importar archivo</h3><p class="dim">Acepta .osm (XML de OpenStreetMap), JSON de Overpass, GeoJSON o un mapa exportado de MATXINADA. Área máxima ${MAX_AREA_M.w} × ${MAX_AREA_M.h} m (se recorta al centro si es mayor).</p>
      <label class="filebtn">Elegir archivo cartográfico…<input type="file" id="cFile" accept=".osm,.xml,.json,.geojson" hidden></label>
      </div><div>
      <h3>Descargar de OpenStreetMap</h3>
      <div class="row"><button id="cVit">Preajuste: Vitoria-Gasteiz (Casco Viejo y Ensanche)</button></div>
      <div class="row"><input id="cQ" placeholder="Buscar ciudad o lugar (pulsa Buscar)"><button id="cSearch">Buscar</button></div><div id="cRes" class="results"></div>
      <div class="row">Centro <input id="cLat" type="number" step="0.0001" value="${st.lat}"> <input id="cLon" type="number" step="0.0001" value="${st.lon}"></div>
      <div class="row">Tamaño <input id="cW" type="number" min="150" max="${MAX_AREA_M.w}" step="10" value="${st.w}"> × <input id="cH" type="number" min="150" max="${MAX_AREA_M.h}" step="10" value="${st.h}"> m <span class="dim">(máx. ${MAX_AREA_M.w} × ${MAX_AREA_M.h} m: límite para mantener la partida fluida)</span></div>
      <div class="row">Nombre <input id="cName" value="${escapeHtml(st.name)}"></div>
      <canvas id="cPrev" width="360" height="280"></canvas>
      <div class="row"><button id="cPreview">Vista previa de calles</button><button id="cGo" class="big">Descargar y generar escenario</button></div>
      <div id="cLog" class="log"></div>
      <p class="dim">Servicios: Nominatim (búsqueda, máx. 1 petición/s, sin autocompletado) y Overpass API (datos). Se usan solo al pulsar los botones y las respuestas se guardan en caché local. Datos © colaboradores de OpenStreetMap, licencia ODbL. Arrastra el rectángulo de la vista previa para mover el área.</p>
      </div></div>`);
    Menus.wire(el);
    const log = (m, cls) => { const el = $('cLog'); if (el) el.innerHTML = `<div class="${cls || ''}">${escapeHtml(m)}</div>`; }; // el menú puede haberse cerrado mientras se descargaba
    const readSt = () => { st.lat = clamp(+$('cLat').value, -85, 85); st.lon = clamp(+$('cLon').value, -180, 180); st.w = clamp(+$('cW').value || 640, 150, MAX_AREA_M.w); st.h = clamp(+$('cH').value || 480, 150, MAX_AREA_M.h); st.name = $('cName').value.trim() || 'Zona importada'; $('cW').value = st.w; $('cH').value = st.h; };
    const draw = () => Menus.drawPreview(st);
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { MapLib.select(b.dataset.pick); Menus.city(); });
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { MapLib.remove(b.dataset.del); Menus.city(); });
    el.querySelectorAll('[data-exp]').forEach(b => b.onclick = () => MapLib.exportMap(b.dataset.exp));
    el.querySelectorAll('[data-priv]').forEach(b => b.onclick = () => { const m = MapLib.list().find(q => q.id === b.dataset.priv); MapLib.setPriv(b.dataset.priv, !(m && m.priv)); Menus.city(); });
    el.querySelectorAll('[data-ana]').forEach(b => b.onclick = () => { const m = MapLib.list().find(q => q.id === b.dataset.ana); MapAnalysis.run(b.dataset.ana, t => log(t), r => MapAnalysis.show(r, m ? m.name : '')); });
    $('cVit').onclick = () => { Object.assign(st, { lat: VITORIA_PRESET.lat, lon: VITORIA_PRESET.lon, w: VITORIA_PRESET.w, h: VITORIA_PRESET.h, name: VITORIA_PRESET.name }); Menus.city(); };
    ['cLat', 'cLon', 'cW', 'cH'].forEach(id => $(id).onchange = () => { readSt(); draw(); });
    $('cSearch').onclick = async () => { try { log('Buscando…'); const r = await OSMNet.search($('cQ').value); log(r.length + ' resultados'); if (!$('cRes')) return; $('cRes').innerHTML = r.map((x, i) => `<button data-r="${i}">${escapeHtml(x.name)}</button>`).join('');
      $('cRes').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const x = r[+b.dataset.r]; st.lat = +x.lat.toFixed(5); st.lon = +x.lon.toFixed(5); st.name = x.name.split(',').slice(0, 2).join(','); st.preview = null; Menus.city(); }); } catch (e) { log(e.message, 'neg'); } };
    $('cPreview').onclick = async () => { readSt(); try { log('Descargando vista previa…'); st.preview = await OSMNet.preview(st.lat, st.lon); log('Vista previa lista: ' + st.preview.lines.length + ' calles'); if ($('cLog')) draw(); } catch (e) { log(e.message, 'neg'); } };
    $('cGo').onclick = async () => { readSt(); try { log('Descargando datos de OpenStreetMap… (puede tardar hasta un minuto)');
      const b = await OSMNet.area(st.lat, st.lon, st.w, st.h, st.name);
      log('Procesando ' + b.counts.b + ' edificios y ' + b.counts.r + ' vías…');
      const md = prepareMap(b.vmap); let walk = 0; for (let i = 0; i < md.W * md.H; i++) if (walkTerr(md.terr[i]) && !md.closed[i]) walk++;
      if (walk < 2000) throw new Error('La zona tiene muy poco espacio transitable para jugar');
      const id = MapLib.add(b.vmap); MapLib.select(id); if (!$('cLog')) return; Menus.city(); $('cLog').innerHTML = '<div class="good">Escenario generado y guardado para jugar sin conexión: ' + escapeHtml(b.vmap.name) + '</div>'; }
      catch (e) { log(e.message, 'neg'); } };
    $('cFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { log('Leyendo ' + f.name + '…'); if (f.size > 40e6) throw new Error('Archivo demasiado grande (máx. 40 MB)');
      const b = await importMapFile(f); const md = prepareMap(b.vmap); let walk = 0; for (let i = 0; i < md.W * md.H; i++) if (walkTerr(md.terr[i]) && !md.closed[i]) walk++;
      if (walk < 2000) throw new Error('La zona tiene muy poco espacio transitable para jugar');
      const id = MapLib.add(b.vmap); MapLib.select(id); if (!$('cLog')) return; Menus.city(); $('cLog').innerHTML = '<div class="good">Importado: ' + escapeHtml(b.vmap.name) + (b.cropped ? ' (recortado al área máxima)' : '') + '</div>'; }
      catch (err) { log('Error al importar: ' + err.message, 'neg'); } };
    // arrastre del rectángulo en la vista previa
    const cv = $('cPrev'); let dragging = null;
    cv.onmousedown = e => { dragging = { x: e.offsetX, y: e.offsetY, lat: st.lat, lon: st.lon }; };
    cv.onmousemove = e => { if (!dragging) return; const k = mPerDeg(st.lat); const mpp = 1800 / cv.width; st.lon = +(dragging.lon + (e.offsetX - dragging.x) * mpp / k.lon).toFixed(5); st.lat = +(dragging.lat - (e.offsetY - dragging.y) * mpp / k.lat).toFixed(5); $('cLat').value = st.lat; $('cLon').value = st.lon; draw(); };
    window.addEventListener('mouseup', () => dragging = null);
    draw();
  },
  drawPreview(st) {
    const cv = $('cPrev'); if (!cv) return; const x = cv.getContext('2d'); x.fillStyle = '#1c1a22'; x.fillRect(0, 0, cv.width, cv.height);
    const k = mPerDeg(st.lat); const mpp = 1800 / cv.width; const cx = cv.width / 2, cy = cv.height / 2;
    const P = st.preview; const lat0 = P ? (P.b.s + P.b.n) / 2 : st.lat, lon0 = P ? (P.b.w + P.b.e) / 2 : st.lon;
    if (P) for (const L of P.lines) { x.strokeStyle = L.c ? '#c8c0a8' : '#6a6676'; x.lineWidth = L.c ? 2 : 1; x.beginPath(); for (let i = 0; i < L.p.length; i += 2) { const X = cx + (L.p[i + 1] - lon0) * k.lon / mpp, Y = cy - (L.p[i] - lat0) * k.lat / mpp; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    else { x.fillStyle = '#6a6676'; x.font = '12px monospace'; x.fillText('Sin vista previa: pulsa «Vista previa de calles»', 20, 20); }
    const rx = cx + (st.lon - lon0) * k.lon / mpp, ry = cy - (st.lat - lat0) * k.lat / mpp; const w = st.w / mpp, h = st.h / mpp;
    x.strokeStyle = '#e0457b'; x.lineWidth = 2; x.strokeRect(Math.round(rx - w / 2), Math.round(ry - h / 2), Math.round(w), Math.round(h));
    x.fillStyle = '#e0457b'; x.font = '11px monospace'; x.fillText(st.w + ' × ' + st.h + ' m', Math.round(rx - w / 2), Math.round(ry - h / 2) - 4);
  },
  loadMenu() {
    const rows = ['auto', 1, 2, 3].map(s => { const i = Saves.slotInfo(s); return `<div class="mrow"><button data-load="${s}" ${i ? '' : 'disabled'}>${s === 'auto' ? 'Autoguardado' : 'Ranura ' + s}</button><span class="dim">${i ? escapeHtml(i.mode + ' · ' + i.fac + ' · ' + fmtTime(i.t) + ' · ' + (i.map || '') + ' · ' + i.date.slice(0, 16).replace('T', ' ')) : 'vacía'}</span></div>`; }).join('');
    const el = Menus.show(Menus.header('Cargar partida') + `<div class="maplist">${rows}</div><h3>Desde archivo</h3><label class="filebtn">Elegir archivo de guardado…<input type="file" id="lFile" accept=".json" hidden></label><div id="lLog" class="log"></div>`);
    Menus.wire(el);
    el.querySelectorAll('[data-load]').forEach(b => b.onclick = () => Menus.doLoad(Store.get('save.' + b.dataset.load, null)));
    $('lFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); Menus.doLoad(o); } catch (err) { $('lLog').innerHTML = '<div class="neg">' + escapeHtml(err.message) + '</div>'; } };
  },
  doLoad(o) {
    try { Menus.loading('Cargando partida…'); Saves.load(o); Game.enter(); Sim.note(G, 'Partida cargada (en pausa)', 'good'); }
    catch (e) { console.error(e); $('modal').hidden = true; G = null; if ($('lLog')) $('lLog').innerHTML = '<div class="neg">' + escapeHtml(e.message) + '</div>'; else Menus.alert(e.message); }
  },
  settings() {
    const v = Settings.v; const chk = (k, l) => `<label class="chk"><input type="checkbox" data-set="${k}" ${v[k] ? 'checked' : ''}> ${l}</label>`;
    const el = Menus.show(Menus.header('Ajustes') + `<div class="cols"><div>
      ${chk('lowFx', 'Reducir efectos (menos partículas, humo y fuego)')}${chk('cb', 'Modo daltonismo (moral en azul, amarillo y naranja; avisos con símbolos)')}${chk('calmCam', 'Reducir movimiento de cámara (sin desplazamiento por bordes)')}${chk('btnText', 'Botones de órdenes con texto (además del icono)')}${chk('director', 'Cámara de director en espectador y repeticiones')}${chk('moments', 'Momentos destacados (un instante de cámara lenta en lo importante)')}${chk('music', 'Música de tensión (por capas, según cómo vaya la jornada)')}${chk('edge', 'Mover la cámara al llevar el ratón al borde')}
      ${chk('fog', 'Mostrar zonas fuera de la vista de tu facción')}${chk('sectors', 'Mostrar color y bordes de sectores')}${chk('labels', 'Etiquetas de todos los grupos')}${chk('fps', 'Panel de rendimiento (FPS y entidades) · F3')}
      ${chk('autoPause', 'Pausa automática ante avisos importantes (te atacan, un grupo está a punto de dispersarse, pierdes un sector)')}${chk('tips', 'Consejos las primeras veces que pasa algo')}${chk('areas', 'Mostrar el área que ocupa cada grupo')}${chk('mute', 'Silenciar el sonido · M')}
      <label>Idioma · Hizkuntza <select id="sLang" data-noi18n><option value="es"${v.lang !== 'eu' ? ' selected' : ''}>Castellano</option><option value="eu"${v.lang === 'eu' ? ' selected' : ''}>Euskara</option></select></label>
      <label>Volumen general <input type="range" id="sVol" min="0" max="100" value="${Math.round((v.vol != null ? v.vol : 0.6) * 100)}"></label>
      <label>· Efectos (golpes, cristales, sirenas) <input type="range" id="sVolS" min="0" max="100" value="${Math.round((v.volSfx != null ? v.volSfx : 1) * 100)}"></label>
      <label>· Ambiente (consignas, batukada, lluvia, dron) <input type="range" id="sVolA" min="0" max="100" value="${Math.round((v.volAmb != null ? v.volAmb : 1) * 100)}"></label>
      <label>· Interfaz (clics y avisos) <input type="range" id="sVolU" min="0" max="100" value="${Math.round((v.volUi != null ? v.volUi : 1) * 100)}"></label>
      <label>Tamaño de la interfaz <select id="sScale">${[0.8, 0.9, 1, 1.15, 1.3, 1.5].map(z => `<option value="${z}"${z === (v.uiScale || 1) ? ' selected' : ''}>${Math.round(z * 100)} %</option>`).join('')}</select></label>
      <label>Controles táctiles <select id="sTouch">${[['auto', 'Automático (si la pantalla es táctil)'], ['on', 'Siempre'], ['off', 'Nunca']].map(([k, t]) => `<option value="${k}"${k === (v.touch || 'auto') ? ' selected' : ''}>${t}</option>`).join('')}</select></label><button id="tipsReset" type="button">Volver a mostrar todos los consejos</button>
      <label>Zoom inicial <select data-num="zoom">${[2, 3, 4, 5].map(z => `<option ${z === v.zoom ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
      <label>Velocidad de cámara <select data-num="camSpeed">${[0.5, 1, 1.5, 2].map(z => `<option ${z === v.camSpeed ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
      </div><div><h3>Controles</h3><p class="dim">Haz clic en una tecla para reasignarla. Las flechas, la rueda, Esc, Shift y Ctrl/Alt+número no se reasignan.</p><div id="keys"></div><button id="kReset">Restaurar controles</button></div></div>`);
    Menus.wire(el);
    el.querySelectorAll('[data-set]').forEach(c => c.onchange = () => { v[c.dataset.set] = c.checked; Settings.save(); Sfx.setVol(); Settings.apply(); if (G) UI.refresh(); });
    $('sLang').onchange = () => { v.lang = $('sLang').value; Settings.save(); I18n.apply(); if (G) UI.refresh(); };
    $('sVol').oninput = () => { v.vol = +$('sVol').value / 100; Settings.save(); Sfx.resume(); Sfx.setVol(); Sfx.play('hit', null, null); };
    for (const [id, k, demo] of [['sVolS', 'volSfx', 'hit'], ['sVolA', 'volAmb', 'cheer'], ['sVolU', 'volUi', 'ack']]) $(id).oninput = () => { v[k] = +$(id).value / 100; Settings.save(); Sfx.resume(); Sfx.setVol(); Sfx.play(demo, null, null); };
    $('sScale').onchange = () => { v.uiScale = +$('sScale').value; Settings.save(); Settings.apply(); };
    $('sTouch').onchange = () => { v.touch = $('sTouch').value; Settings.save(); Settings.apply(); };
    el.querySelectorAll('[data-num]').forEach(c => c.onchange = () => { v[c.dataset.num] = +c.value; Settings.save(); });
    const drawKeys = () => { $('keys').innerHTML = Object.keys(KEY_LABELS).map(k => `<div class="mrow"><span>${KEY_LABELS[k]}</span><button data-key="${k}">${Settings.keyName(v.keys[k])}</button></div>`).join('');
      $('keys').querySelectorAll('[data-key]').forEach(b => b.onclick = () => { b.textContent = 'Pulsa una tecla…'; Menus.capture = code => { Menus.capture = null; if (code !== 'Escape') { for (const k2 in v.keys) if (v.keys[k2] === code) v.keys[k2] = v.keys[b.dataset.key]; v.keys[b.dataset.key] = code; Settings.save(); } drawKeys(); }; }); };
    $('tipsReset').onclick = () => { Tips.reset(); Menus.alert('Los consejos volverán a aparecer desde el principio.'); };
    drawKeys(); $('kReset').onclick = () => { v.keys = Object.assign({}, DEFAULT_KEYS); Settings.save(); drawKeys(); };
  },
  help() {
    const render = () => { const el = Menus.show(Menus.header('Instrucciones · Argibideak') + Help.html()); Menus.wire(el); Help.wire(el, render); };
    render();
  },
  credits() {
    const el = Menus.show(Menus.header('Créditos') + `<div class="credits">
      <p><b>MATXINADA</b> — juego de estrategia urbana. Logotipo basado en el dibujo «MATXINADA!» de referencia. Código, reglas y gráficos originales generados por programa en este archivo (sin imágenes, fuentes ni bibliotecas externas).</p>
      <p>Perspectiva cenital inspirada en el estilo de los juegos urbanos clásicos de vista superior; no se usa ningún recurso de esos juegos.</p>
      <p>Las reglas de combate, unidades y capacidades son ficticias y simplificadas para el juego. No representan tácticas ni equipos reales.</p>
      <p><b>Cartografía:</b> los escenarios descargados o importados de OpenStreetMap son © colaboradores de OpenStreetMap, disponibles bajo la Open Database License (ODbL): <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">openstreetmap.org/copyright</a>. Búsqueda: Nominatim. Datos: Overpass API. Se respetan sus políticas de uso (peticiones manuales, caché local, sin autocompletado).</p>
      <p>El escenario incluido sin conexión es una <b>ciudad ficticia</b> generada por programa; no representa ningún lugar real.</p></div>`);
    Menus.wire(el);
  },
  gameMenu() {
    if (!G) return; if (G.over) { UI.showEnd(G); return; }
    const wasPaused = G.paused; G.paused = true;
    const resume = () => { Menus.closeModal(); G.paused = wasPaused; };
    Menus.modal(`<h2>Menú</h2><p class="dim">${escapeHtml(G.cfg.mission ? MISSIONS[G.cfg.mission].title : 'Modo libre')} · semilla ${G.cfg.seed} · ${escapeHtml(G.md.vmap.name)}</p>`, [
      ['Reanudar', resume],
      ['Guardar…', () => Menus.saveDialog(wasPaused)],
      ['Instrucciones · Argibideak', () => { Menus.closeModal(); G.paused = wasPaused; Help.open(); }],
      ['Exportar guardado a archivo', () => { downloadText('matxinada-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json', JSON.stringify(Saves.serialize(G))); }],
      ['Reiniciar (misma configuración)', () => Game.restart()],
      ['Pausa automática: ' + (Settings.v.autoPause ? 'activada' : 'desactivada'), () => { Settings.v.autoPause = !Settings.v.autoPause; Settings.save(); Menus.gameMenu(); }],
      ['Ajustes rápidos: efectos ' + (Settings.v.lowFx ? 'reducidos' : 'completos'), () => { Settings.v.lowFx = !Settings.v.lowFx; Settings.save(); Menus.gameMenu(); }],
      ['Salir al menú principal', () => Game.quit()]]);
  },
  saveDialog(wasPaused) {
    Menus.modal('<h2>Guardar partida</h2>' + [1, 2, 3].map(s => { const i = Saves.slotInfo(s); return `<p class="dim">Ranura ${s}: ${i ? escapeHtml(i.mode + ' · ' + fmtTime(i.t) + ' · ' + i.date.slice(0, 16).replace('T', ' ')) : 'vacía'}</p>`; }).join(''),
      [1, 2, 3].map(s => ['Guardar en ranura ' + s, () => { const ok = Saves.slotSave(s); Menus.closeModal(); G.paused = wasPaused; Sim.note(G, ok ? 'Partida guardada en la ranura ' + s : 'No se pudo guardar (almacenamiento lleno): usa «Exportar guardado»', ok ? 'good' : 'bad'); }]).concat([['Cancelar', () => { Menus.closeModal(); G.paused = wasPaused; }]]));
  },
};

