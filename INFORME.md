# 1. Vision y alcance

**Grimorio de Ullathorpe** es el título que muestra el prototipo. **Argentum Cartas** aparece en la cabecera y `Argentum-Cartas` es el nombre de la carpeta. Nombre comercial definitivo: **No definido**.

**Corte del informe:** 13 de diciembre de 2026. Se tomó como fuente de verdad el directorio `/home/alva/Proyectos/Argentum-Cartas`. No se detectó un repositorio Git en la carpeta ni en sus directorios superiores. Para identificar la versión documentada, el SHA-256 de `juego.js` es `bc40b915b0aa4f8c52b08783323a7ad00b608cb0d5e3fdee829fa29c268cd5fe`.

- **Visión del usuario.** Juego propio de cartas y combate táctico por turnos con clases, lugares, hechizos y sonidos familiares de Argentum Online, especialmente Tierras del Sur (TDS). Axie Infinity y Kojin son referencias para la experiencia de combate por equipos. Las reglas concretas que ya existen se detallan en la sección 4.
- **Estado jugable.** Duelo individual de tres contra tres frente a un rival automático local. Se puede elegir la compañía, jugar cartas, consultar el registro, ganar o perder y volver a formar equipo.
- **Prioridad expresada.** Identificar y organizar recursos auténticos y sus condiciones de uso. El ejemplo elegido por el usuario es lanzar Descarga eléctrica contra un rival y reconocer el sonido. Hoy la carta resuelve el daño y el catálogo permite escuchar un WAV verificado de AO Libre. Falta conectar ambos.
- **Plataforma.** Web estática en español de Argentina. Funciona desde archivo local y por HTTP. El CSS adapta el diseño a escritorio y pantallas angostas. Aplicaciones nativas de escritorio y móvil, instalación como PWA y publicación en producción: **No definido**.
- **Web3.** La implementación actual es local. La selección, la mano, el maná y los resultados viven en la memoria de la pestaña. Ninguna regla requiere cuentas, propiedad digital, firmas o transacciones. La inspiración en Axie Infinity se refiere al juego por turnos. Integración Web3 futura: **No definido**.
- **Más adelante.** El usuario dejó para una fase futura la elección o creación de un personaje propio. El selector actual elige clases para el equipo. Progresión, colección persistente, economía, campaña y PvP en línea: **No definido**.

# 2. Stack tecnico

| Capa | Estado comprobado |
|---|---|
| Interfaz | HTML5, CSS con Grid, Flexbox, variables, media queries y animación CSS. Tipografía del sistema y Georgia. |
| Lenguaje de juego | JavaScript de navegador en modo estricto. Script clásico con `defer`, objetos, arrays, `Set`, funciones, promesas y `async/await`. |
| Motor o framework | DOM nativo. `render()` genera HTML y lo asigna a `#game`. Sin React, motor 2D, canvas ni compilador. |
| Audio del duelo | Web Audio API. `AudioContext`, osciladores, envolventes de ganancia y un intervalo de 330 ms. |
| Catálogo | Página HTML autónoma con CSS, JS, búsqueda por categoría y reproductor HTML `audio`. Los registros ya están escritos en el HTML. Los JSON son datos consultables por separado. |
| Backend y API | **No definido**. El servidor HTTP opcional se limita a entregar archivos. |
| Base de datos y persistencia | **No definido**. No se usan `localStorage`, IndexedDB ni una base remota. Recargar descarta la partida. |
| Blockchain y bibliotecas Web3 | **No definido**. |
| Dependencias del juego | APIs nativas del navegador. No hay `package.json`, gestor de paquetes requerido, módulos externos, archivos de entorno ni proceso de build. |
| Pruebas | Node.js v22.22.2 observado. El test usa `node:test`, `node:assert/strict`, `node:fs`, `node:vm` y `node:path`. |
| Entorno de comprobación | Linux, Python 3.14.10 para servir archivos opcionalmente y Chromium 159.0.8154.6 con Playwright externo para comprobaciones puntuales. Son versiones del entorno observado. El proyecto no fija versiones mínimas. |
| Lanzador | Script POSIX `sh` y `xdg-open` en Linux. Abre la página del catálogo en el navegador predeterminado. |

Los proyectos AOWeb, TDS y AO Libre se consultaron como fuentes. Sus servidores, bases de datos y motores carecen de integración con este prototipo.

# 3. Estructura del codigo

```text
Argentum-Cartas/
├── index.html                    Página de entrada del duelo
├── estilo.css                    Diseño, estados visuales y adaptación móvil
├── juego.js                      Clases, cartas, estado, reglas, bot, DOM y audio
├── combate.test.cjs              Prueba automatizada de combate
├── catalogo                      Lanzador ejecutable del catálogo en Linux
├── LICENSE                       GNU Affero General Public License v3
├── INFORME.md                    Este documento de traspaso
└── assets/
    ├── Creditos-AO.txt           Créditos del cliente de AO Libre
    ├── mago.jpg, druida.jpg, guerrero.jpg, paladin.jpg
    ├── <id>.png                  12 íconos utilizados por las cartas
    ├── campo/
    │   ├── plaza.webp            Escena de Ullathorpe
    │   ├── <clase>-<raza>-<lado>-<variante>.png   80 tiras
    │   ├── fx-<id>.png           9 tiras de efectos
    │   ├── sonido-<id>.mp3       7 efectos comprimidos
    │   ├── 4.mid                 Tema de Ullathorpe
    │   └── ullathorpe.mp3        Versión local reproducible
    └── catalogo/
        ├── index.html            Buscador y reproductor independientes
        ├── fuentes.json          Repositorios, revisiones y licencias generales
        ├── hechizos.json         Hechizos por versión
        ├── consumibles.json      Objetos, gráficos y relaciones de sonido
        ├── sonidos.json          Eventos, duración, origen y hashes
        ├── musica.json           Música, créditos, enlaces y mapas asociados
        ├── ciudades.json         Coordenadas por versión
        ├── mapas.json            Nombres, zonas, terreno y MP3
        ├── zonas.json            Posiciones de NPC y salidas
        └── sonidos/              43 WAV disponibles localmente
```

### Cómo correrlo

Desde una terminal de Linux, en la máquina actual:

```bash
cd /home/alva/Proyectos/Argentum-Cartas
xdg-open index.html
./catalogo
node --test combate.test.cjs
```

Cada comando después de `cd` cumple una función independiente. Desde una conversación local de Codex CLI se puede escribir `!./catalogo` en la raíz del proyecto. Para abrir los dos HTML en otros sistemas basta usar el navegador. Si el navegador predeterminado imprime errores al recibir la ruta, la opción HTTP permite comprobar el acceso de forma directa.

```bash
cd /home/alva/Proyectos/Argentum-Cartas
python3 -m http.server 8000 --bind 127.0.0.1
```

Abrir [el duelo](http://127.0.0.1:8000/) o [el catálogo](http://127.0.0.1:8000/assets/catalogo/). El proceso se detiene con `Ctrl+C`. Los enlaces a GitHub y las pistas remotas requieren conexión. El duelo y las muestras locales funcionan desde el disco.

### Mapa de lectura de juego.js

| Línea inicial | Responsabilidad |
|---|---|
| 3, 10 y 13 | `classes`, constructor `spell` y lista `book`. Fuente efectiva del balance. |
| 27 a 30 | Selector DOM, identificadores de clases, selección inicial, estado y controles de la interfaz. |
| 32, 40, 43 y 44 | `shuffle`, `newSide`, `alive` y `beginTurn`. Creación del equipo, barajado, recursos y robo. |
| 64 y 68 | `targets` y `apply`. Validación de objetivos, gasto, descarte, escudo, daño, estados y curación. |
| 99 y 106 | `setup` y `start`. Selección de clases e inicio de una partida. |
| 113, 121 y 124 | `board`, `available` y `render`. Equipos, objetivos habilitados, mano, mensaje, registro y resultado. |
| 137 | `cast` coordina resolución, registro, destello, final de partida y efecto sonoro. |
| 147, 167 y 168 | `botMove`, `delay` y `endTurn`. Evaluación de movimientos y transición de turnos. |
| 191 | Delegación de clics sobre `#game`. Selección, nueva partida, carta, objetivo y fin de turno. |
| 216 a 221 | Ventanas de reglas y créditos. |
| 222 a 259 | Síntesis de sonido, interruptor de música e inicio con `setup()`. |

**Detalle para mantener el proyecto.** `juego.js` ejecuta código del DOM al cargarse. El test crea un documento mínimo y evalúa el archivo con `node:vm` para acceder a funciones internas. El catálogo tiene sus propios eventos y HTML. Cambiar `hechizos.json` no actualiza automáticamente las filas de su página ni el arreglo `book`. La carpeta del proyecto no contiene el generador de ese HTML.

Existe una copia autónoma previa en `/home/alva/Descargas/Grimorio de Ullathorpe.html` con las imágenes incrustadas. Está fuera del directorio de trabajo. El desarrollo debe partir de los archivos de la raíz. Si se vuelve a distribuir esa copia, hay que comprobar que corresponda a la versión vigente.

# 4. Reglas del juego implementadas

### Formación, mazo y mano

1. El jugador elige exactamente tres clases distintas entre cuatro. El equipo inicial es Mago, Druida y Guerrero. Tocar una clase seleccionada la quita. Al tocar una cuarta con el equipo completo, reemplaza la última elegida.
2. El rival baraja las cuatro clases y toma las tres primeras. Ambos equipos pueden compartir clases. La identidad de una unidad dentro de un bando es su clase.
3. Cada clase aporta tres diseños con dos copias de cada uno. Por bando hay **9 cartas diferentes, 18 cartas físicas en el mazo inicial**. El juego contiene 12 diseños en total. Las dos copias de cada diseño referencian el mismo objeto de `book`.
4. Cada bando empieza con maná 0, mano, mazo y descarte vacíos. `beginTurn` crea su mazo al abrir su primer turno. Se usa Fisher–Yates sobre una copia con `Math.random()`.
5. El bando activo descarta la mano anterior completa, retira del mazo y del descarte las cartas de sus unidades caídas y roba hasta tener cuatro. Si el mazo se vacía durante el robo, mezcla el descarte y sigue. No hay robo instantáneo después de jugar una carta.
6. Con dos clases vivas quedan 12 copias utilizables y con una quedan 6. Una carta de un personaje caído puede seguir visible durante el turno rival, hasta el siguiente refresco de mano.

### Maná, rondas y acciones

- **Maná compartido por equipo.** Al abrir el turno se aplica `Math.min(5, side.mana + 3)`. Se arranca con 3. Terminar con 0, 1, 2 o más deja 3, 4, 5 o 5 al iniciar el siguiente turno propio. El máximo de maná efectivo conservado es 2.
- **Iniciativa.** La ronda 1 empieza con la persona. Las fases son `you`, `foe`, `won` y `lost`. El contador aumenta al terminar el turno completo del bot, siempre que siga el combate.
- **Acción.** Se elige carta y luego una unidad habilitada. Tocar otra vez la carta cancela la selección. Cada lanzamiento válido se resuelve en el momento. Se puede jugar más de una carta de la misma clase en un turno.
- **Validación.** `apply` exige lanzador vivo, carta presente en la mano, maná suficiente y objetivo legal. Una jugada inválida devuelve una cadena vacía sin consumir la carta ni el maná. La fase se controla fuera de `apply`.
- **Pasar.** El jugador pulsa Terminar turno aunque ya no tenga jugadas. También puede pasar conservando recursos. El bot recibe su propia mano, espera inicialmente 450 ms y deja 750 ms entre acciones mientras conserva opciones legales.
- **Bot.** Evalúa cada par carta–objetivo. Para daño estima PV que puede quitar después del escudo, suma 6 por baja y 2 si la carta enreda. En área suma el valor sobre los enemigos vivos. Para curación considera la vida realmente faltante. Para protección usa `max(0, escudo de la carta − escudo actual)` ponderado por 0,9 si el objetivo tiene menos de 10 PV y por 0,45 en los demás casos. Divide por coste, agrega un aleatorio entre 0 y menos de 3, elige el mayor y recalcula tras cada acción. Puede gastar maná aun con utilidad base cero.
- **Victoria.** `cast` verifica después de cada lanzamiento si al oponente le quedan unidades vivas. En cuanto cae la última se muestra victoria o derrota, con registro y opción de volver a la selección. Empate, fatiga, límite de rondas y temporizador de decisión: **No definido**.

### Estados y orden de resolución

| Mecánica | Comportamiento efectivo |
|---|---|
| PV | Una unidad vive con `hp > 0`. El daño se limita a sus PV y las curaciones a su máximo. |
| Escudo | Empieza en cero. Se acumula sin tope y persiste entre turnos. Absorbe daño antes de los PV. Rompeguardia lo elimina antes de calcular el impacto. |
| Enredado, `root` | Agrega 4 al próximo impacto. Se aplica antes de descontar escudo. Un bloqueo total también consume el bono. Si el nuevo golpe tiene `root` y la unidad sobrevive, queda enredada nuevamente. El efecto no se acumula ni inmoviliza. |
| Área | Tormenta astral exige seleccionar un enemigo vivo y luego golpea a todos los enemigos vivos, resolviendo cada escudo y cada marca por separado. |
| Curación directa | Savia vital exige un aliado vivo y herido. Puede elegirse el propio Druida. |
| Protección | Las cartas de escudo admiten cualquier aliado vivo, incluido el lanzador. |
| Efecto sobre el lanzador | Estocada solar da 2 de escudo y Juicio recupera hasta 3 PV después del golpe, incluso si el enemigo bloqueó todo. |
| Caída | Con cero PV se excluye de objetivos, pierde el enredo y sus cartas salen de circulación al abrir el próximo turno del bando. |
| Veneno, parálisis, silencio, invisibilidad, invocaciones, resurrección y consumibles jugables | **No definido**. Hay referencias en los datos de AO y TDS. El motor de duelo todavía carece de estas reglas. |

# 5. Cartas

Las doce están en `juego.js`, función `spell` y arreglo `book`, líneas 10 a 26. Coste en maná. El daño indicado es base antes de escudos y enredo. Un cero significa que la carta carece de ese efecto. Escuela adicional a la clase y sistema de rarezas: **No definido**.

| Línea | Carta | Clase | Coste | Daño | Escudo | Curación | Efecto y objetivo | Rareza | Ícono AO Libre |
|---:|---|---|---:|---:|---:|---:|---|---|---|
| 14 | Dardo mágico | Mago | 1 | 6 | 0 | 0 | Un enemigo | No definido | 16057.png |
| 15 | Descarga eléctrica | Mago | 2 | 12 | 0 | 0 | Un enemigo | No definido | 16004.png |
| 16 | Tormenta astral | Mago | 3 | 8 por rival | 0 | 0 | Todos los enemigos vivos | No definido | 25060.png |
| 17 | Raíces | Druida | 1 | 3 | 0 | 0 | Enreda si sobrevive | No definido | 16000.png |
| 18 | Savia vital | Druida | 1 | 0 | 0 | 8 | Aliado herido, incluido el Druida | No definido | 25016.png |
| 19 | Espinas | Druida | 2 | 8 | 0 | 0 | Enreda si sobrevive | No definido | 20013.png |
| 20 | Tajo | Guerrero | 1 | 7 | 0 | 0 | Un enemigo | No definido | 16052.png |
| 21 | Rompeguardia | Guerrero | 2 | 9 | 0 | 0 | Elimina todo el escudo enemigo antes del golpe | No definido | 16051.png |
| 22 | Cubrir flanco | Guerrero | 1 | 0 | 7 | 0 | Un aliado vivo | No definido | 20011.png |
| 23 | Estocada solar | Paladín | 1 | 6 | 2 | 0 | Golpea a un enemigo y protege al Paladín | No definido | 16055.png |
| 24 | Égida | Paladín | 1 | 0 | 9 | 0 | Un aliado vivo | No definido | 20010.png |
| 25 | Juicio | Paladín | 2 | 10 | 0 | 3 | Golpea a un enemigo y cura al Paladín | No definido | 25068.png |

**Modelo de datos.** `owner` indica la clase. `name`, `cost`, `icon` y `rules` son los campos comunes. Los efectos opcionales se expanden en el mismo objeto con `...effect`. Las claves son `damage`, `area`, `root`, `heal`, `breaks`, `shield`, `ward` y `drain`. El valor de `icon` se usa para cargar `assets/<icon>.png`. Cada carta carece de identificador propio estable, campo de audio y campo de FX.

**Ejemplo de encadenamiento probado.** Un Guerrero con 35 PV y 5 de escudo recibe Raíces. Queda con 35 PV, 2 de escudo y enredado. Dardo mágico suma 6 + 4, consume 2 de escudo y le deja 27 PV. Otro Dardo le deja 21 PV. El coste conjunto es 3 de maná.

# 6. Personajes

`classes` en `juego.js` contiene los cuatro arquetipos. `newSide` crea cada unidad con `id` de clase, `hp`, `max`, `shield: 0` y `root: false`.

| Clase | ID | PV iniciales y máximos | Rol | Rasgo práctico |
|---|---|---:|---|---|
| Mago | `mago` | 23 | Daño arcano | Golpes directos y daño a toda la compañía rival |
| Druida | `druida` | 27 | Control y curación | Prepara el golpe siguiente o recupera PV |
| Guerrero | `guerrero` | 35 | Combate cuerpo a cuerpo | Mayor reserva de vida y destrucción de escudos |
| Paladín | `paladin` | 31 | Protección | Escudo aliado, protección propia y autocuración |

El equipo inicial suma 85 PV repartidos entre tres barras. El maná se comparte. Las unidades no tienen estadísticas independientes de ataque, defensa, velocidad, iniciativa, precisión, crítico o afinidad. Los valores de daño y soporte vienen de cada carta.

**Razas jugables:** **No definido**. Hay cinco variantes gráficas preparadas con los identificadores `humano`, `elfo`, `oscuro`, `enano` y `gnomo`. El identificador `oscuro` corresponde a la variante visual de elfo oscuro. No hay selector de raza ni modificadores raciales. Las dos variantes visuales numeradas 0 y 1 tampoco tienen una mecánica de nivel o equipamiento asociada.

**Identidad persistente, nombre personal, experiencia, equipamiento funcional, inventario y creación de personaje:** **No definido**. Al volver a la selección se conserva la composición elegida en esa sesión y se inicia un combate nuevo con los PV restaurados.

# 7. Assets

**Cómo leer la procedencia.** La marca **[AO Libre]** identifica archivos del cliente o del servidor de Argentum Online Libre y derivados preparados localmente. **[TDS]** y **[AOWeb]** identifican datos y referencias de esas versiones. La licencia general documentada en `LICENSE` es GNU AGPL v3. En `fuentes.json` constan las revisiones de los proyectos externos. La licencia de un repositorio y la autorización individual de una composición, un arreglo o un gráfico de terceros son datos distintos.

### Recursos que utiliza el duelo

| Recurso | Uso real | Fuente y licencia documentada |
|---|---|---|
| **[AO Libre]** `assets/mago.jpg`, `druida.jpg`, `guerrero.jpg`, `paladin.jpg`, `bardo.jpg` (`BARDO.JPG`) y `cazador.jpg` (`CAZADOR.JPG`) | Selección y ambos equipos durante el duelo. Miden 167 × 210. | Coinciden por hash Git con archivos de `Graficos/Interfaces` del cliente. El hash del Guerrero también coincide con `WARRIOR.JPG`. AGPL-3.0 general del cliente. [Interfaces originales](https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/Graficos/Interfaces) |
| **[AO Libre]** Doce PNG numerados de la sección 5 | Íconos de la mano. Once son 32 × 32 y `25016.png` mide 28 × 30. | Coinciden por hash con los archivos de `Graficos`. Los nombres originales de 25060 y 25068 tienen extensión `.PNG` en mayúsculas. [Gráficos originales](https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/Graficos) |
| **[AOWeb]** Íconos agregados el 15/12: `16006`, `16048`, `16049`, `16050`, `16054`, `16058`, `16062`, `16065`–`16068`, `16072`, `16089`, `22013`, `22031`, `22035`, `22052`; y `npc-153.png`, `npc-541.png`; efectos `fx/fx-1`, `-6`, `-16`, `-21`, `-26`, `-30`, `-34`, `-35` | Dibujo de cartas: arcos y flechas, laúdes y flautas, dagas, pergamino del Antídoto Mágico, libro, copa. Los `npc-` son el primer cuadro de frente de los NPC Elemental de Fuego (cuerpo 153) y Elemental de Agua (cuerpo 541). | Sacados de `frontend/public/graphics` de aoweb por `tools/arte/manifest.py` (misma numeración que AO Libre); no se verificaron por hash contra el cliente de AO Libre. [Recursos públicos de AOWeb](https://github.com/dcatanzaro/aoweb/tree/f55f02635e008ed0e831742d28be5385f0583bd3/frontend/public) |
| **[Propio]** `fx/fx-tajo.png`, `fx-lluvia.png`, `fx-notas.png`, `fx-carga.png`, `fx-escudo.png`; tanda 2: `fx-critico`, `-bloqueo`, `-frena`, `-veneno`, `-sangrado`, `-fantasma`, `-sale`, `-paralizado`, `-contrahechizo`, `-celeridad`, `-torpeza`, `-flecha` | Efectos de golpe, lluvia de flechas, notas del Bardo, carga de Arcana y Juramento. | Los generó el usuario con ChatGPT el 15/12, con los pedidos de `docs/prompts-animaciones.md` (sin arte de otros juegos como referencia). Llegaron por `arte-nuevo/transparente/`. |
| **[AO Libre]** `assets/Creditos-AO.txt` | Enlace en el diálogo de créditos. | Coincide con `INIT/Creditos.txt`. Acredita a Jorge «Sonic» Leni y Ricardo Amil en música y sonidos, colaboradores y remasterizadores. [Créditos](https://github.com/ao-libre/ao-cliente/blob/7d32d61759d6b95069aba72ae12bed03c1d13700/INIT/Creditos.txt) |
| Música del prototipo | Secuencia de 16 notas, bajo de cuatro notas y paso de 330 ms. Empieza apagada. | Generada en `musicStep` y `tone`. Los créditos locales la atribuyen al duelo. Código bajo la licencia del proyecto. |
| Efectos del prototipo | Dos notas descendentes para daño y dos ascendentes para soporte. El mismo interruptor controla música y efectos. | Generados por `soundEffect` en `juego.js`. La llamada `if (!timer) return` deja todo en silencio cuando la música está apagada. |
| Interfaz, barra de vida y destello | CSS, colores, bordes, posición y animación `hit` de medio segundo. | `estilo.css` del proyecto. Se respeta `prefers-reduced-motion`. |

### Recursos preparados y catálogo

| Recurso | Inventario y estado |
|---|---|
| **[AO Libre]** `assets/campo/plaza.webp` | Vista local del mapa de Ullathorpe preparada a partir de recursos del cliente. Se usa como cabecera del catálogo. El tablero de combate usa retratos sobre un fondo CSS. |
| **[AO Libre]** Tiras de personajes | 80 PNG derivados de los recursos gráficos. Cuatro clases × cinco razas × dos lados, `you` y `foe`, × dos variantes, 0 y 1. Se prepararon seis cuadros por tira. Sin conexión con el render del duelo. |
| **[AO Libre]** Tiras de efectos | Nueve PNG `fx-2`, `fx-3`, `fx-8`, `fx-9`, `fx-11`, `fx-12`, `fx-13`, `fx-15` y `fx-20`. Se enlazan desde el catálogo cuando corresponde. El 11 corresponde a Descarga eléctrica y el 15 a Dardo mágico en los datos consultados. |
| **[AO Libre]** Efectos comprimidos | Siete MP3 locales `sonido-16`, `17`, `18`, `27`, `110`, `113` y `114` en `assets/campo/`. Proceden de conversiones de WAV del cliente. No se cargan durante el duelo. |
| **[AO Libre]** `assets/catalogo/sonidos/` | 43 WAV locales entre 223 archivos indexados. Se comprobaron los 43 SHA-256. El 82 se convirtió a PCM de 16 bits para el navegador. Los demás locales conservan los bytes de origen. [Banco WAV](https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/AUDIO/WAV) |
| **[AO Libre]** `assets/campo/4.mid` y `ullathorpe.mp3` | MIDI de Ullathorpe acreditado a Jorge «Sonic» Leni y versión reproducible local. El catálogo reproduce el MP3. El archivo local y el `4.mp3` remoto tienen procedencias técnicas distintas. [MIDI 4](https://github.com/ao-libre/ao-cliente/blob/7d32d61759d6b95069aba72ae12bed03c1d13700/AUDIO/MIDI/4.mid) |
| **[AO Libre]** `musica.json` | 184 entradas, 112 MIDI y 72 MP3. Son archivos, incluidas variantes y arreglos. 18 MIDI tienen autores de AO identificados, 10 de Sonic y 8 de Amil. Las 184 licencias individuales figuran «Sin verificar». Hay referencias a obras de terceros. [MIDI](https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/AUDIO/MIDI) · [MP3](https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/AUDIO/MP3) |
| **[TDS] [AO Libre] [AOWeb]** `hechizos.json` | 138 registros por versión, con nombres repetidos entre juegos. 41 de TDS, 50 de AO Libre y 47 de AOWeb. Hay entradas para NPC. Los 12 diseños de `book` determinan qué se puede jugar. |
| **[AO Libre]** `consumibles.json` | 45 objetos con identificador, tipo, índice gráfico, WAV cuando está identificado y fuente. La poción negra figura sin audio confirmado. [Objetos](https://github.com/ao-libre/ao-server/blob/ca6ad7ff428a585475373474ec5640eabe05961b/Dat/obj.dat) |
| **[TDS] [AO Libre]** `ciudades.json` | 17 registros de ubicaciones y coordenadas. Incluyen cárceles y puntos auxiliares. TDS registra Ullathorpe en mapa 128, (127, 128), Nix en 299, (92, 107), Banderbill en 293, (46, 54) y Ciudad Oscura en 236, (88, 78). [Ciudades TDS](https://github.com/tierrasdelsur/juego-server/blob/af9bfbbd37cc62a9f74d8124c3d50a0b1b1ae2f8/Dat/Ciudades.Dat) |
| **[AO Libre]** `mapas.json` y `zonas.json` | 317 fichas de mapa. En 24 zonas hay 432 posiciones de NPC y criaturas, con conexiones de salida. En el mapa 1 de Ullathorpe hay banqueros en (65, 46) y (77, 49), herrero en (33, 63), mago en (62, 63) y sacerdote en (77, 63). Se registran siete destinos de salida. En el mapa 290 hay un carácter ilegible en el origen. [Mundo Alkon](https://github.com/ao-libre/ao-server/tree/ca6ad7ff428a585475373474ec5640eabe05961b/Mundos/Alkon) |
| **[AOWeb]** Planos, íconos y OGG | Enlaces externos de referencia. Un mismo número de mapa o archivo puede tener contenido diferente en otra versión. [Recursos públicos de AOWeb](https://github.com/dcatanzaro/aoweb/tree/f55f02635e008ed0e831742d28be5385f0583bd3/frontend/public) |

### Correspondencias que conviene preservar

| Acción | TDS | AO Libre | AOWeb | Recurso local de AO Libre |
|---|---|---|---|---|
| Descarga eléctrica | Hechizo 23, WAV 52, FX 11 | Hechizo 23, WAV 113, FX 11 | Hechizo 23, OGG 113, FX 11 | `assets/catalogo/sonidos/113.wav`, `assets/campo/sonido-113.mp3` y `assets/campo/fx-11.png` |
| Dardo mágico | Hechizo 2, WAV 16, FX 15 | Hechizo 2, WAV 114, FX 15 | Hechizo 2, OGG 114, FX 15 | `assets/catalogo/sonidos/114.wav` y `assets/campo/fx-15.png` |
| Apocalipsis | WAV 27 | WAV 27 | OGG 27 | `assets/catalogo/sonidos/27.wav` |
| Poción roja o azul | Sonido 46 | Sonido 46 | Sin contrastar | `assets/catalogo/sonidos/46.wav` |
| Comida general | Sonido 7 | Sonido 7 | Sin contrastar | `assets/catalogo/sonidos/7.wav` |
| Manzana | Variante específica sin confirmar | 82 para objetos 1 y 467, 7 para el 64 según las condiciones actuales | Sin contrastar | `assets/catalogo/sonidos/82.wav` |

Descarga eléctrica usa las palabras `T'HY KOOOL` en TDS y AO Libre. El valor histórico de 460 de maná pertenece a las fichas consultadas. En el duelo cuesta 2. En la investigación se comparó la forma de onda de `113.ogg` de AOWeb con `113.wav` de AO Libre y se obtuvo una correlación normalizada aproximada de 0,983. El WAV 52 de AO Libre es otra muestra y figura como referencia. La identidad acústica del 52 de TDS sigue sin confirmarse. [Hechizo 23 en TDS](https://github.com/tierrasdelsur/juego-server/blob/af9bfbbd37cc62a9f74d8124c3d50a0b1b1ae2f8/Dat/Hechizos.dat#L580) · [Hechizo 23 en AO Libre](https://github.com/ao-libre/ao-server/blob/ca6ad7ff428a585475373474ec5640eabe05961b/Dat/Hechizos.dat#L1393) · [Hechizos de AOWeb](https://github.com/dcatanzaro/aoweb/blob/f55f02635e008ed0e831742d28be5385f0583bd3/frontend/public/init/spells.json#L709)

El cliente TDS llama a `Sonido_Play(46)` para el mensaje de pociones y el servidor usa `SOUND_COMIDA` con valor 7. AO Libre distingue la mordida de manzana por identificador de objeto. [Poción en TDS](https://github.com/tierrasdelsur/juego-cliente/blob/574ece10a893cd4511951014e5002d76f19a3311/Cliente/Codigo/TCP_LEAN_CLIENTE.bas#L3554) · [Constantes de TDS](https://github.com/tierrasdelsur/juego-server/blob/af9bfbbd37cc62a9f74d8124c3d50a0b1b1ae2f8/Codigo/Declares.bas#L158) · [Consumo en AO Libre](https://github.com/ao-libre/ao-server/blob/ca6ad7ff428a585475373474ec5640eabe05961b/Codigo/InvUsuario.bas#L1660)

### Procedencia y alcance de las licencias

- **[AO Libre]** El cliente y el servidor consultados declaran AGPL-3.0. El proyecto conserva `LICENSE` y `assets/Creditos-AO.txt`. La procedencia está documentada por revisión y por hash para los archivos que lo permiten. Falta comprobar los permisos individuales de los recursos elegidos para distribuir, especialmente composiciones y arreglos de terceros. [Licencia del cliente](https://github.com/ao-libre/ao-cliente/blob/7d32d61759d6b95069aba72ae12bed03c1d13700/LICENSE) · [Licencia del servidor](https://github.com/ao-libre/ao-server/blob/ca6ad7ff428a585475373474ec5640eabe05961b/LICENSE)
- **[TDS] [AOWeb]** En las revisiones del catálogo no se identificó una licencia general. Se registraron datos de referencia y enlaces. Permiso específico para incorporar sus archivos al juego: **No definido**. [Servidor TDS](https://github.com/tierrasdelsur/juego-server) · [Cliente TDS](https://github.com/tierrasdelsur/juego-cliente) · [AOWeb](https://github.com/dcatanzaro/aoweb)
- **[AO, Noland Studios]** Otro repositorio consultado, `ao-org/Recursos`, indica CC BY-NC-ND 4.0 para sus recursos y condiciones adicionales para terceros. Está registrado como referencia externa en el catálogo. Su licencia pertenece a ese repositorio. [Condiciones de Noland Studios](https://github.com/ao-org/Recursos/blob/master/license.txt)
- **[Noland Studios, licencia comunitaria]** Desde el 18/12/2026 el proyecto tiene una licencia comunitaria no comercial de Noland Studios (registro AO-NC-000001, condiciones 2026-12-17.1) para el paquete `ao1-classic-curated-2026.12.16-fc40cdd6`. De ese paquete se usa la música de zona: 9 archivos `ost_*.ogg` y `licence.txt`, copiados con `npm run musica` a `assets/musica/` y servidos por el servidor del homelab. El paquete, el certificado y esos archivos no están en git.

# 8. Smart contracts (si hay)

**No definido**.

| Elemento | Estado |
|---|---|
| Contratos y direcciones | No definido |
| Estándares ERC-721, ERC-1155 y ERC-20 | No definido |
| Red, chain ID, proveedor RPC y explorador | No definido |
| Wallet, autenticación por firma y custodia | No definido |
| Tokens, NFT, marketplace y propiedad transferible | No definido |
| Despliegue local, testnet o mainnet | No definido |

El árbol actual carece de Solidity, ABI, clientes de wallet, scripts de despliegue y configuración de Hardhat o Foundry. El equipo se genera en memoria y todas las cartas de una clase están disponibles al elegirla.

# 9. Hecho vs pendiente

La prioridad marcada por el usuario es reunir los recursos auténticos. La creación de personaje queda para más adelante. El orden P0 a P2 es una propuesta de continuidad para el próximo asistente.

### Terminado y verificable

- [x] Selector de tres clases entre cuatro, rival automático y mazo por composición.
- [x] Ciclo completo de partida con turnos, energía de equipo expresada como maná, robo, descarte, remezcla, selección de objetivos y eliminación de cartas de caídos.
- [x] Doce cartas con daño, área, protección, curación, enredo, ruptura de escudo y efectos propios del Paladín.
- [x] Resultado final, nueva partida, reglas, créditos, registro, indicador de vida y efectos básicos de interfaz.
- [x] Síntesis de música y sonidos mediante Web Audio.
- [x] Catálogo local con buscador, seis categorías, reproductor, datos JSON, vínculos de procedencia y lanzador Linux.
- [x] Test de regresión para enredo y escudo.

### A medias

| Prioridad | Frente | Estado y criterio de cierre propuesto |
|---|---|---|
| P0 | Autenticidad sonora de TDS | Están identificados los índices. Falta una muestra legítimamente accesible de la versión objetivo para comparar el WAV 52 y documentar origen y permiso. |
| P0 | Música y derechos por archivo | Están catalogadas las pistas y los créditos conocidos. Falta identificar qué archivos se pueden distribuir en el alcance previsto y registrar evidencia por pista. |
| P0 | Primer lanzamiento audiovisual | Descarga ya da 12 de daño y existe el material de AO Libre. Falta asociar sonido y FX a la carta, reproducirlos sólo al confirmar una jugada válida y hacer que el resultado sea verificable para ambos bandos. |
| P1 | Tablero y personajes | Hay tiras, efectos y escenario preparados. La interfaz presenta retratos. Falta decidir el aspecto final y el uso de cada variante. |
| P1 | Mantenimiento del catálogo | HTML y JSON están disponibles. Falta una fuente única o un proceso reproducible para reconstruir la página cuando cambian los datos. |
| P1 | Pruebas y balance | Hay una prueba persistente y comprobaciones manuales. Falta automatizar los casos decisivos y evaluar el rendimiento de las cuatro combinaciones de equipo. |

### Falta o requiere decisión

- **P0.** Elegir el referente de audio para la primera integración. El 113 de AO Libre está verificado y disponible como muestra local. Si se exige fidelidad exacta a TDS, hay que identificar versión y archivo correspondiente antes de etiquetarlo como tal.
- **P1.** Definir si música y efectos se controlan por separado. Incluir comportamiento ante archivos ausentes, reproducción bloqueada y activación del sonido después de entrar al duelo.
- **P1.** Acordar el conjunto siguiente de cartas. Para cada una definir clase, coste, objetivo, interacción con escudo y duración. Los consumibles ya tienen referencias útiles para ese diseño.
- **P1.** Evaluar mensajes del registro, claridad del daño en área, experiencia móvil y decisión de terminar turno manualmente al quedarse sin jugadas.
- **P2.** Diseñar identidad del personaje, raza, apariencia, atributos y eventual progresión una vez fijado el alcance de esa etapa.
- **Sin prioridad asignada.** PvP en línea, backend, cuentas, colección persistente, rarezas, economía, Web3 y distribución nativa requieren una decisión de producto. No hay compromiso registrado de implementarlos.

### Verificación de esta entrega

- `node --test combate.test.cjs` produjo **1 prueba aprobada y 0 fallidas**.
- Se ejecutaron puntualmente las 12 cartas desde `juego.js` con `node:vm`. Se verificaron el gasto, un mazo inicial de 18 copias, la reducción a 12 al caer una clase y el tope de 5 de maná. Se reprodujo el caso de Juicio con daño totalmente bloqueado y recuperación propia.
- En Chromium se probó el interruptor de música, la ventana de reglas, el reemplazo del Guerrero por el Paladín, una partida hasta la derrota en ronda 9 y el reinicio. Para recorrer la partida se aceleraron las esperas del bot en la sesión de prueba.
- A 375 × 760 píxeles se verificó el ancho del documento y la carga de las imágenes una vez decodificadas. Se comprobaron también los doce íconos. Esto describe una emulación de pantalla, sin prueba física en Android o iOS.
- Se verificó la reproducción del WAV 113 en el catálogo, los 43 hashes locales de audio y las respuestas HTTP 200 del duelo, el script, el catálogo y el WAV 113 desde un servidor local temporal.
- Sólo `combate.test.cjs` forma parte del conjunto automatizado dentro del proyecto. Las demás verificaciones fueron puntuales.

# 10. Decisiones tomadas y problemas abiertos

### Decisiones y motivos

| Decisión | Fundamento disponible |
|---|---|
| Poner los recursos de Argentum y TDS primero | Prioridad explícita del usuario. El sonido reconocible de Descarga es el caso de referencia. |
| Dejar el personaje personalizable para otra etapa | El usuario indicó que la creación o elección detallada se evaluará más adelante. |
| Derivar el mazo de las clases elegidas | El código actual permite jugar de inmediato y limita la selección inicial a cuatro combinaciones. El motivo histórico adicional está **No definido**. |
| Ejecutar el combate en el navegador | La implementación existente permite probar partidas localmente sin instalar un servicio. La arquitectura final sigue abierta. |
| Mantener la versión de origen en el catálogo | Los índices de hechizos, sonidos y ciudades cambian entre fuentes. Descarga es el ejemplo más claro. |
| Añadir `./catalogo` | Los enlaces locales azules no funcionaban de forma fiable en la CLI del usuario. El script ofrece una ruta de apertura desde la terminal. |

### Incidencias y límites observados

1. **Sonido solicitado pendiente.** `cast` llama a `soundEffect(card)` después de resolver el lanzamiento. Hoy la función sólo distingue daño y soporte. Es el punto natural para disparar una muestra con identificación propia. Seleccionar una carta por sí solo debe seguir sin gastarla ni disparar el audio del golpe.
2. **Brave y el lanzador.** El usuario obtuvo código de salida 0 y el mensaje `Opening in existing browser session`, seguido de mensajes `Broken pipe (32)` de Chromium/zygote. El comando entregó la solicitud al navegador. La salida por sí sola no confirma que apareciera la pestaña. La causa permanece abierta. El HTML y su reproducción sí funcionaron en la verificación independiente. La alternativa HTTP se detalla en la sección 3.
3. **Registro incompleto.** `apply` aplica `ward` y `drain` después de construir los textos de resultado. El tablero actualiza escudo y PV del Paladín, pero el registro omite esos cambios propios. Rompeguardia también carece de una indicación de cuánto escudo retiró.
4. **Área con un solo destello.** El daño se aplica correctamente a cada rival vivo. `state.flash` guarda sólo el objetivo seleccionado. En `board` el resto de los rivales no recibe la clase `struck`.
5. **Copias de cartas.** `[...available, ...available]` reutiliza objetos. Si aparecen dos copias de la misma carta en mano y se elige la segunda, `indexOf(card)` descarta la primera coincidencia. Hoy son equivalentes en estadísticas, aunque la posición restante puede cambiar. Antes de introducir mejoras por copia, hace falta identidad individual.
6. **Bot y soporte.** El bot puntúa parcialmente las protecciones y no incorpora el beneficio propio de `ward` o `drain` en los ataques. Tampoco reserva maná de manera deliberada. Está pendiente definir el nivel de dificultad y medir la ventaja de empezar primero.
7. **Fuente de datos duplicada.** El texto `rules` de una carta, sus números de efecto y la ayuda general se mantienen a mano. El HTML del catálogo contiene filas ya generadas. Es posible que una edición futura deje información desactualizada.
8. **Créditos del duelo.** La mención a audio creado para el duelo describe la síntesis actual. Cuando se conecten archivos externos, habrá que indicar cuáles se utilizan y sus créditos. La etiqueta general de licencia requiere contraste con los permisos particulares documentados.
9. **Reproducibilidad.** El directorio actual carece de historial Git y de scripts de regeneración de los recursos. La copia en Descargas puede divergir. El identificador SHA-256 del comienzo permite cotejar la lógica entregada.

### Preguntas de diseño abiertas

- ¿Qué etapa o versión de Tierras del Sur recuerda el usuario y con qué grabación se puede validar Descarga?
- ¿El audio de los efectos debe funcionar cuando la música está apagada?
- ¿El enredo se consume incluso si lo absorbe todo el escudo? El test actual documenta la aplicación con bloqueo y el consumo en el siguiente impacto. Un caso de consumo completamente bloqueado merece prueba propia.
- ¿Juicio debe recuperar vida aunque quite cero PV? Ése es el comportamiento comprobado.
- ¿Se quieren pociones como cartas de clase, recursos neutrales o acciones fuera de la mano?
- ¿Las razas van a modificar estadísticas o sólo la apariencia? ¿El equipo seguirá admitiendo una única unidad de cada clase?
- ¿El alcance previsto es uso personal, publicación gratuita o explotación comercial? Esto influye en qué recursos conviene seleccionar.

# 11. Fragmentos clave

Se incluye **`juego.js` completo**, copiado literalmente de la versión inspeccionada. Contiene las doce definiciones, el estado, el motor de combate, el bot, el flujo de pantalla y el audio. Para ejecutarlo con su interfaz se necesitan `index.html`, `estilo.css` y los archivos locales indicados arriba.

```javascript
'use strict';

const classes = {
  mago: {name:'Mago', hp:23, role:'Daño arcano', intro:'Descarga todo su maná en un solo blanco.'},
  druida: {name:'Druida', hp:27, role:'Control y curación', intro:'Enreda al enemigo y cura a su compañero herido.'},
  guerrero: {name:'Guerrero', hp:35, role:'Combate cuerpo a cuerpo', intro:'Rompe escudos y aguanta en primera línea.'},
  paladin: {name:'Paladín', hp:31, role:'Protección', intro:'Cubre a sus aliados y golpea con luz sagrada.'}
};

function spell(owner, name, cost, icon, rules, effect) {
  return {owner, name, cost, icon, rules, ...effect};
}
const book = [
  spell('mago','Dardo mágico',1,16057,'Inflige 6 de daño.',{damage:6}),
  spell('mago','Descarga eléctrica',2,16004,'Inflige 12 de daño.',{damage:12}),
  spell('mago','Tormenta astral',3,25060,'Inflige 8 de daño a cada rival.',{damage:8,area:true}),
  spell('druida','Raíces',1,16000,'Inflige 3 de daño. El próximo impacto suma 4.',{damage:3,root:true}),
  spell('druida','Savia vital',1,25016,'Recupera 8 de vida de un aliado.',{heal:8}),
  spell('druida','Espinas',2,20013,'Inflige 8 de daño y enreda al objetivo.',{damage:8,root:true}),
  spell('guerrero','Tajo',1,16052,'Inflige 7 de daño.',{damage:7}),
  spell('guerrero','Rompeguardia',2,16051,'Destruye el escudo y luego inflige 9 de daño.',{damage:9,breaks:true}),
  spell('guerrero','Cubrir flanco',1,20011,'Otorga 7 de escudo a un aliado.',{shield:7}),
  spell('paladin','Estocada solar',1,16055,'Inflige 6 de daño. El paladín gana 2 de escudo.',{damage:6,ward:2}),
  spell('paladin','Égida',1,20010,'Otorga 9 de escudo a un aliado.',{shield:9}),
  spell('paladin','Juicio',2,25068,'Inflige 10 de daño. El paladín recupera 3 de vida.',{damage:10,drain:3})
];
const $ = selector => document.querySelector(selector);
const keys = Object.keys(classes);
let party = ['mago','druida','guerrero'];
let state, chosen, logOpen = false;

function shuffle(items) {
  const copy = [...items];
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}
function newSide(ids) {
  return {units:ids.map(id=>({id,hp:classes[id].hp,max:classes[id].hp,shield:0,root:false})),mana:0,hand:[],deck:[],discard:[]};
}
function alive(side) { return side.units.filter(unit=>unit.hp>0); }
function beginTurn(side) {
  side.mana = Math.min(5,side.mana+3);
  side.discard.push(...side.hand);
  side.hand = [];
  if (!side.deck.length && !side.discard.length) {
    const available = book.filter(card=>side.units.some(u=>u.id===card.owner));
    side.deck = shuffle([...available,...available]);
  }
  const active = new Set(alive(side).map(unit=>unit.id));
  side.deck = side.deck.filter(card=>active.has(card.owner));
  side.discard = side.discard.filter(card=>active.has(card.owner));
  while (side.hand.length<4) {
    if (!side.deck.length) {
      if (!side.discard.length) break;
      side.deck = shuffle(side.discard);
      side.discard = [];
    }
    side.hand.push(side.deck.pop());
  }
}
function targets(side, foe, card) {
  if (card.heal) return alive(side).filter(unit=>unit.hp<unit.max);
  return alive(card.shield ? side : foe);
}
function apply(side, foe, card, target) {
  const caster = side.units.find(u=>u.id===card.owner);
  if (!caster?.hp || !side.hand.includes(card) || card.cost>side.mana || !targets(side,foe,card).includes(target)) return '';
  side.mana -= card.cost;
  side.discard.push(...side.hand.splice(side.hand.indexOf(card),1));
  const results = [];
  for (const unit of card.area ? alive(foe) : [target]) {
    const name = classes[unit.id].name;
    if (card.damage) {
      if (card.breaks) unit.shield = 0;
      const hit = card.damage + (unit.root ? 4 : 0);
      const blocked = Math.min(hit,unit.shield);
      const damage = Math.min(unit.hp,hit-blocked);
      unit.shield -= blocked;
      unit.hp -= damage;
      unit.root = Boolean(card.root && unit.hp);
      results.push(name+' −'+damage+' PV'+(blocked?' ('+blocked+' bloqueados)':'')+(unit.hp?'':' · cayó'));
    } else if (card.shield) {
      unit.shield += card.shield;
      results.push(name+' +'+card.shield+' escudo');
    } else {
      const restored = Math.min(unit.max-unit.hp,card.heal);
      unit.hp += restored;
      results.push(name+' +'+restored+' PV');
    }
  }
  if (card.ward) caster.shield += card.ward;
  if (card.drain) caster.hp = Math.min(caster.max,caster.hp+card.drain);
  return card.name+' · '+results.join(', ');
}

function setup() {
  state = null;
  $('#game').innerHTML = '<div class="intro"><div class="orn" aria-hidden="true">─ ✦ ─</div><h1>Grimorio de Ullathorpe</h1><p>Elegí tres clases para tu compañía. Cada una aporta tres cartas al mazo.</p></div><div class="roster">'+keys.map(id=>{
    const c=classes[id], picked=party.includes(id);
    return '<button class="pick" data-pick="'+id+'" aria-pressed="'+picked+'"><img src="assets/'+id+'.jpg" alt=""><span class="mark" aria-hidden="true">'+(picked?'✓':'+')+'</span><article><span class="type">'+c.role+'</span><h2>'+c.name+'</h2><p>'+c.intro+'</p></article></button>';
  }).join('')+'</div><div class="actions"><strong>'+party.length+' / 3 clases elegidas</strong><button class="primary" id="start" '+(party.length===3?'':'disabled')+'>Entrar al duelo →</button></div>';
}
function start() {
  state = {you:newSide(party),foe:newSide(shuffle(keys).slice(0,3)),phase:'you',round:1,log:[],last:'Elegí una carta para empezar.',flash:null};
  logOpen = false;
  chosen = null;
  beginTurn(state.you);
  render();
}
function board(side,enemy) {
  const card=state.phase==='you' ? state.you.hand[chosen] : null;
  const options=card ? targets(state.you,state.foe,card) : [];
  return '<section class="side '+(enemy?'enemy':'')+'"><h3>'+(enemy?'Compañía rival':'Tu compañía')+'</h3><div class="fighters">'+side.units.map((u,i)=>{
    const valid=options.includes(u);
    return '<button data-side="'+(enemy?'foe':'you')+'" data-unit="'+i+'" class="unit '+(valid?'target ':'')+(u.hp?'':'dead ')+(state.flash===u?'struck':'')+'" '+(valid?'':'disabled')+'><img src="assets/'+u.id+'.jpg" alt=""><span class="hero-name">'+classes[u.id].name+'</span><span class="bar"><i style="width:'+u.hp/u.max*100+'%"></i></span><span class="hp">'+u.hp+'/'+u.max+' PV</span><span class="status">'+[u.shield&&u.hp?u.shield+' escudo':'',u.root?'Enredado':''].filter(Boolean).join(' · ')+'</span></button>';
  }).join('')+'</div></section>';
}
function available(card) {
  return state.phase==='you' && card.cost<=state.you.mana && targets(state.you,state.foe,card).length;
}
function render() {
  const s=state, finished=s.phase==='won'||s.phase==='lost';
  const card=s.you.hand[chosen];
  const prompt=card ? card.name+' · '+(card.area?'Elegí un rival para lanzar sobre todo su equipo.':card.damage?'Elegí un rival.':'Elegí un aliado.') : s.last;
  $('#game').innerHTML='<div class="row"><h2>Duelo en Ullathorpe</h2><b>Ronda '+s.round+'</b></div>'+
    '<div class="teams">'+board(s.you,false)+board(s.foe,true)+'</div>'+
    '<div class="notice" role="status">'+prompt+'</div>'+
    (finished?'<section class="result"><h2>'+(s.phase==='won'?'¡Victoria!':'Derrota')+'</h2><p>'+(s.phase==='won'?'Tu compañía se quedó con el campo.':'La compañía rival se quedó con el campo.')+'</p></section><button id="again" class="primary">Armar otra compañía</button>':
    '<div class="row handhead"><h3>Tu mano</h3><b class="mana">◆ '+s.you.mana+' maná</b></div><div class="hand">'+s.you.hand.map((c,i)=>
    '<button class="spell" data-card="'+i+'" aria-pressed="'+(chosen===i)+'" '+(available(c)?'':'disabled')+'><span class="cost" aria-label="'+c.cost+' maná">'+c.cost+'</span><img src="assets/'+c.icon+'.png" alt=""><span class="type">'+classes[c.owner].name+'</span><span class="cardname">'+c.name+'</span><small>'+c.rules+'</small></button>').join('')+'</div><div class="actions"><span>'+ (s.phase==='you'?'Tu turno':'Juega la compañía rival…')+'</span><button id="end" class="primary" '+(s.phase==='you'?'':'disabled')+'>Terminar turno →</button></div>')+
    '<details class="battlelog" '+(logOpen?'open':'')+'><summary>Registro del duelo</summary><ol reversed>'+s.log.slice().reverse().map(a=>'<li>'+a+'</li>').join('')+'</ol></details>';
  $('.battlelog').ontoggle = e=>{if(e.target.isConnected) logOpen=e.target.open;};
}
function cast(side,foe,card,target) {
  const report=apply(side,foe,card,target);
  if (!report) return;
  const yours=side===state.you;
  state.last=(yours?'Tu compañía':'Rival')+' · '+report;
  state.log.push(state.last);
  state.flash=target;
  if (!alive(foe).length) state.phase=yours?'won':'lost';
  soundEffect(card);
}
function botMove() {
  const {foe,you}=state;
  const moves=[];
  for (const card of foe.hand.filter(c=>c.cost<=foe.mana)) {
    for (const unit of targets(foe,you,card)) {
      let score;
      if (card.damage) {
        const value=u=>{
          const harm=Math.max(0,card.damage+(u.root?4:0)-(card.breaks?0:u.shield));
          return Math.min(harm,u.hp)+(harm>=u.hp?6:0)+(card.root?2:0);
        };
        score=card.area?alive(you).reduce((sum,u)=>sum+value(u),0):value(unit);
      } else if (card.heal) score=Math.min(card.heal,unit.max-unit.hp);
      else score=Math.max(0,card.shield-unit.shield)*(unit.hp<10?.9:.45);
      moves.push({card,unit,score:score/card.cost+Math.random()*3});
    }
  }
  moves.sort((a,b)=>b.score-a.score);
  return moves[0];
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function endTurn() {
  if (state.phase!=='you') return;
  state.phase='foe';
  state.last='La compañía rival prepara sus cartas.';
  state.flash=null;
  chosen=null;
  beginTurn(state.foe);
  render();
  await delay(450);
  let move;
  while (state.phase==='foe' && (move=botMove())) {
    cast(state.foe,state.you,move.card,move.unit);
    render();
    if (state.phase!=='foe') return;
    await delay(750);
  }
  state.phase='you';
  state.round++;
  beginTurn(state.you);
  state.flash=null;
  state.last='Tu turno. Elegí una carta y su objetivo.';
  render();
}
$('#game').onclick=e=>{
  const b=e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.pick) {
    const id=b.dataset.pick;
    if (party.includes(id)) party=party.filter(p=>p!==id);
    else { if (party.length===3) party.pop(); party.push(id); }
    setup();
    document.querySelector('[data-pick="'+id+'"]').focus();
  } else if (b.id==='start' && party.length===3) start();
  else if (b.id==='again') setup();
  else if (b.id==='end') endTurn();
  else if (b.dataset.card!==undefined) {
    const index=Number(b.dataset.card);
    chosen=chosen===index ? null : index;
    state.flash=null;
    render();
    (document.querySelector('.target') || document.querySelector('[data-card="'+index+'"]'))?.focus({preventScroll:true});
  } else if (b.dataset.unit!==undefined && state.phase==='you' && chosen!==null) {
    const card=state.you.hand[chosen];
    chosen=null;
    cast(state.you,state.foe,card,state[b.dataset.side].units[Number(b.dataset.unit)]);
    render();
  }
};
function info(title,body) {
  $('#details').innerHTML='<h2>'+title+'</h2>'+body;
  $('#info').showModal();
}
$('#rules').onclick=()=>info('Cómo se juega','<p>Elegí tres clases. Si ya tenés tres, tocar una cuarta reemplaza la última que elegiste. También podés quitar una tocándola.</p><p>Cada clase suma dos copias de sus tres cartas. En cada turno recibís una mano nueva de cuatro cartas y 3 de maná. Podés guardar hasta 2 de maná para la ronda siguiente. Las cartas descartadas vuelven cuando se agota el mazo.</p><p>Tocá una carta y después un objetivo iluminado. El escudo absorbe daño hasta agotarse. Un rival enredado recibe 4 de daño extra en el próximo impacto. Ganás al derrotar a los tres rivales.</p>');
$('#credits').onclick=()=>info('Créditos','<p>Duelo de cartas fan de Argentum Online. Retratos de clase e iconos del cliente <a href="https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/Graficos">Argentum Online Libre</a>.</p><p><a href="assets/Creditos-AO.txt">Créditos del cliente original</a> · <a href="LICENSE">Licencia del proyecto y los recursos (AGPL-3.0)</a></p><p>Música y sonidos originales creados para este duelo.</p>');
let audio, beat=0, timer;
function tone(note,when,duration,volume,type='triangle') {
  const osc=audio.createOscillator(),env=audio.createGain();
  osc.type=type;
  osc.frequency.value=440*2**((note-69)/12);
  env.gain.setValueAtTime(.0001,when);
  env.gain.exponentialRampToValueAtTime(volume,when+.025);
  env.gain.exponentialRampToValueAtTime(.0001,when+duration);
  osc.connect(env).connect(audio.destination);osc.start(when);osc.stop(when+duration+.01);
}
function musicStep() {
  const melody=[62,69,65,69,67,65,64,60,58,65,69,67,64,61,57,61];
  const bass=[50,48,46,45];
  const t=audio.currentTime+.015;
  tone(melody[beat%16],t,.47,.07);
  if (beat%4===0) tone(bass[(beat%16)/4],t,1.05,.065,'sine');
  beat++;
}
function soundEffect(card) {
  if (!timer) return;
  const t=audio.currentTime;
  const notes=card.damage?[76,64]:[67,74];
  notes.forEach((n,i)=>tone(n,t+i*.075,.15,.06,'sine'));
}
$('#music').onclick=async()=>{
  const button=$('#music');
  if (timer) {
    clearInterval(timer);timer=null;await audio.suspend();
  } else {
    audio??=new AudioContext();
    button.disabled=true;
    try {await audio.resume();musicStep();timer=setInterval(musicStep,330);}
    finally {button.disabled=false;}
  }
  button.textContent=timer?'♫ Música encendida':'♫ Música apagada';
  button.setAttribute('aria-pressed',String(Boolean(timer)));
};
setup();
```

### Prueba de regresión incluida en el proyecto

Contenido completo de `combate.test.cjs`. Se ejecuta desde la raíz con `node --test combate.test.cjs`.

```javascript
// Ejecutar con node --test combate.test.cjs.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {join} = require('node:path');

test('raíces potencia el próximo impacto una sola vez y el escudo lo absorbe primero', () => {
  const element = {};
  const context = {document:{querySelector:()=>element}};
  const source = readFileSync(join(__dirname,'juego.js'),'utf8');
  const {newSide,book,apply} = runInNewContext(source+'\n;({newSide,book,apply})',context);
  const side = newSide(['druida','mago']);
  const foe = newSide(['guerrero']);
  const target = foe.units[0];
  const roots = book.find(c=>c.name==='Raíces');
  const bolt = book.find(c=>c.name==='Dardo mágico');
  side.hand = [roots,bolt,bolt];
  side.mana = 3;
  target.shield = 5;
  apply(side,foe,roots,target);
  assert.equal(target.hp,35);
  assert.equal(target.shield,2);
  assert.equal(target.root,true);
  apply(side,foe,bolt,target);
  assert.equal(target.hp,27);
  assert.equal(target.root,false);
  apply(side,foe,bolt,target);
  assert.equal(target.hp,21);
  assert.equal(side.mana,0);
});
```
