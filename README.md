# Mazo de Nix

*Cartas de Ullathorpe.* Un juego de batalla con cartas, por turnos y con equipos de tres héroes, hecho con los gráficos, los hechizos, los sonidos y los mapas de **Argentum Online**.

Elegís tres clases, te sentás frente al rival en Nix, Ullathorpe o el muelle de Banderbill, y peleás jugando cartas: Apocalipsis, Descarga eléctrica, Paralizar, Curar heridas, Resucitar… Cada carta tiene el efecto y el sonido de su hechizo de AO. Cuando un héroe cae, queda como fantasma.

![Pantalla de elección](docs/capturas/select.jpg)
![Partida en Ullathorpe](docs/capturas/board.jpg)

> Proyecto en desarrollo. Hoy se juega contra la máquina en el navegador; el 1 contra 1 en línea viene después.

## Cómo jugar

- **Tu equipo:** elegís 3 de las 6 clases. Con el lápiz ✎ de cada una le cambiás ropa, cara, casco, arma y escudo, entre lo que esa clase puede usar en AO. Es solo aspecto.
- **Quién empieza:** piedra, papel o tijera. El que gana elige si va primero o segundo.
- **Maná:** los dos arrancan con 3 de maná y 5 cartas. Se ganan 3 por turno, hasta 10.
- **Tu turno:** jugás las cartas que te alcancen con el maná y terminás el turno.
- **Escuelas:** Arcana le gana a Acero, Acero a Sombra y Sombra a Arcana: +15 % de daño a favor y −15 % en contra. Fe no le gana ni le pierde a nadie.
- **Estados:** Paralizado, Inmovilizado (no usa cartas cuerpo a cuerpo), Veneno, Vulnerable, Invisible, Herido, Bendito, Agotado.
- **Fantasma:** el héroe que llega a 0 queda como fantasma con 2 o 3 vidas según la clase. Sigue jugando sus cartas, pero cada carta le cuesta 1 vida, cada ataque que recibe le saca 2 y si pasa el turno sin jugar pierde 1. Si murió por veneno o sangrado, o el golpe lo pasó por mucho, sale directo. Se lo puede resucitar una vez por partida.
- **Críticos:** cada carta puede salir crítica y hace 1,5 veces el daño o la curación. Los que pegan cuerpo a cuerpo critean más pero pegan un poco menos y tienen menos vidas de fantasma: Asesino 20 %, Guerrero 12 %, Paladín 8 %, Mago, Druida y Clérigo 6 %. Un crítico cuerpo a cuerpo además deja **Herido**: el objetivo cura la mitad hasta el final de su próximo turno.
- **Escudo:** el Guerrero y el Paladín tienen 20 % de chance de frenar la mitad de un golpe cuerpo a cuerpo. Contra los hechizos no sirve.
- **Sangrado:** desde la ronda 10 todos pierden vida al empezar su turno: 20, y 20 más cada ronda. Así ninguna partida se estira.
- **Ganás** cuando el rival se queda sin héroes en pie.

| Clase | Raza | Escuela | Juego |
|---|---|---|---|
| Mago | Gnomo | Arcana | Daño grande: Dardo mágico, Descarga eléctrica, Paralizar, Apocalipsis |
| Clérigo | Humano | Fe | Curación: Curar heridas, Bendición, Luz sagrada, Resucitar |
| Guerrero | Enano | Acero | Golpes y escudo: Tajo, Embestida, Golpe de martillo, Grito de guerra |
| Asesino | Elfo oscuro | Sombra | Veneno y emboscadas: Flecha envenenada, Apuñalar, Invisibilidad, Emboscada |
| Druida | Elfo | Sombra | Control: Enredadera, Nube tóxica, Curar veneno, Tormenta de fuego |
| Paladín | Humano | Acero | Defensa: Juramento de escudo, Golpe sagrado, Curar heridas, Remover parálisis |

Cada raza cambia la vida, la velocidad y suma un rasgo: por ejemplo, el Enano es inmune a Inmovilizado y el Gnomo paga 1 menos su primera carta de Arcana.

El balance se mide con simulaciones de 20.000 partidas máquina contra máquina: el que empieza gana el 50,0 % y las seis clases quedan entre 47 y 54 % (`docs/sim/`).

## Correrlo

Hace falta Node 20 o más nuevo.

```sh
npm install
npm run dev     # el juego, en la dirección que muestra Vite (por defecto http://localhost:5173)
npm test        # pruebas del motor
npm run sim -- --n 50 --compare   # simulación de balance
```

Para el 1 contra 1 en la compu: `npm run start -w @te/server` (puerto 8787). El juego en desarrollo lo busca ahí solo y muestra "Jugar con un amigo".

En `/muestra.html` está todo el arte y el sonido que usa el juego: clases, todo el equipo de cada una, las cartas con su efecto y sonido, los sonidos y los mapas.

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

- **El juego** (página estática) está en Vercel: https://mazo-de-nix.vercel.app. Se vuelve a publicar con cada push a `main` (`vercel.json`). La variable `VITE_SERVIDOR` de Vercel dice dónde está el servidor del 1 contra 1; sin ella, el botón "Jugar con un amigo" no aparece.
- **El servidor del 1 contra 1** está en https://nix.alvaropineda.xyz (homelab, Docker detrás de un túnel de Cloudflare, sin abrir puertos). Cómo levantarlo y actualizarlo: `packages/server/compose.yml`. `ORIGENES` dice desde qué páginas se lo puede usar.

## Créditos y licencia

- Gráficos, sonidos y mapas de **[Argentum Online Libre](https://github.com/ao-libre)** (AGPL-3.0) y de **[aoweb](https://github.com/dcatanzaro/aoweb)**, con permiso de Damián Catanzaro. Créditos completos en [`assets/Creditos-AO.txt`](assets/Creditos-AO.txt).
- El sonido de Apocalipsis está recortado de un video de FuriusAO, con su permiso (15/12/2026).
- Argentum Online fue creado por Pablo Márquez (Gulfas Morgolock).
- Las mecánicas toman ideas de juegos de cartas por equipos como Axie Origins y Kojin Arena, sin usar sus nombres ni su arte.

El código se publica bajo [AGPL-3.0](LICENSE).
