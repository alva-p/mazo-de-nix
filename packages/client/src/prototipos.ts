// Prototipos para elegir: cómo mostrar el maná en las cartas y tres portadas con explicación, tutorial y wiki.
// Solo local, como el taller: prototipos.html no está en el build de vite.config.ts. Los números de la mano están puestos a mano.
import * as E from '@te/engine';
import './style.css';
import { cardFace, figure, M, setManifest, type Manifest } from './figuras';

const R = E.RULES, app = document.getElementById('app')!;
const def = (id: string) => E.cardOf({ rules: R } as E.State, id);
const fig = (cls: string, z = .6) => figure(M.heroes[cls].default, 'front', 0, z);

// El Mago es gnomo: su primera carta de Arcana de la ronda sale 1 menos. Tiene 3 de maná y ya eligió Apocalipsis (4 − 1 = 3).
// "hoy" es lo que dibuja la mesa (effCost carta por carta: todas con la rebaja); "real" es lo que de verdad cuesta sumarla al plan.
const MANO = [
  { id: 'apocalipsis', hoy: 3, real: 3, nro: 1 },
  { id: 'dardo', hoy: 0, real: 1 },
  { id: 'paralizar', hoy: 0, real: 1 },
  { id: 'contrahechizo', hoy: 0, real: 1 },
  { id: 'chispa', hoy: 0, real: 0 },
];
const QUEDA = 0, TOTAL = 3;
type Variante = 'hoy' | 'a1' | 'a2' | 'a3';
function carta(m: typeof MANO[number], v: Variante, queda = QUEDA) {
  const d = def(m.id), cost = v === 'hoy' ? m.hoy : m.real;
  const caro = v !== 'hoy' && !m.nro && cost > queda, rebajada = cost < d.cost;
  let face = cardFace(d, cost, fig('mago'), E.SCHOOLS[d.school].n);
  if (v === 'a2') face = face.replace(/(<span class="cost[^"]*">)(\d+)/, '$1<span>$2</span>');
  const extra = (v === 'a1' && rebajada ? `<span class="was">${d.cost}</span>` : '') + (v === 'a3' && rebajada ? '<span class="cinta">−1 gnomo</span>' : '')
    + (m.nro ? `<span class="nro">${m.nro}</span>` : '');
  return `<div class="card s-${d.school} r-${d.rar}${caro ? ' caro' : ''}${m.nro ? ' sel' : ''}">${face}${extra}</div>`;
}
const orbe = `<div class="orb"><b>${QUEDA}</b><small>/${R.maxMana}</small></div>`;
const pips = `<div class="pips">${Array.from({ length: 6 }, (_, i) => `<i class="${i < TOTAL ? 'va' : 'no'}"></i>`).join('')}<b>${QUEDA}</b><small>quedan · ${TOTAL} van a Apocalipsis</small></div>`;
const mano = (v: Variante, izq = orbe) => `<div class="mano ${v}">${izq}${MANO.map((m) => carta(m, v)).join('')}</div>`;

// ---------- portadas ----------
const nix = () => `--bg:url(/${M.maps.find((m) => m.id === 'nix')?.background})`;
const ABANICO = ['descarga', 'tajo', 'apocalipsis', 'curarHeridas', 'flechaElfica'];
const abanico = () => `<div class="abanico" aria-hidden="true">${ABANICO.map((id, i) => { const d = def(id);
  return `<span style="--i:${i - (ABANICO.length - 1) / 2}"><div class="card s-${d.school} r-${d.rar}">${cardFace(d, d.cost, '', E.SCHOOLS[d.school].n)}</div></span>`; }).join('')}</div>`;
const fila = () => `<div class="fila" aria-hidden="true">${E.CLASS_IDS.map((id, i) => figure(M.heroes[id].default, 'front', i, 1.4)).join('')}</div>`;
const wiki = `<a href="/wiki.html#jugar">reglas</a> · <a href="/wiki.html#clases">clases y cartas</a> · <a href="/wiki.html#estados">efectos</a>`;
const botones = `<div class="row"><button class="primary big">Jugar contra la máquina</button><button class="big">Tutorial · primera partida</button></div>`;
const b1 = () => `<section class="portada" style="${nix()}"><h1>Mazo de Nix</h1><p class="lema">Cartas de Ullathorpe.</p>
  ${abanico()}<p class="que">Tres héroes contra tres. Elegís tus cartas a escondidas, el rival también,<br>y se dan vuelta todas juntas: pega primero el más rápido.</p>${botones}
  <p class="sub">¿Qué hace cada carta? Está en la wiki: ${wiki}</p></section>`;
const b2 = () => `<section class="portada" style="${nix()}"><h1>Mazo de Nix</h1><p class="lema">Cartas de Ullathorpe.</p>${abanico()}${botones}${fila()}
  <div class="bienvenida"><div><h3>¿Primera vez en Nix?</h3>
    <p>Mazo de Nix es un juego de cartas por rondas con héroes de Argentum Online. Armás un equipo de 3, elegís cartas a escondidas y se juegan todas por orden de velocidad.</p>
    <ul><li><b>Aprendé jugando:</b> una partida guiada de 3 rondas contra un rival tranquilo, unos 3 minutos.</li>
      <li><b>¿Dudas con una carta?</b> En la <a href="/wiki.html#clases">wiki</a> están todas, con qué hace cada efecto.</li></ul>
    <div class="row"><button class="primary big">Empezar el tutorial</button><button class="big">Ya sé jugar</button></div>
    <p><small>Esto sale una sola vez. Después el tutorial queda en la portada.</small></p></div></div></section>`;

// B3: el tutorial mismo, paso a paso sobre una mesa de juguete
const TUTO: [marca: string, titulo: string, texto: string][] = [
  ['campo', 'Tus héroes', 'A la izquierda está tu compañía y a la derecha la del rival. Cada héroe trae sus cartas al mazo del equipo, y cada carta la juega el héroe que la trae: es la figura que ves en la esquina de la carta.'],
  ['orbe', 'El maná', `Empezás con ${R.startMana} y ganás ${R.manaPerTurn} por ronda. Lo que no gastás se guarda, hasta ${R.maxMana}. El número azul de cada carta es lo que cuesta.`],
  ['mano', 'Elegí a escondidas', 'Tocá una carta y después a quién va. Podés elegir varias mientras te alcance el maná; el número grande en el medio es el orden en que las elegiste.'],
  ['listo', 'Listo', 'Cuando terminás, tocá Listo. El rival elige al mismo tiempo que vos: nadie ve lo del otro hasta que se dan vuelta.'],
  ['orden', 'El orden', 'Se juegan por velocidad: primero el héroe más rápido, sea tuyo o del rival. El orden se ve acá arriba. Los escudos se ponen antes de que nadie pegue.'],
  ['', '¡A jugar!', 'Gana quien deja al rival sin héroes. Lo demás (Veneno, Fantasma, escuelas, cartas preparadas) lo vas a ver en la partida, y está todo en la <a href="/wiki.html">wiki</a>.'],
];
let paso = 0;
function b3() {
  const [marca, t, d] = TUTO[paso], m = (k: string) => (k === marca ? ' marca' : '');
  const mia = ['mago', 'guerrero', 'clerigo'], suya = ['druida', 'asesino', 'cazador'];
  return `<div class="tuto" style="${nix()}">
    <div class="arriba${m('orden')}">${[...mia, ...suya].sort().map((c) => fig(c, .9)).join('')}</div>
    <div class="campo${m('campo')}"><div>${mia.map((c) => fig(c, 1.6)).join('')}</div><div>${suya.map((c) => fig(c, 1.6)).join('')}</div></div>
    <div class="abajo"><div class="orb${m('orbe')}"><b>${R.startMana}</b><small>/${R.maxMana}</small></div>
      <div class="mano${m('mano')}" style="background:none;padding:0">${MANO.slice(1, 4).map((x) => carta({ ...x, nro: undefined }, 'a1', R.startMana)).join('')}</div>
      <button class="endturn${m('listo')}">Listo</button></div>
    <div class="globo"><b>${t}</b>${d}<div class="row"><small>${paso + 1} de ${TUTO.length}</small>
      <span><button data-tuto="-1"${paso ? '' : ' disabled'}>Atrás</button> <button data-tuto="1">${paso < TUTO.length - 1 ? 'Siguiente' : 'Empezar partida'}</button></span></div></div></div>`;
}


async function main() {
  setManifest(await fetch('/manifest.json').then((r) => r.json()) as Manifest);
  app.innerHTML = `<section class="sample proto">
  <h1>Prototipos</h1><p class="nota">Para elegir antes de tocar el juego. Nada de esto está en la mesa todavía.</p>

  <h2>A · El maná en las cartas</h2>
  <p class="nota">El Mago es gnomo: su <b>primera</b> carta de Arcana de la ronda sale 1 menos. Tiene ${TOTAL} de maná y ya eligió Apocalipsis (4 − 1 = 3), así que le queda ${QUEDA}.</p>
  <h3>Hoy</h3>
  <p class="nota">La mesa le pone la rebaja a <b>todas</b> las de Arcana por separado: Dardo, Paralizar y Contrahechizo dicen 0 en verde, pero si las tocás cuestan 1 y no te alcanza. Por eso parece que el maná no se ve. Esto lo arreglo en cualquier variante: el número pasa a ser lo que cuesta sumarla a lo que ya elegiste.</p>
  ${mano('hoy')}
  <h3>A1 · Costo real, el impreso tachado y gema roja si no alcanza</h3>
  <p class="nota">Si la carta sale rebajada, al lado de la gema queda tachado lo que dice la carta. Si no te alcanza, la gema se pone roja y la carta se apaga (ya se puede tocar para leerla).</p>
  ${mano('a1')}
  <h3>A2 · Cristal de maná y orbe con cristales</h3>
  <p class="nota">La gema pasa a ser un cristal, y el orbe de arriba pasa a ser una fila de cristales: los que se van a gastar titilan.</p>
  ${mano('a2', pips)}
  <h3>A3 · Cinta "−1 gnomo" solo donde aplica</h3>
  <p class="nota">Gema con el rombo de maná encima; la rebaja se nombra con una cinta, y solo en la carta que se la lleva.</p>
  ${mano('a3')}

  <h2>B · La portada</h2>
  <h3>B1 · La portada de siempre, con dos líneas que dicen de qué se trata</h3>
  <div class="marco">${b1()}</div>
  <h3>B2 · Bienvenida la primera vez</h3>
  <p class="nota">La portada queda casi igual; la primera vez que entrás sale este cartel, y después el tutorial queda como botón.</p>
  <div class="marco">${b2()}</div>
  <h3>B3 · El tutorial</h3>
  <p class="nota">Va con B1 o B2: una partida de verdad contra un rival tranquilo, con un globo que marca cada parte de la mesa. Probá Siguiente.</p>
  <div class="marco" id="tuto">${b3()}</div>
  </section>`;
  app.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tuto]'); if (!b) return;
    paso = Math.max(0, Math.min(TUTO.length - 1, paso + Number(b.dataset.tuto)));
    document.getElementById('tuto')!.innerHTML = b3();
  });
}
main();
