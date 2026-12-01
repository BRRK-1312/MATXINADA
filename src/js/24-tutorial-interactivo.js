// =====================================================================
// TUTORIAL INTERACTIVO
// =====================================================================
const Tutorial = {
  steps: [
    { text: 'Haz <b>clic izquierdo</b> sobre unos manifestantes (figuras de colores) para seleccionar su grupo. También puedes pulsar su <b>retrato</b> en la barra de abajo.', check: g => g.sel.length > 0 },
    { text: 'Haz <b>clic derecho</b> sobre la calle para mover el grupo. Fíjate en el <b>cursor</b>: anuncia la orden antes del clic (flecha mover, puño atacar, martillo construir, mano desmontar).', check: g => g.tutorial.flags.move },
    { text: 'Pulsa <b>ESPACIO</b> para la pausa táctica, da una orden con clic derecho mientras el juego está parado y vuelve a pulsar <b>ESPACIO</b> para que se cumpla.', check: g => g.tutorial.flags.pausedOrder && !g.paused },
    { text: 'Captura un sector nuevo: lleva grupos al corazón de un sector neutral (el círculo punteado alrededor del banderín) y quédate hasta que el anillo se complete. Mira el minimapa.', check: g => sectorsOwned(g, 'rev') >= 2 },
    { text: 'Construye: selecciona a los <b>Constructores</b>, pulsa <b>B</b> y elige <b>Barricada baja</b>. Haz clic sobre una calle: la barricada se ajusta sola de acera a acera (también puedes arrastrar para dibujarla).', check: g => g.fac.rev.stats.built >= 1 },
    { text: 'Incorpora un grupo nuevo: pulsa <b>I</b> y elige con un número, o deselecciona (clic en la calle) y usa los botones de la <b>tarjeta de órdenes</b>, abajo a la izquierda. Cuesta apoyo y ocupa coordinación.', check: g => g.fac.rev.stats.recruited >= 1 },
    { text: '¡Llega la policía! Aguanta hasta que se retire o pasen 90 s. Los avisos con <b>◎</b> se pueden pulsar para ir al lugar. Lo demás se te explicará cuando aparezca.', enter: g => { g.fac.pol.aiOff = false; spawnGroupAt(g, 'pol', 'agentes', null); g.fac.pol.res.a = 0; g.tutorial.t9 = g.t; Sim.note(g, 'Una unidad policial entra en la zona', 'warn'); },
      check: g => groupsOf(g, 'pol').length === 0 || g.t - g.tutorial.t9 > 90 },
  ],
  create(g, set) { return { step: 0, flags: {}, done: false, set: set || null }; },
  list(g) { return g && g.tutorial && g.tutorial.set === 'pj' ? PJ_STEPS : Tutorial.steps; },
  update(g) { const T = g.tutorial, L = Tutorial.list(g); if (T.done) return; if (T.step >= L.length) { T.done = true; return; } const S = L[T.step]; if (S.enter && !T.entered) { T.entered = true; T.t0 = g.t; S.enter(g); }
    if (S.check(g)) { T.step++; T.entered = false; if (T.step >= L.length) { T.done = true; } else if (g.t > 0.1) Sim.note(g, 'Tutorial: paso completado', 'good'); } },
  onOrder(g, o) { const T = g.tutorial; if (!T) return; if (o.t === 'move' || o.t === 'fight') T.flags.move = true; if (g.paused) T.flags.pausedOrder = true; }
};

