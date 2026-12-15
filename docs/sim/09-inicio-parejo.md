<!-- Fase 1 del balance (14/12): los dos arrancan con 3 de maná y 5 cartas, y qué compensación necesita el segundo.
     Ruido: con 20.000 partidas, "gana el que empieza" tiene ± 0,7 puntos (95 %); con 40.000, ± 0,5. Las clases, parecido.
     La lista de mejores y peores equipos tiene ± 7 puntos: no se usó para decidir. -->

# Inicio parejo: 3 de maná y 5 cartas para los dos

**Decisión:** inicio parejo y sin compensación. El que empieza gana el 54 %, así que quién empieza lo decide piedra, papel o tijera. Las variantes A, B y C quedaron solo medidas, no están en el motor.

Todas las filas usan las reglas actuales con `startMana=3`, `firstHand=5`, más la compensación de cada fila.

| Variante | Partidas | Gana el que empieza | Rondas | Mago | Clérigo | Guerrero | Asesino | Druida | Paladín |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hoy (3/4 cartas el primero, 4/5 el segundo) | 20000 | 49.2 % | 14.1 | 48.4 % | 47.2 % | 52.6 % | 53.0 % | 48.7 % | 50.1 % |
| Parejo, sin compensación | 40000 | 54.1 % ⚠ | 14.2 | 48.9 % | 47.5 % | 52.0 % | 53.2 % | 48.7 % | 49.7 % |
| A: el segundo roba 6 al empezar | 20000 | 53.0 % ⚠ | 14.1 | 48.9 % | 47.1 % | 52.1 % | 53.5 % | 48.9 % | 49.5 % |
| B1: el primero roba 3 en su 2.º turno | 20000 | 53.1 % ⚠ | 14.2 | 48.9 % | 47.2 % | 52.2 % | 53.1 % | 48.7 % | 49.9 % |
| B2: el primero roba 2 en su 2.º turno | 20000 | 51.8 % | 14.2 | 48.6 % | 47.7 % | 52.0 % | 53.2 % | 48.7 % | 49.7 % |
| C20: héroes del segundo con 20 de escudo | 20000 | 51.4 % | 14.3 | 48.7 % | 47.5 % | 52.3 % | 53.2 % | 48.5 % | 49.8 % |
| C30: héroes del segundo con 30 de escudo | 40000 | 50.8 % | 14.3 | 48.8 % | 47.1 % | 52.1 % | 53.5 % | 48.6 % | 49.9 % |
| C40: héroes del segundo con 40 de escudo | 20000 | 50.1 % | 14.3 | 48.8 % | 47.6 % | 52.4 % | 53.2 % | 48.2 % | 49.7 % |
| C60: héroes del segundo con 60 de escudo | 20000 | 48.0 % | 14.4 | 49.0 % | 47.8 % | 52.4 % | 53.3 % | 47.7 % | 49.8 % |

- El escudo inicial dura solo el primer turno del que empieza (se borra cuando empieza el turno del segundo, como todo escudo).
- Ninguna variante mueve las clases más allá del ruido: lo que cambia es solo quién gana por empezar.
