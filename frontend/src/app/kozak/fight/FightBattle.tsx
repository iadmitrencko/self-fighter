import { roundsOf } from '../../../domain/config/grid';
import type { ArenaSession } from '../../../domain/engine/session';
import { scoreSoFar } from '../../../domain/results/results';
import { battleTexts, fightBattleTexts } from '../../../i18n/kozak';
import { useGame } from '../../game';
import { Battle, type BattleView } from '../battle/Battle';
import { kozakPaths } from '../paths';

// §6: a fight in rounds names the round of every set and keeps the score of the rounds over so far.
const FIGHT: BattleView<ArenaSession> = {
  title: () => fightBattleTexts.title,
  subtitle: (session) =>
    session.mode === 'tally'
      ? fightBattleTexts.tallySubtitle(session.config.exercises.length)
      : fightBattleTexts.subtitle(session.config.exercises.length, roundsOf(session.config)),
  current: (session, index) => {
    if (session.mode === 'tally') {
      return { label: battleTexts.set, value: index + 1, repsLabel: '' };
    }
    const stage = session.stages[index];

    return {
      label: fightBattleTexts.round,
      value: (
        <>
          {(stage?.round ?? 0) + 1} <span>/ {roundsOf(session.config)}</span>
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
  score: (session) => {
    if (session.mode === 'tally') {
      return null;
    }
    const score = scoreSoFar(session.stages);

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

// §6.6: a fight of «набір кількості» counts its sets one after another until every count is reached.
const TALLY: BattleView<ArenaSession> = {
  ...FIGHT,
  retreatText: fightBattleTexts.tallyRetreatText,
  rest: fightBattleTexts.tallyRest,
  finished: fightBattleTexts.tallyFinished,
};

// §6, §6.6: a fight goes set by set on the screen of a battle, round by round or count by count; a
// retreat loses it.
export function FightBattle() {
  const { storage, analytics } = useGame();
  const session = storage.gameSessions.fight.load();

  return (
    <Battle
      store={storage.gameSessions.fight}
      exitTo={kozakPaths.fight}
      resultOf={kozakPaths.fightResult}
      view={session?.mode === 'tally' ? TALLY : FIGHT}
      onSaved={(attempt) => {
        if (attempt.mode === 'fight' || attempt.mode === 'tally') {
          analytics.track({ name: 'workout_completed', mode: attempt.mode, outcome: attempt.result.outcome });
        }
      }}
    />
  );
}
