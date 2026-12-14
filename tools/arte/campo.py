"""Campos de batalla en escala de AO: fondo del mapa y baldosa de cada héroe, sin pisar paredes, lava ni cosas que lo tapen.

AO_VENDOR=<aoweb>/frontend/public python3 tools/arte/campo.py              fondos, posiciones (mapas/mapas.json) y la Barca
AO_VENDOR=... python3 tools/arte/campo.py --buscar nix                     recorre el mapa entero y propone otro lugar
AO_VENDOR=... python3 tools/arte/campo.py --prueba DIR                     además dibuja los héroes encima (para revisar)
"""
import json
import os
import sys
from functools import lru_cache

from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import ao  # noqa: E402
import heroes  # noqa: E402
import mapas  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets')
AW, AH = 17, 8          # lo que se ve en la compu: 17×8 baldosas (una pantalla de AO es 17×13)
PX, PY = 5, 2           # baldosas de más alrededor para pantallas más grandes
YOU = [(4, 2), (6, 4), (4, 6)]      # baldosa de cada héroe dentro del recorte; el del medio adelantado
FOE = [(12, 2), (10, 4), (12, 6)]
# muelle: el pasillo de tablas tiene 2 baldosas de ancho; tu equipo en fila sobre él y los barcos frente a la punta
DOCK_YOU = [(3, 4), (5, 5), (7, 4)]
DOCK_FOE = [(12, 1), (14, 4), (12, 7)]
DOCK = '12040'          # hoja de las tablas del muelle de Banderbill
BARCA = 84              # cuerpo de la Barca (obj.dat de AO Libre: NumRopaje=84)
BOAT_SIZE, BOAT_TILE = (112, 66), (40, 34)  # la baldosa del barco queda abajo al centro del dibujo
# id, nombre, mapa, esquina del recorte (baldosas), modo: land = todos en tierra, dock = tu equipo en el muelle y el rival
# en barcos, any = tierra o agua. Los lugares salen de --buscar y se revisaron a ojo.
CAMPOS = [
    ('ullathorpe', 'Ullathorpe', 1, 16, 40, 'land'),
    ('nix', 'Nix', 34, 75, 34, 'land'),
    ('muelle', 'Muelle de Banderbill', 61, 59, 62, 'dock'),
    ('catacumbas', 'Catacumbas', 42, 68, 29, 'land'),
    ('inferno', 'Dungeon Inferno', 184, 22, 48, 'land'),
    ('veriil', 'Dungeon Veriil', 145, 16, 50, 'any'),
    ('minas', 'Minas de Hierro', 33, 14, 22, 'land'),
    ('cementerio', 'Cementerio de Viejas Glorias', 159, 31, 22, 'land'),
]


def water(g):  # rangos de HayAgua del cliente de AO
    return 1505 <= g <= 1520 or 5665 <= g <= 5680 or 13547 <= g <= 13562


@lru_cache(None)
def sheet_of(g):
    G = ao.tables()['graficos']
    f = G[ao.frames(g)[0]].get('numFile') if g and str(g) in G else None
    return f and str(f)


@lru_cache(None)
def grid(mid):
    """(libre/bloqueada/vacía, grh de la capa 1) por baldosa. aoweb guarda fila por fila."""
    m = json.load(open(os.path.join(ao.VENDOR, 'maps', f'mapa_{mid}.json'), encoding='utf-8'))
    W, H, cell, i = m['w'], m['h'], {}, 0
    for y in range(1, H + 1):
        for x in range(1, W + 1):
            v = m['d'][i]
            i += 1
            if v == 0:
                cell[x, y] = ('void', 0)
            elif v > 0:
                cell[x, y] = ('block', v - 100000) if v > 100000 else ('free', v)
            else:
                c = m['cx'][-v - 1]
                g = c.get('g')
                g1 = g if isinstance(g, int) else (g[0] if isinstance(g, list) and g and g[0] else 0)
                cell[x, y] = ('block' if c.get('b') or c.get('e') or c.get('o') or c.get('n') else 'free', g1)
    return W, H, cell


def kind(cell, x, y):
    k, g = cell.get((x, y), ('void', 0))
    if water(g):
        return 'water'
    if g and sheet_of(g) == sheet_of(5841):  # la lava de Inferno no se pisa
        return 'block'
    return k


@lru_cache(None)
def cells(g):
    """Baldosas (relativas a la suya) donde el dibujo tiene píxeles visibles: se dibuja desde su baldosa hacia arriba."""
    try:
        im = ao.image(g)
    except (KeyError, FileNotFoundError):
        return ()
    w, h = im.size
    a, px0, py0, out = im.getchannel('A'), 16 - w // 2, 32 - h, []
    for ty in range(-((h - 1) // 32) - 1, 1):
        for tx in range((px0 - 31) // 32, (px0 + w) // 32 + 1):
            crop = a.crop((tx * 32 - px0, ty * 32 - py0, tx * 32 - px0 + 32, ty * 32 - py0 + 32))
            if sum(v > 40 for v in crop.getdata()) > 80:
                out.append((tx, ty))
    return tuple(out)


@lru_cache(None)
def covered(mid):
    """Baldosas tapadas por árboles, paredes, techos u objetos."""
    _, _, tiles = mapas.load_map(mid)
    out = set()
    for (x, y), (g, o) in tiles.items():
        tall2 = g.get('2') and ao.image(g['2']).height > 32 if g.get('2') else False
        for gr in filter(None, [g.get('3'), g.get('4'), mapas.obj_grh(o) if o else None, g['2'] if tall2 else None]):
            out.update((x + tx, y + ty) for tx, ty in cells(gr))
    return out


def arena(mid, x0, y0, mode, gaps=(6, 7, 8, 5)):
    """Posiciones (relativas al recorte) de los dos equipos, o None si no entran ahí. gap = distancia entre equipos."""
    W, H, cell = grid(mid)
    cov = covered(mid)
    you_f, foe_f = (DOCK_YOU, DOCK_FOE) if mode == 'dock' else (YOU, FOE)
    for gap in gaps:
        foe = [(x + gap - 6, y) for x, y in foe_f]
        you_p = [(x0 + dx, y0 + dy) for dx, dy in you_f]
        foe_p = [(x0 + dx, y0 + dy) for dx, dy in foe]
        ky, kf = [kind(cell, *p) for p in you_p], [kind(cell, *p) for p in foe_p]
        if mode == 'land' and any(k != 'free' for k in ky + kf):
            continue
        if mode == 'dock' and (any(k != 'free' for k in ky) or any(k != 'water' for k in kf)
                               or any(sheet_of(cell[p][1]) != DOCK for p in you_p)):
            continue
        if mode == 'any' and any(k not in ('free', 'water') for k in ky + kf):
            continue
        if any((x, y) in cov or (x, y - 1) in cov for x, y in you_p + foe_p):
            continue
        boats = [(x, y) for x, y in you_p + foe_p if kind(cell, x, y) == 'water']
        if any(kind(cell, x + ax, y + ay) != 'water' or (x + ax, y + ay) in cov for x, y in boats for ax in (-1, 0, 1) for ay in (-2, -1, 0)):
            continue
        return you_f, foe, gap
    return None


def buscar(mid, mode, hint):
    """Recorre el mapa: prefiere lugares con cosas alrededor (sin tapar a nadie) y cerca de hint."""
    W, H, _ = grid(mid)
    _, _, tiles = mapas.load_map(mid)
    best = None
    for gap in (6, 7, 8, 5):
        for x0 in range(1, W - AW):
            for y0 in range(1, H - AH):
                if not arena(mid, x0, y0, mode, (gap,)):
                    continue
                decor = sum(bool(tiles.get((x0 + ax, y0 + ay)) and (tiles[x0 + ax, y0 + ay][0].get('3') or tiles[x0 + ax, y0 + ay][1]))
                            for ax in range(AW) for ay in range(AH))
                sc = min(decor, 25) * 2 - (abs(x0 - hint[0]) + abs(y0 - hint[1])) // 2 - abs(gap - 6) * 3
                if not best or sc > best[0]:
                    best = (sc, x0, y0, gap)
        if best:
            return best
    return None


def boat(heading):
    return ao.character(BARCA, None, heading, size=BOAT_SIZE, tile=BOAT_TILE)


def main():
    if len(sys.argv) > 2 and sys.argv[1] == '--buscar':
        for sid, name, mid, x0, y0, mode in CAMPOS:
            if sid == sys.argv[2]:
                print(name, buscar(mid, mode, (x0, y0)))
        return
    test = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == '--prueba' else None
    os.makedirs(os.path.join(ROOT, 'mapas'), exist_ok=True)
    for view, hd in (('you', ao.E), ('foe', ao.W)):
        boat(hd).save(os.path.join(ROOT, 'equipo', f'barca-{view}.png'), optimize=True)
    index = []
    for sid, name, mid, x0, y0, mode in CAMPOS:
        found = arena(mid, x0, y0, mode)
        assert found, f'{sid}: los héroes ya no entran en {x0},{y0}; probá --buscar {sid}'
        you, foe, _ = found
        _, _, cell = grid(mid)
        slot = lambda dx, dy: [dx + PX, dy + PY, int(kind(cell, x0 + dx, y0 + dy) == 'water')]
        im = mapas.render(mid, (x0 - PX, y0 - PY, AW + 2 * PX, AH + 2 * PY))
        path = f'mapas/{sid}.webp'
        im.save(os.path.join(ROOT, path), lossless=False, quality=90)
        index.append({'id': sid, 'name': name, 'background': path, 'map': mid, 'size': [AW + 2 * PX, AH + 2 * PY], 'view': [PX, PY, AW, AH],
                      'you': [slot(*p) for p in you], 'foe': [slot(*p) for p in foe]})
        if test:
            os.makedirs(test, exist_ok=True)
            for team, pos, hd in ((['mago', 'clerigo', 'guerrero'], index[-1]['you'], ao.E), (['asesino', 'druida', 'paladin'], index[-1]['foe'], ao.W)):
                for cls, (tx, ty, on_boat) in zip(team, pos):
                    d = heroes.DEFAULT[cls]
                    if on_boat:
                        im.alpha_composite(boat(hd), (tx * 32 + 16 - BOAT_SIZE[0] // 2, (ty + 1) * 32 - BOAT_SIZE[1]))
                    sx, lift = ((18 if hd == ao.W else -18), 10) if on_boat else (0, 0)
                    f = ao.character(d['cuerpo'], d.get('cabeza'), hd, d.get('arma'), d.get('escudo'), d.get('casco'), tile=(24, 68))
                    im.alpha_composite(f, (tx * 32 - 24 + sx, ty * 32 - 68 - lift))
            im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(os.path.join(test, f'{sid}.png'))
        print(sid, name, f'recorte {x0},{y0}', 'barcos:', sum(s[2] for s in index[-1]['you'] + index[-1]['foe']))
    with open(os.path.join(ROOT, 'mapas', 'mapas.json'), 'w', encoding='utf-8') as f:
        json.dump(index, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
