// ===== BOT ===== Puntúa cada jugada posible y elige la mejor.
import { CARD, CLASSES, SCHOOLS } from './data';
import { alive, effCost, hero, other, targetsFor, whyNot, type Side, type State } from './engine';

export interface Plan { uid: number; target: string | null }

/** `rand` es el azar del bot: pasale uno propio (rngFrom) para no tocar el azar de la partida. */
export function botPlan(S: State, side: Side, rand: () => number): Plan | null {
  const P = S.sides[side], opts: (Plan & { sc: number })[] = [];
  for (const c of P.hand) {
    if (whyNot(S, side, c)) continue;
    const card = CARD[c.card], h = hero(S, c.owner), cost = effCost(S, c, h), fx = card.fx;
    const tlist: (string | null)[] = ['enemy', 'ally', 'allyGhost'].includes(card.target) ? targetsFor(S, side, c) : [null];
    for (const tid of tlist) {
      const t = tid ? hero(S, tid) : null; let sc = 0;
      if (h.st.para) { sc = cost === 0 ? 8 : -50; }
      else {
        const foes = card.target === 'enemies' ? alive(S, other(side)) : (card.target === 'enemy' ? [t!] : []);
        for (const f of foes) {
          const eff = Math.max(0, (card.dmg || 0) - f.shield * (1 - (fx.pierce || 0)));
          sc += Math.min(eff, f.hp); if (eff >= f.hp) sc += 140;
          if (fx.poison) sc += fx.poison * 12;
          if (fx.root || (fx.paraIfNoShield && !f.shield)) sc += 35;
          if (fx.vuln) sc += 20;
          if (fx.bonusActed && f.acted) sc += card.dmg! * .5;
          if (fx.bonusCC && (f.st.para || f.st.root)) sc += card.dmg! * .5;
          if (SCHOOLS[card.school].beats === CLASSES[f.cls].school) sc += 15;
        }
        if (fx.paralyze) sc += t!.spd > h.spd ? -30 : 70;
        if (card.heal && t) { const miss = t.max - t.hp; sc += Math.min(card.heal + (t.hp < t.max / 2 ? fx.lowBonus || 0 : 0), miss); }
        if (fx.cleansePoison && t) sc += t.st.poison ? t.st.poison * 18 : -30;
        if (fx.cleanseCC && t) sc += (t.st.para || t.st.root) ? 45 : -30;
        if (fx.bless && t) sc += t.st.bless ? -20 : (t.hp < t.max * .7 ? 18 : -5);
        if (fx.revive) sc += 500;
        if (fx.invis) sc += h.st.invis ? -5 : alive(S, side).length > 1 ? 30 : 0;
        if (fx.taunt) sc += h.st.taunt ? 0 : 45;
        if (fx.rally) sc += alive(S, side).filter((a) => !a.st.rally).length * 15;
        if (fx.healLowest) sc += 20;
        if (card.shield) sc += card.shield * .35;
        if (fx.exhaust) sc -= 40;
        sc -= cost * 4;
      }
      sc += rand() * 10;
      opts.push({ uid: c.uid, target: tid, sc });
    }
  }
  opts.sort((a, b) => b.sc - a.sc);
  return opts[0] && opts[0].sc > 0 ? { uid: opts[0].uid, target: opts[0].target } : null;
}
