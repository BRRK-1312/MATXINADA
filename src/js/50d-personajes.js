// =====================================================================
// PERSONAJES — portavoz, fotógrafa, abogada y comisario
// =====================================================================
// personajes con nombre: portavoz, fotógrafa y abogada de la revuelta; comisario al mando de la policía
const CHAR_NAMES = { port: ['Itziar Goñi', 'Uxue Arregi', 'Maialen Otxoa', 'Irati Larrañaga', 'Nerea Salaberria', 'Garbiñe Zubia', 'Leire Etxabe', 'Ane Ugarte'], foto: ['Garazi Etxeberria', 'Lucía Pardo', 'Amaia Ruiz'], abog: ['Miren Agirre', 'Sara Ibáñez', 'Begoña Lasa'], comi: ['Ramos', 'Villanueva', 'Sáez', 'Olmedo'] };
const CHARS = { portBack: 150, abogT: 90, fotoCd: 300, fotoR: 30 };
const Chars = {
  on(g) { return Arrive.on(g) && g.cfg.mode !== 'demo' && g.cfg.mode !== 'editor'; },
  init(g) { g.chars = null; if (!Chars.on(g)) return; const R = mulberry32((g.cfg.seed ^ 0xc4a5) >>> 0), pk = a => a[Math.floor(R() * a.length)], C0 = g.cfg.cityCamp && g.cfg.cityCamp.chars;
    const C = g.chars = { tr: C0 && C0.tr ? Object.assign({}, C0.tr) : {}, pi: C0 ? C0.pi : Math.floor(R() * CHAR_NAMES.port.length), foto: C0 ? C0.foto : pk(CHAR_NAMES.foto), abog: C0 ? C0.abog : pk(CHAR_NAMES.abog), comi: C0 ? C0.comi : pk(CHAR_NAMES.comi), mid: null, lostT: null, abogT: CHARS.abogT, fotoCd: 0, nid: null, freed: 0, fotoHits: 0 };
    C.port = CHAR_NAMES.port[C.pi % CHAR_NAMES.port.length];
    const pr = (g.npcs || []).find(n => n.k === 'prensa'); if (pr) C.nid = pr.id;
    Chars.pickPort(g, true);
    const P = g.cfg.faction; if (g.cfg.bench) return;
    if (g.cfg.net) { Sim.note(g, 'Portavoz: ' + C.port + ' (★). Si la detienen, la asamblea se desorganiza. La abogada ' + C.abog + ' trabaja para sacar a los detenidos', 'info', 'rev'); Sim.note(g, 'Al mando del dispositivo: comisario ' + C.comi + '. La portavoz de la revuelta es ' + C.port, 'info', 'pol'); return; }
    if (C0 && C0.portDet) Sim.note(g, CHAR_NAMES.port[(C.pi + CHAR_NAMES.port.length - 1) % CHAR_NAMES.port.length] + ' sigue detenida: ' + C.port + ' toma la palabra en la asamblea', 'warn', 'rev');
    Sim.note(g, P === 'rev' ? 'Portavoz: ' + C.port + ' (★). Si la detienen, la asamblea se desorganiza. La abogada ' + C.abog + ' trabaja para sacar a los detenidos' : 'Al mando del dispositivo: comisario ' + C.comi + '. La portavoz de la revuelta es ' + C.port, 'info', P); },
  port(g) { const C = g.chars; if (!C || C.mid == null) return null; const m = g.members.find(q => q.id === C.mid); if (m) m.vip = 'port'; return m || null; },
  lose(g, m, det) { const C = g.chars; if (!C || C.lostT != null || m.id !== C.mid) return; const P = g.cfg.faction; C.lostT = g.t; C.det = det; C.mid = null;
    for (const q of groupsOf(g, 'rev')) q.morale = Math.max(0, q.morale - 8); if (det) Opinion.add(g, 3, 'detención de la portavoz', m.x, m.y);
    const txt = det ? 'Detienen a la portavoz ' + C.port + ': la asamblea se desorganiza' : 'La portavoz ' + C.port + ' acaba en el hospital: la asamblea se desorganiza';
    if (!g.demo) { Sim.note(g, txt, P === 'rev' ? 'bad' : 'good', null, { x: m.x, y: m.y }); Timeline.ev(g, 'event', txt, 'pol', m.x, m.y); } if (det) Moment.fire(g, 'port', m.x, m.y); },
  portIn(g, gr) { const C = g.chars; return !!(C && C.mid != null && gr.members.some(m => m.id === C.mid && !m.dead)); },
  portLost(g) { const C = g.chars; return !!(C && C.lostT != null); },
  delayK(g, gr) { return (gr.asmT > g.t ? 0.3 : 1) * (gr.fac === 'rev' && Chars.portLost(g) ? 1.5 : 1); },
  pickPort(g, first) { const C = g.chars; const gs = groupsOf(g, 'rev').filter(q => q.type === 'manif' && q.members.length).sort((a, b) => tot(b) - tot(a)); const gr = gs[0]; if (!gr) { C.mid = null; return; }
    const m = gr.members.find(q => !q.down && !q.dead) || gr.members[0]; m.casual = false; m.vip = 'port'; C.mid = m.id; C.lostT = null;
    if (!first && !g.demo) { Sim.note(g, 'La asamblea elige nueva portavoz: ' + C.port, g.cfg.faction === 'rev' ? 'good' : 'info', null, { x: m.x, y: m.y }); Timeline.ev(g, 'event', 'Nueva portavoz: ' + C.port, 'rev', m.x, m.y); } },
  update(g) { const C = g.chars; if (!C || g.over) return; const P = g.cfg.faction;
    // portavoz
    if (C.lostT == null) { const m = Chars.port(g); if (!m || m.dead) Chars.pickPort(g, true); } // se ha ido entre la masa: otra persona coge el megáfono
    else if (g.t - C.lostT >= CHARS.portBack) { C.pi++; C.port = CHAR_NAMES.port[C.pi % CHAR_NAMES.port.length]; Chars.pickPort(g, false); }
    // abogada: saca a un detenido de vez en cuando
    if (g.detained > 0) { C.abogT -= 1; if (C.abogT <= 0) { C.abogT = Chars.tr(g, 'abog', 'implacable') ? 60 : CHARS.abogT; g.detained--; C.freed++; Opinion.add(g, 0.5, 'detenidos liberados'); if (!g.demo) Sim.note(g, 'La abogada ' + C.abog + ' consigue la libertad de un detenido', P === 'rev' ? 'good' : 'info'); } } else C.abogT = CHARS.abogT;
    // fotógrafa: si la policía carga a su lado, escándalo
    const n = C.nid != null && (g.npcs || []).find(q => q.id === C.nid);
    if (n && g.t >= C.fotoCd && g.groups.some(q => !q.dead && q.fac === 'pol' && q.combatT > 0 && q.orders[0] && (q.orders[0].t === 'fight' || q.orders[0].t === 'attack') && q.members.some(m => !m.dead && dist2(m.x, m.y, n.x, n.y) < CHARS.fotoR * CHARS.fotoR))) {
      C.fotoCd = g.t + CHARS.fotoCd; C.fotoHits++; Opinion.add(g, Chars.tr(g, 'foto', 'premiada') ? 6 : 4, 'agresión a una fotógrafa', n.x, n.y); const txt = 'Escándalo: la policía golpea a la fotógrafa ' + C.foto;
      if (!g.demo) { Sim.note(g, txt, P === 'pol' ? 'bad' : 'good', null, { x: n.x, y: n.y }); Timeline.ev(g, 'event', txt, 'rev', n.x, n.y); } } },
  draw(b, g, inView) { const C = g.chars; if (!C) return; const m = C.lostT == null ? Chars.port(g) : null;
    if (m && !m.dead && inView(m.x, m.y, 20)) { const X = Math.round(m.x), Y = Math.round(m.y) - 16; b.fillStyle = OUTLINE; b.fillRect(X - 2, Y - 2, 5, 5); b.fillStyle = '#ffe14d'; b.fillRect(X - 1, Y - 1, 3, 3); b.fillRect(X, Y - 2, 1, 1); b.fillRect(X, Y + 2, 1, 1); b.fillRect(X - 2, Y, 1, 1); b.fillRect(X + 2, Y, 1, 1);
      if (R.cam.z > 2 && !(g.sel.includes(m.g) || UI.hoverGroup === m.g || Settings.v.labels)) drawTiny(b, C.port.split(' ')[0], X - Math.round(tinyWidth(C.port.split(' ')[0]) / 2), Y - 9, '#ffe14d', '#000'); }
    const n = C.nid != null && (g.npcs || []).find(q => q.id === C.nid); if (n && R.cam.z > 2 && inView(n.x, n.y, 20)) { const t = C.foto.split(' ')[0]; drawTiny(b, t, Math.round(n.x - tinyWidth(t) / 2), Math.round(n.y) - 22, '#e8e0d0', '#000'); } },
  carry(g) { const C = g.chars; if (!C) return null; return { pi: C.lostT != null && C.det ? C.pi + 1 : C.pi, foto: C.foto, abog: C.abog, comi: C.comi, portDet: C.lostT != null && !!C.det, tr: Object.assign({}, C.tr || {}) }; },
  tr(g, k, v) { return !!(g.chars && g.chars.tr && g.chars.tr[k] === v); },
};
