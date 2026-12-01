// =====================================================================
// SONIDO — todo sintetizado con Web Audio; volumen y paneo según la distancia a la cámara
// =====================================================================
const SFX = {
  hit: { cd: 0.05, vol: 0.22, fn: (t, o) => { Sfx.burst(t, o, 0.06, 'bandpass', 1400, 1.2, 0.9); } },
  block: { cd: 0.06, vol: 0.2, fn: (t, o) => { Sfx.tone(t, o, 'square', 980, 620, 0.09, 0.5); Sfx.burst(t, o, 0.04, 'highpass', 3000, 0.7, 0.5); } },
  stone: { cd: 0.05, vol: 0.14, fn: (t, o) => { Sfx.burst(t, o, 0.025, 'bandpass', 2600, 2, 1); } },
  glass: { cd: 0.3, vol: 0.32, fn: (t, o) => { Sfx.burst(t, o, 0.12, 'highpass', 4000, 0.7, 0.8); for (let k = 0; k < 6; k++) Sfx.tone(t + k * 0.03 + Math.random() * 0.02, o, 'sine', 3000 + Math.random() * 3500, 2500 + Math.random() * 2000, 0.07, 0.35); } },
  crash: { cd: 0.2, vol: 0.38, fn: (t, o) => { Sfx.burst(t, o, 0.28, 'lowpass', 500, 0.8, 1); } },
  fire: { cd: 0.3, vol: 0.45, fn: (t, o) => { Sfx.sweep(t, o, 0.55, 300, 1600); } },
  siren: { cd: 4, vol: 0.2, fn: (t, o) => { const c = Sfx.ctx, os = c.createOscillator(), gn = c.createGain(); os.type = 'triangle'; os.frequency.setValueAtTime(650, t); for (let k = 0; k < 4; k++) { os.frequency.linearRampToValueAtTime(1050, t + k * 0.6 + 0.3); os.frequency.linearRampToValueAtTime(650, t + k * 0.6 + 0.6); }
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(1, t + 0.1); gn.gain.setValueAtTime(1, t + 2.2); gn.gain.linearRampToValueAtTime(0, t + 2.5); os.connect(gn); gn.connect(o); os.start(t); os.stop(t + 2.6); } },
  whistle: { cd: 2, vol: 0.22, fn: (t, o) => { Sfx.tone(t, o, 'sine', 2500, 2450, 0.18, 1); Sfx.tone(t + 0.26, o, 'sine', 2500, 2450, 0.3, 1); } },
  cheer: { cd: 2, vol: 0.3, fn: (t, o) => { Sfx.burst(t, o, 1.1, 'bandpass', 1100, 0.6, 0.8, 0.35); } },
  ack: { cd: 0.08, vol: 0.1, fn: (t, o) => { Sfx.tone(t, o, 'triangle', 520, 700, 0.07, 0.8); } },
  tick: { cd: 0.04, vol: 0.07, fn: (t, o) => { Sfx.burst(t, o, 0.02, 'bandpass', 1800, 2, 1); } },
  deny: { cd: 0.25, vol: 0.12, fn: (t, o) => { Sfx.tone(t, o, 'square', 190, 140, 0.14, 0.7); } },
  crackle: { cd: 0.08, vol: 0.08, fn: (t, o) => { Sfx.burst(t, o, 0.015, 'highpass', 2000, 1, 1); } },
};
const Sfx = {
  ctx: null, master: null, ok: false, cd: {}, drumT: 0, drumStep: 0, chantT: 0, droneNode: null, rainNode: null,
  init() { if (Sfx.ctx || typeof window === 'undefined') return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { const c = Sfx.ctx = new AC(); Sfx.master = c.createGain(); Sfx.master.connect(c.destination);
      Sfx.bus = {}; for (const k of ['sfx', 'amb', 'ui']) { Sfx.bus[k] = c.createGain(); Sfx.bus[k].connect(Sfx.master); }
      const n = c.sampleRate * 1.5, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; Sfx.noise = buf; Sfx.ok = true; Sfx.setVol(); } catch (e) { Sfx.ctx = null; } },
  resume() { Sfx.init(); if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); },
  setVol() { if (!Sfx.master) return; const v = Settings.v; Sfx.master.gain.value = v.mute ? 0 : (v.vol != null ? v.vol : 0.6);
    if (Sfx.bus) { Sfx.bus.sfx.gain.value = v.volSfx != null ? v.volSfx : 1; Sfx.bus.amb.gain.value = v.volAmb != null ? v.volAmb : 1; Sfx.bus.ui.gain.value = v.volUi != null ? v.volUi : 1; } },
  spatial(x, y) { if (x == null || typeof R === 'undefined' || !R.cv) return { g: 0.8, p: 0 }; const half = R.cv.width / R.cam.z / 2, cx = R.cam.x + half, cy = R.cam.y + R.cv.height / R.cam.z / 2;
    const d = Math.hypot(x - cx, y - cy), k = clamp(1.15 - d / (half * 1.7), 0, 1); return { g: k * k, p: clamp((x - cx) / half, -1, 1) * 0.7 }; },
  out(gain, pan, bus) { const c = Sfx.ctx, gn = c.createGain(), dst = Sfx.bus ? Sfx.bus[bus || 'sfx'] : Sfx.master; gn.gain.value = gain; if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = pan; gn.connect(pn); pn.connect(dst); } else gn.connect(dst); return gn; },
  burst(t, o, dur, type, f, q, amp, attack) { const c = Sfx.ctx, src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); src.buffer = Sfx.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(amp, t + (attack || 0.003)); gn.gain.exponentialRampToValueAtTime(0.001, t + dur); src.connect(fl); fl.connect(gn); gn.connect(o); src.start(t, Math.random()); src.stop(t + dur + 0.05); },
  tone(t, o, type, f0, f1, dur, amp) { const c = Sfx.ctx, os = c.createOscillator(), gn = c.createGain(); os.type = type; os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    gn.gain.setValueAtTime(amp, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur); os.connect(gn); gn.connect(o); os.start(t); os.stop(t + dur + 0.02); },
  sweep(t, o, dur, f0, f1) { const c = Sfx.ctx, src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); src.buffer = Sfx.noise; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.4); fl.frequency.exponentialRampToValueAtTime(f0, t + dur);
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(1, t + 0.08); gn.gain.exponentialRampToValueAtTime(0.001, t + dur); src.connect(fl); fl.connect(gn); gn.connect(o); src.start(t); src.stop(t + dur + 0.05); },
  play(kind, x, y) { if (!Sfx.ok || typeof G === 'undefined' || !G || G.demo || Settings.v.mute) return; const S = SFX[kind]; if (!S) return; const now = Sfx.ctx.currentTime;
    if (now < (Sfx.cd[kind] || 0)) return; const sp = Sfx.spatial(x, y); if (sp.g < 0.03) return; Sfx.cd[kind] = now + S.cd; S.fn(now + 0.01, Sfx.out(S.vol * sp.g, sp.p, kind === 'ack' || kind === 'tick' || kind === 'deny' ? 'ui' : kind === 'crackle' || kind === 'cheer' ? 'amb' : 'sfx')); },
  // ambiente continuo (por fotograma): consignas, batukada, dron, lluvia y crepitar del fuego
  // fondo dinámico: murmullo de la multitud que se ve y un acorde grave que sube con la tensión
  bg(g, live) { const c = Sfx.ctx, now = c.currentTime, B = Sfx.bgN || (Sfx.bgN = (() => {
      const src = c.createBufferSource(), bp = c.createBiquadFilter(), gm = c.createGain(); src.buffer = Sfx.noise; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.7; gm.gain.value = 0; src.connect(bp); bp.connect(gm); gm.connect(Sfx.bus ? Sfx.bus.amb : Sfx.master); src.start();
      const lp = c.createBiquadFilter(), gp = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 420; gp.gain.value = 0; lp.connect(gp); gp.connect(Sfx.bus ? Sfx.bus.amb : Sfx.master);
      const os = [55, 82.4, 110.6, 130.8].map((f, i) => { const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = (i - 1.5) * 6; o.connect(lp); o.start(); return o; });
      return { gm, gp, lp, bp }; })());
    let crowd = 0, tense = 0; if (g && live && !g.over && !g.demo) { const P = g.cfg.faction;
      for (const gr of g.groups) { if (gr.dead || !gr.alive || !(gr.fac === P || gr.vis[P])) continue; const sp = Sfx.spatial(gr.x, gr.y); if (sp.g < 0.03) continue; if (gr.fac === 'rev') crowd += sp.g * tot(gr) / 120; if (gr.combatT > 0) tense += sp.g * 0.35; }
      if (g.phase && g.phase.k === 'desal' && !g.phase.result) tense += 0.3; if (g.press) tense += Math.max(g.press.pres, g.press.norm) / 250; if (g.esc && g.esc.lvl >= 2) tense += 0.2; }
    crowd = Math.min(1, crowd); tense = Math.min(1, tense);
    B.gm.gain.setTargetAtTime(0.06 * crowd, now, 0.8); B.bp.frequency.setTargetAtTime(420 + 260 * tense, now, 1);
    B.gp.gain.setTargetAtTime(0.035 * tense, now, tense > 0.3 ? 1.2 : 2.5); B.lp.frequency.setTargetAtTime(260 + 600 * tense, now, 1.5);
    Sfx.music(g, live, tense); },
  // música por capas (generada): pulso grave desde tensión media, ostinato de bajo y trémolo de cuerdas cuando todo se decide
  music(g, live, tense) { const c = Sfx.ctx, now = c.currentTime; if (Settings.v.music === false || !g || !live || g.over || g.demo) { Sfx.musT = 0; Sfx.musLvl = 0; if (Sfx.trem) Sfx.trem.g.gain.setTargetAtTime(0, now, 0.5); return; }
    const climax = !!(g.pulso && g.pulso.climax && g.moment == null && g.t - (g.pulso.last || 0) < 120) || (g.phase && g.phase.k === 'desal' && !g.phase.result);
    const lvl = Sfx.musLvl = (Sfx.musLvl || 0) * 0.98 + Math.min(1, tense + (climax ? 0.35 : 0)) * 0.02, out = Sfx.bus ? Sfx.bus.amb : Sfx.master;
    const bpm = 84 + 40 * lvl, beat = 60 / bpm; if (!Sfx.musT || Sfx.musT < now) { Sfx.musT = now + 0.05; Sfx.musStep = 0; }
    while (Sfx.musT < now + 0.2) { const t = Sfx.musT, st = Sfx.musStep;
      if (lvl > 0.28) { // pulso grave
        const o = c.createOscillator(), gn = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(st % 4 === 0 ? 70 : 58, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.18); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.09 * Math.min(1, (lvl - 0.28) * 2.2) * (st % 2 ? 0.55 : 1), t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(gn); gn.connect(out); o.start(t); o.stop(t + 0.32); }
      if (lvl > 0.5 && st % 2 === 0) { // ostinato de bajo: la menor, fa, sol, mi
        const f = [55, 43.65, 49, 41.2][Math.floor(st / 8) % 4], o = c.createOscillator(), lp = c.createBiquadFilter(), gn = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f * 2; lp.type = 'lowpass'; lp.frequency.value = 300 + 500 * lvl;
        gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.03 * Math.min(1, (lvl - 0.5) * 3), t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + beat * 0.9); o.connect(lp); lp.connect(gn); gn.connect(out); o.start(t); o.stop(t + beat); }
      Sfx.musT += beat / 2; Sfx.musStep = (st + 1) % 32; }
    // trémolo de cuerdas en el clímax
    if (!Sfx.trem) { const o1 = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), bp = c.createBiquadFilter(), gn = c.createGain(); o1.type = o2.type = 'sawtooth'; o1.frequency.value = 220; o2.frequency.value = 329.6; o2.detune.value = 7; lfo.frequency.value = 9; lg.gain.value = 0.5; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8; gn.gain.value = 0;
      const am = c.createGain(); am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); o1.connect(bp); o2.connect(bp); bp.connect(am); am.connect(gn); gn.connect(out); o1.start(); o2.start(); lfo.start(); Sfx.trem = { g: gn }; }
    Sfx.trem.g.gain.setTargetAtTime(lvl > 0.7 ? 0.012 * (lvl - 0.7) / 0.3 : 0, now, 1.2); },
  frame(g) {
    if (Sfx.ok && Sfx.noise) Sfx.bg(g, !!g && !g.paused && Settings.v.mute !== true);
    if (!Sfx.ok || !g || g.demo || g.over) return; const c = Sfx.ctx, now = c.currentTime, live = !g.paused && Settings.v.mute !== true; const P = g.cfg.faction;
    let chant = 0, cx = 0, drum = 0, dx = 0, boost = 1;
    for (const gr of g.groups) { if (gr.dead || gr.fac !== 'rev' || !gr.alive || !(gr.fac === P || gr.vis[P])) continue; const sp = Sfx.spatial(gr.x, gr.y); if (sp.g < 0.03) continue;
      if ((gr.type === 'manif' || gr.type === 'anim') && gr.morale > 55 && gr.combatT <= 0) { const w = sp.g * gr.alive / 18; chant += w; cx += sp.p * w; }
      if (gr.type === 'anim') { if (sp.g > drum) { drum = sp.g; dx = sp.p; } if (gr.abilityT > 0) boost = 1.6; } }
    chant = Math.min(1, chant); if (chant > 0) cx /= chant || 1;
    if (live && chant > 0.05 && now >= Sfx.chantT) Sfx.chantT = now + Sfx.chantPhrase(now + 0.05, chant, clamp(cx, -0.7, 0.7)) + 0.6 + Math.random() * 0.8;
    if (live && drum > 0.03) { if (Sfx.drumT < now) Sfx.drumT = now + 0.05; while (Sfx.drumT < now + 0.15) { Sfx.drumHit(Sfx.drumT, Sfx.drumStep, drum * boost, dx); Sfx.drumT += 60 / 108 / 4; Sfx.drumStep = (Sfx.drumStep + 1) % 16; } }
    // dron
    const d = g.drone; if (d && live) { const sp = Sfx.spatial(d.x, d.y); if (!Sfx.droneNode) { const o1 = c.createOscillator(), o2 = c.createOscillator(), gn = c.createGain(), fl = c.createBiquadFilter(); o1.type = o2.type = 'sawtooth'; o1.frequency.value = 176; o2.frequency.value = 181; fl.type = 'lowpass'; fl.frequency.value = 900; gn.gain.value = 0; o1.connect(fl); o2.connect(fl); fl.connect(gn); gn.connect(Sfx.bus ? Sfx.bus.amb : Sfx.master); o1.start(); o2.start(); Sfx.droneNode = { o1, o2, gn }; }
      Sfx.droneNode.gn.gain.setTargetAtTime(0.05 * Math.max(0.15, sp.g), now, 0.1); }
    else if (Sfx.droneNode) { const n = Sfx.droneNode; n.gn.gain.setTargetAtTime(0, now, 0.1); n.o1.stop(now + 0.5); n.o2.stop(now + 0.5); Sfx.droneNode = null; }
    // lluvia
    const rain = g.weather && g.weather.rain && live; if (rain && !Sfx.rainNode) { const src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); src.buffer = Sfx.noise; src.loop = true; fl.type = 'lowpass'; fl.frequency.value = 1400; gn.gain.value = 0; src.connect(fl); fl.connect(gn); gn.connect(Sfx.bus ? Sfx.bus.amb : Sfx.master); src.start(); gn.gain.setTargetAtTime(0.09, now, 1.5); Sfx.rainNode = { src, gn }; }
    else if (!rain && Sfx.rainNode) { const n = Sfx.rainNode; n.gn.gain.setTargetAtTime(0, now, 0.8); n.src.stop(now + 3); Sfx.rainNode = null; }
    if (live) for (const f of g.fires) if (Math.random() < 0.08) Sfx.play('crackle', f.x, f.y);
  },
  // una frase coreada: sílabas con formantes de vocal sobre ruido y voces en diente de sierra
  chantPhrase(t, level, pan) { const c = Sfx.ctx, o = Sfx.out(0.32 * level, pan, 'amb'); const vowels = [[800, 1200], [500, 900], [400, 2000], [800, 1200], [500, 1700]]; const rh = [0, 0.24, 0.48, 0.84, 1.08]; const base = 150 + Math.random() * 40;
    rh.forEach((dt, k) => { const v = vowels[k % vowels.length], tt = t + dt, len = k === rh.length - 1 ? 0.38 : 0.18;
      for (const f of v) { const src = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); src.buffer = Sfx.noise; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 6; gn.gain.setValueAtTime(0, tt); gn.gain.linearRampToValueAtTime(0.7, tt + 0.03); gn.gain.exponentialRampToValueAtTime(0.001, tt + len); src.connect(fl); fl.connect(gn); gn.connect(o); src.start(tt, Math.random()); src.stop(tt + len + 0.05); }
      for (let vv = 0; vv < 3; vv++) { const os = c.createOscillator(), fl = c.createBiquadFilter(), gn = c.createGain(); os.type = 'sawtooth'; os.frequency.value = base * (1 + vv * 0.013) * (k === 3 ? 1.12 : 1); fl.type = 'bandpass'; fl.frequency.value = v[0]; fl.Q.value = 4;
        gn.gain.setValueAtTime(0, tt); gn.gain.linearRampToValueAtTime(0.09, tt + 0.03); gn.gain.exponentialRampToValueAtTime(0.001, tt + len); os.connect(fl); fl.connect(gn); gn.connect(o); os.start(tt); os.stop(tt + len + 0.05); } });
    return 1.5; },
  // batukada: surdo, caixa y repique (16 pasos)
  drumHit(t, step, level, pan) { const o = Sfx.out(0.5 * Math.min(1, level), pan, 'amb'); const caixa = [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0];
    if (step === 0 || step === 8) Sfx.tone(t, o, 'sine', 95, 45, 0.32, 1.1); if (step === 4 || step === 12) Sfx.tone(t, o, 'sine', 120, 60, 0.22, 0.8);
    if (caixa[step]) Sfx.burst(t, o, 0.05, 'highpass', 2200, 0.8, step % 4 === 0 ? 0.55 : 0.3);
    if (step === 14 || step === 15) Sfx.tone(t, o, 'triangle', 700, 500, 0.06, 0.45); },
};

