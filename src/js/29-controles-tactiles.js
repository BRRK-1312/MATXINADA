// =====================================================================
// CONTROLES TÁCTILES — toque: seleccionar · toque largo: orden contextual · arrastrar: rectángulo · dos dedos: mover y zoom
// =====================================================================
const Touch = {
  on: false, st: null, shift: false, ordTap: false,
  enabled() { const m = Settings.v.touch || 'auto'; return m === 'on' || (m === 'auto' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0)); },
  setup() { const on = Touch.enabled(); document.body.classList.toggle('touch', on); $('touchBar').hidden = !on; if (Touch.bound) return; Touch.bound = true;
    const cv = $('game'), o = { passive: false };
    cv.addEventListener('touchstart', e => Touch.start(e), o); cv.addEventListener('touchmove', e => Touch.move(e), o); cv.addEventListener('touchend', e => Touch.end(e), o); cv.addEventListener('touchcancel', e => Touch.end(e), o);
    $('tbShift').onclick = () => { Touch.shift = !Touch.shift; $('tbShift').classList.toggle('on', Touch.shift); };
    $('tbOrd').onclick = () => { Touch.ordTap = !Touch.ordTap; $('tbOrd').classList.toggle('on', Touch.ordTap); };
    $('tbAll').onclick = () => { if (G) UI.selectAll(); }; $('tbFocus').onclick = () => { if (G) UI.focusSel(); }; },
  ev(t, button) { return { clientX: t.clientX, clientY: t.clientY, button, shiftKey: Touch.shift, altKey: false, preventDefault() { }, stopPropagation() { } }; },
  start(e) { if (!Touch.enabled() || !G) return; e.preventDefault(); Sfx.resume(); const T = e.touches;
    if (T.length >= 2) { clearTimeout(Touch.lp); if (Touch.st && Touch.st.drag) UI.onUp(Touch.ev(Touch.st.last, 0)); UI.drag = null;
      const a = T[0], b = T[1]; Touch.st = { two: true, mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), cx: R.cam.x, cy: R.cam.y, z: R.cam.z }; return; }
    const t = T[0]; Touch.st = { x: t.clientX, y: t.clientY, last: { clientX: t.clientX, clientY: t.clientY }, drag: false, done: false };
    UI.onMove(Touch.ev(t, 0)); clearTimeout(Touch.lp);
    Touch.lp = setTimeout(() => { const s = Touch.st; if (!s || s.drag || s.two) return; s.done = true; UI.onDown(Touch.ev(s.last, 2)); UI.onUp(Touch.ev(s.last, 2)); if (navigator.vibrate) navigator.vibrate(20); }, 450); },
  move(e) { if (!Touch.st || !G) return; e.preventDefault(); const s = Touch.st, T = e.touches;
    if (s.two && T.length >= 2) { const a = T[0], b = T[1], mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const z = clamp(Math.round(s.z * d / Math.max(20, s.d)), 1, 6); if (z !== R.cam.z) R.setZoom(z, mx, my); else { R.cam.x = s.cx - (mx - s.mx) / R.cam.z; R.cam.y = s.cy - (my - s.my) / R.cam.z; R.clampCam(); } return; }
    if (s.two || s.done) return; const t = T[0]; s.last = { clientX: t.clientX, clientY: t.clientY };
    if (!s.drag && Math.hypot(t.clientX - s.x, t.clientY - s.y) > 12) { s.drag = true; clearTimeout(Touch.lp); UI.onDown(Touch.ev({ clientX: s.x, clientY: s.y }, 0)); }
    UI.onMove(Touch.ev(t, 0)); },
  end(e) { if (!Touch.st || !G) return; e.preventDefault(); clearTimeout(Touch.lp); const s = Touch.st; if (e.touches.length) return; Touch.st = null;
    if (s.two || s.done) return; if (s.drag) { UI.onUp(Touch.ev(s.last, 0)); return; }
    const own = UI.pickMember(...R.screenToWorld(s.x, s.y), G.cfg.faction, 8);
    if (Touch.ordTap && UI.ownSel().length && !own && !UI.mode) { UI.onDown(Touch.ev(s.last, 2)); UI.onUp(Touch.ev(s.last, 2)); return; }
    UI.onDown(Touch.ev(s.last, 0)); UI.onUp(Touch.ev(s.last, 0)); },
};
const Settings = {
  v: { cb: false, uiScale: 1, volSfx: 1, volAmb: 1, volUi: 1, touch: 'auto', lowFx: false, autoPause: false, tips: true, areas: true, vol: 0.6, mute: false, lang: 'es', calmCam: false, director: true, moments: true, music: true, btnText: true, fog: true, sectors: true, labels: false, fps: false, zoom: 3, camSpeed: 1, edge: false, keys: Object.assign({}, DEFAULT_KEYS) },
  load() { const s = Store.get('settings', null); if (s) { Object.assign(Settings.v, s); Settings.v.keys = Object.assign({}, DEFAULT_KEYS, s.keys || {}); } },
  // escala de la interfaz, controles táctiles y clase de daltonismo
  apply() { const z = Settings.v.uiScale || 1; for (const id of ['hud', 'menu', 'modal', 'hsCover']) { const e = $(id); if (e) e.style.zoom = z === 1 ? '' : z; }
    $('tooltip').style.fontSize = Math.round(12 * z) + 'px'; document.body.classList.toggle('cb', !!Settings.v.cb); document.body.classList.toggle('cbtext', Settings.v.btnText !== false); Touch.setup(); },
  save() { Store.set('settings', Settings.v); },
  keyName(code) { return code.replace(/^Key/, '').replace(/^Digit/, '').replace('Space', 'Espacio').replace('Arrow', '↑ ').replace('Escape', 'Esc').replace('Period', '.').replace('Home', 'Inicio'); }
};

