import { useCallback, useId, type CSSProperties } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import type { ArenaAttempt, FightAttempt, TallyAttempt } from '../../../domain/history/attempt';
import { FIGHT_GLORY } from '../../../domain/kozak/glory';
import { standingOf } from '../../../domain/kozak/ranks';
import {
  fightReps,
  fightRounds,
  retreated,
  roundScore,
  setHolds,
  tallyDone,
  tallyReached,
  tallyReps,
  type FightResult as Result,
  type TallyResult,
} from '../../../domain/results/results';
import { formatDateTime, formatDuration } from '../../../i18n/format';
import { dailyTexts, fightBattleTexts, fightEditorTexts, fightResultTexts, rankNames, victoryTexts } from '../../../i18n/kozak';
import { outcomeTexts, resultTexts } from '../../../i18n/uk';
import type { AttemptStatus } from '../../../storage/contract';
import { Title } from '../../components/Screen';
import { ErrorNotice, Loading } from '../../components/notices';
import { useGame } from '../../game';
import { useLoad } from '../../useLoad';
import { kozakPaths } from '../paths';
import { KozakIcon, KozakScreen, NewFoe } from '../parts';
import { HistoryLink } from '../historyReturn';
import { useCossack, useFresh } from '../record';
import { repeatState } from './FightPlan';

// §6, §13: how a fight ended, also opened from the history.
export function FightResult() {
  const { id = '' } = useParams();
  const { storage } = useGame();
  // A fight that has just ended is on its way to the server: its status shows after that try.
  const load = useCallback(async () => {
    await storage.attempts.flush();

    return storage.attempts.get(id);
  }, [storage, id]);
  const [stored, reload] = useLoad(load);

  if (stored.status === 'loading') {
    return <Loading />;
  }
  if (stored.status === 'failed') {
    return (
      <KozakScreen title={resultTexts.notFound}>
        <ErrorNotice error={stored.error} onRetry={reload} />
      </KozakScreen>
    );
  }
  if (stored.value === null) {
    return (
      <KozakScreen title={resultTexts.notFound} className="k-fight-result">
        <Title className="k-title">{resultTexts.notFound}</Title>
        <p className="k-lead">{resultTexts.notFoundText}</p>
        <div className="k-actions">
          <Link className="k-button k-button--primary k-button--large" to={kozakPaths.fight}>
            {fightResultTexts.newFight}
          </Link>
        </div>
      </KozakScreen>
    );
  }
  const { attempt, status } = stored.value;

  // §24.5, §24.9: a level of the journey and a battle of the duel have a result of their own, which tells their story.
  if (attempt.mode === 'campaign' || attempt.mode === 'duel') {
    return <Navigate to={kozakPaths.outcome(attempt.id)} replace />;
  }

  return <FightOutcome attempt={attempt} status={status} />;
}

function FightOutcome({ attempt, status }: { attempt: ArenaAttempt; status: AttemptStatus }) {
  const { cossack, current } = useCossack();
  const fresh = useFresh();
  const { outcome } = attempt.result;
  const won = outcome === 'win';
  // A new rank is told right after the fight, when the record already counts it.
  const glory = cossack.status === 'ready' && current ? cossack.value.glory : null;
  const promoted =
    won && fresh && glory !== null && standingOf(glory - FIGHT_GLORY).rank.id !== standingOf(glory).rank.id ? standingOf(glory) : null;

  const title = fightResultTexts.title[outcome];

  return (
    <KozakScreen title={title} className={`k-fight-result k-fight-result--${outcome}`}>
      <div className="k-outcome__body">
        <Title className="k-title k-outcome__title">{title}</Title>
        {attempt.mode === 'tally' ? <TallyTiles attempt={attempt} /> : <FightTiles attempt={attempt} />}
        <p className="k-outcome__sub">{won ? fightResultTexts.gloryNote : fightResultTexts.noGlory}</p>
        {/* §24.14: a fight of a daily goal says what it did for the day. */}
        {attempt.dailyGoal !== undefined && (
          <p className={won ? 'k-outcome__daily k-outcome__daily--won' : 'k-outcome__daily'}>
            <KozakIcon name="target" className="k-outcome__daily-icon" />
            {won ? dailyTexts.resultWon : dailyTexts.resultNot}
          </p>
        )}
        {promoted !== null && (
          <p className="k-outcome__rank" role="status">
            {victoryTexts.newRank}: <b>{rankNames[promoted.rank.id]}</b>
            <NewFoe rank={promoted.number} />
          </p>
        )}
        {status !== 'saved' && (
          <p className="notice notice--warning">{status === 'pending' ? resultTexts.pending : resultTexts.rejected}</p>
        )}
      </div>
      {attempt.mode === 'tally' ? <TallySets result={attempt.result} /> : <ResultGrid result={attempt.result} />}
      <div className="k-outcome__body">
        <p className="k-fight-result__meta">
          <span>{formatDateTime(attempt.finishedAt)}</span>
          <span>{resultTexts.duration(formatDuration(attempt.durationMs))}</span>
        </p>
        <div className="k-actions k-actions--stack">
          {/* §13.3: the same fight again opens in the editor and starts from the briefing, as any
              other; the old attempt stays as it was. A fight of a daily goal goes back to the goal,
              which keeps its fight (§24.14). */}
          {attempt.dailyGoal === undefined ? (
            <Link className="k-button k-button--primary k-button--large" to={kozakPaths.fightEdit} state={repeatState(attempt.config)}>
              {fightResultTexts.repeat}
            </Link>
          ) : (
            <Link className="k-button k-button--primary k-button--large" to={kozakPaths.goalFight(attempt.dailyGoal)}>
              {fightResultTexts.repeat}
            </Link>
          )}
          <HistoryLink className="k-button k-button--text" label={fightResultTexts.toHistory} back={fightResultTexts.backToHistory} />
        </div>
      </div>
    </KozakScreen>
  );
}

// §6.4: a fight in rounds by the score of its rounds, its repetitions and its glory.
function FightTiles({ attempt }: { attempt: FightAttempt }) {
  const { outcome, exercises } = attempt.result;
  const score = roundScore(exercises);
  const reps = fightReps(exercises);

  return (
    <>
      <p className="k-outcome__sub">{retreated(exercises) ? fightResultTexts.retreat : fightResultTexts.text[outcome]}</p>
      <dl className="k-tiles k-tiles--result k-tiles--fight">
        <div className="k-tile">
          <dt>{fightResultTexts.rounds}</dt>
          <dd className="k-tile__big">
            <span aria-hidden="true">{fightBattleTexts.scoreValue(score)}</span>
            {score.drawn > 0 && (
              <span className="k-tile__note" aria-hidden="true">
                {fightBattleTexts.scoreDrawn(score.drawn)}
              </span>
            )}
            <span className="visually-hidden">{fightBattleTexts.scoreSpoken(score)}</span>
          </dd>
        </div>
        <div className="k-tile">
          <dt>{fightResultTexts.reps}</dt>
          <dd className="k-tile__big">{fightResultTexts.repsOf(reps.done, reps.planned)}</dd>
        </div>
        <GloryTile won={outcome === 'win'} />
      </dl>
    </>
  );
}

// §6.6: a fight of «набір кількості» by its sets, its repetitions of the counts and its glory. It is
// lost only by a retreat.
function TallyTiles({ attempt }: { attempt: TallyAttempt }) {
  const { outcome, exercises } = attempt.result;
  const reps = tallyReps(exercises);
  const sets = exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);

  return (
    <>
      <p className="k-outcome__sub">{outcome === 'win' ? fightResultTexts.tallyWon : fightResultTexts.retreat}</p>
      <dl className="k-tiles k-tiles--result k-tiles--fight">
        <div className="k-tile">
          <dt>{fightResultTexts.sets}</dt>
          <dd className="k-tile__big">{sets}</dd>
        </div>
        <div className="k-tile">
          <dt>{fightResultTexts.reps}</dt>
          <dd className="k-tile__big">{fightResultTexts.repsOf(reps.done, reps.target)}</dd>
        </div>
        <GloryTile won={outcome === 'win'} />
      </dl>
    </>
  );
}

function GloryTile({ won }: { won: boolean }) {
  return (
    <div className={won ? 'k-tile k-tile--glory' : 'k-tile'}>
      <dt>{fightResultTexts.glory}</dt>
      <dd className="k-tile__big">{won ? `+${FIGHT_GLORY}` : 0}</dd>
    </div>
  );
}

/**
 * §6.6: every count of a fight of «набір кількості»: the repetitions done of it, gold once reached, and
 * the sets that made them, one after another.
 */
function TallySets({ result }: { result: TallyResult }) {
  const titleId = useId();

  return (
    <section className="k-tally-result" aria-labelledby={titleId}>
      <h2 id={titleId} className="visually-hidden">
        {fightResultTexts.tallyGrid}
      </h2>
      <ul className="k-tally-result__list" role="list">
        {result.exercises.map((exercise, row) => (
          <li key={exercise.exercise.id} className="k-tally-result__row">
            <p className="k-tally-result__name">
              <span className="k-grid__index" aria-hidden="true">
                {String(row + 1).padStart(2, '0')}
              </span>
              {exercise.exercise.name}
            </p>
            <p className={tallyReached(exercise) ? 'k-tally-result__count' : 'k-tally-result__count k-tally-result__count--short'}>
              {fightResultTexts.tallyCount(tallyDone(exercise), exercise.target)}
            </p>
            <p className="k-tally-result__sets">
              <span className="visually-hidden">{fightResultTexts.sets}: </span>
              {exercise.sets.length > 0 ? fightResultTexts.tallySets(exercise.sets) : fightResultTexts.tallyNoSets}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Every set of the fight in the grid it was put together in: the repetitions done over those
 * planned, and below every round whether it was won, drawn or lost (§6.4). The rows wrap as in the editor.
 */
function ResultGrid({ result }: { result: Result }) {
  const titleId = useId();
  const outcomes = fightRounds(result.exercises);
  const sums = outcomes.length > 1;

  return (
    <section
      className={sums ? 'k-grid k-grid--result k-grid--sums' : 'k-grid k-grid--result'}
      aria-labelledby={titleId}
      data-rounds={outcomes.length}
      style={{ '--rounds': outcomes.length } as CSSProperties}
    >
      <h2 id={titleId} className="visually-hidden">
        {fightResultTexts.grid}
      </h2>
      <div className="k-grid__row k-grid__row--head" aria-hidden="true">
        <span className="k-grid__lead k-grid__caption">{fightEditorTexts.exercise}</span>
        <div className="k-grid__cells">
          {outcomes.map((_, round) => (
            <span key={round} className="k-grid__round">
              {fightEditorTexts.round(round + 1)}
            </span>
          ))}
        </div>
        {sums && <span className="k-grid__total k-grid__total--head">Σ</span>}
        <span className="k-grid__end" />
      </div>
      {result.exercises.map(({ exercise, sets }, row) => (
        <div key={exercise.id} className="k-grid__row">
          <p className="k-grid__lead k-grid__exercise">
            <span className="k-grid__index" aria-hidden="true">
              {String(row + 1).padStart(2, '0')}
            </span>
            <span className="k-grid__name">{exercise.name}</span>
          </p>
          <div className="k-grid__cells">
            {sets.map((set, round) => (
              <p key={round} className={`k-cell k-cell--${set.reps === null ? 'missed' : setHolds(set) ? 'held' : 'short'}`}>
                <span
                  className="k-cell__reps"
                  style={{ '--digits': String(set.reps ?? '—').length } as CSSProperties}
                  aria-hidden="true"
                >
                  {set.reps ?? '—'}
                </span>
                <span className="k-cell__plan" aria-hidden="true">
                  /{set.target}
                </span>
                <span className="visually-hidden">{fightResultTexts.setSpoken(round + 1, set.reps, set.target)}</span>
              </p>
            ))}
          </div>
          {sums && (
            <p className="k-grid__total">
              <span className="visually-hidden">{fightEditorTexts.exerciseTotal(exercise.name)}: </span>
              {fightReps([{ exercise, sets }]).done}
            </p>
          )}
          <span className="k-grid__end" />
        </div>
      ))}
      <div className="k-grid__row k-grid__row--foot">
        <p className="k-grid__lead k-grid__caption" aria-hidden="true">
          {fightResultTexts.roundsCaption}
        </p>
        <div className="k-grid__cells">
          {outcomes.map((round, index) => (
            <p key={index} className={`k-grid__outcome k-grid__outcome--${round}`}>
              <span aria-hidden="true">{outcomeTexts[round].symbol}</span>
              <span className="visually-hidden">{fightResultTexts.roundOutcome(index + 1, round)}</span>
            </p>
          ))}
        </div>
        {sums && <span className="k-grid__total" />}
        <span className="k-grid__end" />
      </div>
    </section>
  );
}
