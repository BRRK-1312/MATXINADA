// =====================================================================
// EN LÍNEA 1 CONTRA 1 (beta): WebRTC con códigos para copiar y pegar, y órdenes sincronizadas por turnos
// =====================================================================
// La simulación es determinista: los dos equipos ejecutan las mismas órdenes en el mismo tick. Cada orden se programa
// NET.delay turnos más tarde (un turno = NET.turn ticks) y nadie avanza un turno sin tener las órdenes del otro.
const NET = { turn: 3, delay: 3, stun: 'stun:stun.l.google.com:19302', gatherMs: 4000 };
const Net = {
  pc: null, ch: null, st: null, applying: false, wait: false,
  enc(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); },
  dec(s) { return JSON.parse(decodeURIComponent(escape(atob(String(s).replace(/\s+/g, ''))))); },
  gather(pc) { if (pc.iceGatheringState === 'complete') return Promise.resolve(); return new Promise(res => { const t = setTimeout(res, NET.gatherMs); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); }); },
  newPc() { Net.close(); const pc = new RTCPeerConnection({ iceServers: [{ urls: NET.stun }] }); Net.pc = pc; return pc; },
  close() { try { if (Net.ch) Net.ch.onclose = null; if (Net.pc) Net.pc.close(); } catch (e) { } Net.pc = null; Net.ch = null; },
  async host(cfg) { Net.isHost = true; const pc = Net.newPc(), ch = pc.createDataChannel('matxinada', { ordered: true }); Net.wire(ch, cfg);
    await pc.setLocalDescription(await pc.createOffer()); await Net.gather(pc); return Net.enc({ v: 1, sdp: pc.localDescription.sdp }); },
  async accept(code) { const o = Net.dec(code); await Net.pc.setRemoteDescription({ type: 'answer', sdp: o.sdp }); },
  async join(code) { const o = Net.dec(code), pc = Net.newPc(); pc.ondatachannel = e => Net.wire(e.channel, null);
    await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await Net.gather(pc); return Net.enc({ v: 1, sdp: pc.localDescription.sdp }); },
  wire(ch, cfg, recon) { Net.ch = ch; Net.big = {};
    ch.onopen = () => { if (recon) { Net.down = false; Menus.closeModal(); Net.resync('reconexión'); return; } if (cfg) { Net.send({ t: 'start', cfg }); Net.begin(cfg, cfg.net.host); } };
    ch.onmessage = e => { try { Net.msg(JSON.parse(e.data)); } catch (err) { console.warn('en línea: mensaje no válido', err); } };
    ch.onclose = () => Net.lost(); },
  msg(m) { if (m.t === 'start') { Net.isHost = false; Net.begin(m.cfg, enemyOf(m.cfg.net.host)); return; }
    if (m.t === 'big') { const B = Net.big[m.id] || (Net.big[m.id] = []); B[m.i] = m.d; if (B.filter(x => x != null).length === m.n) { delete Net.big[m.id]; Net.msg(JSON.parse(B.join(''))); } return; }
    if (m.t === 'snap') { Net.applySnap(m); return; } const S = Net.st; if (!S) return;
    if ((m.ep || 0) !== (S.ep || 0)) return; // mensajes de antes de resincronizar
    if (m.t === 'turn') S.theirs.set(m.n, m.c); else if (m.t === 'hash') { S.hashT.set(m.n, m.h); Net.checkHash(m.n); } else if (m.t === 'resyncReq') { if (Net.isHost) Net.resync('desincronización'); } else if (m.t === 'bye') Net.lost(true); },
  // mensajes grandes (el estado completo de la partida) en trozos
  sendBig(o) { const s = JSON.stringify(o), id = Math.random().toString(36).slice(2), n = Math.ceil(s.length / 60000); for (let i = 0; i < n; i++) Net.send({ t: 'big', id, i, n, d: s.slice(i * 60000, (i + 1) * 60000) }); },
  // resincronizar: quien creó la partida envía el estado completo y los DOS equipos lo cargan (así arrancan idénticos)
  resync(why) { const S = Net.st; if (!S || !Net.isHost || !G) return; const me = G.cfg.faction; G.cfg.faction = G.net.fac0; let s; try { s = Saves.serialize(G); } finally { G.cfg.faction = me; }
    const sn = { t: 'snap', s, turn: S.turn, ep: (S.ep || 0) + 1, why }; Net.sendBig(sn); Net.applySnap(sn); },
  applySnap(sn) { const S = Net.st, me = S ? S.me : (G && G.cfg.faction), fac0 = G && G.net ? G.net.fac0 : 'rev', cam = { x: R.cam.x, y: R.cam.y, z: R.cam.z };
    let g; try { g = Saves.load(JSON.parse(JSON.stringify(sn.s))); } catch (e) { console.warn('en línea: no se pudo cargar el estado', e); return; }
    G = g; for (const f of ['rev', 'pol']) G.fac[f].ai = false; G.net = { fac0 }; G.cfg.faction = me; G.speed = 1; G.paused = false; Game.enter(); R.cam.z = cam.z; R.fitBuf(); R.cam.x = cam.x; R.cam.y = cam.y; R.clampCam();
    const N = Net.st = { me, turn: sn.turn, ep: sn.ep, mine: new Map(), theirs: new Map(), pend: [], hashM: new Map(), hashT: new Map(), desync: false };
    for (let n = sn.turn; n < sn.turn + NET.delay; n++) { N.mine.set(n, []); N.theirs.set(n, []); } Net.down = false; Menus.closeModal();
    Sim.note(G, I18n.t(sn.why === 'reconexión' ? 'En línea: reconectados; la partida sigue donde estaba' : 'En línea: partidas resincronizadas'), 'good'); },
  async rehost() { const pc = Net.newPc(), ch = pc.createDataChannel('matxinada', { ordered: true }); Net.wire(ch, null, true);
    await pc.setLocalDescription(await pc.createOffer()); await Net.gather(pc); return Net.enc({ v: 1, sdp: pc.localDescription.sdp }); },
  reconMenu() { const host = Net.isHost;
    Menus.modal(`<h2>${I18n.t('Se ha cortado la conexión')}</h2><p class="dim">${I18n.t(host ? 'La partida está en pausa. Crea un código nuevo, pásaselo al rival y pega su respuesta.' : 'La partida está en pausa. Pide al rival un código nuevo, pégalo aquí y pásale tu respuesta.')}</p>
      ${host ? '<div class="row"><button id="rcHost">Crear código</button></div><textarea id="rcOffer" rows="3" readonly style="width:100%"></textarea><textarea id="rcAns" rows="3" placeholder="Respuesta del rival" style="width:100%"></textarea><div class="row"><button id="rcAcc">Conectar</button></div>'
        : '<textarea id="rcIn" rows="3" placeholder="Código del rival" style="width:100%"></textarea><div class="row"><button id="rcJoin">Responder</button></div><textarea id="rcOut" rows="3" readonly style="width:100%"></textarea>'}<div id="rcLog" class="dim"></div>`,
      [['Abandonar la partida', () => { Net.down = false; Menus.closeModal(); Net.lost(true); }]], true);
    const log = t => { $('rcLog').textContent = I18n.t(t); };
    if (host) { $('rcHost').onclick = async () => { log('Preparando la conexión…'); try { $('rcOffer').value = await Net.rehost(); log('Pasa este código al rival y pega abajo su respuesta'); } catch (e) { log(e.message); } };
      $('rcAcc').onclick = async () => { try { await Net.accept($('rcAns').value); log('Conectando…'); } catch (e) { log('Código no válido: ' + e.message); } }; }
    else $('rcJoin').onclick = async () => { log('Preparando la respuesta…'); try { $('rcOut').value = await Net.join($('rcIn').value); log('Pasa tu respuesta al rival; la partida sigue al conectar'); } catch (e) { log('Código no válido: ' + e.message); } }; },
  begin(cfg, me) { const vm = MapLib.getVM(cfg.mapId); if (!vm) { Menus.alert('No se encuentra el mapa de la partida.'); return; }
    const S = Net.st = { me, turn: 0, mine: new Map(), theirs: new Map(), pend: [], hashM: new Map(), hashT: new Map(), desync: false };
    for (let n = 0; n < NET.delay; n++) { S.mine.set(n, []); S.theirs.set(n, []); }
    Menus.closeModal(); createGame(JSON.parse(JSON.stringify(cfg)), vm); for (const f of ['rev', 'pol']) G.fac[f].ai = false; G.net = { fac0: G.cfg.faction }; G.cfg.faction = me; G.speed = 1; Game.enter();
    Sim.note(G, I18n.t('En línea: juegas con') + ' ' + I18n.t(FACTIONS[me].name.toLowerCase()) + '. ' + I18n.t('Si uno pausa, se para la partida para los dos'), 'info'); },
  // orden local: no se ejecuta ahora; se envía y se ejecutará en los dos equipos a la vez
  local(key, args) { Net.st.pend.push({ f: key, a: args.map(x => Rec.ser(G, x)), by: Net.st.me }); Sfx.play('ack'); },
  fake(key) { if (key === 'Cover.holdBehind') return []; if (key === 'Asamblea.propose') return { si: 0, mitad: 0, no: 0 };
    if (['Sim.recruit', 'Groups.split', 'Groups.merge', 'Abil.request', 'Build.place', 'Drone.launch'].includes(key)) return { ok: true, net: true }; return null; },
  runTurn(g) { const S = Net.st, n = S.turn;
    if (!S.mine.has(n + NET.delay)) { const c = S.pend; S.pend = []; S.mine.set(n + NET.delay, c); Net.send({ t: 'turn', n: n + NET.delay, c, ep: S.ep || 0 }); }
    if (!S.theirs.has(n) || !S.mine.has(n)) return false;
    const me = g.cfg.faction; g.cfg.faction = g.net.fac0; // la simulación corre igual en los dos equipos
    try { const all = S.mine.get(n).concat(S.theirs.get(n)).sort((a, b) => a.by === b.by ? 0 : a.by === 'rev' ? -1 : 1);
      Net.applying = true; for (const c of all) { const fn = Rec.fns[c.f]; if (!fn) continue; try { fn.apply(null, c.a.map(x => Rec.de(g, x))); } catch (err) { console.warn('en línea: orden no aplicable', c.f, err); } } Net.applying = false;
      for (let i = 0; i < NET.turn && !g.over; i++) Sim.step(g); }
    finally { Net.applying = false; g.cfg.faction = me; }
    S.mine.delete(n); S.theirs.delete(n); S.turn++;
    if (n % 30 === 0) { const h = Net.hash(g); S.hashM.set(n, h); Net.send({ t: 'hash', n, h, ep: S.ep || 0 }); Net.checkHash(n); }
    if (g.over && !g.netFinal) { g.netFinal = true; g.over.player = me; g.over.win = g.over.winner === me; Timeline.snap(g); Rec.store(g); UI.showEnd(g); }
    return true; },
  hash(g) { let h = g.rng.s >>> 0; for (const m of g.members) h = (Math.imul(h, 31) + Math.round(m.x * 10) + Math.round(m.y * 10) * 7) >>> 0; return h + ':' + g.groups.length + ':' + g.tick; },
  checkHash(n) { const S = Net.st; if (!S || !S.hashM.has(n) || !S.hashT.has(n)) return; if (S.hashM.get(n) !== S.hashT.get(n) && !S.desync) { S.desync = true; if (Net.isHost) Net.resync('desincronización'); else Net.send({ t: 'resyncReq', ep: S.ep || 0 }); S.hashM.delete(n); S.hashT.delete(n); return; Sim.note(G, 'En línea: las dos partidas se han separado (desincronización); lo que veis ya no coincide', 'bad'); } S.hashM.delete(n); S.hashT.delete(n); },
  send(m) { try { if (Net.ch && Net.ch.readyState === 'open') Net.ch.send(JSON.stringify(m)); } catch (e) { } },
  lost(bye) { const g = G; if (!bye && g && g.net && !g.over && Net.st) { Net.down = true; g.paused = true; Net.reconMenu(); return; } Net.down = false; Net.st = null; if (g && g.net && !g.over) { g.over = { winner: null, why: bye ? 'El rival ha abandonado la partida' : 'Se ha perdido la conexión con el rival', t: g.t, player: g.cfg.faction, win: false }; g.netFinal = true; UI.showEnd(g); } },
  loop(dt) { const L = Game.loop; if (!Net.st || G.over || Net.down) return; if (G.paused) { Net.wait = false; return; } L.acc += dt; let k = 0; Net.wait = false;
    while (L.acc >= NET.turn * TICK && k < 4) { if (!Net.runTurn(G)) { Net.wait = true; break; } L.acc -= NET.turn * TICK; k++; }
    if (L.acc > 0.3) L.acc = 0.3;
    $('fps').hidden = !Net.wait && !Settings.v.fps; if (Net.wait) $('fps').textContent = I18n.t('Esperando al rival…'); },
  menu() { const fac = Store.get('netFac', 'rev');
    Menus.modal(`<h2>En línea 1 contra 1 <span class="dim">(beta)</span></h2><p class="dim">Conexión directa entre los dos navegadores, sin servidor de juego. Uno crea la partida y pasa el código al otro (por mensaje, correo…); el otro responde con su código. Funciona mejor en la misma red o con conexiones domésticas normales; algunas redes de empresa la bloquean.</p>
      <div class="mis"><b>Crear partida</b><span>Juegas con <select id="nFac"><option value="rev"${fac === 'rev' ? ' selected' : ''}>la revuelta</option><option value="pol"${fac === 'pol' ? ' selected' : ''}>la policía</option></select> · mapa generado · presión política (30 min)</span><div class="row"><button id="nHost">Crear y obtener código</button></div>
        <textarea id="nOffer" rows="3" readonly placeholder="Aquí aparecerá tu código" style="width:100%"></textarea><div class="row"><button id="nCopy">Copiar código</button></div>
        <textarea id="nAns" rows="3" placeholder="Pega aquí la respuesta del rival" style="width:100%"></textarea><div class="row"><button id="nAcc">Conectar</button></div></div>
      <div class="mis"><b>Unirse a una partida</b><span>Pega el código que te han pasado, pulsa «Responder» y envíale tu código de respuesta.</span>
        <textarea id="nIn" rows="3" placeholder="Código de la partida" style="width:100%"></textarea><div class="row"><button id="nJoin">Responder</button></div>
        <textarea id="nOut" rows="3" readonly placeholder="Tu código de respuesta" style="width:100%"></textarea><div class="row"><button id="nCopy2">Copiar respuesta</button></div></div>
      <div id="nLog" class="dim"></div>`, [['Cerrar', () => { if (!Net.st) Net.close(); Menus.closeModal(); }]]);
    const log = t => { $('nLog').textContent = I18n.t(t); }, copy = id => { const el = $(id); el.select(); try { navigator.clipboard.writeText(el.value); } catch (e) { document.execCommand('copy'); } log('Código copiado'); };
    $('nHost').onclick = async () => { const f = $('nFac').value; Store.set('netFac', f); log('Preparando la conexión…');
      const cfg = { mode: 'free', faction: 'rev', players: 2, net: { host: f }, diff: 'normal', startRes: 'medio', unitLimit: 1200, victory: 'presion', barrios: 'todos', seed: (Math.random() * 1e9) | 0, mapId: 'ficticio', timeLimit: 720 };
      try { $('nOffer').value = await Net.host(cfg); log('Pasa este código al rival y pega abajo su respuesta'); } catch (e) { log('No se pudo crear la conexión: ' + e.message); } };
    $('nAcc').onclick = async () => { try { await Net.accept($('nAns').value); log('Conectando…'); } catch (e) { log('Código no válido: ' + e.message); } };
    $('nJoin').onclick = async () => { log('Preparando la respuesta…'); try { $('nOut').value = await Net.join($('nIn').value); log('Pasa tu respuesta al rival; la partida empieza al conectar'); } catch (e) { log('Código no válido: ' + e.message); } };
    $('nCopy').onclick = () => copy('nOffer'); $('nCopy2').onclick = () => copy('nOut'); },
};
// cámara de director: en modo espectador y en las repeticiones, la cámara va sola a lo más interesante; se aparta 6 s si tocas los controles
const Director = {
  userT: 0, nextT: 0, tgt: null,
  on(g) { return !!(g && (g.cfg.spect || g.replay) && !g.over && Settings.v.director !== false && !(g.replay && g.replay.seek != null)); },
  pick(g) { let best = null, bs = 0;
    for (const gr of g.groups) { if (gr.dead || !(gr.combatT > 0)) continue; let s = 0; for (const o of g.groups) if (!o.dead && dist2(o.x, o.y, gr.x, gr.y) < 100 * 100) s += o.alive * (o.combatT > 0 ? 2 : 1); if (s > bs) { bs = s; best = [gr.x, gr.y]; } }
    if (best) return best; const H = g.hot2 && g.hot2.cur; if (H) return [H.x, H.y]; if (g.phase && g.phase.target != null && !g.phase.result) { const S = g.sectors[g.phase.target]; return Sectors.heartPx(S); }
    const big = g.groups.filter(q => !q.dead).sort((a, b) => tot(b) - tot(a))[0]; return big ? [big.x, big.y] : null; },
  frame(g, dt) { if (!Director.on(g)) { Director.tgt = null; return; } const now = performance.now(); if (now - Director.userT < 6000) { Director.tgt = null; return; }
    if (now >= Director.nextT) { Director.nextT = now + 7000; Director.tgt = Director.pick(g); }
    const T = Director.tgt; if (!T) return; const vw = R.cv.width / R.cam.z, cx = R.cam.x + vw / 2, cy = R.cam.y + (R.padT + (R.cv.height - R.padT - R.padB) / 2) / R.cam.z, k = Math.min(1, dt * 1.6);
    if (Math.abs(T[0] - cx) + Math.abs(T[1] - cy) < 2) return; R.centerOn(cx + (T[0] - cx) * k, cy + (T[1] - cy) * k); },
};
for (const ev of ['keydown', 'wheel', 'mousedown', 'touchstart']) addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('#modal, #menu')) return; Director.userT = performance.now(); }, { capture: true, passive: true });
function mainLoop(ts) {
  const L = Game.loop; const dt = Math.min(0.1, (ts - (L.last || ts)) / 1000); L.last = ts;
  if (G) {
    if (R.terrainG !== G) { R.buildTerrain(G); }
    if (G.demo) { if (Sfx.bgN) Sfx.bg(null, false); Demo.frame(dt); requestAnimationFrame(mainLoop); return; }
    const running = !G.paused && !G.over && !G.editor && $('modal').hidden;
    if (G.net && !G.over) Net.loop(dt);
    else if (running) {
      L.acc += dt * G.speed; let n = 0; const t0 = performance.now();
      while (L.acc >= TICK && n < 8 && !G.paused) { Sim.step(G); L.acc -= TICK; n++; }
      if (n >= 8) L.acc = 0; L.simMs = L.simMs * 0.9 + (performance.now() - t0) * 0.1;
      if (G.t - G.lastAuto > 60 && !G.over) { G.lastAuto = G.t; try { Saves.slotSave('auto'); } catch (e) { } }
    } else { L.acc = 0; if (G.tutorial && !G.over) Tutorial.update(G); }
    if (G.replay && G.replay.seek != null) { // avanzar la repetición hasta el momento elegido, a trozos para no congelar la página
      const t0 = performance.now(); while (G.t < G.replay.seek && !G.over && performance.now() - t0 < 30) Sim.step(G);
      $('fps').hidden = false; $('fps').textContent = I18n.t('Avanzando la repetición') + ' ' + fmtTime(G.t) + ' / ' + fmtTime(G.replay.seek);
      if (G.t >= G.replay.seek || G.over) { G.replay.seek = null; if (!Settings.v.fps) $('fps').hidden = true; if (G.replay.pos) { R.centerOn(G.replay.pos[0], G.replay.pos[1]); Director.userT = performance.now(); } G.paused = true; UI.flash(I18n.t('Repetición en el momento elegido: pulsa Espacio para seguir')); } }
    Director.frame(G, dt); Moment.frame(G);
    UI.camera(dt); Civ.update(G, running ? dt * G.speed : 0);
    Sfx.frame(G);
    const t1 = performance.now(); R.frame(G); const rMs = performance.now() - t1;
    if (L.frames % 6 === 0) R.drawMini(G);
    UI.update(dt);
    L.frames++; L.fpsT += dt; if (L.fpsT >= 0.5) { L.fps = Math.round(L.frames / L.fpsT); L.frames = 0; L.fpsT = 0;
      if (L.fps < 25 && !G.paused && !G.demo) { L.lowT = (L.lowT || 0) + 0.5; if (L.lowT > 8 && !Store.get('fpsHint', false)) { Store.set('fpsHint', true); Sim.note(G, 'Tu equipo va justo: el juego ya dibuja menos gentío. Si sigue lento, activa «Reducir efectos» en Ajustes o usa un límite de 600 personajes en Modo libre', 'warn'); } } else L.lowT = 0;
      Mass.drawK = L.fps < 35 ? Math.max(0.25, (Mass.drawK || 1) * 0.8) : L.fps > 52 ? Math.min(1, (Mass.drawK || 1) + 0.05) : (Mass.drawK || 1); // calidad adaptativa: con pocos FPS se dibuja menos gentío y menos decorado
      if (Settings.v.fps) $('fps').textContent = `FPS ${L.fps} · sim ${L.simMs.toFixed(1)} ms · render ${rMs.toFixed(1)} ms · personajes ${G.members.length} · grupos ${G.groups.length} · partículas ${G.particles.length} · estructuras ${G.structs.length}`; }
  } else if (Sfx.bgN) Sfx.bg(null, false);
  requestAnimationFrame(mainLoop);
}

