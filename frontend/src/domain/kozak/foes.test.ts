import { describe, expect, it } from 'vitest';
import { FOES, foeSequence, pickFoe } from './foes';

describe('the foe of a fight', () => {
  // §24.6: any of the foes of the era may face the cossack.
  it('is any foe by chance', () => {
    expect(pickFoe(() => 0)).toBe('robber');
    expect(pickFoe(() => 0.999_999)).toBe('hussar');
    expect(FOES.map((_, index) => pickFoe(() => (index + 0.5) / FOES.length))).toEqual([...FOES]);
  });

  // §24.6: the next fight brings another foe.
  it('is never the one just faced', () => {
    expect(pickFoe(() => 0, 'robber')).toBe('janissary');
    expect(pickFoe(() => 0.999_999, 'hussar')).toBe('muscovite');

    for (const last of FOES) {
      for (let step = 0; step < 10; step += 1) {
        expect(pickFoe(() => step / 10, last)).not.toBe(last);
      }
    }
  });

  // §24.6: the fights one after another never bring the same foe twice in a row.
  it('changes from one fight to the next', () => {
    const next = foeSequence(() => 0);

    expect([next(), next(), next(), next()]).toEqual(['robber', 'janissary', 'robber', 'janissary']);
  });
});
