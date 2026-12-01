// =====================================================================
// COMISARIOS — carácter de la policía controlada por la IA
// =====================================================================
// asambleas: carácter de la revuelta cuando la lleva la IA
const ASSEMBLIES = {
  pacifista: { name: 'pacifista', desc: 'mucha animación y presencia, evita el choque y casi nunca usa molotov', engage: 1.45, molotov: 0.1, manifStance: 'pasiva', want: { manif: 0.42, bloc: 0.1, const: 0.12, apoyo: 0.13, anim: 0.2, vigia: 0.03 } },
  combativa: { name: 'combativa', desc: 'mucho Black bloc, busca el choque y lanza molotov a menudo', engage: 0.85, molotov: 1.4, want: { manif: 0.3, bloc: 0.32, const: 0.12, apoyo: 0.1, anim: 0.11, vigia: 0.05 } },
  okupa: { name: 'okupa', desc: 'se centra en abrir locales y levantar barricadas para defenderlos', engage: 1.1, molotov: 0.8, locs: true, want: { manif: 0.34, bloc: 0.18, const: 0.22, apoyo: 0.1, anim: 0.12, vigia: 0.04 } },
};
const PERSONAS = {
  prudente: { name: 'prudente', desc: 'levanta vallas, contiene y solo carga con clara ventaja', engage: 1.45, retreat: 10, ability: 0.8, barrier: 0.95, maxBar: 4, want: { agentes: 0.38, escudos: 0.4, movil: 0.07, logistica: 0.15 } },
  agresivo: { name: 'agresivo', desc: 'carga a menudo con la unidad móvil y persigue a los grupos que vacilan', engage: 0.8, retreat: -10, ability: 1.6, barrier: 0.3, maxBar: 1, hunt: true, want: { agentes: 0.42, escudos: 0.13, movil: 0.35, logistica: 0.1 } },
  negociador: { name: 'negociador', desc: 'rodea sin cargar y espera a que la moral de la revuelta caiga sola', engage: 1.25, retreat: 5, ability: 0.6, barrier: 0.6, maxBar: 2, contain: true, want: { agentes: 0.47, escudos: 0.3, movil: 0.08, logistica: 0.15 } },
};

