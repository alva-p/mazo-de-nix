/// <reference types="vite/client" />
// Contra la máquina el motor corre en el navegador y el rival es botPlan; en el 1 contra 1 la partida la lleva el servidor (packages/server). Todo el arte sale de /manifest.json.
import * as E from '@te/engine';
import './style.css';
import { type MapInfo, animLayers, cardFace, figure, M, setManifest, type CardArt, type Gear, type Manifest, type Slot, type View } from './figuras';

let ME: E.Side = 'p', BOT: E.Side = 'e'; // en el 1 contra 1, el que se une a la sala juega del lado e
const app = document.getElementById('app')!, fxLayer = document.getElementById('fx')!, toastEl = document.getElementById('toast')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

let S: E.State | null = null;
let botRand: () => number;
let picked: E.ClassId[] = ['mago', 'clerigo', 'guerrero'];
let selected: number | null = null;
let busy = false;
let muted = false;
let mapPick = 'azar', field: MapInfo, K = 2; // K: píxeles de pantalla por píxel de AO
// equipo elegido por clase para tus héroes (solo aspecto); el rival usa el de arranque
const gear: Record<string, Gear> = JSON.parse(localStorage.getItem('te-equipo') ?? '{}');
let editing: string | null = null;
const SLOTS: [Slot, string][] = [['cuerpo', 'Ropa'], ['cabeza', 'Cara'], ['casco', 'Casco'], ['arma', 'Arma'], ['escudo', 'Escudo']];
const log: string[] = [];

// ---------- texto ----------
const heroName = (id: string) => { const h = E.hero(S!, id); return E.CLASSES[h.cls].n + (h.side === ME ? '' : ' rival'); };
const cardName = (id: string) => E.cardOf(S!, id).n;
const souls = (n: number) => `${n} vida${n === 1 ? '' : 's'}`;
function fmt(e: E.GameEvent): string | null {
  switch (e.t) {
    case 'turn': return `Ronda ${e.round}: ${e.side === ME ? 'tu turno' : 'turno del rival'}`;
    case 'cast': return `${heroName(e.hero)} juega ${cardName(e.card)}${e.target && e.target !== e.hero ? ' sobre ' + heroName(e.target) : ''}${e.fizzle ? ' y se pierde' : ''}.${e.crit ? ' ¡Crítico!' : ''}`;
    case 'hit': return e.poison ? `${heroName(e.id)} pierde ${e.v} por Veneno.` : e.bleed ? `${heroName(e.id)} sangra ${e.v}.`
      : `${heroName(e.id)} recibe ${e.v}${e.abs ? ` (${e.abs} al escudo)` : ''}${e.block ? ', frenado a medias con el escudo' : ''}${e.adv > 0 ? ', con ventaja de escuela' : e.adv < 0 ? ', con desventaja de escuela' : ''}.`;
    case 'heal': return e.v ? `${heroName(e.id)} se cura ${e.v}.` : null;
    case 'shield': return `${heroName(e.id)} gana ${e.v} de escudo.`;
    case 'immune': return `${heroName(e.id)} es inmune a ${E.STATUS[e.k].n}.`;
    case 'miss': return `¡Falla contra ${heroName(e.id)}!`;
    case 'exhaust': return e.side === ME ? 'Quedás Agotado: no ganás maná el próximo turno.' : 'El rival queda Agotado.';
    case 'noMana': return e.side === ME ? 'Estás Agotado: no ganás maná.' : 'El rival está Agotado.';
    case 'discard': return e.side === ME ? `Mano llena: se descarta ${cardName(e.card)}.` : 'Mano llena: el rival descarta una carta.';
    case 'prepare': return e.side === ME ? `Preparás ${cardName(S!.sides[ME].prepared.find((c) => c.uid === e.uid)?.card ?? '')} boca abajo.` : 'El rival prepara una carta boca abajo.';
    case 'trigger': return `¡${cardName(e.card)}! se activa sobre ${heroName(e.on)}.`;
    case 'ghost': return `${heroName(e.id)} cae y queda Fantasma con ${souls(E.hero(S!, e.id).ghost)}.`;
    case 'soul': return `${heroName(e.id)} pierde ${souls(e.v)} de Fantasma${e.left ? `; le quedan ${e.left}` : ''}.`;
    case 'revive': return `${heroName(e.id)} vuelve con ${e.hp} de vida.`;
    case 'out': return `${heroName(e.id)} sale de la partida.`;
    case 'end': return e.winner === ME ? '¡Ganaste!' : 'Perdiste.';
    default: return null;
  }
}
function toast(msg: string, ms = 1800) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout((toast as any).t); (toast as any).t = setTimeout(() => toastEl.classList.remove('show'), ms);
}

// ---------- arte ----------
// lo guardado que ya no está entre las opciones (p. ej. ropas sacadas al elfo oscuro) vuelve al de siempre
const gearOf = (cls: string) => ({ ...M.heroes[cls].default, ...Object.fromEntries(Object.entries(gear[cls] ?? {}).filter(([s, n]) => n === null ? !(s === 'escudo' && E.CLASSES[cls as E.ClassId]?.block) : M.heroes[cls].opciones?.[s as Slot]?.includes(n as number))) });
const heroGear = (h: E.Hero) => h.state !== 'alive' ? M.heroes.fantasma.default : h.side === ME ? gearOf(h.cls) : M.heroes[h.cls].default;
const viewOf = (h: E.Hero): View => h.side === ME ? 'you' : 'foe';
const heroSprite = (h: E.Hero) => figure(heroGear(h), viewOf(h), Number(h.id.slice(1)) + (h.side === ME ? 0 : 3), K);
// pasa por los cuadros de las piezas pedidas de un héroe y vuelve al cuadro quieto
async function animFig(id: string, slots: Slot[], ms = 65) {
  const el = heroEl(id)?.querySelector<HTMLElement>('.fig > i'), h = E.hero(S!, id);
  if (el && !reduced) await animLayers(el, heroGear(h), viewOf(h), slots, ms);
}
function playSound(src?: string) {
  if (!src || muted) return;
  const a = new Audio(src); a.volume = .7; a.play().catch(() => {});
}
// efecto de AO sobre un héroe, en el mismo lugar que lo dibuja el juego: esquina = baldosa del personaje + offset del efecto
async function playFx(key: string, id: string) {
  const f = M.fx[key], fig = heroEl(id)?.querySelector('.fig');
  if (!f || !fig) return;
  const a = M.equipo, r = fig.getBoundingClientRect(), z = r.width / a.crop[2];
  const s = z * (Math.max(...f.frame) < 48 ? 2 : 1), W = f.frame[0] * s, H = f.frame[1] * s; // los efectos chicos se agrandan para que se lean
  const x = r.left + (a.tile[0] - a.crop[0] + f.offset[0]) * z + (f.frame[0] * z - W) / 2;
  const y = r.top + (a.tile[1] - a.crop[1] + f.offset[1]) * z + (f.frame[1] * z - H) / 2;
  const d = document.createElement('div');
  d.className = 'sheet';
  Object.assign(d.style, {
    width: W + 'px', height: H + 'px', left: x + 'px', top: y + 'px',
    backgroundImage: `url(${f.sheet})`, backgroundSize: `${W * f.frames}px ${H}px`,
  });
  fxLayer.append(d);
  if (reduced) { d.style.backgroundPosition = `-${W * Math.floor(f.frames / 2)}px 0`; await new Promise((r) => setTimeout(r, 400)); d.remove(); return; }
  await d.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: `-${W * f.frames}px 0` }],
    { duration: f.frames / f.fps * 1000, easing: `steps(${f.frames})`, fill: 'forwards' }).finished;
  d.remove();
}
const heroEl = (id: string) => app.querySelector<HTMLElement>(`[data-id="${id}"]`);
// golpe cuerpo a cuerpo: el héroe se lanza hacia el objetivo, tajo y sonido de impacto, y vuelve a su lugar
async function lunge(from: string, to: string, hit: string | undefined, missed: boolean) {
  const el = heroEl(from), fig = el?.querySelector<HTMLElement>('.fig'), tg = heroEl(to)?.querySelector<HTMLElement>('.fig');
  playSound(M.sounds.swing);
  if (!el || !fig || !tg || reduced) { if (!missed) playSound(hit); return; }
  const a = fig.getBoundingClientRect(), b = tg.getBoundingClientRect();
  const dx = (b.left - a.left) * .72, dy = (b.top - a.top) * .72;
  // en tierra camina; desde el agua la barca se acerca un tercio (así no se sube a la costa) y el héroe salta el resto
  const boat = el.classList.contains('onboat'), hulls = boat ? [...el.querySelectorAll<HTMLElement>('.barca')] : [];
  const sail = (k: number, o: KeyframeAnimationOptions) => hulls.map((p) => p.animate(k ? [{ transform: 'none' }, { transform: `translate(${dx * k}px,${dy * k}px)` }] : [{ transform: `translate(${dx * .45}px,${dy * .45}px)` }, { transform: 'none' }], o).finished);
  const walk: Slot[] = boat ? [] : ['cuerpo', 'arma', 'escudo'], hop = boat ? -14 * K : 0;
  el.classList.add('lunging');
  await Promise.all([animFig(from, walk, 66), ...sail(.45, { duration: 330, easing: 'ease-in', fill: 'forwards' }),
    fig.animate([{ transform: 'none' }, { transform: `translate(${dx * -.06}px,${dy * -.06 + hop}px)`, offset: .35 }, { transform: `translate(${dx}px,${dy}px)` }],
      { duration: 330, easing: 'ease-in', fill: 'forwards' }).finished]);
  // el golpe: el arma y el escudo hacen su movimiento de AO y el impacto cae a la mitad
  const swing = animFig(from, ['arma', 'escudo'], 55);
  await sleep(140);
  if (!missed) { playSound(hit); slash(to); }
  await swing;
  await Promise.all([animFig(from, walk, 56), ...sail(0, { duration: 280, easing: 'ease-out', fill: 'forwards' }),
    fig.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx * .5}px,${dy * .5 + hop}px)`, offset: .5 }, { transform: 'none' }], { duration: 280, easing: 'ease-out', fill: 'forwards' }).finished]);
  el.classList.remove('lunging');
}
// lanzar una carta que no es cuerpo a cuerpo: el héroe se alza un poco y mueve el arma (el báculo, la vara, el martillo)
async function castPose(id: string) {
  const fig = heroEl(id)?.querySelector<HTMLElement>('.fig');
  if (!fig || reduced) return;
  const up = fig.animate([{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.04)', offset: .4 }, { transform: 'translateY(-7px) scale(1.04)', offset: .8 }, { transform: 'none' }],
    { duration: 520, easing: 'ease-out' });
  await animFig(id, ['arma', 'escudo'], 70);
  await up.finished;
}
function slash(id: string) {
  const r = heroEl(id)?.querySelector('.fig')?.getBoundingClientRect(); if (!r) return;
  const d = document.createElement('div');
  d.className = 'slash';
  Object.assign(d.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height * .45 + 'px' });
  fxLayer.append(d); setTimeout(() => d.remove(), 400);
}
function hurt(id: string, delay: number) {
  heroEl(id)?.querySelector('.fig')?.animate([{ filter: 'none' }, { filter: 'brightness(1.8) sepia(1) saturate(5) hue-rotate(-30deg)', transform: 'translateX(-5px)' },
    { transform: 'translateX(4px)' }, { filter: 'none', transform: 'none' }], { duration: 340, delay });
}
// sobre quién se dibuja el efecto de una carta
function fxTargets(on: CardArt['on'], cast: Extract<E.GameEvent, { t: 'cast' }>, ev: E.GameEvent[]): string[] {
  const ids = (t: string) => [...new Set(ev.filter((e) => e.t === t && !(e as { poison?: 1 }).poison && (e as { v?: number }).v !== 0).map((e) => (e as { id: string }).id))];
  const side = (s: E.Side) => S!.sides[s].heroes.filter((h) => h.state === 'alive').map((h) => h.id);
  switch (on) {
    case 'self': return [cast.hero];
    case 'allies': return side(cast.side);
    case 'healed': { const h = ids('heal'); return h.length ? h : [cast.hero]; }
    case 'foes': { const h = ids('hit'); return h.length ? h : side(E.other(cast.side)); }
    default: return cast.target ? [cast.target] : ids('hit');
  }
}
function float(id: string, text: string, kind: string, delay = 0) {
  const el = heroEl(id); if (!el) return;
  const r = el.getBoundingClientRect(), d = document.createElement('div');
  const n = fxLayer.querySelectorAll(`[data-for="${id}"]`).length; // varios a la vez sobre el mismo héroe: uno debajo del otro
  d.className = `float ${kind}`; d.textContent = text; d.dataset.for = id;
  Object.assign(d.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height * .3 + n * 24 + 'px', animationDelay: delay + 'ms' });
  fxLayer.append(d); setTimeout(() => d.remove(), 1400 + delay);
}

// ---------- animación de eventos ----------
async function animate(ev: E.GameEvent[]) {
  for (const e of ev) { const line = fmt(e); if (line) log.push(line); }
  const cast = ev.find((e) => e.t === 'cast') as Extract<E.GameEvent, { t: 'cast' }> | undefined;
  const trig = ev.find((e) => e.t === 'trigger') as Extract<E.GameEvent, { t: 'trigger' }> | undefined;
  if (trig) {
    toast(`¡${cardName(trig.card)}!`);
    const a = M.cards[trig.card];
    playSound(a?.sound);
    await (a?.fx ? playFx(a.fx, trig.on) : sleep(500));
  }
  if (cast && !cast.fizzle) {
    heroEl(cast.hero)?.classList.add('acting');
    const a = M.cards[cast.card] ?? { art: {} };
    if (a.melee && cast.target) await lunge(cast.hero, cast.target, M.sounds[ev.some((e) => e.t === 'hit' && e.block) ? 'escudo' : a.hit ?? 'impacto'], ev.some((e) => e.t === 'miss'));
    else await castPose(cast.hero);
    playSound(a.sound);
    if (a.fx) {
      if (a.shake && !reduced) app.querySelector('.board')?.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }], { duration: 500, delay: 450, iterations: 2 });
      await Promise.all(fxTargets(a.on, cast, ev).map((id) => playFx(a.fx!, id)));
    } else if (!a.melee) await sleep(350);
  }
  if (ev.some((e) => e.t === 'ghost' || e.t === 'out')) playSound(M.sounds.muerte);
  render();
  let k = 0;
  for (const e of ev) {
    const d = (k++) * 90;
    if (e.t === 'hit') float(e.id, `-${e.v}`, e.poison ? 'poison' : 'dmg', d), e.abs && float(e.id, `🛡 -${e.abs}`, 'abs', d + 60), e.block && float(e.id, '¡Bloquea!', 'info', d + 120), e.v && hurt(e.id, d);
    else if (e.t === 'heal' && e.v) float(e.id, `+${e.v}`, 'heal', d);
    else if (e.t === 'shield') float(e.id, `🛡 +${e.v}`, 'abs', d);
    else if (e.t === 'miss') float(e.id, '¡Falla!', 'info', d);
    else if (e.t === 'immune') float(e.id, 'Inmune', 'info', d);
    else if (e.t === 'ghost') float(e.id, 'Fantasma', 'info', d);
    else if (e.t === 'soul') float(e.id, `−${souls(e.v)}`, 'info', d);
    else if (e.t === 'cast' && e.crit) float(e.target ?? e.hero, '¡Crítico!', 'crit', d);
    else if (e.t === 'cast' && e.fizzle) float(e.hero, 'Se pierde', 'info', d);
    else if (e.t === 'prepare') float(e.hero, 'Preparada', 'info', d);
    else if (e.t === 'trigger') float(e.on, cardName(e.card), 'info', d);
  }
  if (k) await sleep(450);
}

// ---------- flujo ----------
async function start(team: E.ClassId[], demo = false) {
  const first = demo ? ME : await whoStarts();
  const seed = (Math.random() * 2 ** 32) >>> 0; // shortcut: semilla local; en online la elige el servidor
  const r = E.rngFrom(seed), foe = [...E.CLASS_IDS].sort(() => r() - .5).slice(0, 3);
  S = E.newGame(team, foe, seed, { first });
  field = M.maps.find((m) => m.id === mapPick) ?? M.maps[Math.floor(Math.random() * M.maps.length)];
  botRand = E.rngFrom(seed ^ 0x9e3779b9);
  log.length = 0; selected = null; busy = false;
  render();
  if (S.first === BOT) botTurn(); else myTurn(demo);
}
// quién empieza: piedra, papel o tijera contra el bot; el cartel va aparte de #app para que nada lo redibuje
const HAND: Record<E.Hand, [string, string]> = { piedra: ['✊', 'Piedra'], papel: ['✋', 'Papel'], tijera: ['✌️', 'Tijera'] };
function whoStarts(): Promise<E.Side> {
  return new Promise((done) => {
    const box = document.createElement('div'), rand = E.rngFrom((Math.random() * 2 ** 32) >>> 0);
    box.className = 'endscreen rps'; document.body.append(box);
    const finish = (s: E.Side) => { box.remove(); done(s); };
    const round = (msg: string) => {
      let left = E.RPS_SECONDS;
      box.innerHTML = `<div role="dialog" aria-label="Piedra, papel o tijera"><h2>¿Quién empieza?</h2>
        <p>${msg}Elegí en <b class="secs">${left}</b> segundos. Si no elegís, se sortea.</p>
        <div class="hands">${E.HANDS.map((h) => `<button data-hand="${h}"><span aria-hidden="true">${HAND[h][0]}</span>${HAND[h][1]}</button>`).join('')}</div></div>`;
      box.querySelector<HTMLElement>('[data-hand]')!.focus();
      const timer = setInterval(() => { box.querySelector('.secs')!.textContent = String(--left); if (!left) play(null); }, 1000);
      const play = (mine: E.Hand | null) => {
        clearInterval(timer);
        const r = E.rpsRound(mine, E.botHand(rand), rand), won = r.winner === ME;
        box.innerHTML = `<div role="dialog" aria-live="polite"><h2>${HAND[r.p][0]} contra ${HAND[r.e][0]}</h2>
          <p>${mine ? '' : `No elegiste: te tocó ${HAND[r.p][1].toLowerCase()}. `}Vos ${HAND[r.p][1].toLowerCase()}, el rival ${HAND[r.e][1].toLowerCase()}.
          ${r.winner === null ? 'Empate.' : won ? '¡Ganaste! Elegí:' : 'Gana el rival y elige empezar.'}</p>
          ${won ? '<div class="row"><button class="primary" data-go="first">Empiezo yo</button><button data-go="second">Que empiece el rival</button></div>' : ''}</div>`;
        if (r.winner === null) setTimeout(() => round('Empate, otra vez. '), 1500);
        else if (!won) setTimeout(() => finish(E.botGoesFirst ? BOT : ME), 2000);
        else box.querySelector<HTMLElement>('[data-go]')!.focus();
      };
      box.onclick = (ev) => {
        const t = ev.target as HTMLElement, h = t.closest<HTMLElement>('[data-hand]'), g = t.closest<HTMLElement>('[data-go]');
        if (h) play(h.dataset.hand as E.Hand);
        if (g) finish(g.dataset.go === 'first' ? ME : BOT);
      };
    };
    round('');
  });
}
async function myTurn(demo = false) {
  const ev = E.startTurn(S!, ME);
  if (demo) { // prueba de Apocalipsis: la carta en mano con el maná normal (el Gnomo la paga 3)
    const mago = S!.sides[ME].heroes.find((h) => h.cls === 'mago')!;
    if (!S!.sides[ME].hand.some((c) => c.card === 'apocalipsis')) S!.sides[ME].hand.unshift({ uid: ++S!.uid, card: 'apocalipsis', owner: mago.id });
  }
  await animate(ev);
}
async function botTurn() {
  busy = true; render();
  await sleep(500);
  await animate(E.startTurn(S!, BOT));
  for (let n = 0; n < 30 && !S!.over; n++) {
    await sleep(550);
    const pl = E.botPlan(S!, BOT, botRand);
    if (!pl) break;
    await animate(E.playCard(S!, BOT, pl.uid, pl.target));
  }
  if (!S!.over) await animate(E.endTurn(S!, BOT));
  busy = false;
  if (!S!.over) await myTurn();
}
async function play(uid: number, target: string | null) {
  if (online) { selected = null; render(); return mandar({ a: 'jugar', uid, objetivo: target }); }
  selected = null; busy = true; render();
  try { await animate(E.playCard(S!, ME, uid, target)); }
  catch (err) { toast((err as Error).message); render(); }
  busy = false; render();
}
async function endMyTurn() {
  if (busy || S!.turn !== ME || S!.over) return;
  if (online) { selected = null; return mandar({ a: 'fin' }); }
  selected = null; busy = true;
  await animate(E.endTurn(S!, ME));
  if (!S!.over) await botTurn();
}

// ---------- 1 contra 1: el servidor manda lo que cada uno puede ver y las jugadas van por POST ----------
const SERVIDOR: string = import.meta.env.VITE_SERVIDOR ?? (import.meta.env.DEV ? 'http://localhost:8787' : 'https://nix.alvaropineda.xyz');
let online: { code: string; token: string; es: EventSource } | null = null, rpsBox: HTMLElement | null = null;
let vence = 0; // fin del turno en el reloj local (el servidor manda los segundos que quedan)
const relojTxt = () => { const s = Math.max(0, Math.ceil((vence - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
setInterval(() => { const r = app.querySelector<HTMLElement>('.reloj'); if (!r) return; r.textContent = relojTxt(); r.classList.toggle('poco', vence - Date.now() < 10_500); }, 250);
async function api(path: string, body: object) {
  const r = await fetch(SERVIDOR + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ error: 'El servidor no responde' }));
  if (!r.ok) throw new Error(j.error);
  return j;
}
const mandar = (body: object) => api(`/salas/${online!.code}`, { token: online!.token, ...body }).catch((e) => toast((e as Error).message));
async function entrar(code?: string) {
  try {
    const mapa = mapPick !== 'azar' ? mapPick : M.maps[Math.floor(Math.random() * M.maps.length)].id;
    const r = code ? await api(`/salas/${encodeURIComponent(code)}/unirse`, { team: picked }) : await api('/salas', { team: picked, mapa });
    ME = r.lado; BOT = E.other(ME);
    online = { code: r.code, token: r.token, es: new EventSource(`${SERVIDOR}/salas/${r.code}/eventos?token=${r.token}`) };
    let cola = Promise.resolve();
    online.es.onmessage = (m) => { const msg = JSON.parse(m.data); cola = cola.then(() => recibir(msg)); };
    app.innerHTML = `<section class="select"><h1>Sala ${r.code}</h1>
      <p>${code ? 'Entrando…' : 'Pasale este código a tu amigo para que entre desde su navegador.'}</p><div class="row"><button id="quit">Salir</button></div></section>`;
  } catch (e) { toast((e as Error).message); }
}
async function recibir(m: { t: string; [k: string]: any }) {
  if (m.t === 'estado') {
    rpsBox?.remove(); rpsBox = null;
    if (!S) { field = M.maps.find((x) => x.id === m.mapa) ?? M.maps[0]; log.length = 0; }
    busy = true; S = m.S as E.State; vence = m.segs == null ? 0 : Date.now() + m.segs * 1000;
    await animate(m.ev);
    busy = false; render();
    return;
  }
  if (m.t === 'aviso') { log.push(m.msg); toast(m.msg, 5000); if (S) render(); return; }
  if (!rpsBox) { rpsBox = document.createElement('div'); rpsBox.className = 'endscreen rps'; document.body.append(rpsBox); }
  const box = rpsBox;
  if (m.t === 'rps') {
    let left: number = m.secs;
    box.innerHTML = `<div role="dialog" aria-label="Piedra, papel o tijera"><h2>¿Quién empieza?</h2>
      <p>Elegí en <b class="secs">${left}</b> segundos. Si no elegís, se sortea.</p>
      <div class="hands">${E.HANDS.map((h) => `<button data-hand="${h}"><span aria-hidden="true">${HAND[h][0]}</span>${HAND[h][1]}</button>`).join('')}</div></div>`;
    box.querySelector<HTMLElement>('[data-hand]')!.focus();
    const timer = setInterval(() => { const s = box.querySelector('.secs'); if (!s || left <= 1) return clearInterval(timer); s.textContent = String(--left); }, 1000);
    box.onclick = (ev) => {
      const h = (ev.target as HTMLElement).closest<HTMLElement>('[data-hand]'); if (!h) return;
      clearInterval(timer); box.querySelector('p')!.textContent = 'Esperando al rival…'; box.querySelector('.hands')!.remove();
      mandar({ a: 'mano', mano: h.dataset.hand });
    };
  } else if (m.t === 'rpsres') {
    const yo = HAND[m[ME] as E.Hand], el = HAND[m[BOT] as E.Hand], won = m.winner === ME;
    box.innerHTML = `<div role="dialog" aria-live="polite"><h2>${yo[0]} contra ${el[0]}</h2>
      <p>Vos ${yo[1].toLowerCase()}, el rival ${el[1].toLowerCase()}. ${m.winner === null ? 'Empate, otra vez.' : won ? '¡Ganaste! Elegí:' : 'Gana el rival y elige quién empieza.'}</p>
      ${won ? '<div class="row"><button class="primary" data-go="first">Empiezo yo</button><button data-go="second">Que empiece el rival</button></div>' : ''}</div>`;
    box.querySelector<HTMLElement>('[data-go]')?.focus();
    box.onclick = (ev) => {
      const g = (ev.target as HTMLElement).closest<HTMLElement>('[data-go]'); if (!g) return;
      box.querySelector('.row')!.remove(); mandar({ a: 'orden', primero: g.dataset.go === 'first' });
    };
  }
}

// ---------- pantallas ----------
function selectScreen() {
  S = null; vence = 0; online?.es.close(); online = null; rpsBox?.remove(); rpsBox = null; ME = 'p'; BOT = 'e';
  app.innerHTML = `<section class="select">
    <h1>Mazo de Nix</h1><p>Elegí tres héroes para tu compañía.</p>
    <div class="picks">${E.CLASS_IDS.map((id) => {
      const c = E.CLASSES[id], race = E.RULES.races[id] ?? c.race;
      return `<div class="pickwrap"><button class="pick" data-pick="${id}" aria-pressed="${picked.includes(id)}"><span class="stage">${figure(gearOf(id), 'front', E.CLASS_IDS.indexOf(id))}</span><b>${c.n}</b><small>${E.RACES[race].n} · ${E.SCHOOLS[c.school].n} · ${E.RACES[race].hp} de vida</small></button>`
        + `<button class="edit" data-edit="${id}" aria-label="Cambiar el equipo del ${c.n}" title="Cambiar ropa y equipo">✎</button></div>`;
    }).join('')}</div>
    <h2>Campo de batalla</h2>
    <div class="maps"><button class="map azar" data-map="azar" aria-pressed="${mapPick === 'azar'}"><span>?</span><b>Al azar</b></button>${M.maps.map((m) =>
      `<button class="map" data-map="${m.id}" aria-pressed="${mapPick === m.id}" style="--bg:url(/${m.background})"><span></span><b>${m.name}</b></button>`).join('')}</div>
    <div class="row"><button id="play" class="primary" ${picked.length === 3 ? '' : 'disabled'}>Jugar contra la máquina</button>
    <button id="demo">Probar Apocalipsis</button></div>
    ${SERVIDOR ? `<h2>Jugar con un amigo</h2><div class="row"><button id="crear" ${picked.length === 3 ? '' : 'disabled'}>Crear sala</button>
      <form class="unirme"><input name="code" maxlength="5" placeholder="Código" aria-label="Código de la sala" autocomplete="off"><button ${picked.length === 3 ? '' : 'disabled'}>Unirme</button></form></div>` : ''}
    <p class="credits">Gráficos y sonidos de <a href="https://github.com/ao-libre" target="_blank" rel="noopener">Argentum Online Libre</a> (AGPL-3.0). <a href="/muestra.html">Todo el arte y los sonidos</a>.</p>
  </section>${editing ? editorHTML(editing) : ''}`;
  if (editing) app.querySelector<HTMLElement>('.editor [data-slot]')?.focus();
}
// editor de equipo: cada pieza se cambia con ‹ ›; casco y escudo se pueden sacar. Solo cambia el aspecto.
function editorHTML(cls: string) {
  const h = M.heroes[cls], g = gearOf(cls), P = M.equipo.piezas;
  const rows = SLOTS.filter(([s]) => (h.opciones?.[s].length ?? 0) > (s === 'casco' || s === 'escudo' ? 0 : 1)).map(([s, label]) => {
    const name = g[s] == null ? `Sin ${label.toLowerCase()}` : s === 'cabeza' ? `Cara ${h.opciones!.cabeza.indexOf(g[s]!) + 1} de ${h.opciones!.cabeza.length}` : P[s][g[s]!].n;
    return `<div class="slot"><span>${label}</span><button data-slot="${s}" data-d="-1" aria-label="${label} anterior">‹</button><b aria-live="polite">${name}</b><button data-slot="${s}" data-d="1" aria-label="${label} siguiente">›</button></div>`;
  }).join('');
  return `<div class="editor" role="dialog" aria-modal="true" aria-label="Equipo del ${E.CLASSES[cls as E.ClassId].n}"><div>
    <h2>${E.CLASSES[cls as E.ClassId].n}</h2>
    <div class="previews">${(['foe', 'front', 'you'] as View[]).map((v, i) => figure(g, v, i, 3.4)).join('')}</div>
    ${rows}
    <div class="row"><button data-reset>Volver al de siempre</button><button class="primary" data-close>Listo</button></div>
  </div></div>`;
}
function cycle(cls: string, s: Slot, d: number) {
  const opts: (number | undefined)[] = [...M.heroes[cls].opciones![s]];
  if (s === 'casco' || (s === 'escudo' && !E.CLASSES[cls as E.ClassId]?.block)) opts.push(undefined); // el que bloquea no se saca el escudo
  const g = gearOf(cls), i = opts.indexOf(g[s] ?? undefined);
  gear[cls] = { ...gear[cls], [s]: opts[(i + d + opts.length) % opts.length] ?? null };
  localStorage.setItem('te-equipo', JSON.stringify(gear));
}
function heroHTML(h: E.Hero, targets: string[]) {
  const isTarget = targets.includes(h.id), name = E.CLASSES[h.cls].n;
  const chips = Object.entries(h.st).map(([k, v]) => `<span class="chip st-${k}" title="${E.STATUS[k as E.StatusId].d}">${E.STATUS[k as E.StatusId].n}${k === 'poison' ? ' ' + v : ''}</span>`).join('');
  const [tx, ty, boat] = field[h.side === ME ? 'you' : 'foe'][Number(h.id.slice(1))];
  const barca = boat ? `<span class="barca" style="background-image:url(equipo/barca-${viewOf(h)}.png)"></span>` : '';
  return `<button class="hero ${h.state}${isTarget ? ' target' : ''}${h.st.invis ? ' invis' : ''}${boat ? ' onboat' : ''}${h.shield ? ' shielded' : ''}" style="--tx:${tx};--ty:${ty}" data-id="${h.id}" ${isTarget ? '' : 'tabindex="-1"'} aria-label="${name}${h.side === ME ? '' : ' rival'}: ${h.hp} de ${h.max}">
    ${barca}${heroSprite(h)}${barca.replace('barca"', 'barca proa"')}${h.shield ? `<span class="shieldbadge" title="Escudo: frena ${h.shield} de daño hasta tu próximo turno">${h.shield}</span>` : ''}
    <span class="plate"><b>${name}</b><span class="bar"><i style="width:${h.hp / h.max * 100}%"></i>
    <span class="hp">${h.state === 'ghost' ? `Fantasma · ${souls(h.ghost)}` : h.state === 'out' ? 'Fuera' : `${h.hp} / ${h.max}`}</span></span>
    ${h.shield ? `<span class="shieldbar"><i style="width:${Math.min(100, h.shield / h.max * 100)}%"></i></span>` : ''}
    <span class="chips">${chips}</span></span></button>`;
}
function cardHTML(c: E.CardInst) {
  const card = E.cardOf(S!, c.card), h = E.hero(S!, c.owner), cost = E.effCost(S!, c, h);
  const why = busy ? 'Esperá tu turno' : E.whyNot(S!, ME, c);
  const owner = figure(h.side === ME ? gearOf(h.cls) : M.heroes[h.cls].default, 'front', 0, .8);
  return `<button class="card s-${card.school} r-${card.rar}${selected === c.uid ? ' sel' : ''}${why ? ' off' : ''}" data-uid="${c.uid}" aria-disabled="${!!why}" title="${why ?? E.CLASSES[h.cls].n}">
    ${cardFace(card, cost, owner, E.SCHOOLS[card.school].n)}</button>`;
}
function render() {
  if (!S) return;
  const P = S.sides[ME], F = S.sides[BOT];
  const sel = selected != null ? P.hand.find((c) => c.uid === selected) : undefined;
  const targets = sel ? E.targetsFor(S, ME, sel) : [];
  const mine = S.turn === ME && !busy && !S.over;
  app.innerHTML = `<div class="board" style="--bg:url(/${field.background})">
    <header class="top">
      <span class="round">Ronda <b>${S.round}</b>${S.rules.bleedFrom && S.round >= S.rules.bleedFrom ? ' <em>Sangrado</em>' : ''}</span>
      <span class="turn ${mine ? 'mine' : ''}">${S.over ? 'Fin' : S.turn === ME ? 'Tu turno' : 'Turno del rival'}${vence && !S.over ? ` <b class="reloj" title="Si se termina el tiempo, el turno pasa solo">${relojTxt()}</b>` : ''}</span>
      <span class="foeinfo">Rival: ${F.hand.length} en mano · ${F.deck.length} en mazo${F.prepared.length ? ` · ${'<span class="facedown"></span>'.repeat(F.prepared.length)} preparadas` : ''}</span>
      <button id="mute" aria-pressed="${muted}">${muted ? 'Sonido apagado' : 'Sonido'}</button>
      <button id="quit">Salir</button>
    </header>
    <div class="field">
      <div class="team you">${P.heroes.map((h) => heroHTML(h, targets)).join('')}</div>
      <div class="team foe">${F.heroes.map((h) => heroHTML(h, targets)).join('')}</div>
    </div>
    <aside class="log" aria-live="polite" aria-label="Registro">${log.slice(-40).map((l) => `<p>${l}</p>`).join('')}</aside>
    <footer class="bottom">
      <div class="orb" aria-label="Maná ${P.mana} de ${S.rules.maxMana}"><b>${P.mana}</b><small>/${S.rules.maxMana}</small></div>
      <div class="pile">Mazo ${P.deck.length}<br>Descarte ${P.discard.length}${P.prepared.length ? `<br>Preparadas: ${P.prepared.map((c) => cardName(c.card)).join(', ')}` : ''}</div>
      <div class="hand" style="--n:${P.hand.length}">${P.hand.map(cardHTML).join('')}</div>
      <button id="end" class="endturn" ${mine ? '' : 'disabled'}>Terminar turno</button>
    </footer>
    ${sel ? `<p class="hint">Elegí el objetivo de ${cardName(sel.card)} · Esc para cancelar</p>` : ''}
  </div>
  ${S.over ? `<div class="endscreen"><div><h2>${S.over.winner === ME ? '¡Victoria!' : 'Derrota'}</h2><p>${S.over.reason === 'abandono' ? (S.over.winner === ME ? 'Tu rival abandonó la partida.' : 'Perdiste por abandono.') : `Ronda ${S.round}`}</p><button class="primary" data-again>Jugar de nuevo</button></div></div>` : ''}`;
  // el cartel de fin es parte de la mesa: si se dibujara aparte, el próximo render lo borraría
  if (S.over) app.querySelector<HTMLElement>('[data-again]')!.focus();
  const lg = app.querySelector('.log'); if (lg) lg.scrollTop = lg.scrollHeight;
  fitField();
}
// el fondo y los héroes en escala de AO: lo que se ve del mapa (field.view) entra entero en el campo
function fitField() {
  const b = app.querySelector<HTMLElement>('.board'), f = app.querySelector<HTMLElement>('.field');
  if (!b || !f) return;
  const r = f.getBoundingClientRect(), br = b.getBoundingClientRect(), [vx, vy, vw, vh] = field.view;
  const k = Math.max(.5, Math.floor(Math.min(r.width / (vw * 32), r.height / (vh * 32)) * 4) / 4);
  if (k !== K) { K = k; render(); return; } // las figuras se arman en píxeles: con otra escala hay que redibujarlas
  const ox = r.width / 2 - (vx + vw / 2) * 32 * k, oy = r.height / 2 - (vy + vh / 2) * 32 * k;
  f.style.cssText = `--k:${k};--ox:${ox}px;--oy:${oy}px`;
  b.style.backgroundSize = `auto, ${field.size[0] * 32 * k}px ${field.size[1] * 32 * k}px`;
  b.style.backgroundPosition = `0 0, ${r.left - br.left + ox}px ${r.top - br.top + oy}px`;
}
addEventListener('resize', () => { if (S && !busy) render(); });

// ---------- entrada ----------
app.addEventListener('click', (ev) => {
  const t = ev.target as HTMLElement;
  const ed = t.closest<HTMLElement>('[data-edit]');
  if (ed) { editing = ed.dataset.edit!; return selectScreen(); }
  const sl = t.closest<HTMLElement>('[data-slot]');
  if (sl && editing) {
    cycle(editing, sl.dataset.slot as Slot, Number(sl.dataset.d)); selectScreen();
    return app.querySelector<HTMLElement>(`[data-slot="${sl.dataset.slot}"][data-d="${sl.dataset.d}"]`)?.focus();
  }
  if (t.closest('[data-reset]') && editing) { delete gear[editing]; localStorage.setItem('te-equipo', JSON.stringify(gear)); return selectScreen(); }
  if ((t.closest('[data-close]') || t.classList.contains('editor')) && editing) {
    const id = editing; editing = null; selectScreen(); return app.querySelector<HTMLElement>(`[data-edit="${id}"]`)?.focus();
  }
  const pick = t.closest<HTMLElement>('[data-pick]');
  if (pick) {
    const id = pick.dataset.pick as E.ClassId;
    picked = picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < 3 ? [...picked, id] : picked;
    return selectScreen();
  }
  const mp = t.closest<HTMLElement>('[data-map]');
  if (mp) { mapPick = mp.dataset.map!; return selectScreen(); }
  if (t.closest('#play')) return void start(picked);
  if (t.closest('#demo')) return void start(['mago', 'clerigo', 'guerrero'], true);
  if (t.closest('#crear')) return void entrar();
  if (t.closest('[data-again]') || t.closest('#quit')) return selectScreen();
  if (t.closest('#mute')) { muted = !muted; return render(); }
  if (!S) return;
  if (t.closest('#end')) return void endMyTurn();
  const cardEl = t.closest<HTMLElement>('[data-uid]');
  if (cardEl) {
    if (busy || S.turn !== ME) return toast('Esperá tu turno');
    const uid = Number(cardEl.dataset.uid), c = S.sides[ME].hand.find((x) => x.uid === uid)!;
    const why = E.whyNot(S, ME, c); if (why) return toast(why);
    if (selected === uid) { selected = null; return render(); }
    const card = E.cardOf(S, c.card);
    if (!E.needsTarget(card)) return void play(uid, null);
    selected = uid; render();
    app.querySelector<HTMLElement>('.hero.target')?.focus();
    return;
  }
  const heroBtn = t.closest<HTMLElement>('.hero.target');
  if (heroBtn && selected != null) return void play(selected, heroBtn.dataset.id!);
});
app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const code = new FormData(ev.target as HTMLFormElement).get('code')!.toString().trim().toUpperCase();
  if (code) void entrar(code);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && selected != null) { selected = null; render(); }
  if (e.key === 'Escape' && editing) app.querySelector<HTMLElement>('[data-close]')?.click();
});

fetch('/manifest.json').then((r) => r.json()).then((m: Manifest) => { setManifest(m); selectScreen(); });
// solo en desarrollo: muestra en la mesa una partida guardada por `npm run mesa` (para capturas), sin dejar jugar
if (import.meta.env.DEV) Object.assign(window, { verPartida(st: E.State, lines: string[] = [], map = 'nix') {
  S = st; field = M.maps.find((m) => m.id === map) ?? M.maps[0]; busy = true; selected = null;
  log.splice(0, log.length, ...lines.slice(-40)); render();
} });
