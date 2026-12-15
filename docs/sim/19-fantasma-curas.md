# Fantasma por cartas de la ronda y curas como en AO

Lo que se vio jugando (15/12): el Clérigo rival quedó Fantasma con 3 vidas, siguió jugando la ronda siguiente y se tiró Resucitar a sí mismo.

## Cambios

- **Fantasma, modo a la vez**: cada carta que se juega en la ronda, de cualquiera de los dos, le saca 1 vida a cada Fantasma (si la juega él o lo atacan, como antes: 1 o 2, no se suma). Ya no pierde otra al final por no jugar.
  Con 3 vidas aguanta unas pocas cartas: si cae a mitad de ronda, a lo sumo llega a la siguiente con alguna vida.
- **Resucitar** no puede elegir al que la juega.
- **Curar heridas graves** (1 de maná, 70) queda solo para el Clérigo.
  **Curar heridas leves** (nueva, 1 de maná, 25) para Paladín, Druida y Bardo, con el sonido de AO (wav 17).
  El Druida la lleva en lugar de Curar veneno, que pasa a ser su carta extra; el Bardo, en lugar del Himno sanador, que se borró.
  En AO, Leves cura 5 a 15 y Graves 20 a 50.
- Balada de Torpeza 80 (antes 70), para el Bardo que perdió curación.
- Los mazos del Paladín y el Druida se cambian con la regla `kits` (la tabla de clases queda igual a la del prototipo).

## Simulación (modo a la vez, 10.000 a 16.000 partidas por fila, ruido ± 1 punto)

| Variante | Rondas | Mago | Clérigo | Guerrero | Asesino | Druida | Paladín | Cazador | Bardo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Graves 2 de maná, 80 (+30); Leves 40 | 8,4 | 48.8 | 49.0 | 53.0 | 54.8 | 47.6 | 48.1 | 51.4 | 47.2 |
| Graves 90 (+30); Leves 40 | 8,4 | 48.6 | 50.1 | 52.4 | 54.7 | 47.8 | 48.0 | 51.5 | 46.9 |
| Graves 80 (+30); Leves 30 | 8,3 | 49.1 | 49.4 | 52.9 | 54.9 | 48.1 | 47.6 | 51.3 | 46.8 |
| Graves 80 (+30); Leves 50 | 8,5 | 48.8 | 49.6 | 52.6 | 55.3 | 47.4 | 48.4 | 50.1 | 47.8 |
| **Graves 90 (+30); Leves 40; Balada 80 — queda** | 8,4 | 48.6 | 50.5 | 52.2 | 55.1 ⚠ | 47.4 | 47.9 | 50.7 | 47.7 |

Cuánto cura Leves casi no cambia nada.

### Después: Graves 70 y Leves 25 (120 con el aliado bajo era mucho)

| Variante | Rondas | Mago | Clérigo | Guerrero | Asesino | Druida | Paladín | Cazador | Bardo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Graves 2 de maná, 70; Leves 25 | 8,2 | 49.0 | 46.2 ⚠ | 53.6 | 55.4 ⚠ | 47.9 | 47.8 | 52.0 | 48.0 |
| **Graves 1 de maná, 70; Leves 25 — queda** | 8,2 | 48.1 | 52.0 | 52.3 | 54.9 | 47.4 | 47.1 | 50.6 | 47.6 |

Graves queda como las curas de Kojin: 70 por 1 de maná, sin extra por vida baja. El Asesino ya andaba en 54–55 % antes de estos cambios.
