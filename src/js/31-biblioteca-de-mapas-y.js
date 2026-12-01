// =====================================================================
// BIBLIOTECA DE MAPAS Y SERVICIOS OSM (Nominatim / Overpass)
// Políticas consultadas: Nominatim máx. 1 petición/s, sin autocompletado,
// caché local; Overpass uso moderado (<10.000 consultas y <1 GB/día),
// esperar 30 s tras 429/504; atribución © OpenStreetMap (ODbL).
// =====================================================================
const VITORIA_PRESET = { name: 'Vitoria-Gasteiz · Casco Viejo y Ensanche', lat: 42.8470, lon: -2.6722, w: 640, h: 480 };
const MapLib = {
  _fict: null,
  list() {
    const out = [{ id: 'ficticio', name: 'Ciudad ficticia (provisional, no es cartografía real)', source: 'ficticio', builtin: true }];
    for (const k of Store.keys('map.')) { const m = Store.get(k, null); if (m && m.vm) out.push({ id: k.slice(4), name: m.vm.name, source: m.vm.source, date: m.vm.date, attribution: m.vm.attribution, priv: !!m.vm.privPatio }); }
    return out;
  },
  getVM(id) {
    if (id === 'ficticio') return MapLib._fict || (MapLib._fict = generateFictionalCity(20241, 2));
    if (id === 'ficticio_v1') return MapLib._fict1 || (MapLib._fict1 = Object.assign(generateFictionalCity(20241, 1), { name: 'Ciudad ficticia (versión anterior)' }));
    const m = Store.get('map.' + id, null); return m ? m.vm : null;
  },
  add(vm) {
    const id = 'm' + hashStr(vm.name + JSON.stringify(vm.bbox || '') + vm.feats.length).toString(36);
    if (!Store.set('map.' + id, { vm })) throw new Error('No hay espacio en el almacenamiento local del navegador para guardar el mapa. Bórralo de otros o exporta el archivo.');
    MAP_CACHE.delete(id); return id;
  },
  setPriv(id, on) { const m = Store.get('map.' + id, null); if (!m) return; m.vm.privPatio = !!on; Store.set('map.' + id, m); },
  remove(id) { Store.del('map.' + id); MAP_CACHE.delete(id); if (MapLib.selected() === id) MapLib.select('ficticio'); },
  selected() { const s = Store.get('selectedMap', 'ficticio'); return MapLib.getVM(s) ? s : 'ficticio'; },
  select(id) { Store.set('selectedMap', id); },
  exportMap(id) { const vm = MapLib.getVM(id); downloadText((vm.name || 'mapa').replace(/[^\w\-]+/g, '_') + '.matxinada-map.json', JSON.stringify({ format: 'revuelta-map', version: 1, vm })); },
};

const OSMNet = {
  busy: false, last: 0,
  async request(url, opts, label) {
    if (OSMNet.busy) throw new Error('Ya hay una descarga en curso. Espera a que termine.');
    const wait = 2000 - (Date.now() - OSMNet.last); if (wait > 0) await new Promise(r => setTimeout(r, wait));
    OSMNet.busy = true; const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 95000);
    try {
      let res;
      try { res = await fetch(url, Object.assign({ signal: ctl.signal }, opts || {})); }
      catch (e) { if (e.name === 'AbortError') throw new Error(label + ': tiempo de espera agotado. Prueba un área menor o más tarde.'); throw new Error(label + ': no se pudo conectar (sin conexión, bloqueo CORS o servicio caído). Alternativa: importa un archivo .osm descargado manualmente.'); }
      if (res.status === 429 || res.status === 504) throw new Error(label + ': servidor ocupado (' + res.status + '). Espera al menos 30 s antes de reintentar.');
      if (!res.ok) throw new Error(label + ': error HTTP ' + res.status);
      const txt = await res.text(); if (!txt || !txt.trim()) throw new Error(label + ': respuesta vacía');
      let json; try { json = JSON.parse(txt); } catch (e) { throw new Error(label + ': respuesta no válida (¿error del servidor?)'); }
      if (json.remark && /error|runtime/i.test(json.remark)) throw new Error(label + ': ' + json.remark.slice(0, 160));
      return json;
    } finally { clearTimeout(to); OSMNet.busy = false; OSMNet.last = Date.now(); }
  },
  async search(q) {
    q = q.trim(); if (q.length < 3) throw new Error('Escribe al menos 3 letras');
    const ck = 'nom.' + q.toLowerCase(); const c = Store.get(ck, null); if (c) return c;
    const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=es&q=' + encodeURIComponent(q);
    const r = await OSMNet.request(url, {}, 'Búsqueda (Nominatim)');
    if (!Array.isArray(r) || !r.length) throw new Error('Sin resultados para «' + q + '»');
    const out = r.map(x => ({ name: x.display_name, lat: +x.lat, lon: +x.lon })); Store.set(ck, out); return out;
  },
  bboxOf(lat, lon, w, h) { const k = mPerDeg(lat); return { s: lat - h / 2 / k.lat, n: lat + h / 2 / k.lat, w: lon - w / 2 / k.lon, e: lon + w / 2 / k.lon }; },
  bstr(b) { return [b.s, b.w, b.n, b.e].map(v => v.toFixed(6)).join(','); },
  async preview(lat, lon) {
    const b = OSMNet.bboxOf(lat, lon, 1800, 1400); const ck = 'prev.' + OSMNet.bstr(b); const c = Store.get(ck, null); if (c) return c;
    const q = `[out:json][timeout:25];way["highway"~"^(primary|secondary|tertiary|pedestrian|residential)$"](${OSMNet.bstr(b)});out geom qt;`;
    const r = await OSMNet.request('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 'Vista previa (Overpass)');
    const lines = []; for (const el of r.elements || []) if (el.geometry) { const p = []; for (const g of el.geometry) p.push(+g.lat.toFixed(5), +g.lon.toFixed(5)); lines.push({ c: /primary|secondary/.test(el.tags && el.tags.highway) ? 1 : 0, p }); }
    const out = { b, lines }; Store.set(ck, out); return out;
  },
  async area(lat, lon, w, h, name) {
    w = Math.min(w, MAX_AREA_M.w); h = Math.min(h, MAX_AREA_M.h);
    const b = OSMNet.bboxOf(lat, lon, w, h); const bs = OSMNet.bstr(b);
    const q = `[out:json][timeout:90][maxsize:67108864];(
way["building"](${bs});relation["building"](${bs});
way["highway"](${bs});
way["leisure"~"^(park|garden|playground|pitch|dog_park|common)$"](${bs});relation["leisure"~"^(park|garden)$"](${bs});
way["landuse"~"^(grass|recreation_ground|village_green|meadow|forest|flowerbed|allotments)$"](${bs});
way["natural"~"^(water|wood|scrub|grassland)$"](${bs});relation["natural"="water"](${bs});
way["waterway"~"^(river|canal|stream|riverbank)$"](${bs});
way["place"="square"](${bs});relation["place"="square"](${bs});
way["amenity"="parking"](${bs});
);out geom qt;`;
    const r = await OSMNet.request('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 'Descarga (Overpass)');
    if (!r.elements || !r.elements.length) throw new Error('La zona no contiene datos (respuesta vacía)');
    const parsed = parseOverpassJSON(r);
    const built = buildVectorMap(parsed.items, b, { name, source: 'osm', date: new Date().toISOString().slice(0, 10), note: 'Descargado de OpenStreetMap mediante Overpass API (' + (r.osm3s && r.osm3s.timestamp_osm_base || 'fecha desconocida') + ').' });
    validateVMap(built.vmap);
    return built;
  },
};

// importación de archivos cartográficos
async function importMapFile(file) {
  const text = await file.text(); const nm = file.name.replace(/\.[^.]+$/, '');
  let parsed, src = 'archivo';
  const t = text.trim();
  if (t.startsWith('<')) parsed = parseOSMXML(t);
  else {
    let json; try { json = JSON.parse(t); } catch (e) { throw new Error('El archivo no es JSON ni XML válido'); }
    if (json.format === 'revuelta-map') { validateVMap(json.vm); return { vmap: json.vm, counts: null, cropped: false }; }
    if (json.elements) parsed = parseOverpassJSON(json); else parsed = parseGeoJSON(json);
  }
  if (!parsed.items.length) throw new Error('El archivo no contiene elementos cartográficos reconocibles');
  if (!(parsed.bbox.n > parsed.bbox.s && parsed.bbox.e > parsed.bbox.w)) throw new Error('No se pudo determinar el área del archivo');
  const isOSM = t.includes('openstreetmap') || t.startsWith('<?xml') || t.includes('"generator"');
  const built = buildVectorMap(parsed.items, parsed.bbox, { name: 'Importado: ' + nm, source: src, note: 'Archivo importado por el usuario. Comprueba su procedencia y licencia.' });
  if (!isOSM) built.vmap.attribution = 'Datos de un archivo importado: verifica su procedencia y licencia (si proceden de OpenStreetMap: © colaboradores de OSM, ODbL).';
  validateVMap(built.vmap);
  return built;
}

