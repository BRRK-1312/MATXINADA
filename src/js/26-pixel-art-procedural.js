// =====================================================================
// PIXEL ART PROCEDURAL — personajes (8 direcciones), mobiliario,
// estructuras y fuente diminuta. Todo generado en el arranque.
// =====================================================================
const CELL = 16, CX = 8, CY = 14;
const FRAMES = ['idle', 'walk0', 'walk1', 'walk2', 'walk3', 'windup', 'strike', 'block', 'hit', 'down', 'cheer'];
const FRAME_IX = Object.fromEntries(FRAMES.map((f, i) => [f, i]));
const OUTLINE = '#120e16';

function shade(hex, k) { // k -1..1
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}
const SKIN = ['#f1c7a1', '#d9a07a', '#b97a52', '#8a5a3c', '#e8b48c'];
const HAIR = ['#2a1d16', '#5a3a22', '#b08040', '#1a1a1a', '#8a8a8a', '#c25a2a'];
const CLOTH = ['#d84a5a', '#3a8ad8', '#e8c040', '#5aa85a', '#9a5ad8', '#e07a30', '#4ac0c0', '#d8d8d8', '#c05aa0', '#7a6a50'];
const PANTS = ['#2a3448', '#3a3a3a', '#4a3a2a', '#5a5a6a', '#283a2a'];

const PAL_SKIN = ['#f1c7a1', '#e0ac85', '#c68c63', '#9a6a48', '#6a4630'];
function paletteFor(type, v) {
  const R = mulberry32(v * 7919 + hashStr(type)); const pick = a => a[Math.floor(R() * a.length)];
  const p = { skin: pick(SKIN), hair: pick(HAIR), torso: pick(CLOTH), pants: pick(PANTS), shoe: '#1a1414', arms: null, head: null, acc: null };
  switch (type) {
    case 'manif': p.acc = v % 3 === 0 ? 'sign' : v % 5 === 1 ? 'flagsmall' : null; p.sign = pick(['#ffffff', '#ffe14d', '#ff8fb5']); p.signTxt = pick(['#e0457b', '#202020', '#3a8ad8']); break;
    case 'bloc': p.torso = '#1c1c22'; p.pants = '#18181c'; p.head = '#151519'; p.arms = '#1c1c22'; p.shoe = v % 2 ? '#e8e8e8' : '#202020'; p.face = '#2a2a30'; break;
    case 'const': p.torso = v % 2 ? '#ff8a20' : '#ffb020'; p.head = '#ffd020'; p.helmet = true; p.brim = true; p.stripe = '#e8e8e8'; break;
    case 'apoyo': p.torso = '#e8e8e8'; p.band = '#3ab060'; p.pack = '#3a7a4a'; break;
    case 'vigia': p.torso = v % 2 ? '#4a3a6a' : '#3a4a5a'; p.arms = p.torso; p.head = '#2a2636'; p.band = '#b48cff'; break;
    case 'anim': p.acc = ['drum', 'flag', 'drum', 'bigflag'][v % 4]; p.torso = pick(['#e0457b', '#ffe14d', '#b48cff', '#40c0a0']); p.flag = pick(['#e0457b', '#ffe14d', '#7dffb0', '#b48cff']); break;
    case 'agentes': p.glove = '#1a1a22'; p.torso = '#1e3050'; p.arms = '#1e3050'; p.pants = '#18243a'; p.head = '#c8d4e4'; p.helmet = true; p.visor = '#34404e'; p.stripe = '#e8e8f0'; break;
    case 'escudos': p.glove = '#1a1a22'; p.torso = '#1a2a46'; p.arms = '#1a2a46'; p.pants = '#141e32'; p.head = '#d8e0ec'; p.helmet = true; p.visor = '#2a3440'; p.acc = 'shield'; break;
    case 'movil': p.glove = '#1a1a22'; p.torso = '#142238'; p.arms = '#142238'; p.pants = '#101a2a'; p.head = '#e8eef6'; p.helmet = true; p.visor = '#2a3440'; p.stripe = '#ffd020'; break;
    case 'infor': p.torso = v % 2 ? '#3a3a40' : '#4a3a2a'; p.arms = p.torso; p.pants = '#2a2a30'; p.band = '#3fa7ff'; break;
    case 'logistica': p.glove = '#1a1a22'; p.torso = '#1e3050'; p.arms = '#1e3050'; p.pants = '#18243a'; p.head = '#c8d4e4'; p.helmet = true; p.stripe = '#ff9a2e'; p.pack = '#d0d8e0'; break;
  }
  if (!p.arms) p.arms = p.torso; if (!p.head) p.head = p.hair;
  return p;
}

// Plantillas en vista cenital oblicua (3/4): 8×12 píxeles por personaje.
// H pelo/casco, S piel, E ojos, T torso, A manga, K mano, P pantalón, F calzado
const TPL = {
  S: ['..HHHH..', '.HHHHHH.', '.HESSEH.', '..SSSS..', '.TTTTTT.', 'ATTTTTTA', 'ATTTTTTA', 'KTTTTTTK', '.PPPPPP.', '.PP..PP.', '.PP..PP.', '.FF..FF.'],
  SE: ['..HHHH..', '.HHHHHH.', '.HHSESE.', '..SSSSS.', '.TTTTTT.', '.TTTTTTA', 'ATTTTTTA', 'KTTTTTTK', '.PPPPPP.', '.PP..PP.', '.PP..PP.', '.FF..FFF'],
  E: ['..HHH...', '.HHHHH..', '.HHSES..', '..HSSS..', '..TTTT..', '..TTAT..', '..TTAT..', '..TTKT..', '..PPPP..', '..PPP...', '..PPP...', '..FFFF..'],
  NE: ['..HHHH..', '.HHHHHH.', '.HHHHHS.', '..HHSS..', '.TTTTTT.', 'ATTTTTT.', 'ATTTTTTA', 'KTTTTTTK', '.PPPPPP.', '.PP..PP.', '.PP..PP.', '.FF..FF.'],
  N: ['..HHHH..', '.HHHHHH.', '.HHHHHH.', '..HSSH..', '.TTTTTT.', 'ATTTTTTA', 'ATTTTTTA', 'KTTTTTTK', '.PPPPPP.', '.PP..PP.', '.PP..PP.', '.FF..FF.'],
  DOWN: ['.HHH.AA.....', 'HSSHTTTTPPPF', 'HESHTTTTPPPF', '.HHH.AA.....'],
};
const DIR_VIEW = [['E', false], ['SE', false], ['S', false], ['SE', true], ['E', true], ['NE', true], ['N', false], ['NE', false]];
function renderCharFrame(ctx, ox, oy, type, pal, dir, frame) {
  const [view, flip] = DIR_VIEW[dir];
  const grid = []; for (let y = 0; y < CELL; y++) grid.push(new Array(CELL).fill(null));
  const X0 = 4, Y0 = CY - 11; // esquina superior izquierda del personaje
  const setp = (x, y, c) => { if (flip) x = 7 - x; const gx = X0 + x, gy = Y0 + y; if (gx >= 0 && gy >= 0 && gx < CELL && gy < CELL && c) grid[gy][gx] = c; };
  const role = r => ({ H: pal.helmet ? pal.head : pal.hair, S: pal.skin, E: '#1a1418', T: pal.torso, A: pal.arms, K: pal.glove || pal.skin, P: pal.pants, F: pal.shoe, B: pal.pack })[r];
  if (frame === 'down') {
    const L = TPL.DOWN; const fl = dir >= 3 && dir <= 5;
    for (let y = 0; y < L.length; y++) for (let x = 0; x < 12; x++) { const ch = L[y][fl ? 11 - x : x]; if (ch !== '.') { const gx = 2 + x, gy = CY - 3 + y; grid[gy][gx] = role(ch); } }
  } else {
    let rows = TPL[view].map(r => r.split(''));
    const side = view === 'E', back = view === 'N' || view === 'NE';
    // cara: casco, visera, pasamontañas
    if (!back) {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
        if (pal.helmet && pal.visor && y === 2 && (rows[y][x] === 'S' || rows[y][x] === 'E')) rows[y][x] = 'V';
        if (pal.face && y === 3 && rows[y][x] === 'S') rows[y][x] = 'M';
      }
    }
    // marcha: piernas y brazos alternos
    const w = frame.startsWith('walk') ? +frame[4] : -1;
    if (w === 0 || w === 2) {
      if (side) { rows[9] = '..P..P..'.split(''); rows[10] = '.P....P.'.split(''); rows[11] = 'FF....FF'.split(''); const ar = w === 0 ? 5 : 2; for (let y = 5; y <= 7; y++) for (let x = 2; x <= 5; x++) if (rows[y][x] === 'A' || rows[y][x] === 'K') rows[y][x] = 'T'; rows[5][ar] = 'A'; rows[6][ar] = 'A'; rows[7][ar] = 'K'; }
      else { const L = w === 0 ? [1, 2] : [5, 6]; for (const x of L) { rows[11][x] = '.'; rows[10][x] = 'F'; }
        const up = w === 0 ? 7 : 0, dn = w === 0 ? 0 : 7; if (rows[5][up] === 'A') { rows[7][up] = 'A'; rows[8][up] = 'K'; } if (rows[5][dn] === 'A') { rows[5][dn] = '.'; rows[7][dn] = 'K'; rows[6][dn] = 'A'; } }
    }
    // ataque y defensa
    if (frame === 'windup') { if (side) { rows[5][4] = 'T'; rows[6][4] = 'T'; rows[7][4] = 'T'; rows[2][1] = 'K'; rows[3][1] = 'A'; rows[4][1] = 'A'; } else { rows[7][7] = '.'; rows[6][7] = '.'; rows[5][7] = 'A'; rows[4][7] = 'A'; rows[3][7] = 'K'; } }
    if (frame === 'strike') { if (side) { rows[5][4] = 'T'; rows[6][4] = 'T'; rows[7][4] = 'T'; rows[5][5] = 'A'; rows[5][6] = 'A'; rows[5][7] = 'K'; } else if (!back) { rows[7][7] = 'A'; rows[8][7] = 'A'; rows[9][7] = 'K'; } else { rows[3][7] = 'A'; rows[2][7] = 'K'; } }
    if (frame === 'cheer' && !side) { for (const x of [0, 7]) { rows[5][x] = '.'; rows[6][x] = '.'; rows[7][x] = '.'; rows[4][x] = 'A'; rows[3][x] = 'A'; rows[2][x] = 'K'; } } // brazos en alto: aplausos
    if (frame === 'cheer' && side) { rows[5][4] = 'T'; rows[6][4] = 'T'; rows[7][4] = 'T'; rows[3][4] = 'A'; rows[2][4] = 'A'; rows[1][4] = 'K'; }
    if (frame === 'block') { if (side) { rows[3][5] = 'K'; rows[4][5] = 'A'; rows[5][5] = 'A'; } else if (!back) { rows[5][0] = '.'; rows[6][0] = '.'; rows[7][0] = '.'; rows[5][7] = '.'; rows[6][7] = '.'; rows[7][7] = '.'; for (let x = 1; x <= 6; x++) rows[5][x] = 'A'; rows[5][3] = 'K'; rows[5][4] = 'K'; } }
    const dy = frame === 'hit' ? 0 : 0, dx = frame === 'hit' ? -1 : 0;
    for (let y = 0; y < 12; y++) for (let x = 0; x < 8; x++) { const ch = rows[y][x]; if (ch === '.') continue;
      let c = ch === 'V' ? pal.visor : ch === 'M' ? pal.face : role(ch); if (!c) continue;
      // luz desde el noroeste
      if ((ch === 'T' || ch === 'P') && x >= 5) c = shade(c, -0.2); if (ch === 'H' && y === 0) c = shade(c, 0.25); if (ch === 'T' && y === 4) c = shade(c, 0.12);
      setp(x + dx, y + dy, c); }
    // franja reflectante, brazalete, mochila
    if (pal.stripe) for (let x = 1; x <= 6; x++) if (side ? x >= 2 && x <= 5 : true) setp(x, 6, x >= 5 ? shade(pal.stripe, -0.15) : pal.stripe);
    if (pal.band && !side) setp(back ? 7 : 0, 6, pal.band);
    if (pal.pack) { if (back) for (let y = 5; y <= 8; y++) for (let x = 2; x <= 5; x++) setp(x, y, x >= 4 ? shade(pal.pack, -0.15) : pal.pack); else if (side) for (let y = 4; y <= 7; y++) setp(1, y, pal.pack); }
    if (pal.brim && !back) { setp(1, 2, shade(pal.head, -0.25)); setp(6, 2, shade(pal.head, -0.25)); }
    // accesorios
    if (pal.acc === 'shield') {
      if (view === 'S' || view === 'SE') { const x0 = view === 'S' ? 0 : 1; for (let y = 4; y <= 10; y++) for (let x = x0; x <= x0 + 7 - (view === 'SE' ? 1 : 0); x++) setp(x, y, y === 4 ? '#eaf6ff' : x === x0 || y === 10 ? '#6a8aa0' : (x + y) % 5 === 0 ? '#d0e6f4' : '#a6c4d8'); }
      else if (side) for (let y = 3; y <= 10; y++) { setp(6, y, '#a6c4d8'); setp(7, y, '#6a8aa0'); }
      else { for (let y = 5; y <= 9; y++) { setp(0, y, '#8aa8bc'); setp(7, y, '#6a8aa0'); } }
    }
    if (pal.acc === 'sign') { const sx = side ? 3 : 1; for (let y = -3; y <= -1; y++) for (let x = sx; x <= sx + 5; x++) setp(x, y, y === -2 && x > sx && x < sx + 5 ? pal.signTxt : pal.sign); setp(sx + 5, 0, '#8a6a40'); }
    if (pal.acc === 'drum' && !back) { const cx = side ? 5 : 2; for (let y = 6; y <= 8; y++) for (let x = cx; x <= cx + (side ? 2 : 3); x++) setp(x, y, y === 6 ? '#f0e0b8' : '#c03030'); }
    if (pal.acc === 'flag' || pal.acc === 'flagsmall' || pal.acc === 'bigflag') { const big = pal.acc === 'bigflag'; const pc = 7; for (let y = -4; y <= 7; y++) setp(pc, y, '#8a6a40'); const fw = big ? 4 : 3;
      const wave = (frame === 'walk1' || frame === 'walk3') ? 1 : 0;
      for (let y = -4; y <= -2 + (big ? 1 : 0); y++) for (let x = 1; x <= fw; x++) { const c = big && y === -3 ? '#ffffff' : pal.flag || pal.sign; const gy = y + ((x + wave) % 2 === 0 ? 1 : 0); setp(pc + x, gy, c); } }
  }
  // volcado + contorno
  const img = ctx.createImageData(CELL, CELL); const d = img.data; const mask = new Uint8Array(CELL * CELL);
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const c = grid[y][x]; if (!c) continue; const n = parseInt(c.slice(1), 16); const k = (y * CELL + x) * 4; d[k] = n >> 16; d[k + 1] = (n >> 8) & 255; d[k + 2] = n & 255; d[k + 3] = 255; mask[y * CELL + x] = 1; }
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { if (mask[y * CELL + x]) continue;
    if ((x > 0 && mask[y * CELL + x - 1] === 1) || (x < CELL - 1 && mask[y * CELL + x + 1] === 1) || (y > 0 && mask[(y - 1) * CELL + x] === 1) || (y < CELL - 1 && mask[(y + 1) * CELL + x] === 1)) { const k = (y * CELL + x) * 4; d[k] = 18; d[k + 1] = 14; d[k + 2] = 22; d[k + 3] = 255; mask[y * CELL + x] = 2; } }
  if (frame === 'hit') for (let k = 0; k < d.length; k += 4) if (d[k + 3] && mask[k / 4] === 1) { d[k] = 255 - (255 - d[k]) * 0.35; d[k + 1] = 255 - (255 - d[k + 1]) * 0.35; d[k + 2] = 255 - (255 - d[k + 2]) * 0.35; }
  ctx.putImageData(img, ox, oy);
}


const Sprites = {
  sheets: new Map(), props: new Map(), structs: new Map(), pieces: new Map(),
  variants: { manif: 10, bloc: 2, const: 2, apoyo: 2, anim: 4, vigia: 2, agentes: 3, escudos: 2, movil: 2, logistica: 2, infor: 2 },
  init() {
    for (const type in Sprites.variants) for (let v = 0; v < Sprites.variants[type]; v++) {
      const cv = document.createElement('canvas'); cv.width = CELL * FRAMES.length; cv.height = CELL * 8; const ctx = cv.getContext('2d');
      const pal = paletteFor(type, v);
      for (let dir = 0; dir < 8; dir++) FRAMES.forEach((fr, i) => renderCharFrame(ctx, i * CELL, dir * CELL, type, pal, dir, fr));
      Sprites.sheets.set(type + v, cv);
    }
    // iconos para la interfaz HTML (personaje mirando al sur)
    let css = '';
    for (const type in Sprites.variants) { const ic = document.createElement('canvas'); ic.width = CELL; ic.height = CELL; ic.getContext('2d').drawImage(Sprites.char(type, 1), FRAME_IX.walk0 * CELL, 2 * CELL, CELL, CELL, 0, 0, CELL, CELL); css += `.ico-${type}{background-image:url(${ic.toDataURL()})}`; }
    for (const t in STRUCT_TYPES) { const S = STRUCT_TYPES[t]; try { const sc = Sprites.struct({ type: t, w: S.w || 3, h: S.h || 1, built: true, hp: 1, maxhp: 1, fac: S.faction }); css += `.ico-s-${t}{background-image:url(${sc.toDataURL()});background-size:contain;background-repeat:no-repeat;background-position:center}`; } catch (e) { /* sin icono */ } }
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  },
  char(type, v) { return Sprites.sheets.get(type + (v % Sprites.variants[type])); },
  sils: new Map(),
  sil(type, v, col) { // silueta de un color para el contorno de resaltado
    const key = type + (v % Sprites.variants[type]) + col; let c = Sprites.sils.get(key); if (c) return c;
    const src = Sprites.char(type, v); c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); Sprites.sils.set(key, c); return c; },
  // ---------------------------------------------------- mobiliario
  prop(p) {
    const key = p.type + p.state + (p.rot ? 'r' : '') + (p.var % 4);
    let cv = Sprites.props.get(key); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = p.w * TILE + 4; cv.height = p.h * TILE + 6; const x = cv.getContext('2d');
    const R = mulberry32(hashStr(key)); const px = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    const W = p.w * TILE, H = p.h * TILE; const o = 2;
    switch (p.type) {
      case 'bench': if (p.state < 2) { px(o, o + 2, W - 1, 4, '#3a2a1a'); px(o, o + 2, W - 1, 1, '#8a5a32'); px(o, o + 4, W - 1, 1, '#7a4a28'); px(o, o + 6, 1, 1, '#222'); px(o + W - 2, o + 6, 1, 1, '#222'); if (p.state === 1) px(o + 3, o + 3, 2, 2, '#2a1a10'); } break;
      case 'lamp': if (p.state < 2) { px(o + 3, o + 3, 2, 2, '#202428'); px(o + 3, o, 2, 3, '#4a5058'); px(o + 2, o - 1, 4, 2, p.state ? '#5a5a40' : '#fff4b0'); } break;
      case 'bin': {
        const col = ['#2f6a3a', '#3a4a6a', '#6a5a2a', '#5a5a5a'][p.var % 4];
        if (p.state === 1) for (let k = 0; k < 9; k++) px(o + Math.floor(R() * (W + 2)) - 1, o + H - 1 + Math.floor(R() * 4), 1 + Math.floor(R() * 2), 1, ['#e8e0c8', '#6a8a4a', '#8a6a4a', '#d0d0d8'][k % 4]); // basura volcada
        if (p.state < 2) { px(o, o, W, H, OUTLINE); px(o + 1, o + 1, W - 2, H - 2, col); px(o + 1, o + 1, W - 2, 2, shade(col, 0.25)); px(o + 1, o + H - 3, W - 2, 1, shade(col, -0.35)); if (p.state === 1) { px(o + 2, o + 3, 2, 1, '#111'); px(o + 5, o + 5, 1, 1, '#111'); } }
        break; }
      case 'kiosk': { px(o, o, W, H, OUTLINE); px(o + 1, o + 1, W - 2, H - 2, '#2a5a4a'); px(o + 2, o + 2, W - 4, H - 4, '#3a7a62'); px(o + 3, o + 3, W - 6, 2, '#e8d8a0'); if (p.state) px(o + 4, o + 6, 3, 2, '#111'); break; }
      case 'car': {
        const col = ['#b03030', '#3050a0', '#d0d0d0', '#2a2a2a', '#d0a030', '#3a7a5a'][(p.var + (p.rot ? 2 : 0)) % 6];
        const burnt = p.state >= 2;
        const body = burnt ? '#2a2420' : col;
        x.save(); if (p.rot) { x.translate(cv.width, 0); x.rotate(Math.PI / 2); }
        const L = 2 * TILE, B = TILE; // coche horizontal L×B
        px(o, o, L, B, OUTLINE); px(o + 1, o + 1, L - 2, B - 2, body); px(o + 1, o + 1, L - 2, 1, shade(body, 0.3));
        px(o + 4, o + 2, 3, B - 4, burnt ? '#141010' : '#9ac0d8'); px(o + 10, o + 2, 3, B - 4, burnt ? '#141010' : '#7aa0b8'); px(o + 7, o + 2, 3, B - 4, shade(body, 0.12));
        px(o + L - 2, o + 1, 1, 2, burnt ? '#222' : '#fff8c0'); px(o + L - 2, o + B - 3, 1, 2, burnt ? '#222' : '#fff8c0'); px(o + 1, o + 1, 1, 2, burnt ? '#222' : '#c03030'); px(o + 1, o + B - 3, 1, 2, burnt ? '#222' : '#c03030');
        if (p.state === 1) { px(o + 8, o + 3, 1, 1, '#111'); px(o + 5, o + 4, 2, 1, '#111'); }
        if (burnt) for (let k = 0; k < 10; k++) px(o + 1 + Math.floor(R() * (L - 2)), o + 1 + Math.floor(R() * (B - 2)), 1, 1, R() < 0.5 ? '#4a3a30' : '#111');
        x.restore(); break; }
    }
    Sprites.props.set(key, cv); return cv;
  },
  // ---------------------------------------------------- tramo de barrera (12×16, la base en la fila inferior)
  piece(type, v, dmg) {
    const key = type + v + dmg; let cv = Sprites.pieces.get(key); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = 12; cv.height = 16; const x = cv.getContext('2d');
    const R = mulberry32(hashStr('pc' + key)); const px = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }; const rnd = a => a[Math.floor(R() * a.length)];
    if (type === 'valla') {
      px(0, 15, 12, 1, 'rgba(0,0,0,0.3)');
      for (let k = 1; k < 11; k += 2) px(k, 6, 1, 8, '#b8c0c8');
      px(0, 5, 12, 1, '#e8eef4'); px(0, 13, 12, 1, '#6a7480'); px(0, 5, 1, 10, '#56606c'); px(11, 5, 1, 10, '#56606c'); px(5, 9, 2, 2, '#3fa7ff');
    } else {
      const heavy = type === 'barr_r', top = heavy ? 4 : 10;
      const cols = heavy ? ['#6a6a6a', '#8a8a86', '#5a4a3a', '#2a2a2a', '#7a7a74', '#8a5a32'] : ['#8a5a32', '#a06a3a', '#6a6a6a', '#3a6a3a', '#7a4a2a', '#c0a060'];
      px(0, top, 12, 16 - top, OUTLINE);
      for (let k = 0; k < (heavy ? 22 : 10); k++) { const w = 2 + Math.floor(R() * 4), h = 1 + Math.floor(R() * 3); px(1 + Math.floor(R() * (11 - w)), top + 1 + Math.floor(R() * Math.max(1, 15 - top - h)), w, h, rnd(cols)); }
      if (heavy) for (let k = 0; k < 2; k++) { const a = 1 + Math.floor(R() * 7), b = top + 2 + Math.floor(R() * 6); px(a, b, 4, 3, '#1c1c1c'); px(a + 1, b + 1, 2, 1, '#3a3a3a'); }
      px(1, top, 10, 1, 'rgba(255,255,255,0.28)');
    }
    if (dmg) for (let k = 0; k < 10; k++) px(1 + Math.floor(R() * 10), 5 + Math.floor(R() * 10), 1, 1, R() < 0.5 ? '#1a1a1a' : '#3a3026');
    Sprites.pieces.set(key, cv); return cv;
  },
  // ---------------------------------------------------- estructuras
  struct(s) {
    const dmg = s.built && s.hp < s.maxhp * 0.5 ? 1 : 0;
    const key = s.type + (s.w > s.h ? 'h' : 'v') + dmg + (s.built ? 'b' : 'p');
    let cv = Sprites.structs.get(key); if (cv) return cv;
    const W = s.w * TILE, H = s.h * TILE;
    cv = document.createElement('canvas'); cv.width = W + 4; cv.height = H + 8; const x = cv.getContext('2d');
    const R = mulberry32(hashStr(key)); const px = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a + 2, b + 4, w, h); };
    const rnd = (a) => a[Math.floor(R() * a.length)];
    switch (s.type) {
      case 'barr_l': case 'barr_r': {
        const heavy = s.type === 'barr_r';
        const cols = heavy ? ['#6a6a6a', '#8a8a86', '#5a4a3a', '#2a2a2a', '#7a7a74'] : ['#8a5a32', '#a06a3a', '#6a6a6a', '#3a6a3a', '#7a4a2a', '#c0a060'];
        px(-1, -2, W + 2, H + 3, OUTLINE);
        for (let k = 0; k < (heavy ? 70 : 45); k++) { const w = 2 + Math.floor(R() * 4), h = 1 + Math.floor(R() * 3); const a = Math.floor(R() * (W - w)), b = Math.floor(R() * (H - h + 2)) - 2; px(a, b, w, h, rnd(cols)); }
        if (heavy) for (let k = 0; k < (W + H) / 6; k++) { const a = Math.floor(R() * (W - 4)), b = Math.floor(R() * Math.max(1, H - 3)); px(a, b, 4, 3, '#1c1c1c'); px(a + 1, b + 1, 2, 1, '#3a3a3a'); }
        px(0, -2, W, 1, 'rgba(255,255,255,0.25)');
        break; }
      case 'valla': {
        px(0, 0, W, H, 'rgba(0,0,0,0.25)');
        const horiz = s.w > s.h; const L = horiz ? W : H;
        for (let k = 0; k < L; k += 2) { if (horiz) { px(k, -3, 1, H + 2, '#b8c0c8'); } else { px(-1, k, W + 2, 1, '#b8c0c8'); } }
        if (horiz) { px(0, -3, W, 1, '#e8eef4'); px(0, H - 2, W, 1, '#6a7480'); for (let k = 2; k < W; k += 8) px(k, -1, 2, 2, '#3fa7ff'); }
        else { px(-1, 0, 1, H, '#e8eef4'); px(W, 0, 1, H, '#6a7480'); for (let k = 2; k < H; k += 8) px(2, k, 2, 2, '#3fa7ff'); }
        break; }
      case 'reunion': { px(0, 0, W, H, '#7a2a4a'); px(1, 1, W - 2, H - 2, '#e0457b'); for (let k = 2; k < W - 2; k += 3) px(k, 2, 1, H - 4, '#ff8fb5'); px(W / 2 - 1, -4, 1, 8, '#4a3a2a'); px(W / 2, -4, 5, 3, '#ffe14d'); break; }
      case 'apoyo_e': { px(0, 0, W, H, OUTLINE); px(1, 1, W - 2, H - 2, '#3a8a5a'); px(1, 1, W - 2, 3, '#5aba7a'); px(W / 2 - 1, H / 2 - 3, 2, 6, '#f4f4f4'); px(W / 2 - 3, H / 2 - 1, 6, 2, '#f4f4f4'); px(2, H - 4, 3, 2, '#3a7ad8'); px(W - 6, H - 4, 3, 2, '#3a7ad8'); break; }
      case 'olla': { px(1, 4, W - 2, H - 4, OUTLINE); px(2, 5, W - 4, H - 6, '#6a6a72'); px(2, 5, W - 4, 2, '#d8a040'); px(0, H - 2, W, 2, '#3a2a1a'); px(3, H - 3, 2, 2, '#ff8a20'); px(W - 5, H - 3, 2, 2, '#ffb030');
        px(4, 1, 1, 3, 'rgba(230,230,230,0.6)'); px(W - 6, 0, 1, 3, 'rgba(230,230,230,0.5)'); break; }
      case 'altavoz': { px(0, 2, W, H - 2, '#5a4a3a'); px(1, 3, W - 2, H - 4, '#7a6a52'); px(2, 0, 4, 5, OUTLINE); px(3, 1, 2, 3, '#555'); px(W - 6, 0, 4, 5, OUTLINE); px(W - 5, 1, 2, 3, '#555'); px(4, H - 5, W - 8, 3, '#ffe14d'); break; }
      case 'mando': { px(0, 0, W, H, OUTLINE); px(1, 1, W - 2, H - 2, '#2a4a7a'); px(1, 1, W - 2, 3, '#4a6aa0'); px(3, H / 2, W - 6, 2, '#e8eef4'); px(W / 2 - 1, 1, 2, 2, '#3fa7ff'); break; }
      case 'relevo_e': { px(0, 0, W, H, OUTLINE); px(1, 1, W - 2, H - 2, '#3a5a8a'); px(1, 1, W - 2, 3, '#5a7aaa'); px(W / 2 - 1, H / 2 - 3, 2, 6, '#e8eef4'); px(W / 2 - 3, H / 2 - 1, 6, 2, '#e8eef4'); break; }
    }
    if (dmg) for (let k = 0; k < (W * H) / 10; k++) px(Math.floor(R() * W), Math.floor(R() * H) - 1, 1, 1, R() < 0.5 ? '#1a1a1a' : '#3a3026');
    Sprites.structs.set(key, cv); return cv;
  },
};

// ---------------------------------------------------- fuente 3×5
const FONT3 = (() => {
  const g = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
    I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
    Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110',
    '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110', ' ': '000000000000000', '!': '010010010000010', '?': '110001010000010', '-': '000000111000000',
    '.': '000000000000010', ',': '000000000010100', '·': '000000010000000', "'": '010010000000000', ':': '000010000010000', '/': '001001010100100', '★': '010111010101000', '+': '000010111010000', '%': '101001010100101',
  };
  return g;
})();
// iconos de trazo de la interfaz (24×24)
const ICONS = {
  megafono: '<path d="M3 10v4h3l8 5V5l-8 5z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  megapol: '<path d="M3 10v4h3l8 5V5l-8 5z"/><path d="M19 7v6M19 16.5v.5"/>',
  vote: '<path d="M8 21v-5l-3-3V8.5a1.5 1.5 0 0 1 3 0V12V5.5a1.5 1.5 0 0 1 3 0V12V4.5a1.5 1.5 0 0 1 3 0V12V6.5a1.5 1.5 0 0 1 3 0V16l-2 5z"/>',
  arms: '<circle cx="6" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 8v7M12 8v7M18 8v7M3 11h18M4 21l2-6 2 6M10 21l2-6 2 6M16 21l2-6 2 6"/>',
  van: '<path d="M2 16V7h12v9M14 10h4l3 3v3h-7"/><circle cx="6" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 10h3M6.5 8.5v3"/>',
  rally: '<path d="M5 21V4h11l-2 3 2 3H5"/><path d="M13 17h8M18 14l3 3-3 3"/>',
  sit: '<circle cx="8" cy="5" r="2"/><path d="M8 8v6h7l2 6M8 10l5 1M5 21h4"/>',
  loc: '<path d="M4 20V9l8-5 8 5v11z"/><path d="M10 20v-6h4v6"/>', loc_gazte: '<path d="M4 20V10l8-6 8 6v10z"/><path d="M9 20v-5h6v5M12 4v-2M10 2h4"/>', loc_sindi: '<path d="M5 21V5h10l-2 3 2 3H7"/><path d="M5 21h4"/>',
  loc_vecin: '<circle cx="8" cy="8" r="2.5"/><circle cx="16" cy="8" r="2.5"/><path d="M3 20c0-4 2-6 5-6s5 2 5 6M11 20c0-4 2-6 5-6s5 2 5 6"/>', loc_radio: '<path d="M12 21V11"/><circle cx="12" cy="9" r="2"/><path d="M7 5a7 7 0 0 0 0 8M17 5a7 7 0 0 1 0 8M4 3a11 11 0 0 0 0 12M20 3a11 11 0 0 1 0 12"/>',
  loc_smash: '<path d="M4 20l9-9M13 11l-3-3 5-5 6 6-5 5z"/>',
  move: '<path d="M5 12h12M13 7l5 5-5 5"/>', fight: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>', hold: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>',
  stop: '<rect x="6" y="6" width="12" height="12"/>', regroup: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="1.5"/><circle cx="12" cy="20" r="1.5"/><circle cx="4" cy="12" r="1.5"/><circle cx="20" cy="12" r="1.5"/>',
  form: '<circle cx="5" cy="12" r="1.5"/><circle cx="10" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="20" cy="12" r="1.5"/>', stance: '<path d="M4 16a8 8 0 0 1 16 0M12 16l4-5"/>',
  deploy: '<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z"/>', split: '<path d="M12 4v6M12 10l-6 8M12 10l6 8"/>', merge: '<path d="M6 4l6 8 6-8M12 12v8"/>',
  build: '<path d="M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8"/>', abil: '<path d="M4 10v4h3l7 4V6l-7 4zM17 9a4 4 0 0 1 0 6"/>', fire: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 2-2 2-3 2 2 2 5 2 7 0 3-2 6-6 6z"/>',
  cancel: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', drone: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7 7l3 3h4l3-3M10 10v4h4v-4"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>', coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 9.5c0-1 1.3-1.5 3-1.5s3 .7 3 2-1.5 1.7-3 2-3 .8-3 2 1.3 2 3 2 3-.5 3-1.5"/>',
  brick: '<rect x="3" y="7" width="18" height="10"/><path d="M3 12h18M9 7v5M15 12v5"/>', nodes: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M8 6h8M7 8l4 8M17 8l-4 8"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>', siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 18h14M12 3v2M4 7l1.5 1M20 7l-1.5 1"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5l11 7-11 7z"/>',
  peace: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 12l-5.5 5.5M12 12l5.5 5.5"/>',
  opinion: '<path d="M4 5h16v10H10l-4 4v-4H4z"/>', plan: '<path d="M5 19l4-9 4 5 3-6 3 10"/><circle cx="9" cy="6" r="1.6"/>', dilute: '<circle cx="6" cy="7" r="1.6"/><circle cx="17" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="5" cy="18" r="1.6"/><circle cx="19" cy="17" r="1.6"/>', detain: '<circle cx="7" cy="14" r="4"/><circle cx="17" cy="14" r="4"/><path d="M11 14h2M7 10V6h10v4"/>',
};
function ico(n, cls) { return '<svg class="ico2' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
// dibujo mínimo de cada formación para los menús
const FORM_GLYPH = { linea: [[2, 9], [10, 9], [18, 9], [26, 9], [34, 9]], columna: [[18, 1], [18, 6], [18, 11], [18, 16], [18, 20]], cuna: [[18, 2], [12, 9], [24, 9], [6, 16], [30, 16]], bloque: [[11, 4], [18, 4], [25, 4], [11, 13], [18, 13], [25, 13]], dispersa: [[3, 3], [21, 5], [12, 12], [31, 15], [5, 18]] };
function formGlyph(f) { return '<svg class="fg" viewBox="0 0 40 22" aria-hidden="true">' + (FORM_GLYPH[f] || []).map(p => `<rect x="${p[0]}" y="${p[1]}" width="4" height="4" fill="currentColor"/>`).join('') + '</svg>'; }
function normTxt(s) { return s.replace(/[¡¿]/g, '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ñ/g, 'N'); }
function drawTiny(ctx, s, x, y, col, shadow) {
  s = normTxt(Settings.v.lang === 'eu' ? I18n.t(s) : s); let cx = Math.round(x); y = Math.round(y);
  for (const ch of s) { const gl = FONT3[ch] || FONT3['?'];
    for (let k = 0; k < 15; k++) if (gl[k] === '1') { if (shadow) { ctx.fillStyle = shadow; ctx.fillRect(cx + (k % 3), y + ((k / 3) | 0) + 1, 1, 1); } }
    ctx.fillStyle = col; for (let k = 0; k < 15; k++) if (gl[k] === '1') ctx.fillRect(cx + (k % 3), y + ((k / 3) | 0), 1, 1);
    cx += 4; }
}
function tinyWidth(s) { return normTxt(s).length * 4 - 1; }

