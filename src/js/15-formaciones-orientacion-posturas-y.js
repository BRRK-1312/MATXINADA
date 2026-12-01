// =====================================================================
// FORMACIONES, ORIENTACIÓN, POSTURAS Y FLANCOS
// =====================================================================
const FORMS = {
  linea: { name: 'Línea', key: 'L', speed: 1.0, dmg: 1.0, def: 1.0, block: 0.08, proj: 1.0, presence: 1.0, spacing: 7,
    desc: 'Frente ancho. Bloquea mejor de frente (los escudos cierran una calle) pero sufre por los flancos.' },
  columna: { name: 'Columna', key: 'C', speed: 1.18, dmg: 0.85, def: 0.9, block: 0, proj: 1.1, presence: 0.9, spacing: 7,
    desc: 'Estrecha y rápida: ideal para recorrer calles. Combate peor.' },
  cuna: { name: 'Cuña', key: 'W', speed: 1.05, dmg: 1.2, def: 0.9, block: 0, proj: 1.0, presence: 1.0, spacing: 7, knock: 1.7,
    desc: 'Para romper líneas: más daño y empuje de frente, menos defensa.' },
  bloque: { name: 'Bloque', key: 'B', speed: 0.9, dmg: 1.0, def: 1.05, block: 0.03, proj: 1.15, presence: 1.0, spacing: 7, allRound: true,
    desc: 'Compacto y sin flancos débiles (los ataques laterales cuentan como frontales). Más lento y vulnerable a piedras y humo.' },
  dispersa: { name: 'Dispersa', key: 'D', speed: 1.0, dmg: 0.8, def: 0.9, block: 0, proj: 0.5, presence: 1.25, spacing: 12,
    desc: 'Separados: la mitad de efecto de piedras, humo y fuego; más presencia en el sector. Pega menos y se cohesiona peor.' },
};
const FORM_ORDER = ['linea', 'columna', 'cuna', 'bloque', 'dispersa'];
const STANCES = {
  agresiva: { name: 'Agresiva', desc: 'Busca el choque y persigue a los rivales cercanos.' },
  defensiva: { name: 'Defensiva', desc: 'Mantiene la formación y solo combate a quien llega a su frente; lanzadores a distancia.' },
  pasiva: { name: 'Pasiva', desc: 'Evita el choque: no ataca, se cubre mejor y presiona solo con su presencia.' },
};
const STANCE_ORDER = ['agresiva', 'defensiva', 'pasiva'];
const DEFAULT_FORM = { vigia: ['dispersa', 'pasiva'], manif: ['bloque', 'defensiva'], bloc: ['linea', 'defensiva'], const: ['bloque', 'pasiva'], apoyo: ['bloque', 'pasiva'], anim: ['bloque', 'defensiva'],
  agentes: ['linea', 'defensiva'], infor: ['dispersa', 'pasiva'], escudos: ['linea', 'defensiva'], movil: ['cuna', 'agresiva'], logistica: ['bloque', 'pasiva'] };

const Form = {
  init(gr) { const d = DEFAULT_FORM[gr.type] || ['bloque', 'defensiva']; gr.form = d[0]; gr.stance = d[1]; gr.face = gr.face || 0; gr.head = gr.face; gr.formW = 0; },
  // desplazamientos locales (u hacia el frente, v hacia la derecha), centrados
  offsets(form, n, width) {
    const F = FORMS[form] || FORMS.bloque, s = F.spacing; const out = [];
    if (n <= 0) return out;
    if (form === 'cuna') { let r = 0; while (out.length < n) { for (let k = 0; k <= 2 * r && out.length < n; k++) out.push([-r * s * 0.85, (k - r) * s * 0.9]); r++; } }
    else {
      let per;
      if (form === 'linea') per = clamp(width ? Math.round(width / s) + 1 : Math.ceil(Math.sqrt(n) * 1.9), 2, n);
      else if (form === 'columna') per = n > 14 ? 3 : 2;
      else per = clamp(width ? Math.round(width / s) + 1 : Math.ceil(Math.sqrt(n)), 2, n);
      const rows = Math.ceil(n / per);
      for (let r = 0; r < rows; r++) { const cnt = Math.min(per, n - r * per); for (let k = 0; k < cnt; k++) {
        let u = -r * s, v = (k - (cnt - 1) / 2) * s;
        if (form === 'dispersa') { const h = Math.sin((r * 7 + k) * 12.9898) * 43758.5453; const j = h - Math.floor(h); u += (j - 0.5) * 5; v += ((j * 7) % 1 - 0.5) * 5; }
        out.push([u, v]); } }
    }
    let mu = 0, mv = 0; for (const o of out) { mu += o[0]; mv += o[1]; } mu /= out.length; mv /= out.length;
    for (const o of out) { o[0] -= mu; o[1] -= mv; }
    return out;
  },
  width(form, n, w) { const o = Form.offsets(form, n, w); let a = 0, b = 0; for (const p of o) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } return b - a + 6; },
  // asigna huecos a los integrantes (los más adelantados ocupan la primera fila)
  layout(g, gr, heading) {
    const alive = gr.members.filter(m => !m.down);
    const offs = Form.offsets(gr.form, alive.length, gr.formW);
    const h = heading != null ? heading : gr.head; const c = Math.cos(h), s = Math.sin(h);
    const ax = gr.ax != null ? gr.ax : gr.x, ay = gr.ay != null ? gr.ay : gr.y;
    const free = alive.slice();
    // orden de huecos: primera fila primero
    const order = offs.map((o, i) => i).sort((a, b) => offs[b][0] - offs[a][0] || offs[a][1] - offs[b][1]);
    for (const i of order) {
      const o = offs[i]; const wx = ax + o[0] * c - o[1] * s, wy = ay + o[0] * s + o[1] * c;
      let bi = 0, bd = Infinity; for (let k = 0; k < free.length; k++) { const d = dist2(free[k].x, free[k].y, wx, wy); if (d < bd) { bd = d; bi = k; } }
      const m = free.splice(bi, 1)[0]; if (!m) break; m.ou = o[0]; m.ov = o[1];
    }
    gr.layoutN = alive.length; gr.layoutForm = gr.form;
  },
  // posición del hueco de un integrante en el mundo; se encoge si choca con un edificio
  slot(g, gr, m) {
    const c = Math.cos(gr.head), s = Math.sin(gr.head); let k = 1;
    const ax = gr.ax, ay = gr.ay; const ou = m.ou || 0, ov = m.ov || 0;
    for (let t = 0; t < 5; t++) {
      const x = ax + (ou * c - ov * s) * k, y = ay + (ou * s + ov * c) * k;
      if (!Nav.blockedPx(g, x, y) && (k < 0.3 || Nav.los(g, ax, ay, x, y, 'move'))) return [x, y];
      k *= 0.6;
    }
    return [ax, ay];
  },
  // 0 frente, 1 flanco, 2 retaguardia del grupo defensor respecto a un atacante
  flank(gr, x, y) {
    if (!gr || gr.alive < 3) return 0;
    const a = Math.atan2(y - gr.y, x - gr.x); let d = Math.abs(((a - gr.head + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    let cat = d < Math.PI / 3 ? 0 : d < Math.PI * 2 / 3 ? 1 : 2;
    if (FORMS[gr.form] && FORMS[gr.form].allRound) cat = Math.max(0, cat - 1);
    return cat;
  },
  FLANK_DMG: [1, 1.3, 1.6], FLANK_MORALE: [1, 1.6, 2.2],
  noteFlank(g, gr, cat) {
    if (!cat) return; gr.hitDirs = gr.hitDirs || [0, 0, 0]; gr.hitDirs[cat] = g.t;
    if (g.t - (gr.flankFxT || -9) > 2.5 && (gr.vis[g.cfg.faction] || gr.fac === g.cfg.faction)) { gr.flankFxT = g.t; Tips.show(g, 'flank'); Fx.text(g, gr.x, gr.y - 26, cat === 2 ? '¡RETAGUARDIA!' : '¡FLANCO!', cat === 2 ? '#ff6050' : '#ffd34d'); }
  },
  set(g, gr, form) { if (!FORMS[form]) return; if (gr.travelForm) { gr.travelForm = null; if (gr.orders[0]) gr.orders[0].noAuto = true; } gr.form = form; gr.formW = 0; Form.layout(g, gr); },
  setStance(gr, st) { if (STANCES[st]) gr.stance = st; },
  // columna automática en trayectos largos; recupera su formación al llegar o al combatir (ambos bandos)
  autoTravel(g, gr, o, dd) {
    if (gr.travelForm) { if (!o || o.noAuto || dd < 48 || gr.combatT > 0) { gr.form = gr.travelForm; gr.travelForm = null; Form.layout(g, gr); } }
    else if (o && !o.noAuto && o.t !== 'regroup' && o.t !== 'hold' && dd > 140 && gr.combatT <= 0 && gr.form !== 'columna' && !(gr.type === 'escudos' && gr.abilityT > 0)) { gr.travelForm = gr.form; gr.form = 'columna'; Form.layout(g, gr); }
  },
  turn(a, b, max) { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + clamp(d, -max, max); },
};

