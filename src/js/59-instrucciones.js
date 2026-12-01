// =====================================================================
// INSTRUCCIONES — castellano y euskera
// =====================================================================
const HELP = {
es: `<h1>MATXINADA · Instrucciones</h1>
<h2>Qué es</h2>
<p>Juego de estrategia urbana en tiempo real con <b>pausa táctica</b>. Diriges <b>grupos</b> de personajes por una ciudad vista desde arriba. Puedes jugar con la <b>Revuelta</b> o con la <b>Policía</b>, y el ordenador controla al otro bando. Cada bando ve solo lo que tienen a la vista sus grupos y estructuras; las zonas fuera de su vista aparecen oscurecidas.</p>
<h2>Menú principal</h2>
<ul><li><b>Campaña:</b> un tutorial y cinco misiones por bando. Cada misión se desbloquea al ganar la anterior.</li>
<li><b>Modo libre:</b> eliges mapa, bando, dificultad, recursos iniciales, límite de personajes, condición de victoria, barrios y semilla.</li>
<li><b>Seleccionar ciudad:</b> descargar Vitoria-Gasteiz u otra zona real de OpenStreetMap, o importar un archivo de mapa.</li>
<li><b>Laboratorio:</b> escenarios propios (crear, jugar y compartir situaciones con el editor) y banco de pruebas.</li>
<li><b>Partida rápida:</b> 12 minutos en el mapa seleccionado, con comisario, hora, clima y un evento al azar; al final, una puntuación.</li>
<li><b>Ajustes:</b> opciones de vista, sonido, idioma y controles.</li>
<li><b>Instrucciones</b>, <b>Cargar partida</b>, <b>Ajustes</b> (también el idioma de la interfaz: castellano o euskera) y <b>Créditos</b>.</li></ul>
<p>Conviene empezar por el <b>tutorial</b>: te guía paso a paso con el juego en marcha.</p>
<h2>Controles</h2>
<table><tr><th>Acción</th><th>Control</th></tr>
<tr><td>Seleccionar un grupo</td><td>Clic izquierdo sobre un personaje</td></tr>
<tr><td>Seleccionar varios</td><td>Arrastrar un rectángulo · Shift+clic añade o quita</td></tr>
<tr><td>Todos los del mismo tipo en pantalla</td><td>Doble clic</td></tr>
<tr><td>Orden contextual / marchar conservando la disposición</td><td>Clic derecho</td></tr>
<tr><td>Desplegar en una línea (anchura y frente)</td><td>Arrastrar con el botón derecho</td></tr>
<tr><td>Acompañar a otro grupo (Cuidados, Animación, Logística)</td><td>Clic derecho sobre un grupo propio</td></tr>
<tr><td>Formación siguiente / Postura siguiente</td><td>V / P</td></tr>
<tr><td>Encadenar órdenes</td><td>Shift + clic derecho</td></tr>
<tr><td>Pausa táctica</td><td>Espacio</td></tr>
<tr><td>Velocidad ×1 / ×2</td><td>T</td></tr>
<tr><td>Cámara</td><td>WASD o flechas · botón central y arrastrar · clic en el minimapa</td></tr>
<tr><td>Zoom</td><td>Rueda del ratón</td></tr>
<tr><td>Asignar la selección a una tecla</td><td>Ctrl/Alt + número, o K y luego el número</td></tr>
<tr><td>Recuperar un grupo asignado</td><td>Número (dos veces seguidas centra la cámara)</td></tr>
<tr><td>Habilidad</td><td>Q</td></tr>
<tr><td>Cóctel molotov (black bloc)</td><td>E y clic en el destino</td></tr>
<tr><td>Construir</td><td>B · barreras: clic para ajustarla a la calle, arrastre para dibujarla (Alt: 8 direcciones), R cambia el frente, Shift encadena tramos</td></tr>
<tr><td>Empujar un contenedor o una valla propia</td><td>Arrastrar con clic derecho desde el objeto hasta el destino</td></tr>
<tr><td>Avanzar combatiendo</td><td>C y clic en el destino</td></tr>
<tr><td>Mantener posición (y postura defensiva; junto a una barrera propia, en línea tras ella) / Detenerse / Reagruparse</td><td>H / X / G</td></tr>
<tr><td>Centrar la cámara en la selección</td><td>F</td></tr>
<tr><td>Objetivos y estadísticas</td><td>O</td></tr>
<tr><td>Instrucciones</td><td>F1</td></tr>
<tr><td>Cancelar o abrir el menú</td><td>Esc</td></tr>
<tr><td>Cancelar o desmontar la estructura seleccionada</td><td>Supr</td></tr>
<tr><td>Panel de rendimiento</td><td>F3</td></tr>
<tr><td>Dividir el grupo seleccionado / fusionar grupos del mismo tipo</td><td>J / U</td></tr>
<tr><td>Silenciar o activar el sonido</td><td>M</td></tr>
<tr><td>Saltar al siguiente grupo (Shift: al anterior)</td><td>Tab</td></tr>
<tr><td>Marcar el punto de reunión de los grupos nuevos</td><td>Y · clic derecho en el mapa lo quita</td></tr>
<tr><td>Habilidad automática o manual</td><td>Clic derecho sobre el botón de la habilidad, o en Postura</td></tr>
<tr><td>Seleccionar todos los grupos</td><td>Ctrl + A</td></tr>
<tr><td>Siguiente grupo ocioso (parado, sin órdenes y fuera del centro de un sector)</td><td>. (punto) o la casilla del escudo</td></tr>
<tr><td>Ir al último aviso</td><td>Inicio</td></tr>
<tr><td>Incorporar grupos</td><td>I y un número · Shift+clic en el botón: ×5 · clic en un grupo en camino lo cancela</td></tr>
<tr><td>Elegir en una página de la tarjeta (formación, postura, construir, despliegue)</td><td>Números 1-9 · Esc vuelve</td></tr></table>
<h3>La pantalla</h3>
<ul><li><b>Arriba:</b> tus recursos, la hora y la fase de la jornada.</li>
<li><b>Abajo a la izquierda, la tarjeta de órdenes:</b> cada orden ocupa siempre la misma casilla y lleva su tecla. Algunas abren una página (Formación, Postura, Construir, Despliegue, la de tu bando); deja el ratón encima de un botón para leer qué hace, qué cuesta y por qué no está disponible.</li>
<li><b>Abajo en el centro:</b> la ficha de lo que tienes seleccionado. Con varios grupos, un clic en una casilla se queda solo con ese; Shift+clic lo quita.</li>
<li><b>Abajo a la derecha:</b> el minimapa. Clic para mover la cámara, clic derecho para dar una orden.</li>
<li><b>Sobre la barra, la fila de grupos:</b> el escudo cuenta los grupos ociosos; después van todos tus grupos, los que están en camino y los diluidos.</li></ul>
<p>Las teclas se pueden reasignar en <b>Ajustes</b>.</p>
<h3>El clic derecho según dónde pinches</h3>
<ul><li><b>Calle:</b> el grupo se desplaza hasta ahí.</li>
<li><b>Enemigo:</b> el grupo lo ataca.</li>
<li><b>Grupo propio:</b> los grupos de Cuidados, Animación o Logística seleccionados lo acompañan.</li>
<li><b>Barricada o valla rival:</b> el grupo la derriba.</li>
<li><b>Proyecto propio o estructura dañada:</b> los constructores la levantan o la reparan.</li>
<li><b>Contenedor, coche, banco o escombros:</b> los constructores lo desmontan y consiguen materiales; los demás grupos lo destrozan.</li></ul>
<h2>Mover y desplegar grupos</h2>
<ul><li><b>Clic derecho:</b> el grupo marcha en bloque hasta el punto y llega mirando en la dirección en que avanzaba. Con varios grupos seleccionados, <b>conservan su disposición</b> (quien iba a la izquierda sigue a la izquierda).</li>
<li><b>Arrastrar con el botón derecho:</b> dibujas la línea donde se despliegan. El largo de la línea marca el ancho del frente, y el grupo mira hacia el lado contrario al que llega. Con varios grupos, se reparten a lo largo de la línea según su tamaño. Verás la colocación en verde antes de soltar.</li>
<li>Para <b>girar en el sitio</b>, arrastra una línea corta sobre la posición del grupo.</li>
<li>El grupo marcha como un bloque: avanza al paso de los rezagados y, en calles estrechas, la formación se comprime.</li>
<li>La flecha delante del grupo seleccionado indica su <b>frente</b>.</li></ul>
<h2>Formaciones</h2>
<table><tr><th>Formación</th><th>Efecto</th></tr>
<tr><td><b>Línea</b></td><td>Frente ancho. Bloquea mejor de frente (los escudos en línea cierran una calle), pero sufre por los flancos.</td></tr>
<tr><td><b>Columna</b></td><td>Estrecha y un 18 % más rápida: ideal para recorrer calles. Combate peor.</td></tr>
<tr><td><b>Cuña</b></td><td>Para romper líneas: +20 % de daño y más empuje de frente, menos defensa.</td></tr>
<tr><td><b>Bloque</b></td><td>Compacta y sin flancos débiles (los golpes laterales cuentan como frontales). Más lenta y más expuesta a piedras y humo.</td></tr>
<tr><td><b>Dispersa</b></td><td>Separados: piedras, humo y fuego hacen la mitad de efecto y hay más presencia en el sector. Pegan menos.</td></tr></table>
<p>Cámbiala desde la tarjeta de órdenes o con <b>V</b>.</p>
<h2>Posturas</h2>
<ul><li><b>Agresiva:</b> busca el choque y persigue a los rivales cercanos.</li>
<li><b>Defensiva:</b> mantiene la formación y solo combate a quien llega a su frente; quienes lanzan piedras lo hacen a distancia.</li>
<li><b>Pasiva:</b> no ataca, se cubre mejor y presiona solo con su presencia (útil para manifestantes).</li></ul>
<p>Cámbiala con los botones del panel o con <b>P</b>. <b>Mantener (H)</b> detiene el grupo, lo forma y lo pone en defensiva. <b>Combatir (C)</b> hace que avance en agresiva hasta el destino.</p>
<h2>Frente, flancos y retaguardia</h2>
<ul><li>Importa hacia dónde mira el grupo. Un ataque por el <b>flanco</b> hace un 30 % más de daño y baja un 60 % más la moral; por la <b>retaguardia</b>, un 60 % más de daño y más del doble de moral.</li>
<li>Los escudos no protegen por la espalda.</li>
<li>Un grupo golpeado a la vez por el flanco y la retaguardia está <b>rodeado</b> y pierde moral muy deprisa. Verás avisos de «¡FLANCO!» y «¡RETAGUARDIA!».</li></ul>
<h2>Multitudes y pánico</h2>
<ul><li>Los grupos grandes avanzan más despacio, y la gente se atasca cuando se amontona en calles estrechas.</li>
<li>El pánico se contagia: cuando un grupo se dispersa o cae gente a su lado, los grupos aliados cercanos pierden moral, y un grupo que vacila desanima a los vecinos.</li></ul>
<h2>La pausa táctica</h2>
<p>Con <b>Espacio</b> el tiempo se detiene. Mientras está en pausa puedes seleccionar grupos, dar y encadenar órdenes, colocar construcciones, activar habilidades y consultar sectores con el ratón. Al reanudar, todo se ejecuta a la vez. Nada avanza durante la pausa: ni combates, ni obras, ni tiempos de recuperación.</p>
<h2>Los grupos</h2>
<ul><li><b>Integrantes y salud:</b> al llegar a 0 de salud, un personaje cae y abandona la zona.</li>
<li><b>Moral:</b> es lo más importante.<ul>
<li>Baja al recibir golpes, perder integrantes, estar en inferioridad, en el humo o junto al fuego, y si te quedas sin recursos.</li>
<li>Sube cuando el grupo descansa unido, en sectores propios y cerca de grupos o instalaciones de apoyo.</li>
<li><b>Si llega a 0 el grupo se dispersa</b> (revuelta) o se retira (policía), aunque no haya perdido a nadie.</li></ul></li>
<li><b>Cohesión:</b> baja si el grupo está desperdigado y entonces pega menos. Reagruparse (G) la recupera.</li>
<li><b>Fatiga:</b> sube al combatir y al caminar mucho, y frena y debilita al grupo. Se recupera descansando.</li></ul>
<h2>Revuelta</h2>
<table><tr><th>Grupo</th><th>Coste</th><th>Función</th></tr>
<tr><td><b>Manifestantes</b></td><td>30</td><td>Numerosos, con mucha presencia para capturar sectores. En sectores propios <b>incorporan vecinos</b> (hasta 24 personas). Habilidad <i>Consigna</i>: el doble de presencia e incorporación.</td></tr>
<tr><td><b>Black bloc</b></td><td>50</td><td>6 integrantes. <b>Lanzan piedras</b> solos a quien tengan a tiro (hasta unos 18 m) y combaten cuerpo a cuerpo si el rival se acerca o les ordenas atacar. Habilidad <i>Aguante</i> (Q): recibe la mitad de daño y la moral no baja de 30. Segunda habilidad <i>Cóctel molotov</i> (E): gasta 10 materiales y crea un foco de fuego de 7 s que quema a quien esté dentro (de cualquier bando), desmoraliza, daña barreras y prende coches.</td></tr>
<tr><td><b>Constructores</b></td><td>35</td><td>Levantan, reparan y desmontan. Habilidad <i>Acopio</i>: +15 materiales.</td></tr>
<tr><td><b>Cuidados</b></td><td>40</td><td>Aura que recupera salud y moral y reduce la fatiga. Habilidad <i>Avituallamiento</i>: +25 de moral y −40 de fatiga a los grupos cercanos.</td></tr>
<tr><td><b>Animación</b></td><td>40</td><td>Música y pancartas: más cohesión y moral, y el doble de incorporación a su alrededor. Habilidad <i>Batukada</i>: el aura triplica su efecto durante 10 s.</td></tr>
<tr><td><b>Vigías</b></td><td>20</td><td>Dos o tres personas rápidas que no combaten. Paradas ven el doble de lejos, también de noche. Habilidad <i>Otear</i>: aún más visión durante 15 s.</td></tr></table>
<p><b>Recursos de la revuelta</b></p>
<ul><li><b>Apoyo:</b> sirve para incorporar grupos y para mantenerlos. Lo generan los sectores que controlas.</li>
<li><b>Reserva máxima:</b> los ingresos normales dejan de acumularse a partir de 250 de apoyo o presupuesto y 150 de material (los premios puntuales pueden superarlo), así que conviene gastarlo.</li>
<li><b>Materiales:</b> sirven para construir y reparar. Salen de los sectores de almacenes y de desmontar mobiliario. Se empieza con material suficiente para levantar barricadas desde el primer momento.</li>
<li><b>Coordinación:</b> el número máximo de grupos que puedes tener a la vez.</li></ul>
<h2>Policía</h2>
<table><tr><th>Unidad</th><th>Coste</th><th>Función</th></tr>
<tr><td><b>Agentes</b></td><td>40</td><td>Unidad equilibrada. Habilidad <i>Humo disuasorio</i>: lanza un proyectil que crea una nube que baja la moral y la visión del rival.</td></tr>
<tr><td><b>Escudos</b></td><td>55</td><td>Bloquean los golpes de frente y derriban barricadas el doble de rápido. Habilidad <i>Muro</i>: se quedan quietos, reciben solo el 30 % del daño y empujan. Disponibles desde el <b>nivel de alerta 2</b>.</td></tr>
<tr><td><b>Unidad móvil</b></td><td>50</td><td>Muy rápida. Habilidad <i>Carga</i>: arrolla al rival y le baja la moral. Disponible desde el <b>nivel de alerta 3</b>.</td></tr>
<tr><td><b>Logística</b></td><td>40</td><td>Construye, retira escombros y lleva un aura de recuperación. Habilidad <i>Relevo</i>: recupera moral, fatiga y salud.</td></tr>
<tr><td><b>Dron</b> (apoyo aéreo, tecla N)</td><td>30</td><td>Desde la alerta 2: sobrevuela la zona elegida y la revela durante 20 s, también de noche. Recarga de 60 s.</td></tr></table>
<p><b>Recursos de la policía</b></p>
<ul><li><b>Presupuesto, material y mando:</b> equivalen al apoyo, los materiales y la coordinación de la revuelta.</li>
<li><b>Relevo programado:</b> cada 90 s llegan fondos y material.</li>
<li><b>Nivel de alerta:</b> sube con el tiempo y con los sectores que controla la revuelta. Da más presupuesto y desbloquea unidades.</li></ul>
<p>Los grupos nuevos aparecen a los 5 s en el acceso de tu bando, o en tu punto de reunión o puesto de mando si lo has construido; en modo libre, en tu gaztetxe o, si eres la policía, en la comisaría.</p>
<h2>Sectores y barrios</h2>
<p>El mapa está dividido en <b>sectores</b>, cada uno con un banderín, un anillo de control y un corazón (círculo punteado). Pasa el ratón por encima para ver qué aporta cada uno antes de capturarlo:</p>
<ul><li><b>A · Vecindario:</b> más apoyo o presupuesto.</li><li><b>M · Almacenes:</b> más materiales.</li><li><b>C · Nudo de calles:</b> +1 de coordinación o mando.</li><li><b>★ · Plaza clave:</b> cuenta doble para la victoria.</li></ul>
<p><b>Captura:</b> solo cuenta la gente que está en el <b>corazón</b> del sector, el círculo punteado alrededor del banderín. Mantén gente allí hasta completar el anillo. Un sector rival primero se neutraliza y después se captura.</p>
<p><b>Disputa:</b> si los dos bandos están en el corazón, el sector parpadea y avanza hacia quien tenga más presencia, más despacio cuanto más igualada esté.</p>
<p><b>Ocupar y despejar:</b> la revuelta pierde poco a poco (unos 5 minutos) los sectores donde no le queda nadie ni ninguna estructura suya construida; una barricada o una asamblea bastan para conservarlos. La policía conserva lo que despeja, pero mientras quede gente de la revuelta en el corazón solo puede neutralizar el sector, no tomarlo.</p>
<h3>Opinión pública y vecindario</h3>
<p>El indicador de <b>opinión pública</b> (arriba) va de 0 (la ciudad con la policía) a 100 (con la revuelta) y tiende a volver a 50. Lo suben las cargas contra gente en postura pasiva, cargar durante la concentración, los encapsulamientos, las detenciones y el dron de noche; lo bajan los cócteles molotov, los destrozos y que la revuelta golpee primero. <b>La prensa se cansa:</b> cada incidente del mismo tipo pesa menos que el anterior (el primer molotov es noticia; el vigésimo, mucho menos). Con opinión alta la revuelta ingresa e incorpora gente más deprisa (hasta un 30 %) y la policía tiene menos presupuesto; con opinión baja, al revés.</p>
<p><b>Vecindario:</b> con opinión de 60 o más, en los sectores de la revuelta la policía avanza más despacio, los vecinos la delatan (se ve aunque esté lejos) y las caceroladas suben la moral de la revuelta. Con 40 o menos ocurre lo mismo a favor de la policía en sus sectores.</p>
<h3>Puntos calientes (modo libre)</h3>
<p>Desde el minuto 5, cada 4 minutos aparece un <b>punto caliente</b> (círculo amarillo, también en el minimapa). Durante 90 s, quien tenga más presencia dentro se lo lleva: <b>telediario</b> (±10 de opinión), <b>asamblea vecinal</b> (la revuelta gana apoyo y gente; la policía, presupuesto) o <b>furgoneta de detenidos</b> (la revuelta los libera y se suman a ella).</p>
<h3>Diluirse y detenciones</h3>
<p><b>Diluirse</b> (Z, solo revuelta, fuera de combate): el grupo se esconde entre el vecindario y no se le puede atacar; reaparece con un clic en su casilla de la fila de grupos, en tu punto de reunión o sector más cercano a la vista, con algo menos de cohesión; tarda 20 s más el tiempo de cruzar la distancia. Sigue ocupando coordinación.</p>
<p><b>Detenciones</b> (L, policía: Agentes, Escudos y Unidad móvil): con el modo activado, quien cae ante ese grupo queda detenido y no vuelve; cada detención inmoviliza al grupo 4 s y sube la opinión a favor de la revuelta.</p>
<p><b>Campaña:</b> al ganar una misión, la siguiente de tu bando hereda la mitad de la diferencia de opinión, la mitad del material sobrante (hasta 50) y hasta dos grupos veteranos (★, más moral y algo más de daño).</p>
<h3>Multitud</h3>
<p>Los grupos de la revuelta no son tropas: entre los manifestantes, cerca de la mitad es <b>gente que acompaña</b> (menos en Animación y Cuidados; nadie en black bloc ni constructores). Aportan presencia, pero con la moral baja, con lluvia o tras un aviso de disolución se van a casa antes de que el grupo se disperse. La gente que se suma en tus sectores también suele ser acompañante. Las órdenes tardan en correr entre la masa (alrededor de un segundo y medio, menos con buena cohesión) y no ocupa el punto exacto; la gente organizada y la policía responden casi al instante.</p>
<h3>Protocolo policial</h3>
<p>La policía actúa por fases: <b>Presencia</b> (sin golpes), <b>Empujones</b> (golpes leves), <b>Carga</b> (golpes completos y carga de la Unidad móvil) y <b>Material antidisturbios</b> (también humo). Para subir sin coste hay que dar antes el <b>aviso de disolución</b> y esperar 60 s; durante ese minuto parte de la gente se marcha. Escalar sin aviso o demasiado deprisa cuesta opinión pública. En modo libre se empieza en Presencia; en las misiones, en Carga.</p>
<h3>Actores neutrales</h3>
<p><b>Prensa</b> (TV): sus cámaras acuden a la acción y lo que pasa cerca pesa el doble en la opinión, para bien o para mal. <b>Primeros auxilios</b>: los grupos de <b>Cuidados</b> (revuelta) y <b>Logística</b> (policía) ponen en pie, de uno en uno, a quien de su bando cae dentro de su radio (quien está detenido, no). <b>Comercios</b>: bajan la persiana donde hay enfrentamientos y durante un rato se suma menos gente.</p>
<h3>La ciudad</h3>
<p>Bajo el reloj aparece la <b>afluencia</b>: cuánta gente se suma en este momento (alta, normal o baja) y por qué. La sube la <b>hora punta</b> (07:30–09:00 y 17:30–20:00); la bajan la <b>noche</b>, la <b>lluvia</b> y el <b>transporte cortado</b>, que se corta tras medio minuto de enfrentamientos y vuelve con la calma. Aparte, con tres o más sectores de la revuelta se <b>corta el tráfico</b>: la Unidad móvil y los refuerzos policiales tardan más.</p>
<h3>Lugares</h3>
<p>Los sectores de <b>calles estrechas</b> son fáciles de cerrar y la Unidad móvil va lenta en ellos. Las <b>plazas abiertas</b> cuestan más de controlar. Los <b>edificios institucionales</b> (ayuntamiento, juzgados, gobierno, universidad…, leídos de OpenStreetMap) cuentan doble para ganar.</p>
<h3>Avisos de los vigías e intenciones</h3>
<p>Los <b>Vigías</b> avisan cuando un grupo rival que aún no ves se mueve a menos de unos 35 m de ellos (círculo azul con «?»). La posición es aproximada y el aviso se borra al verlo o al cabo de 40 s. Las <b>intenciones</b> (en <b>Postura</b>, junto a la actitud y los automatismos) dejan que el grupo actúe solo: <b>defender</b> un sector, <b>presionar</b> un punto (se retira si flaquea y vuelve) o <b>escoltar</b> a otro grupo. Cualquier orden directa la cancela.</p>
<h3>Partida rápida y relato</h3>
<p><b>Partida rápida</b> (menú principal): 12 minutos con comisario, hora, clima y un evento al azar, y una puntuación con récord por bando. En la campaña, <b>Relato · La jornada</b> son cuatro misiones encadenadas con giros: una manifestación autorizada que acaba en cerco, piquetes al amanecer, una acampada de tres noches y una salida pactada que se rompe.</p>
<p><b>Barrios:</b> al principio solo está activo el primero, y los sectores bloqueados (🔒) no se pueden capturar. Cuando la revuelta controla la mitad de los sectores activos, <b>la movilización se extiende</b> al siguiente barrio.</p>
<h2>Construcción</h2>
<ol><li>Selecciona constructores (revuelta) o logística (policía) y pulsa <b>B</b>.</li>
<li>Elige la estructura. Verás una previsualización en el suelo: verde si la posición vale y roja con el motivo si no.</li>
<li>Haz clic para colocarla. Los constructores seleccionados acuden a levantarla.</li>
<li>Si colocas un proyecto sin constructores, queda en espera hasta que les hagas clic derecho encima.</li></ol>
<p><b>Barreras (barricadas y vallas):</b></p>
<ul><li><b>Ajuste automático:</b> haz clic sobre una calle y la barrera se coloca perpendicular a ella, de acera a acera.</li>
<li><b>Dibujo libre:</b> arrastra para trazarla con el ángulo que quieras; con <b>Alt</b> se ajusta a 8 direcciones. Puedes empezar y acabar dentro de las fachadas: se recorta sola a la calle.</li>
<li><b>Longitud:</b> de 4 a 32 m. El coste y el tiempo de obra van por tramos de 2 m. Los contenedores y coches que ya bloquean se integran en la barrera sin coste.</li>
<li><b>Encadenar:</b> con <b>Shift</b>, cada tramo empieza donde acabó el anterior, para cerrar esquinas o hacer formas en L.</li>
<li><b>Frente:</b> las flechas marcan el lado por el que llega el rival; se elige solo y <b>R</b> lo invierte.</li>
<li><b>Valor de la posición:</b> la vista previa dibuja la ruta del rival hasta tu sector más cercano antes (gris) y después (naranja), y dice si es un <b>cuello de botella</b> (rodeo largo) o una calle con alternativas cerca (poco valor).</li></ul>
<table><tr><th>Revuelta</th><th>Coste</th><th>Policía</th><th>Coste</th></tr>
<tr><td>Barricada baja (frena: se salta despacio)</td><td>5 por tramo</td><td>Valla de contención (corta el paso; se empuja)</td><td>6 por tramo</td></tr>
<tr><td>Barricada alta (corta el paso)</td><td>12 por tramo</td><td>Puesto de mando (aparición, +1 mando)</td><td>40</td></tr>
<tr><td>Punto de reunión (aparición, +1 coordinación; solo en misiones: en modo libre lo sustituye el gaztetxe)</td><td>30</td><td>Punto de relevo (recuperación)</td><td>30</td></tr>
<tr><td>Espacio de apoyo (recuperación; solo en misiones)</td><td>35</td><td></td><td></td></tr>
<tr><td>Asamblea con altavoz (moral, incorporación, apoyo; solo en misiones: en modo libre la sustituye la sede sindical)</td><td>30</td><td></td><td></td></tr></table>
<ul><li>No se puede construir sobre edificios, agua, obstáculos ni escombros, en sectores rivales ni junto a un acceso de aparición.</li>
<li>No se permiten barreras altas que encierren unidades o dejen el mapa incomunicado. Las bajas siempre se pueden cruzar.</li>
<li><b>Al cancelar recuperas:</b> el 100 % si la obra no ha empezado, el 50 % si está en marcha y el 25 % si desmontas una terminada.</li>
<li><b>Mantenimiento:</b> sin un grupo constructor propio a menos de 40 m, una estructura pierde integridad poco a poco. Una barrera abandonada cae en unos 7 minutos.</li>
<li><b>Barreras móviles:</b> los contenedores y las vallas policiales se empujan arrastrando con clic derecho desde el objeto hasta el destino. Lo hace el grupo seleccionado más cercano, y es más rápido que construir.</li></ul>
<h2>Barreras en el combate</h2>
<ul><li><b>Frente y cobertura:</b> quien está justo detrás de una barrera propia recibe la mitad de daño a distancia (parte de las piedras dan en la barrera) y gana moral.</li>
<li><b>Rodearla:</b> si el rival se pone detrás, la barrera deja de dar cobertura mientras siga ahí.</li>
<li><b>Mantener (H)</b> junto a una barrera propia: los grupos se colocan en línea detrás, repartiéndose el ancho.</li>
<li><b>Brechas:</b> cada tramo de 2 m tiene su propia integridad. Al caer uno, se abre un hueco con escombros por el que ya se puede pasar; la barrera sigue en pie hasta que caen todos. Los constructores reparan los tramos dañados y vuelven a cerrar los caídos.</li>
<li><b>Bajas y altas:</b> la baja se salta despacio y no impide ver ni lanzar; la alta bloquea del todo, también la vista.</li>
<li><b>Rutas:</b> cuando una barrera cambia las calles, solo recalculan su camino los grupos cuya ruta pasaba por ahí, y se avisa si son tuyos.</li>
<li>La IA decide si rodear o derribar según lo largo que sea el rodeo, y levanta sus propias barreras de lado a lado de la calle en los cuellos de botella.</li></ul>
<h2>Destrucción</h2>
<ul><li><b>Mobiliario y coches</b> tienen tres estados: intacto, dañado y destruido. Las barreras se rompen por tramos (ver «Barreras en el combate»).</li>
<li>Al destruirse dejan <b>escombros</b>, que frenan el paso. Los constructores pueden retirarlos.</li>
<li>Un <b>coche destruido</b> arde durante unos segundos y la carcasa bloquea la calle hasta que alguien la retira.</li>
<li>Los <b>edificios</b> no se destruyen; solo acumulan hollín, grietas y pintadas en la fachada.</li></ul>
<h2>Cómo se gana</h2>
<p><b>Modo libre:</b></p>
<ul><li><b>Presión política</b> (por defecto, 30 minutos o partida corta de 12): la revuelta gana si lleva la presión a 100 (<b>concesión</b>); la policía, si lleva la normalidad a 100. Al acabar el tiempo gana quien tenga más. Los sectores cuentan mucho: los de la revuelta suben la presión y los de la policía, la normalidad (el antiguo «control territorial» va incluido aquí).</li>
<li><b>Dispersión:</b> gana quien deja al rival sin grupos durante 15 s.</li></ul>
<p>En todos los modos pierde también quien se queda sin grupos y sin recursos para incorporar otros.</p>
<p><b>Campaña:</b> cada misión explica sus objetivos al empezar, y puedes consultarlos en cualquier momento con <b>O</b>.</p>
<h2>Consejos</h2>
<ul><li>Usa la pausa a menudo, sobre todo al comenzar un choque.</li>
<li>Mientras unos grupos fijan al rival de frente, manda otro por una calle lateral para atacarle el flanco o la espalda.</li>
<li>Los manifestantes son débiles en combate: protégelos con el black bloc y mantenlos en sectores propios para que crezcan.</li>
<li>Lleva siempre un grupo de animación o de apoyo cerca del frente; la moral decide más que la salud.</li>
<li>Las barricadas en los cuellos de botella obligan al rival a dar un rodeo largo o a perder tiempo derribándolas. Fíjate en el valor que indica la vista previa.</li>
<li>Con la policía, los Escudos con <i>Muro</i> aguantan una calle, y la Unidad móvil remata a los grupos que ya vacilan.</li>
<li>Los Escudos paran de frente casi todas las piedras: atácalos por el flanco o rompe el muro con un molotov. El fuego no distingue bandos: no lo lances sobre tu propia gente.</li></ul>
<h2>Fases, día y noche</h2>
<ul><li><b>Reloj:</b> cada segundo de juego son 30 segundos del día. La partida empieza a las 18:00 y la noche cae hacia las 21:30 (minuto 7). La hora se ve en la barra superior.</li>
<li><b>De noche</b> cada grupo ve menos, salvo bajo una farola o junto al fuego; se suma menos gente; y las barricadas aguantan más golpes y cubren mejor. Destrozar farolas oscurece la calle.</li>
<li><b>Fases del modo libre:</b>
  <ul><li><b>Concentración</b> (hasta el minuto 3): se suma más gente y la IA no da el primer golpe. Si la policía carga primero, la indignación convoca a más gente; si empieza la revuelta, la policía sube la alerta.</li>
  <li><b>Tensión:</b> hay sucesos que cambian el ritmo, como una convocatoria en otro barrio o los refuerzos de otra comisaría.</li>
  <li><b>Desalojo</b> (desde el minuto 8, o antes si la revuelta crece mucho): la policía recibe la orden de recuperar la plaza principal de la revuelta en 3 minutos. Quien gane ese pulso sube la moral y el otro la pierde.</li></ul></li></ul>
<h2>Encapsulamiento</h2>
<ul><li>Si la línea rival y las barreras cierran todas las salidas de un grupo, queda <b>encapsulado</b>: anillo rojo discontinuo, aviso y moral que se hunde rápido.</li>
<li>Una salida es cualquier camino hacia el borde del mapa, un acceso propio, un gaztetxe o un punto de reunión o de mando propio.</li>
<li>Un cerco se forma sin choque; en plena melé no cuenta. Sirve a los dos bandos: la revuelta también puede encapsular a la policía.</li></ul>
<h2>La gente vuelve</h2>
<ul><li>Cuando un grupo de la revuelta se dispersa, parte de su gente vuelve una hora de juego después (2 min reales): la mitad si hay un <b>punto de reunión</b> (en modo libre, un <b>gaztetxe</b>), y muy poca si no lo hay.</li></ul>
<h2>Vigías y dron</h2>
<ul><li><b>Vigías</b> (revuelta): grupo pequeño que no combate. Quietos en un cruce ven el doble de lejos, también de noche.</li>
<li><b>Dron</b> (policía, tecla N, desde la alerta 2): revela una zona amplia durante 20 s.</li></ul>
<h2>El comisario rival</h2>
<p>Cuando la policía la lleva la IA, cada partida tiene un comisario con su carácter, y al empezar se te informa de cuál es:</p>
<ul><li><b>Prudente:</b> más escudos y vallas; carga solo con clara ventaja.</li>
<li><b>Agresivo:</b> mucha unidad móvil; persigue a los grupos que vacilan.</li>
<li><b>Negociador:</b> rodea a distancia sin cargar y deja que la moral caiga sola (la presión policial desgasta).</li></ul>
<p>La IA de la revuelta hace <b>fintas</b>: un grupo amaga sobre un sector para atraer a la policía mientras el resto va a otro.</p>
<h2>Resumen final</h2>
<p>Al terminar verás un gráfico con los sectores y la moral de cada bando, las noches y los momentos clave. Debajo hay un minimapa que puedes reproducir o recorrer con la barra; si pulsas un momento clave, el minimapa salta a ese instante.</p>
<h2>Dos jugadores</h2>
<ul><li>En <b>Modo libre</b>, elige «2 jugadores en el mismo ordenador».</li>
<li>Cada ronda tiene dos turnos de planificación con el juego en pausa. Entre ellos aparece una pantalla de relevo para que nadie vea las órdenes del otro.</li>
<li>Después corre la simulación (15 s por defecto) y la ve quien planificó en segundo lugar; ese orden se alterna en cada ronda.</li>
<li>Mientras corre la simulación no se pueden dar órdenes. ESPACIO termina el turno.</li></ul>
<h2>Ayudas durante la partida</h2>
<ul><li><b>Cursor:</b> con grupos seleccionados, el cursor anuncia lo que hará el clic derecho: flecha verde mover, flecha morada acompañar, puño atacar o derribar, martillo construir o reparar, mano desmontar o retirar escombros. El recuadro de información también lo dice.</li>
<li><b>Resaltado:</b> al pasar el ratón por un grupo (o por su retrato) se marcan todos sus integrantes con un contorno: blanco los tuyos y rojo los rivales.</li>
<li><b>Avisos:</b> los marcados con ◎ se pueden pulsar: la cámara salta al lugar y el minimapa lo señala con un destello. Avisan, por ejemplo, de que te atacan, de que un grupo vacila o de que pierdes un sector.</li>
<li><b>Señal de peligro:</b> un recuadro amarillo con «!» sobre un grupo indica que vacila (moral por debajo de 20). Si es rojo y parpadea deprisa, está a punto de dispersarse o retirarse; el número son los segundos que le quedan.</li>
<li><b>Pausa automática</b> (opcional, en Ajustes): el juego se para solo cuando te atacan, cuando un grupo está a punto de dispersarse o cuando pierdes un sector.</li>
<li><b>Formación automática:</b> para recorrer distancias largas, los grupos se ponen solos en columna y recuperan su formación al llegar o al entrar en combate. Si cambias la formación a mano durante el trayecto, se respeta tu elección. La regla es la misma para los dos bandos.</li>
<li><b>Acompañar:</b> selecciona un grupo de Cuidados, Animación o Logística y haz clic derecho sobre otro grupo tuyo: lo seguirá a su espalda hasta que le des otra orden.</li>
<li><b>Reparación automática:</b> los constructores sin órdenes reparan solos las estructuras propias dañadas que tengan cerca, si no hay rivales al lado.</li>
<li><b>Barra de retratos</b> (abajo): un retrato por grupo con su moral (barra superior) y su salud (inferior). Un clic lo selecciona, Shift+clic lo añade a la selección y dos clics centran la cámara.</li>
<li><b>Objetivo principal</b> (arriba a la derecha): siempre a la vista, con su barra de progreso. Púlsalo para ver todos los objetivos.</li>
<li><b>Consejos:</b> la primera vez que pasa algo importante aparece una explicación breve. Se pueden desactivar o volver a mostrar en Ajustes.</li>
<li><b>Dificultad «Muy fácil»:</b> la IA reacciona más despacio y tú empiezas con un 50 % más de recursos.</li></ul>
<h2>Edificios y locales</h2>
<p>En el modo libre y en la partida rápida, cada sector tiene un <b>edificio singular</b> con un rótulo en la fachada. Haz clic en el rótulo para ver su ficha y sus órdenes. Lo que ocurre en cada edificio depende de quién está <b>delante de la puerta</b> (el círculo punteado que aparece al seleccionarlo).</p>
<table><tr><th>Local de la revuelta</th><th>Coste</th><th>Efecto</th></tr>
<tr><td><b>Gaztetxe</b></td><td>60 apoyo · 20 s</td><td>Los grupos nuevos salen de aquí, quien está cerca recupera salud, moral y fatiga, +1 coordinación; cuenta como salida de un cerco y la gente dispersada vuelve aquí.</td></tr>
<tr><td><b>Sede sindical</b> (legal)</td><td>70 apoyo · 20 s</td><td>+0,2 de apoyo por segundo. Una vez puede convocar huelga: afluencia ×1,3 durante 2 minutos.</td></tr>
<tr><td><b>Asociación de vecinos</b> (legal)</td><td>50 apoyo · 15 s</td><td>La opinión sube poco a poco hacia la revuelta (hasta 56), los vecinos vigilan la zona y el sector no se pierde por abandono.</td></tr>
<tr><td><b>Radio libre</b></td><td>60 apoyo · 20 s</td><td>Las incorporaciones llegan en 3 s en vez de 5 y los avisos de los vigías son exactos.</td></tr></table>
<ul><li><b>Abrir:</b> en un edificio libre (rótulo ALOKAGAI) o en un negocio cerrado, elige el local en la tarjeta de órdenes y ten un grupo delante de la puerta, sin policía, hasta que se complete. Hay un edificio por sector.</li>
<li>Los grupos diluidos pueden reaparecer en cualquier local abierto.</li>
<li><b>Desalojo y precinto:</b> si la policía se queda sola delante de la puerta, desaloja el gaztetxe o precinta la radio en 20 s. Los locales legales tardan 30 s y solo con el protocolo en Carga o superior. Desalojar sube la opinión 1 punto a favor de la revuelta; precintar un local legal, 4. El edificio queda precintado 90 s.</li>
<li><b>Órdenes de la policía</b> (clic en el rótulo de un edificio): <b>Desalojar</b> o <b>Precintar</b> manda las dos unidades libres más cercanas a la puerta; <b>Pedir orden judicial</b> (40 de presupuesto, llega en 60 s) permite precintar un local legal durante 2 minutos sin pasar a Carga y con solo +1 de opinión, pero la revuelta recibe aviso; <b>Custodiar</b> un negocio deja una unidad en su puerta y frena los piquetes; <b>Reabrir con escolta</b> reabre un negocio cerrado en 30 s, aunque el sector no sea de la policía; <b>Reforzar la puerta</b> protege la comisaría o la sede de una concentración.</li>
<li><b>Comisaría:</b> las unidades nuevas salen de ella mientras el sector sea de la policía, y quien está cerca se recupera. Con 12 personas o más de la revuelta delante (y más que policías), cada 30 s salen hasta 4 detenidos.</li>
<li><b>Sede gubernamental:</b> da presupuesto. Con una concentración delante deja de darlo y cada escalada del protocolo cuesta 3 puntos de opinión.</li>
<li><b>Negocios</b> (salón de juego, banco, inmobiliaria): cada uno da presupuesto a la policía mientras está abierto. La revuelta los cierra con un <b>piquete</b> (30 s delante sin policía, opinión +1) o <b>destrozándolos</b> (8 s aunque haya policía, opinión −4). Un negocio cerrado reabre si la policía controla el sector 90 s sin revuelta delante; mientras tanto, la revuelta puede okuparlo para abrir un local.</li></ul>
<h2>Dividir, fusionar y desplegar</h2>
<ul><li><b>Dividir</b> (J o el botón del panel): parte un grupo de 4 o más personas en dos mitades, la izquierda y la derecha de su frente. El grupo nuevo ocupa una coordinación más. En modo libre y en la partida rápida, la revuelta empieza como una <b>gran marcha</b> de 45 personas (hasta 48): divídela para repartirla por zonas; las partes vuelven a ser grupos normales (hasta 24).</li>
<li><b>Fusionar</b> (U o el botón, con dos o más grupos del mismo tipo seleccionados): pasa la gente al grupo más grande hasta su máximo; la moral y la fatiga se promedian.</li>
<li><b>Puntos de paso:</b> con Shift + clic derecho encadenas órdenes; ahora se ven numeradas en el mapa.</li>
<li><b>Despliegues</b> (con varios grupos seleccionados): <b>Cordón</b> pone a todos en línea hombro con hombro; <b>Tenaza</b> adelanta dos alas en cuña y deja el apoyo en el centro; <b>Retaguardia</b> pone delante a los que pegan (Black bloc, Escudos, Agentes, Unidad móvil), la masa en medio y el apoyo detrás. Eliges el despliegue y haces clic en el destino: miran en la dirección de la marcha y ves la silueta antes de soltar.</li>
<li><b>Mío 1, 2 y 3:</b> coloca los grupos como quieras y pulsa «Guardar como» para recordar esa disposición. Al usarla se asigna a cada grupo el puesto de su mismo tipo.</li></ul>
<h2>Sonido, luz y tiempo</h2>
<ul><li>Todo el <b>sonido</b> se genera en el momento: consignas, batukada, sirenas, golpes contra escudos, cristales, fuego y el zumbido del dron. Se oye más lo que está cerca del centro de la pantalla. Volumen en <b>Ajustes</b>; <b>M</b> silencia.</li>
<li>La <b>luz</b> cambia con la hora: atardecer anaranjado, noche con los focos de las furgonetas y la luz de los móviles, y amanecer azulado. El fuego ilumina las fachadas.</li>
<li><b>Lluvia</b> (no siempre): los fuegos se apagan antes y dejan quemaduras, el molotov es más débil, se incorpora menos gente (×0,75), todos ven un 15 % menos y el humo se disipa antes. El <b>viento</b> arrastra el humo.</li></ul>
<h2>Leer la multitud</h2>
<ul><li><b>Áreas de grupo</b> (se pueden quitar en Ajustes): una mancha del color de cada bando muestra el espacio que ocupa cada grupo.</li>
<li><b>Línea de choque:</b> chispas amarillas donde dos grupos están pegándose.</li>
<li><b>±MORAL</b> flota sobre un grupo cuando su moral sube o baja de golpe.</li>
<li>En el suelo quedan <b>octavillas, botellas, quemaduras y carteles</b>; los contenedores volcados se quedan tirados. Cuando un grupo se dispersa, su gente <b>huye en varias direcciones</b> y suelta las pancartas.</li>
<li>En los sectores de la revuelta salen <b>vecinos a los balcones</b>; junto a los accesos policiales esperan las <b>furgonetas</b>.</li></ul>
<h2>Mapas reales</h2>
<ul><li>En los mapas importados, el espacio sin cartografiar lejos de la calle (solares, patios de manzana) <b>no se atraviesa</b>. Se puede cambiar por mapa con el botón «patios» en <b>Seleccionar ciudad</b>.</li>
<li>🔍 <b>Analizar cuellos de botella:</b> prueba una barricada alta en cada calle y marca en rojo y amarillo dónde obligaría al rival a dar un rodeo mayor. Sirve para estudiar un mapa (por ejemplo, los cantones de Vitoria-Gasteiz) antes de jugar.</li></ul>
<h2>Misiones nuevas</h2>
<ul><li><b>Revuelta 4 · La noche:</b> de las 22:00 a las 02:00 con al menos dos sectores.</li>
<li><b>Revuelta 5 · Romper el cerco:</b> la manifestación empieza encapsulada; hay que llevar tres grupos al punto de encuentro.</li>
<li><b>Policía 4 · Desalojo:</b> recuperar una plaza atrincherada con barricadas.</li>
<li><b>Policía 5 · El puente:</b> la revuelta llega desde la otra orilla del río; no puede mantener ningún sector de tu orilla 20 s. Empiezas con unidades en los puentes y la revuelta tarda 90 s en concentrarse antes de cruzar.</li></ul>
<h2>Escenarios propios</h2>
<p>En <b>Escenarios propios</b> creas un escenario sobre el mapa seleccionado y se abre el <b>editor</b> (el juego queda parado y se ve todo el mapa). Herramientas: <b>Grupo</b> (bando, tipo y número de personas), <b>Sector</b> (cada clic cambia el dueño), <b>Barrera</b> (cualquier estructura; las barreras se ajustan de acera a acera), <b>Objetivo</b> (el sector que la revuelta debe mantener) y <b>Borrar</b> (también con clic derecho). Abajo decides con qué bando se juega, la dificultad, la condición de victoria, la duración, la hora de inicio, la lluvia y los recursos. <b>Probar</b> lo juega al momento, <b>Guardar</b> lo deja en el navegador y <b>Archivo</b> lo descarga para compartirlo; si el mapa es una ciudad importada, el archivo lo lleva dentro.</p>
<h2>Banco de pruebas</h2>
<p>La IA juega contra sí misma en modo libre las partidas que pidas y resume quién gana, cómo acaban los desalojos, cuántos grupos se pierden y cuánto dura cada partida. Se puede exportar a CSV. Con él se ha ajustado el desalojo: ahora la orden llega con una unidad de Escudos y otra de Agentes, la policía tiene más peso en el sector desalojado, se reagrupa fuera antes de entrar y el sector elegido es el más valioso que no sea la base de la revuelta.</p>
<h2>Menos microgestión</h2>
<ul><li><b>Recogida al paso:</b> cualquier grupo tuyo que pase cerca de contenedores, coches, quioscos o escombros va recogiendo material sin pararse (aparece «+2 MAT»). Cada objeto da una cantidad limitada; lo que se recoge así ya no se obtiene al desmontarlo.</li>
<li><b>Botín:</b> un grupo que se dispersa deja material en el suelo (caja amarilla) y lo recoge quien pase por encima. En los sectores de la revuelta con gente cerca, los vecinos bajan <b>bolsas de apoyo</b> (rosa).</li>
<li><b>Constructores por su cuenta:</b> si están parados y tienes poco material, desmontan solos el mobiliario de tus sectores.</li>
<li><b>Habilidad automática:</b> en <b>Postura</b> o con clic derecho sobre el botón de la habilidad (aparece «AUTO»). El grupo la usa cuando conviene: la consigna al entrar en un sector, el humo contra grupos numerosos, el muro cuando le empujan…</li>
<li><b>Retirada automática</b> (activada por defecto; se quita por grupo en <b>Postura</b>): si la moral de un grupo en combate baja de 25, se retira solo a un sector propio para reagruparse, en vez de dispersarse por descuido.</li>
<li><b>Punto de reunión</b> (Y o el botón con banderín de la tira de incorporar): los grupos nuevos van solos allí.</li>
<li><b>Al llegar</b> sin una dirección marcada, el grupo forma mirando al rival visible más cercano.</li>
<li><b>Tab</b> salta de un grupo tuyo al siguiente y centra la cámara.</li></ul>
<h2>Guardar</h2>
<p>Desde <b>Esc → Guardar</b> tienes tres ranuras, y también puedes <b>exportar la partida a un archivo</b>. Además, el juego se autoguarda cada minuto.</p>
<h2>Novedades</h2>
<h3>Complejidad de la partida</h3>
<p>En <b>Modo libre</b> eliges cuántos sistemas entran en juego: <b>Básico</b> (sectores, moral, formaciones y barricadas), <b>Estándar</b> (añade opinión pública, fases, protocolo, puntos calientes, clima y sucesos) o <b>Completo</b> (todo, también edificios, ciudad, prensa, observadores, vigías y multitud). Si empiezas, prueba el Básico.</p>
<h3>Leer lo que pasa</h3>
<ul><li>La ficha de un grupo propio muestra <b>por qué sube o baja su moral</b> (por ejemplo, «−2,0/s rodeados · +1,2/s a cubierto»).</li>
<li>Al pasar el ratón por el indicador de <b>opinión pública</b> ves lo que más la ha movido hasta ahora.</li>
<li>Los avisos tienen prioridad: los <b>críticos</b> parpadean en rojo y duran más; los que se pueden pulsar llevan ◎; los de ambiente solo aparecen al desplegar la lista. En <b>Objetivos (O)</b> está el <b>registro</b> de los últimos 40 avisos (pulsa uno para ir al lugar).</li></ul>
<h3>Escuela</h3>
<p>En <b>Campaña</b>, cinco lecciones cortas y siempre disponibles: flancos, barricadas y cobertura, encapsular, protocolo y opinión, y locales.</p>
<h3>Nuevos elementos</h3>
<ul><li><b>Cuidados</b> es el nuevo nombre de la unidad de apoyo de la revuelta (para no confundirla con el recurso «Apoyo»).</li>
<li><b>Olla popular</b> (revuelta, 25 material): quita mucha fatiga y cura un poco a los grupos cercanos; gasta 0,08 de material por segundo y, sin material, se apaga.</li>
<li><b>Información</b> (policía, desde la alerta 2): agentes de paisano que no combaten y ven lejos. Su habilidad <i>Identificar</i> revela a la revuelta en un radio amplio durante 15 s y retrasa 30 s a los grupos diluidos. Si la revuelta los descubre de cerca, la opinión se vuelve contra la policía.</li>
<li><b>Observadores de derechos humanos</b> (OBS): siguen a la policía; los excesos que ven pesan un 50 % más en la opinión. Con ellos cerca, el aviso de disolución se cumple en 40 s (mediación).</li>
<li><b>Vida en la calle:</b> coches y peatones. Los coches desaparecen cuando se corta el tráfico y la gente huye de los enfrentamientos (solo decorado).</li>
<li><b>Sucesos de jornada:</b> <i>apagón</i> (noche cerrada 90 s, sin farolas), <i>partido de fútbol</i> (más gente en la calle, menos presupuesto policial), y dos puntos calientes nuevos: <i>visita oficial</i> y <i>pleno municipal</i> (ante el edificio institucional).</li></ul>
<h3>La IA</h3>
<p>Ahora cambia de formación según la situación (línea con escudos, cuña para romper, dispersa bajo las piedras), <b>rodea</b> a quien está trabado de frente, divide grupos muy grandes, se diluye cuando un grupo vacila y empuja contenedores para taponar calles. Cuando la revuelta la lleva la IA, convoca una <b>asamblea</b> con carácter: <i>pacifista</i>, <i>combativa</i> u <i>okupa</i> (se te informa al empezar).</p>
<h3>Más modos</h3>
<ul><li><b>Campaña de ciudad:</b> siete barrios a lo largo de varios días. Juegas un barrio vecino de uno tuyo; la opinión, parte del material y hasta dos veteranos pasan al día siguiente, y el rival llega cada día más fuerte. Gana quien controle 5 barrios.</li>
<li><b>Reto diario:</b> la misma partida rápida para todo el mundo cada día.</li>
<li><b>Supervivencia:</b> la acampada sin fin; cada noche llega más policía. Cuenta las noches resistidas.</li>
<li><b>Espectador:</b> la IA contra sí misma, viéndolo todo, con velocidad ×1, ×2 o ×4 (T).</li>
<li><b>Repeticiones exactas:</b> cada partida se graba sola (la configuración y tus órdenes). Al terminar puedes verla, y en <b>Más modos</b> ver la última, descargarla o abrir un archivo.</li></ul>
<h3>Opciones</h3>
<ul><li><b>Tamaño de la interfaz</b> (80 % a 150 %), <b>modo daltonismo</b> (moral en azul, amarillo y naranja; avisos con símbolos) y <b>volúmenes separados</b> para efectos, ambiente e interfaz.</li>
<li><b>Controles táctiles:</b> toque para seleccionar, toque largo para dar la orden en ese punto, arrastrar para seleccionar varios y dos dedos para mover y hacer zoom. La barra táctil añade «+ Selección», «Todos», «Centrar» y «Toque = orden».</li></ul>
<h2>Más cerca de una calle real</h2>
<h3>Escala: cientos y miles de personas</h3>
<ul><li>Un grupo de manifestantes puede juntar hasta <b>250 personas</b> (la marcha inicial sale con 200 y admite hasta 400). Solo las de delante (unas 26) se simulan una a una; el resto es la <b>masa</b>: se dibuja como un gentío detrás del grupo, cuenta para controlar sectores, puntos calientes y puertas, y va pasando adelante cuando cae alguien de la primera fila. El número «+N» sobre el gentío es la gente que va detrás.</li>
<li>El límite de personajes por defecto es <b>1.200</b> (2.400 en «multitud grande»), y cada bando puede tener en la calle hasta el triple contando la masa.</li>
<li>La coordinación crece con la organización: cada local abierto y cada asamblea con altavoz dan un grupo más (hasta 24). La policía gana mandos con el nivel de alerta y con el tamaño de la protesta.</li></ul>
<h3>La gente llega sola</h3>
<ul><li>En modo libre (complejidad Completo), partida rápida y supervivencia, la gente <b>llega</b> por los accesos del barrio (cartel ▸) y las paradas de metro (cartel M), más en hora punta, con transporte, de día y con la opinión a favor; menos con lluvia, de noche, tras un aviso de disolución o con la policía cargando. Se une al grupo de manifestantes más cercano.</li>
<li>Si no hay ningún grupo cerca, se queda esperando («N esperando»). Cuando se juntan bastantes y hay coordinación libre, se forma un <b>grupo espontáneo</b>. Si nadie se junta con ella, acaba yéndose.</li>
<li><b>Convocar</b> (barra de la Asamblea, a la derecha, o tecla K): llamas a la gente a un punto durante 2 minutos (30 apoyo, cada 150 s). Llega mucha más y va hacia allí. La policía se entera por las redes.</li>
<li><b>Policía:</b> las unidades salen de una comisaría y tardan <b>entre 12 y 30 s</b> en llegar (verás «~20s», una estimación). Se pueden pedir varias a la vez. Cuanto mayor es la protesta, más dotación llega. Tras unas horas de turno, una unidad se cansa y no se recupera hasta que la releva Logística con su habilidad <i>Relevo</i>.</li></ul>
<h3>Influir más que mandar</h3>
<ul><li>Un grupo de manifestantes <b>sin órdenes</b> se acerca a lo que pasa: un punto caliente, una convocatoria, las cámaras o un enfrentamiento. En el corazón de un sector propio, o con <b>Mantener (H)</b>, se queda quieto.</li>
<li>Con la moral por debajo de 45, la masa puede <b>negarse a cargar</b>: la orden de combatir se queda en avanzar sin atacar.</li>
<li><b>Sentada</b> (manifestantes y Animación, tecla N en la revuelta): la gente se sienta. No golpea, la empujan mucho menos, cuenta un 40 % más para el sector y gana moral. Cargar contra ella pesa mucho en la opinión pública. Cualquier orden de moverse la levanta.</li></ul>
<h3>Información imperfecta</h3>
<ul><li>Arriba, en Objetivos, verás cuánta gente hay en la calle: tu estimación, la de la organización (siempre más) y la de la policía (siempre menos).</li>
<li>Cada minuto y medio, más o menos, llega un aviso por <b>redes</b> (revuelta) o por la <b>emisora</b> (policía). Puede ser falso: lleva la marca «sin confirmar».</li></ul>
<h3>Consecuencias</h3>
<ul><li>Quien cae y no se levanta acaba en el <b>hospital</b>: se cuenta al final y en la portada, y cada diez heridos la opinión se mueve (los heridos de la revuelta la inclinan a su favor; los agentes heridos, en contra).</li>
<li>En la <b>campaña de ciudad</b>, los detenidos pasan a disposición judicial: al día siguiente cuestan apoyo en gastos legales, aunque la solidaridad mueve algo la opinión. Muchos heridos propios impiden que vuelva un grupo veterano, y muchos agentes heridos debilitan a la policía. El diario recoge el titular de cada día.</li></ul>
<h3>La masa ocupa la calle</h3>
<ul><li>El gentío ya no es solo un dibujo: ocupa una franja detrás del grupo que se <b>estrecha y se alarga en calles estrechas</b>. Una multitud grande avanza más despacio cuanto más estrecha es la calle.</li>
<li>Un rival que se mete en la masa queda <b>frenado y empujado</b> hacia fuera (la carga de la Unidad móvil entra mejor). Si se meten muchos, la gente se aprieta y pierde moral («apretados»).</li></ul>
<h3>Pantalla más limpia</h3>
<p>Las pancartas y las consignas solo se dibujan si caben, sin repetir el mismo texto y nunca encima de la etiqueta de un grupo. Con la cámara muy alejada no se dibujan.</p>
<h3>La IA de la revuelta guarda lo que gana</h3>
<p>Cuando un sector suyo se queda vacío, separa un trozo de la masa y lo deja <b>defendiéndolo</b>, en lugar de abandonarlo mientras va a por el siguiente.</p>
<h3>Campaña</h3>
<p>En «Primera concentración», «La marea se extiende» y las tres primeras misiones de «La jornada» también llega gente por los accesos y el metro, y puedes convocarla.</p>
<h3>Policía frente a la multitud</h3>
<ul><li><b>Avance en línea</b> (página de Despliegue, con varios grupos): se colocan en cordón y avanzan juntos al paso del más lento, sin que se rompa el frente.</li>
<li><b>Accesos cortados:</b> una unidad parada delante de un acceso (▸) o una parada de metro (M) impide que la gente entre por ahí (el cartel se tacha). Llega menos gente, pero la opinión pública se inclina poco a poco a favor de la revuelta.</li>
<li><b>Refuerzos de otra comisaría</b> (barra de Jefatura, a la derecha, o tecla K): 90 de presupuesto, cada 4 minutos. Llegan tres unidades de agentes en unos 45 s, que no ocupan mando durante 5 minutos. La revuelta se entera.</li></ul>
<h3>Leer la jornada</h3>
<ul><li>Arriba del panel de <b>Objetivos</b> hay un gráfico de afluencia: la línea es la gente en la calle, y las barras, cuánta llega (verde) y cuánta se va (rojo) cada 10 s, con el ritmo actual.</li>
<li>Unos 25 s después de cada rumor llega la confirmación: «confirmado» o «era falso».</li></ul>
<h3>Rendimiento</h3>
<p>Si los FPS bajan, el juego dibuja menos gentío y menos decorado automáticamente. Si aun así va lento, activa «Reducir efectos» o usa un límite de 600 personajes.</p>
<h2>Presión política y reivindicación</h2>
<p>Cada jornada tiene una <b>reivindicación</b> concreta (que paren los desahucios, que no cierren el ambulatorio…). Arriba hay dos números: <b>presión política</b> (rosa) y <b>normalidad</b> (azul). Pasa el ratón por encima para ver cuánto suben por minuto y por qué.</p>
<ul><li>La presión sube con mucha gente en la calle, sectores e instituciones tomadas, sentadas, locales abiertos y la opinión pública a favor. Baja si queda poca gente.</li>
<li>La normalidad sube con los sectores de la policía, con poca gente en la calle y con la opinión en contra.</li>
<li>Lo que pasa ante la prensa empuja una u otra: todo lo que mueve la opinión a favor de la revuelta suma presión; lo que la mueve en contra, normalidad.</li>
<li>Con la condición de victoria <b>Presión política</b> (la que viene por defecto en modo libre, partida rápida y campaña de ciudad): a 100 de presión, <b>concesión</b>; a 100 de normalidad, <b>la protesta se desmoviliza</b> (si la ciudad está con la revuelta, es una <b>victoria pírrica</b>). Si se acaba el tiempo: <b>negociación a medias</b> si hay más presión, o <b>sin acuerdo</b>.</li></ul>
<h2>Los botones</h2>
<p>La <b>tarjeta de órdenes</b> (abajo a la izquierda) tiene siempre el mismo orden. Primera fila, moverse: Mover · Atacar · Mantener · Detener · Reagrupar. Segunda fila, la gente: Formación o Proponer · Postura o Resistir · Dividir · Diluirse o Arrestos · Sentada. Tercera fila, lo especial: habilidades · Construir · Despliegue. Si algo no se puede hacer con lo que tienes seleccionado, el botón sale en gris y al pulsarlo te dice por qué. La letra amarilla de la esquina es su tecla.</p>
<p>A la derecha está la barra del bando (<b>Asamblea</b> o <b>Jefatura</b>), siempre visible: Convocar o Refuerzos (tecla <b>K</b>), Punto de reunión, Dron, Aviso de disolución e Incorporar. Con manifestantes seleccionados, las teclas de Formación y Postura (V y P) proponen marcha y resistir a la asamblea. Si prefieres solo iconos, en Ajustes puedes quitar el texto de los botones.</p>
<h2>Cada reivindicación se juega distinto</h2>
<ul><li><b>Desahucios:</b> dos sectores tienen un portal amenazado (rótulo PORTAL). Cada uno que controle la revuelta suma presión; si son de la policía, normalidad. A media jornada llega la <b>comitiva judicial</b>: si la policía controla ese portal en 2 minutos, el desahucio se ejecuta.</li>
<li><b>Ambulatorio:</b> cada herido de la revuelta indigna a la ciudad y suma presión. A media jornada, el personal sanitario sale con sus batas y se suma.</li>
<li><b>Gaztetxe:</b> el gaztetxe abierto suma presión; si la policía lo desaloja, la presión cae de golpe. Puede llegar una cuadrilla a tapiarlo.</li>
<li><b>Billete:</b> plantar manifestantes en las paradas de metro suma presión, pero los vecinos se cansan (opinión a la baja). Los conductores de autobús pueden parar en solidaridad.</li>
<li><b>Plan urbanístico:</b> la sede del pleno (rótulo PLENO) empuja la jornada hacia quien la controla. A media jornada hay pleno extraordinario: quien la controle en 2 minutos se lleva el debate.</li></ul>
<h2>Dilemas</h2>
<p>Cada pocos minutos a un bando le toca elegir en un recuadro arriba de la pantalla. <b>Policía:</b> el sindicato exige relevos, el jefe superior pide mano dura (más presupuesto, pero la Delegación te vigila), un vídeo viral de un agente (apartarlo o defenderlo). <b>Revuelta:</b> unos encapuchados quieren romper escaparates, el Ayuntamiento ofrece una reunión si se desconvoca. <b>Los dos:</b> un concejal se ofrece a mediar; si los dos aceptan, hay acuerdo de mínimos. Tienes 30 segundos; si no eliges, se queda la opción prudente (la del borde discontinuo).</p>
<h2>Vecinos que graban</h2>
<p>Algunas ventanas tienen a alguien grabando con el móvil (un destello blanco). Lo que pasa delante pesa un 40 % más en la opinión pública.</p>
<h2>Campaña de ciudad: decisiones y personajes</h2>
<p>Entre un día y otro hay que tomar dos decisiones (pagar fianzas o comprar material, ir a la reunión del Ayuntamiento o dar plantón, horas extra, rueda de prensa…). Lo que elijas cambia cómo empieza el día siguiente. Los personajes ganan rasgos según lo que pase: una portavoz que gana sin caer se vuelve <b>carismática</b> (la asamblea le hace más caso), la fotógrafa que capta un escándalo queda <b>premiada</b>, la abogada que saca a muchos detenidos se vuelve <b>implacable</b>, y el comisario puede acabar <b>condecorado</b> o <b>cuestionado</b>. Al final de cada partida y de la campaña hay un epílogo: qué pasó después.</p>
<h2>Instalar y comentar</h2>
<p>En la página publicada, el navegador ofrece <b>Instalar aplicación</b> (en el móvil, «Añadir a la pantalla de inicio»); después el juego funciona también sin conexión. Al acabar una partida, <b>Dejar un comentario</b> copia un resumen de la partida y abre el formulario de comentarios: pégalo y cuéntanos qué te ha parecido.</p>
<h2>Compartir repeticiones con un enlace</h2>
<p>Al acabar una partida en el mapa generado, <b>Copiar enlace de la repetición</b> (en la pantalla final, o en Más modos → Repeticiones) copia una dirección que contiene la partida entera, comprimida. Quien la abra ve la repetición en su navegador, sin servidor de por medio. Las partidas en mapas reales no caben en un enlace: para esas está «Descargar».</p>
<h2>Momentos destacados y música</h2>
<p>En los momentos clave (el primer choque, la detención de la portavoz, una asamblea grande que dice sí, la hora punta, una orden de desalojo, la primera sentada retirada a pulso) el juego se ralentiza un instante, acerca la cámara y lo anuncia. La música se genera por capas: un pulso grave aparece con la tensión, un bajo cuando la cosa se calienta y cuerdas en el clímax. Las dos cosas se pueden desactivar en Ajustes.</p>
<h2>En línea: cortes y desincronizaciones</h2>
<p>Si las dos partidas se separan, quien creó la partida envía el estado completo y las dos siguen idénticas desde ahí. Si se corta la conexión, la partida se queda en pausa: quien la creó pulsa <b>Crear código</b>, el rival lo pega y responde, y se sigue donde estaba.</p>
<h2>Sucesos de la jornada</h2>
<p>Un «director» vigila el ritmo de la partida. Si se queda plana, pasa algo: un concierto improvisado, un partido en la tele (media calle se va al bar), un atasco que retrasa a la policía, una cacerolada, los comerciantes que protestan o un vídeo viral. Si se desmadra, llega la pausa para el bocadillo. Hacia el 70 % del tiempo llega la <b>hora punta</b>: mucha gente sale del trabajo y la policía recibe refuerzos. Los sucesos ayudan un poco a quien va por detrás.</p>
<h2>Antes de cargar</h2>
<p>Los agentes no golpean por su cuenta a una <b>sentada</b>: para cargar contra ella hay que ordenar atacar a ese grupo (clic derecho sobre él), y el cursor avisa de lo que cuesta. La alternativa es <b>retirarla a pulso</b>: con el aviso de disolución cumplido, una unidad pegada a la sentada, sin combatir, se va llevando a la gente de uno en uno. Es lento y cuesta un poco de opinión.</p><p>Al apuntar un ataque, el cursor avisa en rojo de lo que va a costar: prensa delante, la fotógrafa cerca, una sentada, la directriz de la Delegación o cargar sin el aviso de disolución cumplido. A la revuelta le avisa si va a golpear primero en la concentración. La IA de la policía también lo tiene en cuenta: se contiene en vez de cargar cuando le sale caro.</p>
<h2>La asamblea</h2>
<p>A la gente de la calle no se le ordena: se le propone. Con solo manifestantes seleccionados, la tarjeta muestra <b>Proponer marcha</b> (clic en el destino) y <b>Proponer resistir</b> en lugar de Formación y Postura (que siguen con sus teclas). Cada grupo decide: <b>¡SÍ!</b>, <b>MITAD</b> (el grupo se parte y solo va una mitad) o <b>NO</b>. La tarjeta enseña la probabilidad. Ayudan la moral, la cohesión y tener a la portavoz en el grupo; restan mucha gente que solo acompaña y la policía cerca. Si aceptan, salen con ánimo y obedecen rápido durante un minuto. Las órdenes normales siguen funcionando, pero tardan más en correr entre la gente.</p>
<h2>Personajes</h2>
<ul><li><b>Portavoz</b> (★ amarilla sobre un manifestante): si la detienen o acaba en el hospital, la revuelta pierde moral, las órdenes tardan más y la asamblea acepta menos. A los dos minutos y medio se elige otra.</li>
<li><b>Fotógrafa</b>: una de las cámaras de prensa tiene nombre. Si la policía carga a su lado, escándalo: la opinión se va a favor de la revuelta. Firma la foto de la portada.</li>
<li><b>Abogada</b>: cada minuto y medio saca a un detenido de comisaría. En la campaña de ciudad rebaja los gastos legales.</li>
<li><b>Comisario</b>: el mando policial tiene nombre; la Delegación del Gobierno le da directrices. En la campaña de ciudad los personajes se mantienen de un día a otro (y una portavoz detenida sigue detenida).</li></ul>
<h2>Delegación del Gobierno</h2>
<p>A la policía le llegan directrices: no cargar durante 90 s, que no haya concentración ante la Delegación, despejar una calle o nada de cargas cerca de la prensa. Si se cumplen, +50 de presupuesto y la normalidad avanza; si no, desautoriza al comisario: −30 de presupuesto, menos moral y algo de presión para la revuelta.</p>
<h2>Lo que se ha quitado</h2>
<ul><li>Donde llega gente por los accesos, ya no se <b>compran manifestantes</b>: la gente llega sola o la llamas con Convocar. Tampoco se suman vecinos sueltos en los sectores propios: ahora tener sectores hace que llegue más gente.</li>
<li>Los sucesos de convocatoria y refuerzos automáticos desaparecen donde ya hay llegada de gente y refuerzos a petición; los puntos calientes salen cada 5 minutos; hay menos avisos repetidos.</li>
<li>Los avisos de los vigías se marcan como <b>fiables</b> y los rumores de redes no se pisan con ellos.</li>
<li><b>Escenarios propios</b> y el <b>Banco de pruebas</b> están juntos en <b>Laboratorio</b>, en el menú principal.</li></ul>
<h2>Escuela 6 y 7</h2>
<p><b>La calle</b> (revuelta): convocar, que la asamblea acepte y una sentada con mucha gente. <b>Delegación del Gobierno</b> (policía): cumplir dos directrices sin que te desautoricen dos veces.</p>
<h2>Repeticiones y espectador</h2>
<ul><li>En la pantalla final, elige un momento en la línea de tiempo (o un momento clave de la lista) y pulsa <b>Ver en la repetición</b>: se abre la repetición y avanza sola hasta ese momento.</li>
<li><b>Cámara de director</b>: en modo espectador y en las repeticiones la cámara va sola a lo más interesante. Si tocas la cámara, se aparta 6 segundos. Se desactiva en Ajustes.</li></ul>
<h2>Sonido</h2>
<p>Además de cánticos y tambores, se oye el murmullo de la multitud que tienes en pantalla y un acorde grave que crece con la tensión (cargas, desalojos, presión alta).</p>
<h2>Móvil</h2>
<p>En pantallas pequeñas los botones táctiles, la tarjeta de órdenes, los consejos y el minimapa se reorganizan para no taparse.</p>
<h2>En línea 1 contra 1 (beta)</h2>
<p>En <b>Más modos → En línea 1 contra 1</b>. Quien crea la partida elige bando y obtiene un código; se lo pasa al rival (por mensaje o correo), que pulsa <b>Responder</b> y devuelve su código; al pegarlo y pulsar <b>Conectar</b> empieza la partida. La conexión es directa entre navegadores, sin servidor de juego. Las órdenes se ejecutan a la vez en los dos equipos con un pequeño retraso (unos 0,3 s). Si uno pausa, la partida se para para los dos. Algunas redes de empresa bloquean este tipo de conexión.</p>`,

eu: `<h1>MATXINADA · Argibideak</h1>
<p class="dim">Jokoaren interfazea gaztelaniaz dago; testu honetan, pantailan agertzen diren izenak gaztelaniaz eta letra lodiz jartzen dira, eta haien itzulpena parentesi artean.</p>
<h2>Zer da</h2>
<p>Denbora errealeko hiri-estrategia jokoa, <b>eten taktikoarekin</b>. Goitik ikusitako hiri batean pertsonaien <b>taldeak</b> zuzentzen dituzu. <b>Revuelta</b>rekin (matxinada) edo <b>Policía</b>rekin (polizia) joka dezakezu, eta ordenagailuak beste aldea kontrolatzen du. Alde bakoitzak bere taldeek eta egiturek ikusten dutena baino ez du ikusten; ikusmenetik kanpoko eremuak ilunduta agertzen dira.</p>
<h2>Menu nagusia</h2>
<ul><li><b>Campaña</b> (kanpaina): tutorial bat eta bost misio alde bakoitzeko. Misio bakoitza aurrekoa irabaztean desblokeatzen da.</li>
<li><b>Modo libre</b> (modu librea): mapa, aldea, zailtasuna, hasierako baliabideak, pertsonaia-muga, garaipen-baldintza, auzoak eta hazia aukeratzen dituzu.</li>
<li><b>Seleccionar ciudad</b> (hiria aukeratu): Vitoria-Gasteiz edo beste eremu erreal bat OpenStreetMap-etik deskargatu, edo mapa-fitxategi bat inportatu.</li>
<li><b>Laboratorio</b> (laborategia): neure agertokiak (egoerak sortu, jokatu eta partekatu editorearekin) eta proba-bankua.</li>
<li><b>Partida rápida</b> (partida azkarra): 12 minutu hautatutako mapan, komisario, ordu, eguraldi eta gertaera ausazkoekin; amaieran, puntuazioa.</li>
<li><b>Ajustes</b> (ezarpenak): ikuspegia, soinua, hizkuntza eta kontrolak.</li>
<li><b>Instrucciones</b> (argibideak), <b>Cargar partida</b> (partida kargatu), <b>Ajustes</b> (ezarpenak; baita interfazearen hizkuntza ere: gaztelania edo euskara) eta <b>Créditos</b> (kredituak).</li></ul>
<p>Hasteko, egin <b>tutoriala</b>: urratsez urrats gidatzen zaitu jokoa martxan dagoen bitartean.</p>
<h2>Kontrolak</h2>
<table><tr><th>Ekintza</th><th>Kontrola</th></tr>
<tr><td>Talde bat hautatu</td><td>Ezkerreko klika pertsonaia baten gainean</td></tr>
<tr><td>Hainbat hautatu</td><td>Laukizuzen bat arrastatu · Shift+klik gehitu edo kendu</td></tr>
<tr><td>Pantailan mota bereko guztiak</td><td>Klik bikoitza</td></tr>
<tr><td>Testuinguruko agindua / antolaera mantenduz joan</td><td>Eskuineko klika</td></tr>
<tr><td>Lerro batean zabaldu (zabalera eta frontea)</td><td>Eskuineko botoiarekin arrastatu</td></tr>
<tr><td>Beste talde bat lagundu (Cuidados, Animación, Logística)</td><td>Eskuineko klika talde propio baten gainean</td></tr>
<tr><td>Hurrengo formazioa / Hurrengo jarrera</td><td>V / P</td></tr>
<tr><td>Aginduak kateatu</td><td>Shift + eskuineko klika</td></tr>
<tr><td>Eten taktikoa</td><td>Zuriune-tekla</td></tr>
<tr><td>Abiadura ×1 / ×2</td><td>T</td></tr>
<tr><td>Kamera</td><td>WASD edo geziak · erdiko botoia sakatuta arrastatu · klik minimapan</td></tr>
<tr><td>Zooma</td><td>Saguaren gurpila</td></tr>
<tr><td>Hautapena tekla bati esleitu</td><td>Ctrl/Alt + zenbakia, edo K eta gero zenbakia</td></tr>
<tr><td>Esleitutako taldea berreskuratu</td><td>Zenbakia (bi aldiz jarraian sakatuta kamera zentratzen du)</td></tr>
<tr><td>Trebetasuna</td><td>Q</td></tr>
<tr><td>Molotov koktela (black bloc)</td><td>E eta klik helmugan</td></tr>
<tr><td>Eraiki</td><td>B · hesiak: klik kalera egokitzeko, arrastatu marrazteko (Alt: 8 norabide), R teklak frontea aldatzen du, Shift-ek zatiak kateatzen ditu</td></tr>
<tr><td>Edukiontzi bat edo hesi propio bat bultzatu</td><td>Arrastatu eskuineko klikarekin objektutik helmugara</td></tr>
<tr><td>Borrokan aurrera egin</td><td>C eta klik helmugan</td></tr>
<tr><td>Posizioari eutsi (eta jarrera defentsiboa; hesi propio baten ondoan, lerroan haren atzean) / Gelditu / Berriz bildu</td><td>H / X / G</td></tr>
<tr><td>Kamera hautapenean zentratu</td><td>F</td></tr>
<tr><td>Helburuak eta estatistikak</td><td>O</td></tr>
<tr><td>Argibideak</td><td>F1</td></tr>
<tr><td>Ezeztatu edo menua ireki</td><td>Esc</td></tr>
<tr><td>Hautatutako egitura ezeztatu edo desmuntatu</td><td>Supr</td></tr>
<tr><td>Errendimendu-panela</td><td>F3</td></tr>
<tr><td>Hautatutako taldea zatitu / mota bereko taldeak batu</td><td>J / U</td></tr>
<tr><td>Soinua isildu edo aktibatu</td><td>M</td></tr>
<tr><td>Hurrengo taldera jauzi (Shift: aurrekora)</td><td>Tab</td></tr>
<tr><td>Talde berrien bilgunea markatu</td><td>Y · mapan eskuineko klikak kentzen du</td></tr>
<tr><td>Trebetasun automatikoa edo eskuzkoa</td><td>Eskuineko klik trebetasunaren botoian, edo Jarreran</td></tr>
<tr><td>Talde guztiak hautatu</td><td>Ctrl + A</td></tr>
<tr><td>Hurrengo talde geldia (geldirik, agindurik gabe eta sektore baten erdigunetik kanpo)</td><td>. (puntua) edo ezkutuaren laukia</td></tr>
<tr><td>Azken abisura joan</td><td>Hasiera</td></tr>
<tr><td>Taldeak gehitu</td><td>I eta zenbaki bat · Shift+klik botoian: ×5 · bidean den talde batean klik eginda ezeztatzen da</td></tr>
<tr><td>Txartelaren orri batean aukeratu (formazioa, jarrera, eraiki, hedapena)</td><td>1-9 zenbakiak · Esc atzera</td></tr></table>
<h3>Pantaila</h3>
<ul><li><b>Goian:</b> zure baliabideak, ordua eta egunaren fasea.</li>
<li><b>Behean ezkerrean, aginduen txartela:</b> agindu bakoitzak beti lauki bera du eta bere tekla darama. Batzuek orri bat irekitzen dute (Formazioa, Jarrera, Eraiki, Hedapena, zure bandoarena); utzi sagua botoi baten gainean zer egiten duen, zenbat kostatzen den eta zergatik ez dagoen erabilgarri irakurtzeko.</li>
<li><b>Behean erdian:</b> hautatuta duzunaren fitxa. Hainbat talderekin, lauki batean klik eginda hura bakarrik geratzen da; Shift+klik eginda kendu egiten da.</li>
<li><b>Behean eskuinean:</b> minimapa. Klik kamera mugitzeko, eskuineko klik agindu bat emateko.</li>
<li><b>Barraren gainean, taldeen ilara:</b> ezkutuak talde geldiak zenbatzen ditu; ondoren zure talde guztiak, bidean direnak eta urtuak datoz.</li></ul>
<p>Teklak <b>Ajustes</b> (ezarpenak) atalean alda daitezke.</p>
<h3>Eskuineko klika, non egiten duzun arabera</h3>
<ul><li><b>Kalea:</b> taldea hara mugitzen da.</li>
<li><b>Etsaia:</b> taldeak eraso egiten dio.</li>
<li><b>Talde propioa:</b> hautatutako Cuidados, Animación edo Logística taldeek laguntzen diote.</li>
<li><b>Aurkariaren barrikada edo hesia:</b> taldeak bota egiten du.</li>
<li><b>Proiektu propioa edo egitura kaltetua:</b> eraikitzaileek altxatu edo konpondu egiten dute.</li>
<li><b>Edukiontzia, autoa, bankua edo hondakinak:</b> eraikitzaileek desmuntatu eta materialak lortzen dituzte; gainerako taldeek suntsitu egiten dute.</li></ul>
<h2>Taldeak mugitu eta zabaldu</h2>
<ul><li><b>Eskuineko klika:</b> taldea bloke gisa joaten da punturaino, eta aurrera zihoan norabidera begira iristen da. Hainbat talde hautatuta badaude, <b>beren antolaera mantentzen dute</b> (ezkerretik zihoana ezkerretik jarraitzen du).</li>
<li><b>Eskuineko botoiarekin arrastatu:</b> zabaltzeko lerroa marrazten duzu. Lerroaren luzerak frontearen zabalera adierazten du, eta taldea iristen den aldearen kontrako aldera begira geratzen da. Hainbat talde badira, lerroan zehar banatzen dira, tamainaren arabera. Askatu aurretik berdez ikusiko duzu kokapena.</li>
<li><b>Bere lekuan biratzeko</b>, marraztu lerro labur bat taldearen posizioaren gainean.</li>
<li>Taldea bloke gisa ibiltzen da: atzean geratu direnen erritmoan aurreratzen du, eta kale estuetan formazioa estutu egiten da.</li>
<li>Hautatutako taldearen aurrean dagoen geziak haren <b>frontea</b> adierazten du.</li></ul>
<h2>Formazioak</h2>
<table><tr><th>Formazioa</th><th>Efektua</th></tr>
<tr><td><b>Línea</b> (lerroa)</td><td>Fronte zabala. Aurretik hobeto blokeatzen du (ezkutuek lerroan kale bat ixten dute), baina alboetatik sufritu egiten du.</td></tr>
<tr><td><b>Columna</b> (zutabea)</td><td>Estua eta % 18 azkarragoa: kaleetan ibiltzeko aproposa. Okerrago borrokatzen du.</td></tr>
<tr><td><b>Cuña</b> (ziria)</td><td>Lerroak hausteko: % 20 kalte gehiago eta bultzada handiagoa aurretik, defentsa txikiagoa.</td></tr>
<tr><td><b>Bloque</b> (blokea)</td><td>Trinkoa eta alde ahulik gabea (alboko kolpeak aurrekoak bezala zenbatzen dira). Motelagoa, eta harrien eta kearen aurrean ahulagoa.</td></tr>
<tr><td><b>Dispersa</b> (sakabanatua)</td><td>Bananduta: harriek, keak eta suak efektuaren erdia egiten dute, eta sektorean presentzia handiagoa dago. Gutxiago jotzen dute.</td></tr></table>
<p>Paneleko botoiekin edo <b>V</b> teklarekin aldatzen da.</p>
<h2>Jarrerak</h2>
<ul><li><b>Agresiva</b> (oldarkorra): liskarra bilatzen du eta inguruko aurkariei jarraitzen die.</li>
<li><b>Defensiva</b> (defentsiboa): formazioari eusten dio eta bere frontera iristen denarekin bakarrik borrokatzen da; harriak botatzen dituztenek urrutitik egiten dute.</li>
<li><b>Pasiva</b> (pasiboa): ez du erasotzen, hobeto babesten da eta bere presentziarekin bakarrik egiten du presio (manifestarientzat erabilgarria).</li></ul>
<p>Paneleko botoiekin edo <b>P</b> teklarekin aldatzen da. <b>Mantener</b> (eutsi, H) teklak taldea gelditu, formatu eta defentsiban jartzen du. <b>Combatir</b> (borrokatu, C) teklarekin helmugaraino oldarkor aurreratzen du.</p>
<h2>Frontea, alboak eta atzealdea</h2>
<ul><li>Garrantzitsua da taldea nora begira dagoen. <b>Albotik</b> egindako erasoak % 30 kalte gehiago egiten du eta morala % 60 gehiago jaisten du; <b>atzetik</b>, % 60 kalte gehiago eta moralaren galera bikoitza baino gehiago.</li>
<li>Ezkutuek ez dute atzetik babesten.</li>
<li>Aldi berean albotik eta atzetik kolpatzen den taldea <b>inguratuta</b> dago, eta morala oso azkar galtzen du. «¡FLANCO!» (albotik) eta «¡RETAGUARDIA!» (atzetik) abisuak ikusiko dituzu.</li></ul>
<h2>Jendetzak eta izua</h2>
<ul><li>Talde handiek astiroago aurreratzen dute, eta jendea trabatu egiten da kale estuetan pilatzen denean.</li>
<li>Izua kutsakorra da: talde bat sakabanatzen denean edo ondoan jendea erortzen denean, inguruko talde aliatuek morala galtzen dute, eta zalantzan dagoen talde batek ondokoak adoregabetzen ditu.</li></ul>
<h2>Eten taktikoa</h2>
<p><b>Zuriune-teklarekin</b> denbora gelditu egiten da. Etenaldian taldeak hautatu, aginduak eman eta kateatu, eraikuntzak kokatu, trebetasunak aktibatu eta sektoreak saguarekin kontsulta ditzakezu. Berriz abiaraztean, dena batera exekutatzen da. Etenaldian ez du ezerk aurrera egiten: ez borrokek, ez obrek, ez berreskuratze-denborek.</p>
<h2>Taldeak</h2>
<ul><li><b>Kideak eta osasuna:</b> pertsonaia baten osasuna 0ra iristen denean, erori eta eremutik alde egiten du.</li>
<li><b>Morala:</b> garrantzitsuena da.<ul>
<li>Jaitsi egiten da kolpeak jasotzean, kideak galtzean, gutxiengoan egotean, kean edo sutik gertu egotean, eta baliabiderik gabe geratzean.</li>
<li>Igo egiten da taldeak elkarrekin atseden hartzen duenean, sektore propioetan eta laguntza-talde edo -instalazioetatik gertu.</li>
<li><b>0ra iristen bada, taldea sakabanatu</b> (matxinada) <b>edo erretiratu</b> (polizia) <b>egiten da</b>, inor galdu ez badu ere.</li></ul></li>
<li><b>Kohesioa:</b> taldea barreiatuta badago jaitsi egiten da, eta orduan gutxiago jotzen du. Berriz biltzeak (G) berreskuratzen du.</li>
<li><b>Nekea:</b> borrokan eta asko ibiltzean igotzen da, eta taldea moteldu eta ahultzen du. Atseden hartuta berreskuratzen da.</li></ul>
<h2>Matxinada (Revuelta)</h2>
<table><tr><th>Taldea</th><th>Kostua</th><th>Zeregina</th></tr>
<tr><td><b>Manifestantes</b> (manifestariak)</td><td>30</td><td>Ugariak, presentzia handikoak sektoreak hartzeko. Sektore propioetan <b>auzokideak batzen dituzte</b> (24 pertsona arte). <i>Consigna</i> (leloa) trebetasuna: presentzia eta batzea bikoitzak.</td></tr>
<tr><td><b>Black bloc</b></td><td>50</td><td>6 kide. <b>Harriak botatzen dituzte</b> berez, irismenean dutenari (18 bat metro arte), eta gorputzez gorputz borrokatzen dute aurkaria hurbiltzen bada edo erasotzeko agintzen badiezu. <i>Aguante</i> (eutsi, Q): kaltearen erdia jasotzen du eta morala ez da 30etik behera jaisten. Bigarren trebetasuna, <i>Cóctel molotov</i> (molotov koktela, E): 10 material gastatzen ditu eta 7 segundoko su-gune bat sortzen du, barruan dagoena erretzen duena (edozein aldetakoa), morala jaisten duena, hesiak kaltetzen dituena eta autoei su ematen diena.</td></tr>
<tr><td><b>Constructores</b> (eraikitzaileak)</td><td>35</td><td>Altxatu, konpondu eta desmuntatu egiten dute. <i>Acopio</i> (bilketa): +15 material.</td></tr>
<tr><td><b>Cuidados</b> (zaintza)</td><td>40</td><td>Osasuna eta morala berreskuratu eta nekea gutxitzen duen aura. <i>Avituallamiento</i> (hornidura): +25 moral eta −40 neke inguruko taldeei.</td></tr>
<tr><td><b>Animación</b> (animazioa)</td><td>40</td><td>Musika eta pankartak: kohesio eta moral handiagoa, eta inguruan batzea bikoitza. <i>Batukada</i>: aurak bere efektua hirukoizten du 10 segundoz.</td></tr>
<tr><td><b>Vigías</b> (zelatariak)</td><td>20</td><td>Borrokatzen ez duten bizpahiru pertsona azkar. Geldirik bikoitza urrunago ikusten dute, gauez ere. <i>Otear</i> (begiratu): ikusmen handiagoa 15 segundoz.</td></tr></table>
<p><b>Matxinadaren baliabideak</b></p>
<ul><li><b>Apoyo</b> (babesa): taldeak batu eta mantentzeko. Kontrolatzen dituzun sektoreek sortzen dute.</li>
<li><b>Gehienezko erreserba:</b> ohiko diru-sarrerak ez dira metatzen 250 babes edo aurrekontutik eta 150 materialetik aurrera (noizbehinkako sariek gainditu dezakete), beraz komeni da gastatzea.</li>
<li><b>Materiales</b> (materialak): eraiki eta konpontzeko. Biltegi-sektoreetatik eta altzariak desmuntatuta lortzen dira. Hasieratik barrikadak altxatzeko adina materialekin hasten zara.</li>
<li><b>Coordinación</b> (koordinazioa): aldi berean izan ditzakezun talde kopuru handiena.</li></ul>
<h2>Polizia (Policía)</h2>
<table><tr><th>Unitatea</th><th>Kostua</th><th>Zeregina</th></tr>
<tr><td><b>Agentes</b> (agenteak)</td><td>40</td><td>Unitate orekatua. <i>Humo disuasorio</i> (ke disuasiogarria): aurkariaren morala eta ikusmena jaisten dituen hodeia sortzen duen jaurtigaia botatzen du.</td></tr>
<tr><td><b>Escudos</b> (ezkutuak)</td><td>55</td><td>Aurrealdeko kolpeak blokeatzen dituzte eta barrikadak bi aldiz azkarrago botatzen dituzte. <i>Muro</i> (horma): geldirik geratzen dira, kaltearen % 30 baino ez dute jasotzen eta bultza egiten dute. <b>2. alerta-mailatik</b> aurrera.</td></tr>
<tr><td><b>Unidad móvil</b> (unitate mugikorra)</td><td>50</td><td>Oso azkarra. <i>Carga</i> (karga): aurkaria gainditu eta morala jaisten dio. <b>3. alerta-mailatik</b> aurrera.</td></tr>
<tr><td><b>Logística</b> (logistika)</td><td>40</td><td>Eraiki, hondakinak kendu eta berreskuratze-aura darama. <i>Relevo</i> (txanda-aldaketa): morala, nekea eta osasuna berreskuratzen ditu.</td></tr>
<tr><td><b>Dron</b> (aireko laguntza, N tekla)</td><td>30</td><td>2. alertatik aurrera: aukeratutako eremuaren gainetik hegan egiten du eta 20 segundoz erakusten du, gauez ere. 60 segundoko berrikarga.</td></tr></table>
<p><b>Poliziaren baliabideak</b></p>
<ul><li><b>Presupuesto, Material eta Mando</b> (aurrekontua, materiala eta agintea): matxinadaren babesaren, materialen eta koordinazioaren baliokideak.</li>
<li><b>Relevo programado</b> (txanda programatua): 90 segundoro funtsak eta materiala iristen dira.</li>
<li><b>Alerta</b> (alerta-maila): denborarekin eta matxinadak kontrolatzen dituen sektoreekin igotzen da. Aurrekontu handiagoa ematen du eta unitateak desblokeatzen ditu.</li></ul>
<p>Talde berriak 5 segundoren buruan agertzen dira zure aldearen sarbidean, edo zure bilgunean edo agintaritza-postuan, eraiki badituzu; modu librean, zure gaztetxean edo, polizia bazara, komisarian.</p>
<h2>Sektoreak eta auzoak</h2>
<p>Mapa <b>sektoretan</b> banatuta dago, eta bakoitzak bandera txiki bat, kontrol-eraztun bat eta bihotz bat (zirkulu puntukatua) ditu. Pasatu sagua gainetik, hartu aurretik zer ematen duen ikusteko:</p>
<ul><li><b>A · Vecindario</b> (auzoa): babes edo aurrekontu gehiago.</li><li><b>M · Almacenes</b> (biltegiak): material gehiago.</li><li><b>C · Nudo de calles</b> (kale-gunea): +1 koordinazio edo agintea.</li><li><b>★ · Plaza clave</b> (plaza giltzarria): bikoitza balio du garaipenerako.</li></ul>
<p><b>Hartzea:</b> sektorearen <b>bihotzean</b> dagoen jendea bakarrik zenbatzen da, banderaren inguruko zirkulu puntukatuan. Eduki jendea bertan eraztuna osatu arte. Aurkariaren sektorea lehenik neutralizatu eta gero hartzen da.</p>
<p><b>Lehia:</b> bi aldeak bihotzean badaude, sektorea keinuka ari da eta presentzia handiena duenaren alde egiten du aurrera, zenbat eta berdinago orduan eta mantsoago.</p>
<p><b>Okupatu eta hustu:</b> matxinadak pixkanaka galtzen ditu (5 minutu inguru) inor ez eta bere egitura eraikirik ez duten sektoreak; barrikada edo batzar bat nahikoa da eusteko. Poliziak hustutakoari eusten dio, baina matxinadako jendea bihotzean dagoen bitartean sektorea neutralizatu besterik ezin du egin, ez hartu.</p>
<h3>Iritzi publikoa eta auzoa</h3>
<p><b>Iritzi publikoaren</b> adierazleak (goian) 0tik (hiria poliziaren alde) 100era (matxinadaren alde) doa, eta 50era itzultzeko joera du. Igotzen dute jarrera pasiboan dagoen jendearen aurkako kargek, elkarretaratzean kargatzeak, kapsulatzeek, atxiloketek eta gaueko droneak; jaisten dute molotov koktelek, hondamenek eta matxinadak lehenengo jotzeak. <b>Prentsa nekatu egiten da:</b> mota bereko gertakari bakoitzak aurrekoak baino gutxiago pisatzen du (lehen molotova albiste da; hogeigarrena, askoz gutxiago). Iritzia altua bada, matxinadak diru gehiago jasotzen du eta jendea azkarrago batzen zaio (% 30 arte), eta poliziak aurrekontu gutxiago du; baxua bada, alderantziz.</p>
<p><b>Auzoa:</b> iritzia 60 edo gehiago denean, matxinadaren sektoreetan polizia mantsoago dabil, auzokideek salatzen dute (urrun egonda ere ikusten da) eta kazerolada-hotsek matxinadaren morala igotzen dute. 40 edo gutxiago denean gauza bera gertatzen da poliziaren alde bere sektoreetan.</p>
<h3>Gune beroak (modu librea)</h3>
<p>5. minututik aurrera, 4 minuturo <b>gune bero</b> bat agertzen da (zirkulu horia, minimapan ere bai). 90 segundoz, barruan presentzia gehien duenak eramaten du: <b>albistegia</b> (±10 iritzia), <b>auzo-batzarra</b> (matxinadak babesa eta jendea; poliziak, aurrekontua) edo <b>atxilotuen furgoneta</b> (matxinadak askatzen ditu eta berarekin batzen dira).</p>
<h3>Urtu eta atxiloketak</h3>
<p><b>Urtu</b> (Z, matxinada bakarrik, borrokatik kanpo): taldea auzokideen artean ezkutatzen da eta ezin zaio eraso; taldeen ilarako bere laukian klik eginda ager daiteke berriz, ikuspegitik hurbilen dagoen bilgunean edo sektorean, kohesio pixka bat gutxiagorekin; 20 s gehi distantzia zeharkatzeko denbora behar du. Koordinazioa hartzen jarraitzen du.</p>
<p><b>Atxiloketak</b> (L, polizia: Agenteak, Ezkutuak eta Unitate mugikorra): modua aktibatuta, talde horren aurrean erortzen dena atxilotuta geratzen da eta ez da itzultzen; atxiloketa bakoitzak 4 s geldiarazten du taldea eta iritzia matxinadaren alde igotzen du.</p>
<p><b>Kanpaina:</b> misio bat irabaztean, zure aldeko hurrengoak iritzi-aldearen erdia, soberako materialaren erdia (50 arte) eta bi talde beterano arte heredatzen ditu (★, moral handiagoa eta kalte pixka bat gehiago).</p>
<h3>Jendetza</h3>
<p>Matxinadaren taldeak ez dira tropak: manifestarien artean, erdia inguru <b>laguntzera datorren jendea</b> da (gutxiago Animazioan eta Babesan; inor ez black blocean eta eraikitzaileetan). Presentzia ematen dute, baina morala baxua denean, euria ari duenean edo sakabanatzeko abisuaren ondoren, etxera joaten dira taldea sakabanatu baino lehen. Zure sektoreetan batzen den jendea ere laguntzailea izan ohi da. Aginduak astiro zabaltzen dira jendetzan (segundo eta erdi inguru, gutxiago kohesio onarekin) eta ez dute puntu zehatza betetzen; jende antolatuak eta poliziak ia berehala erantzuten dute.</p>
<h3>Polizia-protokoloa</h3>
<p>Poliziak faseka jokatzen du: <b>Presentzia</b> (kolperik gabe), <b>Bultzadak</b> (kolpe arinak), <b>Karga</b> (kolpe osoak eta Unitate mugikorraren karga) eta <b>Istiluen aurkako materiala</b> (kea ere bai). Kosturik gabe igotzeko, <b>sakabanatzeko abisua</b> eman behar da lehenago eta 60 s itxaron; minutu horretan jendearen zati bat joan egiten da. Abisurik gabe edo azkarregi areagotzeak iritzi publikoa kostatzen du. Modu librean Presentzian hasten da; misioetan, Kargan.</p>
<h3>Eragile neutralak</h3>
<p><b>Prentsa</b> (TV): bere kamerak ekintzara hurbiltzen dira eta inguruan gertatzen denak bikoitz pisatzen du iritzian, onerako edo txarrerako. <b>Lehen sorospenak</b>: <b>Laguntza</b> (matxinada) eta <b>Logistika</b> (polizia) taldeek, banan-banan, beren erradioan erortzen den beren aldekoa zutik jartzen dute (atxilotua ez). <b>Dendak</b>: liskarrak dauden lekuan pertsiana jaisten dute eta denbora batez jende gutxiago batzen da.</p>
<h3>Hiria</h3>
<p>Erlojuaren azpian <b>jende-etorrera</b> agertzen da: une honetan zenbat jende batzen den (handia, normala edo txikia) eta zergatik. <b>Puntako orduak</b> (07:30–09:00 eta 17:30–20:00) handitzen du; <b>gauak</b>, <b>euriak</b> eta <b>garraio etenak</b> txikitzen dute (garraioa minutu erdiko liskarren ondoren eteten da eta lasaitasunarekin itzultzen da). Bestalde, matxinadak hiru sektore edo gehiago dituenean <b>trafikoa mozten da</b>: Unitate mugikorrak eta polizia-indargarriek gehiago behar dute.</p>
<h3>Lekuak</h3>
<p><b>Kale estuetako</b> sektoreak errazak dira ixteko eta Unitate mugikorra mantso dabil haietan. <b>Plaza irekiak</b> zailagoak dira kontrolatzeko. <b>Eraikin instituzionalek</b> (udaletxea, epaitegiak, gobernua, unibertsitatea…, OpenStreetMap-etik irakurriak) bikoitz balio dute irabazteko.</p>
<h3>Zelatarien abisuak eta asmoak</h3>
<p><b>Zelatariek</b> abisatzen dute oraindik ikusten ez duzun aurkari-talde bat beraietatik 35 m baino gutxiagora mugitzen denean («?» duen zirkulu urdina). Kokapena gutxi gorabeherakoa da, eta abisua ikustean edo 40 s-ren buruan ezabatzen da. <b>Asmoek</b> (<b>Jarreran</b>, jokabidearekin eta automatismoekin batera) taldeari bere kabuz jokatzen uzten diote: sektore bat <b>defendatu</b>, puntu bat <b>presionatu</b> (ahultzen bada erretiratu eta itzuli egiten da) edo beste talde bat <b>eskoltatu</b>. Edozein agindu zuzenek bertan behera uzten du.</p>
<h3>Partida azkarra eta kontakizuna</h3>
<p><b>Partida azkarra</b> (menu nagusia): 12 minutu, komisarioa, ordua, eguraldia eta gertaera bat zoriz, eta alde bakoitzeko errekorra duen puntuazioa. Kanpainan, <b>Kontakizuna · Eguna</b> lau misio katean dira, bihurguneekin: setio batean amaitzen den manifestazio baimendua, piketeak egunsentian, hiru gaueko kanpaldia eta hausten den irteera itundua.</p>
<p><b>Auzoak:</b> hasieran lehenengoa baino ez dago aktibo, eta blokeatutako sektoreak (🔒) ezin dira hartu. Matxinadak sektore aktiboen erdia kontrolatzen duenean, <b>mobilizazioa hurrengo auzora zabaltzen da</b>.</p>
<h2>Eraikuntza</h2>
<ol><li>Hautatu eraikitzaileak (matxinada) edo logistika (polizia) eta sakatu <b>B</b>.</li>
<li>Aukeratu egitura. Lurrean aurrebista ikusiko duzu: berdea kokapena baliozkoa bada, eta gorria, arrazoiarekin, ez bada.</li>
<li>Egin klik kokatzeko. Hautatutako eraikitzaileak hura altxatzera joaten dira.</li>
<li>Proiektua eraikitzailerik gabe kokatzen baduzu, zain geratzen da haien gainean eskuineko klika egin arte.</li></ol>
<p><b>Hesiak (barrikadak eta hesiak):</b></p>
<ul><li><b>Egokitze automatikoa:</b> egin klik kale baten gainean, eta hesia kalearekiko perpendikularrean jartzen da, espaloitik espaloira.</li>
<li><b>Marrazki librea:</b> arrastatu nahi duzun angeluarekin marrazteko; <b>Alt</b> teklarekin 8 norabidetara egokitzen da. Fatxaden barruan has eta buka dezakezu: berez mozten da kalera.</li>
<li><b>Luzera:</b> 4 m-tik 32 m-ra. Kostua eta obra-denbora 2 m-ko zatika doaz. Dagoeneko blokeatzen duten edukiontziak eta autoak hesian sartzen dira, kosturik gabe.</li>
<li><b>Kateatu:</b> <b>Shift</b> teklarekin, zati bakoitza aurrekoa amaitu zen tokian hasten da, izkinak ixteko edo L formak egiteko.</li>
<li><b>Frontea:</b> geziek aurkaria zein aldetatik datorren markatzen dute; berez aukeratzen da, eta <b>R</b> teklak alderantzikatzen du.</li>
<li><b>Kokapenaren balioa:</b> aurrebistak aurkariak zure sektore hurbilenera duen ibilbidea marrazten du, lehen (grisa) eta gero (laranja), eta <b>lepo-gune</b> bat den (inguru luzea) edo inguruan aukerak dituen kale bat den (balio gutxi) esaten du.</li></ul>
<table><tr><th>Matxinada</th><th>Kostua</th><th>Polizia</th><th>Kostua</th></tr>
<tr><td><b>Barricada baja</b> (barrikada baxua: moteltzen du, astiro jauzi daiteke)</td><td>5 zatiko</td><td><b>Valla de contención</b> (eusteko hesia: pasabidea mozten du; bultza daiteke)</td><td>6 zatiko</td></tr>
<tr><td><b>Barricada alta</b> (barrikada altua: pasabidea mozten du)</td><td>12 zatiko</td><td><b>Puesto de mando</b> (agintaritza-postua: agerpena, +1 agintea)</td><td>40</td></tr>
<tr><td><b>Punto de reunión</b> (bilgunea: agerpena, +1 koordinazio; misioetan bakarrik: modu librean gaztetxeak ordezkatzen du)</td><td>30</td><td><b>Punto de relevo</b> (txanda-gunea: berreskuratzea)</td><td>30</td></tr>
<tr><td><b>Espacio de apoyo</b> (laguntza-gunea: berreskuratzea; misioetan bakarrik)</td><td>35</td><td></td><td></td></tr>
<tr><td><b>Asamblea con altavoz</b> (asanblada bozgorailuarekin: morala, batzea, babesa; misioetan bakarrik: modu librean sindikatuaren egoitzak ordezkatzen du)</td><td>30</td><td></td><td></td></tr></table>
<ul><li>Ezin da eraiki eraikinen, uraren, oztopoen edo hondakinen gainean, aurkariaren sektoreetan, ezta agerpen-sarbide baten ondoan ere.</li>
<li>Ez da onartzen unitateak itxita edo mapa isolatuta uzten duen hesi altorik. Baxuak beti zeharka daitezke.</li>
<li><b>Ezeztatzean berreskuratzen duzu:</b> % 100 obra hasi gabe badago, % 50 martxan badago eta % 25 amaitutako bat desmuntatzen baduzu.</li>
<li><b>Mantentzea:</b> 40 m baino gutxiagora talde eraikitzaile propiorik ez badago, egitura batek osotasuna galtzen du pixkanaka. Bertan behera utzitako hesi bat 7 minutu inguruan erortzen da.</li>
<li><b>Hesi mugikorrak:</b> edukiontziak eta poliziaren hesiak bultza daitezke, eskuineko klikarekin objektutik helmugara arrastatuta. Hautatutako talderik hurbilenak egiten du, eta eraikitzea baino azkarragoa da.</li></ul>
<h2>Hesiak borrokan</h2>
<ul><li><b>Frontea eta babesa:</b> hesi propio baten atzean dagoenak urrutiko kaltearen erdia jasotzen du (harri batzuek hesia jotzen dute) eta morala irabazten du.</li>
<li><b>Inguratzea:</b> aurkaria atzean jartzen bada, hesiak babesa emateari uzten dio, han dagoen bitartean.</li>
<li><b>Eutsi (H)</b> hesi propio baten ondoan: taldeak lerroan jartzen dira haren atzean, zabalera banatuta.</li>
<li><b>Arrakalak:</b> 2 m-ko zati bakoitzak bere osotasuna du. Bat erortzean, hondakinez betetako zulo bat irekitzen da eta handik pasa daiteke; hesiak zutik jarraitzen du denak erori arte. Eraikitzaileek zati kaltetuak konpontzen dituzte eta erorietakoak berriz ixten.</li>
<li><b>Baxuak eta altuak:</b> baxuaren gainetik astiro jauzi daiteke, eta ez du ikusmena ez jaurtiketak eragozten; altuak dena blokeatzen du, baita ikusmena ere.</li>
<li><b>Ibilbideak:</b> hesi batek kaleak aldatzen dituenean, han zehar zihoazen taldeek baino ez dute bidea berriz kalkulatzen, eta zureak badira abisatzen da.</li>
<li>IAk erabakitzen du inguratu edo bota, ingurua zein luzea den kontuan hartuta, eta bere hesiak kalearen alde batetik bestera altxatzen ditu lepo-guneetan.</li></ul>
<h2>Suntsipena</h2>
<ul><li><b>Altzariek eta autoek</b> hiru egoera dituzte: osorik, kaltetuta eta suntsituta. Hesiak zatika apurtzen dira (ikus «Hesiak borrokan»).</li>
<li>Suntsitzean <b>hondakinak</b> uzten dituzte, eta horiek pasabidea moteltzen dute. Eraikitzaileek ken ditzakete.</li>
<li><b>Suntsitutako auto</b> batek segundo batzuez su hartzen du, eta karkasak kalea blokeatzen du norbaitek kendu arte.</li>
<li><b>Eraikinak</b> ez dira suntsitzen; fatxadan kedarra, pitzadurak eta pintadak baino ez dituzte metatzen.</li></ul>
<h2>Nola irabazi</h2>
<p><b>Modu librea:</b></p>
<ul><li><b>Presio politikoa</b> (lehenetsia, 30 minutu edo 12 minutuko partida laburra): matxinadak irabazten du presioa 100era eramaten badu (<b>emakida</b>); poliziak, normaltasuna 100era eramaten badu. Denbora amaitzean gehien duenak irabazten du. Sektoreek asko balio dute: matxinadarenek presioa igotzen dute eta poliziarenek normaltasuna (lehengo «lurralde-kontrola» hemen sartzen da).</li>
<li><b>Sakabanatzea:</b> aurkaria 15 segundoz talderik gabe uzten duenak irabazten du.</li></ul>
<p>Modu guztietan galtzen du, gainera, talderik gabe eta talde berriak batzeko baliabiderik gabe geratzen denak.</p>
<p><b>Kanpaina:</b> misio bakoitzak hastean azaltzen ditu bere helburuak, eta edonoiz kontsulta ditzakezu <b>O</b> teklarekin.</p>
<h2>Aholkuak</h2>
<ul><li>Erabili etenaldia maiz, batez ere liskar bat hastean.</li>
<li>Talde batzuek aurkariari aurretik eusten dioten bitartean, bidali beste bat albo-kale batetik, alboari edo atzealdeari eraso diezaion.</li>
<li>Manifestariak ahulak dira borrokan: babestu black blocarekin eta eduki sektore propioetan, hazi daitezen.</li>
<li>Eraman beti animazio- edo laguntza-talde bat frontetik gertu; moralak osasunak baino gehiago erabakitzen du.</li>
<li>Sarbideetako barrikadek aurkaria inguru bat egitera edo haiek botatzen denbora galtzera behartzen dute.</li>
<li>Poliziarekin, <i>Muro</i> aktibatuta duten ezkutuek kale bati eusten diote, eta unitate mugikorrak zalantzan dauden taldeak akabatzen ditu.</li>
<li>Ezkutuek aurretik ia harri guztiak gelditzen dituzte: eraso alboetatik edo hautsi horma molotov batekin. Suak ez ditu aldeak bereizten: ez bota zure jendearen gainera.</li></ul>
<h2>Faseak, eguna eta gaua</h2>
<ul><li><b>Erlojua:</b> jokoko segundo bakoitza eguneko 30 segundo da. Partida 18:00etan hasten da eta 21:30 aldera iluntzen du (7. minutua). Ordua goiko barran ikusten da.</li>
<li><b>Gauez</b> talde bakoitzak gutxiago ikusten du, farola baten azpian edo suaren ondoan izan ezik; jende gutxiago batzen da; eta barrikadek kolpe gehiago jasaten dituzte eta hobeto babesten dute. Farolak apurtzeak kalea iluntzen du.</li>
<li><b>Modu librearen faseak:</b>
  <ul><li><b>Kontzentrazioa</b> (3. minutura arte): jende gehiago batzen da eta IAk ez du lehen kolpea ematen. Poliziak lehenik kargatzen badu, haserreak jende gehiago deitzen du; matxinadak hasten badu, poliziak alerta igotzen du.</li>
  <li><b>Tentsioa:</b> erritmoa aldatzen duten gertakariak daude, hala nola beste auzo bateko deialdi bat edo beste komisaria bateko errefortzuak.</li>
  <li><b>Hustuketa</b> (8. minututik aurrera, edo lehenago matxinada asko hazten bada): poliziak matxinadaren plaza nagusia 3 minututan berreskuratzeko agindua jasotzen du. Lehia hori irabazten duenak morala igotzen du eta besteak galtzen.</li></ul></li></ul>
<h2>Kapsulatzea</h2>
<ul><li>Aurkariaren lerroak eta hesiek talde baten irteera guztiak ixten badituzte, talde hori <b>kapsulatuta</b> geratzen da: eraztun gorri etena, abisua eta azkar erortzen den morala.</li>
<li>Irteera da mapako ertzerako, sarbide propio baterako, gaztetxe baterako edo bilgune edo agintaritza-postu propio baterako edozein bide.</li>
<li>Inguraketa liskarrik gabe sortzen da; borroka betean ez du balio. Bi aldeentzat balio du: matxinadak ere kapsula dezake polizia.</li></ul>
<h2>Jendea itzultzen da</h2>
<ul><li>Matxinadako talde bat sakabanatzen denean, bertako jendearen zati bat jokoko ordubete geroago itzultzen da (2 minutu erreal): erdia <b>bilgune</b> bat badago (modu librean, <b>gaztetxe</b> bat), eta oso gutxi ez badago.</li></ul>
<h2>Zelatariak eta dronea</h2>
<ul><li><b>Vigías</b> (zelatariak, matxinada): borrokatzen ez duen talde txikia. Gurutzagune batean geldirik bikoitza urrunago ikusten dute, gauez ere.</li>
<li><b>Dronea</b> (polizia, N tekla, 2. alertatik aurrera): eremu zabal bat erakusten du 20 segundoz.</li></ul>
<h2>Aurkariaren komisarioa</h2>
<p>Polizia IAk eramaten duenean, partida bakoitzak bere izaera duen komisario bat du, eta hastean zein den jakinarazten zaizu:</p>
<ul><li><b>Prudente</b> (zuhurra): ezkutu eta hesi gehiago; abantaila argia duenean baino ez du kargatzen.</li>
<li><b>Agresivo</b> (oldarkorra): unitate mugikor asko; zalantzan dauden taldeak jazartzen ditu.</li>
<li><b>Negociador</b> (negoziatzailea): urrunetik inguratzen du kargatu gabe eta morala berez erortzen uzten du (poliziaren presioak higatu egiten du).</li></ul>
<p>Matxinadaren IAk <b>amagoak</b> egiten ditu: talde batek sektore baten gainera egiten du polizia erakartzeko, gainerakoak beste batera doazen bitartean.</p>
<h2>Amaierako laburpena</h2>
<p>Amaitzean grafiko bat ikusiko duzu: alde bakoitzaren sektoreak eta morala, gauak eta une gakoak. Azpian minimapa bat dago, erreproduzitu edo barrarekin korritu dezakezuna; une gako bat sakatzen baduzu, minimapa une horretara joaten da.</p>
<h2>Bi jokalari</h2>
<ul><li><b>Modu librean</b>, aukeratu «2 jugadores en el mismo ordenador».</li>
<li>Txanda bakoitzak plangintza-txanda bi ditu, jokoa etenda dagoela. Haien artean txanda-aldaketako pantaila bat agertzen da, inork bestearen aginduak ikus ez ditzan.</li>
<li>Ondoren simulazioa abiatzen da (15 s lehenetsita), eta bigarren planifikatu duenak ikusten du; ordena hori txanda bakoitzean txandakatzen da.</li>
<li>Simulazioak dirauen bitartean ezin da agindurik eman. ESPAZIOAK txanda amaitzen du.</li></ul>
<h2>Laguntzak partidan</h2>
<ul><li><b>Kurtsorea:</b> taldeak hautatuta daudenean, kurtsoreak eskuineko klikak zer egingo duen iragartzen du: gezi berdea mugitu, gezi morea lagundu, ukabila eraso edo bota, mailua eraiki edo konpondu, eskua desmuntatu edo hondakinak kendu. Informazio-laukiak ere esaten du.</li>
<li><b>Nabarmentzea:</b> sagua talde baten gainetik (edo haren erretratuaren gainetik) pasatzean, kide guztiak ingerada batekin markatzen dira: zuriz zureak eta gorriz aurkariarenak.</li>
<li><b>Abisuak:</b> ◎ ikurra dutenak saka daitezke: kamera tokira joaten da eta minimapak distira batekin seinalatzen du. Esaterako, eraso egiten dizutela, talde bat zalantzan dagoela edo sektore bat galtzen duzula abisatzen dute.</li>
<li><b>Arrisku-seinalea:</b> talde baten gainean «!» duen lauki horiak zalantzan dagoela adierazten du (morala 20tik behera). Gorria bada eta azkar keinuka ari bada, sakabanatzear edo erretiratzear dago; zenbakia geratzen zaizkion segundoak dira.</li>
<li><b>Eten automatikoa</b> (aukerakoa, <b>Ajustes</b> atalean): jokoa bere kabuz gelditzen da eraso egiten dizutenean, talde bat sakabanatzear dagoenean edo sektore bat galtzen duzunean.</li>
<li><b>Formazio automatikoa:</b> distantzia luzeak egiteko, taldeak berez jartzen dira zutabean, eta iristean edo borrokan hastean beren formaziora itzultzen dira. Bidean formazioa eskuz aldatzen baduzu, zure aukera errespetatzen da. Araua bera da bi aldeentzat.</li>
<li><b>Lagundu:</b> hautatu <b>Apoyo</b>, <b>Animación</b> edo <b>Logística</b> talde bat eta egin eskuineko klika zure beste talde baten gainean: haren atzetik joango da beste agindu bat eman arte.</li>
<li><b>Konponketa automatikoa:</b> agindurik gabeko eraikitzaileek inguruko egitura propio kaltetuak konpontzen dituzte berez, ondoan aurkaririk ez badago.</li>
<li><b>Erretratu-barra</b> (behean): talde bakoitzeko erretratu bat, bere morala (goiko barra) eta osasuna (behekoa) dituena. Klik batek hautatzen du, Shift+klikak hautapenari gehitzen dio eta bi klikek kamera zentratzen dute.</li>
<li><b>Helburu nagusia</b> (goian, eskuinean): beti bistan, aurrerapen-barrarekin. Sakatu helburu guztiak ikusteko.</li>
<li><b>Aholkuak:</b> zerbait garrantzitsua lehen aldiz gertatzen denean, azalpen labur bat agertzen da. <b>Ajustes</b> atalean desaktibatu edo berriz erakuts daitezke.</li>
<li><b>«Muy fácil» zailtasuna</b> (oso erraza): IAk astiroago erreakzionatzen du eta zu % 50 baliabide gehiagorekin hasten zara.</li></ul>
<h2>Eraikinak eta lokalak</h2>
<p>Modu librean eta partida azkarrean, sektore bakoitzak <b>eraikin berezi</b> bat du, fatxadan errotulua duena. Egin klik errotuluan bere fitxa eta aginduak ikusteko. Eraikin bakoitzean gertatzen dena <b>atearen aurrean</b> dagoenaren araberakoa da (hautatzean agertzen den zirkulu puntukatua).</p>
<table><tr><th>Matxinadaren lokala</th><th>Kostua</th><th>Eragina</th></tr>
<tr><td><b>Gaztetxea</b></td><td>60 babes · 20 s</td><td>Talde berriak hemendik ateratzen dira, gertu dagoenak osasuna, morala eta nekea berreskuratzen ditu, +1 koordinazio; setio batetik irteteko bide gisa balio du eta sakabanatutako jendea hona itzultzen da.</td></tr>
<tr><td><b>Sindikatuaren egoitza</b> (legala)</td><td>70 babes · 20 s</td><td>+0,2 babes segundoko. Behin greba dei dezake: jende-etorrera ×1,3 bi minutuz.</td></tr>
<tr><td><b>Auzo elkartea</b> (legala)</td><td>50 babes · 15 s</td><td>Iritzia pixkanaka matxinadaren alde igotzen da (56 arte), auzokideek ingurua zaintzen dute eta sektorea ez da abandonuagatik galtzen.</td></tr>
<tr><td><b>Irrati librea</b></td><td>60 babes · 20 s</td><td>Talde berriak 3 segundoan iristen dira 5en ordez, eta zelatarien abisuak zehatzak dira.</td></tr></table>
<ul><li><b>Ireki:</b> eraikin libre batean (ALOKAGAI errotulua) edo itxitako negozio batean, aukeratu lokala aginduen txartelean eta eduki talde bat atearen aurrean, poliziarik gabe, osatu arte. Eraikin bat dago sektoreko.</li>
<li>Urtutako taldeak irekitako edozein lokaletan ager daitezke berriz.</li>
<li><b>Hustuketa eta zigilatzea:</b> polizia atearen aurrean bakarrik geratzen bada, gaztetxea husten du edo irratia zigilatzen du 20 segundoan. Lokal legalek 30 s behar dituzte, eta protokoloa Kargan edo gorago dagoenean bakarrik. Husteak iritzia puntu 1 igotzen du matxinadaren alde; lokal legal bat zigilatzeak, 4. Eraikina 90 segundoz zigilatuta geratzen da.</li>
<li><b>Poliziaren aginduak</b> (klik eraikin baten errotuluan): <b>Hustu</b> edo <b>Zigilatu</b> aukerak bi unitate libre hurbilenak atera bidaltzen ditu; <b>Agindu judiziala eskatu</b> (40 aurrekontu, 60 s barru iristen da) lokal legal bat bi minutuz zigilatzeko aukera ematen du Kargara igo gabe eta iritzia +1 bakarrik mugituta, baina matxinadak abisua jasotzen du; negozio bat <b>Zaindu</b> aukerak unitate bat uzten du atean eta piketeak geldiarazten ditu; <b>Eskoltarekin berrireki</b> aukerak itxitako negozio bat 30 segundoan berrirekitzen du, sektorea poliziarena ez bada ere; <b>Atea indartu</b> aukerak komisaria edo egoitza elkarretaratze batetik babesten du.</li>
<li><b>Komisaria:</b> unitate berriak bertatik ateratzen dira sektorea poliziarena den bitartean, eta gertu dagoena suspertu egiten da. Matxinadako 12 pertsona edo gehiago aurrean badaude (eta poliziak baino gehiago), 30 segundoro 4 atxilotu arte ateratzen dira.</li>
<li><b>Gobernuaren egoitza:</b> aurrekontua ematen du. Aurrean elkarretaratze bat dagoenean ez du ematen, eta protokoloaren igoera bakoitzak 3 iritzi-puntu kostatzen ditu.</li>
<li><b>Negozioak</b> (joko-aretoa, bankua, higiezinen agentzia): bakoitzak aurrekontua ematen dio poliziari irekita dagoen bitartean. Matxinadak <b>pikete</b> batekin ixten ditu (30 s aurrean poliziarik gabe, iritzia +1) edo <b>txikituz</b> (8 s polizia egon arren, iritzia −4). Itxitako negozio bat berriz irekitzen da poliziak sektorea 90 segundoz kontrolatzen badu matxinadarik aurrean izan gabe; bitartean, matxinadak okupa dezake lokal bat irekitzeko.</li></ul>
<h2>Zatitu, batu eta hedatu</h2>
<ul><li><b>Dividir</b> (zatitu; J edo paneleko botoia): 4 pertsona edo gehiagoko talde bat bi erditan banatzen du, bere aurrealdearen ezkerra eta eskuina. Talde berriak koordinazio bat gehiago hartzen du. Modu librean eta partida azkarrean, matxinada 45 pertsonako <b>martxa handi</b> gisa hasten da (48 arte): zatitu eremuetan banatzeko; zatiak talde arrunt bihurtzen dira (24 arte).</li>
<li><b>Fusionar</b> (batu; U edo botoia, mota bereko bi talde edo gehiago hautatuta): jendea talde handienera pasatzen da bere gehienezkora arte; morala eta nekea batez bestekoan geratzen dira.</li>
<li><b>Bide-puntuak:</b> Shift + eskuineko klikarekin aginduak kateatzen dituzu; orain zenbakituta ikusten dira mapan.</li>
<li><b>Hedapenak</b> (hainbat talde hautatuta): <b>Cordón</b> (kordoia) denak lerroan jartzen ditu, sorbaldaz sorbalda; <b>Tenaza</b> (kurrika) bi hegal aurreratzen ditu ziri moduan eta laguntza erdian uzten du; <b>Retaguardia</b> (atzeguardia) jotzen dutenak aurrean jartzen ditu (Black bloc, Ezkutuak, Agenteak, Unitate mugikorra), jendetza erdian eta laguntza atzean. Hedapena aukeratu eta helmugan klik egiten duzu: martxaren norabidean begiratzen dute eta askatu aurretik silueta ikusten duzu.</li>
<li><b>Mío 1, 2 eta 3</b> (nirea): kokatu taldeak nahi duzun moduan eta sakatu «Guardar como» (honela gorde) antolaera hori gogoratzeko. Erabiltzean talde bakoitzari bere mota bereko postua esleitzen zaio.</li></ul>
<h2>Soinua, argia eta eguraldia</h2>
<ul><li><b>Soinu</b> guztia unean sortzen da: leloak, batukada, sirenak, ezkutuen aurkako kolpeak, kristalak, sua eta dronearen burrunba. Pantailaren erditik gertu dagoena ozenago entzuten da. Bolumena <b>Ajustes</b> atalean; <b>M</b> teklak isiltzen du.</li>
<li><b>Argia</b> orduaren arabera aldatzen da: ilunabar laranja, gaua furgoneten fokuekin eta mugikorren argiarekin, eta egunsenti urdinxka. Suak fatxadak argiztatzen ditu.</li>
<li><b>Euria</b> (ez beti): suak lehenago itzaltzen dira eta erredurak uzten dituzte, molotova ahulagoa da, jende gutxiago batzen da (×0,75), denek % 15 gutxiago ikusten dute eta kea lehenago desagertzen da. <b>Haizeak</b> kea eramaten du.</li></ul>
<h2>Jendetza irakurri</h2>
<ul><li><b>Taldeen eremuak</b> (Ajustes atalean ken daitezke): alde bakoitzaren koloreko orban batek talde bakoitzak hartzen duen lekua erakusten du.</li>
<li><b>Talka-lerroa:</b> txinparta horiak bi talde jotzen ari diren lekuan.</li>
<li><b>±MORAL</b> talde baten gainean agertzen da bere morala bat-batean igo edo jaisten denean.</li>
<li>Lurrean <b>orriak, botilak, erredurak eta kartelak</b> geratzen dira; iraulitako edukiontziak lurrean geratzen dira. Talde bat sakabanatzen denean, bere jendeak <b>hainbat norabidetan ihes egiten du</b> eta pankartak uzten ditu.</li>
<li>Matxinadaren sektoreetan <b>auzokideak balkoietara ateratzen dira</b>; poliziaren sarbideen ondoan <b>furgonetak</b> zain daude.</li></ul>
<h2>Benetako mapak</h2>
<ul><li>Inportatutako mapetan, kaletik urrun dagoen kartografiatu gabeko espazioa (orubeak, etxadi barruko patioak) <b>ezin da zeharkatu</b>. Mapa bakoitzean alda daiteke «patios» botoiarekin, <b>Seleccionar ciudad</b> atalean.</li>
<li>🔍 <b>Analizar cuellos de botella</b> (botila-lepoak aztertu): kale bakoitzean barrikada altu bat probatzen du eta gorriz eta horiz markatzen ditu aurkariari inguru luzeena eragingo lioketen lekuak. Mapa bat aztertzeko balio du jokatu aurretik (adibidez, Vitoria-Gasteizko kantoiak).</li></ul>
<h2>Misio berriak</h2>
<ul><li><b>Revuelta 4 · La noche</b> (gaua): 22:00etatik 02:00etara gutxienez bi sektorerekin.</li>
<li><b>Revuelta 5 · Romper el cerco</b> (setioa hautsi): manifestazioa kapsulatuta hasten da; hiru talde eraman behar dira topagunera.</li>
<li><b>Policía 4 · Desalojo</b> (hustuketa): barrikadekin gotortutako plaza bat berreskuratu.</li>
<li><b>Policía 5 · El puente</b> (zubia): matxinada ibaiaren beste ertzetik dator; ezin dio zure ertzeko sektore bati 20 segundoz eutsi.</li></ul>
<h2>Neure agertokiak</h2>
<p><b>Escenarios propios</b> atalean agertoki bat sortzen duzu hautatutako mapan eta <b>editorea</b> irekitzen da (jokoa geldirik geratzen da eta mapa osoa ikusten da). Tresnak: <b>Grupo</b> (taldea: aldea, mota eta pertsona kopurua), <b>Sector</b> (klik bakoitzak jabea aldatzen du), <b>Barrera</b> (edozein egitura; hesiak espaloitik espaloira egokitzen dira), <b>Objetivo</b> (matxinadak eutsi behar dion sektorea) eta <b>Borrar</b> (ezabatu; eskuineko klikarekin ere bai). Behean erabakitzen duzu zein aldearekin jokatzen den, zailtasuna, garaipen-baldintza, iraupena, hasierako ordua, euria eta baliabideak. <b>Probar</b> (probatu) botoiak berehala jokatzen du, <b>Guardar</b> (gorde) botoiak nabigatzailean uzten du eta <b>Archivo</b> (fitxategia) botoiak deskargatzen du partekatzeko; mapa inportatutako hiri bat bada, fitxategiak barruan darama.</p>
<h2>Proba-bankua</h2>
<p>AAk bere buruaren aurka jokatzen ditu eskatzen dituzun partidak modu librean, eta laburtzen du nork irabazten duen, hustuketak nola amaitzen diren, zenbat talde galtzen diren eta partida bakoitzak zenbat irauten duen. CSVra esporta daiteke. Horrekin doitu da hustuketa: orain aginduarekin batera Ezkutu-unitate bat eta Agente-unitate bat iristen dira, poliziak pisu handiagoa du hustutako sektorean, kanpoan berrelkartzen da sartu aurretik eta aukeratutako sektorea matxinadaren oinarria ez den baliotsuena da.</p>
<h2>Interfazearen hizkuntza</h2>
<p><b>Ajustes</b> atalean, «Idioma · Hizkuntza» aukeran, menuak, panelak, abisuak, aholkuak eta amaierako pantaila euskaraz jar daitezke. Itzulpen guztiak kodearen leku bakarrean daude (EU hiztegia), hiztun batek berrikusi ahal izateko; hiztegian ez dagoena gaztelaniaz geratzen da.</p>
<h2>Mikrokudeaketa gutxiago</h2>
<ul><li><b>Bidean biltzea:</b> edukiontzi, auto, kiosko edo hondakinen ondotik igarotzen den zure edozein taldek materiala biltzen du gelditu gabe («+2 MAT» agertzen da). Objektu bakoitzak kopuru mugatua ematen du; horrela bildutakoa ez da gero desmuntatzean lortzen.</li>
<li><b>Harrapakina:</b> sakabanatzen den talde batek materiala uzten du lurrean (kaxa horia) eta gainetik igarotzen denak biltzen du. Matxinadaren sektoreetan, jendea gertu dagoenean, auzokideek <b>babes-poltsak</b> jaisten dituzte (arrosak).</li>
<li><b>Eraikitzaileak beren kabuz:</b> geldirik badaude eta material gutxi baduzu, zure sektoreetako hiri-altzariak desmuntatzen dituzte berez.</li>
<li><b>Trebetasun automatikoa:</b> <b>Jarreran</b> edo eskuineko klik trebetasunaren botoian («AUTO» agertzen da). Taldeak komeni denean erabiltzen du: leloa sektore batean sartzean, kea talde handien aurka, horma bultzatzen dutenean…</li>
<li><b>Erretiratze automatikoa</b> (lehenetsita aktibatuta; talde bakoitzean <b>Jarreran</b> kentzen da): borrokan dagoen talde baten morala 25etik behera jaisten bada, berez erretiratzen da sektore propio batera berrelkartzeko, arretagabekeriaz sakabanatu beharrean.</li>
<li><b>Bilgunea</b> (Y edo taldeak gehitzeko zerrendako banderadun botoia): talde berriak berez joaten dira hara.</li>
<li><b>Iristean</b>, norabiderik markatu ez bada, taldea gertuen ikusten den aurkariari begira jartzen da.</li>
<li><b>Tab</b>: zure hurrengo taldera jauzi egiten du eta kamera zentratzen du.</li></ul>
<h2>Gordetzea</h2>
<p><b>Esc → Guardar</b> atalean hiru zirrikitu dituzu, eta partida fitxategi batera ere <b>esporta</b> dezakezu. Gainera, jokoak minuturo gordetzen du automatikoki.</p>
<h2>Berrikuntzak</h2>
<h3>Partidaren konplexutasuna</h3>
<p><b>Modo libre</b> atalean aukeratzen duzu zenbat sistema sartzen diren jokoan: <b>Básico</b> (oinarrizkoa: sektoreak, morala, formazioak eta barrikadak), <b>Estándar</b> (iritzi publikoa, faseak, protokoloa, gune beroak, eguraldia eta gertaerak gehitzen ditu) edo <b>Completo</b> (osoa: eraikinak, hiria, prentsa, behatzaileak, zelatariak eta jendetza ere bai). Hasiberria bazara, probatu oinarrizkoa.</p>
<h3>Gertatzen dena irakurri</h3>
<ul><li>Talde propio baten fitxak <b>morala zergatik igotzen edo jaisten den</b> erakusten du (adibidez, «−2,0/s inguratuta · +1,2/s babesean»).</li>
<li>Sagua <b>iritzi publikoaren</b> adierazlearen gainetik pasatzean, orain arte gehien mugitu duena ikusten duzu.</li>
<li>Abisuek lehentasuna dute: <b>kritikoak</b> gorriz keinuka ari dira eta gehiago irauten dute; sakatu daitezkeenek ◎ daramate; giro-abisuak zerrenda zabaltzean bakarrik agertzen dira. <b>Helburuak (O)</b> atalean azken 40 abisuen <b>erregistroa</b> dago (sakatu bat tokira joateko).</li></ul>
<h3>Eskola</h3>
<p><b>Kanpaina</b> atalean, bost ikasgai labur eta beti erabilgarri: alboak, barrikadak eta babesa, kapsulatzea, protokoloa eta iritzia, eta lokalak.</p>
<h3>Elementu berriak</h3>
<ul><li><b>Cuidados</b> (zaintza) da matxinadaren laguntza-unitatearen izen berria («Apoyo» baliabidearekin ez nahasteko).</li>
<li><b>Olla popular</b> (eltze herrikoia, matxinada, 25 material): inguruko taldeen neke asko kentzen du eta pixka bat sendatzen ditu; 0,08 material gastatzen ditu segundoko eta, materialik gabe, itzali egiten da.</li>
<li><b>Información</b> (informazioa, polizia, 2. alertatik aurrera): borrokatzen ez duten eta urrutira ikusten duten agente zibilak. <i>Identificar</i> trebetasunak matxinada erakusten du erradio zabalean 15 segundoz eta urtutako taldeak 30 s atzeratzen ditu. Matxinadak gertutik harrapatzen baditu, iritzia poliziaren aurka jartzen da.</li>
<li><b>Giza eskubideen behatzaileak</b> (OBS): poliziari jarraitzen diote; ikusten dituzten gehiegikeriek % 50 gehiago pisatzen dute iritzian. Gertu badaude, sakabanatzeko abisua 40 segundoan betetzen da (bitartekaritza).</li>
<li><b>Bizitza kalean:</b> autoak eta oinezkoak. Autoak desagertu egiten dira trafikoa mozten denean eta jendeak ihes egiten du liskarretatik (apaingarria bakarrik).</li>
<li><b>Eguneko gertaerak:</b> <i>itzalaldia</i> (gau itxia 90 s, farolarik gabe), <i>futbol partida</i> (jende gehiago kalean, polizia-aurrekontu gutxiago), eta bi gune bero berri: <i>bisita ofiziala</i> eta <i>udal osoko bilkura</i> (eraikin instituzionalaren aurrean).</li></ul>
<h3>AA</h3>
<p>Orain egoeraren arabera aldatzen du formazioa (lerroa ezkutuekin, ziria hausteko, sakabanatua harrien azpian), aurrez aurre trabatuta dagoena <b>inguratzen</b> du, talde handiegiak zatitzen ditu, talde bat zalantzan dagoenean urtu egiten da eta edukiontziak bultzatzen ditu kaleak buxatzeko. Matxinada AAk eramaten duenean, izaera duen <b>asanblada</b> batek deitzen du: <i>baketsua</i>, <i>borrokalaria</i> edo <i>okupa</i> (hastean jakinarazten zaizu).</p>
<h3>Modu gehiago</h3>
<ul><li><b>Campaña de ciudad</b> (hiri-kanpaina): zazpi auzo zenbait egunetan zehar. Zure auzo baten ondoko auzo bat jokatzen duzu; iritzia, materialaren zati bat eta bi beterano arte hurrengo egunera pasatzen dira, eta aurkaria egunero indartsuago dator. 5 auzo kontrolatzen dituenak irabazten du.</li>
<li><b>Eguneko erronka:</b> partida azkar bera mundu guztiarentzat egun bakoitzean.</li>
<li><b>Biziraupena:</b> kanpaldi amaigabea; gauero polizia gehiago dator. Eutsitako gauak zenbatzen ditu.</li>
<li><b>Ikuslea:</b> AA bere buruaren aurka, dena ikusiz, ×1, ×2 edo ×4 abiadurarekin (T).</li>
<li><b>Errepikapen zehatzak:</b> partida bakoitza bere kabuz grabatzen da (konfigurazioa eta zure aginduak). Amaitzean ikus dezakezu, eta <b>Más modos</b> atalean azkena ikusi, deskargatu edo fitxategi bat ireki.</li></ul>
<h3>Aukerak</h3>
<ul><li><b>Interfazearen tamaina</b> (% 80tik % 150era), <b>daltonismo modua</b> (morala urdinez, horiz eta laranjaz; abisuak ikurrekin) eta <b>bolumen bereiziak</b> efektuetarako, girorako eta interfazerako.</li>
<li><b>Ukipen-kontrolak:</b> ukitu hautatzeko, ukitu luzea puntu horretan agindua emateko, arrastatu hainbat hautatzeko eta bi hatz mugitzeko eta zooma egiteko. Ukipen-barrak «+ Selección», «Todos», «Centrar» eta «Toque = orden» gehitzen ditu.</li></ul>
<h2>Benetako kaletik hurbilago</h2>
<h3>Eskala: ehunka eta milaka pertsona</h3>
<ul><li>Manifestari-talde batek <b>250 pertsona</b> arte bil ditzake (hasierako martxak 200 ditu eta 400 arte onartzen ditu). Aurrekoak bakarrik (26 inguru) simulatzen dira banan-banan; gainerakoa <b>jendetza</b> da: taldearen atzean marrazten da, sektoreak, gune beroak eta ateak kontrolatzeko balio du, eta lehen lerroan norbait erortzen denean aurrera pasatzen da. Jendetzaren gaineko «+N» zenbakia atzetik doan jendea da.</li>
<li>Pertsonaien muga lehenetsia <b>1.200</b> da (2.400 «multitud grande» aukeran), eta alde bakoitzak hiru aldiz gehiago izan ditzake kalean jendetza kontuan hartuta.</li>
<li>Koordinazioa antolaketarekin hazten da: irekitako lokal bakoitzak eta bozgorailudun asanblada bakoitzak talde bat gehiago ematen dute (24 arte). Poliziak aginte gehiago lortzen ditu alerta-mailarekin eta protestaren tamainarekin.</li></ul>
<h3>Jendea bere kabuz dator</h3>
<ul><li>Modu librean (konplexutasun osoarekin), partida azkarrean eta biziraupenean, jendea auzoko sarbideetatik (▸ kartela) eta metro-geltokietatik (M kartela) <b>iristen da</b>: gehiago puntako orduan, garraioarekin, egunez eta iritzia alde dagoenean; gutxiago euriarekin, gauez, sakabanatzeko abisuaren ondoren edo polizia kargatzen ari denean. Hurbilen dagoen manifestari-taldearekin batzen da.</li>
<li>Inguruan talderik ez badago, zain geratzen da («N esperando»). Nahikoa biltzen direnean eta koordinazio librea dagoenean, <b>berezko talde</b> bat sortzen da. Inor ez bada haiekin biltzen, azkenean alde egiten dute.</li>
<li><b>Convocar</b> (deitu; Asanbladaren orrian): jendea puntu batera deitzen duzu 2 minutuz (30 babes, 150 segundoan behin). Askoz jende gehiago iristen da eta hara joaten da. Poliziak sare sozialen bidez jakiten du.</li>
<li><b>Polizia:</b> unitateak komisaria batetik ateratzen dira eta <b>12 eta 30 segundo artean</b> behar dute iristeko («~20s» ikusiko duzu, kalkulu bat). Hainbat eska daitezke aldi berean. Protesta zenbat eta handiagoa, orduan eta indar gehiago iristen da. Txanda-ordu batzuen ondoren, unitate bat nekatu egiten da eta ez da suspertzen Logistikak <i>Relevo</i> trebetasunarekin txandakatu arte.</li></ul>
<h3>Agindu baino gehiago, eragin</h3>
<ul><li><b>Agindurik gabeko</b> manifestari-talde bat gertatzen denera hurbiltzen da: gune bero batera, deialdi batera, kameretara edo liskar batera. Sektore propio baten bihotzean, edo <b>Mantener (H)</b> aginduarekin, geldirik geratzen da.</li>
<li>Morala 45etik behera dagoenean, jendetzak <b>kargatzeari uko egin</b> diezaioke: borrokatzeko agindua erasorik gabe aurrera egitean geratzen da.</li>
<li><b>Sentada</b> (eserialdia; manifestariak eta Animazioa, N tekla matxinadan): jendea eseri egiten da. Ez du jotzen, askoz gutxiago bultzatzen dute, % 40 gehiago balio du sektorerako eta morala irabazten du. Haren aurka kargatzeak asko pisatzen du iritzi publikoan. Mugitzeko edozein aginduk altxatzen du.</li></ul>
<h3>Informazio inperfektua</h3>
<ul><li>Helburuetan zenbat jende dagoen kalean ikusiko duzu: zure kalkulua, antolatzaileena (beti gehiago) eta poliziarena (beti gutxiago).</li>
<li>Minutu eta erdian behin, gutxi gorabehera, abisu bat iristen da <b>sare sozialetatik</b> (matxinada) edo <b>irratitik</b> (polizia). Faltsua izan daiteke: «sin confirmar» marka darama.</li></ul>
<h3>Ondorioak</h3>
<ul><li>Erori eta altxatzen ez dena <b>ospitalean</b> amaitzen da: amaieran eta azalean zenbatzen da, eta hamar zauritu bakoitzeko iritzia mugitzen da (matxinadaren zaurituek bere alde makurtzen dute; agente zaurituek, aurka).</li>
<li><b>Hiri-kanpainan</b>, atxilotuak epaitegira pasatzen dira: hurrengo egunean babesa kostatzen dute lege-gastuetan, nahiz eta elkartasunak iritzia pixka bat mugitzen duen. Zauritu propio askok talde beterano bat itzultzea eragozten dute, eta agente zauritu askok polizia ahultzen dute. Egunkariak egun bakoitzeko titularra jasotzen du.</li></ul>
<h3>Jendetzak kalea betetzen du</h3>
<ul><li>Jendetza ez da marrazki bat bakarrik: taldearen atzean zerrenda bat hartzen du, <b>kale estuetan estutu eta luzatu egiten dena</b>. Jendetza handi batek astiroago egiten du aurrera kalea zenbat eta estuagoa izan.</li>
<li>Jendetzan sartzen den aurkaria <b>moteldu eta kanpora bultzatzen da</b> (Unitate mugikorraren kargak hobeto sartzen dira). Asko sartzen badira, jendea estutu egiten da eta morala galtzen du («estututa»).</li></ul>
<h3>Pantaila garbiagoa</h3>
<p>Pankartak eta leloak lekua badute bakarrik marrazten dira, testu bera errepikatu gabe eta inoiz ez talde baten etiketaren gainean. Kamera oso urrun dagoenean ez dira marrazten.</p>
<h3>Matxinadaren AAk irabazitakoa zaintzen du</h3>
<p>Bere sektore bat hutsik geratzen denean, jendetzaren zati bat bereizi eta <b>defendatzen</b> uzten du, hurrengoaren bila doan bitartean bertan behera utzi ordez.</p>
<h3>Kanpaina</h3>
<p>«Primera concentración», «La marea se extiende» eta «La jornada»-ren lehen hiru misioetan ere jendea iristen da sarbideetatik eta metrotik, eta dei dezakezu.</p>
<h3>Polizia jendetzaren aurrean</h3>
<ul><li><b>Lerroan aurrera</b> (Hedapen orrian, hainbat talderekin): kordoian jartzen dira eta batera egiten dute aurrera, motelenaren erritmoan, frontea hautsi gabe.</li>
<li><b>Sarbide itxiak:</b> sarbide (▸) edo metro-geltoki (M) baten aurrean geldirik dagoen unitate batek jendea handik sartzea eragozten du (kartela ezabatuta agertzen da). Jende gutxiago iristen da, baina iritzi publikoa pixkanaka matxinadaren alde makurtzen da.</li>
<li><b>Beste komisaria bateko indargarriak</b> (Buruzagitza orrian): 90 aurrekontu, 4 minutuan behin. Hiru agente-unitate iristen dira 45 segundo ingurutan, eta 5 minutuz ez dute aginterik hartzen. Matxinadak jakiten du.</li></ul>
<h3>Eguna irakurri</h3>
<ul><li><b>Helburuak</b> panelaren goian jende-etorreraren grafikoa dago: lerroa kalean dagoen jendea da, eta barrak, 10 segundoro zenbat iristen den (berdea) eta zenbat joaten den (gorria), egungo erritmoarekin.</li>
<li>Zurrumurru bakoitzetik 25 segundora iristen da baieztapena: «confirmado» edo «era falso».</li></ul>
<h3>Errendimendua</h3>
<p>FPSak jaisten badira, jokoak automatikoki jendetza eta apaingarri gutxiago marrazten ditu. Hala ere motel badoa, aktibatu «Reducir efectos» edo erabili 600 pertsonaiako muga.</p>
<h2>Presio politikoa eta aldarrikapena</h2>
<p>Egun bakoitzak <b>aldarrikapen</b> zehatz bat du (etxegabetzeak geldiaraztea, anbulatorioa ez ixtea…). Goian bi zenbaki daude: <b>presio politikoa</b> (arrosa) eta <b>normaltasuna</b> (urdina). Pasatu sagua gainetik minutuko zenbat igotzen diren eta zergatik ikusteko.</p>
<ul><li>Presioa igotzen da kalean jende asko dagoenean, sektoreak eta erakundeak hartuta daudenean, eserialdiekin, lokal irekiekin eta iritzi publikoa alde dagoenean. Jende gutxi geratzen bada, jaisten da.</li>
<li>Normaltasuna igotzen da poliziaren sektoreekin, kalean jende gutxi dagoenean eta iritzia kontra dagoenean.</li>
<li>Prentsaren aurrean gertatzen denak bata edo bestea bultzatzen du.</li>
<li><b>Presio politikoa</b> garaipen-baldintzarekin (modu librean, partida azkarrean eta hiriko kanpainan lehenetsia): presioa 100era iristean, <b>emakida</b>; normaltasuna 100era iristean, <b>protesta desmobilizatzen da</b> (hiria matxinadaren alde badago, <b>garaipen pirrikoa</b>). Denbora amaitzen bada: <b>erdizkako negoziazioa</b> presio gehiago badago, edo <b>akordiorik ez</b>.</li></ul>
<h2>Botoiak</h2>
<p><b>Aginduen txartelak</b> (behean ezkerrean) beti ordena bera du. Lehen errenkada, mugitzea: Mugitu · Eraso · Eutsi · Gelditu · Berrelkartu. Bigarrena, jendea: Formazioa edo Proposatu · Jarrera edo Eutsi · Zatitu · Urtu edo Atxiloketak · Eserialdia. Hirugarrena, berezia: trebetasunak · Eraiki · Hedapena. Hautatutakoarekin zerbait ezin bada egin, botoia grisez agertzen da eta sakatzean zergatik esaten dizu. Ertzeko letra horia bere tekla da.</p>
<p>Eskuinean aldearen barra dago (<b>Batzarra</b> edo <b>Buruzagitza</b>), beti ikusgai: Deitu edo Indargarriak (<b>K</b> tekla), Bilgunea, Dronea, Desegiteko abisua eta Batu. Manifestariak hautatuta, Formazioaren eta Jarreraren teklek (V eta P) martxa eta eustea proposatzen diote batzarrari. Ikonoak bakarrik nahi badituzu, Ezarpenetan botoietako testua ken dezakezu.</p>
<h2>Aldarrikapen bakoitza desberdin jokatzen da</h2>
<ul><li><b>Etxegabetzeak:</b> bi sektorek atari mehatxatu bat dute (PORTAL errotulua). Matxinadak kontrolatzen duen bakoitzak presioa batzen du; poliziarenak badira, normaltasuna. Egunaren erdian <b>epaitegiko batzordea</b> iristen da: poliziak atari hori 2 minututan kontrolatzen badu, etxegabetzea egiten da.</li>
<li><b>Anbulatorioa:</b> matxinadaren zauritu bakoitzak hiria haserretzen du eta presioa batzen du. Egunaren erdian, osasun-langileak txabusinekin irteten dira.</li>
<li><b>Gaztetxea:</b> gaztetxe irekiak presioa batzen du; poliziak husten badu, presioa bat-batean jaisten da. Koadrila bat etor daiteke tapiatzera.</li>
<li><b>Txartela:</b> metro-geltokietan manifestariak jartzeak presioa batzen du, baina auzokideak nekatu egiten dira. Autobus-gidariek elkartasunez geldialdia egin dezakete.</li>
<li><b>Hirigintza-plana:</b> osoko bilkuraren egoitzak (PLENO errotulua) kontrolatzen duenaren alde bultzatzen du. Egunaren erdian ezohiko osoko bilkura dago.</li></ul>
<h2>Dilemak</h2>
<p>Minutu gutxiro alde bati pantailaren goiko koadro batean aukeratzea tokatzen zaio. <b>Polizia:</b> sindikatuak txandak eskatzen ditu, goi-buruak esku gogorra eskatzen du, agente baten bideo birala. <b>Matxinada:</b> kaputxadunek erakusleihoak apurtu nahi dituzte, Udalak bilera eskaintzen du desdeitzen bada. <b>Biak:</b> zinegotzi bat bitartekari izateko eskaintzen da; biek onartzen badute, gutxieneko akordioa dago. 30 segundo dituzu; aukeratzen ez baduzu, aukera zuhurra geratzen da (ertz etena duena).</p>
<h2>Grabatzen duten auzokideak</h2>
<p>Leiho batzuetan norbait mugikorrarekin grabatzen ari da (distira zuria). Aurrean gertatzen denak % 40 gehiago balio du iritzi publikoan.</p>
<h2>Hiriko kanpaina: erabakiak eta pertsonaiak</h2>
<p>Egun batetik bestera bi erabaki hartu behar dira (fidantzak ordaindu edo materiala erosi, Udalaren bilerara joan edo plantoia, aparteko orduak, prentsaurrekoa…). Aukeratzen duzunak hurrengo eguneko hasiera aldatzen du. Pertsonaiek ezaugarriak irabazten dituzte: erori gabe irabazten duen bozeramailea <b>karismatikoa</b> bihurtzen da, eskandalu bat harrapatzen duen argazkilaria <b>saritua</b>, atxilotu asko ateratzen dituen abokatua <b>gupidagabea</b>, eta komisarioa <b>dominaduna</b> edo <b>zalantzan</b> gera daiteke. Partida eta kanpaina bakoitzaren amaieran epilogoa dago: zer gertatu zen gero.</p>
<h2>Instalatu eta iruzkindu</h2>
<p>Argitaratutako orrian, nabigatzaileak <b>Aplikazioa instalatu</b> eskaintzen du (mugikorrean, «Hasierako pantailan gehitu»); ondoren jokoak konexiorik gabe ere funtzionatzen du. Partida bat amaitzean, <b>Dejar un comentario</b> botoiak partidaren laburpena kopiatzen du eta iruzkinen inprimakia irekitzen du: itsatsi eta kontaiguzu zer iruditu zaizun.</p>
<h2>Errepikapenak esteka batekin partekatu</h2>
<p>Sortutako mapako partida bat amaitzean, <b>Copiar enlace de la repetición</b> botoiak (amaierako pantailan edo Más modos → Repeticiones atalean) partida osoa konprimituta duen helbide bat kopiatzen du. Irekitzen duenak errepikapena ikusten du bere nabigatzailean, zerbitzaririk gabe. Benetako mapetako partidak ez dira esteka batean sartzen: horietarako «Descargar» dago.</p>
<h2>Une nabarmenak eta musika</h2>
<p>Une garrantzitsuetan (lehen talka, bozeramailearen atxiloketa, baiezkoa ematen duen batzar handi bat, puntako ordua, husteko agindu bat, banan-banan kendutako lehen eserialdia) jokoa une batez moteltzen da, kamera hurbiltzen du eta iragartzen du. Musika geruzaka sortzen da: pultsu baxu bat tentsioarekin, baxu bat giroa berotzen denean eta hariak klimaxean. Biak Ezarpenetan desaktibatu daitezke.</p>
<h2>Linean: etenak eta desinkronizazioak</h2>
<p>Bi partidak bereizten badira, partida sortu duenak egoera osoa bidaltzen du eta biek berdin jarraitzen dute handik aurrera. Konexioa eteten bada, partida pausan geratzen da: sortu duenak <b>Crear código</b> sakatzen du, aurkariak itsatsi eta erantzuten du, eta zegoen lekutik jarraitzen da.</p>
<h2>Eguneko gertaerak</h2>
<p>«Zuzendari» batek partidaren erritmoa zaintzen du. Geldo geratzen bada, zerbait gertatzen da: bat-bateko kontzertua, partida telebistan, polizia atzeratzen duen auto-ilara, kazerolada, merkatarien protesta edo bideo birala. Gehiegi berotzen bada, ogitartekoaren atsedenaldia dator. Denboraren % 70 inguruan <b>puntako ordua</b> iristen da. Gertaerek pixka bat laguntzen diote atzetik doanari.</p>
<h2>Kargatu aurretik</h2>
<p>Agenteek ez dute beren kabuz <b>eserialdi</b> bat jotzen: haren aurka kargatzeko talde horri erasotzeko agindua eman behar da (eskuineko klika haren gainean), eta kurtsoreak abisatzen du zer kostatzen duen. Aukera <b>banan-banan kentzea</b> da: desegiteko abisua beteta, eserialdiari itsatsitako unitate batek, borrokatu gabe, jendea banan-banan eramaten du. Motela da eta iritzi pixka bat kostatzen du.</p><p>Eraso bat apuntatzean, kurtsoreak gorriz abisatzen du zer kostatuko den: prentsa aurrean, argazkilaria gertu, eserialdi bat, Ordezkaritzaren jarraibidea edo desegiteko abisua bete gabe kargatzea. Poliziaren AAk ere kontuan hartzen du: kargatu ordez eusten du garestia denean.</p>
<h2>Batzarra</h2>
<p>Kaleko jendeari ez zaio agintzen: proposatu egiten zaio. Manifestariak bakarrik hautatuta, txartelak <b>Proponer marcha</b> (klik helmugan) eta <b>Proponer resistir</b> erakusten ditu Formazioaren eta Jarreraren ordez (teklekin jarraitzen dute). Talde bakoitzak erabakitzen du: <b>BAI</b>, <b>ERDIA</b> (taldea zatitu eta erdia bakarrik doa) edo <b>EZ</b>. Moralak, kohesioak eta bozeramailea taldean izateak laguntzen dute; laguntzaile soil askok eta polizia gertu egoteak kentzen dute. Onartzen badute, adorez irteten dira eta minutu batez azkar betetzen dituzte aginduak.</p>
<h2>Pertsonaiak</h2>
<ul><li><b>Bozeramailea</b> (★ horia manifestari baten gainean): atxilotzen badute edo ospitalean amaitzen badu, matxinadak morala galtzen du, aginduak motelago doaz eta batzarrak gutxiago onartzen du. Bi minutu eta erdira beste bat aukeratzen da.</li>
<li><b>Argazkilaria</b>: prentsako kameretako batek izena du. Poliziak bere ondoan kargatzen badu, eskandalua: iritzia matxinadaren alde. Azaleko argazkia sinatzen du.</li>
<li><b>Abokatua</b>: minutu eta erdiro atxilotu bat ateratzen du komisariatik. Hiriko kanpainan lege-gastuak murrizten ditu.</li>
<li><b>Komisarioa</b>: polizia-buruak izena du; Gobernuaren Ordezkaritzak jarraibideak ematen dizkio. Hiriko kanpainan pertsonaiek egun batetik bestera jarraitzen dute.</li></ul>
<h2>Gobernuaren Ordezkaritza</h2>
<p>Poliziari jarraibideak iristen zaizkio: 90 segundoz ez kargatzea, Ordezkaritzaren aurrean elkarretaratzerik ez egotea, kale bat garbitzea edo prentsaren ondoan kargarik ez. Betetzen badira, +50 aurrekontu eta normaltasunak aurrera egiten du; bestela, komisarioa desautorizatzen du: −30 aurrekontu, moral gutxiago eta presio pixka bat matxinadarentzat.</p>
<h2>Kendu dena</h2>
<ul><li>Sarbideetatik jendea iristen den lekuetan ez dira <b>manifestariak erosten</b>: jendea berez iristen da edo Convocar-ekin deitzen duzu. Ez dira auzokide solteak batzen sektore propioetan: orain sektoreak izateak jende gehiago ekartzen du.</li>
<li>Deialdi eta indargarri automatikoen gertaerak desagertzen dira jende-etorrera eta eskatutako indargarriak dauden lekuetan; gune beroak 5 minuturo ateratzen dira; abisu errepikatu gutxiago.</li>
<li>Zelatarien abisuak <b>fidagarri</b> gisa markatzen dira eta sareetako zurrumurruek ez dituzte zapaltzen.</li>
<li><b>Neure agertokiak</b> eta <b>Proba-bankua</b> <b>Laborategia</b>n daude batera, menu nagusian.</li></ul>
<h2>Eskola 6 eta 7</h2>
<p><b>Kalea</b> (matxinada): deitu, batzarrak onartzea eta jende askorekin eserialdia. <b>Gobernuaren Ordezkaritza</b> (polizia): bi jarraibide bete bi aldiz desautorizatu gabe.</p>
<h2>Errepikapenak eta ikuslea</h2>
<ul><li>Amaierako pantailan, aukeratu une bat denbora-lerroan eta sakatu <b>Ver en la repetición</b>: errepikapena irekitzen da eta une horretaraino aurreratzen du.</li>
<li><b>Zuzendari-kamera</b>: ikusle moduan eta errepikapenetan kamera bera doa interesgarrienera. Kamera ukitzen baduzu, 6 segundoz aldentzen da. Ezarpenetan desaktibatzen da.</li></ul>
<h2>Soinua</h2>
<p>Leloez eta danborrez gain, pantailan duzun jendetzaren murmurioa eta tentsioarekin hazten den akorde baxu bat entzuten dira.</p>
<h2>Mugikorra</h2>
<p>Pantaila txikietan ukimen-botoiak, aginduen txartela, aholkuak eta minimapa berrantolatzen dira elkar ez estaltzeko.</p>
<h2>Linean 1 baten aurka (beta)</h2>
<p><b>Más modos → En línea 1 contra 1</b> atalean. Partida sortzen duenak aldea aukeratu eta kode bat lortzen du; aurkariari pasatzen dio, honek <b>Responder</b> sakatu eta bere kodea itzultzen du; itsatsi eta <b>Conectar</b> sakatzean partida hasten da. Konexioa zuzena da nabigatzaileen artean, joko-zerbitzaririk gabe. Aginduak bi ekipoetan aldi berean exekutatzen dira atzerapen txiki batekin. Batek pausatzen badu, partida biontzat gelditzen da. Enpresa-sare batzuek konexio mota hau blokeatzen dute.</p>`
};
// glosario: una entrada por concepto; F1 con el ratón encima de algo abre la suya
const CODEX = {
  presion: { es: ['Presión política', 'Lo que la revuelta necesita: a 100, el gobierno cede la <b>reivindicación</b>. Sube con mucha gente en la calle, sectores e instituciones tomadas, sentadas, locales abiertos y la opinión a favor. Baja si queda poca gente.'], eu: ['Presio politikoa', 'Matxinadak behar duena: 100era iristean, gobernuak <b>aldarrikapenari</b> amore ematen dio. Igotzen da kalean jende asko dagoenean, sektoreak eta erakundeak hartuta, eserialdiekin, lokal irekiekin eta iritzia alde dagoenean. Jende gutxi geratzen bada, jaisten da.'], see: ['normalidad', 'reivindicacion', 'opinion'] },
  normalidad: { es: ['Normalidad', 'Lo que la policía necesita: a 100, la protesta se desmoviliza. Sube con los sectores de la policía, con poca gente en la calle, con la opinión en contra y cumpliendo las directrices de la Delegación. Con el tiempo la protesta se cansa y la normalidad sube sola un poco.'], eu: ['Normaltasuna', 'Poliziak behar duena: 100era iristean, protesta desmobilizatzen da. Igotzen da poliziaren sektoreekin, kalean jende gutxi dagoenean, iritzia kontra dagoenean eta Ordezkaritzaren jarraibideak betetzean. Denborarekin protesta nekatu egiten da.'], see: ['presion', 'delegacion'] },
  reivindicacion: { es: ['Reivindicación', 'Cada jornada pide algo concreto y se juega distinto:<br><b>Desahucios:</b> dos portales (rótulo PORTAL) que defender.<br><b>Ambulatorio:</b> cada herido de la revuelta indigna y suma presión.<br><b>Gaztetxe:</b> abierto suma presión; si lo desalojan, cae de golpe.<br><b>Billete:</b> plantarse en las paradas de metro presiona, pero cansa a los vecinos.<br><b>Plan urbanístico:</b> la sede del pleno (rótulo PLENO) empuja hacia quien la controle.<br>Cada una tiene además un suceso propio a mitad de jornada. Si la presión llega a 100, el gobierno cede; al acabar el tiempo, negociación a medias o sin acuerdo.'], eu: ['Aldarrikapena', 'Egun bakoitzak gauza zehatz bat eskatzen du eta desberdin jokatzen da:<br><b>Etxegabetzeak:</b> defendatu beharreko bi atari (PORTAL errotulua).<br><b>Anbulatorioa:</b> matxinadaren zauritu bakoitzak haserrea eta presioa dakar.<br><b>Gaztetxea:</b> irekita presioa batzen du; husten badute, bat-batean jaisten da.<br><b>Txartela:</b> metro-geltokietan geratzeak presioa egiten du, baina auzokideak nekatzen ditu.<br><b>Hirigintza-plana:</b> osoko bilkuraren egoitzak (PLENO errotulua) kontrolatzen duenaren alde bultzatzen du.<br>Bakoitzak bere gertaera du egunaren erdian.'], see: ['presion', 'pulso'] },
  dilemas: { es: ['Dilemas', 'Cada pocos minutos un bando tiene que elegir: el sindicato policial pide relevos, el jefe superior pide mano dura, circula un vídeo viral de un agente, unos encapuchados quieren romper escaparates, el Ayuntamiento ofrece una reunión si se desconvoca… o un concejal se ofrece a mediar entre los dos. Tienes 30 segundos; si no eliges, se queda la opción prudente. La IA elige según su carácter.'], eu: ['Dilemak', 'Minutu gutxiro alde batek aukeratu behar du: polizia-sindikatuak txandak eskatzen ditu, goi-buruak esku gogorra, agente baten bideo birala, kaputxadunek erakusleihoak apurtu nahi dituzte, Udalak bilera eskaintzen du desdeitzen bada… edo zinegotzi bat bitartekari izateko eskaintzen da. 30 segundo dituzu; aukeratzen ez baduzu, aukera zuhurra geratzen da.'], see: ['presion'] },
  balcon: { es: ['Vecinos que graban', 'Ventanas con alguien grabando con el móvil (destello blanco). Lo que pasa delante pesa un 40 % más en la opinión pública, como una prensa pequeña.'], eu: ['Grabatzen duten auzokideak', 'Mugikorrarekin grabatzen ari den norbait duten leihoak (distira zuria). Aurrean gertatzen denak % 40 gehiago balio du iritzi publikoan.'], see: ['prensa', 'opinion'] },
  pulso: { es: ['Sucesos de la jornada', 'Un «director» vigila el ritmo: si la jornada se queda plana, pasa algo (un concierto, un partido en la tele, un atasco, una cacerolada, comerciantes que protestan, un vídeo viral); si se desmadra, llega un respiro. Hacia el 70 % del tiempo, la hora punta lo decide todo. Los sucesos ayudan un poco a quien va por detrás.'], eu: ['Eguneko gertaerak', '«Zuzendari» batek erritmoa zaintzen du: eguna geldo badago, zerbait gertatzen da; gehiegi berotzen bada, arnasaldi bat dator. Denboraren % 70 inguruan, puntako orduak dena erabakitzen du. Gertaerek pixka bat laguntzen diote atzetik doanari.'], see: ['reivindicacion'] },
  consecuencias: { es: ['Antes de cargar', 'Al apuntar un ataque, el cursor avisa en rojo de lo que va a costar: prensa delante (la opinión pesa el doble), la fotógrafa cerca (escándalo), una sentada, la directriz de la Delegación o cargar sin el aviso de disolución cumplido. A la revuelta le avisa si golpea primero en la concentración.'], eu: ['Kargatu aurretik', 'Eraso bat apuntatzean, kurtsoreak gorriz abisatzen du zer kostatuko den: prentsa aurrean, argazkilaria gertu, eserialdi bat, Ordezkaritzaren jarraibidea edo desegiteko abisua bete gabe kargatzea.'], see: ['opinion', 'delegacion', 'protocolo'] },
  opinion: { es: ['Opinión pública', 'De 0 (con la policía) a 100 (con la revuelta). Cargar contra gente pacífica, golpear ante la prensa o detener a la portavoz la sube; los destrozos y golpear primero la bajan. Lo que la mueve a favor de la revuelta suma presión; lo que la mueve en contra, normalidad.'], eu: ['Iritzi publikoa', '0tik (poliziaren alde) 100era (matxinadaren alde). Jende baketsuaren aurka kargatzeak, prentsaren aurrean jotzeak edo bozeramailea atxilotzeak igotzen dute; suntsipenek eta lehenik jotzeak jaisten dute.'], see: ['presion', 'prensa'] },
  asamblea: { es: ['Asamblea', 'A la gente de la calle no se le ordena: se le propone. Con manifestantes seleccionados, «Proponer marcha» o «Proponer resistir». Cada grupo vota: <b>sí</b>, <b>mitad</b> (se parte y va una mitad) o <b>no</b>. Ayudan la moral, la cohesión y la portavoz; restan mucha gente que solo acompaña y la policía cerca. Si aceptan, obedecen rápido durante un minuto.'], eu: ['Batzarra', 'Kaleko jendeari ez zaio agintzen: proposatu egiten zaio. Talde bakoitzak bozkatzen du: <b>bai</b>, <b>erdia</b> edo <b>ez</b>. Moralak, kohesioak eta bozeramaileak laguntzen dute; polizia gertu egoteak kentzen du.'], see: ['portavoz', 'moral'] },
  portavoz: { es: ['Portavoz', 'La ★ amarilla sobre un manifestante. Con ella en el grupo, la asamblea acepta más. Si la detienen o acaba en el hospital, la revuelta pierde moral y las órdenes tardan más, hasta que se elige otra (unos dos minutos y medio). Mantenla lejos de las cargas.'], eu: ['Bozeramailea', 'Manifestari baten gaineko ★ horia. Taldean dagoela, batzarrak gehiago onartzen du. Atxilotzen badute, matxinadak morala galtzen du eta aginduak motelago doaz, beste bat aukeratu arte.'], see: ['asamblea'] },
  prensa: { es: ['Prensa y fotógrafa', 'Las cámaras de prensa duplican lo que pasa a su lado en la opinión. Una de ellas es la fotógrafa con nombre: si la policía carga a su lado, escándalo. Firma la foto de la portada.'], eu: ['Prentsa eta argazkilaria', 'Prentsako kamerek bikoiztu egiten dute ondoan gertatzen dena iritzian. Horietako bat izena duen argazkilaria da: poliziak bere ondoan kargatzen badu, eskandalua.'], see: ['opinion'] },
  abogada: { es: ['Abogada', 'Saca a un detenido de comisaría cada minuto y medio. En la campaña de ciudad rebaja los gastos legales.'], eu: ['Abokatua', 'Minutu eta erdiro atxilotu bat ateratzen du komisariatik. Hiriko kanpainan lege-gastuak murrizten ditu.'], see: ['detenciones'] },
  delegacion: { es: ['Delegación del Gobierno', 'Manda directrices a la policía: no cargar un rato, que no haya concentración ante su sede, despejar una calle o evitar cargas ante la prensa. Cumplirlas: +50 de presupuesto y normalidad. Saltárselas: −30, menos moral y presión para la revuelta.'], eu: ['Gobernuaren Ordezkaritza', 'Poliziari jarraibideak bidaltzen dizkio. Betetzean: +50 aurrekontu eta normaltasuna. Ez betetzean: −30, moral gutxiago eta presioa matxinadarentzat.'], see: ['normalidad'] },
  llegada: { es: ['Llegada de gente', 'La gente no se compra: llega sola por los accesos (▸) y las paradas de metro (M), más en hora punta, con la opinión a favor y con más sectores tuyos. Se une al grupo de manifestantes más cercano o forma uno espontáneo. La policía puede cortar accesos poniéndose delante.'], eu: ['Jendearen etorrera', 'Jendea ez da erosten: berez iristen da sarbideetatik (▸) eta metro-geltokietatik (M). Gertuen dagoen manifestari-taldeari batzen zaio edo talde berezko bat sortzen du.'], see: ['convocar', 'masa'] },
  convocar: { es: ['Convocar', 'En la barra de la Asamblea (a la derecha) o con la tecla K: llamas a la gente a un punto durante dos minutos. Llega más deprisa y va directa allí. Cuesta apoyo y la policía se entera.'], eu: ['Deitu', 'Batzarraren barran (eskuinean) edo K teklarekin: jendea puntu batera deitzen duzu bi minutuz. Azkarrago iristen da eta zuzenean hara doa. Babesa kostatzen du eta polizia jakinaren gainean jartzen da.'], see: ['llegada'] },
  masa: { es: ['Masa', 'Solo una parte de la gente de un grupo se simula una a una; el resto es la masa que ocupa la calle detrás. Una masa grande avanza más despacio en calles estrechas y frena a quien se mete dentro.'], eu: ['Jendetza', 'Taldeko jendearen zati bat bakarrik simulatzen da banan-banan; gainerakoa atzean kalea betetzen duen jendetza da.'], see: ['llegada'] },
  sentada: { es: ['Sentada', 'La gente se sienta: no golpea, la empujan mucho menos, cuenta más para el sector y sube la presión. Cargar contra una sentada sale muy caro en opinión.'], eu: ['Eserialdia', 'Jendea esertzen da: ez du jotzen, askoz gutxiago bultzatzen dute, sektorearentzat gehiago balio du eta presioa igotzen du.'], see: ['presion', 'opinion'] },
  moral: { es: ['Moral y cohesión', 'La moral (barra verde) decide si un grupo aguanta, vacila o se dispersa. La cohesión (barra azul), lo bien que se mantiene junto y lo rápido que corren las órdenes. Encima del grupo se ve qué las mueve.'], eu: ['Morala eta kohesioa', 'Moralak erabakitzen du talde batek eusten dion, zalantzan dagoen edo sakabanatzen den. Kohesioak, zenbat irauten duen elkarrekin eta aginduak zein azkar doazen.'], see: ['asamblea'] },
  sectores: { es: ['Sectores', 'El mapa está dividido en sectores con un banderín. Se toman con presencia en su corazón (el círculo punteado). Los de la revuelta suben la presión y traen más gente; los de la policía suben la normalidad. ★ vale el doble.'], eu: ['Sektoreak', 'Mapa sektoretan banatuta dago. Bere bihotzean presentzia izanda hartzen dira. Matxinadarenek presioa igotzen dute eta jende gehiago ekartzen dute; poliziarenek normaltasuna.'], see: ['presion', 'normalidad'] },
  barricadas: { es: ['Barricadas y vallas', 'Los constructores levantan barricadas; la logística policial, vallas. Cortan calles, dan cobertura y frenan cargas. Se pueden derribar.'], eu: ['Barrikadak eta hesiak', 'Eraikitzaileek barrikadak altxatzen dituzte; polizia-logistikak, hesiak. Kaleak mozten dituzte, babesa ematen dute eta kargak geldiarazten dituzte.'], see: [] },
  protocolo: { es: ['Protocolo policial', 'La policía sube paso a paso: aviso de disolución, empujones, carga… Dar el aviso y esperar que se cumpla permite escalar sin coste de opinión; saltarse pasos cuesta caro.'], eu: ['Polizia-protokoloa', 'Polizia pausoz pauso igotzen da: desegiteko abisua, bultzadak, karga… Abisua eman eta itxaroteak iritzi-kosturik gabe igotzea ahalbidetzen du.'], see: ['opinion'] },
  detenciones: { es: ['Detenciones', 'Los grupos policiales con «Detenciones» activadas se llevan a quien cae. Quitan gente a la revuelta pero mueven la opinión en contra de la policía. Los detenidos esperan en comisaría.'], eu: ['Atxiloketak', 'Atxiloketak aktibatuta dituzten polizia-taldeek erortzen dena eramaten dute. Jendea kentzen diote matxinadari baina iritzia poliziaren kontra mugitzen dute.'], see: ['abogada'] },
  pausa: { es: ['Pausa táctica', 'Con ESPACIO el juego se para y puedes seguir dando órdenes. Úsala a menudo, sobre todo al empezar un choque.'], eu: ['Eten taktikoa', 'ZURIUNEArekin jokoa gelditzen da eta aginduak ematen jarrai dezakezu.'], see: [] },
  locales: { es: ['Locales', 'Cada sector tiene un edificio. La revuelta puede abrir locales (gaztetxe, sede sindical…) o cerrar negocios con piquetes; la policía, desalojar. Hay sedes institucionales y la comisaría.'], eu: ['Lokalak', 'Sektore bakoitzak eraikin bat du. Matxinadak lokalak ireki ditzake edo negozioak itxi piketeekin; poliziak, hustu.'], see: ['presion'] },
  hotspot: { es: ['Puntos calientes', 'Cada pocos minutos aparece un lugar que importa (directo del telediario, asamblea vecinal, furgoneta de detenidos…). Quien tenga más presencia allí al acabar se lleva la recompensa.'], eu: ['Gune beroak', 'Minutu gutxiro garrantzitsua den leku bat agertzen da. Amaitzean han presentzia gehien duenak saria eramaten du.'], see: [] },
  refuerzos: { es: ['Refuerzos y turnos', 'La policía puede pedir tres unidades de otra comisaría (tardan unos 45 s y no ocupan mando un rato). Tras muchas horas de turno, las unidades se cansan hasta que Logística las releva.'], eu: ['Indargarriak eta txandak', 'Poliziak beste komisaria bateko hiru unitate eska ditzake. Txanda luzeen ondoren unitateak nekatu egiten dira Logistikak txandakatu arte.'], see: [] },
  rumores: { es: ['Vigías y rumores', 'Los avisos de los vigías (círculo azul con «?») son fiables pero aproximados. Lo que llega por redes o por la emisora puede ser falso: a los 25 s se confirma o se desmiente.'], eu: ['Zelatariak eta zurrumurruak', 'Zelatarien abisuak fidagarriak dira baina gutxi gorabeherakoak. Sareetatik edo irratitik iristen dena faltsua izan daiteke.'], see: [] },
};
const Codex = {
  L() { return Settings.v.lang === 'eu' ? 'eu' : 'es'; },
  entries() { const L = Codex.L(), out = Object.entries(CODEX).map(([id, e]) => ({ id, t: e[L][0], x: e[L][1], see: e.see || [], k: 'c' }));
    for (const [id, T] of Object.entries(UNIT_TYPES)) out.push({ id: 'u_' + id, t: I18n.t(T.name) + ' (' + I18n.t(FACTIONS[T.faction].name) + ')', x: I18n.t(T.desc || '') + (T.ability ? '<br><b>' + I18n.t(T.ability.name) + ':</b> ' + I18n.t(T.ability.desc || '') : ''), see: [], k: 'u' });
    return out; },
  // qué hay bajo el ratón: un elemento del HUD con data-cx, o algo del mapa
  under() { const h = [...document.querySelectorAll(':hover')].pop(); const el = h && h.closest && h.closest('[data-cx]'); if (el) return el.dataset.cx;
    if (!G || !UI.mouseW) return null; if (UI.hoverGroup) { const pm = Chars.port(G); return pm && pm.g === UI.hoverGroup ? 'portavoz' : 'u_' + UI.hoverGroup.type; } if (UI.hoverLoc) return 'locales';
    const [x, y] = UI.mouseW; if (G.arr && G.arr.stops.some(q => dist2(q.x, q.y, x, y) < 30 * 30)) return 'llegada'; if ((G.npcs || []).some(n => n.k === 'prensa' && dist2(n.x, n.y, x, y) < 20 * 20)) return 'prensa';
    if (G.press && (G.press.spots || []).some(id => { const h = Sectors.heartPx(G.sectors[id]); return dist2(h[0], h[1] - 26, x, y) < 22 * 22; })) return 'reivindicacion';
    if ((G.balc || []).some(b => dist2(b.x, b.y - 3, x, y) < 10 * 10)) return 'balcon';
    const H = G.hot2 && G.hot2.cur; if (H && dist2(H.x, H.y, x, y) < 60 * 60) return 'hotspot'; return sectorAtPx(G, x, y) ? 'sectores' : null; },
  open(id, q) { const inGame = G && !G.demo && !G.over, was = inGame ? G.paused : null; if (inGame) G.paused = true; const all = Codex.entries(), eu = Codex.L() === 'eu';
    const render = (cur, filt) => { const f = (filt || '').toLowerCase(), list = all.filter(e => !f || (e.t + ' ' + e.x).toLowerCase().includes(f)), E = all.find(e => e.id === cur) || list[0] || all[0];
      Menus.modal(`<h2>${eu ? 'Glosarioa' : 'Glosario'}</h2><div class="cxw"><div class="cxl"><input id="cxQ" placeholder="${eu ? 'Bilatu…' : 'Buscar…'}" value="${escapeHtml(filt || '')}">${['c', 'u'].map(k => '<div class="dim cxh">' + (k === 'c' ? (eu ? 'Kontzeptuak' : 'Conceptos') : (eu ? 'Taldeak' : 'Grupos')) + '</div>' + list.filter(e => e.k === k).map(e => `<button data-cxi="${e.id}" class="${e === E ? 'on' : ''}">${escapeHtml(e.t)}</button>`).join('')).join('')}</div>
        <div class="cxr" data-noi18n><h3>${escapeHtml(E.t)}</h3><p>${E.x}</p>${E.see.length ? '<p class="dim">' + (eu ? 'Ikus, gainera: ' : 'Ver también: ') + E.see.map(s => `<a href="#" data-cxi="${s}">${escapeHtml(CODEX[s][Codex.L()][0])}</a>`).join(' · ') + '</p>' : ''}<p class="dim">${eu ? 'F1 zerbaiten gainean sagua duzula: bere sarrera.' : 'F1 con el ratón encima de algo: su entrada.'}</p></div></div>`,
        [[eu ? 'Argibide guztiak' : 'Instrucciones completas', () => { Menus.closeModal(); if (inGame) G.paused = was; Help.open(); }], [eu ? 'Itxi' : 'Cerrar', () => { Menus.closeModal(); if (inGame) G.paused = was; }]]);
      const box = $('modal').querySelector('.box'); if (box) box.classList.add('wide');
      $('modal').querySelectorAll('[data-cxi]').forEach(b => b.onclick = ev => { ev.preventDefault(); render(b.dataset.cxi, $('cxQ').value); });
      const qi = $('cxQ'); qi.oninput = () => { const v = qi.value, pos = qi.selectionStart; render(null, v); const n = $('cxQ'); n.focus(); n.setSelectionRange(pos, pos); }; };
    render(id, q); },
};
// ayuda: lo esencial primero; cada apartado se abre y se cierra; los cambios de versiones anteriores, al final
const HELP_GROUPS = {
  esencial: ['Qué es', 'Zer da', 'Controles', 'Kontrolak', 'Los botones', 'Botoiak', 'Presión política y reivindicación', 'Presio politikoa eta aldarrikapena', 'Cada reivindicación se juega distinto', 'Aldarrikapen bakoitza desberdin jokatzen da', 'La asamblea', 'Batzarra', 'Antes de cargar', 'Kargatu aurretik', 'Revuelta', 'Matxinada (Revuelta)', 'Policía', 'Polizia (Policía)', 'Sectores y barrios', 'Sektoreak eta auzoak', 'Cómo se gana', 'Nola irabazi', 'La pausa táctica', 'Eten taktikoa', 'Los grupos', 'Taldeak', 'Consejos', 'Aholkuak', 'Personajes', 'Pertsonaiak', 'Delegación del Gobierno', 'Gobernuaren Ordezkaritza'],
  modos: ['Menú principal', 'Menu nagusia', 'Dos jugadores', 'Bi jokalari', 'En línea 1 contra 1 (beta)', 'Linean 1 baten aurka (beta)', 'Escenarios propios', 'Neure agertokiak', 'Banco de pruebas', 'Proba-bankua', 'Mapas reales', 'Benetako mapak', 'Misiones nuevas', 'Misio berriak', 'Escuela 6 y 7', 'Eskola 6 eta 7', 'Guardar', 'Gordetzea', 'Repeticiones y espectador', 'Errepikapenak eta ikuslea', 'Interfazearen hizkuntza', 'Resumen final', 'Amaierako laburpena'],
  historial: ['Novedades', 'Berrikuntzak', 'Más cerca de una calle real', 'Benetako kaletik hurbilago', 'Lo que se ha quitado', 'Kendu dena', 'Menos microgestión', 'Mikrokudeaketa gutxiago', 'Sonido', 'Soinua', 'Móvil', 'Mugikorra'],
};
const HELP_START = {
  es: `<div class="hstart"><h2>Primeros pasos</h2><ol><li>Empieza por <b>Campaña → Primera jornada</b>: diez minutos guiados con lo esencial.</li>
<li>En modo libre, cada bando persigue un número de arriba: la revuelta, la <b>presión política</b> (rosa); la policía, la <b>normalidad</b> (azul). Quien llega a 100 gana.</li>
<li><b>Revuelta:</b> la gente llega sola por los accesos y el metro; llámala con <b>Convocar</b>, toma sectores y propón a la asamblea en vez de ordenar. Las sentadas suben mucho la presión.</li>
<li><b>Policía:</b> contén sin escándalo. Da el aviso de disolución antes de cargar, no cargues ante la prensa y cumple lo que pide la Delegación del Gobierno.</li>
<li>Pulsa <b>ESPACIO</b> para pausar y dar órdenes con calma.</li>
<li>¿Algo no se entiende? Pon el ratón encima y pulsa <b>F1</b>: se abre su entrada del <b>glosario</b>.</li></ol></div>`,
  eu: `<div class="hstart"><h2>Lehen urratsak</h2><ol><li>Hasi <b>Kanpaina → Lehen eguna</b> atalarekin: hamar minutu gidatu funtsezkoarekin.</li>
<li>Modu librean, alde bakoitzak goiko zenbaki bat bilatzen du: matxinadak, <b>presio politikoa</b> (arrosa); poliziak, <b>normaltasuna</b> (urdina). 100era iristen denak irabazten du.</li>
<li><b>Matxinada:</b> jendea berez iristen da sarbideetatik eta metrotik; deitu <b>Convocar</b>-ekin, hartu sektoreak eta proposatu batzarrari agindu ordez. Eserialdiek asko igotzen dute presioa.</li>
<li><b>Polizia:</b> eutsi eskandalurik gabe. Eman desegiteko abisua kargatu aurretik, ez kargatu prentsaren aurrean eta bete Gobernuaren Ordezkaritzak eskatzen duena.</li>
<li>Sakatu <b>ZURIUNEA</b> pausatzeko eta lasai aginduak emateko.</li>
<li>Zerbait ez duzu ulertzen? Jarri sagua gainean eta sakatu <b>F1</b>: <b>glosarioko</b> sarrera irekitzen da.</li></ol></div>`,
};
const Help = {
  lang() { return Store.get('helpLang', 'es'); },
  html(lang) {
    const L = lang || Help.lang(), src = HELP[L], parts = src.split(/(?=<h2>)/), head = parts.shift(), groups = { esencial: [], sistemas: [], modos: [], historial: [] };
    for (const p of parts) { const m = p.match(/^<h2>(.*?)<\/h2>/), t = m ? m[1] : '', body = m ? p.slice(m[0].length) : p; const k = Object.keys(HELP_GROUPS).find(g => HELP_GROUPS[g].includes(t)) || 'sistemas';
      groups[k].push({ i: k === 'esencial' ? HELP_GROUPS.esencial.indexOf(t) : 0, h: `<details><summary>${t}</summary>${body}</details>` }); }
    for (const k in groups) groups[k] = groups[k].sort((a, b) => a.i - b.i).map(x => x.h);
    const tit = L === 'eu' ? { esencial: 'Funtsezkoa', sistemas: 'Nola funtzionatzen du', modos: 'Moduak eta menuak', historial: 'Aurreko bertsioetako aldaketak' } : { esencial: 'Lo esencial', sistemas: 'Cómo funciona', modos: 'Modos y menús', historial: 'Cambios de versiones anteriores' };
    return `<div class="langsw"><button data-hl="es" class="${L === 'es' ? 'on' : ''}">Castellano</button><button data-hl="eu" class="${L === 'eu' ? 'on' : ''}">Euskara</button><button data-cxopen="1">${L === 'eu' ? 'Glosarioa' : 'Glosario'}</button></div><div class="helptxt" lang="${L}">${head}${HELP_START[L]}${Object.keys(groups).map(k => groups[k].length ? '<h3 class="hgrp">' + tit[k] + '</h3>' + groups[k].join('') : '').join('')}</div>`;
  },
  wire(root, rerender) { root.querySelectorAll('[data-hl]').forEach(b => b.onclick = () => { Store.set('helpLang', b.dataset.hl); rerender(); }); root.querySelectorAll('[data-cxopen]').forEach(b => b.onclick = () => { Menus.closeModal(); Codex.open(); }); },
  // dentro de la partida: ventana que pausa el juego
  open() {
    if (!G || G.demo) { Menus.help(); return; }
    const wasPaused = G.paused; G.paused = true;
    const render = () => {
      Menus.modal(Help.html(), [[Help.lang() === 'eu' ? 'Itxi' : 'Cerrar', () => { Menus.closeModal(); $('modal').querySelector('.box') && $('modal').querySelector('.box').classList.remove('wide'); G.paused = wasPaused; }]]);
      $('modal').querySelector('.box').classList.add('wide'); Help.wire($('modal'), render);
    };
    render();
  }
};

