// Quién empieza: piedra, papel o tijera.
import { describe, expect, it } from 'vitest';
import { botHand, HANDS, rngFrom, rpsRound, type Hand } from '../src';

const never = () => { throw new Error('no debería sortear'); };

describe('piedra, papel o tijera', () => {
  it('piedra gana a tijera, tijera a papel, papel a piedra; iguales empatan', () => {
    const win: [Hand, Hand][] = [['piedra', 'tijera'], ['tijera', 'papel'], ['papel', 'piedra']];
    for (const [a, b] of win) {
      expect(rpsRound(a, b, never).winner).toBe('p');
      expect(rpsRound(b, a, never).winner).toBe('e');
    }
    for (const h of HANDS) expect(rpsRound(h, h, never).winner).toBeNull();
  });
  it('al que no eligió se le sortea la mano; si nadie eligió, igual sale una mano para cada uno', () => {
    const r = rpsRound('piedra', null, () => .9); // .9 → tijera
    expect(r).toEqual({ p: 'piedra', e: 'tijera', winner: 'p' });
    const both = rpsRound(null, null, () => .1); // los dos piedra: empate, se repite
    expect(both).toEqual({ p: 'piedra', e: 'piedra', winner: null });
  });
  it('el bot elige las tres manos', () => {
    const rand = rngFrom(3), seen = new Set(Array.from({ length: 60 }, () => botHand(rand)));
    expect([...seen].sort()).toEqual([...HANDS].sort());
  });
});
