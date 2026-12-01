// =====================================================================
// DATOS DE JUEGO — reglas ficticias y equilibradas
// =====================================================================
const FACTIONS = {
  rev: { id: 'rev', name: 'Revuelta', color: '#e0457b', light: '#ff8fb5', dark: '#7a1c3f',
    res: { a: 'Apoyo', m: 'Materiales', c: 'Coordinación' },
    resHelp: {
      a: 'para incorporar grupos y pagar su mantenimiento. Lo dan tus sectores.',
      m: 'para construir y reparar. Desmonta mobiliario para conseguir más.',
      c: 'cuántos grupos puedes dirigir a la vez.'
    } },
  pol: { id: 'pol', name: 'Policía', color: '#3fa7ff', light: '#9fd4ff', dark: '#173d66',
    res: { a: 'Presupuesto', m: 'Material', c: 'Mando' },
    resHelp: {
      a: 'para desplegar unidades y pagar su mantenimiento. Llega poco a poco y crece con la alerta.',
      m: 'para vallas y puestos. Llega con los relevos y con los sectores.',
      c: 'cuántas unidades puedes tener desplegadas a la vez.'
    } }
};

// Tipos de grupo. speed en px lógicos/s (1 casilla = 8 px = 2 m)
const UNIT_TYPES = {
  // ---------------- REVUELTA ----------------
  manif: { faction: 'rev', name: 'Manifestantes', short: 'MAN', members: 20, maxMembers: 250, hp: 30, dmg: 3.5, windup: 0.55, interval: 1.4, range: 7,
    speed: 17, block: 0.08, presence: 1.3, cost: { a: 30, m: 0 }, coord: 1, upkeep: 0.04, aggro: 34,
    desc: 'Numerosos. Aportan mucha presencia para capturar sectores e incorporan participantes en sectores propios.',
    ability: { id: 'consigna', name: 'Consigna', cd: 35, dur: 10, desc: 'Durante 10 s, +presencia ×2 e incorporación rápida.' } },
  bloc: { faction: 'rev', name: 'Black bloc', short: 'BLK', members: 6, maxMembers: 6, hp: 58, dmg: 9, windup: 0.32, interval: 0.95, range: 7,
    speed: 22, block: 0.3, presence: 0.8, cost: { a: 50, m: 0 }, coord: 1, upkeep: 0.09, aggro: 66,
    desc: 'Grupo pequeño y combativo. Lanza piedras a distancia, combate cuerpo a cuerpo y destruye vallas. Segunda habilidad: cóctel molotov.',
    ranged: { id: 'piedra', name: 'Piedras', range: 72, min: 14, cd: 1.9, dmg: 4, speed: 150 },
    ability: { id: 'aguante', name: 'Aguante', cd: 30, dur: 8, desc: 'Durante 8 s reduce el daño recibido a la mitad y la moral no baja de 30.' },
    ability2: { id: 'molotov', name: 'Cóctel molotov', cd: 30, dur: 0, target: true, range: 96, cost: 10, desc: 'Gasta 10 materiales. Crea un foco de fuego de 7 s que quema a quien esté dentro, desmoraliza y daña barreras y coches.' } },
  const: { faction: 'rev', name: 'Constructores', short: 'CON', members: 5, maxMembers: 6, hp: 26, dmg: 2, windup: 0.6, interval: 1.6, range: 7,
    speed: 17, block: 0.05, presence: 0.6, cost: { a: 35, m: 0 }, coord: 1, upkeep: 0.06, aggro: 24, builder: true,
    desc: 'Levantan, reparan y desmontan estructuras. Desmontan contenedores y coches para obtener materiales.',
    ability: { id: 'acopio', name: 'Acopio', cd: 40, dur: 0, desc: 'Obtiene 15 materiales de inmediato si no está en combate.' } },
  apoyo: { faction: 'rev', name: 'Cuidados', short: 'CUI', members: 5, maxMembers: 6, hp: 26, dmg: 1, windup: 0.6, interval: 1.8, range: 7,
    speed: 18, block: 0.05, presence: 0.6, cost: { a: 40, m: 0 }, coord: 1, upkeep: 0.06, aggro: 20, aura: { r: 44, morale: 1.6, fatigue: 2.5, heal: 0.8 },
    desc: 'Aura que recupera moral, salud y reduce la fatiga de los grupos cercanos; pone en pie a quien cae a su lado.',
    ability: { id: 'avituallamiento', name: 'Avituallamiento', cd: 40, dur: 0, desc: '+25 moral y −40 fatiga a los grupos aliados del radio.' } },
  anim: { faction: 'rev', name: 'Animación', short: 'ANI', members: 6, maxMembers: 8, hp: 26, dmg: 1, windup: 0.6, interval: 1.8, range: 7,
    speed: 17, block: 0.05, presence: 0.9, cost: { a: 40, m: 0 }, coord: 1, upkeep: 0.06, aggro: 20, aura: { r: 56, morale: 1.2, cohesion: 0.25, recruit: 2 },
    desc: 'Música y pancartas: aura de cohesión y moral; duplica la incorporación de manifestantes cercanos.',
    ability: { id: 'batukada', name: 'Batukada', cd: 45, dur: 10, desc: 'Durante 10 s el aura triplica su efecto.' } },
  vigia: { faction: 'rev', name: 'Vigías', short: 'VIG', members: 2, maxMembers: 3, hp: 26, dmg: 1.5, windup: 0.5, interval: 1.6, range: 7,
    speed: 30, block: 0.05, presence: 0.2, cost: { a: 20, m: 0 }, coord: 1, upkeep: 0.03, aggro: 0, scout: true,
    desc: 'Grupo pequeño y rápido que no combate. Parado en un cruce ve el doble de lejos, también de noche, y avisa de los grupos rivales que se mueven cerca.',
    ability: { id: 'otear', name: 'Otear', cd: 40, dur: 15, desc: 'Durante 15 s ve todavía más lejos.' } },
  // ---------------- POLICÍA ----------------
  agentes: { faction: 'pol', name: 'Agentes', short: 'AGE', members: 10, maxMembers: 10, hp: 40, dmg: 4.5, windup: 0.42, interval: 1.15, range: 7,
    speed: 20, block: 0.18, presence: 1.0, cost: { a: 40, m: 0 }, coord: 1, upkeep: 0.07, aggro: 40,
    desc: 'Unidad básica equilibrada. Puede lanzar un bote de humo disuasorio.',
    ability: { id: 'humo', name: 'Humo disuasorio', cd: 35, dur: 0, target: true, range: 88, desc: 'Lanza un proyectil arcade que crea una nube de 6 s: baja moral, visión y velocidad del rival.' } },
  escudos: { faction: 'pol', name: 'Escudos', short: 'ESC', members: 10, maxMembers: 10, hp: 64, dmg: 4, windup: 0.5, interval: 1.3, range: 7,
    speed: 15, block: 0.25, shield: 0.75, presence: 1.0, cost: { a: 55, m: 0 }, coord: 1, upkeep: 0.09, aggro: 36, demolish: 2.2,
    desc: 'Bloquean golpes frontales. Derriban barricadas el doble de rápido. Desbloqueo: alerta 2.',
    unlockAlert: 2,
    ability: { id: 'muro', name: 'Muro de escudos', cd: 30, dur: 8, desc: 'Durante 8 s no se mueven, reciben un 30 % del daño y empujan al contacto.' } },
  movil: { faction: 'pol', name: 'Unidad móvil', short: 'MOV', members: 5, maxMembers: 5, hp: 40, dmg: 5, windup: 0.4, interval: 1.1, range: 7,
    speed: 29, block: 0.15, presence: 0.8, cost: { a: 50, m: 0 }, coord: 1, upkeep: 0.08, aggro: 46,
    desc: 'Muy rápida. Su carga derriba y desmoraliza. Desbloqueo: alerta 3.',
    unlockAlert: 3,
    ability: { id: 'carga', name: 'Carga', cd: 25, dur: 2.2, desc: 'Velocidad ×2,4 durante 2 s; cada impacto empuja y resta moral.' } },
  logistica: { faction: 'pol', name: 'Logística', short: 'LOG', members: 5, maxMembers: 5, hp: 36, dmg: 2, windup: 0.6, interval: 1.6, range: 7,
    speed: 19, block: 0.1, presence: 0.5, cost: { a: 40, m: 0 }, coord: 1, upkeep: 0.06, aggro: 20, builder: true, aura: { r: 44, morale: 1.4, fatigue: 2.5, heal: 0.8 },
    desc: 'Montan vallas y puestos, retiran escombros y recuperan a las unidades cercanas.',
    ability: { id: 'relevo', name: 'Relevo', cd: 45, dur: 0, desc: '+20 moral, −50 fatiga y +salud a las unidades del radio.' } },
  infor: { faction: 'pol', name: 'Información', short: 'INF', members: 3, maxMembers: 3, hp: 30, dmg: 1.5, windup: 0.5, interval: 1.6, range: 7,
    speed: 26, block: 0.05, presence: 0.2, cost: { a: 45, m: 0 }, coord: 1, upkeep: 0.05, aggro: 0, scout: true, unlockAlert: 2,
    desc: 'Agentes de paisano que no combaten. Parados ven el doble de lejos, también de noche. Si la revuelta los descubre de cerca, la opinión se inclina en su contra. Desbloqueo: alerta 2.',
    ability: { id: 'identificar', name: 'Identificar', cd: 60, dur: 15, desc: 'Durante 15 s se ve a toda la revuelta en un radio amplio y los grupos diluidos tardan 30 s más en reaparecer.' } },
};
const FACTION_TYPES = { rev: ['manif', 'bloc', 'const', 'apoyo', 'anim', 'vigia'], pol: ['agentes', 'escudos', 'movil', 'logistica', 'infor'] };

// Estructuras. w,h en casillas (orientación horizontal); block = bloquea el paso
const STRUCT_TYPES = {
  // barreras lineales: se dibujan de acera a acera y se pagan por tramos de 2 m (una casilla)
  barr_l: { faction: 'rev', name: 'Barricada baja', line: true, low: true, block: true, hpCell: 50, costCell: 5, timeCell: 2,
    desc: 'Frena el paso: se puede saltar, pero despacio. Da cobertura a quien está detrás. Barata y rápida.' },
  barr_r: { faction: 'rev', name: 'Barricada alta', line: true, block: true, hpCell: 120, costCell: 12, timeCell: 5,
    desc: 'Corta el paso del todo y da cobertura. Más cara y lenta de levantar.' },
  reunion: { faction: 'rev', name: 'Punto de reunión', w: 2, h: 2, block: false, hp: 120, cost: 30, time: 10,
    desc: 'Los nuevos grupos aparecen aquí. +1 coordinación y +moral cercana.' },
  apoyo_e: { faction: 'rev', name: 'Espacio de apoyo', w: 2, h: 2, block: false, hp: 120, cost: 35, time: 12,
    desc: 'Recupera salud, moral y fatiga de los grupos que están cerca.' },
  olla: { faction: 'rev', name: 'Olla popular', w: 2, h: 2, block: false, hp: 90, cost: 25, time: 8, upkeepM: 0.08,
    desc: 'Comida caliente para quien aguanta en la calle: quita mucha fatiga y cura un poco a los grupos cercanos. Consume 0,08 materiales por segundo; sin material, se apaga.' },
  altavoz: { faction: 'rev', name: 'Asamblea con altavoz', w: 2, h: 2, block: false, hp: 100, cost: 30, time: 10,
    desc: '+moral en radio amplio e incorporación ×1,5 de manifestantes cercanos. +0,2 apoyo/s.' },
  valla: { faction: 'pol', name: 'Valla de contención', line: true, block: true, push: true, hpCell: 80, costCell: 6, timeCell: 2,
    desc: 'Barrera metálica que corta el paso y da cobertura. Se puede empujar a otra posición.' },
  mando: { faction: 'pol', name: 'Puesto de mando', w: 2, h: 2, block: false, hp: 160, cost: 40, time: 12,
    desc: 'Las unidades nuevas aparecen aquí. +1 mando y +moral cercana.' },
  relevo_e: { faction: 'pol', name: 'Punto de relevo', w: 2, h: 2, block: false, hp: 140, cost: 30, time: 10,
    desc: 'Recupera salud, moral y fatiga de las unidades cercanas.' },
};
const FACTION_STRUCTS = { rev: ['barr_l', 'barr_r', 'reunion', 'apoyo_e', 'altavoz', 'olla'], pol: ['valla', 'mando', 'relevo_e'] };
// con edificios (modo libre y partida rápida), el gaztetxe y la sede sindical sustituyen al punto de reunión, el espacio de apoyo y el altavoz
const LOC_REPLACED = ['reunion', 'apoyo_e', 'altavoz'];
function structsOf(g, f) { return g.locs && g.locs.length ? FACTION_STRUCTS[f].filter(t => !LOC_REPLACED.includes(t)) : FACTION_STRUCTS[f]; }
const LINE_MIN = 2, LINE_MAX = 16;   // tramos por barrera
const LOW_COST = 4;                  // coste de ruta de una casilla con barricada baja (saltarla es lento)
const MAINT_R = 160;                 // radio (px) en el que un constructor propio mantiene una estructura

const PROP_TYPES = {
  bench: { name: 'Banco', block: false, hp: 40, mat: 3 },
  lamp: { name: 'Farola', block: false, hp: 50, mat: 2 },
  bin: { name: 'Contenedor', block: true, hp: 70, mat: 12, push: true },
  car: { name: 'Coche aparcado', block: true, hp: 140, mat: 20, fire: true },
  kiosk: { name: 'Quiosco', block: true, hp: 120, mat: 15 },
};

const SECTOR_BONUS = {
  apoyo: { name: 'Vecindario', icon: 'A', desc: '+0,4 apoyo/presupuesto por segundo' },
  materiales: { name: 'Almacenes', icon: 'M', desc: '+0,25 materiales por segundo' },
  coord: { name: 'Nudo de calles', icon: 'C', desc: '+1 coordinación/mando máximo' },
  clave: { name: 'Plaza clave', icon: '★', desc: 'Cuenta doble para la victoria territorial; +0,2 apoyo/s' },
};

const DIFFICULTY = {
  muyfacil: { name: 'Muy fácil', react: 4.5, ability: 0.25, focus: 0.2, retreatMorale: 45, bonus: 1.5, desc: 'La IA reacciona cada 4,5 s y apenas usa habilidades; tú empiezas con un 50 % más de recursos.' },
  facil: { name: 'Fácil', react: 3.0, ability: 0.4, focus: 0.3, retreatMorale: 40, desc: 'Reacciona cada 3 s, usa poco las habilidades y ataca de forma dispersa.' },
  normal: { name: 'Normal', react: 1.5, ability: 0.75, focus: 0.6, retreatMorale: 28, desc: 'Reacciona cada 1,5 s y coordina ataques de 2 grupos.' },
  dificil: { name: 'Difícil', react: 0.7, ability: 1.0, focus: 1.0, retreatMorale: 20, desc: 'Reacciona cada 0,7 s, usa siempre las habilidades y concentra fuerzas.' },
};

const GRAFFITI = ['HERRIA', 'AURRERA', 'AUZOA', 'BIZI', 'BARRIO VIVO', 'GORA', 'NI UN PASO', 'ASKE', 'KALEA', 'TODAS', 'BAT', 'EZ', 'SÍ', 'OTRO MUNDO'];
const CHANTS = ['AURRERA!', 'HERRIA!', 'EZ, EZ, EZ!', '¡AQUÍ ESTAMOS!', 'BAT EGIN!', 'KALEAK GUREAK!', '¡NI UN PASO ATRÁS!']; // consignas en bocadillo
const BANNERS_CTX = { desal: ['NO NOS MOVERÁN', 'HEMEN GAUDE', 'EZ GOAZ'], night: ['GAUA GUREA', 'HEMEN GAUDE', 'AURRERA!'], march: ['AUZOA BIZIRIK', 'BARRIO VIVO', 'BAT EGIN'] };
const BANNERS = ['AURRERA!', 'AUZOA GUREA', 'BARRIOS VIVOS', 'HERRIA', 'BAT EGIN', 'NO NOS MOVERÁN', 'HEMEN GAUDE', 'GURE KALEAK', 'VIVIENDA DIGNA', 'ETXEAK BIZITZEKO'];

