import { afterEach, describe, expect, it, vi } from 'vitest';
import * as E from '@te/engine';
import { accion, conectar, crearSala, salas, unirse, vista, type Mensaje } from '../src/sala';

afterEach(() => { salas.clear(); vi.useRealTimers(); });

function partida() {
  vi.useFakeTimers();
  const a = crearSala(['mago', 'clerigo', 'guerrero'], 'nix');
  const msgs: Record<E.Side, Mensaje[]> = { p: [], e: [] };
  conectar(a.code, a.token, (m) => msgs.p.push(m));
  const b = unirse(a.code.toLowerCase(), ['asesino', 'druida', 'paladin']);
  conectar(a.code, b.token, (m) => msgs.e.push(m));
  return { a, b, msgs, last: (l: E.Side) => msgs[l].at(-1)! };
}

describe('salas del 1 contra 1', () => {
  it('piedra, papel o tijera: el ganador elige y arranca la partida; nadie juega fuera de turno', () => {
    const { a, b, msgs, last } = partida();
    expect(last('p')).toEqual({ t: 'rps', secs: E.RPS_SECONDS });
    accion(a.code, { token: a.token, a: 'mano', mano: 'piedra' });
    accion(a.code, { token: b.token, a: 'mano', mano: 'tijera' });
    expect(last('e')).toMatchObject({ t: 'rpsres', winner: 'p' });
    expect(() => accion(a.code, { token: b.token, a: 'orden', primero: true })).toThrow('No te toca elegir');
    accion(a.code, { token: a.token, a: 'orden', primero: false }); // p gana y deja empezar a e
    const est = last('e') as Extract<Mensaje, { t: 'estado' }>;
    expect(est.S.turn).toBe('e');
    expect(() => accion(a.code, { token: a.token, a: 'fin' })).toThrow('No es tu turno');
    accion(a.code, { token: b.token, a: 'fin' });
    expect((last('p') as Extract<Mensaje, { t: 'estado' }>).S.turn).toBe('p');
    expect(msgs.p.length).toBe(msgs.e.length);
  });

  it('empate repite; si nadie elige se sortea; si el ganador no elige orden, empieza él', () => {
    const { a, b, last } = partida();
    accion(a.code, { token: a.token, a: 'mano', mano: 'papel' });
    accion(a.code, { token: b.token, a: 'mano', mano: 'papel' });
    expect(last('p')).toMatchObject({ t: 'rpsres', winner: null });
    vi.advanceTimersByTime(1500);
    expect(last('p')).toMatchObject({ t: 'rps' });
    let res: Mensaje;
    do { vi.advanceTimersByTime((E.RPS_SECONDS + 1) * 1000); res = last('p'); if (res.t === 'rpsres' && !res.winner) vi.advanceTimersByTime(1500); }
    while (res.t !== 'rpsres' || !res.winner);
    vi.advanceTimersByTime(15_000);
    expect((last('p') as Extract<Mensaje, { t: 'estado' }>).S.turn).toBe(res.winner);
  });

  it('la vista no deja ver la mano, las preparadas ni los mazos del rival, ni el azar', () => {
    const S = E.newGame(['mago', 'clerigo', 'guerrero'], ['asesino', 'druida', 'paladin'], 5);
    E.startTurn(S, 'p');
    S.sides.e.hand = S.sides.e.deck.splice(0, 4); S.sides.e.prepared = S.sides.e.deck.splice(0, 1);
    const v = vista(S, 'p');
    expect(v.rng).toBe(0);
    expect(v.sides.p.hand).toEqual(S.sides.p.hand);
    for (const c of [...v.sides.e.hand, ...v.sides.e.prepared, ...v.sides.e.deck, ...v.sides.p.deck]) expect(c).toEqual({ uid: 0, card: '?', owner: '' });
    expect(v.sides.e.hand.length).toBe(4);
    expect(S.sides.e.hand[0].card).not.toBe('?'); // la partida del servidor queda intacta
  });

  it('rechaza lo que no corresponde', () => {
    expect(() => crearSala(['mago', 'mago', 'clerigo'], 'nix')).toThrow('Equipo inválido');
    expect(() => crearSala(['mago', 'clerigo', 'guerrero'], '../x')).toThrow('Mapa inválido');
    const { a } = partida();
    expect(() => unirse(a.code, ['mago', 'clerigo', 'guerrero'])).toThrow('llena');
    expect(() => accion(a.code, { token: 'otro', a: 'fin' })).toThrow('No sos de esta sala');
    expect(() => accion('ZZZZZ', { token: a.token, a: 'fin' })).toThrow('No existe esa sala');
  });
});
