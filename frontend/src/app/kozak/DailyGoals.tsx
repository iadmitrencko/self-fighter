import { useCallback, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { ExerciseRef } from '../../domain/catalog/exercise';
import { gridTotals, roundsOf } from '../../domain/config/grid';
import { tallyTotal } from '../../domain/config/tally';
import type { ArenaConfig } from '../../domain/config/types';
import { dailyPlan, dailyTally, dayOutcome, goalWeek, nextGoalDay, type DailyGoal } from '../../domain/kozak/daily';
import type { GameRecord } from '../../domain/kozak/record';
import { dailyTexts, energyStatus, fightBriefingTexts, formatWait, goalTexts, kozakTexts } from '../../i18n/kozak';
import { ErrorNotice } from '../components/notices';
import { useGame } from '../game';
import { useLoad } from '../useLoad';
import { startFight, type FightRefusal } from './fight/start';
import { useToday } from './Goals';
import { kozakPaths } from './paths';
import { Badge, EnergyCost, KozakIcon } from './parts';
import { useCossack, useNow } from './record';

const NO_DAYS: readonly string[] = [];

// The days a fight of the goal was won, as the record of the cossack counts them.
export function wonDays(record: GameRecord, goal: DailyGoal): readonly string[] {
  return record.daily[goal.id] ?? NO_DAYS;
}

// The repetitions a fight asks for in all: every set of its rounds, or every count.
function planReps(plan: ArenaConfig): number {
  return plan.mode === 'fight' ? gridTotals({ exercises: plan.exercises, rounds: roundsOf(plan) }).reps : tallyTotal(plan);
}

/**
 * §24.14: the daily goals under the cossack, each with what today asks of it and the way to its fight.
 * The card stands only while the player has a daily goal; the section «Цілі» keeps them all, sets and
 * removes them (GoalsScreen.tsx).
 */
export function DailyCard({ record, catalog }: { record: GameRecord; catalog: readonly ExerciseRef[] }) {
  const { storage } = useGame();
  const today = useToday();
  const listGoals = useCallback(() => storage.dailyGoals.list(), [storage]);
  const [goals, reload] = useLoad(listGoals);
  const titleId = useId();

  if (goals.status === 'loading' || (goals.status === 'ready' && goals.value.length === 0)) {
    return null;
  }

  return (
    <section className="k-card k-goals" aria-labelledby={titleId}>
      <h2 id={titleId} className="k-section-title">
        <KozakIcon name="fight" className="k-section-title__icon" />
        {dailyTexts.title}
      </h2>
      {goals.status === 'failed' ? (
        <ErrorNotice error={goals.error} onRetry={reload} />
      ) : (
        <ul className="k-goals__list" role="list">
          {goals.value.map((goal) => (
            <DailyTile key={goal.id} goal={goal} won={wonDays(record, goal)} catalog={catalog} today={today} where="cossack" />
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * A daily goal: the exercises of its fight, the kind and size of the fight with its days, the days of
 * the goal this week, and what today asks: its fight with the way to it, the day won, or the next day
 * of the goal. In the section of the goals it says as well how many days were won and lost, and has a bin.
 */
export function DailyTile({
  goal,
  won,
  catalog,
  today,
  where,
  onRemove,
}: {
  goal: DailyGoal;
  // The days a fight of the goal was won.
  won: readonly string[];
  catalog: readonly ExerciseRef[];
  today: string;
  // The card on the screen of the cossack, or the section of the goals.
  where: 'cossack' | 'goals';
  onRemove?: () => void;
}) {
  const { timeZone } = useGame();
  const plan = dailyPlan(goal, catalog);
  const names = goalTexts.names(plan.exercises.map(({ name }) => name));
  const now = dayOutcome(goal, won, today, today, timeZone);
  const next = nextGoalDay(goal, today);
  const { wins, losses } = dailyTally(goal, won, today, timeZone);

  return (
    <li className={now === 'won' ? 'k-goal k-daily__goal k-goal--done' : 'k-goal k-daily__goal'}>
      <div className="k-goal__head">
        <h3 className="k-goal__name">{names}</h3>
        {onRemove !== undefined && (
          <button type="button" className="k-goal__remove" aria-label={dailyTexts.remove(names, goal.days)} onClick={onRemove}>
            <KozakIcon name="trash" className="k-goal__remove-icon" />
          </button>
        )}
      </div>
      <p className="k-goal__meta">
        {dailyTexts.plan(plan.mode, plan.mode === 'fight' ? roundsOf(plan) : 0, planReps(plan))} · {dailyTexts.days(goal.days)}
      </p>
      <ol className="k-daily__week" aria-label={dailyTexts.week}>
        {goalWeek(goal, won, today, timeZone).map(({ date, weekday, outcome }) => (
          <li key={date} className={`k-daily__day k-daily__day--${outcome}`}>
            <span aria-hidden="true">{dailyTexts.weekday(weekday)}</span>
            {outcome === 'won' && <KozakIcon name="check" className="k-daily__day-icon" />}
            <span className="visually-hidden">{dailyTexts.dayOutcome(weekday, outcome)}</span>
          </li>
        ))}
      </ol>
      {where === 'goals' && <p className="k-goal__meta">{dailyTexts.tally(wins, losses)}</p>}
      {now === 'due' ? (
        <GoalFight goal={goal} plan={plan} />
      ) : now === 'won' ? (
        <p className="k-goal__meta">
          <Badge tone="done">{dailyTexts.won}</Badge>
        </p>
      ) : (
        next !== null && <p className="k-goal__meta">{dailyTexts.next(next)}</p>
      )}
    </li>
  );
}

/**
 * §24.14: the fight of the goal today. «До бою» starts it at once and opens the battle: the goal keeps
 * its fight as it was set, so there is nothing to look over first. Without energy the button waits as on
 * the briefing, and a fight of the goal left in the middle comes back instead of a new one. Until the
 * record of the cossack tells the energy, the button waits too.
 */
function GoalFight({ goal, plan }: { goal: DailyGoal; plan: ArenaConfig }) {
  const game = useGame();
  const { storage, analytics } = game;
  const { cossack } = useCossack();
  const navigate = useNavigate();
  const now = useNow();
  const [refusal, setRefusal] = useState<FightRefusal | null>(null);
  const session = storage.gameSessions.fight.load();
  const energy = cossack.status === 'ready' ? cossack.value.energy('fight', now) : null;

  const start = () => {
    if (cossack.status !== 'ready') {
      return;
    }
    const refused = startFight(game, cossack.value, plan, goal.id);

    if (refused !== null) {
      setRefusal(refused);

      return;
    }
    analytics.track({ name: 'workout_started', mode: plan.mode });
    void navigate(kozakPaths.fightBattle);
  };

  return (
    <>
      <div className="k-daily__today">
        <p className="k-daily__due">{dailyTexts.due}</p>
        {session?.dailyGoal === goal.id ? (
          <Link className="k-button k-button--primary" to={kozakPaths.fightBattle}>
            {fightBriefingTexts.resume}
          </Link>
        ) : energy?.value === 0 ? (
          <div className="k-refusal">
            <button type="button" className="k-button k-button--locked" disabled>
              <KozakIcon name="lock" className="k-button__icon" />
              {fightBriefingTexts.noEnergy}
            </button>
            <p className="k-refusal__text">{energyStatus.empty(formatWait(Date.parse(energy.nextAt ?? now.toISOString()) - now.getTime()))}</p>
          </div>
        ) : (
          <button type="button" className="k-button k-button--primary" disabled={energy === null} onClick={start}>
            {dailyTexts.fight} <EnergyCost />
          </button>
        )}
      </div>
      {/* One fight goes at a time, so another one left in the middle stops this one. The energy may
          also have run out since the screen counted it, in another tab. */}
      {refusal !== null && (
        <div className="notice notice--warning" role="alert">
          <p>{refusal === 'busy' ? fightBriefingTexts.busy : fightBriefingTexts.refusal}</p>
          {refusal === 'busy' && (
            <Link className="k-button k-button--secondary" to={kozakPaths.fightBattle}>
              {fightBriefingTexts.resume}
            </Link>
          )}
        </div>
      )}
    </>
  );
}

// While the daily goals load, the section says so as the long-term goals do.
export function DailyLoading() {
  return (
    <p className="k-loading" role="status">
      {kozakTexts.loading}
    </p>
  );
}
