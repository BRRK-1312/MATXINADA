// Pruebas de regresión: construye el juego y comprueba partidas, misiones, repeticiones exactas, controles táctiles y la primera jornada guiada
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const node = (f, ...a) => execFileSync(process.execPath, [path.join(__dirname, f), ...a], { encoding: 'utf8', maxBuffer: 1 << 26 });
const ok = [], bad = [];
const check = (name, fn) => { try { const r = fn(); (r === true ? ok : bad).push(name + (r === true ? '' : ': ' + r)); } catch (e) { bad.push(name + ': ' + e.message.split('\n')[0]); } };
execFileSync(process.execPath, [path.join(__dirname, '..', 'build.js')], { stdio: 'inherit' });
const file = path.join(__dirname, '..', 'dist', 'matxinada.html');
check('partidas y misiones', () => { const o = node('smoke.js', file); return /no errors\s*$/.test(o) || o.split('\n').slice(-5).join(' '); });
check('repeticiones exactas', () => { const o = node('replay.js'); return (o.match(/"same": true/g) || []).length === 2 || 'las repeticiones no coinciden'; });
check('controles táctiles', () => { const o = node('touch.js'); return /no errors\s*$/.test(o) || o.split('\n').slice(-3).join(' '); });
check('primera jornada guiada', () => { const o = node('smoke.js', file, fs.readFileSync(path.join(__dirname, 'primera-jornada.txt'), 'utf8')); return /Primera jornada completada/.test(o) && /no errors\s*$/.test(o) || 'no se completa'; });
console.log('\n' + ok.map(t => '✔ ' + t).concat(bad.map(t => '✘ ' + t)).join('\n')); process.exit(bad.length ? 1 : 0);
