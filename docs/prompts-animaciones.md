# Animaciones de cartas: qué hacer y prompts para ChatGPT

## Lo que ya resolvimos con efectos de AO (sin arte nuevo)

AO trae 35 efectos y usábamos 17. Ahora usamos estos además:

| Carta | Efecto de AO |
| --- | --- |
| Elemental de fuego | 16, torbellino de fuego |
| Elemental de agua | 6, columna de agua sobre cada aliado |
| Nube tóxica | 1, nube verde |
| Invisibilidad | 21, humo fantasmal |
| Último aliento | 34, pilar dorado |
| Corte profundo | 30, tajo de sangre |
| **Crítico** (cualquier carta que pegue) | 30, tajo rojo sobre el objetivo, más el sonido "Desenvainar" encima del golpe |

Para verlos: wiki → **Efectos** (`/wiki.html#efectos`), tocando la carta.

## Tanda 1: hecha (15/12)

Generadas con ChatGPT a partir de los pedidos de abajo, guardadas en `assets/fx/fx-<clave>.png` y anotadas en `OWN_FX` de `tools/arte/manifest.py`:

| Clave | Cartas |
| --- | --- |
| `tajo` | Tajo, Embestida, Martillo, Golpe de pomo, Apuñalar, Emboscada. Se espeja según de qué lado viene el golpe. |
| `lluvia` | Lluvia de flechas. Se espeja. |
| `notas` | Las 4 del Bardo, cada una de un color: dorado, violeta, rojo y celeste. |
| `carga` | Antes de cada hechizo de Arcana, sobre el que lo lanza. |
| `escudo` | Juramento de escudo. |

## Tanda 2: hecha (15/12)

Llegaron en `arte-nuevo/tanda-2/transparente/` y están en `assets/fx/`. Cuándo aparece cada una:

| Clave | Cuándo |
| --- | --- |
| `critico` | Un crítico que pega. Se espeja. |
| `bloqueo` | Golpe bloqueado. Se espeja. |
| `frena` | Golpe que pega en el escudo |
| `veneno` | Cada vez que el veneno saca vida |
| `sangrado` | Sangrado al empezar la ronda |
| `fantasma` | Un héroe cae y queda Fantasma |
| `sale` | Un héroe sale de la partida |
| `paralizado` | Se pierde una carta por la Parálisis |
| `contrahechizo` | Se activa el Contrahechizo. Se espeja. |
| `celeridad`, `torpeza` | Cuando se ponen |
| `flecha` | Vuela del arquero al objetivo en las cartas de flecha (`proyectil` en el manifiesto) |

### Pedidos de la tanda 2 (referencia)

Mismo prompt base. Agregale esta regla:

> 8. Si el efecto tiene dirección (un golpe, algo que vuela), dibujalo **viniendo desde la izquierda**. El juego lo da vuelta cuando ataca el otro lado.

| # | Animación | Cuándo se ve | Cuadros y tamaño |
| --- | --- | --- | --- |
| 1 | Crítico | Un crítico que pega (hoy usa el tajo de sangre de AO) | 6 de 96 × 96 |
| 2 | Bloqueo | Guerrero o Paladín bloquea con el escudo | 6 de 64 × 64 |
| 3 | Escudo que frena | Un golpe pega en el escudo | 6 de 64 × 64 |
| 4 | Veneno | Cada vez que el veneno saca vida (pasa seguido) | 6 de 48 × 48 |
| 5 | Pasa a Fantasma | Un héroe cae y queda Fantasma | 10 de 64 × 96 |
| 6 | Sale de la partida | Un Fantasma se queda sin vidas | 8 de 64 × 96 |
| 7 | Paralizado | Se pierde la carta por la Parálisis | 8 de 64 × 64 |
| 8 | Contrahechizo | Se activa y anula la carta del rival | 8 de 96 × 96 |
| 9 | Sangrado | Desde la ronda 12, a todos | 6 de 48 × 48 |
| 10 | Celeridad y Torpeza | Cuando se ponen | 6 de 64 × 64 cada una |
| 11 | Flecha suelta | Flecha que viaja del arquero al objetivo | 1 cuadro de 32 × 8, apuntando a la derecha |

Pedidos:

**1. Crítico**
> Animación "crítico": **6 cuadros de 96 × 96**. Una línea roja intensa (#E0302A) con un borde blanco que cruza en diagonal de arriba a la izquierda a abajo a la derecha, como un corte que parte al personaje del centro. Cuadro 1: un destello blanco chico arriba a la izquierda. Cuadro 2: la línea cruza entera y fina. Cuadro 3: la más gruesa, con un estallido de chispas rojas y blancas en el centro. Cuadro 4: la línea se parte en dos mitades que se separan. Cuadros 5 y 6: quedan gotas rojas que caen y se apagan.

**2. Bloqueo**
> Animación "bloqueo": **6 cuadros de 64 × 64**. Un choque de metal contra un escudo: un semicírculo plateado (el borde del escudo, a la izquierda del centro) y un estallido de chispas amarillas y blancas donde pega el golpe. Cuadro 1: aparece el borde. Cuadro 2: el estallido más grande. Cuadros 3 y 4: las chispas saltan hacia la izquierda. Cuadros 5 y 6: se apaga.

**3. Escudo que frena**
> Animación "escudo frena": **6 cuadros de 64 × 64**. Una onda de energía celeste (#5AC8FF) en forma de hexágonos chicos que se encienden en el punto de impacto y se expanden en círculo. Cuadro 1: un punto brillante. Cuadros 2 a 4: el anillo de hexágonos crece. Cuadros 5 y 6: se desvanece.

**4. Veneno**
> Animación "veneno": **6 cuadros de 48 × 48**. 3 o 4 burbujas verdes (#5FD35F, con brillo) que suben desde abajo y revientan, con una gota verde oscura que cae. Corta y que no tape al personaje.

**5. Pasa a Fantasma**
> Animación "fantasma": **10 cuadros de 64 × 96**. Un alma blanca azulada, semitransparente, con forma de personaje encapuchado sin cara, que sale del piso (abajo del cuadro) y sube flotando hasta la mitad. Cuadros 1 a 3: brillo en el piso. Cuadros 4 a 8: el alma sube y ondula. Cuadros 9 y 10: queda arriba, tenue.

**6. Sale de la partida**
> Animación "sale": **8 cuadros de 64 × 96**. El alma azulada del pedido anterior se desarma en partículas que suben y se apagan. Cuadro 1: el alma entera. Cuadros 2 a 6: se deshace de abajo hacia arriba en partículas. Cuadros 7 y 8: últimas partículas.

**7. Paralizado**
> Animación "paralizado": **8 cuadros de 64 × 64**. Anillos de energía violeta clara y estrellitas que giran a la altura de la cabeza (arriba del cuadro), como mareado y trabado. Que el cuadro 8 enganche con el 1, para poder repetirla.

**8. Contrahechizo**
> Animación "contrahechizo": **8 cuadros de 96 × 96**. Un círculo de runas violetas que aparece de frente, frena una chispa que llega desde la izquierda y la rompe en pedazos. Cuadros 1 y 2: aparece el círculo. Cuadro 3: llega la chispa. Cuadros 4 y 5: choque y pedazos. Cuadros 6 a 8: el círculo se cierra y desaparece.

**9. Sangrado**
> Animación "sangrado": **6 cuadros de 48 × 48**. 3 gotas rojo oscuro (#9A1A1A) que caen desde la mitad del cuadro y salpican abajo. Discreta.

**10. Celeridad y Torpeza**
> Animación "celeridad": **6 cuadros de 64 × 64**. Líneas de viento doradas que pasan rápido de izquierda a derecha alrededor del personaje, con una flecha chica hacia arriba.
>
> Animación "torpeza": **6 cuadros de 64 × 64**. Una niebla azul grisácea pesada que cae desde arriba y se queda en los pies, con una flecha chica hacia abajo.

**11. Flecha suelta**
> Un solo sprite de **32 × 8 píxeles**: una flecha de madera con punta de hierro y plumas claras, horizontal, apuntando a la derecha, fondo verde #00FF00.

## Tanda 1: los pedidos originales

En orden de prioridad:

| # | Animación | Cartas | Hoy | Formato |
| --- | --- | --- | --- | --- |
| 1 | Tajo de arma | Tajo, Embestida, Martillo, Golpe de pomo, Apuñalar, Emboscada | Solo el salto y el sonido | Tira de 6 cuadros, 64 × 64 |
| 2 | Lluvia de flechas | Lluvia de flechas | La flecha chica de AO | Tira de 10 a 12 cuadros, 128 × 160, sobre cada enemigo |
| 3 | Notas musicales | Canción de Celeridad, Balada de Torpeza, Acorde estridente, Nota disonante | Efectos de otros hechizos | Una tira de 8 cuadros, 64 × 64, que se tiñe según la carta |
| 4 | Carga del hechizo | Todas las de Arcana (Mago y Bardo) | La figura se mueve un poco | Tira de 6 a 8 cuadros, 48 × 48, en la mano del que lanza |
| 5 | Escudo jurado | Juramento de escudo | El efecto de Fuerza | Tira de 8 cuadros, 96 × 96: una cúpula dorada que aparece y queda |
| 6 | Flecha en vuelo | Cartas de flecha (Cazador y Asesino) | El efecto aparece sobre el objetivo | No necesita arte: se mueve el ícono de la flecha del que tira al objetivo (código) |
| 7 | Invocar elemental | Elemental de fuego y de agua | Solo el efecto | No necesita arte: el NPC de AO ya tiene 8 cuadros y se puede mostrar un momento junto al Druida (código) |

Los puntos 6 y 7 son código, no arte. Los hago yo cuando quieras.

## Herramientas

- **Lo que dio Google** (AO World Editor, Atlas, Argentum Forge): sirven para editar los archivos del cliente de AO (Graficos.ini, Fxs.ini, mapas). **No las necesitamos**: el juego lee las tablas de aoweb con `tools/arte`, y lo que AO ya trae se puede ver en `/catalogo/index.html` y en la wiki. Como mucho sirven para mirar efectos de otros servidores de AO; antes de usar algo de ahí hay que revisar la licencia de ese servidor.
- **Para generar:** ChatGPT, o cualquier generador de imágenes, con los prompts de abajo.
- **Para retocar cuadro por cuadro:**
  - Piskel: gratis, anda en el navegador.
  - LibreSprite: gratis.
  - Aseprite: pago, el más cómodo.
  - Cualquiera de los tres exporta la tira horizontal en PNG.
- **Para meterlo al juego:** dejá el PNG en una carpeta (por ejemplo `arte-nuevo/`) y decime qué carta es. Lo recorto, saco el fondo, ajusto la paleta y lo agrego al manifiesto.

## Prompt base

Pegalo una vez al empezar la charla. Si ChatGPT tiene Proyectos, ponelo en las instrucciones del proyecto.

> Vas a dibujar efectos animados para un juego de cartas en el navegador que usa el arte de **Argentum Online**, un juego de rol 2D argentino de 1999: pixel art chico, vista de 3/4 desde arriba, colores algo apagados con brillos saturados en la magia. Un personaje mide unos 25 × 45 píxeles.
>
> Reglas para todo lo que dibujes:
> 1. **Sprite sheet horizontal**: N cuadros del mismo tamaño, uno al lado del otro, sin separación ni bordes.
> 2. **Fondo verde plano #00FF00**, sin sombras ni degradados en el fondo.
> 3. **Pixel art real**: sin suavizado, contornos de 1 píxel, paleta de no más de 24 colores, sin degradados suaves.
> 4. **Tamaño exacto** del cuadro, el que te pida. Si no podés, usá exactamente el doble y avisame.
> 5. El efecto va **centrado** en el cuadro. El **primer y el último cuadro casi vacíos**: aparece y se desvanece.
> 6. **Solo el efecto**: sin personajes, sin texto, sin firma, sin marco.
> 7. Estilo propio de un RPG de fines de los 90. **No imites** otros juegos de cartas ni de Web3.
>
> Te voy a pedir una animación por mensaje con: nombre, cantidad de cuadros, tamaño de cuadro y qué pasa en cada cuadro.

## Pedidos (uno por mensaje)

**1. Tajo de arma**
> Animación "tajo": **6 cuadros de 64 × 64**. Un arco de corte blanco azulado, como el filo de una espada, que cruza en diagonal de arriba a la izquierda a abajo a la derecha. Cuadro 1: una chispa en la esquina. Cuadros 2 y 3: el arco se dibuja, fino y brillante. Cuadro 4: completo, con 3 o 4 chispas. Cuadros 5 y 6: se afina y desaparece.

**2. Lluvia de flechas**
> Animación "lluvia de flechas": **12 cuadros de 128 × 160**. Flechas de madera con punta de hierro y plumas claras caen en diagonal desde arriba a la derecha hacia el piso (el piso es la parte de abajo del cuadro). Cuadros 1 a 3: entran 2 o 3 flechas por arriba. Cuadros 4 a 8: 6 a 8 flechas en el aire a distintas alturas. Cuadros 9 a 11: las flechas quedan clavadas abajo con un poco de polvo. Cuadro 12: queda solo el polvo, muy tenue.

**3. Notas musicales**
> Animación "notas": **8 cuadros de 64 × 64**. 3 notas musicales blancas (corcheas) con un brillo suave que suben ondulando desde abajo hacia arriba y se desvanecen. Blanco puro, porque el juego las tiñe por carta. Cuadro 1: aparece la primera abajo. Cuadros 2 a 6: suben las tres, una detrás de la otra. Cuadros 7 y 8: se apagan arriba.

**4. Carga del hechizo**
> Animación "carga arcana": **8 cuadros de 48 × 48**. Una esfera de energía violeta (#8A63FF) con un núcleo blanco que se forma de partículas, late dos veces y se descarga en un destello. Cuadros 1 y 2: partículas que se juntan. Cuadros 3 a 6: la esfera crece y late. Cuadro 7: destello. Cuadro 8: casi vacío.

**5. Escudo jurado**
> Animación "escudo jurado": **8 cuadros de 96 × 96**. Una cúpula de luz dorada semitransparente, con una runa de escudo en el centro, que se levanta del piso y envuelve a un personaje invisible de 25 × 45 en el centro. Cuadros 1 a 3: se levanta desde un anillo en el piso. Cuadros 4 a 6: completa, con un brillo que la recorre. Cuadros 7 y 8: baja la intensidad y queda tenue.

## Si sale mal

- **Cuadros de distinto tamaño o separados:** "Rehacelo: exactamente {N} cuadros de {W} × {H}, pegados, sin margen".
- **Se ve borroso o pintado, no pixel art:** "Más pixelado: menos colores, contornos de 1 píxel, sin degradados".
- **No respeta el tamaño:** generá un solo cuadro grande que te guste y armá la animación en Piskel. O pedile los cuadros de a uno: "dame solo el cuadro 3".
