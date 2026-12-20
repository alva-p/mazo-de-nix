# Mazo de Nix · avance

Última actualización: 20/12/2026.

## Cómo probarlo

```sh
npm install
npm run musica     # música del paquete de Noland a assets/musica (el zip no está en git; sin él, el juego anda callado)
npm run dev        # juego en el puerto que muestra Vite (por defecto http://localhost:5173)
npm test           # 66 pruebas del motor
npm run sim -- --n 50 --compare   # simulación de balance (partidas bot contra bot)
```

http://localhost:5173/wiki.html tiene todo junto: reglas, clases y cartas, estados, razas, y abajo el arte y el sonido del juego (figuras, equipo, efectos, sonidos y mapas). Sale de las reglas y del manifiesto, así que lo nuevo aparece solo. `/muestra.html` redirige ahí.

## Lo que se hizo hoy

### Base del proyecto
- **Monorepo en TypeScript** con npm workspaces:
  - `packages/engine`: motor puro y determinista (RNG con semilla guardada en el estado), bot y partidas automáticas.
  - `packages/sim`: simulación de balance por línea de comandos.
  - `packages/client`: el juego en el navegador, hecho con Vite.
- **El prototipo original quedó en `legacy/`**. Una prueba de equivalencia juega 400 partidas con semilla y verifica que el motor nuevo, con `PROTO_RULES`, da exactamente los mismos resultados que el viejo.
- **66 pruebas**:
  - Cada carta tiene su prueba y hay un chequeo que falla si se agrega una carta sin prueba.
  - Razas, escuelas, orden del daño y turnos.
  - Propiedades: 200 partidas al azar, determinismo y guardado/carga en JSON.
- **Repositorio git** con commits locales. No se subió nada a ningún remoto.

### Reglas (etapa 4, todo detrás de `RULES`; `PROTO_RULES` conserva el prototipo)
- Guerrero Enano.
- 4 cartas nuevas de costo 0: Chispa, Plegaria, Golpe de pomo y Corte profundo.
- Estado nuevo **Herida**: el herido cura la mitad.
- **Cartas preparadas**: se juegan boca abajo y se activan solas. Son Contrahechizo, Trampa de espinas y Último aliento.
- **Sangrado** desde la ronda 10 (20, +20 por ronda), en lugar del desempate por vida en la ronda 20. Antes arrancaba en la 15 y casi nunca llegaba: la curación estiraba las partidas a 14 rondas, y hasta 23 con cuatro sanadores en la mesa. Ahora duran 11,6, el que empieza gana el 49,5 % y las clases quedan entre 48 y 52 % (`docs/sim/11-duracion.md`).
- Ajustes de 7 cartas.
- **Maná**: los dos arrancan con 3 de maná y 5 cartas (antes el primero 3 y 4, el segundo 4 y 5). Se gana 3 por turno, con tope de 10. Nunca se arranca con 10.
  Empezar da ventaja (54 % en `docs/sim/09-inicio-parejo.md`); se probaron compensaciones para el segundo y se descartaron: quién empieza lo decide piedra, papel o tijera.
- **Quién empieza**: piedra, papel o tijera (`packages/engine/src/inicio.ts`). Cada mano dura 7 segundos; al que no elige se le sortea la mano. Si empatan se repite. El que gana elige si va primero o segundo. El bot elige su mano al azar y, si gana, va primero. "Probar Apocalipsis" se lo saltea.
- Balance medido en 20.000 partidas (`docs/sim/05-mana-3.md`):
  - El que empieza gana el **50,0 %**; en el prototipo ganaba el 59,4 %.
  - Las 6 clases quedan entre 46 y 53 %.

### Lo visual (todo sale de `assets/manifest.json`)
- **Figuras de las 6 clases**, armadas con piezas reales de AO: cuerpo, cabeza, arma, escudo y casco. Equipo de arranque:

  | Clase | Raza | Equipo |
  |---|---|---|
  | Mago | Gnomo | Túnica de mago oscuro, vara, sombrero |
  | Clérigo | Humano | Manto de sacerdote, Mazo del Juicio |
  | Guerrero | Enano | Placas, Espada Mata Dragones, escudo de hierro, casco |
  | Asesino | Elfo oscuro | Túnica negra, Daga +4, Casco de Lobo |
  | Druida | Elfo | Brial del bosque, bastón |
  | Paladín | Humano | Placas, martillo, escudo imperial, casco de plata |

  - Están **quietas** y solo "respiran", cada una a destiempo.
  - Las tuyas miran a la derecha y las del rival a la izquierda.
- **Equipo para elegir** con el lápiz de cada clase en la pantalla de elección: ropa, cara, casco, arma y escudo. Es solo aspecto y queda guardado en el navegador.
  - Cada clase ve lo que AO le permite usar (`obj.dat` de AO Libre: clases prohibidas y armaduras para Enano/Gnomo): entre 36 y 62 ropas, 5 a 8 caras, 5 a 7 cascos, 7 a 22 armas y hasta 7 escudos.
  - Las piezas se apilan en el navegador (255 piezas en `assets/equipo/`), así que cualquier combinación sale sin dibujarla antes.
- **Animaciones con el arma**: en un golpe el héroe camina hasta el objetivo con los cuadros de caminar de AO, pega con el movimiento del arma y del escudo (el mismo que AO muestra al atacar) y vuelve. Al lanzar un hechizo se alza y mueve el arma (báculo, vara, martillo).
- **Fantasma de AO**: aparece flotando cuando un héroe cae y suena la muerte de AO.
- **Efecto y sonido de AO para las 30 cartas**. Cada carta usa el hechizo de AO Libre más parecido:

  | Carta | Hechizo de AO |
  |---|---|
  | Dardo | Dardo mágico |
  | Descarga | Descarga eléctrica |
  | Tormenta | Tormenta de fuego |
  | Enredadera | Inmovilizar |
  | Nube | Toxina |
  | Curar heridas | Curar heridas graves |

  - El efecto se dibuja en el mismo lugar que en AO: la baldosa del personaje más el desplazamiento del efecto.
- **Golpes cuerpo a cuerpo**: el héroe se lanza hasta el objetivo, se ve un tajo y vuelve. Suenan el arma de AO (`SND_SWING`) y el impacto (`SND_IMPACTO` o `SND_IMPACTO2` para las armas de sombra). Si falla, solo suena el arma.
- **Al recibir daño** la figura parpadea en rojo.
- **Invisibilidad** se muestra con la figura semitransparente.
- **8 campos de batalla** dibujados desde los mapas originales:

  | Campo | Mapa |
  |---|---|
  | Ullathorpe (claro del bosque) | 1 |
  | Nix | 34 |
  | Muelle de Banderbill (tu equipo en el muelle, el rival en barcas) | 61 |
  | Catacumbas | 42 |
  | Dungeon Inferno | 184 |
  | Dungeon Veriil (en tierra y en barcas) | 145 |
  | Minas de Hierro | 33 |
  | Cementerio de Viejas Glorias | 159 |

  En la pantalla de elección se elige el campo o "Al azar". El campo va en escala de AO: cada héroe parado en una baldosa real, sin pisar paredes, lava ni cosas que lo tapen; en el agua va entero arriba de una Barca. Los carteles de nombre y vida van chicos, debajo de los pies como en AO.
  - Los mapas se leían transpuestos (aoweb guarda fila por fila): de ahí salían los "píxeles raros" en el piso. Arreglado.
  - Falta: acomodar el campo para el celular parado (entra, pero queda chico y los carteles se enciman).
- **Herramientas** para regenerar el arte (`tools/arte/`):
  - `ao.py`: compone personajes y efectos con las tablas de aoweb. Los gráficos que aoweb no trae los baja del cliente de AO Libre.
  - `heroes.py`: genera las piezas de equipo por vista, con sus cuadros, y qué puede usar cada clase.
  - `mapas.py`: lee y dibuja mapas. Con `--vista` muestra mapas enteros.
  - `campo.py`: arma los fondos de la mesa, la baldosa de cada héroe y la Barca. Con `--buscar <campo>` propone otro lugar del mapa y con `--prueba DIR` dibuja los héroes encima.
  - `manifest.py`: genera las tiras de efectos y escribe el manifiesto.

  Se corren con `AO_VENDOR=<aoweb>/frontend/public python3 tools/arte/<script>.py`.

### Cómo se probó
- `npm test`: las 66 pruebas pasan y `tsc` no da errores.
- Partidas completas en el navegador con Chromium automatizado, clic por clic como una persona:
  - Sin errores de consola ni archivos faltantes.
  - No se traba y siempre aparece el cartel de fin.
- Capturas revisadas: elección con caras y mapas, Apocalipsis en el muelle, golpe del Asesino en las catacumbas, fantasma y Nix.

## Lo que falta

### Pendiente inmediato
1. **Cazador y Bardo**: propuesta de cartas en la conversación del 14/12, falta el visto bueno.
2. **Balance carta por carta.** `npm run sim` ya muestra cuánto se juega cada carta y cuánto gana el lado que la juega (`docs/sim/06-paladin-humano-cartas.md`). Para decidir:
   - **Apocalipsis**: se juega en el 54 % de las partidas y, cuando se juega, ese lado gana el 42 % contra 54 % cuando no. Agotarse cuesta más de lo que rinde.
   - **Paralizar**: se juega en el 52 % y no mejora la victoria (46 % contra 48 %).
   - **Grito de guerra**: el Guerrero gana el 66 % de las partidas en que no lo juega. El bot lo usa cuando no tiene nada mejor; puede ser más un problema del bot que de la carta.
   - **Curar veneno** y **Trampa de espinas** se juegan poco (58 % y 53 %), sin efecto claro.

### Hecho el 14/12
- **Paladín humano**: 380 de vida, velocidad 35 y +10 % de escudo, en lugar de enano. Usa las mismas Placas Completas +2 en su versión para humanos y tiene 7 caras humanas. En 20.000 partidas gana el **48,9 %**; como enano ganaba el 51,5 %.
- **Mano llena**: si las cartas no entran, se superponen como un abanico; la elegida pasa adelante.
- **Celular**:
  - Cartas más chicas y los tres héroes de cada equipo en fila.
  - Celular parado: el rival arriba y tus héroes abajo, cerca de la mano.
  - Celular acostado: los dos equipos en una sola fila.
  - Probado con partidas completas en 360×640, 390×844 y 844×390, y en la compu, sin errores.
- **Sonido de Apocalipsis**: ahora es el del video que pasó el usuario (FuriusAO, "Apoca al hilo", segundos 7,3 a 8,9), en `assets/sonidos/apocalipsis.wav`. La voz y la música de la canción de fondo se sacaron con Demucs (separador de pistas); puede quedar algo de la batería de la canción. Antes era el WAV 27 de AO Libre.
- **Elfo oscuro sin ropas de piel blanca**: el Asesino ya no puede elegir ropas que muestran mucha piel clara (Ropa de Pordiosero, Vestimentas Olímpicas (H), Ropa de Explorador Élfico, Cota de Piquero). `heroes.py` cuenta la piel clara de cada ropa y saca las que pasan de 40 puntos; las manos solas no cuentan. Un equipo guardado que ya no se permite vuelve al de siempre.
- **Pies**: las figuras se cortaban 8 px abajo; ahora las piezas se dibujan más arriba y se ven las botas.
- **Fantasma a lo Axie** (`lastStand` en las reglas): vidas por clase (pegadores 2, magos 3); juega cualquier carta (−1 vida cada una), se lo puede atacar (−2 por ataque, sin daño), −1 si pasa el turno sin jugar. No queda Fantasma si muere por veneno o sangrado o si el golpe le sobra más del 20 % de su vida máxima. Un equipo con solo Fantasmas sigue jugando hasta que salen todos. El 78 % de las caídas queda Fantasma.
- **Críticos** (`crits`): ×1,5 al daño y la curación de la carta, un tiro por carta. Asesino 20 %, Guerrero 12 %, Paladín 8 %, el resto 6 %; Asesino y Guerrero pegan 10 % y 5 % menos de base como precio. Balance en `docs/sim/07-fantasma-criticos.md`: clases entre 47,1 y 54,3 %, el que empieza gana el 50,0 %.
- **Bloqueo con escudo** (`blocks`): Guerrero y Paladín frenan la mitad de un golpe cuerpo a cuerpo con 20 % de chance; no frena hechizos. Esas dos clases ya no se pueden sacar el escudo en el editor. Balance en `docs/sim/08-bloqueo-escudo.md`: clases entre 47,2 y 53,0 %.
- **Crítico cuerpo a cuerpo deja Herido** (`critWound`): el objetivo cura la mitad hasta el final de su próximo turno. Es la contra de la curación para los que pegan.
- **Contras del Veneno:** Plegaria (Clérigo) y Remover parálisis (Paladín) también sacan el Veneno, +10 de vida por pila. Antes solo lo sacaba el Druida, que es el que envenena. Tabla de contras en `docs/sim/12-contras.md`; con los dos cambios (`docs/sim/13-contras-aplicadas.md`): clases entre 48,7 y 52,3 %, el que empieza gana el 49,4 %, 11,7 rondas.
- **Mesa:** el que pega desde una barca se arrima con la barca y salta hasta el rival; los carteles quedan siempre arriba de las figuras.
- **Cartas nuevas**: marco de metal según la rareza (bronce común, plata rara, oro épica con brillo), cara teñida por escuela, ventana de arte con el fondo de un mapa (Arcana Inferno, Acero Minas, Sombra Catacumbas, Fe Ullathorpe), el efecto de AO que se anima al pasar el mouse o elegirla, gema de maná, retrato de quien la juega, daño/escudo/curación como insignias, cinta con el nombre y estados resaltados. Escalan con el tamaño de la carta (`cqw`). Las arma `cardFace` en `figuras.ts`, que usan el juego y la muestra. Los íconos de objetos de AO ahora tienen el fondo transparente.
- **Equipo para elegir, animaciones con el arma y página de muestra** (ver "Lo visual").

### Hecho el 15/12
- **Publicado en Vercel**: https://mazo-de-nix.vercel.app (contra la máquina).
- **1 contra 1 con salas** (`packages/server`): uno crea la sala y le pasa el código de 5 letras al otro. Piedra, papel o tijera en el servidor (si el ganador no elige en 15 s, empieza él). El servidor tiene la única copia de la partida: los jugadores mandan la jugada y el motor la valida. A cada uno le manda la partida sin la mano, las preparadas ni los mazos del rival, sin los uid de esas cartas (delatan cuál es) y sin la semilla. Salas que no se tocan en 2 horas se borran; hasta 200 a la vez. Probado con dos navegadores, partida completa, también contra el contenedor.
- **Tiempo por turno: 75 segundos**, con reloj arriba (titila en los últimos 10). Si se vence, el servidor termina el turno solo.
- **Desconexión**: si un jugador pierde la conexión más de 10 segundos, al otro le llega "Tu rival se desconectó"; si no vuelve en 60 segundos más, pierde por abandono. Si vuelve antes, "Tu rival volvió". Un corte corto no avisa nada (el navegador reconecta solo).
- **Falta en el 1 contra 1**: revancha.

### Hecho el 18 al 20/12
- **Licencia de Noland Studios** (registro AO-NC-000001, no comercial): créditos en el README, la wiki y la portada; aclara que no es un juego oficial. El zip, el PDF, `noland/` y `assets/musica/` quedan fuera de git y de las imágenes de Docker.
- **Música de zona** del paquete: cada campo con su tema del `leame.txt` de los MIDI, portada con la Intro y elección con Creación de personajes. Los `ost_N` del paquete van con otra numeración: cada MIDI se emparejó con su OGG comparando croma (la tabla está en `TEMAS`, `main.ts`). Inferno (MIDI 1, zona de lava) y Cementerio (MIDI 14, Prisión / DD) no tienen tema propio y usan el más parecido; AO Libre le pone al cementerio una versión de Evanescence que el paquete no trae. Volumen propio, aparte del de los efectos.
  - **Publicada:** la sirve el servidor del homelab en `https://nix.alvaropineda.xyz/musica/` (`packages/server/src/musica.ts`: solo `ost_*.ogg` y `licence.txt`, con Range; Cloudflare la cachea). Probado en el sitio real con Chromium.
- **Mesa:** botón ×2 de velocidad (la ronda baja de ~14,4 s a ~6,2 s), el daño sale cuando pega y no al final de los efectos, y cada carta elegida muestra la cara y el nombre de su objetivo.
- **Hasta 4 cartas por héroe y ronda** (`maxPerHero`), y en la mesa tocar un héroe muestra las cartas que trae su mazo.
- **Bot y Grito de guerra:** se probó valorar la Furia según los golpes de cada aliado. Contra el bot de antes, 6000 partidas con Guerrero, mismas semillas y cambiando de lado: 50,7 % ± 1,3, igual que sin cambio; aun sin darle ningún valor a la Furia casi no cambia. Se descartó: el problema es la carta, no el bot. Va con el balance de Apocalipsis.

### Plan acordado (con Codex, 19/12)
1. 1 contra 1 en modo a la vez (reconexión, reloj por ronda, cartas ocultas hasta revelar) y revancha.
2. Celular parado: los carteles miden 92 px aunque la figura se achique.
3. Balance: Apocalipsis (con reglas actuales el equipo con Mago gana 47 %, sin agotarse 58 %: probar −1 y −2 de maná la ronda siguiente) y Grito de guerra.
4. Una carta dorada por clase y 6 cartas por clase.
5. Resumen final (daño por héroe, cartas más usadas); después aspectos nuevos que se desbloqueen ganando, sin quitar los que hoy están libres.

### Ideas de mecánica (de Axie Origins y Kojin Arena, sin copiar)
- **15/12: se pasa al modo a la vez** (los dos eligen y actúa el más rápido, como Axie y Kojin). Motor y simulador listos (`docs/sim/16-a-la-vez.md`); faltan la pantalla y el servidor.
- **Cazador y Bardo** (`docs/sim/17-cazador-bardo.md`): figuras con equipo de AO (Armadura, Capucha y Arco de Cazador; Armadura de Bardo y Laureles), retratos de AO Libre, íconos de flechas, arcos, laúdes y flautas. El laúd no se ve en la mano: AO no lo dibuja.
- **Pantalla del modo a la vez (contra la máquina)**: sin piedra, papel o tijera. Cada ronda elegís cartas (agrupadas por héroe, más grandes; tocar una elegida la saca), el maná baja a medida que elegís, y con **Listo** se dan vuelta las cartas de los dos en el orden en que se juegan. Arriba al centro, medallones de los 6 héroes en el orden de la ronda (anillo azul tuyos, rojo del rival, número de turno) con sus cartas en miniatura debajo; el que actúa brilla. Mientras se juega, la mano baja y abajo quedan tus cartas a la izquierda y las del rival a la derecha (sus preparadas, boca abajo). El 1 contra 1 sigue por turnos hasta adaptar el servidor.
- **Menos aguante** (`docs/sim/18-aguante.md`): vida × 0,85, sangrado desde la ronda 8, curas más chicas y más daño para Luz sagrada y Golpe sagrado. Las partidas bajan de 10,7 a 8,6 rondas; con 4 sanadores en la mesa, de 13,3 a 10,5.
- **Fantasma y curas** (`docs/sim/19-fantasma-curas.md`): en el modo a la vez cada carta de la ronda le saca 1 vida a cada Fantasma; un Fantasma ya no se resucita solo. Curar heridas graves solo para el Clérigo; Paladín, Druida y Bardo curan con Curar heridas leves (el Himno sanador se fue). **Wiki** en `/wiki.html`, armada con las reglas del juego.
- **Pedido de la wiki** (`docs/sim/20-pedido-wiki.md`, `docs/animaciones-y-pendientes.md`): Veneno como Kojin (por carta, acumulable), sangrado desde la 12, Contrahechizo contra cualquier carta, Dardo 80, la Descarga deja Torpeza, elementales del Druida, Juicio del Paladín, dibujos sin repetir. Pendiente: una carta dorada por clase.
- **Animaciones** (`docs/prompts-animaciones.md`): efectos de AO que no usábamos (crítico con tajo rojo y otro sonido, elementales, nube, invisibilidad, último aliento) y la primera tanda hecha con ChatGPT (tajo, lluvia de flechas, notas del Bardo de colores, carga de Arcana, cúpula del Juramento). El tajo y la lluvia se espejan según el lado. La tanda 2 también está: crítico, bloqueo, escudo que frena, veneno, sangrado, Fantasma, salida, Parálisis, Contrahechizo, Celeridad, Torpeza y la flecha que viaja del arquero al objetivo.
- Antes: mantener los turnos alternados.
  - Para sumar decisión, probar un **bono de +10 %** si jugás dos cartas de la misma escuela en el turno.
  - Una **barra de vida del equipo** arriba.
- El sangrado desde la ronda 10 cumple el papel de la "luna de sangre" de Axie.

### Más personajes
- **Hoy:** cara, ropa y equipo se eligen, pero son solo aspecto. A futuro, que el equipo se gane o se compre.
- **Idea del 14/12: desbloquear aspectos ganando.** Ropas, cascos y armas que se van habilitando a medida que ganás partidas con esa clase. Así también podrían volver las ropas de piel blanca para el elfo oscuro como premio, si se quiere.
- **Próximo paso:** elegir **raza por clase**, por ejemplo un Mago humano o elfo. Requiere:
  - Cuerpos de raza alta y baja (AO tiene ropas distintas para Enano/Gnomo).
  - Que el motor reciba la raza elegida. Ya lo soporta con `races` en las reglas.
- **Clases nuevas posibles con lo que hay en AO:**
  - Bardo, con laúd y flauta.
  - Cazador, con arco y Flecha del cazador.
  - Nigromante, con Llamado nigromante y el efecto de Drenar.
  - Pirata, que encaja con el mapa del muelle.

  Cada una necesita 5 o 6 cartas, sus pruebas y una pasada de simulación.

### Etapas del brief que siguen
- **Etapa 5:** 1v1 en línea con un servidor Node con WebSocket autoritativo. El motor ya es puro y serializable, así que el servidor solo lo envuelve.
- **Etapa 6:** pantalla final con resumen de la partida, daño por héroe y cartas más usadas.
- **Etapa 7:** Docker para el servidor y el cliente compilado.
- **Documentación:** `docs/reglamento.md` con las reglas completas y un README.

## Licencias
- Gráficos y sonidos de **Argentum Online Libre** y **aoweb**. Damián Catanzaro confirmó que los gráficos son libres, y AO Libre se publica bajo AGPL-3.0. Ver `assets/Creditos-AO.txt` y `LICENSE`.
- **Sonido de Apocalipsis**: recortado de un video de YouTube de FuriusAO. Tenemos su permiso para usarlo (15/12/2026).
- **Noland Studios**: licencia comunitaria no comercial (registro AO-NC-000001, aceptada 18/12/2026) para el paquete `ao1-classic-curated-2026.12.16`. El paquete y el certificado no van a git. Del paquete se usa la música de zona: `npm run musica` copia 9 OGG a `assets/musica/` (también fuera de git). Sin esos archivos el juego anda callado.
