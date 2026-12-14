// Muestra de todo el arte y el sonido que usa el juego. Sale del manifiesto: lo que se agrega ahí aparece solo.
import * as E from '@te/engine';
import './style.css';
import { animLayers, figure, M, setManifest, type Gear, type Manifest, type Slot, type View } from './figuras';

const app = document.getElementById('app')!;
const SLOTS: [Slot, string][] = [['cuerpo', 'Ropa'], ['cabeza', 'Caras'], ['casco', 'Cascos'], ['arma', 'Armas'], ['escudo', 'Escudos']];
const classes = () => Object.keys(M.heroes).filter((c) => c !== 'fantasma');
const className = (c: string) => E.CLASSES[c as E.ClassId]?.n ?? 'Fantasma';
const raceName = (c: string) => { const k = E.CLASSES[c as E.ClassId]; return k ? E.RACES[E.RULES.races[c as E.ClassId] ?? k.race].n : ''; };
const play = (src?: string) => { if (src) new Audio(src).play().catch(() => {}); };
// guarda equipo y vista de cada figura dibujada, para animarla al tocarla
const figs: { g: Gear; view: View }[] = [];
const fig = (g: Gear, view: View, z: number, label: string) =>
  `<button class="mfig" data-fig="${figs.push({ g, view }) - 1}" title="${label}">${figure(g, view, figs.length % 6, z)}<small>${label}</small></button>`;

function fxStrip(key: string, box: number) {
  const f = M.fx[key], s = Math.min(3, box / Math.max(...f.frame));
  return `<i data-fxkey="${key}" style="width:${f.frame[0] * s}px;height:${f.frame[1] * s}px;background-image:url(${f.sheet});background-size:${f.frame[0] * s * f.frames}px ${f.frame[1] * s}px"></i>`;
}
function cardArt(id: string) {
  const a = M.cards[id]?.art;
  if (a?.fx) { const f = M.fx[a.fx], s = 56 / Math.max(...f.frame); return `<span class="frame" style="width:${f.frame[0] * s}px;height:${f.frame[1] * s}px;background-image:url(${f.sheet});background-size:${f.frame[0] * s * f.frames}px ${f.frame[1] * s}px;background-position:-${f.frame[0] * s * (a.frame ?? 0)}px 0"></span>`; }
  return a?.icon ? `<img src="${a.icon}" alt="">` : '';
}

async function main() {
  setManifest(await fetch('/manifest.json').then((r) => r.json()) as Manifest);
  const sounds: { id: number; evento: string | null; archivo?: string; segundos: number }[] = await fetch('/catalogo/sonidos.json').then((r) => r.json());
  // para qué usa el juego cada sonido
  const uses: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(M.sounds)) (uses[v] ??= []).push(k);
  for (const [id, c] of Object.entries(M.cards)) if (c.sound) (uses[c.sound] ??= []).push(E.CARD[id]?.n ?? id);
  const P = M.equipo.piezas;
  const total = Object.values(P).reduce((n, p) => n + Object.keys(p).length, 0);

  app.innerHTML = `<section class="sample">
  <h1>Muestra de Tres Estandartes</h1>
  <p>Todo el arte y el sonido que usa el juego, leído de <code>manifest.json</code>: lo que se suma ahí aparece acá solo. Tocá una figura para verla caminar y pegar, y una carta para ver su efecto con su sonido. Gráficos y sonidos de Argentum Online Libre y aoweb (AGPL-3.0).</p>
  <nav>${['Clases', 'Equipo', 'Cartas', 'Sonidos', 'Mapas'].map((s) => `<a href="#${s.toLowerCase()}">${s}</a>`).join('')}<a href="/catalogo/index.html">Archivo completo de AO</a><a href="/">Volver al juego</a></nav>

  <h2 id="clases">Clases <small>${classes().length} y el fantasma, con su equipo de arranque</small></h2>
  <div class="mrow">${[...classes(), 'fantasma'].map((c) => `<div class="mclass"><div class="views">${(['foe', 'front', 'you'] as View[]).map((v) => fig(M.heroes[c].default, v, 2.4, ['Rival', 'De frente', 'Tuyo'][['foe', 'front', 'you'].indexOf(v)])).join('')}</div><b>${className(c)}</b><small>${raceName(c)}</small></div>`).join('')}</div>

  <h2 id="equipo">Equipo <small>${total} piezas de AO; cada clase usa lo que AO le permite y lo elige con el lápiz</small></h2>
  ${classes().map((c) => `<details><summary>${className(c)} · ${raceName(c)}</summary>${SLOTS.filter(([s]) => M.heroes[c].opciones?.[s].length).map(([s, label]) =>
    `<h3>${label} <small>${M.heroes[c].opciones![s].length}</small></h3><div class="mrow">${M.heroes[c].opciones![s].map((n, i) =>
      fig({ ...M.heroes[c].default, [s]: n }, 'front', 1.6, s === 'cabeza' ? `Cara ${i + 1}` : P[s][n].n)).join('')}</div>`).join('')}</details>`).join('')}

  <h2 id="cartas">Cartas <small>${Object.keys(M.cards).length}, con su dibujo, su efecto y su sonido de AO</small></h2>
  <div class="mrow">${Object.entries(M.cards).map(([id, c]) => `<button class="mcard" data-card="${id}"><span class="art">${cardArt(id)}</span><b>${E.CARD[id]?.n ?? id}</b>
    <span class="fxbox">${c.fx ? fxStrip(c.fx, 110) : c.melee ? '<em>⚔ cuerpo a cuerpo</em>' : ''}</span><small>${[c.fx && `efecto ${c.fx}`, c.sound && 'con sonido', c.melee && 'golpe'].filter(Boolean).join(' · ')}</small></button>`).join('')}</div>

  <h2 id="sonidos">Sonidos <small>${sounds.filter((s) => s.archivo).length} de AO Libre en el proyecto</small></h2>
  <ul class="msounds">${sounds.filter((s) => s.archivo).map((s) => { const src = 'catalogo/' + s.archivo; return `<li><button data-sound="${src}">▶ ${s.id}</button><span>${s.evento ?? 'Sin nombre en AO'} <small>${s.segundos.toFixed(1)} s</small></span>${uses[src] ? `<em>${uses[src].join(', ')}</em>` : ''}</li>`; }).join('')}</ul>

  <h2 id="mapas">Mapas <small>${M.maps.length} campos de batalla</small></h2>
  <div class="mmaps">${M.maps.map((m) => `<figure><img src="${m.background}" alt="" loading="lazy"><figcaption>${m.name} · mapa ${m.map}</figcaption></figure>`).join('')}</div>
  </section>`;
}

app.addEventListener('click', async (ev) => {
  const t = ev.target as HTMLElement;
  const f = t.closest<HTMLElement>('[data-fig]');
  if (f) {
    const { g, view } = figs[Number(f.dataset.fig)], el = f.querySelector<HTMLElement>('.fig > i')!;
    play(M.sounds.swing);
    await animLayers(el, g, view, ['cuerpo', 'arma', 'escudo'], 90);
    return animLayers(el, g, view, ['arma', 'escudo'], 70);
  }
  const c = t.closest<HTMLElement>('[data-card]');
  if (c) {
    const a = M.cards[c.dataset.card!], i = c.querySelector<HTMLElement>('[data-fxkey]');
    play(a.sound ?? (a.melee ? M.sounds[a.hit ?? 'impacto'] : undefined));
    if (!i) return;
    const fx = M.fx[i.dataset.fxkey!], w = parseFloat(i.style.width);
    i.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: `-${w * fx.frames}px 0` }], { duration: fx.frames / fx.fps * 1000, easing: `steps(${fx.frames})` });
  }
  const s = t.closest<HTMLElement>('[data-sound]');
  if (s) play(s.dataset.sound);
});

main();
