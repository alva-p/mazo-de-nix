"""Genera los personajes por piezas (cuerpo, cabeza, casco, arma, escudo) en assets/equipo/ y lo que puede usar cada clase.

AO_VENDOR=<aoweb>/frontend/public python3 tools/arte/heroes.py
Cada pieza es una tira por vista: <tipo>-<n>-<vista>.png, cuadros de 80 × 100 uno al lado del otro (vista you = mira
a la derecha, foe = a la izquierda, front = de frente). El juego las apila como fondos de CSS, así que cualquier
combinación sale sin dibujarla antes. El cuadro 0 es la figura quieta; el resto es la animación de caminar de AO
(en el arma y el escudo, la misma que AO muestra al pegar).
Escribe assets/equipo/equipo.json, que manifest.py copia al manifiesto.
Qué puede usar cada clase sale de obj.dat de AO Libre (clases prohibidas y armaduras para razas bajas).
"""
import json
import os
import re
import sys
import urllib.request
from functools import lru_cache

from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import ao  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'equipo')
OBJ_DAT = 'https://raw.githubusercontent.com/ao-libre/ao-server/ca6ad7ff428a585475373474ec5640eabe05961b/Dat/obj.dat'
SIZE, TILE = (80, 100), (24, 68)  # con 76 los pies (hasta TILE.y + 32) quedaban 8 px fuera del cuadro
HEAD = (40, 58)  # dónde se dibujan cabeza y casco en su tira; el juego las corre hasta el ancla de cada cuerpo
VIEWS = (('you', ao.E), ('foe', ao.W), ('front', ao.S))

# clase del juego: (clase en obj.dat, raza)
CLASSES = {
    'mago': ('MAGO', 'gnomo'), 'clerigo': ('CLERIGO', 'humano'), 'guerrero': ('GUERRERO', 'enano'),
    'asesino': ('ASESINO', 'elfoOscuro'), 'druida': ('DRUIDA', 'elfo'), 'paladin': ('PALADIN', 'humano'),
    'cazador': ('CAZADOR', 'elfo'), 'bardo': ('BARDO', 'humano'),
}
SHORT = {'enano', 'gnomo'}  # usan las armaduras (E/G) y la animación de arma para razas bajas
# Equipo con el que arranca cada clase (números de animación de AO, no de objeto)
DEFAULT = {
    'mago': dict(cuerpo=23, cabeza=401, arma=58, casco=7),               # Túnica de Mago Oscuro (E/G), Vara de Mago, Sombrero Mágico
    'clerigo': dict(cuerpo=92, cabeza=1, arma=32),                       # Manto de Sacerdote del Imperio, Mazo del Juicio
    'guerrero': dict(cuerpo=54, cabeza=301, arma=65, escudo=4, casco=1),  # Placas Completa (E/G), Espada Mata Dragones, Escudo de Hierro, Casco de Hierro
    'asesino': dict(cuerpo=140, cabeza=201, arma=52, escudo=3, casco=11), # Túnica Negra, Daga +4, Escudo de Tortuga, Casco de Lobo
    'druida': dict(cuerpo=339, cabeza=101, arma=9),                      # Brial del Bosque, Bastón Nudoso
    'paladin': dict(cuerpo=195, cabeza=9, arma=28, escudo=1, casco=8),   # Placas Completa +2, Martillo de Guerra, Escudo Imperial, Casco de Plata
    'cazador': dict(cuerpo=58, cabeza=103, arma=47, casco=9),            # Armadura de Cazador, Arco de Cazador, Capucha de Cazador
    'bardo': dict(cuerpo=492, cabeza=3, arma=12, escudo=3, casco=5),     # Armadura de Bardo, Daga, Escudo de Tortuga, Laureles (AO no dibuja el laúd en la mano)
    'fantasma': dict(cuerpo=8, cabeza=500),                              # el fantasma de AO
}
# caras de AO de la raza de cada clase (hombres y mujeres)
FACES = {
    'mago': [401, 403, 405, 410, 470, 472, 474],
    'clerigo': [1, 3, 5, 7, 70, 72, 74, 76],
    'guerrero': [301, 303, 305, 313, 370, 374],
    'asesino': [201, 203, 207, 270, 274],
    'druida': [101, 103, 105, 110, 113, 170, 172, 176],
    'paladin': [9, 2, 6, 12, 71, 73, 75],
    'cazador': [103, 101, 105, 110, 113, 170, 172, 176],
    'bardo': [3, 1, 5, 7, 70, 72, 74, 76],
}
# piel clara de las caras humanas de AO: una ropa que muestra mucha se ve mal en el elfo oscuro
SKIN = [(255, 204, 139), (255, 203, 138), (255, 188, 106), (255, 211, 157), (255, 183, 94), (255, 174, 74), (255, 179, 85)]
TOOLS = {'Horquilla', 'Hacha de Talador', 'Equipo de Pescar', 'Piquete de Minero', 'Serrucho', 'Martillo de Herrero',
         'Red de Pesca', 'Antorcha Olimpica de Mano', 'Hacha de madera Elfica'}


@lru_cache(None)
def objs():
    path = os.path.join(ao.VENDOR, '..', '..', '..', 'aolibre-obj.dat')
    if not os.path.exists(path):
        urllib.request.urlretrieve(OBJ_DAT, path)
    out, cur = {}, None
    for line in open(path, encoding='latin-1'):
        line = line.split("'")[0].strip()
        m = re.match(r'\[OBJ(\d+)\]', line)
        if m:
            cur = out.setdefault(int(m[1]), {})
        elif cur is not None and '=' in line:
            k, v = line.split('=', 1)
            cur[k.strip().lower()] = v.strip()
    for o in out.values():
        o['cp'] = {v.upper() for k, v in o.items() if re.fullmatch(r'cp\d+', k)}
    return out


def drawable(kind, n):
    """La pieza existe en las tablas de aoweb, con todos sus gráficos y la animación completa en las tres vistas."""
    T = ao.tables()
    d = T[{'cuerpo': 'bodies', 'cabeza': 'heads', 'casco': 'cascos', 'arma': 'armas', 'escudo': 'escudos'}[kind]].get(str(n))
    if not d:
        return False
    try:
        counts = [len(ao.frames(d[hd])) for _, hd in VIEWS]
        [ao.image(d[hd], i) for _, hd in VIEWS for i in range(len(ao.frames(d[hd])))]
    except (KeyError, FileNotFoundError):
        return False
    return kind in ('cabeza', 'casco') or counts == [5, 5, 6]


def pale_skin(n):
    """La ropa deja ver piel clara (brazos, piernas, torso), no solo las manos."""
    d = ao.tables()['bodies'][str(n)]
    px = [p for hd in (ao.S, ao.E) for p in ao.image(d[hd]).convert('RGBA').getdata()]
    return sum(p[3] > 200 and min(sum(abs(a - b) for a, b in zip(p, c)) for c in SKIN) < 30 for p in px) > 40


def options(cls):
    """Piezas que la clase puede usar en AO, sin repetir dibujos; la de DEFAULT va primero."""
    klass, race = CLASSES[cls]
    short = race in SHORT
    opts = {k: [] for k in ('cuerpo', 'cabeza', 'casco', 'arma', 'escudo')}
    for o in objs().values():
        if klass in o['cp'] or o.get('newbie') or o['name'] in TOOLS:
            continue
        t = o.get('objtype')
        if t == '3' and o.get('numropaje') and not o.get('mujer') and (o.get('razaenana') == '1') == short \
                and (not o.get('razadrow') or race == 'elfoOscuro'):
            kind, n = 'cuerpo', int(o['numropaje'])
        elif t == '2' and o.get('anim'):
            kind, n = 'arma', int(o.get('razaenanaanim') if short and o.get('razaenanaanim') else o['anim'])
        elif t == '16' and o.get('anim'):
            kind, n = 'escudo', int(o['anim'])
        elif t == '17' and o.get('anim'):
            kind, n = 'casco', int(o['anim'])
        else:
            continue
        if n not in opts[kind] and drawable(kind, n) and not (kind == 'cuerpo' and race == 'elfoOscuro' and pale_skin(n)):
            opts[kind].append(n)
    opts['cabeza'] = [h for h in FACES[cls] if drawable('cabeza', h)]
    for kind, n in DEFAULT[cls].items():  # la de arranque primero, aunque obj.dat no la liste para la clase
        if n in opts[kind]:
            opts[kind].remove(n)
        opts[kind].insert(0, n)
    return opts


@lru_cache(None)
def names():
    """Nombre de cada dibujo: el del primer objeto de obj.dat que lo usa."""
    out = {}
    for o in objs().values():
        t = {'3': 'cuerpo', '2': 'arma', '16': 'escudo', '17': 'casco'}.get(o.get('objtype'))
        for k in ('numropaje', 'anim', 'razaenanaanim'):
            if t and o.get(k) and (t == 'cuerpo') == (k == 'numropaje'):
                out.setdefault((t, int(o[k])), re.sub(r'\s*\((E/G|H/E/EO)[^)]*\)', '', o['name']).strip())
    return out


def strip(kind, n, heading):
    """Tira de cuadros de una pieza mirando hacia `heading`. Devuelve la imagen y, para un cuerpo, el ancla de la cabeza."""
    T = ao.tables()
    tx, ty = TILE
    if kind in ('cabeza', 'casco'):
        d = T['heads' if kind == 'cabeza' else 'cascos'][str(n)]
        im = ao.image(d[heading])
        out = Image.new('RGBA', SIZE)
        out.alpha_composite(im, (HEAD[0] - im.width // 2 + d.get('offsetX', 0), HEAD[1] + d.get('offsetY', 0)))
        return out, None
    d = T[{'cuerpo': 'bodies', 'arma': 'armas', 'escudo': 'escudos'}[kind]][str(n)]
    count = len(ao.frames(d[heading]))
    out = Image.new('RGBA', (SIZE[0] * count, SIZE[1]))
    anchor = None
    for i in range(count):
        im = ao.image(d[heading], i)
        x = tx + 16 - im.width * 16 // 32
        y = ty + {'cuerpo': 32, 'arma': 28, 'escudo': 32}[kind] - im.height
        out.alpha_composite(im, (i * SIZE[0] + x, y))
        if kind == 'cuerpo' and i == 0:  # mismo cálculo que ao.character
            anchor = [x + im.width // 2 + d.get('headOffsetX', 0), y + im.height - 50 + d.get('headOffsetY', 0)]
    return out, anchor


def main():
    os.makedirs(OUT, exist_ok=True)
    classes, pieces = {}, {k: set() for k in ('cuerpo', 'cabeza', 'casco', 'arma', 'escudo')}
    for cls in CLASSES:
        opts = options(cls)
        classes[cls] = {'default': DEFAULT[cls], 'opciones': opts}
        for kind, ids in opts.items():
            pieces[kind].update(ids)
    classes['fantasma'] = {'default': DEFAULT['fantasma']}
    for kind, n in DEFAULT['fantasma'].items():
        pieces[kind].add(n)
    data = {k: {} for k in pieces}
    for kind, ids in pieces.items():
        for n in sorted(ids):
            entry = {'frames': [], 'n': names().get((kind, n), 'Fantasma' if n in (8, 500) else f'Cara {n}' if kind == 'cabeza' else f'{kind} {n}')}
            for view, hd in VIEWS:
                im, anchor = strip(kind, n, hd)
                im.save(os.path.join(OUT, f'{kind}-{n}-{view}.png'), optimize=True)
                entry['frames'].append(im.width // SIZE[0])
                if anchor:
                    entry.setdefault('ancla', {})[view] = [anchor[0] - HEAD[0], anchor[1] - HEAD[1]]
            data[kind][str(n)] = entry
    with open(os.path.join(OUT, 'equipo.json'), 'w', encoding='utf-8') as f:
        json.dump({'_doc': 'Generado por tools/arte/heroes.py. frames = cuadros por vista (you, foe, front); '
                           'ancla = cuánto correr cabeza y casco sobre ese cuerpo.',
                   'size': SIZE, 'tile': TILE, 'piezas': data, 'clases': classes}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print({k: len(v) for k, v in data.items()}, {c: {k: len(v) for k, v in d.get('opciones', {}).items()} for c, d in classes.items()})


if __name__ == '__main__':
    main()
