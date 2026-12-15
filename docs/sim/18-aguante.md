# Aguante: menos vida, menos curación, sangrado antes

"Todos tienen buen aguante todavía." Medido en modo a la vez, bot contra bot, equipos al azar de las 8 clases.
Script descartable (`_sustain.ts`): suma los eventos `hit`, `heal` y `shield` de cada partida. "Sanadores" = cuántos de los 6 héroes de la mesa son Clérigo, Paladín o Bardo.

Antes, por partida: 2.191 de vida en la mesa, 2.599 de daño (339 al escudo), 462 de curación. 10,7 rondas.

| Sanadores en la mesa | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Rondas, antes | 7,3 | 8,7 | 10,4 | 11,8 | 13,3 |
| Rondas, queda | 6,4 | 7,3 | 8,3 | 9,4 | 10,5 |

## Qué probé (6.000 a 12.000 partidas por fila, ruido ± 1 punto)

| Variante | Rondas | Curado | Mago | Clérigo | Guerrero | Asesino | Druida | Paladín | Cazador | Bardo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Antes | 10,7 | 462 | 48.0 | 48.7 | 52.1 | 54.0 | 50.1 | 48.5 | 48.7 | 50.0 |
| Curas −25 % | 10,3 | 303 | 49.6 | 42.4 ⚠ | 54.7 | 55.0 | 52.2 | 45.6 | 51.9 | 48.6 |
| Sangrado desde la 8 | 9,8 | 401 | 47.8 | 48.8 | 52.4 | 52.6 | 51.1 | 48.4 | 49.2 | 49.8 |
| Vida × 0,85 | 9,6 | 403 | 50.5 | 47.0 | 50.2 | 54.5 | 49.7 | 48.7 | 50.2 | 49.3 |
| Vida × 0,8 | 9,2 | 377 | 49.6 | 46.0 | 51.9 | 55.4 | 49.2 | 49.4 | 49.6 | 48.9 |
| **Vida × 0,85, sangrado desde la 8, curas abajo y más daño para los sanadores — queda** | 8,6 | 267 | 48.5 | 50.3 | 50.9 | 53.8 | 50.8 | 47.7 | 50.0 | 48.0 |

Lo que aprendí: bajar solo la curación casi no acorta la partida (10,7 → 10,3) y hunde al Clérigo.
Las mesas con sanadores duran más sobre todo porque esas clases pegan poco, no tanto por lo que curan.
Por eso la versión que queda baja la curación y a cambio les da daño a las cartas que curan.

## Qué cambió (RULES)

- `hpScale: .85`: Gnomo 260, Elfo 290, Elfo oscuro 300, Humano 320, Orco 360, Enano 380.
- Sangrado desde la ronda 8 (antes 10).
- Curar heridas 50 (+20 bajo el 50 %), antes 60. Himno sanador 50, antes 60.
- Luz sagrada 110 de daño y cura 20, antes 80 y 30. Golpe sagrado 100 de daño y cura 25, antes 80 y 40.
- Bendición cura 30, antes 20.
