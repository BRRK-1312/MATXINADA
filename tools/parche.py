"""Aplica sustituciones exactas en los módulos de src/: R(viejo, nuevo[, veces]). Uso: python3 tools/parche.py cambios.py"""
import sys, glob, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
files = sorted(glob.glob(os.path.join(root, 'js', '*.js'))) + [os.path.join(root, 'style.css'), os.path.join(root, 'index.html')]
cache = {f: open(f, encoding='utf8').read() for f in files}
def R(a, b, c=1):
    hits = [(f, s.count(a)) for f, s in cache.items() if a in s]
    n = sum(k for _, k in hits)
    if n != c: print('FALLO', n, 'apariciones de', repr(a[:100])); sys.exit(1)
    for f, _ in hits: cache[f] = cache[f].replace(a, b)
exec(open(sys.argv[1], encoding='utf8').read())
for f, s in cache.items():
    if open(f, encoding='utf8').read() != s: open(f, 'w', encoding='utf8').write(s); print('cambiado', os.path.relpath(f, root))
