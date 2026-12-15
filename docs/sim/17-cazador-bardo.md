# Cazador y Bardo (modo a la vez)

`npm run sim -- --n 5 --set simultaneous=true`: 15680 partidas, los 56 equipos posibles de 8 clases contra todos.

- **Cazador** (Elfo, Acero, velocidad 42 + 3): premia actuar primero. Flecha certera (1 maná, 60, +30 % si actúa antes), Flecha élfica (1, 60, Torpeza),
  Flecha eléctrica (2, 90, ignora la mitad del escudo), Lluvia de flechas (2, 40 a todos), Tiro rápido (0, 20, +30 % si actúa antes).
- **Bardo** (Humano, Arcana, 35 + 2): cambia el orden. Canción de Celeridad (1, Celeridad a los aliados, 30 de escudo), Balada de Torpeza (1, 70, Torpeza),
  Acorde estridente (2, 60, Paraliza si actúa antes que el objetivo), Himno sanador (1, cura 60), Nota disonante (0, 25).

Primera versión: Cazador 64.6 %. Actuaba primero casi siempre y Flecha certera hacía 120 por 1 de maná. Se bajó el bono a +30 % y el daño de sus flechas;
el Bardo subió un poco (Balada 60 → 70, Himno 50 → 60).

| Clase | Gana |
| --- | --- |
| Mago | 47.2 % |
| Clérigo | 48.6 % |
| Guerrero | 51.8 % |
| Asesino | 54.3 % |
| Druida | 50.5 % |
| Paladín | 48.3 % |
| Cazador | 49.0 % |
| Bardo | 50.3 % |

Equipo A 50.2 % · equipo más rápido 49.5 % (con el Cazador de la primera versión, 57.5 %) · 10.6 rondas.
Ojo: el Asesino quedó cerca del borde (54.3 %).
Con turnos alternados y 8 clases el que empieza gana 55 %: ese modo ya no se balancea.
