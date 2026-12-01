// =====================================================================
// ESCENARIOS PROPIOS — editor, guardado y archivos para compartir
// =====================================================================
const SCN_VIC = { territorio: 'Territorio (mayoría de sectores 45 s)', tiempo: 'Por tiempo (más puntos al final)', dispersion: 'Dispersión (quedarse sin grupos)', mantener: 'Mantener un sector marcado hasta el final' };
const Scenario = {
  blank(mapId) { return { v: 1, id: 's' + Date.now().toString(36), name: I18n.t('Escenario nuevo'), desc: '', mapId, faction: 'rev', diff: 'normal', groups: [], owners: [], structs: [], res: { rev: [100, 50], pol: [130, 50] }, victory: { k: 'territorio', t: 600, target: null }, hour: 18, rain: 'auto' }; },
  list() { const out = []; for (const k of Store.keys('scn.')) { const o = Store.get(k, null); if (o) out.push(o); } return out.sort((a, b) => (b.date || '').localeCompare(a.date || '')); },
  save(sc) { sc.date = new Date().toISOString(); Store.set('scn.' + sc.id, sc); },
  sectorAt(g, cx, cy) { let b = null, bd = 1e9; for (const q of g.sectors) { const d = dist(q.cx, q.cy, cx, cy); if (d < bd) { bd = d; b = q; } } return b; },
  setup(g) { const sc = g.cfg.scn; allOpen(g);
    for (const f of ['rev', 'pol']) g.fac[f].res = { a: sc.res[f][0], m: sc.res[f][1] };
    for (const [cx, cy, o] of sc.owners) { const q = Scenario.sectorAt(g, cx, cy); if (q) setOwner(q, o); }
    for (const [f, type, tx, ty, rot] of sc.structs) if (STRUCT_TYPES[type]) prebuild(g, f, type, tx, ty, rot);
    for (const [f, type, x, y, n] of sc.groups) if (UNIT_TYPES[type]) spawnGroupAt(g, f, type, [x, y], n);
    g.clockStart = (sc.hour != null ? sc.hour : 18) * 60;
    const V = sc.victory || { k: 'territorio' };
    if (V.k === 'mantener' && V.target) { const S = Scenario.sectorAt(g, V.target[0], V.target[1]); g.keySector = S.id; S.bonus = 'clave'; const T = V.t || 600;
      g.winFn = gg => { const S2 = gg.sectors[gg.keySector]; const l = holdTimer(gg, 'lost', S2.owner !== 'rev'); if (l >= 20 && gg.t > 20) return { w: 'pol', why: S2.name + ' ha caído' }; if (gg.t >= T) return { w: 'rev', why: S2.name + ' ha resistido' }; return null; };
      g.timeLimit = T; g.objectives = [{ fac: 'all', text: gg => 'La revuelta debe mantener ' + gg.sectors[gg.keySector].name + ' hasta el final (' + fmtTime(T - gg.t) + '); pierde si la policía la tiene 20 s' }];
      g.mainObj = gg => ({ text: (gg.cfg.faction === 'rev' ? 'Mantén ' : 'Recupera ') + gg.sectors[gg.keySector].name + ' · quedan ' + fmtTime(T - gg.t), p: gg.t / T }); }
    else { g.cfg.victory = V.k; g.cfg.timeLimit = V.t || 720; g.objectives = victoryObjectives(g); }
    if (sc.desc) g.objectives.unshift({ fac: 'all', text: () => sc.desc });
    if (!groupsOf(g, 'rev').length && g.cfg.mode !== 'editor') spawnGroupAt(g, 'rev', 'manif', null); if (!groupsOf(g, 'pol').length && g.cfg.mode !== 'editor') spawnGroupAt(g, 'pol', 'agentes', null); },
  post(g) { const sc = g.cfg.scn; if (sc.rain === 'si') g.weather = Object.assign(g.weather || {}, { start: 0, end: 1e9 }); else if (sc.rain === 'no') g.weather = Object.assign(g.weather || {}, { rain: false, start: 1e9, end: 0 });
    if (g.cfg.mode === 'editor') { g.editor = { tool: 'group', fac: 'rev', type: 'manif', n: 0, stype: 'barr_l' }; g.paused = true; g.fac.rev.ai = false; g.fac.pol.ai = false; g.noElim = true; g.winFn = () => null; } },
  // estado actual del editor convertido en escenario
  capture(g) { const sc = JSON.parse(JSON.stringify(g.cfg.scn)), W = g.md.W;
    sc.groups = g.groups.filter(q => !q.dead && q.alive).map(q => [q.fac, q.type, Math.round(q.x), Math.round(q.y), q.alive]);
    sc.owners = g.sectors.filter(q => q.owner).map(q => [q.cx, q.cy, q.owner]);
    sc.structs = g.structs.map(t => t.line ? [t.fac, t.type, t.cells[t.cells.length >> 1] % W, Math.floor(t.cells[t.cells.length >> 1] / W), false] : [t.fac, t.type, t.x, t.y, !!t.rot]);
    return sc; },
  play(sc, editor) { const vm = MapLib.getVM(sc.mapId); if (!vm) { Menus.alert('El mapa de este escenario no está en este navegador. Importa el archivo del escenario (lleva el mapa dentro) o selecciona el mapa en «Seleccionar ciudad».'); return; }
    const cfg = { mode: editor ? 'editor' : 'scenario', faction: sc.faction, diff: sc.diff || 'normal', startRes: 'medio', unitLimit: 1200, victory: 'territorio', barrios: 'todos', seed: 4242, mapId: sc.mapId, timeLimit: 720, scn: sc };
    Menus.loading(editor ? 'Abriendo el editor…' : 'Preparando el escenario…');
    setTimeout(() => { try { createGame(cfg, vm); Game.enter(); if (editor) Editor.open(); } catch (e) { console.error(e); Menus.alert('No se pudo abrir el escenario: ' + e.message); Menus.main(); } }, 30); },
  exportFile(sc) { const o = JSON.parse(JSON.stringify(sc)); const vm = MapLib.getVM(sc.mapId); if (vm && vm.source !== 'ficticio') o.vm = vm; o.kind = 'matxinada-escenario';
    const b = new Blob([JSON.stringify(o)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (sc.name || 'escenario').replace(/[^\w\-áéíóúñ ]+/gi, '').trim().replace(/\s+/g, '_') + '.matxinada.json'; a.click(); },
  importText(txt) { const o = JSON.parse(txt); if (o.kind !== 'matxinada-escenario' || !Array.isArray(o.groups)) throw new Error('no es un archivo de escenario de MATXINADA');
    if (o.vm && !MapLib.getVM(o.mapId)) { const id = MapLib.add(o.vm); o.mapId = id; } delete o.vm; delete o.kind; o.id = 's' + Date.now().toString(36); Scenario.save(o); return o; },
  menu() { const L = Scenario.list(); const sel = MapLib.selected();
    const el = Menus.show(Menus.header('Escenarios propios') + `<p class="dim">Crea tus propias situaciones: elige el mapa, coloca grupos y barricadas, reparte los sectores y decide cómo se gana. Los escenarios se guardan en este navegador y se pueden compartir como archivo (incluye el mapa si es una ciudad importada).</p>
      <div class="row"><button id="scNew">Nuevo escenario en «${escapeHtml(MapLib.getVM(sel).name)}»</button> <label class="filebtn">Importar archivo… <input id="scFile" type="file" accept=".json,application/json" hidden></label></div><div id="scLog"></div>
      <div class="maplist">${L.map(sc => `<div class="mrow"><b>${escapeHtml(sc.name)}</b> <span class="dim">${escapeHtml((MapLib.getVM(sc.mapId) || { name: 'mapa no disponible' }).name)} · juegas con ${FACTIONS[sc.faction].name.toLowerCase()} · ${sc.groups.length} grupos</span>
        <button data-scp="${sc.id}">Jugar</button><button data-sce="${sc.id}">Editar</button><button data-scx="${sc.id}" title="Exportar">⇩</button><button data-scd="${sc.id}" title="Borrar">✕</button></div>`).join('') || '<div class="dim">Todavía no hay escenarios.</div>'}</div>`);
    const get = id => L.find(q => q.id === id);
    $('scNew').onclick = () => { const sc = Scenario.blank(sel); Scenario.save(sc); Scenario.play(sc, true); };
    $('scFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const sc = Scenario.importText(t); Menus.scenarios(); $('scLog').innerHTML = '<div class="good">Importado: ' + escapeHtml(sc.name) + '</div>'; } catch (err) { $('scLog').innerHTML = '<div class="bad">No se pudo importar: ' + escapeHtml(err.message) + '</div>'; } }); };
    el.querySelectorAll('[data-scp]').forEach(b => b.onclick = () => Scenario.play(get(b.dataset.scp), false));
    el.querySelectorAll('[data-sce]').forEach(b => b.onclick = () => Scenario.play(get(b.dataset.sce), true));
    el.querySelectorAll('[data-scx]').forEach(b => b.onclick = () => Scenario.exportFile(get(b.dataset.scx)));
    el.querySelectorAll('[data-scd]').forEach(b => b.onclick = () => { Store.del('scn.' + b.dataset.scd); Menus.scenarios(); }); },
};
const Editor = {
  open() { Editor.close(); const d = document.createElement('div'); d.id = 'edPanel'; document.body.appendChild(d); document.body.classList.add('editing'); Editor.draw(); },
  close() { const d = $('edPanel'); if (d) d.remove(); document.body.classList.remove('editing'); },
  draw() { const d = $('edPanel'); if (!d || !G || !G.editor) return; const E = G.editor, sc = G.cfg.scn, V = sc.victory;
    const opt = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${escapeHtml(t)}</option>`).join('');
    const types = Object.fromEntries(Object.entries(UNIT_TYPES).filter(([k, T]) => T.faction === E.fac).map(([k, T]) => [k, T.name]));
    const stypes = Object.fromEntries(Object.entries(STRUCT_TYPES).map(([k, T]) => [k, T.name + ' (' + (T.faction === 'rev' ? 'revuelta' : 'policía') + ')']));
    const tool = (k, t, tip) => `<button data-tool="${k}" class="${E.tool === k ? 'on' : ''}" title="${escapeHtml(tip)}">${t}</button>`;
    d.innerHTML = `<h3>Editor de escenario</h3>
      <div class="tools">${tool('group', 'Grupo', 'Clic: colocar un grupo')}${tool('sector', 'Sector', 'Clic: cambia el dueño del sector (revuelta → policía → nadie)')}${tool('struct', 'Barrera', 'Clic: construir (las barreras se ajustan de acera a acera)')}${tool('target', 'Objetivo', 'Clic: marca el sector que la revuelta debe mantener')}${tool('erase', 'Borrar', 'Clic: quita el grupo o la estructura más cercana (también clic derecho)')}</div>
      ${E.tool === 'group' ? `<div class="frow"><span>Bando</span><select id="eFac">${opt({ rev: 'Revuelta', pol: 'Policía' }, E.fac)}</select></div><div class="frow"><span>Tipo</span><select id="eType">${opt(types, E.type)}</select></div><div class="frow"><span>Personas</span><input id="eN" type="number" min="0" max="40" value="${E.n}" style="width:60px"> <span class="dim">0 = las de serie</span></div>` : ''}
      ${E.tool === 'struct' ? `<div class="frow"><span>Estructura</span><select id="eS">${opt(stypes, E.stype)}</select></div>` : ''}
      <hr><div class="frow"><span>Nombre</span><input id="eName" value="${escapeHtml(sc.name)}"></div>
      <div class="frow"><span>Descripción</span><input id="eDesc" value="${escapeHtml(sc.desc || '')}" placeholder="Lo que verá quien juegue"></div>
      <div class="frow"><span>Se juega con</span><select id="ePl">${opt({ rev: 'Revuelta', pol: 'Policía' }, sc.faction)}</select><select id="eDiff">${opt(Object.fromEntries(Object.entries(DIFFICULTY).map(([k, v]) => [k, v.name])), sc.diff)}</select></div>
      <div class="frow"><span>Victoria</span><select id="eVic">${opt(SCN_VIC, V.k)}</select></div>
      <div class="frow"><span>Duración</span><input id="eT" type="number" min="2" max="40" value="${Math.round((V.t || 600) / 60)}" style="width:50px"> min <span class="dim">${V.k === 'mantener' ? (V.target ? 'objetivo: ' + escapeHtml(Scenario.sectorAt(G, V.target[0], V.target[1]).name) : '¡marca el objetivo!') : ''}</span></div>
      <div class="frow"><span>Hora</span><input id="eH" type="number" min="0" max="23" value="${sc.hour}" style="width:50px"> h · lluvia <select id="eRain">${opt({ auto: 'al azar', si: 'sí', no: 'no' }, sc.rain)}</select></div>
      <div class="frow"><span>Recursos</span>rev <input id="eRa" type="number" value="${sc.res.rev[0]}" style="width:52px"><input id="eRm" type="number" value="${sc.res.rev[1]}" style="width:52px"> pol <input id="ePa" type="number" value="${sc.res.pol[0]}" style="width:52px"><input id="ePm" type="number" value="${sc.res.pol[1]}" style="width:52px"></div>
      <div class="dim">${G.groups.filter(q => !q.dead && q.fac === 'rev').length} grupos de la revuelta · ${G.groups.filter(q => !q.dead && q.fac === 'pol').length} de la policía · ${G.structs.length} estructuras</div>
      <div class="tools"><button id="ePlay">▶ Probar</button><button id="eSave">Guardar</button><button id="eExp">⇩ Archivo</button><button id="eQuit">Salir</button></div><div id="eLog" class="dim"></div>`;
    d.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { E.tool = b.dataset.tool; Editor.draw(); });
    const on = (id, f) => { const el = $(id); if (el) el.onchange = () => { f(el.value); Editor.draw(); }; };
    on('eFac', v => { E.fac = v; E.type = Object.keys(UNIT_TYPES).find(k => UNIT_TYPES[k].faction === v); }); on('eType', v => E.type = v); on('eN', v => E.n = clamp(+v | 0, 0, 40)); on('eS', v => E.stype = v);
    on('eName', v => sc.name = v.slice(0, 60)); on('eDesc', v => sc.desc = v.slice(0, 200)); on('ePl', v => sc.faction = v); on('eDiff', v => sc.diff = v); on('eVic', v => V.k = v); on('eT', v => V.t = clamp(+v || 10, 2, 40) * 60);
    on('eH', v => sc.hour = clamp(+v | 0, 0, 23)); on('eRain', v => sc.rain = v); for (const [id, f, k] of [['eRa', 'rev', 0], ['eRm', 'rev', 1], ['ePa', 'pol', 0], ['ePm', 'pol', 1]]) on(id, v => sc.res[f][k] = clamp(+v | 0, 0, 9999));
    $('eSave').onclick = () => { Scenario.save(Scenario.capture(G)); $('eLog').textContent = 'Guardado.'; };
    $('eExp').onclick = () => { const c = Scenario.capture(G); Scenario.save(c); Scenario.exportFile(c); };
    $('ePlay').onclick = () => { const c = Scenario.capture(G); if (c.victory.k === 'mantener' && !c.victory.target) { $('eLog').textContent = 'Marca primero el sector objetivo (herramienta «Objetivo»).'; return; } Scenario.save(c); Editor.close(); Scenario.play(c, false); };
    $('eQuit').onclick = () => { Scenario.save(Scenario.capture(G)); Game.quit(); Menus.scenarios(); }; },
  click(p, right) { const g = G, E = g.editor; const tool = right ? 'erase' : E.tool; const tx = Math.floor(p[0] / TILE), ty = Math.floor(p[1] / TILE);
    if (tool === 'group') { if (Nav.blockedPx(g, p[0], p[1])) { UI.flash('Ahí no se puede colocar un grupo'); return; } const gr = spawnGroupAt(g, E.fac, E.type, p, E.n || undefined); gr.seen = true; }
    else if (tool === 'sector' || tool === 'target') { const sid = g.sid[ty * g.md.W + tx]; const q = sid >= 0 ? g.sectors[sid] : null; if (!q) return;
      if (tool === 'target') { for (const o of g.sectors) if (o.bonus === 'clave' && o !== q) o.bonus = null; q.bonus = 'clave'; g.cfg.scn.victory.target = [q.cx, q.cy]; g.cfg.scn.victory.k = 'mantener'; if (!q.owner) setOwner(q, 'rev'); }
      else setOwner(q, q.owner === 'rev' ? 'pol' : q.owner === 'pol' ? null : 'rev'); g.sectorOwnDirty = true; }
    else if (tool === 'struct') { const S = STRUCT_TYPES[E.stype]; const r = prebuild(g, S.faction, E.stype, tx, ty, false); if (!r) UI.flash('No cabe aquí: prueba en una calle o un espacio libre'); }
    else if (tool === 'erase') { let best = null, bd = 30; for (const q of g.groups) if (!q.dead) { const d = dist(q.x, q.y, p[0], p[1]); if (d < bd) { bd = d; best = q; } }
      let bs = null; const sc = g.scell[ty * g.md.W + tx]; if (sc) bs = g.structs.find(q => q.id === sc);
      if (!bs) for (const q of g.structs) { const c = q.line ? q.cells.map(i => [i % g.md.W, Math.floor(i / g.md.W)]) : [[q.x + q.w / 2, q.y + q.h / 2]]; for (const [cx, cy] of c) { const d = dist((cx + .5) * TILE, (cy + .5) * TILE, p[0], p[1]); if (d < bd) { bd = d; bs = q; best = null; } } }
      if (bs) Build.remove(g, bs, false); else if (best) { for (const m of best.members) m.dead = true; Sim.removeGroup(g, best, 'editor'); Sim.cleanup(g); } }
    Vis.update(g); Editor.draw(); },
};

