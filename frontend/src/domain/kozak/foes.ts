/*
 * §24.6: the foes a cossack of the era meets in a fight of his own, from the robbers and raiders of
 * the frontier through the soldiers and the nobles of the empires around the Sich to their commanders
 * and sovereigns. Every rank has its foe (§24.2): a dzhura fights the robber, a zastavnyi the nogai,
 * and so on up to the hetman, who fights the sultan. The foe does exactly the plan of the fight.
 */
export const FOES = [
  'robber',
  'nogai',
  'tatar',
  'corsair',
  'muscovite',
  'sipahi',
  'landsknecht',
  'janissary',
  'hussar',
  'mamluk',
  'reiter',
  'szlachcic',
  'boyar',
  'murza',
  'magnate',
  'pasha',
  'voivode',
  'crown-hetman',
  'khan',
  'sultan',
] as const;

export type Foe = (typeof FOES)[number];

/** The foe of the n-th rank, from the robber of the first to the sultan of the twentieth. */
export function foeOfRank(rank: number): Foe {
  // The last of the foes up to the rank: a list of one foe at least has a last one.
  return FOES.slice(0, Math.min(FOES.length, Math.max(1, rank))).reduce((_, foe) => foe);
}
