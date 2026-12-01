// Genera los iconos de la aplicación instalable (web/icono-192.png, web/icono-512.png) a partir del logotipo del juego.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const src = fs.readFileSync(path.join(__dirname, '../src/js/00-inicio.js'), 'utf8'); const logo = src.match(/const LOGO_PNG = '([^']+)'/)[1];
  const b = await chromium.launch(), p = await b.newPage();
  for (const n of [192, 512]) { const data = await p.evaluate(async ([logo, n]) => { const im = new Image(); im.src = logo; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
      x.fillStyle = '#17141d'; x.fillRect(0, 0, n, n); x.fillStyle = '#e0457b'; x.fillRect(0, n - n / 16, n, n / 16); x.imageSmoothingEnabled = false; const w = n * 0.86, h = w * im.height / im.width; x.drawImage(im, (n - w) / 2, (n - h) / 2 - n / 32, w, h); return c.toDataURL('image/png'); }, [logo, n]);
    fs.writeFileSync(path.join(__dirname, '../web/icono-' + n + '.png'), Buffer.from(data.split(',')[1], 'base64')); }
  await b.close(); console.log('iconos generados'); })();
