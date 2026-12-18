import type { ArenaConfig } from '../../../domain/config/types';
import { createSession } from '../../../domain/engine/session';
import { enterBattle } from '../../../domain/kozak/battle';
import type { Game } from '../../game';
import type { Cossack } from '../record';

// Why a fight does not start: the pool of fights is empty, or another fight is in progress.
export type FightRefusal = 'no-energy' | 'busy';

/**
 * §6, §6.6, §24.4: starts a fight of the game, in rounds or as a count, and keeps it in the browser, or
 * says why it cannot start now. Every start takes a unit of the energy of fights, and one fight goes at
 * a time, so its energy is never lost. The briefing starts the fight of the player, and a daily goal
 * starts its own, which names it (§24.14).
 */
export function startFight(
  { storage, deps }: Pick<Game, 'storage' | 'deps'>,
  cossack: Cossack,
  config: ArenaConfig,
  dailyGoal?: string,
): FightRefusal | null {
  if (storage.gameSessions.fight.load() !== null) {
    return 'busy';
  }
  const created = createSession(config, deps);
  const session = enterBattle(dailyGoal === undefined ? created : { ...created, dailyGoal }, 'fight', cossack.fullAt('fight'));

  if (session === null) {
    return 'no-energy';
  }
  storage.gameSessions.fight.save(session);

  return null;
}
