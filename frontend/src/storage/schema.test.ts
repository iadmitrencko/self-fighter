import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DONE_REPS_MAX,
  EXERCISE_NAME_MAX,
  EXERCISES_MAX,
  ROUNDS_MAX,
  SET_REPS_MAX,
  TALLY_SET_MAX,
  TALLY_TARGET_MAX,
} from '../domain/config/limits';
import type { FightConfig, TallyConfig } from '../domain/config/types';
import { createSession, nextStageIndex, type FightStage } from '../domain/engine/session';
import { finalize } from '../domain/history/attempt';
import { completeSet, enterBattle, levelConfig, retreat } from '../domain/kozak/battle';
import { DUEL, duelConfig, duelProgress, roundSets } from '../domain/kozak/duel';
import { allLevels, SICH } from '../domain/kozak/journey';
import {
  evenFightConfig,
  fightConfig,
  fightConfigArbitrary,
  play,
  playFight,
  pullUps,
  pushUps,
  repsFor,
  squats,
  STARTED_AT,
  tallyConfig,
  testDeps,
} from '../domain/testing/fixtures';
import { newId } from './ids';

// The server checks every attempt and configuration against this file. When the domain changes
// the format, these tests fail until the schema gets a new version (section 3.7 of the plan).
const SCHEMA_ID = 'attempt';
const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
// Vitest runs in frontend/, and Docker Compose mounts the schema next to it.
ajv.addSchema(
  JSON.parse(readFileSync(resolve('../backend/schema/attempt.schema.json'), 'utf8')) as object,
  SCHEMA_ID,
);

const FINISHED_AT = new Date(STARTED_AT.getTime() + 600_000);

function check(definition: string | null, value: unknown): string | null {
  const validate = ajv.getSchema(definition === null ? SCHEMA_ID : `${SCHEMA_ID}#/definitions/${definition}`);

  if (validate === undefined) {
    throw new Error(`The schema has no definition ${definition}`);
  }

  return validate(JSON.parse(JSON.stringify(value))) ? null : ajv.errorsText(validate.errors);
}

// A fight of the game as the player finishes it: every set with the repetitions `reps` gives it, those
// planned unless it says otherwise, or left before the last one (§6.4).
function fightOf(config: FightConfig, reps?: (stage: FightStage) => number, retreat = false) {
  const start = enterBattle(createSession(config, testDeps({ newId: () => newId() })), 'fight', null);

  if (start === null) {
    throw new Error('A full pool refuses no fight');
  }

  return finalize(playFight(start, reps, retreat ? start.stages.length - 1 : null), FINISHED_AT);
}

// §6.6: a fight of «набір кількості» as the player finishes it: sets of `reps` repetitions, each of
// the exercise whose turn it is or of the one `pick` takes, until every count is reached or the
// player leaves after `left` sets. A fight of a daily goal names it (§24.14).
function tallyOf(
  config: TallyConfig,
  sets: readonly { readonly reps: number; readonly pick: number }[],
  left: number | null = null,
  dailyGoal?: string,
) {
  const created = createSession(config, testDeps({ newId: () => newId() }));
  let session = enterBattle(dailyGoal === undefined ? created : { ...created, dailyGoal }, 'fight', null);

  if (session === null) {
    throw new Error('A full pool refuses no fight');
  }
  for (let set = 0; set < 3000 && nextStageIndex(session) !== null && set !== left; set += 1) {
    const { reps, pick } = sets[set % sets.length] ?? { reps: 1, pick: 0 };

    session = completeSet(session, reps, config.exercises[pick % config.exercises.length]?.id);
  }

  return finalize(left === null ? session : retreat(session), FINISHED_AT);
}

const tallyConfigArbitrary: fc.Arbitrary<TallyConfig> = fc
  .array(fc.integer({ min: 1, max: TALLY_TARGET_MAX }), { minLength: 1, maxLength: EXERCISES_MAX })
  .map((targets) => ({
    mode: 'tally' as const,
    exercises: targets.map((target, index) => ({ id: `exercise-${index + 1}`, name: `Вправа ${index + 1}`, target })),
  }));

describe('the format of attempts', () => {
  // §6.4: any repetitions done, more or fewer than planned, and a retreat in the middle.
  it('accepts every fight the game can finish', () => {
    fc.assert(
      fc.property(
        fightConfigArbitrary,
        fc.array(fc.integer({ min: 0, max: DONE_REPS_MAX }), { minLength: 1 }),
        fc.boolean(),
        (config, done, retreat) => {
          expect(check(null, fightOf(config, ({ round }) => done[round % done.length] ?? 0, retreat))).toBeNull();
        },
      ),
    );
  });

  // §6.4: as many rounds won as lost.
  it('accepts a draw', () => {
    const draw = fightOf(evenFightConfig(), repsFor('draw', 2));

    expect(draw.result.outcome).toBe('draw');
    expect(check(null, draw)).toBeNull();
  });

  it('accepts every fight as the settings of the player', () => {
    fc.assert(
      fc.property(fightConfigArbitrary, (config) => {
        expect(check('fightConfig', config)).toBeNull();
      }),
    );
  });

  it('accepts the largest fight', () => {
    const exercises = Array.from({ length: EXERCISES_MAX }, (_, index) => ({
      id: newId(),
      name: `${index}`.padStart(EXERCISE_NAME_MAX, 'ж'),
      sets: Array.from({ length: ROUNDS_MAX }, () => SET_REPS_MAX),
    }));

    expect(check(null, fightOf({ mode: 'fight', exercises }))).toBeNull();
  });

  // §6.6: any sets of any exercises, won or left in the middle, and as the settings of the player.
  it('accepts every fight of «набір кількості» the game can finish', () => {
    fc.assert(
      fc.property(
        tallyConfigArbitrary,
        fc.array(fc.record({ reps: fc.integer({ min: 1, max: TALLY_SET_MAX }), pick: fc.nat() }), { minLength: 1, maxLength: 40 }),
        fc.option(fc.nat({ max: 30 })),
        (config, sets, left) => {
          expect(check(null, tallyOf(config, sets, left))).toBeNull();
          expect(check('tallyConfig', config)).toBeNull();
        },
      ),
      { numRuns: 50 },
    );
  });

  // §6.6: the most sets a count takes: one repetition at a time.
  it('accepts the longest fight of «набір кількості»', () => {
    const config = tallyConfig({ exercises: [{ ...pushUps, target: TALLY_TARGET_MAX }] });
    const attempt = tallyOf(config, [{ reps: 1, pick: 0 }]);

    expect(attempt.result.outcome).toBe('win');
    expect(check(null, attempt)).toBeNull();
  });

  // §24.14: a fight started from a daily goal names it, in rounds or as a count.
  it('accepts a fight of a daily goal', () => {
    const goal = newId();
    const start = enterBattle({ ...createSession(fightConfig(), testDeps({ newId: () => newId() })), dailyGoal: goal }, 'fight', null);

    expect(check(null, tallyOf(tallyConfig(), [{ reps: 10, pick: 0 }], null, goal))).toBeNull();
    expect(check(null, finalize(playFight(start ?? (undefined as never)), FINISHED_AT))).toBeNull();
  });

  it.each([
    ['a draw', { outcome: 'draw' }],
    ['a set of none', { exercises: [{ exercise: pushUps, target: 30, sets: [0] }] }],
    ['more repetitions than a set takes', { exercises: [{ exercise: pushUps, target: 30, sets: [TALLY_SET_MAX + 1] }] }],
    ['a count of none', { exercises: [{ exercise: pushUps, target: 0, sets: [] }] }],
    ['the sets of a round', { exercises: [{ exercise: pushUps, target: 30, sets: [{ target: 10, reps: 10 }] }] }],
  ])('refuses a fight of «набір кількості» with %s', (_, change) => {
    const attempt = tallyOf(tallyConfig(), [{ reps: 10, pick: 0 }]);

    expect(check(null, { ...attempt, result: { ...attempt.result, ...change } })).not.toBeNull();
  });

  it.each([
    ['a daily goal the browser did not create', { dailyGoal: 'morning' }],
    ['the energy of the journey', { game: { pool: 'campaign', energyFullAt: '2026-11-02T12:00:00.000Z' } }],
    ['the previous version', { schemaVersion: 7 }],
    ['the configuration of rounds', { config: fightConfig() }],
  ])('refuses a fight of «набір кількості» with %s', (_, change) => {
    expect(check(null, { ...tallyOf(tallyConfig(), [{ reps: 10, pick: 0 }]), ...change })).not.toBeNull();
  });

  it.each([
    ['an unknown field', { rating: 5 }],
    ['an unknown format version', { schemaVersion: 9 }],
    ['the previous version', { schemaVersion: 7 }],
    ['no game', { game: null }],
    ['the energy of the journey', { game: { pool: 'campaign', energyFullAt: '2026-11-02T12:00:00.000Z' } }],
    // The ready-made challenges of the old site are gone, and so is their field (§21.3).
    ['the field of a ready-made challenge', { challenge: null }],
    ['an id the browser did not create', { id: 'attempt-1' }],
    ['a time with an offset', { finishedAt: '2026-11-02T12:00:00.000+02:00' }],
    ['the mode of another configuration', { mode: 'campaign' }],
    ['a mode of the old site', { mode: 'target' }],
    // Version 6 knew only whether a set was done.
    ['a set marked done', { result: { exercises: [{ exercise: pullUps, sets: [{ target: 1, done: true }] }], outcome: 'win' } }],
    ['more repetitions done than a set takes', { result: { exercises: [{ exercise: pullUps, sets: [{ target: 1, reps: DONE_REPS_MAX + 1 }] }], outcome: 'win' } }],
    ['fewer repetitions than none', { result: { exercises: [{ exercise: pullUps, sets: [{ target: 1, reps: -1 }] }], outcome: 'loss' } }],
    ['a part of a repetition', { result: { exercises: [{ exercise: pullUps, sets: [{ target: 1, reps: 1.5 }] }], outcome: 'win' } }],
  ])('refuses a fight with %s', (_, change) => {
    expect(check(null, { ...fightOf(fightConfig()), ...change })).not.toBeNull();
  });

  it.each([
    ['no repetitions', { exercises: [{ ...pullUps, sets: [0] }] }],
    ['more repetitions than a set takes', { exercises: [{ ...pullUps, sets: [SET_REPS_MAX + 1] }] }],
    ['more rounds than a fight takes', { exercises: [{ ...pullUps, sets: Array.from({ length: ROUNDS_MAX + 1 }, () => 1) }] }],
    ['no exercise', { exercises: [] }],
  ])('refuses the settings of a fight with %s', (_, change) => {
    expect(check('fightConfig', { ...fightConfig(), ...change })).not.toBeNull();
  });

  // §24.9: every round of the duel with the King, from its first set or from any set it stopped at.
  it.each(DUEL.rounds.map((round) => [round.id, round] as const))('accepts every battle of the round %s', (_, round) => {
    for (const { position } of roundSets(round)) {
      const progress = duelProgress(DUEL, { [round.id]: Array.from({ length: position }, (__, place) => place) }, true);
      const config = duelConfig(progress.rounds[round.number - 1] ?? (undefined as never), [pushUps, squats, pullUps]);
      const start = enterBattle(createSession(config ?? (undefined as never), testDeps({ newId: () => newId() })), 'campaign', null);

      expect(check(null, finalize(play(start ?? (undefined as never)), FINISHED_AT))).toBeNull();
      expect(check(null, finalize(retreat(start ?? (undefined as never)), FINISHED_AT))).toBeNull();
    }
  });

  it.each([
    ['the energy of fights', { game: { pool: 'fight', energyFullAt: '2026-11-02T12:00:00.000Z' } }],
    ['the previous version', { schemaVersion: 6 }],
    ['no place in its round', { config: { mode: 'duel', round: 'final-battle/1/1', sets: [{ exercise: pushUps, reps: 15 }] } }],
  ])('refuses a battle of the duel with %s', (_, change) => {
    const config = duelConfig(duelProgress(DUEL, {}, true).rounds[0] ?? (undefined as never), [pushUps]);
    const start = enterBattle(createSession(config ?? (undefined as never), testDeps({ newId: () => newId() })), 'campaign', null);

    expect(check(null, { ...finalize(play(start ?? (undefined as never)), FINISHED_AT), ...change })).not.toBeNull();
  });

  // §24.5: every level of the journey, won or left in the middle.
  it.each(allLevels(SICH).map((level) => [level.id, level] as const))('accepts the level %s', (_, level) => {
    const start = enterBattle(createSession(levelConfig(level, pullUps), testDeps({ newId: () => newId() })), 'campaign', null);
    const won = play(start ?? (undefined as never));
    const left = retreat(completeSet(start ?? (undefined as never)));

    expect(check(null, finalize(won, FINISHED_AT))).toBeNull();
    expect(check(null, finalize(left, FINISHED_AT))).toBeNull();
  });

  it.each([
    ['no game', { game: null }],
    ['the energy of fights', { game: { pool: 'fight', energyFullAt: '2026-11-02T12:00:00.000Z' } }],
    ['the field of a ready-made challenge', { challenge: null }],
    ['the previous version', { schemaVersion: 6 }],
    ['a draw', { result: { sets: [{ target: 1, done: true }], outcome: 'draw' } }],
    // A level of the journey only knows whether a set is done.
    ['the repetitions of a set', { result: { sets: [{ target: 1, reps: 1 }], outcome: 'win' } }],
  ])('refuses a level of the journey with %s', (_, change) => {
    const level = allLevels(SICH)[0];
    const start = enterBattle(createSession(levelConfig(level ?? (undefined as never), pullUps), testDeps({ newId: () => newId() })), 'campaign', null);
    const attempt = finalize(play(start ?? (undefined as never)), FINISHED_AT);

    expect(check(null, { ...attempt, ...change })).not.toBeNull();
  });
});
