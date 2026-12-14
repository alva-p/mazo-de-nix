"""Dibuja fondos de mesa a partir de los mapas de AO (formato de aoweb).

AO_VENDOR=<aoweb>/frontend/public python3 tools/arte/mapas.py            genera los fondos de ESCENAS
AO_VENDOR=... python3 tools/arte/mapas.py --vista 34 61 40                mapas enteros achicados, para elegir recortes
"""
import json
import os
import sys

from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import ao  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets')
# id, nombre a mostrar, mapa, recorte en baldosas (x, y, ancho, alto); x e y empiezan en 1
ESCENAS = [
    ('ullathorpe', 'Ullathorpe', 1, (30, 30, 30, 14)),
    ('nix', 'Nix', 34, (8, 28, 30, 14)),
    ('muelle', 'Muelle de Banderbill', 61, (50, 38, 30, 14)),
    ('catacumbas', 'Catacumbas', 42, (17, 69, 30, 14)),
    ('inferno', 'Dungeon Inferno', 184, (28, 22, 30, 14)),
    ('veriil', 'Dungeon Veriil', 145, (33, 17, 30, 14)),
    ('minas', 'Minas de Hierro', 33, (13, 15, 30, 14)),
    ('cementerio', 'Cementerio de Viejas Glorias', 159, (30, 30, 30, 14)),
]


def load_map(mid):
    with open(os.path.join(ao.VENDOR, 'maps', f'mapa_{mid}.json'), encoding='utf-8') as f:
        m = json.load(f)
    W, H = m['w'], m['h']
    tiles = {}
    i = 0
    for x in range(1, W + 1):
        for y in range(1, H + 1):
            v = m['d'][i]
            i += 1
            if v == 0:
                continue
            if v > 100000:
                tiles[x, y] = ({'1': v - 100000}, None)
            elif v > 0:
                tiles[x, y] = ({'1': v}, None)
            else:
                c = m['cx'][-v - 1]
                g = c.get('g')
                if isinstance(g, int):
                    g = {'1': g}
                elif isinstance(g, list):
                    g = {str(k + 1): n for k, n in enumerate(g) if n is not None}
                tiles[x, y] = (g or {}, c.get('o', {}).get('i'))
    return W, H, tiles


_objs = None


def obj_grh(i):
    global _objs
    if _objs is None:
        with open(os.path.join(ao.VENDOR, 'init', 'objs.json'), encoding='utf-8') as f:
            _objs = json.load(f)
    o = _objs.get(str(i))
    return int(o['grhIndex']) if o and o.get('grhIndex') else None


def render(mid, box=None):
    """Imagen del mapa (o del recorte box=(x, y, w, h) en baldosas), en píxeles de AO (32 por baldosa)."""
    W, H, tiles = load_map(mid)
    x0, y0, bw, bh = box or (1, 1, W, H)
    pad = 6  # baldosas extra alrededor: árboles y techos de afuera que asoman en el recorte
    out = Image.new('RGBA', (bw * 32, bh * 32), (0, 0, 0, 255))

    def draw(grh, x, y, center):
        try:
            im = ao.image(grh)
        except (KeyError, FileNotFoundError):
            return
        px, py = (x - x0) * 32, (y - y0) * 32
        if center:
            px, py = px + 16 - im.width // 2, py + 32 - im.height
        out.alpha_composite(im, (px, py)) if 0 <= px and 0 <= py and px + im.width <= out.width and py + im.height <= out.height \
            else paste_clip(out, im, px, py)

    rng = [(x, y) for y in range(y0 - pad, y0 + bh + pad) for x in range(x0 - pad, x0 + bw + pad) if (x, y) in tiles]
    for layer, center in (('1', False), ('2', True)):
        for x, y in rng:
            g = tiles[x, y][0].get(layer)
            if g:
                draw(g, x, y, center)
    for x, y in rng:  # por filas: objetos y capa 3 (árboles, paredes)
        o = tiles[x, y][1]
        if o and obj_grh(o):
            draw(obj_grh(o), x, y, True)
        g = tiles[x, y][0].get('3')
        if g:
            draw(g, x, y, True)
    for x, y in rng:
        g = tiles[x, y][0].get('4')
        if g:
            draw(g, x, y, True)
    return out


def paste_clip(out, im, px, py):
    l, t = max(0, -px), max(0, -py)
    r, b = min(im.width, out.width - px), min(im.height, out.height - py)
    if r > l and b > t:
        out.alpha_composite(im.crop((l, t, r, b)), (px + l, py + t))


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--vista':
        dest = os.environ.get('VISTA_DIR', '.')
        for mid in sys.argv[2:]:
            im = render(int(mid))
            im.convert('RGB').resize((800, 800), Image.LANCZOS).save(os.path.join(dest, f'mapa-{mid}.jpg'), quality=85)
            print('vista', mid)
    else:
        os.makedirs(os.path.join(ROOT, 'mapas'), exist_ok=True)
        index = []
        for sid, name, mid, box in ESCENAS:
            path = f'mapas/{sid}.webp'
            render(mid, box).save(os.path.join(ROOT, path), lossless=False, quality=88)
            index.append({'id': sid, 'name': name, 'background': path, 'map': mid})
            print(sid, name)
        with open(os.path.join(ROOT, 'mapas', 'mapas.json'), 'w', encoding='utf-8') as f:
            json.dump(index, f, ensure_ascii=False, indent=1)
