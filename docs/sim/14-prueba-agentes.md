<!-- Prueba chica (14/12): dos agentes jugaron una partida cada uno contra el bot con `npm run mesa`. Son dos partidas: sirven para encontrar
     errores y armar hipótesis, no para medir balance. Las hipótesis se miden con el simulador. -->

# Prueba con agentes

| Agente | Su equipo | Rival (bot) | Empieza | Resultado |
| --- | --- | --- | --- | --- |
| 1 | Mago, Clérigo, Paladín | Asesino, Guerrero, Druida | bot | perdió en la ronda 14 (el sangrado mató a su último héroe) |
| 2 | Asesino, Guerrero, Druida | Mago, Clérigo, Paladín | agente | ganó en la ronda 12 |

## Errores confirmados en el código
- La mesa en texto decía "está Paralizado y se pierde" para cualquier carta anulada (también Contrahechizo o morir por Veneno al lanzarla). Arreglado.
- Con Último aliento, el golpe figura con el daño entero (84) aunque el héroe queda en 1: el evento se escribe antes de que se dispare. Sin arreglar.
- Resucitar ya usado decía a veces "Falta maná". Ahora dice primero que ya se usó.

## Reglas que confunden (decidir)
- Trampa de espinas: el golpe cuerpo a cuerpo que la dispara igual pega; el Inmovilizado vale para después. El texto no lo dice.
- Invisible: "mientras haya otro aliado en pie" cuenta a los Fantasmas, así que los ataques van al Fantasma.
- Un Fantasma pierde 2 vidas con cualquier ataque, también de costo 0 (Golpe de pomo, Corte profundo): un Fantasma de 3 vidas sale con dos cartas gratis.

## Hipótesis para medir
1. Tormenta de fuego (Druida) muy fuerte en el primer turno: 70 a cada uno más Vulnerable. Probar 50 por objetivo, o costo 4.
2. Resucitar en el mazo dos veces aunque se usa una vez por partida: la segunda copia tapa la mano. Probar una sola copia.
3. Juramento de escudo (121 de escudo y atrae los golpes por 1 de maná) traba los finales. Probar costo 2 u 80 de escudo.
4. Ataques de costo 0 le sacan 1 vida a un Fantasma en vez de 2.
5. El bot no guarda maná y gasta curas con el equipo lleno: el agente 2 ganó pasando dos turnos para jugar con 9. Es del bot, no de las reglas.
