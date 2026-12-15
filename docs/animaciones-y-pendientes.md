# Animaciones y pendientes (15/12)

Lo que pidió el usuario leyendo la wiki: qué ya está hecho, qué falta decidir y cómo encarar las animaciones nuevas.

## Ya hecho

Detalle y números en `docs/sim/20-pedido-wiki.md`.

- Veneno como Kojin: 1,5 por pila por cada carta de la ronda, se acumula y no baja solo.
- Sangrado desde la ronda 12.
- Contrahechizo: anula cualquier carta del rival.
- Dardo 80 que ignora 20 %. Descarga deja Torpeza en lugar de Paralizar. Paralizar cuesta 1.
- Luz sagrada 90 y cura 30. Curar heridas leves 35. Remover parálisis cuesta 1.
- Druida: Elemental de fuego (antes Tormenta de fuego) y Elemental de agua (cura a todo el equipo), con los NPC de AO de dibujo.
- Paladín: ya no cura. Juicio: 80 de daño, con el efecto Ira de Dios de AO.
- Dibujos distintos:
  - Asesino: una daga distinta por carta.
  - Paladín: libro para Remover parálisis, copa para Último aliento, espada en llamas para Juicio.
  - Curar veneno: el pergamino de Antídoto Mágico de AO.
  - Trampa de espinas: mayal y efecto de púas, para no confundirla con la Enredadera.
- Wiki: se explican Paralizar, Inmovilizado, Veneno y cartas preparadas. La raza Orco sale de la tabla porque ninguna clase la usa.

## Falta decidir

### 1. Una carta dorada (épica) por clase y la misma cantidad de cartas

Hoy hay dos grupos:
- **6 cartas:** el Mago (Apocalipsis es su dorada) y el Druida.
- **5 cartas:** el resto. El Clérigo tiene Resucitar de dorada.

Propuesta: todas las clases con 6 cartas y una dorada.

| Clase | Dorada propuesta (borrador) | Queda en |
| --- | --- | --- |
| Mago | Apocalipsis (ya está) | 6 |
| Clérigo | Resucitar (ya está); le falta una común | 6 |
| Guerrero | Golpe demoledor: 3 de maná, 160 y Vulnerable | 6 |
| Asesino | Degollar: 3 de maná, 130, el doble si el objetivo está bajo el 30 % | 6 |
| Druida | Elemental de fuego pasa a dorada (ya existe) | 6 |
| Paladín | Ira de Dios (hechizo de AO): 3 de maná, 70 a todos los enemigos y 30 de escudo a todos los aliados | 6 |
| Cazador | Flecha del cazador pretoriano (hechizo de AO): 3 de maná, 150 que ignora todo el escudo | 6 |
| Bardo | Himno de guerra: 3 de maná, Celeridad y Furia a todo el equipo | 6 |

Los nombres y números son un borrador para discutir; hay que simular cada uno. La regla de "una vez por partida" queda solo para Resucitar.

### 2. Tope de cartas por héroe

Hoy no hay tope: el límite es el maná (3 por ronda, se guarda hasta 10) más las cartas de costo 0. En la práctica se juegan 2 a 5 cartas por ronda entre los tres héroes.
Si se quiere un tope (por ejemplo 2 por héroe y ronda), es una línea en `planError` más una prueba.

### 3. Raza Orco

Decidido: queda para una clase futura; la wiki la muestra como "próximamente".

## Animaciones

**Qué hacer y prompts listos para pegar: `docs/prompts-animaciones.md`.** Ya se cubrieron con efectos de AO el crítico, los elementales, la Nube tóxica, la Invisibilidad, el Último aliento y el Corte profundo.

### Cómo se dibuja hoy

- **Figuras:**
  - Se arman con piezas de AO: cuerpo, cabeza, casco, arma y escudo.
  - Lienzo de 80 × 100 px por vista. Hay tres vistas: rival, de frente y tuyo.
  - Las piezas de AO solo traen caminar; el golpe es un salto hacia el objetivo hecho con CSS.
- **Efectos:**
  - Cada efecto es una tira horizontal PNG en `assets/fx/`, con cuadros iguales.
  - El manifiesto guarda el tamaño del cuadro, la cantidad de cuadros, los fps (unos 12) y el desplazamiento sobre el héroe.
  - Ejemplos: Tormenta de fuego tiene 15 cuadros de 128 × 128; Ira de Dios, 10 cuadros de 96 × 128.
- **Sonidos:**
  - Son WAV de AO Libre en `assets/catalogo/sonidos/`.
  - Cada carta tiene el suyo en el manifiesto; el golpe y el impacto son comunes a todas.
- **Crítico:** hoy solo flota el texto "¡Crítico!" (`float(..., 'crit')` en `main.ts`).

Cualquier animación nueva tiene que entrar en uno de estos tres formatos:
1. **Tira de efecto (lo más fácil).** Una tira PNG nueva con una línea en el manifiesto, y se reproduce sobre el objetivo, el lanzador, los enemigos o los aliados.
2. **Movimiento con CSS.** Inclinar, sacudir o brillar la figura que ya existe. No necesita arte.
3. **Cuadros nuevos de figura.** Por ejemplo, el Mago levantando el báculo. Es lo más caro: hay que dibujarlo para cada combinación de equipo, o como una capa encima del cuerpo.

### Las que se pidieron

| Animación | Formato sugerido | Qué tiene que pasar |
| --- | --- | --- |
| El Mago lanza un hechizo | 2 + 1 | La figura se inclina hacia atrás y avanza. Un brillo (tira de 6 a 8 cuadros, unos 48 × 48) aparece en la punta del arma y sale hacia el objetivo. Sirve para todas las cartas de Arcana. |
| Crítico | 1 + 2 + sonido | Una línea roja diagonal cruza al objetivo (tira de 5 a 6 cuadros, 96 × 96). La pantalla tiembla un poco, el número sale más grande y suena distinto al golpe normal. |
| Lluvia de flechas | 1 | Flechas que caen en diagonal sobre los enemigos. Una tira de 10 a 12 cuadros, unos 128 × 160, reproducida sobre cada enemigo golpeado. |
| Último aliento | 1 | Al activarse: alas o halo dorado que aparece y se apaga sobre el aliado salvado. 8 a 10 cuadros, 96 × 96. Hoy usa Celeridad (efecto 20). |
| Elementales | 1 o 3 | Mostrar al NPC de AO (cuerpos 153 y 541, ya están como dibujo de carta) un momento junto al Druida, y después el fuego o la curación. Se puede hacer con el cuadro que ya está y un fundido con CSS. |

### Prompts para generar arte con ChatGPT

Para que las imágenes encajen:
- **Fondo:** pedir fondo transparente, o un color plano fácil de sacar (verde #00FF00).
- **Cuadros:** pedir una tira horizontal de N cuadros del mismo tamaño, sin separación.
- **Escala:** el arte de AO es chico (un personaje mide unos 25 × 45 px). Hay que pedir el tamaño real o el doble exacto, nunca "alta resolución".
- **Estilo:** pixel art sin suavizado, con contorno oscuro de 1 px y paleta limitada (16 a 32 colores).
- **Referencias:** no pedir "estilo Kojin" ni "estilo Axie", ni usar arte de Noland Studios como referencia. Sí se puede adjuntar una captura de nuestro juego o un efecto de AO Libre.
- **Retoque:** casi nunca sale perfecto. Hay que pasarlo por un script en `tools/arte` que recorte los cuadros, saque el fondo, reduzca la paleta y escale con vecino más cercano.

Plantilla:

> Sprite sheet de pixel art para un juego de rol 2D de fines de los 90, como Argentum Online: vista de 3/4 desde arriba, paleta limitada de unos 24 colores, contorno oscuro de 1 píxel, sin suavizado ni degradados suaves. Una tira horizontal de **{N} cuadros de {W} × {H} píxeles**, sin separación entre cuadros, fondo **verde plano #00FF00**. Animación: **{descripción cuadro a cuadro}**. Que el primer y el último cuadro sean casi vacíos (aparece y se desvanece). Sin texto ni marcas.

Ejemplos de `{descripción}`:
- **Crítico:** "un tajo rojo brillante en diagonal, de arriba a la izquierda a abajo a la derecha: cuadros 1 y 2 la línea crece, cuadro 3 al máximo con chispas blancas, cuadros 4 a 6 se parte y se desvanece".
- **Lluvia de flechas:** "flechas de madera con punta de hierro que caen en diagonal desde arriba a la derecha, 6 a 8 flechas por cuadro, las de los últimos cuadros clavadas en el piso".
- **Último aliento:** "un par de alas doradas translúcidas que se abren detrás de un personaje (el personaje no se dibuja), con un brillo blanco en el centro que se apaga al final".
- **Brillo del báculo:** "una esfera de energía violeta que se forma, late dos veces y sale disparada hacia la derecha dejando una estela".

### Sonido del crítico

Primero conviene buscar en el catálogo de AO Libre que ya está en el proyecto (`/catalogo/index.html`): un golpe más pesado, metal contra metal o algo que se rompe. Si no hay ninguno, hace falta uno con licencia libre (CC0) y anotar de dónde salió en INFORME.md.

### Orden sugerido

1. Crítico, porque se ve en todas las partidas: línea roja, temblor y sonido.
2. Brillo de los hechizos de Arcana, con CSS y una tira genérica.
3. Lluvia de flechas y Último aliento.
4. Elementales.
