// Construye el juego en un único HTML: src/index.html + src/style.css + src/js/*.js (en orden) -> dist/matxinada.html
const fs = require('fs'), path = require('path');
const root = __dirname, src = p => path.join(root, 'src', p);
const js = fs.readdirSync(src('js')).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(src('js/' + f), 'utf8').replace(/\n$/, '')).join('\n');
const css = fs.readFileSync(src('style.css'), 'utf8').replace(/\n$/, '');
const html = fs.readFileSync(src('index.html'), 'utf8').replace('/*@@STYLE@@*/', () => css).replace('/*@@SCRIPT@@*/', () => js);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'matxinada.html'); fs.writeFileSync(out, html);
console.log('dist/matxinada.html · ' + (html.length / 1024).toFixed(0) + ' KB · ' + fs.readdirSync(src('js')).length + ' módulos');
