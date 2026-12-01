// =====================================================================
// REVUELTA — utilidades
// =====================================================================
const TILE = 8;            // píxeles lógicos por casilla
const M_PER_TILE = 2;      // metros por casilla
const TICK = 1 / 30;       // paso fijo de simulación (s)
const SAVE_VERSION = 5;
const MAX_AREA_M = { w: 640, h: 480 }; // límite del área importada

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// RNG con estado serializable
class RNG {
  constructor(seed) { this.s = (seed >>> 0) || 1; }
  next() {
    let a = this.s = (this.s + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(a + (b - a + 1) * this.next()); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));
function fmtTime(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function dir8(dx, dy) { // 0=E,1=SE,2=S,3=SO,4=O,5=NO,6=N,7=NE
  const a = Math.atan2(dy, dx); return ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
}
// redibuja un trozo de interfaz sin sustituir sus elementos si la estructura no cambia (así no se pierde un clic cuando cambia un contador);
// devuelve true si ha tenido que crear elementos nuevos (hay que volver a asignar los manejadores)
function patchHTML(el, h) { if (el._h === h) return false; el._h = h; const t = document.createElement('template'); t.innerHTML = h; let fresh = false;
  const ds = n => n.nodeType === 1 ? Object.entries(n.dataset).filter(e => !/^t[ndkcw]$/.test(e[0])).join(';') : '';
  const kids = (x, y) => { const yc = [...y.childNodes]; // conserva los nodos comunes; añade o quita los que sobran
    for (let i = 0; i < yc.length; i++) { const a = x.childNodes[i], b = yc[i];
      if (!a) { x.appendChild(b.cloneNode(true)); fresh = true; }
      else if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || ds(a) !== ds(b)) { x.replaceChild(b.cloneNode(true), a); fresh = true; }
      else if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; }
      else if (a.nodeType === 1) { for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); kids(a, b); } }
    while (x.childNodes.length > yc.length) x.removeChild(x.lastChild); };
  kids(el, t.content); return fresh; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Simplificación Douglas-Peucker sobre [x,y,x,y...]
function simplifyDP(pts, eps) {
  const n = pts.length / 2; if (n < 3) return pts.slice();
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let maxD = 0, idx = -1;
    const ax = pts[a * 2], ay = pts[a * 2 + 1], bx = pts[b * 2], by = pts[b * 2 + 1];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i * 2] - ax) * dy - (pts[i * 2 + 1] - ay) * dx) / L;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  const out = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

// Simplificación que respeta anillos cerrados (primer punto = último)
function simplifyPath(pts, eps) {
  const n = pts.length / 2; if (n < 4) return pts.slice();
  const closed = Math.abs(pts[0] - pts[pts.length - 2]) < 1e-6 && Math.abs(pts[1] - pts[pts.length - 1]) < 1e-6;
  if (!closed) return simplifyDP(pts, eps);
  let k = 1, bd = -1; for (let i = 1; i < n - 1; i++) { const d = (pts[i * 2] - pts[0]) ** 2 + (pts[i * 2 + 1] - pts[1]) ** 2; if (d > bd) { bd = d; k = i; } }
  const a = simplifyDP(pts.slice(0, k * 2 + 2), eps), b = simplifyDP(pts.slice(k * 2), eps);
  return a.concat(b.slice(2));
}

const Store = {
  get(k, def) { try { const v = localStorage.getItem('revuelta.' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('revuelta.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('revuelta.' + k); } catch (e) { } },
  keys(prefix) { const r = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('revuelta.' + prefix)) r.push(k.slice(9)); } } catch (e) { } return r; }
};

function downloadText(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

