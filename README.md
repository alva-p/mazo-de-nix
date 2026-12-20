# Mazo de Nix

*Cartas de Ullathorpe.* Un juego de batalla con cartas y equipos de tres héroes, hecho con los gráficos, los hechizos, los sonidos y los mapas de **Argentum Online**.

Elegís tres clases, te sentás frente al rival en Nix, Ullathorpe o el muelle de Banderbill, y peleás jugando cartas: Apocalipsis, Descarga eléctrica, Paralizar, Lluvia de flechas, Resucitar… Cada carta tiene el efecto y el sonido de su hechizo de AO, y cada campo suena con su tema de AO. Cuando un héroe cae, queda como fantasma.

**Jugalo:** https://mazo-de-nix.vercel.app

![Una ronda: se eligen las cartas y se resuelven por velocidad](docs/media/partida.gif)

| Apocalipsis | Descarga eléctrica | Flecha y crítico |
|---|---|---|
| ![Apocalipsis](docs/media/apocalipsis.gif) | ![Descarga eléctrica](docs/media/descarga.gif) | ![Flecha certera con crítico](docs/media/critico.gif) |

![Lluvia de flechas; un héroe cae, queda Fantasma y sale de la partida](docs/media/fantasma.gif)

![Pantalla de elección](docs/capturas/select.jpg)

> Proyecto en desarrollo. Contra la máquina se juega por rondas a la vez; el 1 contra 1 en línea todavía va por turnos.

## Cómo jugar

Todas las reglas, clase por clase y carta por carta, están en la wiki del juego (`/wiki.html`). En corto:

- **Tu equipo:** elegís 3 de las 8 clases. Con el lápiz ✎ de cada una le cambiás ropa, cara, casco, arma y escudo, entre lo que esa clase puede usar en AO. Es solo aspecto.
- **Rondas a la vez:** los dos eligen sus cartas al mismo tiempo (hasta 4 por héroe), se dan vuelta y se juegan en orden de velocidad de los héroes. El orden se ve arriba, en las medallas, y cada carta elegida muestra a quién va. El botón ×2 de la mesa acelera la animación.
- **Maná:** se arranca con 3 y 5 cartas; se ganan 3 por ronda, hasta 10.
- **Escuelas:** Arcana le gana a Acero, Acero a Sombra y Sombra a Arcana: +15 % de daño a favor y −15 % en contra. Fe no le gana ni le pierde a nadie.
- **Estados:** Paralizado (pierde su próxima carta de la ronda), Inmovilizado, Veneno (por cada carta que se juega, de cualquiera, saca 1,5 por pila), Celeridad, Torpeza, Herido, Bendito, Agotado y más.
- **Fantasma:** el héroe que llega a 0 queda como fantasma con 2 o 3 vidas según la clase. Sigue jugando, pero pierde 1 vida por cada carta que se juega en la ronda y 2 por cada ataque que recibe. Se lo puede resucitar una vez (no a sí mismo).
- **Críticos:** cada carta puede salir crítica y hace 1,5 veces el daño o la curación. Los de cuerpo a cuerpo critean más.
- **Bloqueo:** el Guerrero y el Paladín pueden frenar la mitad de un golpe cuerpo a cuerpo.
- **Cartas preparadas:** algunas (como Contrahechizo) quedan boca abajo y se activan solas cuando pasa algo.
- **Sangrado:** desde la ronda 12 todos pierden vida al empezar la ronda, cada vez más. Así ninguna partida se estira.
- **Ganás** cuando el rival se queda sin héroes en pie.

| Clase | Escuela | Cartas |
|---|---|---|
| Mago | Arcana | Dardo mágico, Descarga eléctrica, Paralizar, Apocalipsis |
| Clérigo | Fe | Curar heridas graves, Bendición, Luz sagrada, Resucitar |
| Guerrero | Acero | Tajo, Embestida, Golpe de martillo, Grito de guerra |
| Asesino | Sombra | Flecha envenenada, Apuñalar, Invisibilidad, Emboscada |
| Druida | Sombra | Enredadera, Nube tóxica, Elemental de agua, Elemental de fuego |
| Paladín | Acero | Juramento de escudo, Golpe sagrado, Juicio, Remover parálisis |
| Cazador | Acero | Flecha certera, Flecha élfica, Flecha eléctrica, Lluvia de flechas |
| Bardo | Arcana | Canción de Celeridad, Balada de Torpeza, Acorde estridente, Curar heridas leves |

Cada raza cambia la vida y la velocidad, y suma un rasgo:

| Raza | Rasgo |
|---|---|
| Humano | +10 % de escudo |
| Elfo | +10 % de curación |
| Elfo oscuro | +10 % de daño de Sombra |
| Enano | Inmune a Inmovilizado |
| Gnomo | Su primera carta de Arcana de cada ronda cuesta 1 menos |
| Orco | +10 % de daño de Acero |

Los números de vida y velocidad, en [`/wiki.html#razas`](https://mazo-de-nix.vercel.app/wiki.html#razas).

El balance se mide con simulaciones de miles de partidas máquina contra máquina: las ocho clases quedan entre 47 y 54 % de victorias (`docs/sim/`).

Las animaciones propias (golpes, lluvia de flechas, notas del Bardo, crítico, bloqueo, fantasma…) están en `assets/fx/`; cómo se pidieron, en `docs/prompts-animaciones.md`.

## Correrlo

Hace falta Node 20 o más nuevo.

```sh
npm install
npm run musica  # copia la música del paquete de Noland (ao1-classic-curated-*.zip, que no está en git) a assets/musica
npm run dev     # el juego, en la dirección que muestra Vite (por defecto http://localhost:5173)
npm test        # pruebas del motor
npm run sim -- --n 50 --compare   # simulación de balance
```

Sin el zip el juego anda igual, sin música. Para el 1 contra 1 en la compu: `npm run start -w @te/server` (puerto 8787). El juego en desarrollo lo busca ahí solo y muestra "Jugar con un amigo".

En `/wiki.html` está todo junto: cómo se juega, cada clase con sus cartas, estados y razas, y abajo todo el arte y el sonido que usa el juego (figuras, equipo, efectos de las cartas, sonidos y mapas). `/muestra.html` redirige ahí.

`/taller.html` (pruebas de luz) y `/prototipos.html` (diseños para elegir antes de pasarlos al juego) son páginas de trabajo: andan con `npm run dev` pero no entran en el build ni se publican.

## Cómo está hecho

TypeScript, con npm workspaces:

| Carpeta | Qué tiene |
|---|---|
| `packages/engine` | El motor: reglas, cartas, bot. Puro y determinista (azar con semilla), sin pantalla, listo para correr en un servidor. |
| `packages/client` | El juego en el navegador, con Vite y sin frameworks. |
| `packages/server` | El 1 contra 1: salas con código. El servidor lleva la partida con el motor y a cada jugador le manda solo lo que puede ver. Sin dependencias (HTTP y Server-Sent Events). |
| `packages/sim` | Simulación de balance por línea de comandos. |
| `tools/arte` | Scripts en Python que arman figuras, equipo, efectos, mapas y el manifiesto a partir de las tablas de AO. |
| `assets` | Lo que usa el juego: `manifest.json`, piezas de equipo, efectos, sonidos y mapas. |
| `legacy` | El primer prototipo, que sirve de prueba de equivalencia del motor. |

Las figuras se arman en el navegador apilando piezas reales de AO (cuerpo, cabeza, casco, arma y escudo), así que cualquier combinación de equipo sale sin dibujarla antes.

Qué está hecho y qué falta: [`docs/avance.md`](docs/avance.md).

## Publicarlo

- **El juego** (página estática) está en Vercel: https://mazo-de-nix.vercel.app. Se vuelve a publicar con cada push a `main` (`vercel.json`). El juego usa el servidor de https://nix.alvaropineda.xyz; la variable `VITE_SERVIDOR` de Vercel lo cambia por otro.
- **El servidor del 1 contra 1** está en https://nix.alvaropineda.xyz (homelab, Docker detrás de un túnel de Cloudflare, sin abrir puertos). Cómo levantarlo y actualizarlo: `packages/server/compose.yml`. `ORIGENES` dice desde qué páginas se lo puede usar.
- **La música** también la sirve ese servidor (`/musica/`), porque el paquete de Noland no puede ir a git y Vercel arma el juego desde git. En el homelab, `assets/musica` se copia a mano (`scp`) y compose la monta en solo lectura.
- **Push:** GitHub rechaza commits con el email personal; se commitea con `105307315+alva-p@users.noreply.github.com`.

## Créditos y licencia

- **Argentum Online** es de **Noland Studios**. Mazo de Nix usa recursos de Argentum Online con una licencia comunitaria no comercial de Noland Studios (registro AO-NC-000001).
- Mazo de Nix no es un juego oficial de Argentum Online, y Noland Studios no lo respalda.
- La música de cada campo sale del paquete de Argentum Online de Noland Studios (`ao1-classic-curated`), con la misma licencia. No está en git: ver "Correrlo" y "Publicarlo".
- Parte de los gráficos, sonidos y mapas todavía sale de **[Argentum Online Libre](https://github.com/ao-libre)** y de **[aoweb](https://github.com/dcatanzaro/aoweb)** (con permiso de Damián Catanzaro). Créditos completos en [`assets/Creditos-AO.txt`](assets/Creditos-AO.txt).
- El sonido de Apocalipsis está recortado de un video de FuriusAO, con su permiso (15/12/2026).
- Argentum Online fue creado por Pablo Márquez (Gulfas Morgolock).
- El ícono del juego (`assets/favicon.svg`) es un dibujo propio, sin arte de Argentum Online.
- Las mecánicas toman ideas de juegos de cartas por equipos como Axie Origins y Kojin Arena, sin usar sus nombres ni su arte.

El código se publica bajo [AGPL-3.0](LICENSE). El arte y el sonido de Argentum Online no: no están bajo AGPL y no se pueden usar fuera de este juego.
