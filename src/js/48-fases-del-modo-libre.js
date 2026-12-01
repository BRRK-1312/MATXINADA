// =====================================================================
// FASES DEL MODO LIBRE — concentración, tensión y desalojo
// =====================================================================
const PHASES = { conc: 'Concentración', tens: 'Tensión', desal: 'Desalojo' };
const DESAL_UNITS = ['escudos', 'agentes'], DESAL_PRES = 1.5; // refuerzo y ventaja de presencia de la orden de desalojo (ajustados con el banco de pruebas)
// complejidad de la partida (modo libre): qué sistemas están activos
const CPLX = {
  basico: { name: 'Básico', sys: [], desc: 'Sectores, moral, formaciones y barricadas. Sin opinión pública, fases, protocolo, puntos calientes, clima, edificios ni multitud.' },
  estandar: { name: 'Estándar', sys: ['opinion', 'phase', 'protocol', 'hot', 'weather', 'events'], desc: 'Añade la opinión pública, las fases de la jornada, el protocolo policial, los puntos calientes, el clima y los sucesos.' },
  completo: { name: 'Completo', sys: null, desc: 'Todo: también edificios y locales, la ciudad (tráfico, transporte), prensa y observadores, avisos de vigías y la multitud que se va a casa.' },
};
const Cx = {
  lvl(g) { const c = g.cfg; return c.mode === 'free' && !c.mission && !c.scn && !c.quick && CPLX[c.cplx] ? c.cplx : 'completo'; },
  on(g, sys) { const L = CPLX[Cx.lvl(g)]; return !L.sys || L.sys.includes(sys); },
};
