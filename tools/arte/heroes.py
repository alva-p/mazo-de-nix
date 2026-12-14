"""Genera las figuras quietas de cada clase y el fantasma en assets/heroes/.

AO_VENDOR=<aoweb>/frontend/public python3 tools/arte/heroes.py
Cada figura: <clase>-you.png (mira a la derecha), <clase>-foe.png (mira a la izquierda) y <clase>-front.png.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import ao  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'heroes')
# cuerpo (ropaje de obj.dat), cabeza, arma, escudo, casco
HEROES = {
    'mago': dict(body=23, head=401, weapon=6, helmet=7),           # Túnica de Mago Oscuro (E/G), Vara de Mago, Sombrero Mágico
    'clerigo': dict(body=92, head=1, weapon=4),                    # Manto de Sacerdote del Imperio, Garrote
    'guerrero': dict(body=54, head=301, weapon=19, shield=4, helmet=1),  # Placas Completa (E/G), Hacha de Bárbaro, Escudo de Hierro, Casco de Hierro
    'asesino': dict(body=140, head=201, weapon=38, helmet=9),      # Túnica Negra, Cuchillas, Capucha de Cazador
    'druida': dict(body=339, head=101, weapon=9),                  # Brial del Bosque, Bastón Nudoso
    'paladin': dict(body=191, head=301, weapon=28, shield=1, helmet=8),  # Placas Completa +2 (E/G), Martillo de Guerra, Escudo Imperial, Casco de Plata
    'fantasma': dict(body=8, head=500),                            # el fantasma de AO
}

# caras para elegir en cada clase (cabezas de AO de la misma raza: hombres y mujeres); la primera es la de HEROES
FACES = {
    'mago': [401, 403, 405, 410, 470, 472, 474],
    'clerigo': [1, 3, 5, 7, 70, 72, 74, 76],
    'guerrero': [301, 303, 305, 313, 370, 374],
    'asesino': [201, 203, 207, 270, 274],
    'druida': [101, 103, 105, 110, 113, 170, 172, 176],
    'paladin': [301, 307, 310, 370, 374],
}
VIEWS = (('you', ao.E), ('foe', ao.W), ('front', ao.S))


def save(eq, head, prefix):
    for tag, hd in VIEWS:
        ao.character(eq['body'], head, hd, eq.get('weapon'), eq.get('shield'), eq.get('helmet')).save(f'{prefix}-{tag}.png')


if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'caras'), exist_ok=True)
    for name, eq in HEROES.items():
        save(eq, eq['head'], os.path.join(OUT, name))
        for head in FACES.get(name, [])[1:]:
            save(eq, head, os.path.join(OUT, 'caras', f'{name}-{head}'))
    print('figuras en', os.path.normpath(OUT))
