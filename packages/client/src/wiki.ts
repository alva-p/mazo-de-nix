// Wiki: cómo se juega, clases, cartas y estados. Todo sale de las tablas del motor (RULES, CLASSES, CARD, STATUS): si cambia un número, cambia acá.
import * as E from '@te/engine';
import './style.css';
import { cardFace, figure, M, setManifest, type Manifest } from './figuras';

const R = E.RULES, app = document.getElementById('app')!;
const pct = (v: number) => `${Math.round(v * 100)} %`;
const raceOf = (c: E.ClassId) => R.races[c] ?? E.CLASSES[c].race;
const speed = (c: E.ClassId) => E.RACES[raceOf(c)].spd + (E.CLASSES[c].speed ?? 0);
const kit = (c: E.ClassId) => [...new Set(E.classCards(R, c))];
const card = (id: string, c: E.ClassId) => { const d = E.cardOf({ rules: R } as E.State, id);
  return `<div class="card s-${d.school} r-${d.rar}">${cardFace(d, d.cost, figure(M.heroes[c].default, 'front', 0, .8), E.SCHOOLS[d.school].n)}</div>`; };
const [a, b, c] = ['arcana', 'acero', 'sombra'].map((s) => E.SCHOOLS[s as E.SchoolId].n);

async function main() {
  setManifest(await fetch('/manifest.json').then((r) => r.json()) as Manifest);
  app.innerHTML = `<section class="sample wiki">
  <h1>Wiki de Mazo de Nix</h1>
  <p>Todo en un lugar: cómo se juega, qué hace cada clase y cada carta, y abajo todo el arte y los sonidos. Sale de las reglas y del manifiesto del juego: siempre está al día.</p>
  <nav class="indice">${[['jugar', 'Cómo se juega'], ['clases', 'Clases y cartas'], ['estados', 'Estados'], ['razas', 'Razas'], ['figuras', 'Figuras'], ['equipo', 'Equipo'], ['efectos', 'Efectos'], ['sonidos', 'Sonidos'], ['mapas', 'Mapas'], ['creditos', 'Créditos']].map(([id, s]) => `<a href="#${id}">${s}</a>`).join('')}<a href="/catalogo/index.html">Archivo de AO</a><a href="/">Volver al juego</a></nav>

  <h2 id="jugar">Cómo se juega</h2>
  <ol class="pasos">
    <li><b>Armás un equipo de 3 héroes.</b> Cada uno trae sus cartas, dos copias de cada una, a un mazo que es del equipo.</li>
    <li><b>Cada ronda</b> los dos reciben maná (${R.startMana} al empezar, +${R.manaPerTurn} por ronda; lo que no gastás se guarda, hasta ${R.maxMana}) y roban ${R.draw} cartas (${R.firstHand} en la primera). La mano llega a ${R.maxHand}: lo que sobra se descarta.</li>
    <li><b>Elegís a escondidas</b> qué cartas jugar y sobre quién, con el maná que tengas. Cada carta la juega el héroe que la trae. Cada héroe juega hasta 4 cartas por ronda, y todas juntas no pueden pasar del maná que tengas. Tocás <b>Listo</b>.</li>
    <li><b>Se dan vuelta las cartas de los dos</b> y se juegan por orden de velocidad: actúa primero el héroe más rápido, sea tuyo o del rival. El orden se ve arriba desde que empieza la ronda; los empates se sortean.</li>
    <li><b>Los escudos van antes que todo:</b> el escudo de todas las cartas elegidas (y el Juramento) se pone antes de que nadie pegue. Dura hasta la ronda siguiente.</li>
    <li>Si el objetivo ya cayó, la carta va al primer enemigo que quede. Si el héroe ya no puede jugarla (cayó, quedó Paralizado, o está Inmovilizado y la carta es cuerpo a cuerpo), <b>se pierde con su maná</b>.</li>
    <li><b>Gana</b> el que deja al rival sin héroes, ni vivos ni Fantasmas.</li>
  </ol>

  <h3>Reglas que conviene saber</h3>
  <dl class="reglas">
    <dt>Velocidad</dt><dd>La de la raza más la de la clase. Celeridad la sube 20 % y Torpeza la baja 20 % para la ronda que viene. Algunas cartas pegan más si actuás antes que el objetivo.</dd>
    <dt>Paralizar</dt><dd>Es un aturdimiento de una carta: si actuás antes que el objetivo, la próxima carta que él juegue en esa ronda se pierde sin efecto (y paga su maná). Si el objetivo ya jugó (es más rápido), Paralizar falla. La Parálisis se va al terminar la ronda.</dd>
    <dt>Inmovilizado</dt><dd>Se le pone a un enemigo (Enredadera, Embestida, Trampa de espinas): en esa ronda no puede jugar cartas cuerpo a cuerpo; los hechizos sí.</dd>
    <dt>Veneno</dt><dd>Se acumula: cada carta de veneno suma pilas. Por cada carta que se juega en la ronda, de cualquiera de los dos, el envenenado pierde ${String(R.poisonPerCard).replace('.', ',')} de vida por pila (con 2 pilas, 3 por carta). No se va solo: dura todas las rondas hasta que lo curen (Curar veneno, Plegaria, Remover parálisis). Ignora el escudo.</dd>
    <dt>Escuelas</dt><dd>${a} le gana a ${b}, ${b} a ${c} y ${c} a ${a}: +15 % de daño a favor, −15 % en contra. Fe no le gana a nadie ni pierde con nadie.</dd>
    <dt>Críticos</dt><dd>Cada clase tiene su chance. Un crítico hace ×${String(R.critMult).replace('.', ',')} de daño o de curación; si es cuerpo a cuerpo, además deja Herida.</dd>
    <dt>Bloqueo</dt><dd>Las clases con escudo pueden bloquear un golpe cuerpo a cuerpo: le sacan el ${pct(R.blockCut)}.</dd>
    <dt>Fantasma</dt><dd>Si un golpe te deja en 0 sin sobrarte más del ${pct(R.lastStandCut)} de tu vida máxima, quedás Fantasma con las vidas de tu clase. Cada carta que se juega en la ronda, de cualquiera de los dos, le saca 1 vida; si lo atacan, 2 y ningún daño. Mientras tanto puede jugar sus cartas. Sin vidas, sale. Si muere por Veneno o Sangrado, sale directo.</dd>
    <dt>Sangrado</dt><dd>Desde la ronda ${R.bleedFrom} cada héroe pierde ${R.bleedBase} de vida al empezar la ronda, y ${R.bleedStep} más por cada ronda que sigue. Así ninguna partida se estira.</dd>
    <dt>Cartas preparadas</dt><dd>Son trampas: ${E.CLASS_IDS.flatMap((k) => kit(k).filter((id) => E.cardOf({ rules: R } as E.State, id).prep).map((id) => E.CARD[id].n)).join(', ')}. Se pagan y se dejan boca abajo, sin efecto en el momento. Quedan esperando (hasta ${R.maxPrepared} por equipo) y se disparan solas cuando pasa lo que dicen, aunque sea en otra ronda. El rival ve que hay una carta preparada, pero no cuál.</dd>
  </dl>

  <h2 id="clases">Clases <small>${E.CLASS_IDS.length}, con sus cartas</small></h2>
  ${E.CLASS_IDS.map((id) => { const k = E.CLASSES[id], r = raceOf(id);
    return `<article class="wclase"><div class="wquien">${figure(M.heroes[id].default, 'front', 0, 2.2)}<div><h3>${k.n}</h3>
      <ul><li>${E.RACES[r].n} · ${E.SCHOOLS[k.school].n}</li><li>${E.raceHp(R, r)} de vida · velocidad ${speed(id)}</li>
      <li>Crítico ${pct(k.crit)} · ${k.souls} vidas de Fantasma${k.block ? ` · bloquea ${pct(k.block)}` : ''}</li><li><small>${E.RACES[r].trait}</small></li></ul></div></div>
      <div class="mrow">${kit(id).map((x) => card(x, id)).join('')}</div></article>`; }).join('')}

  <h2 id="estados">Estados</h2>
  <dl class="reglas">${Object.values(E.STATUS).map((s) => `<dt>${s.n}</dt><dd>${s.d}</dd>`).join('')}</dl>

  <h2 id="razas">Razas</h2>
  <table class="wtabla"><tr><th>Raza</th><th>Vida</th><th>Velocidad</th><th>Rasgo</th></tr>
  ${(Object.keys(E.RACES) as E.RaceId[]).map((r) => `<tr><td>${E.RACES[r].n}${E.CLASS_IDS.some((k) => raceOf(k) === r) ? '' : ' <small>(próximamente)</small>'}</td><td>${E.raceHp(R, r)}</td><td>${E.RACES[r].spd}</td><td>${E.RACES[r].trait}</td></tr>`).join('')}</table>
  <p><small>Velocidad de clase: ${E.CLASS_IDS.filter((x) => E.CLASSES[x].speed).map((x) => `${E.CLASSES[x].n} ${E.CLASSES[x].speed! > 0 ? '+' : ''}${E.CLASSES[x].speed}`).join(', ')}.</small></p>

  <h2 id="creditos">Créditos</h2>
  <ul>
    <li><b>Argentum Online</b> es de <b>Noland Studios</b>. Mazo de Nix usa recursos de Argentum Online con una licencia comunitaria no comercial de Noland Studios (registro AO-NC-000001).</li>
    <li>Mazo de Nix no es un juego oficial de Argentum Online, y Noland Studios no lo respalda.</li>
    <li>Parte de los gráficos, sonidos y mapas todavía sale de <a href="https://github.com/ao-libre" target="_blank" rel="noopener">Argentum Online Libre</a> y de <a href="https://github.com/dcatanzaro/aoweb" target="_blank" rel="noopener">aoweb</a> (con permiso de Damián Catanzaro). <a href="/Creditos-AO.txt">Créditos de AO Libre</a>.</li>
    <li>El sonido de Apocalipsis está recortado de un video de FuriusAO, con su permiso.</li>
    <li>Argentum Online fue creado por Pablo Márquez (Gulfas Morgolock).</li>
    <li>El código de Mazo de Nix es AGPL-3.0. El arte y el sonido de Argentum Online no, y no se pueden usar fuera de este juego.</li>
  </ul>
  </section>`;
}
main();
