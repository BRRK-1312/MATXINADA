// =====================================================================
// EPÍLOGOS — qué pasó después (en tono de juego, a partir de lo que ha ocurrido)
// =====================================================================
const Epi = {
  lines(g) { const o = g.over || {}, P = g.press, D = P ? Press.dem(g) : null, C = g.chars, out = [], R = mulberry32(((g.cfg.seed || 1) ^ 0xe9) >>> 0), pick = a => a[Math.floor(R() * a.length)];
    if (P && o.out) out.push({
      concesion: { desahucios: 'Las familias de los portales celebraron la noticia con una paella gigante en la plaza.', ambulatorio: 'El ambulatorio sigue abierto. La cola de los lunes, también.', plan: 'El plan urbanístico acabó en un cajón del Ayuntamiento, debajo de otros tres planes.', gaztetxe: 'El gaztetxe organizó un concierto de celebración que acabó a las seis de la mañana.', billete: 'El billete no subió. El autobús de la línea 3 siguió llegando tarde, eso sí.' }[D.k],
      mesa: 'La mesa de negociación se reunió cuatro veces. En la quinta ya había galletas.',
      nada: pick(['Al día siguiente, la ciudad volvió a su rutina como si nada.', 'Los carteles de la convocatoria siguieron en las farolas durante semanas.']),
      normalidad: pick(['Las persianas volvieron a subir y los atascos, a su sitio de siempre.', 'El lunes, el barrio amaneció barrido y en silencio.']),
      pirrica: 'La policía despejó la calle, pero en el bar de la esquina no se habló de otra cosa durante un mes.' }[o.out]);
    if (C) {
      if (C.lostT != null && C.det) out.push('La portavoz ' + C.port + ' pasó la noche en comisaría; salió con una multa y dos mil seguidores más.');
      else if (o.winner === 'rev') out.push(C.port + ' dio una rueda de prensa improvisada subida a un banco de la plaza.');
      if (C.fotoHits > 0) out.push('La foto de ' + C.foto + ' dio la vuelta al mundo y ganó un premio de fotoperiodismo.');
      else out.push(C.foto + ' vendió la foto del día a tres periódicos y una agencia.');
      if (C.freed > 0) out.push('La abogada ' + C.abog + ' sacó a ' + C.freed + (C.freed > 1 ? ' detenidos' : ' detenido') + ' antes del amanecer.'); }
    if (g.deleg && C) { if (g.deleg.ko >= 2) out.push('Al comisario ' + C.comi + ' lo llamaron de la Delegación «para tomar un café».'); else if (g.deleg.ok >= 2) out.push('El comisario ' + C.comi + ' recibió una medalla con forma de pin.'); }
    const H = g.hurt; if (H && H.rev + H.pol > 30) out.push('Urgencias atendió a ' + (H.rev + H.pol) + ' personas. La máquina de café se quedó vacía a las nueve.');
    if (g.dil && g.dil.done.includes('viral') && g.tl && g.tl.ev.some(e => /defenderlo/.test(e.text))) out.push('El agente del vídeo sigue de servicio. El vídeo, en tendencias.');
    return out.filter(Boolean).slice(0, 4); },
  html(g) { const L = Epi.lines(g); if (!L.length) return ''; return '<div class="epi"><div class="ph">' + I18n.t('Qué pasó después') + '</div>' + L.map(t => '<p>' + escapeHtml(I18n.t(t)) + '</p>').join('') + '</div>'; },
  // final de la campaña de ciudad
  camp(s) { if (!s.done) return ''; const P = s.fac, mine = CityCamp.count(s, P), C = s.chars, tr = (C && C.tr) || {}, L = [];
    L.push(s.done === 'win' ? (P === 'rev' ? 'La ciudad cambió de manos: los barrios se organizaron en asambleas que siguen reuniéndose los jueves.' : 'La ciudad recuperó la normalidad. Las asambleas de barrio se convirtieron en grupos de WhatsApp.') : (P === 'rev' ? 'La campaña terminó, pero quedaron los contactos, las pancartas y un gaztetxe con goteras.' : 'Jefatura cambió de comisario y de estrategia. El anterior se jubiló en la costa.'));
    if (C) { L.push(tr.port === 'carismatica' ? 'La portavoz acabó presentándose a concejala (y sacó más votos de lo que nadie esperaba).' : 'La portavoz volvió a su trabajo; dice que no echa de menos el megáfono.');
      if (tr.foto === 'premiada') L.push('La fotógrafa ' + C.foto + ' expuso sus fotos de la campaña en el museo de la ciudad.');
      if (tr.comi === 'cuestionado') L.push('Al comisario ' + C.comi + ' le asignaron la vigilancia del aeropuerto.'); else if (tr.comi === 'condecorado') L.push('El comisario ' + C.comi + ' ascendió y ahora da charlas sobre «gestión de multitudes».'); }
    L.push('Barrios al final: ' + mine + ' de ' + CC_BARRIOS.length + '.');
    return '<div class="epi"><div class="ph">' + I18n.t('Epílogo de la campaña') + '</div>' + L.map(t => '<p>' + escapeHtml(I18n.t(t)) + '</p>').join('') + '</div>'; },
};
