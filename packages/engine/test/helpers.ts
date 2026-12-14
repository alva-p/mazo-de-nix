import { newGame, playCard, startTurn, whyNot, hero, type ClassId, type Side, type State } from '../src';

// p0 Mago (Gnomo 300), p1 Clérigo (Humano 380), p2 Guerrero (Orco 420)
// e0 Clérigo (Humano 380, Fe: neutro), e1 Druida (Elfo 340, Sombra), e2 Paladín (Enano 450, Acero)
export function mesa(p: ClassId[] = ['mago', 'clerigo', 'guerrero'], e: ClassId[] = ['clerigo', 'druida', 'paladin']): State {
  const S = newGame(p, e, 1);
  startTurn(S, 'p');
  S.sides.p.hand = []; S.sides.e.hand = [];
  S.sides.p.mana = 10; S.sides.e.mana = 10;
  return S;
}
/** Pone la carta en la mano del dueño y la juega. */
export function jugar(S: State, owner: string, card: string, target: string | null = null) {
  const side = owner[0] as Side, uid = ++S.uid;
  S.sides[side].hand.push({ uid, card, owner });
  return playCard(S, side, uid, target);
}
export function motivo(S: State, owner: string, card: string) {
  return whyNot(S, owner[0] as Side, { uid: -1, card, owner });
}
export const h = hero;
