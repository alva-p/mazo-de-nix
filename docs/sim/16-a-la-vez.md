# Modo a la vez (`rules.simultaneous`)

Los dos arman la ronda a escondidas y se resuelve del héroe más rápido al más lento. Está en el motor (`startRound`, `planError`, `resolveRound`, `botRound`);
el juego todavía usa turnos alternados. `npm run sim -- --n 20 --set simultaneous=true` y `npx tsx packages/sim/src/velocidad.ts --n 20` (8000 partidas).

Reglas de la resolución:
- Primero se ponen los escudos de todas las cartas jugadas y el Juramento, después cada carta por velocidad (empate al azar; las de un mismo héroe en el orden elegido).
- Si el objetivo cayó, la carta va al primero que quede. Si ya no se puede jugar (Inmovilizado, sin objetivo), se pierde con su maná.
- Sangrado y vidas de Fantasma les tocan a los dos antes de ver quién perdió; si caen los dos juntos, se sortea.
- Las cartas preparadas siguen igual: se activan con la próxima carta del rival que las dispare, en esta ronda o la siguiente.

| | Turnos alternados | A la vez |
| --- | --- | --- |
| Gana el lado A / el que empieza | 52.0 % | 49.8 % |
| Gana el equipo más rápido | 49.1 % | 48.0 % |
| Rondas promedio | 11.0 | 11.2 |
| Mago | 49.4 % | 47.9 % |
| Clérigo | 50.1 % | 50.2 % |
| Guerrero | 51.1 % | 51.6 % |
| Asesino | 50.5 % | 51.4 % |
| Druida | 48.8 % | 49.6 % |
| Paladín | 50.1 % | 49.1 % |

Todas las clases quedan en la meta (45–55 %) sin tocar cartas. Pero **ser más rápido no ayuda**: las razas rápidas (Gnomo 300, Elfo 340) tienen menos vida que las lentas (Enano 450).
Para que la velocidad sea una decisión hacen falta cartas que la cambien o que premien actuar antes o después.
En el prototipo anterior el equipo A ganaba 45 %: el sangrado le tocaba primero y la partida terminaba antes de que le tocara al otro.

## Orden fijo y velocidad por clase (15/12)

- `startRound` fija `S.order`: los 6 héroes del más rápido al más lento, con los empates sorteados ahí. Se puede mostrar antes de elegir y no cambia durante la ronda.
- Velocidad = raza + clase (`CLASSES.speed`, solo en el modo a la vez): Asesino +3 (41), Paladín −2 (33).
- Estados **Celeridad** y **Torpeza** (±20 %): se ponen en una ronda y cuentan para el orden de la siguiente (`fx.haste`, `fx.slow`).
  `fx.bonusFirst` da más daño si el lanzador actúa antes que el objetivo. Todavía ninguna carta los usa.
- Paralizar ("falla si el objetivo es más rápido") usa el orden de la ronda.

| | A la vez |
| --- | --- |
| Gana el equipo A | 50.1 % |
| Gana el equipo más rápido | 49.8 % |
| Mago / Clérigo / Guerrero | 47.9 % / 49.8 % / 51.3 % |
| Asesino / Druida / Paladín | 51.8 % / 50.8 % / 48.4 % |

Sigue sin importar ser rápido porque nada lo premia todavía: eso llega con las cartas del Cazador y el Bardo.
