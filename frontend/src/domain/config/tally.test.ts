import { describe, expect, it } from 'vitest';
import { pullUps, pushUps, squats } from '../testing/fixtures';
import { startingGrid } from './grid';
import { EXERCISES_MAX, TALLY_TARGET_DEFAULT, TALLY_TARGET_MAX } from './limits';
import {
  addTallyExercise,
  canAddTallyExercise,
  clampTarget,
  removeTallyExercise,
  renameTallyExercise,
  restoreTally,
  setTarget,
  tallyOfGrid,
  tallyToConfig,
  tallyTotal,
} from './tally';

const CATALOG = [pushUps, squats, pullUps];

describe('the count of a fight of «набір кількості»', () => {
  // §6.6: before any count the player has the exercises of the grid with all their repetitions.
  it('starts from the exercises of the grid', () => {
    const grid = { rounds: 3, exercises: [{ ...pushUps, sets: [10, 12, 10] }, { ...squats, sets: [15, 15, 20] }] };

    expect(tallyOfGrid(grid)).toEqual({ exercises: [{ ...pushUps, target: 32 }, { ...squats, target: 50 }] });
    expect(restoreTally(null, CATALOG, grid)).toEqual(tallyOfGrid(grid));
    expect(restoreTally({ mode: 'tally', exercises: [] }, CATALOG, startingGrid(CATALOG))).toEqual(tallyOfGrid(startingGrid(CATALOG)));
  });

  // §6.2: exercises that left the catalog are dropped, the rest take their names now.
  it('brings the last count back', () => {
    const saved = {
      mode: 'tally' as const,
      exercises: [
        { id: 'gone', name: 'Бурпі', target: 20 },
        { id: pushUps.id, name: 'Старе ім’я', target: 5000 },
        { ...squats, target: 40 },
        { ...squats, target: 10 },
      ],
    };

    expect(restoreTally(saved, CATALOG, startingGrid(CATALOG))).toEqual({
      exercises: [{ ...pushUps, target: TALLY_TARGET_MAX }, { ...squats, target: 40 }],
    });
  });

  it('adds, renames, changes and removes exercises', () => {
    let plan = addTallyExercise({ exercises: [] }, pushUps);

    expect(plan).toEqual({ exercises: [{ ...pushUps, target: TALLY_TARGET_DEFAULT }] });
    expect(addTallyExercise(plan, pushUps)).toBe(plan);

    plan = setTarget(addTallyExercise(plan, squats), squats.id, 75);
    plan = renameTallyExercise(plan, { id: pushUps.id, name: 'Відтискання на кулаках' });

    expect(plan.exercises).toEqual([
      { id: pushUps.id, name: 'Відтискання на кулаках', target: TALLY_TARGET_DEFAULT },
      { ...squats, target: 75 },
    ]);
    expect(tallyTotal(plan)).toBe(TALLY_TARGET_DEFAULT + 75);
    expect(tallyToConfig(removeTallyExercise(plan, pushUps.id))).toEqual({ mode: 'tally', exercises: [{ ...squats, target: 75 }] });
    expect(tallyToConfig({ exercises: [] })).toBeNull();
  });

  it('takes no more exercises than a fight', () => {
    const full = {
      exercises: Array.from({ length: EXERCISES_MAX }, (_, index) => ({ id: `exercise-${index}`, name: `${index}`, target: 1 })),
    };

    expect(canAddTallyExercise(full)).toBe(false);
    expect(addTallyExercise(full, pullUps)).toBe(full);
  });

  // §4.3: a count beyond the limits stops at the nearest one.
  it.each([
    [0, 1],
    [-5, 1],
    [12.4, 12],
    [TALLY_TARGET_MAX + 1, TALLY_TARGET_MAX],
    [Number.NaN, 1],
  ])('keeps the count %s at %s', (target, kept) => {
    expect(clampTarget(target)).toBe(kept);
  });
});
