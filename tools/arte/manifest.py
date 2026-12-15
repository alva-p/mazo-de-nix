"""Arma las tiras de efectos (assets/fx/) y escribe assets/manifest.json.

AO_VENDOR=<aoweb>/frontend/public python3 tools/arte/manifest.py
El manifiesto es lo único que lee el juego: se puede retocar a mano, pero si se vuelve a correr este
script se regenera desde las tablas de acá.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import ao  # noqa: E402
from PIL import Image  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets')
SND = 'catalogo/sonidos/{}.wav'

# Sonidos de AO Libre (números de Declares.bas y Hechizos.dat)
SOUNDS = {
    'swing': 2, 'impacto': 10, 'impacto2': 12, 'muerte': 11, 'escudo': 37, 'sacarArma': 25,
    'curarSacerdote': 214, 'resucitarSacerdote': 213,
}
# Efectos de AO usados por las cartas (número de FX, igual que en Hechizos.dat)
FX = [1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 20, 21, 26, 30, 32, 33, 34, 35]  # 30: el tajo del crítico (main.ts)

# Efectos propios (generados con ChatGPT a partir de docs/prompts-animaciones.md, ya en assets/fx/fx-<clave>.png).
#   offset: esquina del cuadro respecto de la baldosa del héroe, como en AO; desde: lado del que viene el golpe en el dibujo
#   (el juego lo espeja si quien la juega está del otro lado)
OWN_FX = {
    'tajo': dict(frames=6, fps=14, offset=[-16, -32], desde='left'),
    'lluvia': dict(frames=12, fps=12, offset=[-48, -118], desde='right'),
    'notas': dict(frames=8, fps=10, offset=[-16, -44]),
    'carga': dict(frames=8, fps=14, offset=[-8, -30]),     # antes de cada hechizo de Arcana (main.ts)
    'escudo': dict(frames=8, fps=10, offset=[-32, -50]),
    # tanda 2: los dispara main.ts según los eventos de la partida
    'critico': dict(frames=6, fps=12, offset=[-32, -48], desde='left'),
    'bloqueo': dict(frames=6, fps=12, offset=[-16, -32], desde='left'),
    'frena': dict(frames=6, fps=12, offset=[-16, -32]),
    'veneno': dict(frames=6, fps=12, offset=[-8, -24]),
    'sangrado': dict(frames=6, fps=12, offset=[-8, -24]),
    'fantasma': dict(frames=10, fps=10, offset=[-16, -58]),
    'sale': dict(frames=8, fps=12, offset=[-16, -58]),
    'paralizado': dict(frames=8, fps=10, offset=[-16, -52]),
    'contrahechizo': dict(frames=8, fps=12, offset=[-32, -48], desde='left'),
    'celeridad': dict(frames=6, fps=12, offset=[-16, -32]),
    'torpeza': dict(frames=6, fps=12, offset=[-16, -28]),
    'flecha': dict(frames=1, fps=1, offset=[0, 0]),     # viaja del arquero al objetivo (shoot en main.ts)
}

# Cómo se ve y se escucha cada carta.
#   fx: efecto sobre `on` (target = el objetivo, self = quien la juega, foes = enemigos golpeados, allies = aliados,
#       healed = los curados, trigger = el héroe sobre el que se activa la preparada)
#   melee: el héroe se lanza contra el objetivo con el sonido del arma
#   wav: sonido del hechizo (número de WAV de AO Libre)
CARDS = {
    'dardo': dict(fx=15, wav=114, on='target'),                  # Dardo Mágico
    'descarga': dict(fx=11, wav=113, on='target'),               # Descarga Eléctrica
    'paralizar': dict(fx=8, wav=16, on='target'),                # Paralizar
    'apocalipsis': dict(fx=13, file='sonidos/apocalipsis.wav', on='target', shake=True),  # recortado del video que pasó el usuario (FuriusAO, seg. 7,2)
    'tormenta': dict(fx=16, wav=69, on='foes'),                  # Elemental de fuego: el torbellino de fuego de AO
    'chispa': dict(fx=10, wav=111, on='target'),                 # Proyectil Mágico
    'contrahechizo': dict(fx='contrahechizo', wav=16, on='trigger'),           # El Ojo del Demiurgo, al activarse
    'curarHeridas': dict(fx=9, wav=18, on='target'),             # Curar Heridas Graves
    'resucitar': dict(fx=9, wav=20, on='target'),                # Resucitar
    'luz': dict(fx=33, wav=19, on='target'),                     # Flecha Mágica
    'bendicion': dict(fx=20, wav=17, on='target'),               # Celeridad
    'plegaria': dict(fx=9, wav=110, on='target'),                # Devolver Movilidad
    'removerParalisis': dict(fx=2, wav=110, on='target'),        # Devolver Movilidad
    'curarVeneno': dict(fx=2, wav=16, on='target'),              # Antídoto Mágico
    'nube': dict(fx=1, wav=16, on='foes'),                       # la nube verde de AO
    'enredadera': dict(fx=12, wav=16, on='target'),              # Inmovilizar
    'trampaEspinas': dict(fx=35, wav=16, on='trigger'),          # las púas de Drenar, para no confundirla con la Enredadera
    'invisibilidad': dict(fx=21, wav=16, on='self'),             # Invisibilidad: el humo fantasmal de AO
    'flecha': dict(proyectil=True, fx=14, wav=10, on='target'),                  # Flecha
    'juramento': dict(fx='escudo', sound='escudo', on='self'),
    'grito': dict(fx=17, wav=112, on='allies'),                  # Fuerza
    'ultimoAliento': dict(fx=34, sound='resucitarSacerdote', on='trigger'),  # el pilar dorado de AO
    'tajo': dict(melee=True, fx='tajo', on='target'), 'embestida': dict(melee=True, fx='tajo', on='target'), 'martillo': dict(melee=True, fx='tajo', on='target'),
    'pomo': dict(melee=True, fx='tajo', on='target'), 'apunalar': dict(melee=True, hit='impacto2', fx='tajo', on='target'), 'emboscada': dict(melee=True, hit='impacto2', fx='tajo', on='target'),
    'corteProfundo': dict(melee=True, hit='impacto2', fx=30, on='target'),  # el tajo de sangre de AO
    'golpeSagrado': dict(melee=True, fx=9, wav=18, on='healed'),
    # Cazador
    'flechaCertera': dict(proyectil=True, fx=14, wav=10, on='target'),          # Flecha
    'flechaElfica': dict(proyectil=True, fx=14, wav=65, on='target'),           # Flecha Élfica
    'flechaElectrica': dict(proyectil=True, fx=32, wav=19, on='target'),        # Flecha Eléctrica
    'lluviaFlechas': dict(fx='lluvia', wav=10, on='foes'),
    'tiroRapido': dict(proyectil=True, fx=14, wav=10, on='target'),
    # Bardo (AO no tiene sonidos de instrumento: van los de los hechizos)
    # las notas se tiñen por carta (tint)
    'cancionCeleridad': dict(fx='notas', tint='#ffd84a', wav=17, on='allies'),
    'baladaTorpeza': dict(fx='notas', tint='#a77bff', wav=17, on='target'),
    'acordeEstridente': dict(fx='notas', tint='#ff5a4a', wav=16, on='target'),
    'elementalAgua': dict(fx=6, wav=17, on='allies'),           # Invocar Elemental de Agua: la columna de agua de AO
    'juicio': dict(fx=26, wav=27, on='target'),                  # Ira de Dios
    'curarLeves': dict(fx=9, wav=17, on='target'),              # Curar Heridas Leves (en AO no tiene efecto; va el de Graves)
    'notaDisonante': dict(fx='notas', tint='#5ac8ff', wav=111, on='target'),
}
# Dibujo de la carta: un ícono de objeto de AO o un cuadro de su efecto
ART = {
    'apocalipsis': ('fx', 13, 12), 'descarga': ('fx', 11, 7), 'tormenta': ('npc', 153), 'paralizar': ('fx', 8, 5),
    'curarHeridas': ('fx', 9, 5), 'resucitar': ('fx', 9, 7), 'enredadera': ('fx', 12, 8), 'trampaEspinas': ('icon', 16048),
    'chispa': ('fx', 10, 4), 'grito': ('fx', 17, 4), 'bendicion': ('fx', 20, 3), 'nube': ('fx', 3, 1),
    'dardo': ('icon', 16057), 'contrahechizo': ('icon', 25060), 'luz': ('icon', 25016),
    'plegaria': ('icon', 16004), 'tajo': ('icon', 16052), 'embestida': ('icon', 20013), 'martillo': ('icon', 16051),
    'pomo': ('icon', 16055), 'flecha': ('icon', 16068), 'apunalar': ('icon', 16054), 'invisibilidad': ('icon', 25068),
    # cada carta del Asesino con su daga: Flecha +1, Daga +3, Cuchillas, Daga +4; Curar veneno, el pergamino del Antídoto Mágico
    'emboscada': ('icon', 16072), 'corteProfundo': ('icon', 16089), 'curarVeneno': ('icon', 22031),
    'juramento': ('icon', 20010), 'golpeSagrado': ('icon', 16055), 'removerParalisis': ('icon', 22013),
    'ultimoAliento': ('icon', 22052), 'juicio': ('icon', 16058),
    # los elementales de AO (NPC, cuerpo de frente)
    'elementalAgua': ('npc', 541),
    # Flecha, Flecha +3, Flecha +2, Arco de Cazador, Arco Simple; Laúd Mágico, Flauta Élfica, Laúd Élfico, Flauta Mágica
    'flechaCertera': ('icon', 16065), 'flechaElfica': ('icon', 16066), 'flechaElectrica': ('icon', 16067),
    'lluviaFlechas': ('icon', 16006), 'tiroRapido': ('icon', 16062),
    'cancionCeleridad': ('icon', 22035), 'baladaTorpeza': ('icon', 16049), 'acordeEstridente': ('icon', 16050),
    'notaDisonante': ('icon', 22035), 'curarLeves': ('fx', 9, 3),
}


def main():
    os.makedirs(os.path.join(ROOT, 'fx'), exist_ok=True)
    fx = {}
    for i in FX:
        strip, n, (w, h), (ox, oy) = ao.fx_strip(i)
        path = f'fx/fx-{i}.png'
        strip.save(os.path.join(ROOT, path))
        speed = ao.tables()['graficos'][str(ao.tables()['fxs'][str(i)]['grh'])].get('speed', 85)
        fx[str(i)] = {'sheet': path, 'frame': [w, h], 'frames': n, 'fps': round(1000 / speed, 1), 'offset': [ox, oy]}
    for k, o in OWN_FX.items():
        path = f'fx/fx-{k}.png'
        w, h = Image.open(os.path.join(ROOT, path)).size
        fx[k] = {'sheet': path, 'frame': [w // o['frames'], h], 'frames': o['frames'], 'fps': o['fps'], 'offset': o['offset'], **({'desde': o['desde']} if 'desde' in o else {})}

    cards = {}
    for cid, a in CARDS.items():
        c = {k: v for k, v in a.items() if k in ('melee', 'on', 'shake', 'hit', 'tint', 'proyectil')}
        if 'fx' in a:
            c['fx'] = str(a['fx'])
        if 'wav' in a:
            c['sound'] = SND.format(a['wav'])
        if 'sound' in a:
            c['sound'] = SND.format(SOUNDS[a['sound']])
        if 'file' in a:
            c['sound'] = a['file']
        art = ART[cid]
        if art[0] == 'npc':
            b = ao.tables()['bodies'][str(art[1])]['3']
            ao.image(b, 0).save(os.path.join(ROOT, f'npc-{art[1]}.png'))
            c['art'] = {'icon': f'npc-{art[1]}.png'}
        else:
            c['art'] = {'icon': f'{art[1]}.png'} if art[0] == 'icon' else {'fx': str(art[1]), 'frame': art[2]}
        if art[0] == 'icon' and not os.path.exists(os.path.join(ROOT, f'{art[1]}.png')):
            ao.sheet(art[1]).save(os.path.join(ROOT, f'{art[1]}.png'))  # ícono de inventario de AO, con el negro ya transparente
        cards[cid] = c

    eq = json.load(open(os.path.join(ROOT, 'equipo', 'equipo.json'), encoding='utf-8'))  # de heroes.py
    heroes = eq['clases']
    for name, h in heroes.items():
        if os.path.exists(os.path.join(ROOT, f'{name}.jpg')):
            h['portrait'] = f'{name}.jpg'
    equipo = {
        'path': 'equipo/{tipo}-{n}-{vista}.png', 'size': eq['size'], 'tile': eq['tile'],
        # crop: la caja que ocupa la figura en la mesa; draw: lo que se dibuja (más grande, para que el arma no se corte al pegar)
        'crop': [20, 46, 40, 54], 'draw': [4, 22, 72, 78],
        'piezas': eq['piezas'],
    }

    manifest = {
        '_doc': 'Todo el arte y el sonido del juego: el código nunca nombra archivos sueltos. Rutas relativas a assets/. '
                'Generado por tools/arte/manifest.py. Origen: Argentum Online Libre y aoweb (gráficos libres, AGPL-3.0); ver Creditos-AO.txt.',
        'view': 'front',
        'heroes': heroes,
        'equipo': equipo,
        'fx': fx,
        'sounds': {k: SND.format(v) for k, v in SOUNDS.items()},
        'cards': cards,
        'maps': json.load(open(os.path.join(ROOT, 'mapas', 'mapas.json'), encoding='utf-8')) if os.path.exists(os.path.join(ROOT, 'mapas', 'mapas.json')) else [],
    }
    for tipo, ps in equipo['piezas'].items():
        for n in ps:
            for vista in ('you', 'foe', 'front'):
                assert os.path.exists(os.path.join(ROOT, equipo['path'].format(tipo=tipo, n=n, vista=vista))), (tipo, n, vista)
    for k, v in manifest['sounds'].items():
        assert os.path.exists(os.path.join(ROOT, v)), v
    for c in cards.values():
        assert 'sound' not in c or os.path.exists(os.path.join(ROOT, c['sound'])), c
    with open(os.path.join(ROOT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(len(fx), 'efectos,', len(cards), 'cartas,', len(heroes), 'figuras')


if __name__ == '__main__':
    main()
