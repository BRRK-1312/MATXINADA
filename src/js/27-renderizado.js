// =====================================================================
// RENDERIZADO — resolución lógica reducida, ampliación sin suavizado
// =====================================================================
const R = {
  cv: null, ctx: null, buf: null, bctx: null, cam: { x: 0, y: 0, z: 3 }, terrain: null, sectorCv: null, mini: null, miniBase: null,
  init() {
    R.cv = document.getElementById('game'); R.ctx = R.cv.getContext('2d');
    R.buf = document.createElement('canvas'); R.bctx = R.buf.getContext('2d');
    R.mini = document.getElementById('minimap');
    window.addEventListener('resize', R.resize); R.resize();
  },
  resize() {
    R.cv.width = window.innerWidth; R.cv.height = window.innerHeight;
    R.ctx.imageSmoothingEnabled = false; R.fitBuf();
  },
  fitBuf() { const z = R.cam.z; R.buf.width = Math.ceil(R.cv.width / z) + 1; R.buf.height = Math.ceil(R.cv.height / z) + 1; R.bctx.imageSmoothingEnabled = false; },
  screenToWorld(sx, sy) { return [Math.floor(R.cam.x) + sx / R.cam.z, Math.floor(R.cam.y) + sy / R.cam.z]; },
  clampCam() { if (!G) return; const W = G.md.W * TILE, H = G.md.H * TILE; const vw = R.cv.width / R.cam.z, vh = R.cv.height / R.cam.z;
    const z = R.cam.z; R.cam.x = vw >= W ? (W - vw) / 2 : clamp(R.cam.x, -8 / z, W - vw + 8 / z); R.cam.y = vh >= H ? (H - vh) / 2 : clamp(R.cam.y, -(R.padT + 4) / z, H - vh + (R.padB + 8) / z); },
  padT: 0, padB: 0, labs: [], labT: new Set(),
  lab(x, y, w, h, txt) { if (R.cam.z <= 1.5) return false; if (txt && R.labT.has(txt)) return false;
    for (const q of R.labs) if (x < q[0] + q[2] + 2 && x + w + 2 > q[0] && y < q[1] + q[3] + 2 && y + h + 2 > q[1]) return false; R.labs.push([x, y, w, h]); if (txt) R.labT.add(txt); return true; }, // alto de las barras superior e inferior de la interfaz (px de pantalla)
  centerOn(x, y) { R.cam.x = x - R.cv.width / R.cam.z / 2; R.cam.y = y - (R.padT + (R.cv.height - R.padT - R.padB) / 2) / R.cam.z; R.clampCam(); },
  setZoom(z, ax, ay) { z = clamp(z, 1, 6); if (z === R.cam.z) return; const [wx, wy] = R.screenToWorld(ax, ay); R.cam.z = z; R.fitBuf(); R.cam.x = wx - ax / z; R.cam.y = wy - ay / z; R.clampCam(); },

  // ------------------------------------------------------------------ caché del terreno estático
  buildTerrain(g) {
    const md = g.md, W = md.W, H = md.H, PW = W * TILE, PH = H * TILE;
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const x = cv.getContext('2d');
    const img = x.createImageData(PW, PH); const d = img.data;
    const T = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H) ? T_PATIO : md.terr[ty * W + tx];
    const B = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H) ? 0 : md.bid[ty * W + tx];
    const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const ROOFS = ['#8a4a3a', '#9a5a42', '#6a6a70', '#5a5a62', '#7a6a5a', '#4a4a50', '#a0603e', '#7a7a7e', '#6a4a3a', '#8a7a62'].map(hex);
    const WALLS = ['#d8c8a8', '#c8b090', '#e0d4bc', '#b89a7a', '#c0b8a8', '#a88a6a'].map(hex);
    const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    // longitud de tramo de calzada para marcas viales
    const runs = (tx, ty, dx, dy) => { let n = 0; while (n < 9 && T(tx + dx * (n + 1), ty + dy * (n + 1)) === T_ROAD) n++; return n; };
    const roadInfo = new Int8Array(W * H);
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) if (md.terr[ty * W + tx] === T_ROAD) {
      const u = runs(tx, ty, 0, -1), dn = runs(tx, ty, 0, 1), l = runs(tx, ty, -1, 0), r = runs(tx, ty, 1, 0);
      const vs = u + dn + 1, hs = l + r + 1;
      if (vs >= 4 && vs <= 8 && hs >= vs * 2) roadInfo[ty * W + tx] = u === dn ? 1 : u === dn - 1 ? 2 : 0; // horizontal: 1 centro, 2 borde inferior
      else if (hs >= 4 && hs <= 8 && vs >= hs * 2) roadInfo[ty * W + tx] = l === r ? 3 : l === r - 1 ? 4 : 0;
    }
    for (let Y = 0; Y < PH; Y++) {
      const ty = (Y / TILE) | 0, ly = Y % TILE;
      for (let X = 0; X < PW; X++) {
        const tx = (X / TILE) | 0, lx = X % TILE; const i = ty * W + tx; const t = md.terr[i]; const n = hash(X, Y);
        let c;
        switch (t) {
          case T_ROAD: { const v = 58 + (n * 10 | 0) - (n < 0.04 ? 10 : 0); c = [v, v + 3, v + 9];
            const ri = roadInfo[i];
            if ((ri === 1 && ly === 4 || ri === 2 && ly === 7) && (X % 12) < 6) c = [196, 196, 180];
            if ((ri === 3 && lx === 4 || ri === 4 && lx === 7) && (Y % 12) < 6) c = [196, 196, 180];
            const nb = (dx, dy) => T(tx + dx, ty + dy) === T_WALK || T(tx + dx, ty + dy) === T_PLAZA;
            if ((ly === 0 && nb(0, -1)) || (ly === 7 && nb(0, 1)) || (lx === 0 && nb(-1, 0)) || (lx === 7 && nb(1, 0))) c = [44, 46, 50];
            break; }
          case T_WALK: { const v = 150 + (n * 12 | 0); c = [v, v - 3, v - 12]; if ((X % 4 === 0) || (Y % 4 === 0)) c = [v - 16, v - 19, v - 26];
            const nb = (dx, dy) => T(tx + dx, ty + dy) === T_ROAD; if ((ly === 7 && nb(0, 1)) || (ly === 0 && nb(0, -1)) || (lx === 7 && nb(1, 0)) || (lx === 0 && nb(-1, 0))) c = [186, 182, 170]; break; }
          case T_PLAZA: { const off = ((Y >> 2) & 1) * 2; const v = 168 + (n * 14 | 0); c = [v, v - 14, v - 44]; if (((X + off) % 4 === 0) || (Y % 4 === 0)) c = [v - 22, v - 34, v - 60]; break; }
          case T_FOOT: { const v = 160 + (n * 12 | 0); c = [v, v - 10, v - 30]; if ((X + Y) % 5 === 0) c = [v - 20, v - 28, v - 46]; break; }
          case T_GRASS: { const v = n; c = v < 0.33 ? [58, 112, 53] : v < 0.66 ? [64, 122, 58] : [72, 134, 64]; if (n > 0.985) c = n > 0.993 ? [230, 220, 120] : [220, 140, 170]; break; }
          case T_PATIO: { const v = 112 + (n * 16 | 0); c = [v + 6, v, v - 10]; if (md.closed[i]) { c = [v - 30, v - 34, v - 40]; if ((X + Y) % 6 === 0) c = [v - 46, v - 50, v - 56]; } break; }
          case T_WATER: { const w = Math.sin(X * 0.35 + Y * 0.9) + Math.sin(X * 0.13 - Y * 0.4); c = [38, 86 + (w * 6 | 0), 140 + (w * 8 | 0)]; if (w > 1.6) c = [90, 150, 196];
            const nb = (dx, dy) => T(tx + dx, ty + dy) !== T_WATER; if ((ly === 0 && nb(0, -1)) || (ly === 7 && nb(0, 1)) || (lx === 0 && nb(-1, 0)) || (lx === 7 && nb(1, 0))) c = [120, 116, 104]; break; }
          case T_BUILD: {
            const b = md.bid[i]; const hb = hash(b, 77); const roof = ROOFS[(hb * ROOFS.length) | 0]; const style = (hash(b, 13) * 3) | 0;
            const below = T(tx, ty + 1) !== T_BUILD || B(tx, ty + 1) === 0;
            if (below && ly >= 5) { // fachada sur
              const wall = WALLS[(hash(b, 5) * WALLS.length) | 0]; c = wall.slice();
              if (ly === 5) c = wall.map(v => v * 0.75);
              else if ((lx === 2 || lx === 5) && ly === 6) c = [70, 90, 110];
              if (ly === 7) c = wall.map(v => v * 0.62);
            } else {
              c = roof.slice(); const k = 0.92 + n * 0.12;
              if (style === 0 && (Y % 3 === 0)) c = c.map(v => v * 0.82); // tejas
              if (style === 1 && ((X + Y) % 7 === 0)) c = c.map(v => v * 0.88); // plano con grava
              if (style === 2 && (X % 4 === 0)) c = c.map(v => v * 0.86); // chapa
              c = c.map(v => v * k);
              const up = B(tx, ty - 1) !== b, lf = B(tx - 1, ty) !== b, rt = B(tx + 1, ty) !== b;
              if (ly === 0 && up || lx === 0 && lf) c = c.map(v => Math.min(255, v * 1.35));
              else if (lx === 7 && rt) c = c.map(v => v * 0.6);
              // detalles de azotea
              const dh = hash(tx, ty * 3 + b);
              if (!up && !lf && !rt && dh < 0.03 && lx > 1 && lx < 5 && ly > 1 && ly < 4) c = [52, 48, 46];
              else if (!up && !lf && !rt && dh > 0.985 && lx > 0 && lx < 6 && ly > 1 && ly < 4) c = [150, 154, 160];
              else if (!up && dh > 0.96 && dh < 0.968 && lx > 2 && lx < 6 && ly > 1 && ly < 4) c = [120, 170, 200];
            }
            break; }
          default: c = [255, 0, 255];
        }
        // sombra de los edificios hacia el sureste
        if (t !== T_BUILD && t !== T_WATER) { const sx = ((X - 3) / TILE) | 0, sy = ((Y - 3) / TILE) | 0; if (X >= 3 && Y >= 3 && md.terr[sy * W + sx] === T_BUILD && md.terr[sy * W + sx] !== undefined) c = c.map(v => v * 0.72); }
        const k = (Y * PW + X) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // pasos de peatones
    x.fillStyle = '#d8d8cc';
    for (const cr of md.crossings) {
      const pxp = -cr.uy, pyp = cr.ux; // perpendicular a la calle
      for (let t = -cr.w / 2 + 1; t <= cr.w / 2 - 1; t += 3) for (let l = -2; l <= 2; l++) for (let wdt = 0; wdt < 2; wdt++) {
        const X = Math.round(cr.x + pxp * (t + wdt * 0.6) + cr.ux * l), Y = Math.round(cr.y + pyp * (t + wdt * 0.6) + cr.uy * l);
        const tx = (X / TILE) | 0, ty = (Y / TILE) | 0; if (T(tx, ty) === T_ROAD) x.fillRect(X, Y, 1, 1);
      }
    }
    // carteles en fachadas
    const R2 = mulberry32(g.cfg.seed ^ 0xc0ffee);
    for (let ty = 0; ty < H - 1; ty++) for (let tx = 1; tx < W - 1; tx++) { const i = ty * W + tx; if (md.terr[i] === T_BUILD && md.terr[i + W] !== T_BUILD && R2() < 0.025) {
      const cols = ['#e0457b', '#ffe14d', '#3fa7ff', '#ffffff', '#7dffb0']; x.fillStyle = cols[(R2() * cols.length) | 0]; x.fillRect(tx * TILE + 1, ty * TILE + 5, 3, 2); x.fillStyle = '#202020'; x.fillRect(tx * TILE + 2, ty * TILE + 6, 1, 1); } }
    // árboles
    for (const tr of g.trees) { x.fillStyle = 'rgba(0,0,0,0.28)'; R.pixCircle(x, tr.x + 2, tr.y + 2, tr.r); }
    for (const tr of g.trees) { const base = ['#2f6a2a', '#3a7a32', '#2a5a2a', '#447a3a'][tr.v]; x.fillStyle = OUTLINE; R.pixCircle(x, tr.x, tr.y, tr.r + 1); x.fillStyle = base; R.pixCircle(x, tr.x, tr.y, tr.r); x.fillStyle = shade(base, 0.25); R.pixCircle(x, tr.x - 1, tr.y - 1, tr.r - 2); x.fillStyle = shade(base, 0.45); R.pixCircle(x, tr.x - 2, tr.y - 2, Math.max(1, tr.r - 4)); }
    // nombres de calles y plazas
    const boxes = [];
    const tryLabel = (s, X, Y, col) => { const w = tinyWidth(s); const bx = Math.round(X - w / 2), by = Math.round(Y - 2); if (bx < 2 || by < 2 || bx + w > PW - 2 || by + 6 > PH - 2) return; for (const b of boxes) if (bx < b[2] + 10 && bx + w + 10 > b[0] && by < b[3] + 6 && by + 12 > b[1]) return; boxes.push([bx, by, bx + w, by + 6]); drawTiny(x, s, bx, by, col, 'rgba(0,0,0,0.6)'); };
    for (const L of md.labels) tryLabel(L.text, L.x * TILE, L.y * TILE, '#fff4d0');
    const seen = new Set();
    for (const f of md.vmap.feats) if (f.k === 'r' && f.n && f.c === 'car') { if (seen.has(f.n) && R2() < 0.6) continue; seen.add(f.n);
      let best = 0, bi = 0; for (let i = 0; i + 3 < f.p.length; i += 2) { const dx = f.p[i + 2] - f.p[i], dy = f.p[i + 3] - f.p[i + 1]; const L = Math.abs(dx) - Math.abs(dy) * 2; if (L > best) { best = L; bi = i; } }
      if (best * TILE / M_PER_TILE > tinyWidth(f.n) + 8) tryLabel(f.n, (f.p[bi] + f.p[bi + 2]) / 2 / M_PER_TILE * TILE, (f.p[bi + 1] + f.p[bi + 3]) / 2 / M_PER_TILE * TILE, '#d8dce0'); }
    R.terrain = cv; R.terrainG = g;
    R.buildMiniBase(g);
    g.sectorOwnDirty = true;
  },
  pixCircle(x, cx, cy, r) { for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.6)); x.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1); } },
  buildMiniBase(g) {
    const md = g.md, W = md.W, H = md.H; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); const img = x.createImageData(W, H);
    const cols = { [T_GRASS]: [60, 120, 56], [T_ROAD]: [70, 72, 80], [T_WALK]: [140, 136, 126], [T_PLAZA]: [170, 150, 110], [T_BUILD]: [120, 80, 64], [T_WATER]: [40, 90, 150], [T_PATIO]: [100, 96, 88], [T_FOOT]: [160, 150, 126] };
    for (let i = 0; i < W * H; i++) { const c = cols[md.terr[i]] || [0, 0, 0]; img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255; }
    x.putImageData(img, 0, 0); R.miniBase = cv;
    R.mini.width = W; R.mini.height = H;
    const sc = Math.min(236 / W, 144 / H); /* cabe en la barra inferior */ R.mini.style.width = Math.round(W * sc) + 'px'; R.mini.style.height = Math.round(H * sc) + 'px';
  },
  buildSectorLayer(g) {
    const W = g.md.W, H = g.md.H; const cv = R.sectorCv || document.createElement('canvas'); cv.width = W * TILE; cv.height = H * TILE; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    const tint = document.createElement('canvas'); tint.width = W; tint.height = H; const tx = tint.getContext('2d'); const img = tx.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const s = g.sid[i]; if (s < 0) continue; const S = g.sectors[s]; let c = null;
      if (S.locked) c = [20, 20, 30, 70]; else if (S.owner === 'rev') c = [224, 69, 123, 22]; else if (S.owner === 'pol') c = [63, 167, 255, 22];
      if (c) { img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = c[3]; } }
    tx.putImageData(img, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(tint, 0, 0, W * TILE, H * TILE);
    // bordes punteados
    for (let ty = 0; ty < H; ty++) for (let tX = 0; tX < W; tX++) { const i = ty * W + tX; const s = g.sid[i]; if (s < 0) continue;
      const col = g.sectors[s].owner ? FACTIONS[g.sectors[s].owner].light : '#e8e0c8';
      x.fillStyle = col;
      if (tX < W - 1 && g.sid[i + 1] >= 0 && g.sid[i + 1] !== s) for (let k = 0; k < TILE; k += 2) x.fillRect(tX * TILE + 7, ty * TILE + k, 1, 1);
      if (ty < H - 1 && g.sid[i + W] >= 0 && g.sid[i + W] !== s) for (let k = 0; k < TILE; k += 2) x.fillRect(tX * TILE + k, ty * TILE + 7, 1, 1); }
    R.sectorCv = cv; R.sectorMini = tint;
  },

  // ------------------------------------------------------------------ fotograma
  frame(g, alpha) {
    const b = R.bctx, z = R.cam.z; const ox = Math.floor(R.cam.x), oy = Math.floor(R.cam.y);
    const vw = R.buf.width, vh = R.buf.height;
    if (g.sectorOwnDirty) { R.buildSectorLayer(g); g.sectorOwnDirty = false; }
    b.fillStyle = '#16141a'; b.fillRect(0, 0, vw, vh);
    b.drawImage(R.terrain, ox, oy, vw, vh, 0, 0, vw, vh);
    b.save(); b.translate(-ox, -oy);
    const inView = (x, y, m) => x > ox - m && x < ox + vw + m && y > oy - m && y < oy + vh + m;
    // escombros
    for (const d of g.debris) { if (!inView(d.x * TILE, d.y * TILE, 30)) continue; const Rr = mulberry32(d.seed); for (let k = 0; k < d.w * d.h * 14; k++) { b.fillStyle = ['#6a6258', '#8a8070', '#4a443c', '#9a6a3a', '#5a5a60'][(Rr() * 5) | 0]; b.fillRect(d.x * TILE + ((Rr() * d.w * TILE) | 0), d.y * TILE + ((Rr() * d.h * TILE) | 0), 1 + (Rr() * 2 | 0), 1 + (Rr() * 2 | 0)); } }
    // huellas en el suelo
    Pickup.draw(b, g, inView);
    if (g.ground) for (const q of g.ground) { const X = q[1], Y = q[2]; if (!inView(X, Y, 8)) continue;
      switch (q[0]) {
        case 'flyer': b.fillStyle = ['#f0ece0', '#ffe14d', '#ff8fb5', '#e8e8f0'][q[3] & 3]; b.fillRect(X, Y, 2, 1); break;
        case 'bottle': b.fillStyle = q[3] & 1 ? '#3a7a3a' : '#7a4a20'; b.fillRect(X, Y, 1, 2); b.fillStyle = '#c8e0c8'; b.fillRect(X + 1, Y + 1, 1, 1); break;
        case 'burn': b.fillStyle = 'rgba(20,14,10,0.45)'; b.fillRect(X - 3, Y - 1, 7, 3); b.fillRect(X - 2, Y - 2, 5, 5); break;
        case 'tape': { const a = (q[3] & 3) * 0.6; for (let k = -7; k <= 7; k++) { b.fillStyle = (k + 7) % 4 < 2 ? '#ffd21a' : '#1a1a1a'; b.fillRect(Math.round(X + Math.cos(a) * k), Math.round(Y + Math.sin(a) * k), 1, 1); } break; }
        case 'sign': b.fillStyle = OUTLINE; b.fillRect(X - 1, Y - 1, 5, 4); b.fillStyle = q[3] & 1 ? '#ffe14d' : '#f4f0e0'; b.fillRect(X, Y, 3, 2); b.fillStyle = '#c0305a'; b.fillRect(X, Y + 1, 2, 1); break;
      } }
    // decoraciones en fachadas
    for (const dc of g.decals) { const X = dc.tx * TILE, Y = dc.ty * TILE; if (!inView(X, Y, 20)) continue;
      if (dc.kind === 'soot') { b.fillStyle = 'rgba(20,16,14,0.55)'; for (let k = 0; k < 10; k++) b.fillRect(X + ((dc.v * 3 + k * 5) % 8), Y + 2 + ((k * 7 + dc.v) % 6), 2, 1); }
      else if (dc.kind === 'crack') { b.fillStyle = '#4a3a30'; b.fillRect(X + 2, Y + 5, 1, 1); b.fillRect(X + 3, Y + 6, 1, 1); b.fillRect(X + 4, Y + 6, 2, 1); }
      else if (dc.kind === 'graf') { const s = dc.text; const w = tinyWidth(s); drawTiny(b, s, X + 4 - Math.min(w, 22) / 2, Y + 3, dc.color); }
      else if (dc.kind === 'poster') { const px = X + 1 + (dc.v % 3); b.fillStyle = '#f2ede0'; b.fillRect(px, Y + 1, 5, 6); b.fillStyle = dc.color; b.fillRect(px, Y + 1, 5, 2); b.fillStyle = '#2a2024'; b.fillRect(px + 1, Y + 4, 3, 1); b.fillRect(px + 1, Y + 6, 2, 1); }
      else if (dc.kind === 'sticker') { b.fillStyle = dc.color; b.fillRect(X + 2 + (dc.v % 4), Y + 3 + (dc.v % 2) * 2, 2, 2); }
      else if (dc.kind === 'clean') { b.fillStyle = 'rgba(205,200,188,0.45)'; b.fillRect(X, Y + 2, 8, 4); b.fillStyle = 'rgba(255,79,139,0.35)'; b.fillRect(X + 1 + (dc.v % 5), Y + 3, 2, 1); } }
    // capa de sectores
    if (Settings.v.sectors) b.drawImage(R.sectorCv, ox, oy, vw, vh, ox, oy, vw, vh);
    // puntos de aparición
    for (const f of ['rev', 'pol']) for (const sp of g.fac[f].spawns) { const X = sp.tx * TILE, Y = sp.ty * TILE; if (!inView(X, Y, 20)) continue; b.fillStyle = FACTIONS[f].color; b.fillRect(X - 3, Y + 3, 14, 1); b.fillRect(X - 3, Y - 3, 1, 7); b.fillRect(X + 10, Y - 3, 1, 7); }
    R.drawBalconies(b, g, inView); R.drawVans(b, g, inView); Civ.draw(b, g, inView);
    // listas ordenadas por Y
    const P = g.cfg.faction; const list = [];
    for (const p of g.props) if (p.state < 3 && inView(p.x * TILE, p.y * TILE, 24)) list.push([p.y * TILE + p.h * TILE, 0, p]);
    for (const s of g.structs) { if (!(s.fac === P || s.seen[P] || g.demo || g.editor || g.seeAll)) continue;
      if (s.line) { if (!inView((s.x + s.w / 2) * TILE, (s.y + s.h / 2) * TILE, (s.w + s.h) * TILE / 2 + 30)) continue; for (let k = 0; k < s.cells.length; k++) list.push([(((s.cells[k] / g.md.W) | 0) + 1) * TILE - 1, 5, s, k]); }
      else if (inView(s.x * TILE, s.y * TILE, 40)) list.push([(s.y + s.h) * TILE - 2, 1, s]); }
    for (const m of g.members) if (!m.dead && inView(m.x, m.y, 16) && (m.fac === P || m.g.vis[P] || g.demo || g.editor || g.seeAll)) list.push([m.y, 2, m]);
    for (const L of g.leavers) if (inView(L.x, L.y, 16) && (L.fac === P || g.demo || Vis.seesPx(g, P, L.x, L.y))) list.push([L.y, 3, L]);
    for (const n of g.npcs || []) if (inView(n.x, n.y, 16)) list.push([n.y, 6, n]);
    list.sort((a, c) => a[0] - c[0]);
    R.drawAreas(b, g, list, ox, oy, vw, vh);
    for (const gr of g.groups) if (gr.mass && !gr.dead && (gr.fac === P || gr.vis[P] || g.demo || g.editor || g.seeAll)) Mass.draw(b, g, gr, inView);
    // marcas de selección bajo los pies
    const selSet = new Set(g.sel);
    const ack = UI.clickFx && performance.now() - UI.clickFx.t < 220;
    for (const it of list) if (it[1] === 2 && selSet.has(it[2].g)) { const m = it[2]; b.fillStyle = ack ? '#fff' : FACTIONS[m.fac].light; b.fillRect(Math.round(m.x) - 3 - (ack ? 1 : 0), Math.round(m.y) + 3, ack ? 9 : 7, 1); b.fillRect(Math.round(m.x) - 2, Math.round(m.y) + 4, 5, 1); }
    // proyecto de construcción y sector: indicadores de suelo
    for (const it of list) {
      const o = it[2];
      if (it[1] === 0) { const cv = Sprites.prop(o); b.drawImage(cv, o.x * TILE - 2, o.y * TILE - 2); }
      else if (it[1] === 1) R.drawStruct(b, g, o);
      else if (it[1] === 5) R.drawLineCell(b, g, o, it[3]);
      else if (it[1] === 2) R.drawMember(b, o, g);
      else if (it[1] === 6) Npc.draw(b, o);
      else { const sh = Sprites.char(o.type, o.var); const fr = FRAME_IX['walk' + (Math.floor(o.phase) & 3)]; b.globalAlpha = clamp(1 - o.t / 6, 0, 1) * 0.85; b.drawImage(sh, fr * CELL, o.dir * CELL, CELL, CELL, Math.round(o.x) - CX, Math.round(o.y) - CY, CELL, CELL); b.globalAlpha = 1; }
    }
    // barreras: barra de integridad, frente y selección
    for (const s of g.structs) if (s.line && (s.fac === P || s.seen[P] || g.demo || g.editor || g.seeAll)) R.drawLineOverlay(b, g, s, inView);
    R.drawClash(b, list);
    // letreros sobre la gente: primero se reservan las etiquetas de grupo; pancartas y consignas solo si caben, sin repetir texto y no con la cámara lejos
    R.labs = []; R.labT = new Set();
    for (const gr of g.groups) { if (gr.dead || !gr.alive || !(g.sel.includes(gr) || UI.hoverGroup === gr || Settings.v.labels)) continue; let top = gr.y; for (const m of gr.members) if (!m.down) top = Math.min(top, m.y); R.labs.push([Math.round(gr.x) - 18, Math.round(top) - 27, 36, 13]); }
    { const pm = g.chars && g.chars.lostT == null ? Chars.port(g) : null; if (pm) R.labs.push([Math.round(pm.x) - 14, Math.round(pm.y) - 28, 28, 16]); }
    // pancartas de la animación
    for (const gr of g.groups) if (gr.type === 'anim' && !gr.dead && gr.members.length >= 2 && (gr.fac === P || gr.vis[P] || g.demo || g.editor || g.seeAll)) { const a = gr.members[0], c = gr.members[1]; if (a.down || c.down || dist(a.x, a.y, c.x, c.y) > 18 || !inView(a.x, a.y, 30)) continue;
      const txt = BANNERS[(gr.id + Math.floor(g.t / 20)) % BANNERS.length]; const x0 = Math.round(Math.min(a.x, c.x)), x1 = Math.round(Math.max(a.x, c.x)); const y0 = Math.round((a.y + c.y) / 2) - 21; const w = Math.max(x1 - x0, tinyWidth(txt) + 4);
      if (R.lab(x0 - 1, y0 - 1, w + 2, 9, txt)) { b.fillStyle = OUTLINE; b.fillRect(x0 - 1, y0 - 1, w + 2, 9); b.fillStyle = '#f4f0e0'; b.fillRect(x0, y0, w, 7); drawTiny(b, txt, x0 + 2, y0 + 1, '#c0305a'); } }
    // cabecera de los grupos grandes de manifestantes, consignas en bocadillo y bengalas de la marcha
    for (const gr of g.groups) { if (gr.type !== 'manif' || gr.dead || !(gr.fac === P || gr.vis[P] || g.demo || g.editor || g.seeAll) || !inView(gr.x, gr.y, 50)) continue;
      const live = gr.members.filter(m => !m.down && !m.dead); if (live.length < 10) continue; const hx = Math.cos(gr.head), hy = Math.sin(gr.head), front = m => (m.x - gr.x) * hx + (m.y - gr.y) * hy, side = m => (m.x - gr.x) * -hy + (m.y - gr.y) * hx;
      const fr = live.slice().sort((a, c) => front(c) - front(a)).slice(0, 6).sort((a, c) => side(a) - side(c)), a = fr[0], c = fr[fr.length - 1];
      if (gr.combatT <= 0 && dist(a.x, a.y, c.x, c.y) > 10 && dist(a.x, a.y, c.x, c.y) < 46) { const pool = g.phase && g.phase.k === 'desal' ? BANNERS_CTX.desal : (g.night || 0) >= 0.5 ? BANNERS_CTX.night : g.h && g.h.stage === 'marcha' ? BANNERS_CTX.march : BANNERS;
        const txt = pool[(gr.id + Math.floor(g.t / 25)) % pool.length], x0 = Math.round(Math.min(a.x, c.x)), w = Math.max(Math.round(Math.abs(a.x - c.x)), tinyWidth(txt) + 6), y0 = Math.round((a.y + c.y) / 2) - 22;
        if (R.lab(x0 - 1, y0 - 1, w + 2, 10, txt)) { b.fillStyle = OUTLINE; b.fillRect(x0 - 1, y0 - 1, w + 2, 10); b.fillStyle = '#1a1418'; b.fillRect(x0, y0, w, 8); b.fillStyle = '#ff4f8b'; b.fillRect(x0, y0 + 7, w, 1); drawTiny(b, txt, x0 + Math.round((w - tinyWidth(txt)) / 2), y0 + 2, '#f4f0e0');
        b.fillStyle = '#6a5a4a'; b.fillRect(Math.round(a.x), y0 + 8, 1, 10); b.fillRect(Math.round(c.x), y0 + 8, 1, 10); } }
      const ph = (g.t + gr.id * 7) % 22; // consigna: unos segundos de cada veintidós
      if (ph < 2.6 && gr.combatT <= 0 && gr.morale > 55) { const t = CHANTS[(gr.id + Math.floor(g.t / 22)) % CHANTS.length], tw = tinyWidth(t), bx = Math.round(gr.x - tw / 2) - 3, by = Math.round(gr.y) - 44;
        if (R.lab(bx - 1, by - 1, tw + 8, 13, null)) { b.fillStyle = OUTLINE; b.fillRect(bx - 1, by - 1, tw + 8, 11); b.fillStyle = '#ffffff'; b.fillRect(bx, by, tw + 6, 9); b.fillRect(bx + 4, by + 9, 2, 2); b.fillRect(bx + 5, by + 11, 1, 1); drawTiny(b, t, bx + 3, by + 2, '#1a1418'); } }
      if (!Settings.v.lowFx && live.length >= 20 && gr.combatT <= 0 && !g.paused) { const f = live[gr.id % live.length]; b.fillStyle = (performance.now() / 90 | 0) & 1 ? '#ff3050' : '#ffb0c0'; b.fillRect(Math.round(f.x) + 2, Math.round(f.y) - 13, 2, 2);
        if (Math.random() < 0.1) Fx.add(g, { k: 'puff', x: f.x + 3, y: f.y - 12, z: 0, vx: (Math.random() - 0.5) * 5 + (g.wind ? g.wind.x * 8 : 0), vy: -6 - Math.random() * 4, vz: 0, t: 0, T: 2.2 + Math.random(), c: Math.random() < 0.5 ? '#ff6f9a' : '#ff9ab8', r: 3 + Math.random() * 2 }); } }
    // brasas en el suelo bajo los focos de fuego
    for (const f of g.fires) { if (!inView(f.x, f.y, 30)) continue; const fl = Math.floor(performance.now() / 120); const r = Math.round(f.r * Math.min(1, f.t / 2));
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const h = (dx * 7 + dy * 13 + fl) & 7; if (h > 2) continue; const X = Math.round(f.x) + dx, Y = Math.round(f.y) + dy; if (g.md.terr[Math.floor(Y / TILE) * g.md.W + Math.floor(X / TILE)] === T_BUILD) continue; b.fillStyle = h === 0 ? '#ffd040' : h === 1 ? '#ff7a20' : '#a02a10'; b.fillRect(Math.round(f.x) + dx, Math.round(f.y) + dy, 1, 1); } }
    // nubes de humo, fuego, proyectiles y partículas
    for (const p of g.particles) { if (!inView(p.x, p.y, 30)) continue;
      if (p.k === 'p') { b.fillStyle = p.c; b.fillRect(Math.round(p.x), Math.round(p.y - p.z), 1, 1); }
      else if (p.k === 'puff') { const k = p.t / p.T; const r = Math.round(p.r * (0.6 + k)); b.fillStyle = p.c; b.globalAlpha = (1 - k) * 0.75; R.pixCircle(b, Math.round(p.x), Math.round(p.y - k * 6), r); b.globalAlpha = 1; }
      else if (p.k === 'flame') { const k = p.t / p.T; b.fillStyle = k < 0.3 ? '#fff0a0' : k < 0.6 ? '#ffb030' : '#e04a20'; b.fillRect(Math.round(p.x), Math.round(p.y - p.z), k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1); }
      else if (p.k === 'text') drawTiny(b, p.s, p.x - tinyWidth(p.s) / 2, p.y - p.t * 10, p.c, '#000');
      else if (p.k === 'arrest') { // dos agentes se llevan a la persona detenida
        const fr = FRAME_IX['walk' + (Math.floor(p.t * 8) & 3)], X = Math.round(p.x) - CX, Y = Math.round(p.y) - CY; b.globalAlpha = p.t > p.T - 0.6 ? Math.max(0, (p.T - p.t) / 0.6) : 1;
        b.drawImage(Sprites.char('agentes', p.v1), fr * CELL, p.dir * CELL, CELL, CELL, X - 5, Y - 1, CELL, CELL); b.drawImage(Sprites.char(p.ty, p.v), fr * CELL, p.dir * CELL, CELL, CELL, X, Y, CELL, CELL); b.drawImage(Sprites.char('agentes', p.v2), fr * CELL, p.dir * CELL, CELL, CELL, X + 5, Y + 1, CELL, CELL); b.globalAlpha = 1; }
      else if (p.k === 'ring') { const r = Math.round(p.r * (p.t / p.T)); b.fillStyle = p.c; for (let a = 0; a < 40; a++) b.fillRect(Math.round(p.x + Math.cos(a / 40 * 6.283) * r), Math.round(p.y + Math.sin(a / 40 * 6.283) * r * 0.7), 1, 1); } }
    for (const pr of g.projectiles) { const X = Math.round(pr.x), Y = Math.round(pr.y - pr.z);
      b.fillStyle = 'rgba(0,0,0,0.35)'; b.fillRect(X - 1, Math.round(pr.y) + 6, pr.kind === 'stone' ? 2 : 3, 1);
      if (pr.kind === 'stone') { b.fillStyle = '#9a9488'; b.fillRect(X, Y, 2, 2); b.fillStyle = '#d0c8b8'; b.fillRect(X, Y, 1, 1); }
      else if (pr.kind === 'molotov') { b.fillStyle = '#3a7a3a'; b.fillRect(X - 1, Y, 2, 3); b.fillStyle = '#6ab06a'; b.fillRect(X - 1, Y, 1, 1); b.fillStyle = (Math.floor(performance.now() / 80) & 1) ? '#ffe070' : '#ff7a20'; b.fillRect(X, Y - 2, 1, 2); }
      else { b.fillStyle = '#d8d8d0'; b.fillRect(X - 1, Y - 1, 2, 2); b.fillStyle = '#5a6a5a'; b.fillRect(X, Y, 1, 1); } }
    // noche: oscuridad con luz de farolas, fuegos y puntos de reunión; el dron por encima
    R.drawLight(b, g, ox, oy, vw, vh);
    R.drawDrone(b, g);
    Photo.grab(g, ox, oy, vw, vh); // foto de prensa: antes de marcadores e interfaz
    // marcadores de sector
    for (const s of g.sectors) R.drawSectorMarker(b, g, s, inView);
    Locs.draw(b, g, inView); Hot.draw(b, g, inView); Arrive.draw(b, g, inView); Dem.draw(b, g, inView); Balc.draw(b, g, inView); if (g.rumor && !g.demo) Rumor.draw(b, g, inView); if (g.h && g.h.route) R.drawRoute(b, g);
    // niebla: celdas no visibles
    if (Settings.v.fog && !g.demo && !g.editor && !g.seeAll) {
      const v = g.fac[P].vis; const cs = VIS_CELL * TILE; b.fillStyle = 'rgba(8,6,16,0.32)';
      const c0 = Math.max(0, Math.floor(ox / cs)), c1 = Math.min(g.vcw - 1, Math.floor((ox + vw) / cs)), r0 = Math.max(0, Math.floor(oy / cs)), r1 = Math.min(g.vch - 1, Math.floor((oy + vh) / cs));
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) if (!v[cy * g.vcw + cx]) b.fillRect(cx * cs, cy * cs, cs, cs);
    }
    // órdenes de los grupos seleccionados y su frente
    for (const gr of g.sel) { R.drawOrders(b, g, gr); R.drawFacing(b, gr); R.drawPlan(b, g, gr); }
    // vista previa del despliegue con arrastre derecho
    if (UI.rdrag && UI.rdrag.active && UI.rdrag.plan) { b.fillStyle = '#f0f0f0'; const A = UI.rdrag.w0, B2 = UI.mouseW; const L = dist(A[0], A[1], B2[0], B2[1]); for (let k = 0; k < L; k += 3) b.fillRect(Math.round(lerp(A[0], B2[0], k / L)), Math.round(lerp(A[1], B2[1], k / L)), 1, 1);
      for (const p of UI.rdrag.plan) R.drawGhost(b, p.gr, p.x, p.y, p.face, p.formW, '#7dffb0'); }
    // vista previa del empuje (arrastre derecho desde un contenedor o una valla)
    if (UI.rdrag && UI.rdrag.active && UI.rdrag.push && UI.mouseW) { const po = UI.rdrag.push, c = Push.center(g, po.ob); const W = g.md.W;
      b.fillStyle = '#ffe14d'; R.dots(b, [c, UI.mouseW], 3, 0);
      const dx = Math.round((UI.mouseW[0] - c[0]) / TILE), dy = Math.round((UI.mouseW[1] - c[1]) / TILE);
      for (const cc of Push.cells(g, po.ob)) { const X = (cc % W + dx) * TILE, Y = (((cc / W) | 0) + dy) * TILE; for (let k = 0; k < TILE; k += 2) { b.fillRect(X + k, Y, 1, 1); b.fillRect(X + k, Y + TILE - 1, 1, 1); b.fillRect(X, Y + k, 1, 1); b.fillRect(X + TILE - 1, Y + k, 1, 1); } } }
    // etiquetas de grupo
    for (const gr of g.groups) { if (gr.dead || !gr.alive) continue; const vis = gr.fac === P || gr.vis[P] || g.seeAll; if (!vis) continue;
      const show = selSet.has(gr) || UI.hoverGroup === gr || Settings.v.labels; if (!show || !inView(gr.x, gr.y, 40)) continue; R.drawGroupTag(b, g, gr, selSet.has(gr)); }
    Chars.draw(b, g, inView);
    if (!g.paused) { const now = performance.now(); if (now - (R._mT || 0) > 1000) { R._mT = now; const M = R._mPrev || (R._mPrev = new Map());
      for (const gr of g.groups) { if (gr.dead || !gr.alive) continue; const pv = M.get(gr.id); M.set(gr.id, gr.morale); if (pv == null || !(gr.fac === P || gr.vis[P]) || !inView(gr.x, gr.y, 20)) continue; const d = gr.morale - pv;
        if (d <= -10 && gr.fac === P && g.t - (gr.mcT || -9) > 2) { let top = gr.y; for (const m of gr.members) if (!m.down) top = Math.min(top, m.y); Fx.text(g, gr.x + 12, top - 22, (d > 0 ? '+' : '-') + Math.round(Math.abs(d)) + ' MORAL', d > 0 ? '#7dffb0' : '#ff7050'); } } } }
    // señal de peligro sobre los grupos que vacilan o están a punto de dispersarse
    for (const gr of g.groups) { if (gr.dead || !gr.alive || gr.morale >= 20 || !(gr.fac === P || gr.vis[P] || g.demo || g.editor || g.seeAll) || !inView(gr.x, gr.y, 40)) continue; R.drawDanger(b, gr); }
    // grupos encapsulados: anillo rojo discontinuo
    for (const gr of g.groups) { if (gr.dead || !gr.trapped || !(gr.fac === P || gr.vis[P]) || !inView(gr.x, gr.y, 60)) continue; const r = 12 + Math.sqrt(gr.alive) * 3.5, ph = performance.now() / 600;
      b.fillStyle = '#ff5050'; for (let a = 0; a < 40; a++) if ((a + Math.floor(ph * 4)) % 4 < 2) b.fillRect(Math.round(gr.x + Math.cos(a / 40 * 6.283) * r), Math.round(gr.y + Math.sin(a / 40 * 6.283) * r * 0.8), 1, 1); }
    if (UI.mode && UI.mode.k === 'deploy' && UI.mouseW && G.sel.length) for (const pl of Deploy.plan(UI.mode.id, UI.ownSel(), UI.mouseW)) R.drawGhost(b, pl.gr, pl.x, pl.y, pl.face, pl.formW, '#7dffb0');
    { const Rp = G.fac[G.cfg.faction].rally; if (Rp) { const X = Math.round(Rp[0]), Y = Math.round(Rp[1]); b.fillStyle = '#000'; b.fillRect(X - 1, Y - 14, 3, 15); b.fillStyle = '#f3eef7'; b.fillRect(X, Y - 13, 1, 13); b.fillStyle = G.cfg.faction === 'rev' ? '#ff4f8b' : '#3fa7ff'; b.fillRect(X + 1, Y - 13, 8, 5); b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(X - 3, Y, 7, 2); } }
    if (UI.mode && UI.mode.k === 'drone' && UI.mouseW) { b.fillStyle = '#9fd4ff'; R.pixCircleOutline(b, UI.mouseW[0], UI.mouseW[1], DRONE.r * VIS_CELL * TILE); }
    // destellos de los avisos
    if (g.pings) { const now = performance.now(); for (const p of g.pings) { if (now - p.t > 2500 || !inView(p.x, p.y, 40)) continue; b.fillStyle = '#ffd34d'; R.pixCircleOutline(b, p.x, p.y, 4 + ((now - p.t) % 700) / 700 * 18); } }
    // previsualización de construcción
    if (UI.mode && UI.mode.k === 'build' && UI.mouseW) R.drawBuildPreview(b, g);
    if (UI.mode && UI.mode.k === 'ability' && UI.mouseW) { const gr = UI.mode.gr; const A = UI.mode.which === 2 ? UNIT_TYPES[gr.type].ability2 : UNIT_TYPES[gr.type].ability; b.fillStyle = '#9fd4ff'; for (let a = 0; a < 64; a++) b.fillRect(Math.round(gr.x + Math.cos(a / 64 * 6.283) * A.range), Math.round(gr.y + Math.sin(a / 64 * 6.283) * A.range), 1, 1);
      const ok = dist(gr.x, gr.y, UI.mouseW[0], UI.mouseW[1]) <= A.range; b.fillStyle = ok ? '#9fd4ff' : '#ff5050'; R.pixCircleOutline(b, UI.mouseW[0], UI.mouseW[1], 22); }
    // rectángulo de selección
    if (UI.drag && UI.drag.active) { const [x0, y0] = UI.drag.w0, [x1, y1] = UI.mouseW; b.fillStyle = '#f0f0f0'; const ax = Math.round(Math.min(x0, x1)), ay = Math.round(Math.min(y0, y1)), bx = Math.round(Math.max(x0, x1)), by = Math.round(Math.max(y0, y1)); b.fillRect(ax, ay, bx - ax, 1); b.fillRect(ax, by, bx - ax + 1, 1); b.fillRect(ax, ay, 1, by - ay); b.fillRect(bx, ay, 1, by - ay); }
    // marcador de clic
    if (UI.clickFx && performance.now() - UI.clickFx.t < 400) { const k = (performance.now() - UI.clickFx.t) / 400; if (!UI.clickFx.s) { UI.clickFx.s = 1; Sfx.play('ack'); } b.fillStyle = UI.clickFx.c; const r = Math.round(2 + k * 5); b.fillRect(Math.round(UI.clickFx.x) - r, Math.round(UI.clickFx.y), r * 2 + 1, 1); b.fillRect(Math.round(UI.clickFx.x), Math.round(UI.clickFx.y) - r, 1, r * 2 + 1); }
    b.restore();
    // volcado ampliado sin suavizado
    const c = R.ctx; c.imageSmoothingEnabled = false;
    const fx = (R.cam.x - ox) * z, fy = (R.cam.y - oy) * z;
    c.drawImage(R.buf, 0, 0, vw, vh, -Math.round(fx), -Math.round(fy), vw * z, vh * z);
  },
  drawGhost(b, gr, x, y, face, w, col) {
    const offs = Form.offsets(gr.form, Math.max(1, gr.alive), w); const c = Math.cos(face), s = Math.sin(face); b.fillStyle = col;
    for (const o of offs) b.fillRect(Math.round(x + o[0] * c - o[1] * s), Math.round(y + o[0] * s + o[1] * c), 2, 1);
    for (let k = 0; k < 12; k++) b.fillRect(Math.round(x + c * k), Math.round(y + s * k), 1, 1);
    b.fillRect(Math.round(x + c * 12 - s * 2), Math.round(y + s * 12 + c * 2), 1, 1); b.fillRect(Math.round(x + c * 12 + s * 2), Math.round(y + s * 12 - c * 2), 1, 1);
  },
  drawFacing(b, gr) {
    if (gr.dead || gr.ax == null) return; const c = Math.cos(gr.head), s = Math.sin(gr.head);
    let front = 0; for (const m of gr.members) if (!m.down && m.ou != null) front = Math.max(front, m.ou);
    const x = gr.ax + c * (front + 6), y = gr.ay + s * (front + 6); b.fillStyle = FACTIONS[gr.fac].light;
    for (let k = 0; k < 6; k++) b.fillRect(Math.round(x + c * k), Math.round(y + s * k), 1, 1);
    b.fillRect(Math.round(x + c * 5 - s * 2), Math.round(y + s * 5 + c * 2), 1, 1); b.fillRect(Math.round(x + c * 5 + s * 2), Math.round(y + s * 5 - c * 2), 1, 1);
  },
  drawDanger(b, gr) {
    const crit = gr.lowT > 0, now = performance.now(); if (crit ? now % 300 < 110 : now % 1000 < 220) return;
    let top = gr.y; for (const m of gr.members) if (!m.down) top = Math.min(top, m.y);
    const X = Math.round(gr.x), Y = Math.round(top) - 38;
    b.fillStyle = OUTLINE; b.fillRect(X - 4, Y - 1, 9, 11); b.fillStyle = crit ? '#ff5050' : '#ffd34d'; b.fillRect(X - 3, Y, 7, 9);
    b.fillStyle = OUTLINE; b.fillRect(X, Y + 1, 1, 5); b.fillRect(X, Y + 7, 1, 1);
    if (crit) drawTiny(b, String(Math.max(1, Math.ceil(5 - gr.lowT))), X + 7, Y + 2, '#ff8080', '#000');
  },
  pixCircleOutline(b, cx, cy, r) { for (let a = 0; a < 48; a++) b.fillRect(Math.round(cx + Math.cos(a / 48 * 6.283) * r), Math.round(cy + Math.sin(a / 48 * 6.283) * r), 1, 1); },
  drawMember(b, m, g) {
    const sh = Sprites.char(m.type, m.var); let fr;
    if (m.down > 0) fr = FRAME_IX.down; else if (m.anim === 'walk') fr = FRAME_IX['walk' + (Math.floor(m.phase) & 3)]; else fr = FRAME_IX[m.anim] != null ? FRAME_IX[m.anim] : 0;
    if (m.g && m.g.cheerT > g.t && !(m.down > 0) && m.anim !== 'windup' && m.anim !== 'strike' && ((m.id + Math.floor(performance.now() / 260)) & 1)) fr = FRAME_IX.cheer; // la asamblea dice sí
    const X = Math.round(m.x) - CX, Y = Math.round(m.y) - CY;
    // sombra
    b.fillStyle = 'rgba(0,0,0,0.3)'; b.fillRect(X + CX - 3, Y + CY + 1, 7, 1);
    if (m.g && m.g.abilityT > 0 && (m.g.type === 'bloc' || m.g.type === 'escudos')) { b.fillStyle = m.g.type === 'bloc' ? '#bbbbbb' : '#9fd4ff'; b.fillRect(X + CX - 3, Y + CY + 3, 7, 1); }
    if (UI.hoverGroup === m.g && !(m.down > 0)) { const sl = Sprites.sil(m.type, m.var, m.fac === g.cfg.faction ? '#ffffff' : '#ff6050'); for (const d of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.drawImage(sl, fr * CELL, m.dir * CELL, CELL, CELL, X + d[0], Y + d[1], CELL, CELL); }
    if (m.g && m.g.sit && !(m.down > 0)) b.drawImage(sh, 0, m.dir * CELL, CELL, CELL - 5, X, Y + 4, CELL, CELL - 5); // sentados
    else b.drawImage(sh, fr * CELL, m.dir * CELL, CELL, CELL, X, Y, CELL, CELL);
  },
  drawStruct(b, g, s) {
    const cv = Sprites.struct(s); const X = s.x * TILE - 2, Y = s.y * TILE - 4;
    if (!s.built) {
      // proyecto: contorno y avance de abajo arriba
      b.fillStyle = FACTIONS[s.fac].light; const W = s.w * TILE, H = s.h * TILE;
      for (let k = 0; k < W; k += 2) { b.fillRect(s.x * TILE + k, s.y * TILE, 1, 1); b.fillRect(s.x * TILE + k, s.y * TILE + H - 1, 1, 1); }
      for (let k = 0; k < H; k += 2) { b.fillRect(s.x * TILE, s.y * TILE + k, 1, 1); b.fillRect(s.x * TILE + W - 1, s.y * TILE + k, 1, 1); }
      const ph = Math.ceil(cv.height * s.prog); if (ph > 0) b.drawImage(cv, 0, cv.height - ph, cv.width, ph, X, Y + cv.height - ph, cv.width, ph);
      const bw = Math.max(10, W); b.fillStyle = '#000'; b.fillRect(s.x * TILE, s.y * TILE - 6, bw, 3); b.fillStyle = s.wait ? '#ff9a2e' : '#ffe14d'; b.fillRect(s.x * TILE + 1, s.y * TILE - 5, Math.round((bw - 2) * s.prog), 1);
    } else {
      b.drawImage(cv, X, Y);
      if (s.hp < s.maxhp) { const bw = Math.max(10, s.w * TILE); b.fillStyle = '#000'; b.fillRect(s.x * TILE, s.y * TILE - 7, bw, 3); b.fillStyle = s.hp > s.maxhp * 0.5 ? '#7dffb0' : '#ff7050'; b.fillRect(s.x * TILE + 1, s.y * TILE - 6, Math.round((bw - 2) * s.hp / s.maxhp), 1); }
    }
    if (UI.selStruct === s) { b.fillStyle = '#ffffff'; const W = s.w * TILE, H = s.h * TILE; b.fillRect(s.x * TILE - 2, s.y * TILE - 2, 3, 1); b.fillRect(s.x * TILE - 2, s.y * TILE - 2, 1, 3); b.fillRect(s.x * TILE + W - 1, s.y * TILE + H + 1, 3, 1); b.fillRect(s.x * TILE + W + 1, s.y * TILE + H - 1, 1, 3); }
  },
  // puntos a lo largo de una polilínea (para rutas)
  dots(b, pts, step, phase) { let acc = phase || 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], L = dist(a[0], a[1], c[0], c[1]);
      for (; acc < L; acc += step) b.fillRect(Math.round(lerp(a[0], c[0], acc / L)), Math.round(lerp(a[1], c[1], acc / L)), 1, 1); acc -= L; } },
  drawLineCell(b, g, s, k) {
    const W = g.md.W, c = s.cells[k], X = (c % W) * TILE, Y = ((c / W) | 0) * TILE, n = s.cells.length;
    const shown = j => s.built ? !s.cbrk[j] : j < Math.floor(s.prog * n + 1e-6);
    if (!s.built) { b.fillStyle = FACTIONS[s.fac].light; b.fillRect(X, Y, 2, 1); b.fillRect(X + 6, Y + 7, 2, 1); b.fillRect(X, Y + 6, 1, 2); b.fillRect(X + 7, Y, 1, 2); if (!shown(k)) return; b.globalAlpha = 0.6; }
    else if (s.cbrk[k]) return;
    const dmg = s.chp[k] < s.cmax * 0.5 ? 1 : 0;
    b.drawImage(Sprites.piece(s.type, (c * 7 + s.id) & 3, dmg), X - 2, Y - 7);
    const c2 = s.cells[k + 1]; if (c2 != null && shown(k + 1)) { const dx = c2 % W - c % W, dy = ((c2 / W) | 0) - ((c / W) | 0); if (Math.abs(dx) === 1 && Math.abs(dy) === 1) b.drawImage(Sprites.piece(s.type, (c * 3 + 1) & 3, dmg), X - 2 + dx * 4, Y - 7 + dy * 4); }
    b.globalAlpha = 1;
  },
  // flechas hacia el frente (y marca de la zona a cubierto detrás)
  drawFront(b, s, col, back) {
    const ux = s.bx - s.ax, uy = s.by - s.ay, L = Math.hypot(ux, uy); const n = Math.max(1, Math.round(L / 2.5) + 1); b.fillStyle = col;
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); const x = (s.ax + ux * t) * TILE, y = (s.ay + uy * t) * TILE;
      for (let k = 7; k <= 11; k++) b.fillRect(Math.round(x + s.nx * k), Math.round(y + s.ny * k), 1, 1);
      const tx = x + s.nx * 11, ty = y + s.ny * 11; b.fillRect(Math.round(tx - s.nx * 2 - s.ny * 2), Math.round(ty - s.ny * 2 + s.nx * 2), 1, 1); b.fillRect(Math.round(tx - s.nx * 2 + s.ny * 2), Math.round(ty - s.ny * 2 - s.nx * 2), 1, 1);
      if (back) { b.globalAlpha = 0.6; for (let k = 8; k <= 22; k += 3) b.fillRect(Math.round(x - s.nx * k), Math.round(y - s.ny * k), 1, 1); b.globalAlpha = 1; } }
  },
  drawLineOverlay(b, g, s, inView) {
    const mp = Build.mid(g, s); if (!inView(mp[0], mp[1], (s.w + s.h) * TILE / 2 + 30)) return; const W = g.md.W, P = g.cfg.faction;
    let top = 1e9; for (const c of s.cells) top = Math.min(top, ((c / W) | 0) * TILE);
    const bw = clamp(s.cells.length * 3, 12, 40), X = Math.round(mp[0] - bw / 2), Y = Math.round(top - 15);
    if (!s.built) { b.fillStyle = '#000'; b.fillRect(X, Y, bw, 3); b.fillStyle = s.wait ? '#ff9a2e' : '#ffe14d'; b.fillRect(X + 1, Y + 1, Math.round((bw - 2) * s.prog), 1); }
    else if (s.hp < s.maxhp) { b.fillStyle = '#000'; b.fillRect(X, Y, bw, 3); b.fillStyle = s.hp > s.maxhp * 0.5 ? '#7dffb0' : '#ff7050'; b.fillRect(X + 1, Y + 1, Math.round((bw - 2) * s.hp / s.maxhp), 1); }
    const sel = UI.selStruct === s, flanked = s.built && g.t - (s.flankT || -99) < 2;
    if (sel || (s.fac === P && (flanked || (UI.mode && UI.mode.k === 'build')))) R.drawFront(b, s, flanked ? '#ff5050' : FACTIONS[s.fac].light, sel);
    if (sel) { b.fillStyle = '#ffffff'; for (let k = 0; k < s.cells.length; k++) { if (s.built && s.cbrk[k]) continue; const c = s.cells[k], cx = (c % W) * TILE, cy = ((c / W) | 0) * TILE; b.fillRect(cx, cy + TILE + 1, TILE, 1); } }
  },
  // contorno suave del área que ocupa cada grupo (por bando): relleno tenue y borde de la unión
  drawAreas(b, g, list, ox, oy, vw, vh) {
    if (!Settings.v.areas || (Mass.drawK || 1) < 0.6) return; // con pocos FPS no se dibujan las áreas
    const c = R.areaCv || (R.areaCv = document.createElement('canvas')); if (c.width !== vw || c.height !== vh) { c.width = vw; c.height = vh; } const x = c.getContext('2d');
    for (const f of ['rev', 'pol']) {
      const ms = []; for (const it of list) if (it[1] === 2 && it[2].fac === f && !it[2].down) ms.push(it[2]); if (!ms.length) continue;
      const path = r => { x.beginPath(); for (const m of ms) { x.moveTo(m.x - ox + r, m.y - oy - 2); x.arc(m.x - ox, m.y - oy - 2, r, 0, 6.283); } };
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, vw, vh); x.fillStyle = FACTIONS[f].color; path(7); x.fill();
      b.globalAlpha = 0.12; b.drawImage(c, ox, oy);
      x.globalCompositeOperation = 'destination-out'; path(5.8); x.fill(); b.globalAlpha = 0.5; b.drawImage(c, ox, oy); b.globalAlpha = 1;
    }
  },
  // línea de frente: chispas entre quienes están golpeándose
  drawClash(b, list) { const now = performance.now();
    for (const it of list) { if (it[1] !== 2) continue; const m = it[2], e = m.target && m.target.m; if (!e || e.down || e.dead) continue; const d2 = dist2(m.x, m.y, e.x, e.y); if (d2 > 144) continue;
      const mx = (m.x + e.x) / 2, my = (m.y + e.y) / 2 - 5, L = Math.sqrt(d2) || 1, px = -(e.y - m.y) / L, py = (e.x - m.x) / L;
      b.globalAlpha = (((now / 90) | 0) + m.id) & 1 ? 0.95 : 0.45; b.fillStyle = '#ffe14d'; for (let k = -2; k <= 2; k++) b.fillRect(Math.round(mx + px * k), Math.round(my + py * k), 1, 1); }
    b.globalAlpha = 1; },
  // vecinos en los balcones de los sectores de la revuelta
  drawBalconies(b, g, inView) {
    const W = g.md.W, H = g.md.H; if (R._balcMd !== g.md) { R._balcMd = g.md; R._balc = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (g.md.terr[i] !== T_BUILD || !walkTerr(g.md.terr[i + W]) || g.md.closed[i + W]) continue; const h = (x * 2654435761 ^ y * 40503) >>> 0; if (h % 7 === 0) R._balc.push([x, y, i + W, h]); } }
    const now = performance.now(), night = (g.night || 0) > 0.5;
    for (const q of R._balc) { const X = q[0] * TILE, Y = q[1] * TILE; if (!inView(X, Y, 10)) continue; const S = g.sectors[g.sid[q[2]]]; if (!S || S.owner !== 'rev') continue;
      b.fillStyle = night ? '#ffd890' : '#2a2632'; b.fillRect(X + 2, Y + 2, 4, 5);
      b.fillStyle = PAL_SKIN[q[3] % PAL_SKIN.length]; b.fillRect(X + 3, Y + 3, 2, 2); b.fillStyle = ['#e0457b', '#ffe14d', '#3a8ad8', '#e8e8e8'][q[3] % 4]; b.fillRect(X + 3, Y + 5, 2, 2);
      if (q[3] % 3 === 0) { const w = ((now / 300 + q[3]) | 0) & 1; b.fillStyle = '#ff4f8b'; b.fillRect(X + 6, Y + 1 + w, 3, 2); b.fillStyle = OUTLINE; b.fillRect(X + 5, Y + 1, 1, 5); }
      b.fillStyle = '#5a5248'; b.fillRect(X + 1, Y + 7, 6, 1); }
  },
  // furgonetas policiales aparcadas en los accesos (decorado; de noche, con las luces encendidas)
  vansOf(g) { if (g._vans) return g._vans; const out = [];
    for (const sp of g.fac.pol.spawns) for (const [dx, dy] of [[3, -3], [-4, 3], [4, 3], [-3, -3]]) { const nf = Nav.nearestFree(g, sp.tx + dx, sp.ty + dy, 3); if (nf && out.length < 2 * g.fac.pol.spawns.length && !out.some(v => Math.abs(v[0] - nf[0]) < 3 && Math.abs(v[1] - nf[1]) < 2)) out.push([nf[0], nf[1]]); }
    return (g._vans = out); },
  drawVans(b, g, inView) { const night = (g.night || 0) > 0.3, bl = Math.floor(performance.now() / 250) & 1;
    for (const v of R.vansOf(g)) { const X = v[0] * TILE - 6, Y = v[1] * TILE - 2; if (!inView(X, Y, 20)) continue;
      b.fillStyle = 'rgba(0,0,0,0.3)'; b.fillRect(X, Y + 9, 18, 2); b.fillStyle = OUTLINE; b.fillRect(X - 1, Y - 1, 20, 11);
      b.fillStyle = '#e8eef4'; b.fillRect(X, Y, 18, 9); b.fillStyle = '#2a4a8a'; b.fillRect(X, Y + 5, 18, 2); b.fillStyle = '#4a6a8a'; b.fillRect(X + 13, Y + 1, 4, 3);
      b.fillStyle = '#1a1a22'; b.fillRect(X + 2, Y + 8, 3, 2); b.fillRect(X + 12, Y + 8, 3, 2);
      b.fillStyle = night && bl ? '#3fa7ff' : '#1a3a6a'; b.fillRect(X + 6, Y - 2, 3, 2); b.fillStyle = night && !bl ? '#ff4040' : '#6a1a1a'; b.fillRect(X + 9, Y - 2, 3, 2); }
  },
  // luz del día: atardecer cálido, amanecer frío, lluvia gris; de noche, oscuridad con farolas, fuego, móviles y focos
  drawLight(b, g, ox, oy, vw, vh) {
    const h = (Clock.min(g) / 60) % 24; let tint = null;
    if (h >= 19.5 && h < 21.5) tint = 'rgba(255,120,40,' + (0.15 * (1 - Math.abs(h - 20.5))).toFixed(3) + ')';
    else if (h >= 5.5 && h < 7.5) tint = 'rgba(130,150,255,' + (0.14 * (1 - Math.abs(h - 6.5))).toFixed(3) + ')';
    if (tint) { b.fillStyle = tint; b.fillRect(ox, oy, vw, vh); }
    const rain = g.weather && g.weather.rain; if (rain) { b.fillStyle = 'rgba(60,70,95,0.16)'; b.fillRect(ox, oy, vw, vh); }
    if ((g.night || 0) > 0.02) R.drawNight(b, g, ox, oy, vw, vh);
    // el fuego tiñe lo que tiene alrededor
    if (g.fires.length) { b.globalCompositeOperation = 'lighter'; for (const f of g.fires) { const r = f.r + 30, gr = b.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); gr.addColorStop(0, 'rgba(255,120,30,' + (0.22 + 0.25 * (g.night || 0)).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(255,120,30,0)'); b.fillStyle = gr; b.fillRect(f.x - r, f.y - r, r * 2, r * 2); } b.globalCompositeOperation = 'source-over'; }
    if (rain) R.drawRain(b, g, ox, oy, vw, vh);
  },
  drawRain(b, g, ox, oy, vw, vh) { const t = performance.now() / 1000, w = g.wind || { x: 0.5, y: 0 }; b.fillStyle = 'rgba(180,200,235,0.55)'; const n = Settings.v.lowFx ? 60 : 180;
    for (let i = 0; i < n; i++) { const x = ox + ((i * 97.3 + t * (40 + w.x * 60)) % vw + vw) % vw, y = oy + ((i * 57.1 + t * 260) % vh + vh) % vh; b.fillRect(Math.round(x), Math.round(y), 1, 3); b.fillRect(Math.round(x + w.x * 2), Math.round(y + 3), 1, 1); }
    b.fillStyle = 'rgba(200,220,255,0.35)'; for (let i = 0; i < n / 6; i++) { const x = ox + ((i * 131.7 + t * 13) % vw), y = oy + ((i * 71.3 + t * 7) % vh); if (((t * 4 + i) | 0) % 3 === 0) b.fillRect(Math.round(x), Math.round(y), 2, 1); } },
  drawNight(b, g, ox, oy, vw, vh) {
    const c = R.nightCv || (R.nightCv = document.createElement('canvas')); if (c.width !== vw || c.height !== vh) { c.width = vw; c.height = vh; }
    const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, vw, vh);
    x.fillStyle = 'rgba(6,8,28,' + (0.6 * g.night).toFixed(3) + ')'; x.fillRect(0, 0, vw, vh);
    x.globalCompositeOperation = 'destination-out'; const P = g.cfg.faction;
    const light = (px, py, r, a) => { const X = px - ox, Y = py - oy; if (X < -r || Y < -r || X > vw + r || Y > vh + r) return; const gr = x.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(X - r, Y - r, r * 2, r * 2); };
    for (const p of g.props) if (p.type === 'lamp' && p.state < 2) light((p.x + .5) * TILE, (p.y + .5) * TILE, 30, 0.85);
    for (const f of g.fires) light(f.x, f.y, f.r + 26, 0.95);
    for (const s of g.structs) if (s.built && !s.line && (s.fac === P || s.seen[P])) { const mp = Build.mid(g, s); light(mp[0], mp[1], 22, 0.6); }
    if (g.drone && g.drone.on) light(g.drone.x, g.drone.y, 34, 0.55);
    for (const v of R.vansOf(g)) light(v[0] * TILE + 12, v[1] * TILE + 2, 26, 0.7);
    const phones = []; for (const m of g.members) { if (m.dead || m.down || m.fac !== 'rev' || m.id % 7 || (m.g.combatT > 0) || !(m.fac === P || m.g.vis[P])) continue; if (m.x < ox - 10 || m.y < oy - 10 || m.x > ox + vw + 10 || m.y > oy + vh + 10) continue; phones.push(m); if (phones.length > 40) break; }
    for (const m of phones) light(m.x, m.y - 10, 10, 0.55);
    b.drawImage(c, ox, oy);
    const fl = Math.floor(performance.now() / 400); b.fillStyle = '#f4f8ff'; for (const m of phones) if ((fl + m.id) % 5) b.fillRect(Math.round(m.x) + 2, Math.round(m.y) - 13, 1, 2);
  },
  drawDrone(b, g) { const d = g.drone; if (!d) return; const X = Math.round(d.x), Y = Math.round(d.y) - 18, bl = Math.floor(performance.now() / 150) & 1;
    b.fillStyle = 'rgba(0,0,0,0.35)'; b.fillRect(X - 3, Math.round(d.y) + 2, 7, 2);
    b.fillStyle = OUTLINE; b.fillRect(X - 4, Y - 1, 9, 3); b.fillRect(X - 1, Y - 3, 3, 7); b.fillStyle = '#5a6a7a'; b.fillRect(X - 1, Y, 3, 1);
    b.fillStyle = bl ? '#ff4040' : '#3fa7ff'; b.fillRect(X, Y - 2, 1, 1);
    b.fillStyle = '#c8d4e4'; for (const q of [[-5, -2], [4, -2], [-5, 2], [4, 2]]) b.fillRect(X + q[0] + (bl ? 1 : 0), Y + q[1], 2, 1); },
  drawSectorMarker(b, g, s, inView) {
    const X = (s.cx + 0.5) * TILE, Y = (s.cy + 0.5) * TILE; if (!inView(X, Y, HEART_R * TILE + 4)) return;
    const col = s.owner ? FACTIONS[s.owner].color : '#d8d0b8';
    // corazón del sector: solo cuenta la presencia dentro de este círculo (punteado; parpadea en naranja si se está perdiendo por abandono)
    if (!s.locked) { const HR = HEART_R * TILE, n = 120, warn = s.decay && (Math.floor(performance.now() / 400) & 1);
      const c2 = warn ? '#ff9a2e' : s.contested ? '#ffffff' : s.owner ? FACTIONS[s.owner].color : '#f3eee7';
      for (let a = 0; a < n; a++) { if (a % 5 > 2) continue; const px = Math.round(X + Math.cos(a / n * 6.283) * HR), py = Math.round(Y + Math.sin(a / n * 6.283) * HR); if (g.sid[Math.floor(py / TILE) * g.md.W + Math.floor(px / TILE)] !== s.id) continue;
        b.fillStyle = 'rgba(0,0,0,0.55)'; b.fillRect(px, py + 1, 2, 2); b.fillStyle = c2; b.fillRect(px, py, 2, 2); } }
    // anillo de progreso (32 segmentos)
    const prog = Math.abs(s.p) / 100, side = s.p >= 0 ? 'rev' : 'pol'; const r = 9;
    const blink = s.contested && (Math.floor(performance.now() / 250) & 1);
    for (let a = 0; a < 32; a++) { const on = a / 32 < prog; b.fillStyle = blink ? '#ffffff' : on ? FACTIONS[side].color : 'rgba(0,0,0,0.45)'; b.fillRect(Math.round(X + Math.sin(a / 32 * 6.283) * r), Math.round(Y - Math.cos(a / 32 * 6.283) * r * 0.8), 1, 1); }
    // mástil y banderín
    b.fillStyle = OUTLINE; b.fillRect(Math.round(X), Math.round(Y) - 9, 1, 10); b.fillStyle = col; b.fillRect(Math.round(X) + 1, Math.round(Y) - 9, 5, 3);
    const ic = SECTOR_BONUS[s.bonus].icon; drawTiny(b, ic, Math.round(X) - 1, Math.round(Y) + 2, '#ffffff', '#000');
    if (s.locked) { b.fillStyle = '#d8d0b8'; b.fillRect(Math.round(X) - 2, Math.round(Y) - 3, 5, 4); b.fillStyle = '#000'; b.fillRect(Math.round(X), Math.round(Y) - 2, 1, 2); }
    if (s.inst) { b.fillStyle = '#ffe14d'; b.fillRect(Math.round(X) - 12, Math.round(Y) - 9, 7, 1); for (let k = 0; k < 4; k++) b.fillRect(Math.round(X) - 12 + k * 2, Math.round(Y) - 8, 1, 4); b.fillRect(Math.round(X) - 12, Math.round(Y) - 4, 7, 1); } // edificio institucional
    if (s.shutT > g.t) { b.fillStyle = '#8a8494'; for (let k = 0; k < 3; k++) b.fillRect(Math.round(X) + 8, Math.round(Y) - 8 + k * 2, 5, 1); } // persianas bajadas
    if (s.assigned) { b.fillStyle = '#9fd4ff'; b.fillRect(Math.round(X) - 6, Math.round(Y) - 12, 13, 1); }
    if (g.keySector === s.id) { b.fillStyle = '#ffe14d'; b.fillRect(Math.round(X) - 6, Math.round(Y) - 12, 13, 1); }
  },
  drawOrders(b, g, gr) {
    if (gr.dead || !gr.orders.length) return;
    let px = gr.x, py = gr.y; let first = true;
    for (const o of gr.orders) {
      let tx, ty;
      if (o.x != null) { tx = o.x; ty = o.y; }
      else { const goal = (o.t === 'attack') ? [o.lx, o.ly] : o.t === 'follow' ? (() => { const tg = g.groups.find(x => x.id === o.gid); return tg && !tg.dead ? [tg.x, tg.y] : null; })() : (() => { const ob = Sim.objOf(g, o); return ob ? [(ob.x + ob.w / 2) * TILE, (ob.y + ob.h / 2) * TILE] : null; })(); if (!goal) continue; tx = goal[0]; ty = goal[1]; }
      const col = o.t === 'follow' ? '#b48cff' : o.t === 'fight' || o.t === 'attack' || o.t === 'hit' ? '#ff6050' : o.t === 'build' || o.t === 'interact' || o.t === 'push' ? '#ffe14d' : o.t === 'hold' ? '#9fd4ff' : '#7dffb0';
      b.fillStyle = col;
      if (first && gr.field && gr.fac === g.cfg.faction) { const pts = Nav.trace(g, gr.field, gr.x, gr.y, 200); for (let i = 0; i < pts.length; i += 1) if (i % 2 === 0) b.fillRect(Math.round(pts[i][0]), Math.round(pts[i][1]), 1, 1); }
      else { const d = dist(px, py, tx, ty); const n = Math.floor(d / 4); for (let k = 0; k < n; k++) b.fillRect(Math.round(lerp(px, tx, k / n)), Math.round(lerp(py, ty, k / n)), 1, 1); }
      // marcador
      const X = Math.round(tx), Y = Math.round(ty);
      if ((o.t === 'move' || o.t === 'fight') && o.face != null && o === gr.orders[gr.orders.length - 1]) { R.drawGhost(b, gr, tx, ty, o.face, o.formW != null ? o.formW : gr.formW, col); b.fillStyle = col; }
      if (gr.orders.length > 1) drawTiny(b, String(gr.orders.indexOf(o) + 1), X + 4, Y - 9, '#ffffff', '#000');
      if (o.t === 'hold') { b.fillRect(X - 3, Y - 3, 7, 1); b.fillRect(X - 3, Y + 3, 7, 1); b.fillRect(X - 3, Y - 3, 1, 7); b.fillRect(X + 3, Y - 3, 1, 7); }
      else for (let k = -3; k <= 3; k++) { b.fillRect(X + k, Y + k, 1, 1); b.fillRect(X + k, Y - k, 1, 1); }
      px = tx; py = ty; first = false;
    }
  },
  // recorrido de la manifestación (relato): tramos numerados, el actual parpadea; tras el cerco, CASA
  drawRoute(b, g) { const H = g.h, on = Math.floor(performance.now() / 350) & 1, R2 = HEART_R * TILE;
    const ring = (x, y, col, n, fill) => { if (fill) { b.fillStyle = fill; b.beginPath(); b.arc(x, y, R2, 0, 6.283); b.fill(); } for (let a = 0; a < n; a += 2) { const px = Math.round(x + Math.cos(a / n * 6.283) * R2), py = Math.round(y + Math.sin(a / n * 6.283) * R2); b.fillStyle = 'rgba(0,0,0,0.6)'; b.fillRect(px, py + 1, 2, 2); b.fillStyle = col; b.fillRect(px, py, 2, 2); } };
    const tag = (txt, x, y, col) => { txt = I18n.t(txt); const w = tinyWidth(txt); b.fillStyle = 'rgba(0,0,0,0.8)'; b.fillRect(Math.round(x - w / 2) - 2, Math.round(y) - 1, w + 4, 9); drawTiny(b, txt, Math.round(x - w / 2), Math.round(y), col); };
    if (H.stage === 'marcha') { let px = null, py = null;
      H.wp.forEach((id, i) => { const [x, y] = Sectors.heartPx(g.sectors[id]); const done = i < H.k, cur = i === H.k, col = done ? '#7dffb0' : cur ? (on ? '#ffe14d' : '#ff9a2e') : '#d8d0e0';
        if (px != null) { b.fillStyle = done ? '#7dffb0' : '#d8d0e0'; const d = dist(px, py, x, y), k = Math.floor(d / 6); for (let j = 1; j < k; j += 2) b.fillRect(Math.round(lerp(px, x, j / k)), Math.round(lerp(py, y, j / k)), 2, 2); }
        ring(x, y, col, 70, cur ? 'rgba(255,225,77,0.22)' : null); tag((done ? 'OK ' : '') + 'TRAMO ' + (i + 1), x, y - R2 - 10, col); px = x; py = y; }); }
    else if (H.stage === 'cerco') { const [x, y] = Sectors.heartPx(g.sectors[H.home]); ring(x, y, on ? '#7dffb0' : '#ffe14d', 70, 'rgba(125,255,176,0.22)'); tag('CASA · ' + hInSector(g, g.sectors[H.home]) + '/3', x, y - R2 - 10, '#7dffb0'); } },
  // intención del grupo seleccionado: sector defendido, punto presionado o grupo escoltado
  drawPlan(b, g, gr) { const p = gr.plan; if (!p || gr.dead || gr.fac !== g.cfg.faction) return; let x, y, txt;
    if (p.k === 'defend') { const S = g.sectors[p.sid]; [x, y] = Sectors.heartPx(S); txt = 'DEFIENDE'; }
    else if (p.k === 'press') { x = p.x; y = p.y; txt = 'PRESIONA'; }
    else { const t = g.groups.find(q => q.id === p.gid && !q.dead); if (!t) return; x = t.x; y = t.y; txt = 'ESCOLTA'; }
    const col = '#ffe14d', R2 = p.k === 'defend' ? 100 : 14, n = p.k === 'defend' ? 90 : 24; // radio real en el que actúa
    for (let a = 0; a < n; a += 2) { const px = Math.round(x + Math.cos(a / n * 6.283) * R2), py = Math.round(y + Math.sin(a / n * 6.283) * R2); b.fillStyle = 'rgba(0,0,0,0.6)'; b.fillRect(px, py + 1, 2, 2); b.fillStyle = col; b.fillRect(px, py, 2, 2); }
    b.fillStyle = col;
    const d = dist(gr.x, gr.y, x, y), k = Math.floor(d / 6); for (let i = 1; i < k; i += 2) b.fillRect(Math.round(lerp(gr.x, x, i / k)), Math.round(lerp(gr.y, y, i / k)), 1, 1);
    txt = I18n.t(txt); const w = tinyWidth(txt); b.fillStyle = 'rgba(0,0,0,0.75)'; b.fillRect(Math.round(x - w / 2) - 2, Math.round(y - R2) - 9, w + 4, 8); drawTiny(b, txt, Math.round(x - w / 2), Math.round(y - R2) - 8, col); },
  drawGroupTag(b, g, gr, sel) {
    const T = UNIT_TYPES[gr.type]; let top = gr.y; for (const m of gr.members) if (!m.down) top = Math.min(top, m.y);
    const X = Math.round(gr.x), Y = Math.round(top) - 25;
    const label = (gr.hot ? gr.hot + ' ' : '') + T.short + (gr.plan && gr.fac === g.cfg.faction ? ' ' + { defend: 'DEF', press: 'PRE', escort: 'ESC' }[gr.plan.k] : '') + (gr.ordT > 0 && gr.fac === g.cfg.faction ? ' ...' : ''); const w = Math.max(tinyWidth(label) + 4, 18);
    b.fillStyle = 'rgba(10,8,14,0.75)'; b.fillRect(X - w / 2, Y - 1, w, 11);
    drawTiny(b, label, X - w / 2 + 2, Y, sel ? '#ffffff' : FACTIONS[gr.fac].light);
    // moral
    b.fillStyle = '#000'; b.fillRect(X - w / 2 + 1, Y + 6, w - 2, 3);
    b.fillStyle = mCol(gr.morale, 0); b.fillRect(X - w / 2 + 1, Y + 6, Math.round((w - 2) * gr.morale / 100), 1);
    b.fillStyle = '#9fd4ff'; b.fillRect(X - w / 2 + 1, Y + 8, Math.round((w - 2) * Math.min(1, tot(gr) / capOf(gr))), 1);
    if (gr.abilityCD <= 0 && gr.fac === g.cfg.faction) { b.fillStyle = '#ffe14d'; b.fillRect(X + w / 2 - 2, Y, 1, 1); }
  },
  drawBuildPreview(b, g) {
    const m = UI.mode; const S = STRUCT_TYPES[m.type]; const P = g.cfg.faction, W = g.md.W;
    const label = (txt, x, y, ok) => { const w = tinyWidth(txt); b.fillStyle = 'rgba(0,0,0,0.78)'; b.fillRect(Math.round(x - w / 2) - 2, Math.round(y) - 1, w + 4, 8); drawTiny(b, txt, Math.round(x - w / 2), Math.round(y), ok ? '#7dffb0' : '#ff8a80'); };
    if (S.line) {
      const p = UI.buildPlan(); UI.curPlan = p;
      if (!p) { UI.buildCheck = { ok: false, why: 'Coloca la barrera sobre una calle' }; UI.buildScore = null; label(UI.buildCheck.why, UI.mouseW[0], UI.mouseW[1] + 10, false); return; }
      const c = Build.check(g, P, m.type, p); UI.buildCheck = c;
      const sc = !p.why && p.cells.length ? Build.score(g, P, p) : null; UI.buildScore = sc;
      if (sc) { b.fillStyle = 'rgba(220,220,220,0.75)'; R.dots(b, sc.old, 4, 0); if (sc.neu && sc.extra > 0) { b.fillStyle = '#ff9a2e'; R.dots(b, sc.neu, 3, 1); } }
      const own = new Set(p.cells);
      for (const i of p.all) { const X = (i % W) * TILE, Y = ((i / W) | 0) * TILE;
        if (own.has(i)) { b.fillStyle = c.ok ? 'rgba(125,255,176,0.45)' : 'rgba(255,80,80,0.45)'; b.fillRect(X, Y, TILE, TILE); b.fillStyle = c.ok ? '#7dffb0' : '#ff5050'; b.fillRect(X, Y + TILE - 1, TILE, 1); }
        else { b.fillStyle = 'rgba(255,255,255,0.5)'; b.fillRect(X + 2, Y + 2, 4, 4); } }
      R.drawFront(b, p, c.ok ? '#7dffb0' : '#ff8a80', true);
      const lx = (p.ax + p.bx) / 2 * TILE, ly = Math.max(p.ay, p.by) * TILE + 14;
      label(c.ok ? S.name + ' · ' + Math.round(p.len) + ' m · ' + p.cost + ' mat.' : c.why, lx, ly, c.ok);
      if (c.ok && sc) label(Build.valueText(p, sc) + (p.partial ? ' · no cubre toda la calle' : ''), lx, ly + 9, sc.cls !== 'bajo' || S.low);
      if (m.chain) { b.fillStyle = '#ffe14d'; b.fillRect(Math.round(m.chain[0] * TILE) - 1, Math.round(m.chain[1] * TILE) - 1, 3, 3); }
      return;
    }
    const tx = Math.floor(UI.mouseW[0] / TILE), ty = Math.floor(UI.mouseW[1] / TILE);
    const c = Build.check(g, P, m.type, tx, ty, m.rot); UI.buildCheck = c;
    const r = c.r; const col = c.ok ? 'rgba(125,255,176,0.45)' : 'rgba(255,80,80,0.45)';
    b.fillStyle = col; b.fillRect(r.x * TILE, r.y * TILE, r.w * TILE, r.h * TILE);
    b.fillStyle = c.ok ? '#7dffb0' : '#ff5050';
    for (let k = 0; k < r.w * TILE; k++) { b.fillRect(r.x * TILE + k, r.y * TILE, 1, 1); b.fillRect(r.x * TILE + k, (r.y + r.h) * TILE - 1, 1, 1); }
    for (let k = 0; k < r.h * TILE; k++) { b.fillRect(r.x * TILE, r.y * TILE + k, 1, 1); b.fillRect((r.x + r.w) * TILE - 1, r.y * TILE + k, 1, 1); }
    const txt = c.ok ? S.name + ' · clic para colocar' : c.why; const w = tinyWidth(txt);
    b.fillStyle = 'rgba(0,0,0,0.75)'; b.fillRect(r.x * TILE - 2, (r.y + r.h) * TILE + 2, w + 4, 8); drawTiny(b, txt, r.x * TILE, (r.y + r.h) * TILE + 3, c.ok ? '#7dffb0' : '#ff8a80');
  },
  // ------------------------------------------------------------------ minimapa
  drawMini(g) {
    const x = R.mini.getContext('2d'); const W = g.md.W, H = g.md.H; const P = g.cfg.faction;
    x.imageSmoothingEnabled = false; x.drawImage(R.miniBase, 0, 0);
    if (R.sectorMini) { x.globalAlpha = 1; for (let k = 0; k < 3; k++) x.drawImage(R.sectorMini, 0, 0); }
    for (const s of g.structs) if (s.fac === P || s.seen[P]) { x.fillStyle = FACTIONS[s.fac].light; if (s.line) { for (let k = 0; k < s.cells.length; k++) if (!(s.built && s.cbrk[k])) x.fillRect(s.cells[k] % W, (s.cells[k] / W) | 0, 1, 1); } else x.fillRect(s.x, s.y, s.w, s.h); }
    for (const m of g.members) { if (m.dead || m.down) continue; if (m.fac !== P && !m.g.vis[P] && !g.editor && !g.seeAll) continue; x.fillStyle = m.fac === 'rev' ? '#ff4f8b' : '#3fa7ff'; x.fillRect(Math.floor(m.x / TILE), Math.floor(m.y / TILE), 1, 1); }
    for (const s of g.sectors) { x.fillStyle = s.contested ? '#ffffff' : s.owner ? FACTIONS[s.owner].color : '#e8e0c8'; x.fillRect(s.cx - 1, s.cy - 1, 3, 3); }
    if (g.locs) for (const L of g.locs) { if (!Locs.act(g, L) || !L.kind || L.st === 'shut') continue; const lf = LOC_KINDS[L.st === 'proj' ? L.want : L.kind].fac; x.fillStyle = '#000'; x.fillRect(L.tx - 2, L.ty - 2, 4, 4); x.fillStyle = Locs.prog(L) && (Math.floor(performance.now() / 300) & 1) ? '#ffffff' : lf === 'rev' ? '#ff8fb5' : lf === 'pol' ? '#7fc0ff' : '#ffd34d'; x.fillRect(L.tx - 1, L.ty - 1, 2, 2); }
    if (g.h && g.h.route && (g.h.stage === 'marcha' || g.h.stage === 'cerco')) { const H = g.h, S = g.sectors[H.stage === 'marcha' ? H.wp[H.k] : H.home]; if (S) { x.fillStyle = Math.floor(performance.now() / 350) & 1 ? '#ffe14d' : '#7dffb0'; x.fillRect(S.cx - 3, S.cy - 3, 7, 7); } }
    { const RS = PerFac.get(g, 'rumor'), C = RS && RS.cur; if (C) { x.fillStyle = '#9fd4ff'; x.fillRect(Math.round(C.x / TILE) - 2, Math.round(C.y / TILE) - 2, 5, 5); } }
    if (g.arr) { for (const q of g.arr.stops) { x.fillStyle = '#000'; x.fillRect(Math.round(q.x / TILE) - 2, Math.round(q.y / TILE) - 2, 4, 4); x.fillStyle = '#f3eef7'; x.fillRect(Math.round(q.x / TILE) - 1, Math.round(q.y / TILE) - 1, 2, 2); }
      if (g.arr.convT > g.t) { x.fillStyle = (Math.floor(performance.now() / 300) & 1) ? '#ff8fb5' : '#ffffff'; x.fillRect(Math.round(g.arr.cx / TILE) - 3, Math.round(g.arr.cy / TILE) - 3, 6, 6); } }
    { const C = g.hot2 && g.hot2.cur; if (C) { x.fillStyle = (Math.floor(performance.now() / 300) & 1) ? '#ffe14d' : '#ff9a2e'; x.fillRect(Math.round(C.x / TILE) - 3, Math.round(C.y / TILE) - 3, 7, 7); } }
    // cámara
    const now = performance.now(); if (g.pings) { g.pings = g.pings.filter(p => now - p.t < 2500); for (const p of g.pings) { const k = ((now - p.t) % 800) / 800; x.strokeStyle = 'rgba(255,211,77,' + (1 - k).toFixed(2) + ')'; x.lineWidth = 1; x.beginPath(); x.arc(p.x / TILE, p.y / TILE, 2 + k * 12, 0, 6.283); x.stroke(); } }
    x.strokeStyle = '#ffffff'; x.lineWidth = 1; const vw = R.cv.width / R.cam.z / TILE, vh = R.cv.height / R.cam.z / TILE;
    x.strokeRect(Math.floor(R.cam.x / TILE) + 0.5, Math.floor(R.cam.y / TILE) + 0.5, Math.floor(vw), Math.floor(vh));
  },
};

