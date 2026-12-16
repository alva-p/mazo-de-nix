import { afterEach, describe, expect, it, vi } from 'vitest';
import * as E from '@te/engine';
import { accion, AUSENCIA, conectar, crearSala, ESPERA_SALA, GRACIA, limpiar, salas, TURNO_SEGS, unirse, vista, VIDA_SALA, type Mensaje } from '../src/sala';

afterEach(() => { salas.clear(); vi.useRealTimers(); });

type Estado = Extract<Mensaje, { t: 'estado' }>;
function partida() {
  vi.useFakeTimers();
  const a = crearSala(['mago', 'clerigo', 'guerrero'], 'nix');
  const msgs: Record<E.Side, Mensaje[]> = { p: [], e: [] };
  const salir = { p: conectar(a.code, a.token, (m) => msgs.p.push(m)), e: () => {} };
  const b = unirse(a.code.toLowerCase(), ['asesino', 'druida', 'paladin']);
  salir.e = conectar(a.code, b.token, (m) => msgs.e.push(m));
  const jugando = () => { // p gana la mano y empieza
    accion(a.code, { token: a.token, a: 'mano', mano: 'piedra' }); accion(a.code, { token: b.token, a: 'mano', mano: 'tijera' });
    accion(a.code, { token: a.token, a: 'orden', primero: true });
  };
  return { a, b, msgs, salir, jugando, last: (l: E.Side) => msgs[l].at(-1)! };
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

  it('al vencer el tiempo, el servidor termina el turno solo', () => {
    const { last, jugando } = partida();
    jugando();
    expect(last('p')).toMatchObject({ t: 'estado', segs: TURNO_SEGS });
    vi.advanceTimersByTime(TURNO_SEGS * 1000 - 1);
    expect((last('p') as Estado).S.turn).toBe('p');
    vi.advanceTimersByTime(1);
    expect((last('p') as Estado).S.turn).toBe('e');
    expect((last('e') as Estado).segs).toBe(TURNO_SEGS);
  });

  it('desconexión: aviso al rival después de la gracia, vuelve sin perder, y si no vuelve pierde por abandono', () => {
    const { a, b, msgs, salir, last, jugando } = partida();
    jugando();
    salir.e();
    vi.advanceTimersByTime(GRACIA);
    expect(last('p')).toMatchObject({ t: 'aviso', msg: expect.stringContaining('se desconectó') });
    salir.e = conectar(a.code, b.token, (m) => msgs.e.push(m));
    expect(last('p')).toEqual({ t: 'aviso', msg: 'Tu rival volvió.' });
    salir.e();
    vi.advanceTimersByTime(GRACIA + AUSENCIA);
    const fin = last('p') as Estado;
    expect(fin.S.over).toEqual({ winner: 'p', reason: 'abandono' });
    expect(fin.segs).toBeNull();
  });

  it('una sala que nadie llegó a jugar se limpia a los 15 min; una con partida en curso sigue hasta las 2 h', () => {
    vi.useFakeTimers();
    const t0 = Date.now(); // las dos salas nacen con tocada = t0
    const sola = crearSala(['mago', 'clerigo', 'guerrero'], 'nix'); // queda en 'espera'
    const dos = crearSala(['mago', 'clerigo', 'guerrero'], 'nix');
    unirse(dos.code, ['asesino', 'druida', 'paladin']); // dos deja la 'espera' (pasa a 'rps')
    limpiar(t0 + ESPERA_SALA + 1);
    expect(salas.has(sola.code)).toBe(false); // la que quedó sola se fue
    expect(salas.has(dos.code)).toBe(true); // la que empezó sigue
    limpiar(t0 + VIDA_SALA + 1);
    expect(salas.has(dos.code)).toBe(false);
  });

  it('un corte corto (menos que la gracia) no avisa nada', () => {
    const { a, b, msgs, salir, last, jugando } = partida();
    jugando();
    salir.e(); vi.advanceTimersByTime(GRACIA - 1);
    salir.e = conectar(a.code, b.token, (m) => msgs.e.push(m));
    vi.advanceTimersByTime(AUSENCIA * 2);
    expect(msgs.p.some((m) => m.t === 'aviso')).toBe(false);
    expect((last('p') as Estado).S.over).toBeNull();
  });
});
