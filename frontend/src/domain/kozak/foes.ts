/*
 * §24.6: the foes a cossack of the era meets in a fight of his own: a robber, a janissary, a mamluk, a
 * tatar, a muscovite and a winged hussar. One of them faces him on the briefing, by chance, and does
 * exactly the plan of the fight, round by round.
 */
export const FOES = ['robber', 'janissary', 'mamluk', 'tatar', 'muscovite', 'hussar'] as const;

export type Foe = (typeof FOES)[number];

/**
 * A foe by chance, `random` giving a number from 0 up to 1 as Math.random does, and never the one the
 * player has just faced.
 */
export function pickFoe(random: () => number, last: Foe | null = null): Foe {
  const pool = FOES.filter((foe) => foe !== last);
  const choice = Math.min(pool.length - 1, Math.floor(random() * pool.length));

  // Five foes at least are left to choose from, so the one at `choice` is always there.
  return pool.reduce((chosen, foe, index) => (index === choice ? foe : chosen));
}

/** The foes of the fights one after another: each by chance, never the one just before it. */
export function foeSequence(random: () => number): () => Foe {
  let last: Foe | null = null;

  return () => {
    last = pickFoe(random, last);

    return last;
  };
}
