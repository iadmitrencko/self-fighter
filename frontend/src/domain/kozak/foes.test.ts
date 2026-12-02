import { describe, expect, it } from 'vitest';
import { FOES, foeOfRank } from './foes';
import { RANKS } from './ranks';

describe('the foes of the fights', () => {
  // §24.6: every rank has its own foe, a dzhura the robber and the hetman the sultan.
  it('are one for every rank', () => {
    expect(FOES).toHaveLength(RANKS.length);
    expect(new Set(FOES).size).toBe(FOES.length);
    expect(foeOfRank(1)).toBe('robber');
    expect(foeOfRank(2)).toBe('nogai');
    expect(foeOfRank(9)).toBe('hussar');
    expect(foeOfRank(20)).toBe('sultan');
  });

  // Outside the ranks the nearest rank answers.
  it('keep to the ranks', () => {
    expect(foeOfRank(0)).toBe('robber');
    expect(foeOfRank(25)).toBe('sultan');
  });
});
