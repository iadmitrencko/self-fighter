import { useCallback, useId } from 'react';
import { Link } from 'react-router';
import type { ExerciseRef } from '../../domain/catalog/exercise';
import { localDate } from '../../domain/kozak/calendar';
import { goalExercises, goalLeft, goalStatus, type TrackedGoal } from '../../domain/kozak/goals';
import { formatCalendarDay, formatCount } from '../../i18n/format';
import { goalTexts, kozakTexts } from '../../i18n/kozak';
import { ErrorNotice } from '../components/notices';
import { useGame } from '../game';
import { useLoad } from '../useLoad';
import { kozakPaths } from './paths';
import { Badge, Bar, KozakIcon } from './parts';
import { useNow } from './record';

/**
 * §24.13: the goals in progress under the cossack, each with the repetitions the fights have brought
 * it. The section «Цілі», a section of the game like the others, keeps them all and sets and removes
 * them (GoalsScreen.tsx). `catalog` gives the exercises their names now.
 */
export function GoalsCard({ catalog }: { catalog: readonly ExerciseRef[] }) {
  const { storage } = useGame();
  const today = useToday();
  const listGoals = useCallback(() => storage.goals.list(), [storage]);
  const [goals, reload] = useLoad(listGoals);
  const titleId = useId();
  const all = goals.status === 'ready' ? goals.value : [];
  const active = all.filter((goal) => goalStatus(goal) === 'active');

  return (
    <section className="k-card k-goals" aria-labelledby={titleId}>
      <h2 id={titleId} className="k-section-title">
        <KozakIcon name="target" className="k-section-title__icon" />
        {goalTexts.title}
      </h2>
      {goals.status === 'loading' && (
        <p className="k-loading" role="status">
          {kozakTexts.loading}
        </p>
      )}
      {goals.status === 'failed' && <ErrorNotice error={goals.error} onRetry={reload} />}
      {goals.status === 'ready' && active.length === 0 && (
        <p className="k-card__text">
          {all.length === 0 ? (
            <>
              <Link to={kozakPaths.goals}>{goalTexts.setFirst}</Link>
              {goalTexts.setFirstRest}
            </>
          ) : (
            <>
              {goalTexts.allReached} <Link to={kozakPaths.goals}>{goalTexts.setNew}</Link>
              {goalTexts.setNewRest}
            </>
          )}
        </p>
      )}
      {active.length > 0 && (
        <ul className="k-goals__list" role="list">
          {active.map((goal) => (
            <GoalTile key={goal.id} goal={goal} catalog={catalog} today={today} where="cossack" />
          ))}
        </ul>
      )}
    </section>
  );
}

// The day of the player now, for the days of the goals (§24.12).
export function useToday(): string {
  const { timeZone } = useGame();

  return localDate(useNow(), timeZone);
}

/**
 * A goal: its exercises and the repetitions done of the target with a bar. A goal reached stays at its
 * target. In the section of the goals it says as well since when it counts and what is left, or when
 * the fights reached it, and has a bin; under the cossack it keeps to the numbers.
 */
export function GoalTile({
  goal,
  catalog,
  today,
  where,
  onRemove,
}: {
  goal: TrackedGoal;
  catalog: readonly ExerciseRef[];
  today: string;
  // The card on the screen of the cossack, under its title, or the section of the goals.
  where: 'cossack' | 'goals';
  onRemove?: () => void;
}) {
  const { timeZone } = useGame();
  const names = goalTexts.names(goalExercises(goal, catalog).map(({ name }) => name));
  const day = (instant: string) => formatCalendarDay(localDate(instant, timeZone), today);
  const Heading = where === 'goals' ? 'h2' : 'h3';

  return (
    <li className={goal.achievedAt === null ? 'k-goal' : 'k-goal k-goal--done'}>
      <div className="k-goal__head">
        <Heading className="k-goal__name">{names}</Heading>
        {onRemove !== undefined && (
          <button type="button" className="k-goal__remove" aria-label={goalTexts.remove(names, goal.target)} onClick={onRemove}>
            <KozakIcon name="trash" className="k-goal__remove-icon" />
          </button>
        )}
      </div>
      {/* §24.10: both numbers as the numbers of the statistics. */}
      <p className="k-goal__count">
        <b className="k-goal__num">{formatCount(goal.reps)}</b> {goalTexts.of} <b className="k-goal__num">{formatCount(goal.target)}</b>{' '}
        {goalTexts.repsOf(goal.target)}
      </p>
      <Bar value={goal.reps} max={goal.target} label={goalTexts.bar(names)} />
      {where === 'goals' &&
        (goal.achievedAt === null ? (
          <p className="k-goal__meta">
            {goalTexts.since(day(goal.createdAt))} · {goalTexts.left(goalLeft(goal))}
          </p>
        ) : (
          <p className="k-goal__meta">
            <Badge tone="done">{goalTexts.achieved}</Badge> {day(goal.achievedAt)}
          </p>
        ))}
    </li>
  );
}
