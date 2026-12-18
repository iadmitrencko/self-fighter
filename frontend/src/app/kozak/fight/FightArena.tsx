import { Outlet } from 'react-router';
import { WithCossack } from '../parts';

/**
 * §6, §6.6: the screens of the fights, in rounds or as a count, open once the record of the cossack
 * has come: it tells the energy of fights and the foe of the rank. The fights start in start.ts.
 */
export function FightArena() {
  return <WithCossack>{() => <Outlet />}</WithCossack>;
}
