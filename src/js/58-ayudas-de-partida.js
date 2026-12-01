// =====================================================================
// AYUDAS DE PARTIDA — avisos, consejos, objetivo principal, iconos y cursores
// =====================================================================
const Alerts = {
  ping(g, x, y) { (g.pings || (g.pings = [])).push({ x, y, t: performance.now() }); if (g.pings.length > 8) g.pings.shift(); },
  autoPause(g, text) { if (g.demo || g.hs || !Settings.v.autoPause || g.paused || g.over || g.t - (g.lastAutoPause || -99) < 10) return; g.lastAutoPause = g.t; g.paused = true; g.autoPauseWhy = text; },
  go(g, n) { R.centerOn(n.x, n.y); Alerts.ping(g, n.x, n.y); },
  // cada 0,25 s: situación de los grupos del jugador
  scan(g) {
    if (g.demo) return; const P = g.cfg.faction;
    for (const gr of g.groups) {
      if (gr.dead || gr.fac !== P || !gr.alive) continue;
      const T = UNIT_TYPES[gr.type], S = sectorAtPx(g, gr.x, gr.y), where = S ? ' en ' + S.name : '', pos = { x: gr.x, y: gr.y };
      if (gr.combatT > 0) { Tips.show(g, 'combat'); if (gr.type === 'bloc') Tips.show(g, 'bloc'); }
      const o = gr.orders[0], mine = o && (o.t === 'attack' || o.t === 'fight' || o.t === 'hit');
      if (gr.hitsT && g.t - gr.hitsT < 1.2 && !mine && g.t - (gr.alHitT || -99) > 20) { gr.alHitT = g.t; const k = S ? S.id : -1; g.alSec = g.alSec || {};
        if (g.t - (g.alSec[k] || -99) > 15) { g.alSec[k] = g.t; Sim.note(g, 'Te atacan' + where + ' · ' + T.name, 'bad', P, Object.assign({ pause: true }, pos)); } }
      if (gr.morale < 20 && !gr.alWav) { gr.alWav = true; Tips.show(g, 'waver'); Sim.note(g, T.name + ' vacilando' + where, 'warn', P, pos); } else if (gr.morale > 35) gr.alWav = false;
      if (gr.lowT > 0 && !gr.alDisp) { gr.alDisp = true; Sim.note(g, T.name + ' a punto de ' + (P === 'rev' ? 'dispersarse' : 'retirarse') + where, 'bad', P, Object.assign({ pause: true }, pos)); } else if (gr.lowT <= 0) gr.alDisp = false;
    }
  },
};

const TIPS = {
  locs: '<b>Edificios:</b> cada sector tiene un edificio singular con un rótulo en la fachada. La revuelta puede abrir un local en los que están libres (<b>ALOKAGAI</b>): gaztetxe, sede sindical, asociación de vecinos o radio libre. La policía tiene comisarías y sedes, y se financia con los negocios (salones de juego, bancos, inmobiliarias). Lo que pasa en cada edificio depende de quién está <b>delante de la puerta</b> (el círculo punteado).',
  locOpen: '<b>Local abierto.</b> Si la policía se queda sola delante de la puerta lo desaloja o lo precinta: vuelve con gente para impedirlo. Los locales legales (sindicato, asociación de vecinos) solo se precintan con el protocolo en Carga.',
  locPress: '<b>Concentración ante un edificio policial:</b> con 12 personas o más delante de la puerta, y más que policías, la presión cuenta. Ante la comisaría, cada 30 s salen detenidos; ante la sede gubernamental se congela su presupuesto y escalar el protocolo cuesta opinión.',
  alert: 'Los avisos marcados con <b>◎</b> se pueden pulsar: la cámara salta al lugar y el minimapa lo señala con un destello. En Ajustes puedes activar la <b>pausa automática</b> ante avisos importantes.',
  opinion: '<b>Opinión pública</b> (arriba, junto a los recursos): la ciudad mira lo que hace cada bando. Cargar contra gente pacífica, encapsular y detener la ponen a favor de la revuelta; los molotov, los destrozos y atacar primero, en contra. Con opinión alta la revuelta ingresa más y los vecinos ayudan en sus sectores; con opinión baja, al revés.',
  hotspot: '<b>Punto caliente:</b> durante 90 s, quien tenga más gente dentro del círculo amarillo se lleva el premio (opinión, recursos o gente). Mira en Objetivos (O) cómo va.',
  rumor: '<b>Avisos de los vigías:</b> el círculo azul con «?» marca por dónde se mueve un grupo rival que aún no ves. La posición es aproximada; desaparece al verlo con tu gente o al cabo de un rato.',
  dilute: '<b>Diluirse:</b> el grupo se esconde entre el vecindario y no se le puede atacar. Puedes hacerlo reaparecer con un clic en su casilla de la fila de grupos (sobre la barra inferior), en tu punto de reunión o sector más cercano a la vista: tarda 20 s más el tiempo de cruzar la distancia. Sigue ocupando coordinación.',
  decaySector: 'Un sector tuyo se está quedando vacío: sin gente ni estructuras de la revuelta, el control baja poco a poco hasta volver a ser neutral. Deja un grupo o levanta una barricada para conservarlo.',
  sector: '¡Primer sector! Cada sector da una bonificación: <b>A</b> apoyo, <b>M</b> materiales, <b>C</b> coordinación y <b>★</b> cuenta doble para ganar. Pasa el ratón por encima de un sector para verla antes de ir a por él.',
  combat: 'Primer choque. Importa hacia dónde mira el grupo: los golpes por el flanco o por la espalda hacen más daño y bajan más la moral. Cambia la formación con <b>V</b> y la postura con <b>P</b>, y usa la pausa (<b>ESPACIO</b>) para pensar.',
  flank: '<b>Flancos:</b> atacar por un lado hace un 30 % más de daño y por detrás un 60 %. Fija al rival de frente y rodéalo por una calle lateral. La formación Bloque no tiene flancos débiles.',
  waver: 'Un grupo <b>vacila</b> cuando su moral baja de 20 (recuadro amarillo con «!»): pega menos. Si llega a 0 y no se recupera en 5 s, se dispersa. Sácalo del choque o acércale un grupo de apoyo.',
  bloc: '<b>Black bloc:</b> lanza piedras por su cuenta. Con <b>E</b> lanza un cóctel molotov (10 materiales): un foco de fuego que quema a cualquiera que esté dentro, también a tu gente.',
  support: '<b>Grupos de apoyo</b> (Cuidados, Animación, Logística): haz clic derecho sobre otro grupo tuyo y lo acompañarán solos, sin tener que moverlos a mano.',
  builder: '<b>Construcción:</b> con este grupo seleccionado pulsa <b>B</b>. Cuando no tiene órdenes, repara solo lo que esté dañado cerca.',
  barrier: 'Barrera rival a la vista. Si hay otra calle cerca, tus grupos la rodearán solos. Para derribarla, selecciona grupos y haz clic derecho sobre ella: el cursor se convierte en un puño. Las barricadas bajas se pueden saltar, aunque despacio.',
  barrio: 'La movilización se extiende a un barrio nuevo: sus sectores ya se pueden capturar.',
  deficit: 'Te has quedado sin fondos: el mantenimiento de los grupos supera los ingresos y la moral baja. Captura sectores o mantén menos grupos a la vez.',
  line: '<b>Barreras:</b> haz clic en una calle y se ajusta sola de acera a acera, o arrastra para dibujarla. La vista previa marca el frente (flechas), la ruta del rival antes (gris) y después (naranja) y el valor de la posición. <b>R</b> cambia el frente y <b>Shift</b> encadena tramos.',
  cover: '<b>A cubierto:</b> tus grupos están tras una barrera. A distancia les llega menos daño y ganan moral. Si el rival la rodea y se pone detrás, la cobertura se pierde. Con <b>Mantener</b> junto a una barrera, los grupos se colocan en línea tras ella.',
  breach: '<b>Brecha:</b> uno de los tramos de tu barrera ha caído y por ahí ya se puede pasar. Repárala con constructores (clic derecho sobre ella) o retira a tu gente antes de que se abra más.',
  decay: '<b>Mantenimiento:</b> una estructura tuya no tiene constructores cerca y pierde integridad poco a poco. Deja un grupo constructor a menos de 40 m para conservarla.',
  push: '<b>Barreras móviles:</b> los contenedores (y las vallas policiales) se pueden empujar. Arrastra con clic derecho desde el objeto hasta el destino y el grupo seleccionado más cercano lo llevará. Es más rápido que construir.',
  night: '<b>Noche:</b> cada grupo ve menos (salvo bajo las farolas o junto al fuego), se suma menos gente y las barricadas aguantan más y cubren mejor. Destrozar farolas oscurece una calle. Los <b>vigías</b> de la revuelta ven lejos también de noche.',
  phase: '<b>Fases:</b> la partida libre pasa por concentración, tensión y desalojo. Durante la concentración nadie quiere dar el primer golpe: quien lo dé provoca la escalada y le da ventaja al rival. En el desalojo, la policía recibe la orden de recuperar una plaza en 3 minutos.',
  encap: '<b>Encapsulados:</b> la línea rival (o una barrera) ha cerrado todas las salidas de este grupo y su moral se hunde. Ábrele paso desde fuera o atraviesa la línea. Un punto de reunión, un gaztetxe o un acceso propio dentro del cerco cuenta como salida.',
  returns: '<b>La gente vuelve:</b> parte de los grupos dispersados regresa una hora de juego después (2 min). Con un <b>punto de reunión</b> (o un <b>gaztetxe</b> en modo libre) vuelve la mitad; sin él, muy poca gente.',
  drone: '<b>Dron policial:</b> durante 20 s ve una zona amplia, también de noche. Si te ha localizado, cambia de calle.',
  rain: '<b>Lluvia:</b> mientras llueve, el fuego se apaga antes, los molotov tienen menos alcance, se suma menos gente y todo el mundo ve algo menos.',
  escudos: '<b>Nivel de alerta 2:</b> ya puedes incorporar Escudos y usar el <b>dron</b> (N) para vigilar una zona. En formación Línea cierran una calle, y su habilidad Muro (<b>Q</b>) aguanta casi cualquier empuje.',
};
 TIPS.peel = '<b>Retirar una sentada a pulso:</b> con el aviso de disolución cumplido, una unidad policial pegada a una sentada (sin combatir) se va llevando a la gente de uno en uno. Es lento y cuesta algo de opinión, mucho menos que cargar.';
TIPS.deleg = '<b>Delegación del Gobierno:</b> de vez en cuando manda una directriz (no cargar, proteger su sede, despejar una calle, evitar imágenes). Si la cumples, +50 de presupuesto y la normalidad avanza; si no, te desautoriza: pierdes presupuesto y moral, y la revuelta gana presión.';
TIPS.closed = '<b>Accesos cortados:</b> con una unidad de policía delante de un acceso (▸) o una parada de metro (M), la gente no puede entrar por ahí y llega menos. Cortar accesos mueve poco a poco la opinión pública a favor de la revuelta.';
TIPS.sit = '<b>Sentada:</b> la gente se sienta en el sitio. No golpea, la empujan mucho menos y cuenta más para el sector. Si la policía carga contra una sentada, la opinión pública se le vuelve en contra. Cualquier orden de moverse la levanta.';
TIPS.drift = '<b>La masa se deja llevar:</b> un grupo de manifestantes sin órdenes no se queda quieto en mitad de la calle: se acerca a lo que pasa (cámaras, puntos calientes, convocatorias, un jaleo). En el corazón de un sector propio, o con la orden Mantener (H), se queda donde está.';
TIPS.rumorNet = '<b>Información sin confirmar:</b> lo que llega por redes (o por la emisora) no siempre es cierto. Compruébalo antes de mover a toda tu gente.';
TIPS.arrive = '<b>La gente llega sola</b> por los accesos (▸) y las paradas de metro (M), más en hora punta y con la opinión a favor, y se une al grupo de manifestantes más cercano. Con <b>Convocar</b> (barra de la Asamblea, a la derecha, o tecla K) la llamas a un punto: si allí no hay nadie, se forma un grupo espontáneo.';
const Tips = {
  _s: null,
  seen() { return Tips._s || (Tips._s = Store.get('tipsSeen', {})); },
  show(g, k) { if (!g || g.demo || !Settings.v.tips || !TIPS[k]) return; const s = Tips.seen(); if (s[k]) return; s[k] = 1; Store.set('tipsSeen', s); (g.tipQ = g.tipQ || []).push(k); },
  reset() { Tips._s = {}; Store.del('tipsSeen'); },
};

// objetivo principal (barra de arriba) del modo libre
function mainObjFree(kind, need, total, limit) {
  if (kind === 'territorio') return gg => { const v = gg.vic || {};
    if (gg.vicNeed) need = gg.vicNeed(gg);
    if (gg.cfg.faction === 'rev') { const sc = sectorScore(gg, 'rev'); return sc >= need ? { text: 'Mantén ' + need + ' puntos de sector: ' + Math.floor(v.revHold || 0) + '/45 s', p: (v.revHold || 0) / 45 } : { text: 'Controla ' + need + ' puntos de sector (★ vale 2): ' + sc + '/' + need, p: sc / need }; }
    const n = gg.vicOut ? gg.vicOut(gg) : sectorsOwned(gg, 'rev'); return n ? { text: 'Recupera los sectores de la revuelta: le quedan ' + n + ' fuera de su acceso', p: 1 - n / gg.sectors.length } : gg.t <= 480 ? { text: 'Revuelta acorralada en su acceso: la cuenta empieza en el minuto 8', p: 0 } : { text: 'Revuelta acorralada: aguanta ' + Math.floor(v.polHold || 0) + '/60 s', p: (v.polHold || 0) / 60 }; };
  if (kind === 'presion') return gg => { const P = gg.press; if (!P) return { text: '', p: 0 }; const me = gg.cfg.faction === 'rev';
    return { text: (me ? 'Presión política ' + Math.round(P.pres) + '/100 · normalidad ' + Math.round(P.norm) : 'Normalidad ' + Math.round(P.norm) + '/100 · presión ' + Math.round(P.pres)) + ' · quedan ' + fmtTime(Math.max(0, Press.limit(gg) - gg.t)), p: (me ? P.pres : P.norm) / 100 }; };
  if (kind === 'dispersion') return gg => { const E = enemyOf(gg.cfg.faction), v = gg.vic || {}; const n = groupsOf(gg, E).length + gg.fac[E].queue.length; gg._maxE = Math.max(gg._maxE || 1, n); const c = v[E === 'rev' ? 'elimRev' : 'elimPol'] || 0;
    return n ? { text: 'Dispersa a todos los grupos rivales: quedan ' + n, p: 1 - n / gg._maxE } : { text: 'Rival sin grupos: ' + c + '/15 s', p: c / 15 }; };
  return gg => { const sc = sectorScore(gg, 'rev'), nd = Math.ceil(total * 0.4), left = fmtTime(limit - gg.t);
    return gg.cfg.faction === 'rev' ? { text: 'Ten ' + nd + ' puntos de sector al acabar (ahora ' + sc + ') · quedan ' + left, p: sc / nd } : { text: 'Que la revuelta no llegue a ' + nd + ' puntos (ahora ' + sc + ') · quedan ' + left, p: gg.t / limit }; };
}

// iconos y cursores en pixel art
function pixIcon(rows, pal, sc) {
  const h = rows.length, w = rows[0].length; const c = document.createElement('canvas'); c.width = w * sc; c.height = h * sc; const x = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const p = pal[rows[y][i]]; if (p) { x.fillStyle = p; x.fillRect(i * sc, y * sc, sc, sc); } }
  return c.toDataURL();
}
const CURSOR_COL = { move: '#7dffb0', follow: '#b48cff', attack: '#ff6050', build: '#ffe14d', dismantle: '#ffe14d' };
const CURSORS = {};
const UIIcons = {
  init() {
    const K = '#120e16';
    const arrow = ['k...............', 'kk..............', 'kwk.............', 'kwwk............', 'kwwwk...........', 'kwwwwk..........', 'kwwwwwk.........', 'kwwwwwwk........', 'kwwwwwwwk.......', 'kwwwwkkkkk......', 'kwwkwk..........', 'kwk.kwk.........', 'kk..kwk.........', 'k....kwk........', '.....kwk........', '......kk........'];
    const fist = ['................', '................', '...kk.kk.kk.kk..', '..kssksskssksskk', '..ksssssssssssk.', '..kkkkkssssssssk', '..kssssksssssssk', '...kssssssssssk.', '....ksssssssssk.', '.....kssssssssk.', '.....krrrrrrrrk.', '.....krrrrrrrrk.', '.....kkkkkkkkkk.'];
    const hammer = ['................', '.kkkkkkkkkkk....', '.kmmmmmmmmmk....', '.kmmmmmmmmmk....', '.kkkkkbbkkkk....', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kbbk.......', '.....kkkk.......'];
    const hand = ['...kk.kk.kk.....', '..kssksskssk....', '..kssksskssk....', '..kssksskssk....', '..kssksskssk.kk.', '..kssssssssskssk', '..ksssssssssssk.', '..kssssssssssk..', '..kssssssssssk..', '...kssssssssk...', '...kssssssssk...', '....kssssssk....', '....kbbbbbbk....', '....kbbbbbbk....', '....kkkkkkkk....'];
    const mk = (rows, pal, hx, hy, fb) => 'url(' + pixIcon(rows, pal, 2) + ') ' + hx * 2 + ' ' + hy * 2 + ', ' + fb;
    CURSORS.move = mk(arrow, { k: K, w: CURSOR_COL.move }, 0, 0, 'default');
    CURSORS.follow = mk(arrow, { k: K, w: CURSOR_COL.follow }, 0, 0, 'default');
    CURSORS.attack = mk(fist, { k: K, s: '#f1c7a1', r: CURSOR_COL.attack }, 8, 6, 'crosshair');
    CURSORS.build = mk(hammer, { k: K, m: '#c8d0d8', b: '#a06a3a' }, 5, 2, 'crosshair');
    CURSORS.dismantle = mk(hand, { k: K, s: '#f1c7a1', b: '#e8c040' }, 6, 6, 'pointer');
    const IC = {
      reva: [['.kk.kk..', 'krrkrrk.', 'krrrrrk.', 'krrrrrk.', '.krrrk..', '..krk...', '...k....', '........'], { k: K, r: '#e0457b' }],
      revm: [['........', 'kkkkkkkk', 'kbbkbbbk', 'kkkkkkkk', 'kbbbkbbk', 'kkkkkkkk', '........', '........'], { k: K, b: '#c0603a' }],
      revc: [['........', '.kk..kk.', 'kwwkkwwk', '.kk..kk.', '...kk...', '..kwwk..', '...kk...', '........'], { k: K, w: '#ffe14d' }],
      pola: [['..kkkk..', '.kyyyyk.', 'kyywyyyk', 'kywyyyyk', 'kyyyyyyk', 'kyyyyyyk', '.kyyyyk.', '..kkkk..'], { k: K, y: '#ffd34d', w: '#fff8c0' }],
      polm: [['kkkkkkkk', 'kbbbbbbk', 'kbkbbkbk', 'kbbkkbbk', 'kbbkkbbk', 'kbkbbkbk', 'kbbbbbbk', 'kkkkkkkk'], { k: K, b: '#8aa8bc' }],
      polc: [['...kk...', '..kyyk..', 'kkkyykkk', 'kyyyyyyk', '.kyyyyk.', '.kykkyk.', 'kk....kk', '........'], { k: K, y: '#9fd4ff' }],
      alert: [['...kk...', '..kbbk..', '.kbwbbk.', '.kbbbbk.', 'kkkkkkkk', 'kggggggk', 'kkkkkkkk', '........'], { k: K, b: '#3fa7ff', w: '#ffffff', g: '#6a7480' }],
      sector: [['kkkkk...', 'krrrrk..', 'krrrrrk.', 'krrrrk..', 'kkkkk...', 'k.......', 'k.......', 'k.......'], { k: K, r: '#e0457b' }],
    };
    let css = ''; for (const k in IC) css += `.ri-${k}{background-image:url(${pixIcon(IC[k][0], IC[k][1], 2)})}`;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }
};

function boot() {
  Rec.install();
  setTimeout(() => Settings.apply(), 0);
  Settings.load(); Sprites.init(); UIIcons.init(); R.init(); UI.init();
  $('hud').hidden = true; Menus.main(); I18n.apply();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); // instalable y sin conexión (solo publicado en la web) setTimeout(() => RLink.boot(), 400); addEventListener('hashchange', () => RLink.boot());
  requestAnimationFrame(mainLoop);
  const fav = document.createElement('link'); fav.rel = 'icon'; fav.href = LOGO_PNG; document.head.appendChild(fav);
  window.MATXINADA = window.REVUELTA = { get G() { return G; }, Sim, Nav, Build, Orders, Abil, Saves, MapLib, Game, Menus, UI, R, Settings, AI, Destr, Cover, Push };
}
window.addEventListener('load', boot);

