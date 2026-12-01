// =====================================================================
// REPETICIONES POR ENLACE — la partida entera cabe en la dirección: …/MATXINADA/#r=…
// =====================================================================
// La simulación es determinista: basta con la configuración y las órdenes. Se comprimen (deflate) y van en el
// fragmento de la dirección, que no llega a ningún servidor. Solo con mapas que todo el mundo tiene (el generado).
const RLink = {
  can(o) { return !!(o && o.cfg && Array.isArray(o.log) && !o.map && (!o.cfg.mapId || /^ficticio/.test(o.cfg.mapId))); },
  b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  unb64(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  async pipe(u8, stream) { const r = new Response(new Blob([u8]).stream().pipeThrough(stream)); return new Uint8Array(await r.arrayBuffer()); },
  async encode(o) { const slim = { v: o.v, t: o.t, over: o.over, cfg: o.cfg, log: o.log, date: (o.date || '').slice(0, 10) }; const raw = new TextEncoder().encode(JSON.stringify(slim));
    const z = await RLink.pipe(raw, new CompressionStream('deflate-raw')); return 'r=' + RLink.b64(z); },
  async decode(h) { const z = RLink.unb64(h.replace(/^#?r=/, '')); const raw = await RLink.pipe(z, new DecompressionStream('deflate-raw')); return JSON.parse(new TextDecoder().decode(raw)); },
  url(hash) { return location.href.split('#')[0] + '#' + hash; },
  async copy(o, log) { const say = t => { if (log) log(I18n.t(t)); else UI.flash(I18n.t(t)); };
    if (!RLink.can(o)) { say('Solo se pueden compartir por enlace las partidas en el mapa generado (los mapas reales no caben en un enlace): usa «Descargar»'); return; }
    try { const u = RLink.url(await RLink.encode(o)); try { await navigator.clipboard.writeText(u); say('Enlace copiado: quien lo abra verá la repetición (' + Math.round(u.length / 1024) + ' KB)'); } catch (e) { prompt(I18n.t('Copia este enlace:'), u); } }
    catch (e) { say('Este navegador no puede comprimir la repetición'); } },
  // al abrir la página con #r=…
  async boot() { if (!/^#r=/.test(location.hash)) return false; try { const o = await RLink.decode(location.hash); history.replaceState(null, '', location.pathname + location.search); Rec.play(o); return true; }
    catch (e) { console.warn(e); Menus.alert(I18n.t('El enlace de repetición no es válido o está incompleto.')); return false; } },
};
