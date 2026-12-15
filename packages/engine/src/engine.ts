// ===== MOTOR ===== Puro: sin DOM ni red. Todo el azar sale de S.rng, así la partida se reproduce con semilla + jugadas.
import { CARD, CLASSES, EXTRA_CARDS, PREP_CARDS, RACES, RULES, SCHOOLS, type CardDef, type ClassId, type RaceId, type Rules, type StatusId } from './data';

export type Side = 'p' | 'e';
export type HeroState = 'alive' | 'ghost' | 'out';
export interface Hero {
  id: string; side: Side; cls: ClassId; race: RaceId; hp: number; max: number; spd: number; shield: number;
  st: Partial<Record<StatusId, number>>; state: HeroState; ghost: number; acted: boolean; gnomeUsed: boolean;
}
export interface CardInst { uid: number; card: string; owner: string }
export interface SideState {
  heroes: Hero[]; deck: CardInst[]; hand: CardInst[]; discard: CardInst[];
  /** cartas preparadas, boca abajo para el rival */
  prepared: CardInst[];
  mana: number; turns: number; exhausted: boolean; reviveUsed: boolean;
}
/** abandono: lo pone el servidor del 1 contra 1 cuando un jugador se desconecta y no vuelve */
export interface GameOver { winner: Side; reason: 'wipe' | 'rounds' | 'abandono'; totals?: [number, number] }
export interface State {
  round: number; turn: Side | null; over: GameOver | null; uid: number;
  rng: number; first: Side; rules: Rules; sides: Record<Side, SideState>;
}
export type GameEvent =
  | { t: 'turn'; side: Side; round: number }
  | { t: 'noMana'; side: Side }
  | { t: 'discard'; side: Side; card: string }
  | { t: 'cast'; side: Side; hero: string; card: string; target: string | null; fizzle?: 1; crit?: 1 }
  | { t: 'prepare'; side: Side; hero: string; uid: number }
  | { t: 'trigger'; side: Side; card: string; on: string }
  | { t: 'hit'; id: string; v: number; abs: number; adv: number; poison?: 1; bleed?: 1; block?: 1 }
  | { t: 'status'; id: string; k: StatusId }
  | { t: 'immune'; id: string; k: StatusId }
  | { t: 'shield'; id: string; v: number }
  | { t: 'heal'; id: string; v: number }
  | { t: 'miss'; id: string }
  | { t: 'exhaust'; side: Side }
  | { t: 'ghost'; id: string }
  /** el Fantasma pierde vidas: left = las que le quedan */
  | { t: 'soul'; id: string; v: number; left: number }
  | { t: 'revive'; id: string; hp: number }
  | { t: 'out'; id: string }
  | ({ t: 'end' } & GameOver);

// mulberry32 con el estado guardado en S (serializable), mismo resultado que el prototipo
export function random(S: { rng: number }): number {
  S.rng = (S.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rngFrom = (seed: number) => { const s = { rng: seed >>> 0 }; return () => random(s); };
function shuffle<T>(arr: T[], S: State): T[] {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(random(S) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

// Carta con los retoques de balance (rules.cardMods) aplicados. Cache por objeto de reglas.
const modded = new WeakMap<Rules, Record<string, CardDef>>();
export function cardOf(S: State, id: string): CardDef {
  const mods = S.rules.cardMods;
  if (!mods[id]) return CARD[id];
  let t = modded.get(S.rules);
  if (!t) modded.set(S.rules, t = {});
  return t[id] ??= { ...CARD[id], ...mods[id], fx: { ...CARD[id].fx, ...mods[id].fx } };
}
export function classCards(rules: Rules, cls: ClassId): string[] {
  return [...CLASSES[cls].cards, ...(rules.extraCards ? EXTRA_CARDS[cls] ?? [] : []), ...(rules.prepCards ? PREP_CARDS[cls] ?? [] : [])];
}

export interface GameOptions { rules?: Partial<Rules>; first?: Side }
export function newGame(pTeam: ClassId[], eTeam: ClassId[], seed: number, opts: GameOptions = {}): State {
  const rules: Rules = { ...RULES, ...opts.rules };
  const S: State = { round: 0, turn: null, over: null, uid: 0, rng: seed >>> 0, first: opts.first ?? 'p', rules, sides: {} as State['sides'] };
  for (const [side, team] of [['p', pTeam], ['e', eTeam]] as const) {
    const heroes: Hero[] = team.map((cls, i) => {
      const race = rules.races[cls] ?? CLASSES[cls].race, r = RACES[race];
      return { id: side + i, side, cls, race, hp: r.hp, max: r.hp, spd: r.spd, shield: 0, st: {}, state: 'alive', ghost: 0, acted: false, gnomeUsed: false };
    });
    const deck: CardInst[] = [];
    heroes.forEach((h) => classCards(rules, h.cls).forEach((c) => { deck.push({ uid: ++S.uid, card: c, owner: h.id }); deck.push({ uid: ++S.uid, card: c, owner: h.id }); }));
    S.sides[side] = { heroes, deck: shuffle(deck, S), hand: [], discard: [], prepared: [], mana: 0, turns: 0, exhausted: false, reviveUsed: false };
  }
  return S;
}
export const other = (s: Side): Side => (s === 'p' ? 'e' : 'p');
export const hero = (S: State, id: string): Hero => S.sides[id[0] as Side].heroes.find((h) => h.id === id)!;
export const alive = (S: State, side: Side) => S.sides[side].heroes.filter((h) => h.state === 'alive');
/** a quién le pueden pegar: con lastStand, también a los Fantasmas */
const hittable = (S: State, side: Side) => S.sides[side].heroes.filter((h) => h.state === 'alive' || (S.rules.lastStand && h.state === 'ghost'));

function draw(S: State, side: Side, n: number, ev: GameEvent[]) {
  const P = S.sides[side];
  for (let i = 0; i < n; i++) {
    if (!P.deck.length) { if (!P.discard.length) break; P.deck = shuffle(P.discard, S); P.discard = []; }
    const c = P.deck.pop()!;
    if (P.hand.length >= S.rules.maxHand) { P.discard.push(c); ev.push({ t: 'discard', side, card: c.card }); continue; }
    P.hand.push(c);
  }
}

export function startTurn(S: State, side: Side): GameEvent[] {
  const ev: GameEvent[] = [], P = S.sides[side], R = S.rules;
  S.turn = side; if (side === S.first) S.round++;
  P.turns++;
  ev.push({ t: 'turn', side, round: S.round });
  const opening = side === S.first ? R.firstMana : R.startMana;
  const gain = P.turns === 1 ? opening : (P.exhausted ? 0 : R.manaPerTurn);
  if (P.exhausted) ev.push({ t: 'noMana', side });
  P.exhausted = false;
  P.mana = Math.min(R.maxMana, P.mana + gain);
  for (const h of P.heroes) { h.shield = 0; delete h.st.taunt; h.acted = false; }
  // final de partida: sangrado creciente desde bleedFrom
  if (R.bleedFrom && S.round >= R.bleedFrom) {
    const v0 = R.bleedBase + R.bleedStep * (S.round - R.bleedFrom);
    for (const h of alive(S, side)) {
      const v = Math.min(v0, h.hp); h.hp -= v;
      ev.push({ t: 'hit', id: h.id, v, abs: 0, adv: 0, bleed: 1 });
      if (h.hp <= 0) fall(S, h, ev, 0, true);
    }
    check(S, ev);
    if (S.over) return ev;
  }
  draw(S, side, P.turns === 1 ? (side === S.first ? R.firstHand : R.firstDraw) : R.draw, ev);
  return ev;
}

export function effCost(S: State, c: CardInst, h: Hero): number {
  const card = cardOf(S, c.card); let k = card.cost;
  if (h.race === 'gnomo' && card.school === 'arcana' && !h.gnomeUsed) k = Math.max(0, k - 1);
  return k;
}
function enemyTargets(S: State, side: Side): Hero[] {
  const foes = hittable(S, other(side));
  const t = foes.filter((h) => h.st.taunt); if (t.length) return t;
  const vis = foes.filter((h) => !h.st.invis); return vis.length ? vis : foes;
}
export const needsTarget = (card: CardDef) => card.target === 'enemy' || card.target === 'ally' || card.target === 'allyGhost';
export function targetsFor(S: State, side: Side, c: CardInst): string[] {
  const card = cardOf(S, c.card), h = hero(S, c.owner);
  switch (card.target) {
    case 'enemy': return enemyTargets(S, side).map((x) => x.id);
    case 'ally': return alive(S, side).map((x) => x.id);
    case 'allyGhost': return S.sides[side].heroes.filter((x) => x.state === 'ghost').map((x) => x.id);
    case 'self': return [h.id];
    default: return [];
  }
}
/** null si se puede jugar; si no, el motivo para mostrar. */
export function whyNot(S: State, side: Side, c: CardInst): string | null {
  const P = S.sides[side], card = cardOf(S, c.card), h = hero(S, c.owner);
  if (S.over) return 'La partida terminó';
  if (S.turn !== side) return 'No es tu turno';
  if (h.state === 'out') return 'El héroe cayó';
  if (h.state === 'ghost' && card.cost > 0 && !S.rules.lastStand) return 'Un Fantasma solo juega cartas de costo 0';
  if (card.id === 'resucitar' && P.reviveUsed) return 'Resucitar ya se usó en esta partida';
  if (effCost(S, c, h) > P.mana) return 'Falta maná';
  if (card.melee && h.st.root) return 'Inmovilizado: no puede usar cuerpo a cuerpo';
  if (card.prep && P.prepared.some((x) => x.card === card.id)) return 'Ya tenés esa carta preparada';
  if (card.prep && P.prepared.length >= S.rules.maxPrepared) return `Máximo ${S.rules.maxPrepared} cartas preparadas`;
  if (needsTarget(card) && !targetsFor(S, side, c).length) return card.target === 'allyGhost' ? 'No hay aliados Fantasma' : 'No hay objetivo válido';
  return null;
}

function setSt(h: Hero, k: StatusId, v: number, ev: GameEvent[]) {
  if (k === 'root' && h.race === 'enano') { ev.push({ t: 'immune', id: h.id, k }); return; }
  h.st[k] = v; ev.push({ t: 'status', id: h.id, k });
}
function gainShield(h: Hero, v: number, ev: GameEvent[]) {
  if (!v) return;
  if (h.race === 'humano') v = Math.round(v * 1.1);
  h.shield += v; ev.push({ t: 'shield', id: h.id, v });
}
function heal(h: Hero, v: number, ev: GameEvent[]) {
  if (h.race === 'elfo') v = Math.round(v * 1.1);
  if (h.st.wound) v = Math.round(v * .5);
  const a = Math.min(v, h.max - h.hp); h.hp += a; ev.push({ t: 'heal', id: h.id, v: a }); return a;
}
/** Saca la primera carta preparada del lado con ese disparador. */
function takePrepared(S: State, side: Side, on: CardDef['prep']): CardInst | null {
  const P = S.sides[side], i = P.prepared.findIndex((c) => cardOf(S, c.card).prep === on);
  if (i < 0) return null;
  const [c] = P.prepared.splice(i, 1); P.discard.push(c); return c;
}
/** El héroe llegó a 0: Último aliento lo deja en 1; si no, queda Fantasma (o sale, con lastStand, si fue veneno/sangrado o el golpe sobró mucho). */
function fall(S: State, h: Hero, ev: GameEvent[], excess = 0, dot = false) {
  const saved = takePrepared(S, h.side, 'allyDying');
  if (saved) { h.hp = 1; ev.push({ t: 'trigger', side: h.side, card: saved.card, on: h.id }); return; }
  h.hp = 0; h.shield = 0; h.st = {};
  if (S.rules.lastStand && (dot || excess > h.max * S.rules.lastStandCut)) return goOut(S, h, ev);
  h.state = 'ghost'; h.ghost = S.rules.lastStand ? CLASSES[h.cls].souls : S.rules.ghostTurns;
  ev.push({ t: 'ghost', id: h.id });
}
function goOut(S: State, h: Hero, ev: GameEvent[]) {
  const P = S.sides[h.side], keep = (c: CardInst) => c.owner !== h.id;
  h.state = 'out'; h.ghost = 0; ev.push({ t: 'out', id: h.id });
  P.hand = P.hand.filter(keep); P.deck = P.deck.filter(keep); P.discard = P.discard.filter(keep); P.prepared = P.prepared.filter(keep);
}
/** El Fantasma pierde vidas; en 0 sale. */
function loseSouls(S: State, h: Hero, v: number, ev: GameEvent[]) {
  if (h.state !== 'ghost') return;
  h.ghost = Math.max(0, h.ghost - v); ev.push({ t: 'soul', id: h.id, v, left: h.ghost });
  if (!h.ghost) goOut(S, h, ev);
}
/** Orden del cálculo: escuela, raza, Furia, bono de la carta, Vulnerable/Bendecido, redondeo, escudo. */
function damage(S: State, src: Hero, tgt: Hero, card: CardDef, base: number, opts: { pierce?: number; bonus?: number; crit?: boolean }, ev: GameEvent[]) {
  if (tgt.state === 'ghost' && S.rules.lastStand) { loseSouls(S, tgt, 2, ev); return 0; }
  if (tgt.state !== 'alive') return 0;
  let m = 1, adv = 0; const a = card.school, d = CLASSES[tgt.cls].school;
  if (SCHOOLS[a].beats === d) { m *= 1.15; adv = 1; } else if (SCHOOLS[d].beats === a) { m *= .85; adv = -1; }
  if (src.race === 'elfoOscuro' && a === 'sombra') m *= 1.1;
  if (src.race === 'orco' && a === 'acero') m *= 1.1;
  if (src.st.rally) m *= 1 + src.st.rally;
  if (opts.bonus) m *= 1 + opts.bonus;
  if (S.rules.crits) m *= CLASSES[src.cls].force;
  if (opts.crit) m *= S.rules.critMult;
  // el escudo frena golpes cuerpo a cuerpo; se tira solo si la clase lo lleva, para no tocar el azar de las demás
  const block = S.rules.blocks && !!card.melee && CLASSES[tgt.cls].block > 0 && random(S) < CLASSES[tgt.cls].block;
  if (block) m *= 1 - S.rules.blockCut;
  if (tgt.st.vuln) { m *= 1.2; delete tgt.st.vuln; }
  if (tgt.st.bless) { m *= .8; delete tgt.st.bless; }
  let dmg = Math.round(base * m);
  const usable = Math.floor(tgt.shield * (1 - (opts.pierce || 0)));
  const abs = Math.min(usable, dmg); tgt.shield -= abs; dmg -= abs;
  const excess = dmg - tgt.hp;
  dmg = Math.min(dmg, tgt.hp); tgt.hp -= dmg;
  ev.push({ t: 'hit', id: tgt.id, v: dmg, abs, adv, ...(block ? { block: 1 as const } : {}) });
  if (tgt.hp <= 0) fall(S, tgt, ev, excess);
  return dmg;
}

/** Juega una carta. Lanza Error si la jugada no es válida (whyNot u objetivo). */
export function playCard(S: State, side: Side, uid: number, targetId?: string | null): GameEvent[] {
  const P = S.sides[side], c = P.hand.find((x) => x.uid === uid);
  if (!c) throw new Error('carta inexistente');
  const why = whyNot(S, side, c); if (why) throw new Error(why);
  const card = cardOf(S, c.card), h = hero(S, c.owner), ev: GameEvent[] = [];
  let tg: Hero | null = null;
  if (needsTarget(card)) {
    if (!targetId || !targetsFor(S, side, c).includes(targetId)) throw new Error('objetivo inválido');
    tg = hero(S, targetId);
  } else if (card.target === 'self') tg = h;
  const cost = effCost(S, c, h);
  if (cost < card.cost) h.gnomeUsed = true;
  P.mana -= cost; P.hand = P.hand.filter((x) => x !== c); P.discard.push(c);
  h.acted = true;
  // cada carta que juega un Fantasma le cuesta una vida; si era la última, la carta igual se resuelve
  if (S.rules.lastStand && h.state === 'ghost') loseSouls(S, h, 1, ev);
  // veneno al actuar
  if (h.st.poison && h.state === 'alive') {
    const v = Math.min(h.hp, h.st.poison * S.rules.poisonPerStack); h.hp -= v;
    ev.push({ t: 'hit', id: h.id, v, abs: 0, adv: 0, poison: 1 });
    if (h.hp <= 0) { fall(S, h, ev, 0, true); if (h.state !== 'alive') { ev.unshift({ t: 'cast', side, hero: h.id, card: card.id, target: null, fizzle: 1 }); check(S, ev); return ev; } }
  }
  if (h.st.para) {
    delete h.st.para;
    ev.unshift({ t: 'cast', side, hero: h.id, card: card.id, target: tg && tg.id, fizzle: 1 });
    ev.push({ t: 'status', id: h.id, k: 'para' });
    return ev;
  }
  // cartas preparadas del rival
  const foe = other(side);
  if (card.school === 'arcana') {
    const counter = takePrepared(S, foe, 'enemyArcana');
    if (counter) {
      ev.push({ t: 'trigger', side: foe, card: counter.card, on: h.id });
      ev.push({ t: 'cast', side, hero: h.id, card: card.id, target: tg && tg.id, fizzle: 1 });
      return ev;
    }
  }
  if (card.melee) {
    const trap = takePrepared(S, foe, 'enemyMelee');
    if (trap) {
      const tc = cardOf(S, trap.card);
      ev.push({ t: 'trigger', side: foe, card: trap.card, on: h.id });
      damage(S, hero(S, trap.owner), h, tc, tc.fx.thorns!, {}, ev);
      if (h.state !== 'alive') { ev.push({ t: 'cast', side, hero: h.id, card: card.id, target: tg && tg.id, fizzle: 1 }); check(S, ev); return ev; }
      if (tc.fx.root) setSt(h, 'root', 1, ev);
    }
  }
  if (card.prep) {
    P.discard.pop(); P.prepared.push(c);
    ev.push({ t: 'prepare', side, hero: h.id, uid: c.uid });
    return ev;
  }
  // un solo tiro por carta; solo con crits, para no tocar el azar de las reglas viejas
  const crit = S.rules.crits && !!(card.dmg || card.heal) && random(S) < CLASSES[h.cls].crit;
  ev.push({ t: 'cast', side, hero: h.id, card: card.id, target: tg && tg.id, ...(crit ? { crit: 1 as const } : {}) });
  const fx = card.fx;
  const foes = card.target === 'enemies' ? hittable(S, foe) : (card.target === 'enemy' ? [tg!] : []);
  // a un Fantasma cualquier ataque solo le saca 2 vidas
  if (S.rules.lastStand && !card.dmg) for (const f of foes) if (f.state === 'ghost') loseSouls(S, f, 2, ev);
  if (card.dmg) {
    if (h.st.invis) { delete h.st.invis; ev.push({ t: 'status', id: h.id, k: 'invis' }); }
    for (const f of foes) {
      let bonus = 0;
      if (fx.bonusActed && f.acted) bonus = fx.bonusActed;
      if (fx.bonusCC && (f.st.para || f.st.root)) bonus = fx.bonusCC;
      const hadShield = f.shield > 0;
      damage(S, h, f, card, card.dmg, { pierce: fx.pierce, bonus, crit }, ev);
      if (f.state !== 'alive') continue;
      if (fx.paraIfNoShield && !hadShield) setSt(f, 'para', 1, ev);
      if (fx.poison) { f.st.poison = (f.st.poison || 0) + fx.poison; ev.push({ t: 'status', id: f.id, k: 'poison' }); }
      if (fx.vuln) setSt(f, 'vuln', 1, ev);
      if (fx.root) setSt(f, 'root', 1, ev);
      if (fx.wound || (crit && card.melee && S.rules.critWound)) setSt(f, 'wound', 1, ev);
    }
    if (h.st.rally) { delete h.st.rally; ev.push({ t: 'status', id: h.id, k: 'rally' }); }
  }
  if (fx.paralyze && tg && tg.state === 'alive') {
    if (fx.failIfFaster && tg.spd > h.spd) ev.push({ t: 'miss', id: tg.id });
    else setSt(tg, 'para', 1, ev);
  }
  if (card.shield) gainShield(h, card.shield, ev);
  if (card.heal && tg) { let v = card.heal; if (fx.lowBonus && tg.hp < tg.max / 2) v += fx.lowBonus; heal(tg, crit ? Math.round(v * S.rules.critMult) : v, ev); }
  if (fx.cleansePoison && tg) { const n = tg.st.poison || 0; delete tg.st.poison; ev.push({ t: 'status', id: tg.id, k: 'poison' }); if (n) heal(tg, n * fx.cleansePoison, ev); }
  if (fx.cleanseCC && tg) { delete tg.st.para; delete tg.st.root; ev.push({ t: 'status', id: tg.id, k: 'para' }); }
  if (fx.bless && tg) setSt(tg, 'bless', 1, ev);
  if (fx.invis) setSt(h, 'invis', 1, ev);
  if (fx.taunt) setSt(h, 'taunt', 1, ev);
  if (fx.rally) for (const a of alive(S, side)) setSt(a, 'rally', fx.rally, ev);
  if (fx.healLowest) { const a = alive(S, side).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; if (a) heal(a, fx.healLowest, ev); }
  if (fx.exhaust) { P.exhausted = true; ev.push({ t: 'exhaust', side }); }
  if (fx.revive && tg) {
    tg.state = 'alive'; tg.ghost = 0; tg.hp = Math.round(tg.max * fx.revive); P.reviveUsed = true;
    ev.push({ t: 'revive', id: tg.id, hp: tg.hp });
  }
  check(S, ev);
  return ev;
}

function check(S: State, ev: GameEvent[]) {
  if (S.over) return;
  for (const s of ['p', 'e'] as const) if (!hittable(S, s).length) { S.over = { winner: other(s), reason: 'wipe' }; ev.push({ t: 'end', ...S.over }); return; }
}

export function endTurn(S: State, side: Side): GameEvent[] {
  const ev: GameEvent[] = [], P = S.sides[side];
  if (S.over) return ev;
  for (const h of P.heroes) {
    if (h.state === 'alive') {
      if (h.st.poison) { h.st.poison--; if (!h.st.poison) delete h.st.poison; ev.push({ t: 'status', id: h.id, k: 'poison' }); }
      if (h.st.root) { delete h.st.root; ev.push({ t: 'status', id: h.id, k: 'root' }); }
      // la parálisis dura hasta que el héroe juega una carta o termina su turno
      if (h.st.para) { delete h.st.para; ev.push({ t: 'status', id: h.id, k: 'para' }); }
      if (h.st.wound) { delete h.st.wound; ev.push({ t: 'status', id: h.id, k: 'wound' }); }
    } else if (h.state === 'ghost') {
      if (S.rules.lastStand) { if (!h.acted) loseSouls(S, h, 1, ev); }
      else if (--h.ghost <= 0) goOut(S, h, ev);
    }
  }
  check(S, ev);
  // sin sangrado, en la ronda tope gana quien tiene más vida total
  if (!S.over && !S.rules.bleedFrom && side !== S.first && S.round >= S.rules.maxRounds) {
    const tot = (s: Side) => S.sides[s].heroes.reduce((a, h) => a + h.hp, 0), a = tot('p'), b = tot('e');
    S.over = { winner: a >= b ? 'p' : 'e', reason: 'rounds', totals: [a, b] };
    ev.push({ t: 'end', ...S.over });
  }
  return ev;
}
