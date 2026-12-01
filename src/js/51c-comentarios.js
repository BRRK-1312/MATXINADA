// =====================================================================
// COMENTARIOS — resumen de la partida para pegar en el formulario de GitHub
// =====================================================================
// No se envía nada: el resumen se copia al portapapeles y quien juega decide si lo pega en el formulario.
const FEEDBACK_URL = 'https://github.com/BRRK-1312/MATXINADA/issues/new?template=comentarios.yml';
const Fb = {
  mode(g) { const c = g.cfg; if (c.net) return 'En línea 1 contra 1'; if (c.cityCamp) return 'Campaña de ciudad, día ' + c.cityCamp.day; if (c.quick) return 'Partida rápida'; if (c.surv) return 'Supervivencia';
    if (c.mission) return 'Campaña: ' + (MISSIONS[c.mission] ? MISSIONS[c.mission].title : c.mission); if (c.scn) return 'Escenario propio'; return 'Modo libre' + (c.victory === 'presion' ? ' (presión, ' + Math.round(Press.limit(g) / 60) + ' min)' : c.victory ? ' (' + c.victory + ')' : ''); },
  summary(g) { const o = g.over || {}, P = g.press, me = o.player || g.cfg.faction, L = [];
    L.push('MATXINADA · formato ' + SAVE_VERSION + ' · ' + new Date().toISOString().slice(0, 10));
    L.push('Modo: ' + Fb.mode(g) + ' · bando: ' + FACTIONS[me].name + ' · dificultad: ' + (DIFFICULTY[g.cfg.diff] ? DIFFICULTY[g.cfg.diff].name : g.cfg.diff || '-') + ' · complejidad: ' + (g.cfg.cplx || 'completo') + ' · mapa: ' + (g.md && g.md.vmap ? g.md.vmap.name : g.cfg.mapId) + ' · semilla: ' + g.cfg.seed);
    L.push('Duración: ' + fmtTime(g.t) + ' · final: ' + (o.why || 'sin terminar') + (o.winner ? ' (' + (o.win ? 'victoria' : 'derrota') + ')' : ''));
    if (P) L.push('Reivindicación: ' + Press.dem(g).name + ' · presión ' + Math.round(P.pres) + ' · normalidad ' + Math.round(P.norm));
    if (g.opinion != null) L.push('Opinión ' + Math.round(g.opinion) + ' · lo que más pesó: ' + Object.entries(g.opLog || {}).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(e => e[0] + ' ' + (e[1] > 0 ? '+' : '') + e[1].toFixed(0)).join(', '));
    const peak = Math.max(0, ...((g.tl && g.tl.snaps) || []).map(s => s.n ? s.n[0] : 0)), H = g.hurt || { rev: 0, pol: 0 };
    L.push('Sectores revuelta/policía/total: ' + sectorScore(g, 'rev') + '/' + sectorScore(g, 'pol') + '/' + sectorTotalScore(g) + ' · gente en la calle (pico): ' + peak + ' · heridos ' + (H.rev + H.pol) + ' · detenciones ' + (g.fac.rev.stats.detained || 0));
    const R = g.fac.rev.stats, ex = [];
    if (R.asmOk) ex.push('asambleas aceptadas ' + R.asmOk); if (R.conv) ex.push('convocatorias ' + R.conv); if (g.deleg) ex.push('Delegación ' + g.deleg.ok + ' cumplidas / ' + g.deleg.ko + ' desautorizaciones');
    if (g.dil && g.dil.log && g.dil.log.length) ex.push('dilemas: ' + g.dil.log.join(', ')); if (g.pulso && g.pulso.log.length) ex.push('sucesos: ' + g.pulso.log.join(', ')); if (g.momentDone) ex.push('momentos: ' + Object.keys(g.momentDone).join(', '));
    if (ex.length) L.push(ex.join(' · '));
    L.push('Pantalla ' + innerWidth + '×' + innerHeight + (matchMedia('(pointer: coarse)').matches ? ' (táctil)' : '') + ' · FPS ' + (Game.loop.fps || '-'));
    return L.join('\n'); },
  async copy(g) { const t = Fb.summary(g); try { await navigator.clipboard.writeText(t); UI.flash(I18n.t('Resumen copiado: pégalo en el formulario de comentarios')); } catch (e) { prompt(I18n.t('Copia este resumen:'), t); } },
  open() { window.open(FEEDBACK_URL, '_blank', 'noopener'); },
};
