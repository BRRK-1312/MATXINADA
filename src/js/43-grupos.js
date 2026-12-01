// =====================================================================
// GRUPOS — dividir, fusionar y plantillas de despliegue
// =====================================================================
const Groups = {
  split(g, gr) { const T = UNIT_TYPES[gr.type]; const live = gr.members.filter(m => !m.down);
    if (live.length < 4 && tot(gr) < 8) return { ok: false, why: 'Hacen falta al menos 4 personas para dividir' };
    if (Sim.coordUsed(g, gr.fac) + T.coord > g.fac[gr.fac].cap) return { ok: false, why: FACTIONS[gr.fac].res.c + ' completa' };
    const ng = makeGroup(g, gr.fac, gr.type); const c = Math.cos(gr.head), sn = Math.sin(gr.head), side = m => (m.x - gr.x) * -sn + (m.y - gr.y) * c;
    live.sort((a, b) => side(a) - side(b)); const move = new Set(live.slice(Math.ceil(live.length / 2)));
    gr.members = gr.members.filter(m => !move.has(m)); for (const m of move) { m.g = ng; m.target = null; ng.members.push(m); }
    gr.maxN = null; // al dividir la gran marcha, las dos partes son grupos normales
    ng.mass = Math.floor((gr.mass || 0) / 2); gr.mass = (gr.mass || 0) - ng.mass;
    Object.assign(ng, { morale: gr.morale, cohesion: gr.cohesion, fatigue: gr.fatigue, form: gr.form, stance: gr.stance, face: gr.face, head: gr.head, abilityCD: gr.abilityCD, ability2CD: gr.ability2CD || 0 });
    for (const q of [gr, ng]) { Sim.updateGroupCenter(g, q); q.ax = q.x; q.ay = q.y; q.anchor = [q.x, q.y]; q.orders = []; q.field = null; Form.layout(g, q); }
    return { ok: true, ng }; },
  merge(g, list) { list = list.filter(x => !x.dead && x.type === list[0].type && x.fac === list[0].fac).sort((a, b) => b.alive - a.alive);
    if (list.length < 2) return { ok: false, why: 'Selecciona dos o más grupos del mismo tipo' };
    const main = list[0]; let moved = 0;
    const mt = Mass.on(main.type);
    for (const o of list.slice(1)) { let room = capOf(main) - tot(main) - moved; if (room <= 0) break; const take = o.members.filter(m => !m.down).slice(0, room);
      const w = tot(main) + moved, nn = take.length + Math.min(o.mass || 0, Math.max(0, room - take.length)); if (!nn) continue; main.morale = (main.morale * w + o.morale * nn) / (w + nn); main.fatigue = (main.fatigue * w + o.fatigue * nn) / (w + nn);
      const ts = new Set(take); o.members = o.members.filter(m => !ts.has(m));
      for (const m of take) { if (!mt || main.members.filter(q => !q.down && !q.dead).length < MASS.sim) { m.g = main; m.target = null; main.members.push(m); } else { m.dead = true; main.mass = (main.mass || 0) + 1; } } // detrás, en la masa
      room -= take.length; const mm = Math.min(o.mass || 0, Math.max(0, room)); o.mass = (o.mass || 0) - mm; main.mass = (main.mass || 0) + mm; moved += take.length + mm;
      if (!o.members.some(m => !m.down) && !(o.mass > 0)) Sim.removeGroup(g, o, 'fusión'); else Sim.updateGroupCenter(g, o); }
    if (!moved) return { ok: false, why: UNIT_TYPES[main.type].name + ': el grupo ya está completo (' + capOf(main) + ')' };
    Sim.updateGroupCenter(g, main); Form.layout(g, main); return { ok: true, main, moved }; },
};
const TEMPLATES = { linea: { name: 'Avance en línea', desc: 'Todos en línea, y avanzan juntos al paso del más lento: el frente no se rompe', sync: true }, cordon: { name: 'Cordón', desc: 'Todos en línea, hombro con hombro' }, tenaza: { name: 'Tenaza', desc: 'Dos alas adelantadas y el centro algo atrás' }, retag: { name: 'Retaguardia', desc: 'Los que pegan delante, la masa en medio y el apoyo detrás' } };
const Deploy = {
  wOf(gr) { return clamp(Math.sqrt(Math.max(1, gr.alive)) * 7 + 10, 18, 60); },
  strong(gr) { return ['bloc', 'escudos', 'agentes', 'movil'].includes(gr.type); },
  support(gr) { const T = UNIT_TYPES[gr.type]; return !!(T.aura || T.builder || T.scout); },
  row(list, u, spacing, extra) { const tot = list.reduce((a, q) => a + Deploy.wOf(q) + spacing, -spacing); let v = -tot / 2; return list.map(q => { const w = Deploy.wOf(q); const o = Object.assign({ gr: q, u, v: v + w / 2, df: 0, form: 'linea', formW: w }, extra || {}); v += w + spacing; return o; }); },
  // posiciones locales (u hacia delante, v a la derecha) de cada grupo
  slots(id, sel) {
    if (id === 'cordon' || id === 'linea') return Deploy.row(sel, 0, 4);
    if (id === 'retag') { const f = sel.filter(Deploy.strong), b = sel.filter(Deploy.support), m = sel.filter(q => !f.includes(q) && !b.includes(q)); return [...Deploy.row(f, 0, 6), ...Deploy.row(m, -30, 6, { form: 'bloque' }), ...Deploy.row(b, -58, 6, { form: 'bloque' })]; }
    if (id === 'tenaza') { const c = sel.filter(q => !Deploy.support(q)), sup = sel.filter(Deploy.support); const L = c.filter((q, i) => i % 2 === 0), Rr = c.filter((q, i) => i % 2 === 1); const out = [];
      L.forEach((q, i) => out.push({ gr: q, u: 40 - i * 6, v: -60 - i * (Deploy.wOf(q) + 4), df: 0.55, form: 'cuna', formW: 0 }));
      Rr.forEach((q, i) => out.push({ gr: q, u: 40 - i * 6, v: 60 + i * (Deploy.wOf(q) + 4), df: -0.55, form: 'cuna', formW: 0 }));
      return out.concat(Deploy.row(sup, -24, 6, { form: 'bloque' })); }
    const T = Store.get('tpl.' + id, null); if (!T || !T.slots.length) return Deploy.row(sel, 0, 4);
    const left = sel.slice(), out = [];
    for (const sl of T.slots) { let k = left.findIndex(q => q.type === sl.type); if (k < 0) k = left.findIndex(q => Deploy.strong(q) === sl.strong); if (k < 0) k = 0; if (!left.length) break; const q = left.splice(k, 1)[0]; out.push({ gr: q, u: sl.u, v: sl.v, df: sl.df, form: sl.form, formW: sl.formW }); }
    return out.concat(Deploy.row(left, -40, 6));
  },
  save(slot, sel) { if (sel.length < 2) return false; let cx = 0, cy = 0, hx = 0, hy = 0; for (const q of sel) { cx += q.x; cy += q.y; hx += Math.cos(q.head); hy += Math.sin(q.head); } cx /= sel.length; cy /= sel.length; const f = Math.atan2(hy, hx), c = Math.cos(f), sn = Math.sin(f);
    const slots = sel.map(q => ({ type: q.type, strong: Deploy.strong(q), u: Math.round((q.x - cx) * c + (q.y - cy) * sn), v: Math.round(-(q.x - cx) * sn + (q.y - cy) * c), df: +(((q.head - f + Math.PI * 3) % (Math.PI * 2)) - Math.PI).toFixed(2), form: q.form, formW: q.formW || 0 }));
    Store.set('tpl.' + slot, { slots, n: sel.length, date: new Date().toISOString().slice(0, 10) }); return true; },
  // plan para un punto: mira desde el centro de la selección hacia el destino
  plan(id, sel, P) { let cx = 0, cy = 0; for (const q of sel) { cx += q.x; cy += q.y; } cx /= sel.length; cy /= sel.length;
    const f = dist(cx, cy, P[0], P[1]) > 12 ? Math.atan2(P[1] - cy, P[0] - cx) : Math.atan2(sel.reduce((a, q) => a + Math.sin(q.head), 0), sel.reduce((a, q) => a + Math.cos(q.head), 0)); const c = Math.cos(f), sn = Math.sin(f);
    return Deploy.slots(id, sel).map(sl => { const p = UI.snap(P[0] + sl.u * c - sl.v * sn, P[1] + sl.u * sn + sl.v * c, P[0], P[1]); return { gr: sl.gr, x: p[0], y: p[1], face: f + (sl.df || 0), form: sl.form, formW: sl.formW }; }); },
  apply(id, sel, P, shift) { const sync = TEMPLATES[id] && TEMPLATES[id].sync ? 'L' + G.tick + '_' + (sel[0] ? sel[0].id : 0) : undefined;
    for (const p of Deploy.plan(id, sel, P)) { if (p.form && FORMS[p.form] && p.gr.form !== p.form) Form.set(G, p.gr, p.form); Orders.issue(G, [p.gr], { t: 'move', x: p.x, y: p.y, face: p.face, formW: p.formW || undefined, sync, noAuto: !!sync }, shift); } },
  label(id) { if (TEMPLATES[id]) return TEMPLATES[id].name; const T = Store.get('tpl.' + id, null); return T ? 'Mío ' + id + ' (' + T.n + ')' : 'Mío ' + id + ' (vacío)'; },
};

