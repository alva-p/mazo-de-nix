"""Lectura de gráficos de Argentum Online (formato JSON de aoweb) y composición de personajes.

Uso como librería desde los otros scripts de tools/arte. VENDOR apunta a frontend/public de un clon de
https://github.com/dcatanzaro/aoweb (revisión f55f026); los gráficos son de AO y su licencia es libre
(AO Libre los publica bajo AGPL-3.0; ver assets/Creditos-AO.txt).
"""
import json
import os
import urllib.error
import urllib.request
from functools import lru_cache

from PIL import Image

VENDOR = os.environ.get('AO_VENDOR', '')
N, S, E, W = '1', '2', '3', '4'  # direcciones como las numera aoweb (norte, sur, este, oeste)


def _init(name):
    with open(os.path.join(VENDOR, 'init', name), encoding='utf-8') as f:
        return json.load(f)


@lru_cache(None)
def tables():
    return {k: _init(k + '.json') for k in ('graficos', 'bodies', 'heads', 'armas', 'escudos', 'cascos', 'fxs')}


AOLIBRE = 'https://raw.githubusercontent.com/ao-libre/ao-cliente/7d32d61759d6b95069aba72ae12bed03c1d13700/Graficos/'


@lru_cache(None)
def sheet(num):
    path = os.path.join(VENDOR, 'graphics', f'{num}.png')
    if not os.path.exists(path):
        # aoweb no trae todos los gráficos: el resto sale del cliente de AO Libre (misma numeración)
        path = os.path.join(VENDOR, '..', '..', '..', 'aolibre-graficos', f'{num}.png')
        if not os.path.exists(path):
            os.makedirs(os.path.dirname(path), exist_ok=True)
            for ext in ('png', 'PNG'):
                try:
                    urllib.request.urlretrieve(f'{AOLIBRE}{num}.{ext}', path)
                    break
                except urllib.error.HTTPError:
                    continue
            else:
                raise FileNotFoundError(f'gráfico {num} no está en aoweb ni en AO Libre')
    im = Image.open(path).convert('RGBA')
    # AO usaba el negro puro como color transparente; algunos PNG lo conservan
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][:3] == (0, 0, 0):
                px[x, y] = (0, 0, 0, 0)
    return im


def frames(grh):
    """Lista de grh simples (un cuadro cada uno) de un grh, animado o no."""
    g = tables()['graficos'][str(grh)]
    if g['numFrames'] > 1:
        return [str(g['frames'][str(i + 1)]) for i in range(g['numFrames'])]
    return [str(grh)]


def image(grh, frame=0):
    """Recorte del cuadro `frame` de un grh."""
    fg = tables()['graficos'][frames(grh)[frame % len(frames(grh))]]
    return sheet(fg['numFile']).crop((fg['sX'], fg['sY'], fg['sX'] + fg['width'], fg['sY'] + fg['height']))


def character(body, head, heading, weapon=None, shield=None, helmet=None, frame=0, size=(80, 100), tile=(24, 76)):
    """Personaje de pie (cuadro 0 de caminar = quieto en AO), con la misma ubicación que usa aoweb.

    tile: esquina superior izquierda de la baldosa de 32×32 donde está parado, dentro del lienzo.
    """
    T = tables()
    out = Image.new('RGBA', size)
    tx, ty = tile

    def put(img, x, y):
        out.alpha_composite(img, (tx + x, ty + y))

    bd = T['bodies'][str(body)]
    b = image(bd[heading], frame)
    bx, by = 16 - b.width * 16 // 32, 32 - b.height
    layers = []
    layers.append((b, bx, by))
    if head:
        h = image(T['heads'][str(head)][heading])
        hx = bx + b.width // 2 - h.width // 2 + bd.get('headOffsetX', 0)
        hy = by + b.height - 50 + bd.get('headOffsetY', 0)
        layers.append((h, hx, hy))
        if helmet:
            cd = T['cascos'][str(helmet)]
            c = image(cd[heading])
            cx = bx + b.width // 2 - c.width // 2 + bd.get('headOffsetX', 0) + cd.get('offsetX', 0)
            cy = by + b.height - 50 + bd.get('headOffsetY', 0) + cd.get('offsetY', 0)
            layers.append((c, cx, cy))
    if weapon:
        a = image(T['armas'][str(weapon)][heading], frame)
        layers.append((a, 16 - a.width * 16 // 32, 28 - a.height))
    if shield:
        e = image(T['escudos'][str(shield)][heading], frame)
        layers.append((e, 16 - e.width * 16 // 32, 32 - e.height))
    # mirando al norte el arma y el escudo van detrás del cuerpo
    if heading == N:
        layers = layers[3 if helmet else 2:] + layers[:3 if helmet else 2]
    for img, x, y in layers:
        put(img, x, y)
    return out


def fx_strip(fx_id):
    """Tira horizontal de un efecto (fxs.json): todos los cuadros del mismo tamaño, anclados abajo y centrados."""
    T = tables()
    fd = T['fxs'][str(fx_id)]
    imgs = [image(fd['grh'], i) for i in range(len(frames(fd['grh'])))]
    w = max(i.width for i in imgs)
    h = max(i.height for i in imgs)
    out = Image.new('RGBA', (w * len(imgs), h))
    for k, im in enumerate(imgs):
        out.alpha_composite(im, (k * w + (w - im.width) // 2, h - im.height))
    return out, len(imgs), (w, h), (fd.get('offsetX', 0), fd.get('offsetY', 0))
