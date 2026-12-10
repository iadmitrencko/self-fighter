import { useCallback } from 'react';
import { roundsOf } from '../../../domain/config/grid';
import type { FightSession } from '../../../domain/engine/session';
import { goalExercises, goalsReachedBy, type TrackedGoal } from '../../../domain/kozak/goals';
import { scoreSoFar } from '../../../domain/results/results';
import { fightBattleTexts, goalTexts } from '../../../i18n/kozak';
import { useGame } from '../../game';
import { showToast } from '../../toast';
import { useLoad } from '../../useLoad';
import { Battle, type BattleView } from '../battle/Battle';
import { kozakPaths } from '../paths';

const FIGHT: BattleView<FightSession> = {
  title: () => fightBattleTexts.title,
  subtitle: ({ config }) => fightBattleTexts.subtitle(config.exercises.length, roundsOf(config)),
  current: ({ config, stages }, index) => {
    const stage = stages[index];

    return {
      label: fightBattleTexts.round,
      value: (
        <>
          {(stage?.round ?? 0) + 1} <span>/ {roundsOf(config)}</span>
        </>
      ),
      repsLabel: stage?.exercise.name ?? '',
    };
  },
  retreatText: fightBattleTexts.retreatText,
  rest: fightBattleTexts.rest,
  finished: fightBattleTexts.finished,
  // §6.4: every set takes the repetitions done, and the rounds over so far make the score.
  countsReps: true,
  score: ({ stages }) => {
    const score = scoreSoFar(stages);

    return {
      label: fightBattleTexts.score,
      value: (
        <>
          <span aria-hidden="true">
            {fightBattleTexts.scoreValue(score)}
            {score.drawn > 0 && <span className="k-battle__drawn"> · {fightBattleTexts.scoreDrawn(score.drawn)}</span>}
          </span>
          <span className="visually-hidden">{fightBattleTexts.scoreSpoken(score)}</span>
        </>
      ),
    };
  },
};

const NO_GOALS: readonly TrackedGoal[] = [];

/**
 * §6: a fight goes set by set, round by round, on the screen of a battle; a retreat loses it.
 * §24.13: the set that reaches a goal of the player says so in a toast. The goals stand as the fights
 * before this one left them; without them the fight goes on in silence.
 */
export function FightBattle() {
  const { storage, analytics } = useGame();
  const listGoals = useCallback(() => storage.goals.list(), [storage]);
  const [goals] = useLoad(listGoals);
  const tracked = goals.status === 'ready' ? goals.value : NO_GOALS;

  return (
    <Battle
      store={storage.gameSessions.fight}
      exitTo={kozakPaths.fight}
      resultOf={kozakPaths.fightResult}
      view={FIGHT}
      onSetDone={(before, after) => {
        for (const goal of goalsReachedBy(tracked, before, after)) {
          // The fight names its exercises as the player knows them now.
          const names = goalTexts.names(goalExercises(goal, after.config.exercises).map(({ name }) => name));

          showToast(goalTexts.reachedTitle, goalTexts.reached(names, goal.target));
        }
      }}
      onSaved={(attempt) => analytics.track({ name: 'workout_completed', mode: 'fight', outcome: attempt.result.outcome })}
    />
  );
}
