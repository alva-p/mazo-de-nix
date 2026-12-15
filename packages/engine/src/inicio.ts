// Quién empieza: piedra, papel o tijera. Cada mano dura RPS_SECONDS; al que no eligió se le sortea la suya.
// Si empatan se repite; el ganador elige si va primero o segundo (newGame con opts.first).
import type { Side } from './engine';

export type Hand = 'piedra' | 'papel' | 'tijera';
export const HANDS: Hand[] = ['piedra', 'papel', 'tijera'];
export const RPS_SECONDS = 7;
const BEATS: Record<Hand, Hand> = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' };

/** Una mano. null = no eligió a tiempo: se le sortea con rand. winner null = empate, se juega otra. */
export function rpsRound(p: Hand | null, e: Hand | null, rand: () => number): { p: Hand; e: Hand; winner: Side | null } {
  const pick = (h: Hand | null) => h ?? HANDS[Math.floor(rand() * 3)];
  const a = pick(p), b = pick(e);
  return { p: a, e: b, winner: a === b ? null : BEATS[a] === b ? 'p' : 'e' };
}

/** El bot elige su mano al azar; si gana, va primero (empezar gana el 54 %, docs/sim/09). */
export const botHand = (rand: () => number): Hand => HANDS[Math.floor(rand() * 3)];
export const botGoesFirst = true;
