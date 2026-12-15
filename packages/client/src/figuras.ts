// Figuras de AO por piezas y tipos del manifiesto: los usan el juego (main.ts) y la muestra (muestra.ts).
export type XY = [number, number];
/** desde: lado del que viene el golpe en el dibujo; se espeja si lo juega el otro lado */
export interface Fx { sheet: string; frame: XY; frames: number; fps: number; offset: XY; desde?: 'left' | 'right' }
export interface CardArt {
  fx?: string; on?: 'target' | 'self' | 'foes' | 'allies' | 'healed' | 'trigger'; melee?: boolean; hit?: string; shake?: boolean; sound?: string; tint?: string; proyectil?: boolean;
  art: { icon?: string; fx?: string; frame?: number };
}
export type Slot = 'cuerpo' | 'cabeza' | 'casco' | 'arma' | 'escudo';
export type Gear = Partial<Record<Slot, number>>;
export type View = 'you' | 'foe' | 'front';
export type Box = [number, number, number, number];
export interface Manifest {
  heroes: Record<string, { default: Gear; opciones?: Record<Slot, number[]>; portrait?: string }>;
  equipo: { path: string; size: XY; tile: XY; crop: Box; draw: Box; piezas: Record<Slot, Record<string, { n: string; frames: number[]; ancla?: Record<View, XY> }>> };
  fx: Record<string, Fx>;
  sounds: Record<string, string>;
  cards: Record<string, CardArt>;
  maps: MapInfo[];
}


// campo de batalla: fondo y, en baldosas del fondo, lo que se ve (x, y, ancho, alto) y dónde para cada héroe ([x, y, en barco])
export type MapInfo = { id: string; name: string; background: string; map: number; size: XY; view: Box; you: [number, number, number][]; foe: [number, number, number][] };

export let M: Manifest;
export const setManifest = (m: Manifest) => { M = m; };

// Figura de AO por piezas: cada una es una tira de cuadros y se apilan como fondos de CSS (la primera queda arriba).
// Quieta solo "respira"; animLayers mueve cuadros (el cuerpo camina, el arma y el escudo pegan).
const ORDER: Slot[] = ['escudo', 'arma', 'casco', 'cabeza', 'cuerpo'];
export function layers(g: Gear, view: View) {
  const Q = M.equipo, a = Q.piezas.cuerpo[g.cuerpo!].ancla?.[view] ?? [0, 0];
  return ORDER.filter((s) => g[s] != null).map((s) => ({
    s, url: Q.path.replace('{tipo}', s).replace('{n}', String(g[s])).replace('{vista}', view),
    n: Q.piezas[s][g[s]!].frames[['you', 'foe', 'front'].indexOf(view)], off: s === 'cabeza' || s === 'casco' ? a : [0, 0],
  }));
}
export function bgPos(L: ReturnType<typeof layers>, z: number, f: Partial<Record<Slot, number>> = {}) {
  const [W] = M.equipo.size, [dx, dy] = M.equipo.draw;
  return L.map((l) => `${(-((f[l.s] ?? 0) % l.n) * W - dx + l.off[0]) * z}px ${(-dy + l.off[1]) * z}px`).join(',');
}
export function figure(g: Gear, view: View, slot = 0, z = 3) {
  const { size: [W, H], crop: [cx, cy, cw, ch], draw: [dx, dy, dw, dh] } = M.equipo, L = layers(g, view);
  return `<span class="fig" style="width:${cw * z}px;height:${ch * z}px;animation-delay:-${slot * .83}s"><i data-z="${z}" style="left:${(dx - cx) * z}px;top:${(dy - cy) * z}px;width:${dw * z}px;height:${dh * z}px;`
    + `background-image:${L.map((l) => `url(${l.url})`).join(',')};background-size:${L.map((l) => `${l.n * W * z}px ${H * z}px`).join(',')};background-position:${bgPos(L, z)}"></i></span>`;
}
// pasa por los cuadros de las piezas pedidas y vuelve al cuadro quieto
export async function animLayers(el: HTMLElement, g: Gear, view: View, slots: Slot[], ms = 65) {
  const L = layers(g, view), z = Number(el.dataset.z), n = Math.max(1, ...L.filter((l) => slots.includes(l.s)).map((l) => l.n));
  for (let f = 1; f <= n; f++) {
    el.style.backgroundPosition = bgPos(L, z, Object.fromEntries(slots.map((s) => [s, f])));
    await new Promise((r) => setTimeout(r, ms));
  }
}

// ---------- cartas ----------
const SCHOOL_MAP: Record<string, string> = { arcana: 'inferno', acero: 'minas', sombra: 'catacumbas', fe: 'ullathorpe' };
const KEYWORDS = /\b(Paraliz\w*|Parálisis|Inmoviliz\w*|Veneno|Vulnerables?|Invisible|Bendice|Agotado|Herid[ao]|Fantasma|Furia|Celeridad|Torpeza)\b/g;
export function cardArt(id: string) {
  const a = M.cards[id]?.art;
  if (a?.fx) { const f = M.fx[a.fx]; return `<i class="fx" style="--n:${f.frames};--f:${a.frame ?? 0};aspect-ratio:${f.frame[0]}/${f.frame[1]};background-image:url(${f.sheet})"></i>`; }
  return a?.icon ? `<img src="${a.icon}" alt="">` : '';
}
export interface CardInfo { id: string; n: string; cost: number; dmg?: number; shield?: number; heal?: number; school: string; rar: string; melee?: number; prep?: unknown; text: string }
/** Cara de una carta. `cost` es el costo de este turno (menor que el impreso = rebajada); `owner`, la figura de quien la juega. */
export function cardFace(c: CardInfo, cost = c.cost, owner = '', schoolName = '') {
  const stats = [c.dmg && `<i class="dmg" title="Daño">${c.dmg}</i>`, c.shield && `<i class="sh" title="Escudo">${c.shield}</i>`, c.heal && `<i class="heal" title="Curación">${c.heal}</i>`].filter(Boolean).join('');
  const text = c.text.replace(/^Preparada\. /, '').replace(KEYWORDS, '<em>$1</em>');
  const tag = c.prep ? 'Preparada' : c.melee ? 'Cuerpo a cuerpo' : schoolName;  // la escuela ya la dice el color
  // url() dentro de una variable de CSS va con ruta absoluta: el navegador la resuelve contra el .css, que en producción está en /assets/
  return `<span class="face"><span class="art" style="--map:url(/${M.maps.find((m) => m.id === SCHOOL_MAP[c.school])?.background ?? ''})">${cardArt(c.id)}</span>
    <b class="name">${c.n}</b><small class="text"><span>${text}</span></small><span class="tag">${tag}</span></span>
    <span class="cost${cost < c.cost ? ' cheap' : ''}">${cost}</span>${owner ? `<span class="owner">${owner}</span>` : ''}<span class="stats">${stats}</span>`;
}
