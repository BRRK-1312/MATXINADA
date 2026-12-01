# MATXINADA

Estrategia urbana en tiempo real con pausa táctica: revuelta contra policía en una ciudad en pixel art. Castellano y euskera. Todo el juego es **un único archivo HTML** que funciona sin servidor.

**Para jugar:** [brrk-1312.github.io/MATXINADA](https://brrk-1312.github.io/MATXINADA/), o descarga [`dist/matxinada.html`](dist/matxinada.html) y ábrelo en el navegador.

**Instalarlo:** desde la página publicada, el navegador ofrece «Instalar aplicación» (en el móvil, «Añadir a la pantalla de inicio»). Después funciona también sin conexión.

**¿Has jugado?** Al acabar una partida, pulsa «Dejar un comentario»: copia un resumen de la partida y abre el [formulario de comentarios](https://github.com/BRRK-1312/MATXINADA/issues/new?template=comentarios.yml).

## Estructura

```
src/index.html      esqueleto de la página (marcas /*@@STYLE@@*/ y /*@@SCRIPT@@*/)
src/style.css       estilos
src/js/NN-*.js      el código, por secciones; se concatena en orden alfabético
build.js            genera dist/matxinada.html (el juego para distribuir; se guarda en el repositorio
                    para que se pueda descargar y jugar sin construir nada)
tests/              pruebas automáticas (Playwright)
tools/parche.py     sustituciones exactas sobre src/ para cambios rápidos
tools/iconos.js     genera los iconos de web/ a partir del logotipo
web/                manifiesto, service worker e iconos de la versión instalable (se publican junto al juego)
```

Los módulos comparten el ámbito global: son trozos del mismo script, no módulos ES. El orden importa solo en lo que se ejecuta al cargar (por ejemplo, `Object.assign(MISSIONS, …)` va después de definir `MISSIONS`). Para añadir algo entre dos archivos, usa un nombre intermedio (`50b-…`, `50c-…`).

## Uso

```bash
npm install          # solo para las pruebas (Playwright)
npm run build        # dist/matxinada.html
npm test             # construye y pasa las pruebas de regresión
npm run bench        # IA contra IA, 10 partidas de presión política (30 min)
npm run bench:corta  # 6 partidas de 12 min
npm run online       # dos navegadores conectados en línea, comprueba la sincronía
```

## Pruebas

- **Partidas y misiones**: modo libre con cada bando y varias misiones de campaña, sin errores.
- **Repeticiones exactas**: una partida grabada y reproducida acaba exactamente igual (la simulación es determinista).
- **Controles táctiles**.
- **Primera jornada guiada**: se completa de principio a fin.

## Reglas para no romper el determinismo

La simulación usa `g.rng` (semilla). Los efectos solo visuales usan `Math.random()`. Nada que dependa de ajustes del jugador (efectos reducidos, idioma, cámara) puede consumir `g.rng`, o se romperán las repeticiones y el juego en línea. Toda acción del jugador que cambie la partida debe pasar por una función incluida en `Rec.WRAP`.

## Publicación y pruebas automáticas

- `.github/workflows/pages.yml` construye el juego y lo publica en GitHub Pages cada vez que cambia `main`. Requisito, una sola vez: *Settings → Pages → Build and deployment → Source: GitHub Actions*.
- `.github/workflows/pruebas.yml` pasa `npm test` en cada pull request y comprueba que `dist/` está al día con `src/`.
