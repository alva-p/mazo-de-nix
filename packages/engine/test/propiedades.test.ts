// Propiedades sobre muchas partidas: un jugador al azar (prueba jugadas raras) y el bot.
import { describe, expect, it } from 'vitest';
import { autoplay, CLASS_IDS, endTurn, newGame, other, playCard, rngFrom, startTurn, targetsFor, whyNot, CARD, type ClassId, type State } from '../src';

function invariantes(S: State) {
  for (const P of Object.values(S.sides)) {
    expect(P.mana).toBeGreaterThanOrEqual(0);
    expect(P.mana).toBeLessThanOrEqual(S.rules.maxMana);
    expect(P.hand.length).toBeLessThanOrEqual(S.rules.maxHand);
    for (const x of P.heroes) {
      expect(x.hp).toBeGreaterThanOrEqual(0);
      expect(x.hp).toBeLessThanOrEqual(x.max);
      expect(x.shield).toBeGreaterThanOrEqual(0);
      if (x.state !== 'alive') expect(x.hp).toBe(0);
    }
  }
}
const equipo = (r: () => number): ClassId[] => [...CLASS_IDS].sort(() => r() - .5).slice(0, 3);

function partidaAlAzar(seed: number) {
  const r = rngFrom(seed * 31 + 7);
  const S = newGame(equipo(r), equipo(r), seed, { first: r() < .5 ? 'p' : 'e' });
  let side = S.first, acciones = 0;
  startTurn(S, side);
  while (!S.over && acciones < 5000) {
    const jugadas = S.sides[side].hand.filter((c) => !whyNot(S, side, c));
    if (jugadas.length && r() < .8) {
      const c = jugadas[Math.floor(r() * jugadas.length)];
      const ts = ['enemy', 'ally', 'allyGhost'].includes(CARD[c.card].target) ? targetsFor(S, side, c) : [null];
      playCard(S, side, c.uid, ts[Math.floor(r() * ts.length)]);
    } else { endTurn(S, side); if (!S.over) { side = other(side); startTurn(S, side); } }
    acciones++;
    invariantes(S);
  }
  return S;
}

describe('propiedades', () => {
  it('200 partidas al azar: vida en [0, máx], maná en [0, 10], y siempre terminan', () => {
    for (let seed = 1; seed <= 200; seed++) expect(partidaAlAzar(seed).over).not.toBeNull();
  }, 30000);
  it('bot contra bot: siempre termina; el sangrado la corta antes de la ronda 40', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const S = autoplay(['mago', 'druida', 'paladin'], ['asesino', 'clerigo', 'guerrero'], seed);
      expect(S.over).not.toBeNull();
      expect(S.round).toBeLessThanOrEqual(40);
    }
  });
  it('misma semilla, misma partida', () => {
    const a = autoplay(['mago', 'druida', 'paladin'], ['asesino', 'clerigo', 'guerrero'], 42);
    const b = autoplay(['mago', 'druida', 'paladin'], ['asesino', 'clerigo', 'guerrero'], 42);
    expect(a).toEqual(b);
  });
  it('el estado se puede guardar como JSON y seguir igual (reconexión, servidor)', () => {
    const S = newGame(['mago', 'druida', 'paladin'], ['asesino', 'clerigo', 'guerrero'], 5);
    startTurn(S, 'p'); endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e');
    const copia: State = JSON.parse(JSON.stringify(S));
    startTurn(S, 'p'); startTurn(copia, 'p');
    expect(copia).toEqual(S);
  });
});
