// La mesa en texto: para que un agente (o una persona) juegue desde la terminal. La partida vive en un archivo JSON.
//   npm run -s mesa -- nueva --yo mago,clerigo,guerrero --rival asesino,druida,paladin [--semilla 7] [--empieza p|e] [--bot e|no] --archivo partida.json
//   npm run -s mesa -- ver   --archivo partida.json [--lado p]
//   npm run -s mesa -- jugar 2 e1 --archivo partida.json [--lado p]     carta 2 de tu mano sobre el héroe e1 (sin objetivo si no hace falta)
//   npm run -s mesa -- fin   --archivo partida.json [--lado p]          termina el turno; si el rival es el bot, juega el suyo
// Las jugadas son { lado, uid, objetivo } y { lado, fin }: el mismo formato que va a usar el servidor.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { botPlan, CARD, cardOf, CLASS_IDS, CLASSES, effCost, endTurn, hero, newGame, other, playCard, random, RACES, RULES, SCHOOLS, startTurn,
  STATUS, targetsFor, whyNot, type CardInst, type ClassId, type GameEvent, type Hero, type Side, type State } from '@te/engine';

interface Saved { S: State; bot: Side | null; botRng: number; log: string[] }
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  archivo: { type: 'string', default: 'partida.json' }, lado: { type: 'string', default: 'p' }, yo: { type: 'string' }, rival: { type: 'string' },
  semilla: { type: 'string' }, empieza: { type: 'string', default: 'p' }, bot: { type: 'string', default: 'e' },
} });
const [cmd, ...args] = positionals;
const file = values.archivo!, me = values.lado as Side;

const name = (S: State, id: string) => { const h = hero(S, id); return `${CLASSES[h.cls].n}${h.side === me ? '' : ' rival'} (${id})`; };
const cardName = (id: string) => CARD[id]?.n ?? id;
const team = (s: string | undefined, def: ClassId[]) => {
  const t = s ? s.split(',') as ClassId[] : def;
  if (t.length !== 3 || t.some((c) => !CLASS_IDS.includes(c))) throw new Error(`equipo inválido: ${s}. Clases: ${CLASS_IDS.join(', ')}`);
  return t;
};

// ---------- eventos en castellano ----------
function line(S: State, e: GameEvent): string | null {
  switch (e.t) {
    case 'turn': return `— Ronda ${e.round}: turno ${e.side === me ? 'de tu equipo' : 'del rival'}.`;
    case 'noMana': return `${e.side === me ? 'Estás' : 'El rival está'} Agotado: no gana maná este turno.`;
    case 'discard': return `Mano llena: la carta robada (${cardName(e.card)}) se descarta.`;
    case 'cast': return `${name(S, e.hero)} juega ${cardName(e.card)}${e.target && e.target !== e.hero ? ' sobre ' + name(S, e.target) : ''}${e.fizzle ? ' y se pierde sin efecto (Parálisis, Contrahechizo, o cayó antes de lanzarla)' : ''}.${e.crit ? ' ¡Crítico!' : ''}`;
    case 'prepare': return `${name(S, e.hero)} prepara una carta boca abajo.`;
    case 'trigger': return `Se dispara ${cardName(e.card)} sobre ${name(S, e.on)}.`;
    case 'hit': return e.poison ? `${name(S, e.id)} pierde ${e.v} por Veneno.` : e.bleed ? `${name(S, e.id)} pierde ${e.v} por el sangrado.`
      : `${name(S, e.id)} recibe ${e.v} de daño${e.abs ? `; el escudo frena ${e.abs}` : ''}${e.block ? '; bloquea con el escudo y frena la mitad' : ''}${e.adv > 0 ? ' (ventaja de escuela, +15 %)' : e.adv < 0 ? ' (desventaja de escuela, −15 %)' : ''}.`;
    case 'status': { const h = hero(S, e.id), v = h.st[e.k]; return v ? `${name(S, e.id)} queda ${STATUS[e.k].n}${e.k === 'poison' ? ` (${v} pilas)` : ''}.` : null; }
    case 'immune': return `${name(S, e.id)} es inmune a ${STATUS[e.k].n}.`;
    case 'shield': return `${name(S, e.id)} gana ${e.v} de escudo.`;
    case 'heal': return e.v ? `${name(S, e.id)} se cura ${e.v}.` : null;
    case 'miss': return `Falla sobre ${name(S, e.id)}.`;
    case 'exhaust': return `${e.side === me ? 'Quedás' : 'El rival queda'} Agotado: no gana maná el próximo turno.`;
    case 'ghost': return `${name(S, e.id)} cae y queda Fantasma.`;
    case 'soul': return `${name(S, e.id)} pierde ${e.v} ${e.v === 1 ? 'vida' : 'vidas'} de Fantasma (le quedan ${e.left}).`;
    case 'revive': return `${name(S, e.id)} vuelve con ${e.hp} de vida.`;
    case 'out': return `${name(S, e.id)} queda fuera de la partida.`;
    case 'end': return `FIN: gana ${e.winner === me ? 'tu equipo' : 'el rival'}.`;
  }
}

// ---------- la mesa ----------
function heroLine(S: State, h: Hero) {
  const c = CLASSES[h.cls], bar = '█'.repeat(Math.round(h.hp / h.max * 10)).padEnd(10, '·');
  const st = Object.entries(h.st).map(([k, v]) => `${STATUS[k as keyof typeof STATUS].n}${k === 'poison' ? ` ${v}` : ''}`);
  const state = h.state === 'ghost' ? `FANTASMA ${h.ghost} ${h.ghost === 1 ? 'vida' : 'vidas'}` : h.state === 'out' ? 'FUERA' : `${bar} ${h.hp}/${h.max}`;
  const extra = h.state === 'out' ? '' : [h.shield ? `escudo ${h.shield}` : '', ...st, h.acted ? 'jugó en su último turno' : ''].filter(Boolean).join(' · ');
  const odds = `crít ${Math.round(c.crit * 100)} %${c.block ? ` · bloquea ${Math.round(c.block * 100)} %` : ''}`;
  return `  ${h.id}  ${c.n.padEnd(9)} ${RACES[h.race].n.padEnd(11)} ${SCHOOLS[c.school].n.padEnd(6)} vel ${h.spd} · ${odds.padEnd(24)} ${state}${extra ? '  [' + extra + ']' : ''}`;
}
function cardLine(S: State, side: Side, c: CardInst, i: number) {
  const d = cardOf(S, c.card), h = hero(S, c.owner), cost = effCost(S, c, h), why = S.turn === side ? whyNot(S, side, c) : null;
  const nums = [d.dmg && `daño ${d.dmg}`, d.heal && `cura ${d.heal}`, d.shield && `escudo ${h.race === 'humano' ? `${Math.round(d.shield * 1.1)} para ${h.id} (humano +10 %)` : `${d.shield} para ${h.id}`}`].filter(Boolean).join(', ');
  const tg = ['enemy', 'ally', 'allyGhost'].includes(d.target) && !why ? ` → objetivos: ${targetsFor(S, side, c).join(', ')}` : '';
  const kind = d.prep ? 'preparada' : d.melee ? 'cuerpo a cuerpo' : SCHOOLS[d.school].n;
  return `  ${String(i + 1).padStart(2)}. ${d.n} · costo ${cost}${cost !== d.cost ? ` (base ${d.cost})` : ''} · ${CLASSES[h.cls].n} ${h.id} · ${kind}${nums ? ' · ' + nums : ''}\n      ${d.text}${why ? `  ✗ ${why}` : tg}`;
}
function table(S: State, side: Side) {
  const P = S.sides[side], F = S.sides[other(side)], R = S.rules;
  const bleed = R.bleedFrom ? (S.round >= R.bleedFrom ? `sangrado: ${R.bleedBase + R.bleedStep * (S.round - R.bleedFrom)} por héroe al empezar cada turno` : `el sangrado empieza en la ronda ${R.bleedFrom}`) : '';
  return [
    `Ronda ${S.round} · ${S.over ? 'PARTIDA TERMINADA' : S.turn === side ? 'TU TURNO' : 'turno del rival'} · ${bleed}`,
    `Rival (${other(side)}): ${F.hand.length} cartas en mano · ${F.deck.length} en mazo · ${F.prepared.length} preparadas boca abajo · maná ${F.mana}`,
    ...F.heroes.map((h) => heroLine(S, h)),
    `Tu equipo (${side}):`,
    ...P.heroes.map((h) => heroLine(S, h)),
    `Maná ${P.mana}/${R.maxMana} (+${R.manaPerTurn} por turno) · mazo ${P.deck.length} · descarte ${P.discard.length}${P.prepared.length ? ` · preparadas: ${P.prepared.map((c) => cardName(c.card)).join(', ')}` : ''}${P.reviveUsed ? ' · ya usaste Resucitar' : ''}`,
    `Mano:`, ...P.hand.map((c, i) => cardLine(S, side, c, i)),
  ].join('\n');
}

// ---------- jugadas ----------
const load = (): Saved => { if (!existsSync(file)) throw new Error(`no hay partida en ${file}: empezá con "nueva"`); return JSON.parse(readFileSync(file, 'utf8')); };
const save = (g: Saved) => writeFileSync(file, JSON.stringify(g));
function out(g: Saved, ev: GameEvent[]) { const ls = ev.map((e) => line(g.S, e)).filter(Boolean) as string[]; g.log.push(...ls); if (ls.length) console.log(ls.join('\n') + '\n'); }
function botTurn(g: Saved) {
  const S = g.S, side = g.bot!, rand = () => random({ get rng() { return g.botRng; }, set rng(v) { g.botRng = v; } });
  out(g, startTurn(S, side));
  for (let k = 0; k < 30 && !S.over; k++) { const pl = botPlan(S, side, rand); if (!pl) break; out(g, playCard(S, side, pl.uid, pl.target)); }
  if (!S.over) out(g, endTurn(S, side));
  if (!S.over) out(g, startTurn(S, other(side)));
}

try {
  if (cmd === 'nueva') {
    const seed = Number(values.semilla ?? Math.floor(Math.random() * 1e9));
    const S = newGame(team(values.yo, ['mago', 'clerigo', 'guerrero']), team(values.rival, ['asesino', 'druida', 'paladin']), seed, { rules: RULES, first: values.empieza as Side });
    const g: Saved = { S, bot: values.bot === 'no' ? null : values.bot as Side, botRng: seed ^ 0x5bd1e995, log: [] };
    console.log(`Partida nueva (semilla ${seed}) en ${file}. Ventaja de escuela: Arcana le gana a Acero, Acero a Sombra, Sombra a Arcana (+15 % de daño; al revés, −15 %); Fe es neutra.\nCrítico: ×1,5 al daño o la curación; el cuerpo a cuerpo además deja Herido. Bloqueo: frena la mitad de un golpe cuerpo a cuerpo.\nEscudo: frena daño y se va al empezar el turno de su dueño. El maná que no gastás queda para el turno siguiente.\nEstados: ${Object.values(STATUS).map((s) => `${s.n}: ${s.d}`).join(' · ')}\n`);
    if (g.bot === S.first) botTurn(g); else out(g, startTurn(S, S.first));
    save(g);
  } else if (cmd === 'jugar') {
    const g = load(), S = g.S, i = Number(args[0]) - 1, c = S.sides[me].hand[i];
    if (!c) throw new Error(`no tenés carta ${args[0]}: la mano va de 1 a ${S.sides[me].hand.length}`);
    const d = cardOf(S, c.card);
    if (['enemy', 'ally', 'allyGhost'].includes(d.target) && !args[1] && !whyNot(S, me, c)) throw new Error(`${d.n} pide objetivo: ${targetsFor(S, me, c).join(', ')}`);
    out(g, playCard(S, me, c.uid, args[1] ?? null));
    save(g);
  } else if (cmd === 'fin') {
    const g = load(), S = g.S;
    if (S.turn !== me) throw new Error('No es tu turno');
    out(g, endTurn(S, me));
    if (!S.over) { if (g.bot === other(me)) botTurn(g); else out(g, startTurn(S, other(me))); }
    save(g);
  } else if (cmd !== 'ver') throw new Error('comandos: nueva, ver, jugar <n> [objetivo], fin');
  const g = load();
  console.log(table(g.S, me));
} catch (e) {
  console.log(`ERROR: ${(e as Error).message}`);
  process.exitCode = 1;
}
