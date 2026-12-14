// Partida completa bot contra bot (simulación y pruebas).
import { botPlan } from './bot';
import { endTurn, newGame, other, playCard, rngFrom, startTurn, type CardInst, type GameOptions, type Side, type State } from './engine';
import type { ClassId } from './data';

export function autoplay(A: ClassId[], B: ClassId[], seed: number, opts: GameOptions = {}, botRand = rngFrom(seed ^ 0x5bd1e995), onPlay?: (S: State, side: Side, c: CardInst) => void): State {
  const S = newGame(A, B, seed, opts);
  let side = S.first;
  startTurn(S, side);
  for (let g = 0; g < 200 && !S.over; g++) {
    for (let n = 0; n < 30 && !S.over; n++) {
      const pl = botPlan(S, side, botRand);
      if (!pl) break;
      if (onPlay) onPlay(S, side, S.sides[side].hand.find((c) => c.uid === pl.uid)!);
      playCard(S, side, pl.uid, pl.target);
    }
    if (S.over) break;
    endTurn(S, side);
    if (S.over) break;
    side = other(side);
    startTurn(S, side);
  }
  return S;
}
