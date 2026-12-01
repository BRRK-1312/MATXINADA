// =====================================================================
// FOTO DE PRENSA Y PORTADA DEL DÍA SIGUIENTE
// =====================================================================
// durante la partida se guarda un recorte del momento más intenso que se ha visto en pantalla
const Photo = {
  grab(g, ox, oy, vw, vh) { if (g.demo || g.editor || !g.tl || g.over) return; if (g.t - (g.photoT == null ? -9 : g.photoT) < 3) return; g.photoT = g.t;
    let best = null, bs = 0;
    for (const gr of g.groups) { if (gr.dead || !(gr.combatT > 0)) continue; let s = 0; for (const o of g.groups) if (!o.dead && dist(o.x, o.y, gr.x, gr.y) < 90) s += o.alive * (o.combatT > 0 ? 1.5 : 1); if (s > bs) { bs = s; best = gr; } }
    const P = g.photo, cw = 160, ch = 100; // encuadre cerrado: que se vea a la gente
    if (best ? P && bs <= P.score * 1.1 : P) return;
    const x = best ? best.x : ox + vw / 2, y = best ? best.y : oy + vh / 2; if (x - cw / 2 < ox || y - ch / 2 < oy || x + cw / 2 > ox + vw || y + ch / 2 > oy + vh) return;
    const cv = (P && P.cv) || document.createElement('canvas'); cv.width = cw; cv.height = ch; cv.getContext('2d').drawImage(R.buf, Math.round(x - cw / 2 - ox), Math.round(y - ch / 2 - oy), cw, ch, 0, 0, cw, ch);
    const S = sectorAtPx(g, x, y); g.photo = { cv, t: g.t, score: best ? bs : 0.1, sid: S ? S.id : null }; },
};
// portada de un diario local inventado: el enfoque lo decide la opinión pública
const PAPER = { W: 800, H: 1100, ink: '#1d1a17', paper: '#eee6d2', serif: 'Georgia, "Times New Roman", Times, serif' };
const PAPER_HEAD = {
  rev: { rev: 'El barrio toma la calle: la movilización se hace con {}', neu: 'La protesta se impone tras una larga jornada en {}', pol: 'Jornada de disturbios: los alborotadores se adueñan de {}' },
  pol: { rev: 'Cargas contra el barrio en {}', neu: 'La policía recupera el control de {}', pol: 'Restablecido el orden en {} tras una jornada de altercados' },
  none: { rev: 'Tensión sin desenlace en {}', neu: 'Tensión sin desenlace en {}', pol: 'Tensión sin desenlace en {}' },
};
const PAPER_LEAD = { rev: 'Vecinas y vecinos se concentraron a partir de las # y recorrieron el barrio entre consignas y pancartas.', neu: 'La jornada comenzó a las # con una concentración que fue creciendo con el paso de las horas.', pol: 'Los primeros grupos se concentraron a las # y pronto comenzaron los incidentes.' };
const PAPER_END = { rev: 'Las asambleas de barrio ya preparan la próxima convocatoria.', neu: 'Delegación y asambleas se emplazan a una nueva reunión.', pol: 'La Delegación anuncia más efectivos para los próximos días.' };
const PAPER_ED = { rev: 'La ciudad ha hablado en la calle. Cuando miles de vecinos se organizan sin pedir permiso, la pregunta no es quién rompió la calma, sino quién la había roto antes. Quien gobierna haría bien en escuchar.', neu: 'Ni el orden se impone a golpe de carga ni una ciudad se transforma en una tarde. La jornada deja heridos, detenidos y una pregunta abierta: quién dará el primer paso para sentarse a hablar.', pol: 'El derecho a manifestarse no ampara el desorden. Los comercios cerrados, el transporte cortado y los vecinos atrapados en sus portales también son la ciudad. Recuperar la normalidad es la primera obligación.' };
const Paper = {
  tone(g) { const o = g.opinion == null ? 50 : g.opinion; return o >= OPINION.hi ? 'rev' : o <= OPINION.lo ? 'pol' : 'neu'; },
  date() { const d = new Date(Date.now() + 864e5), eu = Settings.v.lang === 'eu';
    const dES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], mES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const dEU = ['igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata'], mEU = ['urtarrilaren', 'otsailaren', 'martxoaren', 'apirilaren', 'maiatzaren', 'ekainaren', 'uztailaren', 'abuztuaren', 'irailaren', 'urriaren', 'azaroaren', 'abenduaren'];
    return eu ? d.getFullYear() + 'ko ' + mEU[d.getMonth()] + ' ' + d.getDate() + 'a, ' + dEU[d.getDay()] : dES[d.getDay()] + ', ' + d.getDate() + ' de ' + mES[d.getMonth()] + ' de ' + d.getFullYear(); },
  // contenido de la portada a partir de lo que pasó
  content(g) { const T = I18n.t, o = g.over || {}, tone = Paper.tone(g), w = o.winner === 'rev' || o.winner === 'pol' ? o.winner : 'none', tl = g.tl || { snaps: [], ev: [] };
    const st = g.phase && g.phase.target != null ? g.sectors[g.phase.target] : null;
    const S = (g.photo && g.photo.sid != null && g.sectors[g.photo.sid]) || st || (g.keySector != null && g.sectors[g.keySector]) || g.sectors.find(q => q.owner === 'rev') || g.sectors[0];
    const peak = Math.max(0, ...tl.snaps.map(s => s.n ? s.n[0] : 0)), det = g.fac.rev.stats.detained || 0, hurt = g.hurt ? g.hurt.rev + g.hurt.pol : g.fac.rev.stats.lost + g.fac.pol.stats.lost, op = Math.round(g.opinion == null ? 50 : g.opinion);
    // se rellena en castellano y se traduce la frase completa (el traductor reconoce nombres y cifras)
    const sn = S.name.replace(/ · \d+$/, ''), fill = (t, ...v) => { let i = 0; return t.replace(/\{\}|#/g, () => v[i++]); }; // sin el número de tramo en titulares
    const D = g.press ? Press.dem(g) : null, WIN = { desahucios: '¡Las llaves se quedan en casa! El gobierno paraliza los desahucios', ambulatorio: 'El ambulatorio sigue abierto (y con la cola de siempre)', plan: 'El plan urbanístico, al cajón: la calle gana la partida', gaztetxe: 'El gaztetxe se queda: esta noche, concierto de celebración', billete: 'El billete no sube: el autobús, a precio de ayer' };
    const PH = { concesion: [D && WIN[D.k] || 'El gobierno {} tras la presión de la calle', D && D.win], mesa: ['Ni sí ni no: se abre una mesa (con café y pastas) sobre {}', D && D.short], nada: ['Mucho ruido y pocas nueces: la protesta por {} acaba sin acuerdo', D && D.short], normalidad: ['Vuelve la calma (y los atascos): se desinfla la protesta por {}', D && D.short], pirrica: ['La policía despeja la calle, pero la ciudad se lo reprocha en el bar', ''] }[o.out];
    const head = PH ? T(fill(PH[0], PH[1])) : T(fill(PAPER_HEAD[w][tone], sn)), why = o.why ? T(o.why) : '';
    const deck = (why ? why + '. ' : '') + T(tone === 'pol' ? fill('Según fuentes policiales, # personas participaron en los altercados; hubo # detenciones.', peak, det) : fill('Según el recuento de este diario, # personas salieron a la calle; hubo # detenciones y # personas atendidas.', peak, det, g.medicSaved || 0));
    const key = [], lastK = {}; for (const e of tl.ev) { if (['sector', 'built', 'destroyed', 'end'].includes(e.k) || e.t - (lastK[e.k] == null ? -999 : lastK[e.k]) < 60) continue; lastK[e.k] = e.t; key.push(e); if (key.length >= 7) break; } // como mucho uno de cada tipo por minuto
    const body = [T(fill(PAPER_LEAD[tone], Clock.hhmm(g, 0)))].concat(D ? [T(fill('La reivindicación de la jornada: {}.', D.name))] : [], g.chars ? [T(fill('Portavoz de la asamblea: {}. Al mando del dispositivo policial: el comisario {}.', g.chars.port, g.chars.comi))] : [],key.map(e => Clock.hhmm(g, e.t) + ' · ' + T(e.text) + '.'),
      [T(fill('Una encuesta de este diario sitúa el apoyo a la movilización en un # %.', op)), T(PAPER_END[tone])]);
    const cap = T(fill('{} a las #. Foto: {}', sn, Clock.hhmm(g, g.photo ? g.photo.t : g.t), g.chars ? g.chars.foto + ' / Auzoko Oihartzuna' : 'Auzoko Oihartzuna'));
    const figs = [[T('En la calle'), peak], [T('Detenciones'), det], [T('Heridos'), hurt], [T('Atendidos'), g.medicSaved || 0], [T('Calles: revuelta / policía'), sectorsOwned(g, 'rev') + ' / ' + sectorsOwned(g, 'pol')], [T('Apoyo a la protesta'), op + ' %']];
    const P = g.hs ? null : g.cfg.faction, stamp = g.hs ? (o.winner === 'rev' ? 'GANA LA REVUELTA' : 'GANA LA POLICÍA') : o.win ? 'VICTORIA' : 'DERROTA';
    const ed = T(PAPER_ED[tone]);
    return { head, deck, body, cap, figs, ed, stamp: T(stamp), win: g.hs ? null : !!o.win, ops: tl.snaps.map(s => s.o == null ? 50 : s.o), city: T(g.md.vmap.name || ''), P }; },
  wrap(x, text, w) { const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (x.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; },
  // foto con trama de imprenta
  halftone(x, src, X, Y, W, H) { x.fillStyle = PAPER.paper; x.fillRect(X, Y, W, H); if (!src) return;
    const tmp = document.createElement('canvas'), cs = 4, nx = Math.ceil(W / cs), ny = Math.ceil(H / cs); tmp.width = nx; tmp.height = ny; const t = tmp.getContext('2d'); t.drawImage(src, 0, 0, nx, ny); const d = t.getImageData(0, 0, nx, ny).data;
    const L = []; for (let k = 0; k < d.length; k += 4) L.push((0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]) / 255); const so = L.slice().sort((a, b) => a - b), lo = so[Math.floor(so.length * 0.03)], hi = so[Math.floor(so.length * 0.97)] || 1; // niveles automáticos: la noche no queda en negro
    x.fillStyle = PAPER.ink; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const l = Math.pow(Math.min(1, Math.max(0, (L[j * nx + i] - lo) / Math.max(0.05, hi - lo))), 0.8), v = Math.min(1, Math.max(0, 1 - l));
      if (v < 0.08) continue; const r = Math.sqrt(v) * cs * 0.56; x.beginPath(); x.arc(X + i * cs + cs / 2 + (j & 1 ? cs / 2 : 0), Y + j * cs + cs / 2, r, 0, 6.283); x.fill(); }
    x.strokeStyle = PAPER.ink; x.lineWidth = 1.5; x.strokeRect(X + .5, Y + .5, W - 1, H - 1); },
  render(g, cv) { const C = Paper.content(g), x = cv.getContext('2d'), W = PAPER.W, H = PAPER.H, M = 34, F = PAPER.serif, ink = PAPER.ink, T = I18n.t;
    cv.width = W; cv.height = H; const rnd = mulberry32((g.cfg.seed || 1) ^ 0x5eed);
    // papel: color, grano, bordes gastados y doblez
    x.fillStyle = PAPER.paper; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(90,70,40,0.06)' : 'rgba(255,255,255,0.18)'; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.5, 1); }
    const vg = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(110,80,30,0.22)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    x.fillStyle = ink; x.textBaseline = 'alphabetic';
    const rule = (y, h) => x.fillRect(M, y, W - 2 * M, h || 1);
    // cabecera
    rule(30, 3); rule(36, 1);
    x.textAlign = 'center'; x.font = 'bold 64px ' + F; x.fillText('AUZOKO OIHARTZUNA', W / 2, 104);
    x.font = 'italic 17px ' + F; x.fillText('El Eco del Barrio · Egunkari independentea', W / 2, 130);
    rule(142, 1); rule(146, 3);
    x.font = '13px ' + F; x.textAlign = 'left'; x.fillText(T('Nº ' + (4000 + ((g.cfg.seed || 7) % 900))), M, 163); x.textAlign = 'right'; x.fillText('1,50 €', W - M, 163);
    x.textAlign = 'center'; x.fillText(Paper.date() + (C.city ? ' · ' + C.city : ''), W / 2, 163); rule(172, 1);
    // titular (dos pasadas con un leve desajuste de tinta)
    x.textAlign = 'left'; let fs = 54; x.font = 'bold ' + fs + 'px ' + F; let hl = Paper.wrap(x, C.head, W - 2 * M); while (hl.length > 3 && fs > 36) { fs -= 4; x.font = 'bold ' + fs + 'px ' + F; hl = Paper.wrap(x, C.head, W - 2 * M); }
    let y = 172 + fs + 8; for (const l of hl) { x.fillStyle = 'rgba(29,26,23,0.18)'; x.fillText(l, M + 1, y + 1); x.fillStyle = ink; x.fillText(l, M, y); y += fs * 1.05; }
    x.font = 'italic 19px ' + F; for (const l of Paper.wrap(x, C.deck, W - 2 * M).slice(0, 3)) { y += 2; x.fillText(l, M, y); y += 22; }
    y += 6; rule(y, 1); y += 14;
    // foto y pie
    const pw = 500, ph = 312; Paper.halftone(x, g.photo && g.photo.cv, M, y, pw, ph); x.fillStyle = ink; C.stampX = M + pw - 120; C.stampY = y + 56;
    x.font = 'italic 12px ' + F; let cy = y + ph + 16; for (const l of Paper.wrap(x, C.cap, pw)) { x.fillText(l, M, cy); cy += 14; }
    // columna lateral: cifras y gráfico de apoyo
    const sx = M + pw + 18, sw = W - M - sx; x.fillRect(sx - 9, y, 1, ph + 30);
    x.font = 'bold 15px ' + F; x.fillText(T('EN CIFRAS'), sx, y + 14); x.fillRect(sx, y + 20, sw, 2); let fy = y + 44;
    for (const [lab, v] of C.figs) { x.font = 'bold 24px ' + F; x.fillText(String(v), sx, fy); x.font = '12px ' + F; for (const l of Paper.wrap(x, lab, sw)) { fy += 15; x.fillText(l, sx, fy); } fy += 22; }
    if (C.ops.length > 1) { const gy = fy - 6, gh = Math.max(40, y + ph + 26 - gy - 18); x.font = 'bold 12px ' + F; x.fillText(T('Apoyo a la protesta, durante la jornada'), sx, gy, sw);
      x.strokeStyle = 'rgba(29,26,23,0.35)'; x.lineWidth = 1; x.strokeRect(sx + .5, gy + 6.5, sw - 1, gh - 1); x.beginPath(); x.moveTo(sx, gy + 6 + gh / 2); x.lineTo(sx + sw, gy + 6 + gh / 2); x.setLineDash([2, 3]); x.stroke(); x.setLineDash([]);
      x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); C.ops.forEach((v, i) => { const px = sx + 2 + (sw - 4) * i / (C.ops.length - 1), py = gy + 6 + gh - 2 - (gh - 4) * v / 100; if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke(); }
    // crónica a tres columnas con capitular
    y = Math.max(cy, y + ph + 30) + 6; rule(y, 1); y += 8; const cols = 3, gap = 18, cw = (W - 2 * M - gap * (cols - 1)) / cols, bottom = H - 70; x.font = '14px ' + F;
    const per = Math.floor((bottom - y - 10) / 17), tc = cols - 1; let lines = Paper.wrap(x, C.body.join('\n'), cw); // dos columnas de crónica y una de editorial
    if (lines.length > per * tc) { lines = lines.slice(0, per * tc - 1); lines.push(T('(Sigue en la página 3)')); }
    for (let c = 0; c < tc; c++) { const cx0 = M + c * (cw + gap); if (c) x.fillRect(cx0 - gap / 2, y, 1, per * 17); lines.slice(c * per, (c + 1) * per).forEach((l, i) => x.fillText(l, cx0, y + 14 + i * 17)); }
    const ex = M + tc * (cw + gap); x.fillRect(ex - gap / 2, y, 1, per * 17); x.fillStyle = 'rgba(29,26,23,0.07)'; x.fillRect(ex, y, cw, per * 17); x.fillStyle = ink;
    x.font = 'bold 15px ' + F; x.fillText(T('EDITORIAL'), ex + 8, y + 18); x.font = 'italic 14px ' + F; Paper.wrap(x, C.ed, cw - 16).slice(0, per - 2).forEach((l, i) => x.fillText(l, ex + 8, y + 40 + i * 17));
    // pie de página
    rule(H - 52, 1); x.font = '12px ' + F; x.textAlign = 'center'; x.fillText(T('Opinión, pág. 2 · Barrios, pág. 6 · Deportes, pág. 14 · Esquelas, pág. 22'), W / 2, H - 34); x.textAlign = 'left';
    // sello del resultado
    x.save(); x.translate(C.stampX, C.stampY); x.rotate(-0.18); x.globalAlpha = 0.78; x.strokeStyle = C.win === false ? '#2a4fa0' : '#c0203a'; x.fillStyle = x.strokeStyle; x.lineWidth = 5; x.font = 'bold 34px ' + F; const sw2 = x.measureText(C.stamp).width + 30;
    x.strokeRect(-sw2 / 2, -30, sw2, 52); x.lineWidth = 2; x.strokeRect(-sw2 / 2 + 6, -24, sw2 - 12, 40); x.textAlign = 'center'; x.fillText(C.stamp, 0, 8); x.restore();
    // doblez
    x.fillStyle = 'rgba(80,60,30,0.12)'; x.fillRect(0, H / 2 - 1, W, 2); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, H / 2 + 1, W, 1); },
  download(cv) { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'matxinada-portada.png'; document.body.appendChild(a); a.click(); a.remove(); },
};
