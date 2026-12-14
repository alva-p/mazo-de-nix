# Tres Estandartes · avance

Última actualización: 13/12/2026.

## Cómo probarlo

```sh
npm install
npm run dev        # juego en el puerto que muestra Vite (por defecto http://localhost:5173)
npm test           # 66 pruebas del motor
npm run sim -- --n 50 --compare   # simulación de balance (partidas bot contra bot)
```

`assets/avance.html` (abierto desde el servidor de desarrollo) muestra todas las figuras, efectos con sonido y mapas.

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
- **Sangrado** desde la ronda 15, en lugar del desempate por vida en la ronda 20.
- Ajustes de 7 cartas.
- **Maná**: el que empieza arranca con 3 de maná y 4 cartas; el segundo con 4 de maná y 5 cartas. Se gana 3 por turno, con tope de 10. Nunca se arranca con 10.
- Balance medido en 20.000 partidas (`docs/sim/05-mana-3.md`):
  - El que empieza gana el **50,0 %**; en el prototipo ganaba el 59,4 %.
  - Las 6 clases quedan entre 46 y 53 %.

### Lo visual (todo sale de `assets/manifest.json`)
- **Figuras de las 6 clases**, armadas con piezas reales de AO: cuerpo, cabeza, arma, escudo y casco.

  | Clase | Raza | Equipo |
  |---|---|---|
  | Mago | Gnomo | Túnica de mago oscuro, vara, sombrero |
  | Clérigo | Humano | Manto de sacerdote, garrote |
  | Guerrero | Enano | Placas, hacha, escudo de hierro, casco |
  | Asesino | Elfo oscuro | Túnica negra, cuchillas, capucha |
  | Druida | Elfo | Brial del bosque, bastón |
  | Paladín | Enano | Placas, martillo, escudo imperial, casco de plata |

  - Están **quietas** y solo "respiran", cada una a destiempo.
  - Las tuyas miran a la derecha y las del rival a la izquierda.
- **Caras para elegir**: entre 5 y 8 por clase, de hombre y de mujer de la misma raza (99 imágenes en total). Se cambian con las flechas ‹ › de la pantalla de elección y se usan en la partida.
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
  | Ullathorpe (la fuente) | 1 |
  | Nix (con el cartel de bienvenida) | 34 |
  | Muelle de Banderbill (con barco) | 61 |
  | Catacumbas | 42 |
  | Dungeon Inferno | 184 |
  | Dungeon Veriil (con agua) | 145 |
  | Minas de Hierro | 33 |
  | Cementerio de Viejas Glorias | 159 |

  En la pantalla de elección se elige el campo o "Al azar".
- **Herramientas** para regenerar el arte (`tools/arte/`):
  - `ao.py`: compone personajes y efectos con las tablas de aoweb. Los gráficos que aoweb no trae los baja del cliente de AO Libre.
  - `heroes.py`: genera las figuras y las caras.
  - `mapas.py`: dibuja los fondos. Con `--vista` muestra mapas enteros para elegir recortes.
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
1. **Sonido real de Apocalipsis.** Hoy suena el WAV 27 de AO Libre. Falta la muestra que ibas a mandar: dejala en la carpeta del proyecto y la comparo con las versiones de AO Libre, aoweb y Tierras del Sur.
2. **Balance de cartas.** El balance por clase y por quién empieza está bien, pero falta mirar carta por carta: cuáles se juegan siempre, cuáles nunca y el costo contra el efecto. `npm run sim` ya cuenta todo esto; falta agregar uso y victorias por carta.
3. **Mano llena.** Con 8 o más cartas la última queda tapada por "Terminar turno": hay que achicar las cartas o abanicarlas.
4. **Celular.** El tablero se adapta pero no está probado en pantallas chicas.

### Ideas de mecánica (de Axie Origins y Kojin Arena, sin copiar)
- **Mantener los turnos alternados.** Son más claros y ya están balanceados.
  - Para sumar decisión, probar un **bono de +10 %** si jugás dos cartas de la misma escuela en el turno.
  - Una **barra de vida del equipo** arriba.
- El modo simultáneo de Kojin (todos eligen a la vez y actúa el más rápido) puede ser un experimento aparte detrás de `RULES`, no el modo principal.
- El sangrado de la ronda 15 ya cumple el papel de la "luna de sangre" de Axie. Ver con partidas reales si arranca demasiado tarde.

### Más personajes
- **Hoy:** las caras son solo de aspecto.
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
- **No se usan** los recursos de Noland Studios (`ao-org/Recursos`, CC BY-NC-ND).
