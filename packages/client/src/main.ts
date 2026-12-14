/// <reference types="vite/client" />
// Modo práctica: el motor corre en el navegador y el rival es botPlan. Todo el arte sale de /manifest.json.
import * as E from '@te/engine';
import './style.css';

interface Sheet { sheet: string; frame: [number, number]; frames: number; fps: number; scale?: number; anchor?: 'bottom' | 'center'; sound?: string; shake?: boolean }
interface Walk { you: string; foe: string; frame: [number, number]; frames: number; fps: number }
interface Manifest {
  board: { background: string };
  heroes: Record<string, { portrait: string; walk?: Walk }>;
  fx: Record<string, Sheet>;
  cards: Record<string, { icon?: string; fxFrame?: [string, number] }>;
}

const ME: E.Side = 'p', BOT: E.Side = 'e';
const app = document.getElementById('app')!, fxLayer = document.getElementById('fx')!, toastEl = document.getElementById('toast')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

let M: Manifest;
let S: E.State | null = null;
let botRand: () => number;
let picked: E.ClassId[] = ['mago', 'clerigo', 'guerrero'];
let selected: number | null = null;
let busy = false;
let muted = false;
const log: string[] = [];

// ---------- texto ----------
const heroName = (id: string) => { const h = E.hero(S!, id); return E.CLASSES[h.cls].n + (h.side === ME ? '' : ' rival'); };
const cardName = (id: string) => E.cardOf(S!, id).n;
function fmt(e: E.GameEvent): string | null {
  switch (e.t) {
    case 'turn': return `Ronda ${e.round}: ${e.side === ME ? 'tu turno' : 'turno del rival'}`;
    case 'cast': return `${heroName(e.hero)} juega ${cardName(e.card)}${e.target && e.target !== e.hero ? ' sobre ' + heroName(e.target) : ''}${e.fizzle ? ' y se pierde' : ''}.`;
    case 'hit': return e.poison ? `${heroName(e.id)} pierde ${e.v} por Veneno.` : e.bleed ? `${heroName(e.id)} sangra ${e.v}.`
      : `${heroName(e.id)} recibe ${e.v}${e.abs ? ` (${e.abs} al escudo)` : ''}${e.adv > 0 ? ', con ventaja de escuela' : e.adv < 0 ? ', con desventaja de escuela' : ''}.`;
    case 'heal': return e.v ? `${heroName(e.id)} se cura ${e.v}.` : null;
    case 'shield': return `${heroName(e.id)} gana ${e.v} de escudo.`;
    case 'immune': return `${heroName(e.id)} es inmune a ${E.STATUS[e.k].n}.`;
    case 'miss': return `¡Falla contra ${heroName(e.id)}!`;
    case 'exhaust': return e.side === ME ? 'Quedás Agotado: no ganás maná el próximo turno.' : 'El rival queda Agotado.';
    case 'noMana': return e.side === ME ? 'Estás Agotado: no ganás maná.' : 'El rival está Agotado.';
    case 'discard': return e.side === ME ? `Mano llena: se descarta ${cardName(e.card)}.` : 'Mano llena: el rival descarta una carta.';
    case 'prepare': return e.side === ME ? `Preparás ${cardName(S!.sides[ME].prepared.find((c) => c.uid === e.uid)?.card ?? '')} boca abajo.` : 'El rival prepara una carta boca abajo.';
    case 'trigger': return `¡${cardName(e.card)}! se activa sobre ${heroName(e.on)}.`;
    case 'ghost': return `${heroName(e.id)} cae y queda Fantasma.`;
    case 'revive': return `${heroName(e.id)} vuelve con ${e.hp} de vida.`;
    case 'out': return `${heroName(e.id)} sale de la partida.`;
    case 'end': return e.winner === ME ? '¡Ganaste!' : 'Perdiste.';
    default: return null;
  }
}
function toast(msg: string) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout((toast as any).t); (toast as any).t = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

// ---------- arte ----------
function sheetFrame(key: string, frame: number, box: number) {
  const f = M.fx[key], s = box / Math.max(...f.frame);
  return `<span class="frame" style="width:${f.frame[0] * s}px;height:${f.frame[1] * s}px;background-image:url(${f.sheet});background-size:${f.frame[0] * s * f.frames}px ${f.frame[1] * s}px;background-position:-${f.frame[0] * s * frame}px 0"></span>`;
}
function cardArt(id: string) {
  const a = M.cards[id];
  if (a?.fxFrame) return sheetFrame(a.fxFrame[0], a.fxFrame[1], 72);
  if (a?.icon) return `<img src="${a.icon}" alt="">`;
  return '';
}
function heroSprite(h: E.Hero) {
  const art = M.heroes[h.cls], w = art.walk;
  if (!w) return `<img class="portrait" src="${art.portrait}" alt="">`; // shortcut: Clérigo y Asesino sin tira todavía
  const z = 3, W = w.frame[0] * z, H = w.frame[1] * z;
  return `<span class="sprite" style="width:${W}px;height:${H}px;background-image:url(${h.side === ME ? w.you : w.foe});background-size:${W * w.frames}px ${H}px;--strip:-${W * w.frames}px;--steps:${w.frames};--dur:${w.frames / w.fps}s"></span>`;
}
function playSound(src?: string) {
  if (!src || muted) return;
  const a = new Audio(src); a.volume = .7; a.play().catch(() => {});
}
async function playSheet(key: string, id: string) {
  const f = M.fx[key], el = heroEl(id);
  if (!f || !el) return;
  const r = el.getBoundingClientRect(), s = f.scale ?? 1, W = f.frame[0] * s, H = f.frame[1] * s;
  const d = document.createElement('div');
  d.className = 'sheet';
  Object.assign(d.style, {
    width: W + 'px', height: H + 'px', left: r.left + r.width / 2 - W / 2 + 'px',
    top: (f.anchor === 'bottom' ? r.top + r.height * .85 - H : r.top + r.height / 2 - H / 2) + 'px',
    backgroundImage: `url(${f.sheet})`, backgroundSize: `${W * f.frames}px ${H}px`,
  });
  fxLayer.append(d);
  if (reduced) { d.style.backgroundPosition = `-${W * Math.floor(f.frames / 2)}px 0`; await new Promise((r) => setTimeout(r, 400)); d.remove(); return; }
  await d.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: `-${W * f.frames}px 0` }],
    { duration: f.frames / f.fps * 1000, easing: `steps(${f.frames})`, fill: 'forwards' }).finished;
  d.remove();
}
const heroEl = (id: string) => app.querySelector<HTMLElement>(`[data-id="${id}"]`);
function float(id: string, text: string, kind: string, delay = 0) {
  const el = heroEl(id); if (!el) return;
  const r = el.getBoundingClientRect(), d = document.createElement('div');
  d.className = `float ${kind}`; d.textContent = text;
  Object.assign(d.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height * .3 + 'px', animationDelay: delay + 'ms' });
  fxLayer.append(d); setTimeout(() => d.remove(), 1400 + delay);
}

// ---------- animación de eventos ----------
async function animate(ev: E.GameEvent[]) {
  for (const e of ev) { const line = fmt(e); if (line) log.push(line); }
  const cast = ev.find((e) => e.t === 'cast') as Extract<E.GameEvent, { t: 'cast' }> | undefined;
  const trig = ev.find((e) => e.t === 'trigger') as Extract<E.GameEvent, { t: 'trigger' }> | undefined;
  if (trig) { toast(`¡${cardName(trig.card)}!`); await sleep(500); }
  if (cast && !cast.fizzle) {
    heroEl(cast.hero)?.classList.add('acting');
    const f = M.fx[cast.card];
    if (f) {
      // objetivo de la carta, o los golpeados si es en área
      const ids = cast.target && cast.target !== cast.hero ? [cast.target]
        : [...new Set(ev.filter((e) => e.t === 'hit' && !e.poison).map((e) => (e as { id: string }).id))];
      playSound(f.sound);
      if (f.shake && !reduced) app.querySelector('.board')?.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-4px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }], { duration: 500, delay: 450, iterations: 2 });
      await Promise.all(ids.map((id) => playSheet(cast.card, id)));
    } else await sleep(350);
  }
  render();
  let k = 0;
  for (const e of ev) {
    const d = (k++) * 90;
    if (e.t === 'hit') float(e.id, `-${e.v}`, e.poison ? 'poison' : 'dmg', d), e.abs && float(e.id, `🛡 -${e.abs}`, 'abs', d + 60);
    else if (e.t === 'heal' && e.v) float(e.id, `+${e.v}`, 'heal', d);
    else if (e.t === 'shield') float(e.id, `🛡 +${e.v}`, 'abs', d);
    else if (e.t === 'miss') float(e.id, '¡Falla!', 'info', d);
    else if (e.t === 'immune') float(e.id, 'Inmune', 'info', d);
    else if (e.t === 'ghost') float(e.id, 'Fantasma', 'info', d);
    else if (e.t === 'cast' && e.fizzle) float(e.hero, 'Se pierde', 'info', d);
    else if (e.t === 'prepare') float(e.hero, 'Preparada', 'info', d);
    else if (e.t === 'trigger') float(e.on, cardName(e.card), 'info', d);
  }
  if (k) await sleep(450);
  if (S!.over) endScreen();
}

// ---------- flujo ----------
function start(team: E.ClassId[], demo = false) {
  const seed = (Math.random() * 2 ** 32) >>> 0; // shortcut: semilla local; en online la elige el servidor
  const r = E.rngFrom(seed), foe = [...E.CLASS_IDS].sort(() => r() - .5).slice(0, 3);
  S = E.newGame(team, foe, seed, { first: demo || r() < .5 ? ME : BOT });
  botRand = E.rngFrom(seed ^ 0x9e3779b9);
  log.length = 0; selected = null; busy = false;
  render();
  if (S.first === BOT) botTurn(); else myTurn(demo);
}
async function myTurn(demo = false) {
  const ev = E.startTurn(S!, ME);
  if (demo) { // prueba de Apocalipsis: la carta en mano y maná lleno
    const mago = S!.sides[ME].heroes.find((h) => h.cls === 'mago')!;
    if (!S!.sides[ME].hand.some((c) => c.card === 'apocalipsis')) S!.sides[ME].hand.unshift({ uid: ++S!.uid, card: 'apocalipsis', owner: mago.id });
    S!.sides[ME].mana = 10;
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
  selected = null; busy = true;
  try { await animate(E.playCard(S!, ME, uid, target)); }
  catch (err) { toast((err as Error).message); render(); }
  busy = false; render();
}
async function endMyTurn() {
  if (busy || S!.turn !== ME || S!.over) return;
  selected = null; busy = true;
  await animate(E.endTurn(S!, ME));
  if (!S!.over) await botTurn();
}

// ---------- pantallas ----------
function selectScreen() {
  S = null;
  app.innerHTML = `<section class="select">
    <h1>Tres Estandartes</h1><p>Elegí tres héroes para tu compañía.</p>
    <div class="picks">${E.CLASS_IDS.map((id) => {
      const c = E.CLASSES[id], race = E.RULES.races[id] ?? c.race;
      return `<button class="pick" data-pick="${id}" aria-pressed="${picked.includes(id)}"><img src="${M.heroes[id].portrait}" alt=""><b>${c.n}</b><small>${E.RACES[race].n} · ${E.SCHOOLS[c.school].n} · ${E.RACES[race].hp} de vida</small></button>`;
    }).join('')}</div>
    <div class="row"><button id="play" class="primary" ${picked.length === 3 ? '' : 'disabled'}>Jugar contra la máquina</button>
    <button id="demo">Probar Apocalipsis</button></div>
    <p class="credits">Gráficos y sonidos de <a href="https://github.com/ao-libre" target="_blank" rel="noopener">Argentum Online Libre</a> (AGPL-3.0).</p>
  </section>`;
}
function endScreen() {
  const win = S!.over!.winner === ME;
  const d = document.createElement('div');
  d.className = 'endscreen';
  d.innerHTML = `<div><h2>${win ? '¡Victoria!' : 'Derrota'}</h2><p>Ronda ${S!.round}</p><button class="primary" data-again>Jugar de nuevo</button></div>`;
  app.append(d);
  d.querySelector('button')!.focus();
}
function heroHTML(h: E.Hero, targets: string[]) {
  const isTarget = targets.includes(h.id), name = E.CLASSES[h.cls].n;
  const chips = Object.entries(h.st).map(([k, v]) => `<span class="chip st-${k}" title="${E.STATUS[k as E.StatusId].d}">${E.STATUS[k as E.StatusId].n}${k === 'poison' ? ' ' + v : ''}</span>`).join('');
  return `<button class="hero ${h.state}${isTarget ? ' target' : ''}" data-id="${h.id}" ${isTarget ? '' : 'tabindex="-1"'} aria-label="${name}${h.side === ME ? '' : ' rival'}: ${h.hp} de ${h.max}">
    ${heroSprite(h)}
    <span class="plate"><b>${name}</b><span class="bar"><i style="width:${h.hp / h.max * 100}%"></i></span>
    <span class="hp">${h.state === 'ghost' ? `Fantasma · ${h.ghost}` : h.state === 'out' ? 'Fuera' : `${h.hp}/${h.max}`}${h.shield ? ` <em>🛡 ${h.shield}</em>` : ''}</span>
    <span class="chips">${chips}</span></span></button>`;
}
function cardHTML(c: E.CardInst) {
  const card = E.cardOf(S!, c.card), h = E.hero(S!, c.owner), cost = E.effCost(S!, c, h);
  const why = busy ? 'Esperá tu turno' : E.whyNot(S!, ME, c);
  const stats = [card.dmg && `<i class="dmg">${card.dmg}</i>`, card.shield && `<i class="sh">${card.shield}</i>`, card.heal && `<i class="heal">${card.heal}</i>`].filter(Boolean).join('');
  return `<button class="card s-${card.school}${selected === c.uid ? ' sel' : ''}${why ? ' off' : ''}" data-uid="${c.uid}" aria-disabled="${!!why}" title="${why ?? ''}">
    <span class="cost${cost < card.cost ? ' cheap' : ''}">${cost}</span><span class="stats">${stats}</span>
    <span class="art">${cardArt(c.card)}</span><b>${card.n}</b><small>${card.prep ? '<em>Preparada.</em> ' : ''}${card.text.replace(/^Preparada\. /, '')}</small>
    <img class="owner" src="${M.heroes[h.cls].portrait}" alt="${E.CLASSES[h.cls].n}"></button>`;
}
function render() {
  if (!S) return;
  const P = S.sides[ME], F = S.sides[BOT];
  const sel = selected != null ? P.hand.find((c) => c.uid === selected) : undefined;
  const targets = sel ? E.targetsFor(S, ME, sel) : [];
  const mine = S.turn === ME && !busy && !S.over;
  app.innerHTML = `<div class="board" style="--bg:url(${M.board.background})">
    <header class="top">
      <span class="round">Ronda <b>${S.round}</b>${S.rules.bleedFrom && S.round >= S.rules.bleedFrom ? ' <em>Sangrado</em>' : ''}</span>
      <span class="turn ${mine ? 'mine' : ''}">${S.over ? 'Fin' : S.turn === ME ? 'Tu turno' : 'Turno del rival'}</span>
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
      <div class="hand">${P.hand.map(cardHTML).join('')}</div>
      <button id="end" class="endturn" ${mine ? '' : 'disabled'}>Terminar turno</button>
    </footer>
    ${sel ? `<p class="hint">Elegí el objetivo de ${cardName(sel.card)} · Esc para cancelar</p>` : ''}
  </div>`;
  const lg = app.querySelector('.log'); if (lg) lg.scrollTop = lg.scrollHeight;
}

// ---------- entrada ----------
app.addEventListener('click', (ev) => {
  const t = ev.target as HTMLElement;
  const pick = t.closest<HTMLElement>('[data-pick]');
  if (pick) {
    const id = pick.dataset.pick as E.ClassId;
    picked = picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < 3 ? [...picked, id] : picked;
    return selectScreen();
  }
  if (t.closest('#play')) return start(picked);
  if (t.closest('#demo')) return start(['mago', 'clerigo', 'guerrero'], true);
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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && selected != null) { selected = null; render(); } });

fetch('/manifest.json').then((r) => r.json()).then((m: Manifest) => { M = m; selectScreen(); });
