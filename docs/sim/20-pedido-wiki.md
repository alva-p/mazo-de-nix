# Cambios pedidos leyendo la wiki (15/12)

Modo a la vez, bot contra bot, equipos al azar de las 8 clases. 12.000 partidas por fila (16.000 la última), ruido ± 1 punto.

## Reglas

- **Veneno como Kojin** (`poisonPerCard: 1.5`): cada carta que se juega en la ronda, de cualquiera, le saca 1,5 por pila a cada envenenado (redondeado). Se acumula y no baja solo; se cura con Curar veneno, Plegaria o Remover parálisis.
  La wiki de Kojin lo define igual: "Each hit or non-attack action makes every poisoned Kojin lose 1.5 Health per Poison stack."
- **Sangrado desde la ronda 12** (antes 8).
- **Contrahechizo** anula la próxima carta del rival, sea cual sea (antes solo Arcana). Como "Shell" de Kojin, que anula el primer golpe que recibe en la ronda.
- La única carta que paraliza es Paralizar: la Descarga deja Torpeza.

## Cartas

| Carta | Antes | Ahora |
| --- | --- | --- |
| Dardo mágico | 100, ignora 30 % del escudo | 80, ignora 20 % |
| Descarga eléctrica | 120, Paraliza si no hay escudo | 120, deja Torpeza |
| Paralizar | 2 de maná | 1 de maná (para no hundir al Mago) |
| Luz sagrada | 110, cura 20 | 90, cura 30 |
| Emboscada | 90 | 80 (el Asesino seguía en 55 %) |
| Curar heridas leves | 25 | 35 |
| Remover parálisis | 0 de maná, 10 de escudo | 1 de maná, 30 de escudo |
| Druida: Curar heridas leves | | Elemental de agua: 2 de maná, cura 30 a cada aliado |
| Druida: Tormenta de fuego | | Elemental de fuego (mismos números) |
| Paladín: Curar heridas leves | | Juicio: 1 de maná, 80 de daño (Fe) |

## Simulación

| Variante | Rondas | Mago | Clérigo | Guerrero | Asesino | Druida | Paladín | Cazador | Bardo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Veneno, sangrado 12, Contrahechizo, Luz, elementales, Juicio | 8,3 | 47.4 | 50.5 | 50.0 | 54.8 | 52.8 | 48.1 | 48.3 | 48.1 |
| + Dardo 80 / 20 % | 8,4 | 44.9 ⚠ | 51.6 | 50.7 | 54.7 | 52.9 | 48.0 | 49.2 | 48.1 |
| + Dardo 75 / 15 % | 8,5 | 44.7 ⚠ | 51.5 | 50.4 | 54.4 | 52.8 | 48.6 | 49.3 | 48.3 |
| + Dardo 80 / 20 % y Descarga 100 | 8,5 | 43.0 ⚠ | 51.7 | 51.3 | 53.9 | 53.3 | 49.1 | 49.4 | 48.4 |
| + Dardo 80 / 20 % y Descarga con Torpeza | 8,4 | 44.5 ⚠ | 51.8 | 50.3 | 54.3 | 53.0 | 48.8 | 49.1 | 48.2 |
| + Paralizar a 1 de maná | 8,4 | 47.5 | 51.4 | 49.3 | 55.0 | 52.9 | 48.1 | 48.7 | 47.1 |
| **+ Emboscada 80 — queda** | 8,5 | 47.8 | 51.1 | 49.6 | 53.7 | 53.3 | 47.9 | 49.1 | 47.6 |

Bajar el Dardo y la Descarga hunde al Mago (43 a 45 %): ya estaba en 47 %. Paralizar a 1 de maná lo devuelve.
El Elemental de agua da igual con 25 o 30 de curación (el bot casi no lo juega): queda en 30.
