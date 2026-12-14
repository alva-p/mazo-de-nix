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

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets')
SND = 'catalogo/sonidos/{}.wav'

# Sonidos de AO Libre (números de Declares.bas y Hechizos.dat)
SOUNDS = {
    'swing': 2, 'impacto': 10, 'impacto2': 12, 'muerte': 11, 'escudo': 37, 'sacarArma': 25,
    'curarSacerdote': 214, 'resucitarSacerdote': 213,
}
# Efectos de AO usados por las cartas (número de FX, igual que en Hechizos.dat)
FX = [2, 3, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 20, 26, 33]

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
    'tormenta': dict(fx=7, wav=69, on='foes'),                   # Tormenta de Fuego
    'chispa': dict(fx=10, wav=111, on='target'),                 # Proyectil Mágico
    'contrahechizo': dict(fx=3, wav=16, on='trigger'),           # El Ojo del Demiurgo, al activarse
    'curarHeridas': dict(fx=9, wav=18, on='target'),             # Curar Heridas Graves
    'resucitar': dict(fx=9, wav=20, on='target'),                # Resucitar
    'luz': dict(fx=33, wav=19, on='target'),                     # Flecha Mágica
    'bendicion': dict(fx=20, wav=17, on='target'),               # Celeridad
    'plegaria': dict(fx=9, wav=110, on='target'),                # Devolver Movilidad
    'removerParalisis': dict(fx=2, wav=110, on='target'),        # Devolver Movilidad
    'curarVeneno': dict(fx=2, wav=16, on='target'),              # Antídoto Mágico
    'nube': dict(fx=3, wav=16, on='foes'),                       # Toxina
    'enredadera': dict(fx=12, wav=16, on='target'),              # Inmovilizar
    'trampaEspinas': dict(fx=12, wav=16, on='trigger'),          # Inmovilizar, al activarse
    'invisibilidad': dict(wav=16, on='self'),                    # Invisibilidad (AO no tiene efecto)
    'flecha': dict(fx=14, wav=10, on='target'),                  # Flecha
    'juramento': dict(fx=17, sound='escudo', on='self'),
    'grito': dict(fx=17, wav=112, on='allies'),                  # Fuerza
    'ultimoAliento': dict(fx=20, sound='resucitarSacerdote', on='trigger'),
    'tajo': dict(melee=True), 'embestida': dict(melee=True), 'martillo': dict(melee=True), 'pomo': dict(melee=True),
    'apunalar': dict(melee=True, hit='impacto2'), 'emboscada': dict(melee=True, hit='impacto2'),
    'corteProfundo': dict(melee=True, hit='impacto2'),
    'golpeSagrado': dict(melee=True, fx=9, wav=18, on='healed'),
}
# Dibujo de la carta: un ícono de objeto de AO o un cuadro de su efecto
ART = {
    'apocalipsis': ('fx', 13, 12), 'descarga': ('fx', 11, 7), 'tormenta': ('fx', 7, 8), 'paralizar': ('fx', 8, 5),
    'curarHeridas': ('fx', 9, 5), 'resucitar': ('fx', 9, 7), 'enredadera': ('fx', 12, 8), 'trampaEspinas': ('fx', 12, 10),
    'chispa': ('fx', 10, 4), 'grito': ('fx', 17, 4), 'bendicion': ('fx', 20, 3), 'nube': ('fx', 3, 1),
    'dardo': ('icon', 16057), 'contrahechizo': ('icon', 25060), 'luz': ('icon', 25016),
    'plegaria': ('icon', 16004), 'tajo': ('icon', 16052), 'embestida': ('icon', 20013), 'martillo': ('icon', 16051),
    'pomo': ('icon', 16055), 'flecha': ('icon', 25068), 'apunalar': ('icon', 25068), 'invisibilidad': ('icon', 25068),
    'emboscada': ('icon', 16052), 'corteProfundo': ('icon', 25068), 'curarVeneno': ('icon', 16000),
    'juramento': ('icon', 20010), 'golpeSagrado': ('icon', 16055), 'removerParalisis': ('icon', 20010),
    'ultimoAliento': ('icon', 20010),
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

    cards = {}
    for cid, a in CARDS.items():
        c = {k: v for k, v in a.items() if k in ('melee', 'on', 'shake', 'hit')}
        if 'fx' in a:
            c['fx'] = str(a['fx'])
        if 'wav' in a:
            c['sound'] = SND.format(a['wav'])
        if 'sound' in a:
            c['sound'] = SND.format(SOUNDS[a['sound']])
        if 'file' in a:
            c['sound'] = a['file']
        art = ART[cid]
        c['art'] = {'icon': f'{art[1]}.png'} if art[0] == 'icon' else {'fx': str(art[1]), 'frame': art[2]}
        cards[cid] = c

    eq = json.load(open(os.path.join(ROOT, 'equipo', 'equipo.json'), encoding='utf-8'))  # de heroes.py
    heroes = eq['clases']
    for name, h in heroes.items():
        if os.path.exists(os.path.join(ROOT, f'{name}.jpg')):
            h['portrait'] = f'{name}.jpg'
    equipo = {
        'path': 'equipo/{tipo}-{n}-{vista}.png', 'size': eq['size'], 'tile': eq['tile'],
        # crop: la caja que ocupa la figura en la mesa; draw: lo que se dibuja (más grande, para que el arma no se corte al pegar)
        'crop': [20, 46, 40, 54], 'draw': [4, 30, 72, 70],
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
