import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { ExerciseRef } from '../../domain/catalog/exercise';
import {
  clampGoalTarget,
  GOAL_TARGET_DEFAULT,
  goalsInProgressFirst,
  goalStatus,
  newGoal,
  validateGoalDraft,
  type GoalStatus,
  type TrackedGoal,
} from '../../domain/kozak/goals';
import type { DailyGoal } from '../../domain/kozak/daily';
import { dailyTexts, goalTexts } from '../../i18n/kozak';
import { commonTexts, storageMessages } from '../../i18n/uk';
import type { StorageErrorCode } from '../../storage/errors';
import { ConfirmDialog, Dialog } from '../components/Dialog';
import { ErrorNotice } from '../components/notices';
import { Title } from '../components/Screen';
import { useGame } from '../game';
import { errorCode, useLoad } from '../useLoad';
import { DailyLoading, DailyTile, wonDays } from './DailyGoals';
import { GoalTile, useToday } from './Goals';
import { kozakPaths } from './paths';
import { FilterGroup, KozakIcon, KozakScreen } from './parts';
import { useCossack } from './record';

const STATUSES: readonly GoalStatus[] = ['active', 'reached'];

// The filter lives in the address of the screen, ?status=active|reached; what it cannot read is none.
function statusOf(params: URLSearchParams): GoalStatus | null {
  return STATUSES.find((status) => status === params.get('status')) ?? null;
}

/**
 * §24.13, §24.14: the section «Цілі»: the daily goals of the player with the way to a new one, then
 * every goal of a number of repetitions, those in progress first, with a filter of those in progress
 * and those reached and the way to set a new one. Each goal may be removed. The screen of the cossack
 * shows the daily goals (DailyGoals.tsx) and the goals in progress (Goals.tsx).
 */
export function GoalsScreen() {
  const { storage, exercises: readyMade } = useGame();
  const today = useToday();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  // The radios answer at once and the address follows them, as in the history (HistoryScreen.tsx).
  const [status, setStatus] = useState(() => statusOf(params));
  const [address, setAddress] = useState(location.key);

  if (address !== location.key) {
    setAddress(location.key);
    setStatus(statusOf(params));
  }
  const listCustom = useCallback(() => storage.exercises.list(), [storage]);
  const [custom] = useLoad(listCustom);
  // Until the exercises of the player arrive, the ready-made ones stand alone.
  const catalog: readonly ExerciseRef[] = custom.status === 'ready' ? [...readyMade, ...custom.value] : readyMade;
  const listGoals = useCallback(() => storage.goals.list(), [storage]);
  const [goals, reload] = useLoad(listGoals);
  const listDaily = useCallback(() => storage.dailyGoals.list(), [storage]);
  const [daily, reloadDaily] = useLoad(listDaily);
  const { cossack } = useCossack();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<TrackedGoal | null>(null);
  const [removingDaily, setRemovingDaily] = useState<DailyGoal | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<StorageErrorCode | null>(null);
  // The goals removed here leave at once, before the list comes again.
  const [gone, setGone] = useState<readonly string[]>([]);
  const title = useRef<HTMLHeadingElement>(null);
  const dailyId = useId();
  const totalId = useId();
  // The bin of a goal removed leaves with it, so the focus goes to the title of the screen once the
  // dialog has given it back to that bin.
  const refocus = useRef(false);

  useEffect(() => {
    if (refocus.current) {
      refocus.current = false;
      title.current?.focus();
    }
  });

  const choose = (next: GoalStatus | null) => {
    setStatus(next);
    void setParams(next === null ? {} : { status: next }, { replace: true });
  };

  async function remove(goal: TrackedGoal) {
    setBusy(true);
    setFailure(null);

    try {
      await storage.goals.remove(goal.id);
      refocus.current = true;
      setGone((ids) => [...ids, goal.id]);
      setRemoving(null);
      reload();
    } catch (error) {
      setFailure(errorCode(error));
      setRemoving(null);
    } finally {
      setBusy(false);
    }
  }

  async function removeDaily(goal: DailyGoal) {
    setBusy(true);
    setFailure(null);

    try {
      await storage.dailyGoals.remove(goal.id);
      refocus.current = true;
      setGone((ids) => [...ids, goal.id]);
      setRemovingDaily(null);
      reloadDaily();
    } catch (error) {
      setFailure(errorCode(error));
      setRemovingDaily(null);
    } finally {
      setBusy(false);
    }
  }

  const kept = goals.status === 'ready' ? goals.value.filter(({ id }) => !gone.includes(id)) : [];
  const shown = goalsInProgressFirst(kept).filter((goal) => status === null || goalStatus(goal) === status);
  const dailyKept = daily.status === 'ready' ? daily.value.filter(({ id }) => !gone.includes(id)) : [];
  // The days won come with the record of the cossack; without it no day of a goal is won yet.
  const record = cossack.status === 'ready' ? cossack.value.record : null;

  return (
    <KozakScreen title={goalTexts.title} className="k-goals-screen">
      <header className="k-head">
        <Title ref={title} className="k-title">
          {goalTexts.title}
        </Title>
        <p className="k-lead">{goalTexts.lead}</p>
      </header>
      {failure !== null && <ErrorNotice error={failure} />}
      <section className="k-goals-screen__part" aria-labelledby={dailyId}>
        <div className="k-goals-screen__head">
          <div className="k-goals-screen__intro">
            <h2 id={dailyId} className="k-section-title">
              {dailyTexts.title}
            </h2>
            <p className="k-card__text">{dailyTexts.lead}</p>
          </div>
          <Link className="k-button k-button--primary" to={kozakPaths.dailyGoalNew}>
            <KozakIcon name="plus" className="k-button__icon" />
            {dailyTexts.add}
          </Link>
        </div>
        {daily.status === 'loading' && <DailyLoading />}
        {daily.status === 'failed' && <ErrorNotice error={daily.error} onRetry={reloadDaily} />}
        {daily.status === 'ready' &&
          (dailyKept.length === 0 ? (
            <p className="k-card k-goals-screen__empty">{dailyTexts.empty}</p>
          ) : (
            <ul className="k-goals__list" role="list">
              {dailyKept.map((goal) => (
                <DailyTile
                  key={goal.id}
                  goal={goal}
                  won={record === null ? [] : wonDays(record, goal)}
                  catalog={catalog}
                  today={today}
                  where="goals"
                  onRemove={() => setRemovingDaily(goal)}
                />
              ))}
            </ul>
          ))}
      </section>
      <section className="k-goals-screen__part" aria-labelledby={totalId}>
        <div className="k-goals-screen__head">
          <div className="k-goals-screen__intro">
            <h2 id={totalId} className="k-section-title">
              {goalTexts.totalTitle}
            </h2>
            <p className="k-card__text">{goalTexts.totalLead}</p>
          </div>
          <button
            type="button"
            className="k-button k-button--primary"
            onClick={() => {
              setFailure(null);
              setAdding(true);
            }}
          >
            <KozakIcon name="plus" className="k-button__icon" />
            {goalTexts.add}
          </button>
        </div>
        <FilterGroup
          legend={goalTexts.filter}
          name="status"
          value={status}
          options={STATUSES.map((value) => ({ value, label: goalTexts.statuses[value] }))}
          onChange={choose}
        />
        {goals.status === 'loading' && (
          <p className="k-loading" role="status">
            {commonTexts.loading}
          </p>
        )}
        {goals.status === 'failed' && <ErrorNotice error={goals.error} onRetry={reload} />}
        {goals.status === 'ready' &&
          (shown.length === 0 ? (
            <p className="k-card k-goals-screen__empty">{status === null ? goalTexts.empty : goalTexts.emptyStatus[status]}</p>
          ) : (
            <ul className="k-goals__list" role="list">
              {shown.map((goal) => (
                <GoalTile key={goal.id} goal={goal} catalog={catalog} today={today} where="goals" onRemove={() => setRemoving(goal)} />
              ))}
            </ul>
          ))}
      </section>
      {adding && (
        <GoalDialog
          catalog={catalog}
          onSaved={() => {
            setAdding(false);
            reload();
          }}
          onClose={() => setAdding(false)}
        />
      )}
      {removing !== null && (
        <ConfirmDialog
          title={goalTexts.removeTitle}
          text={goalTexts.removeText}
          confirm={goalTexts.removeConfirm}
          busy={busy}
          onConfirm={() => void remove(removing)}
          onCancel={() => setRemoving(null)}
        />
      )}
      {removingDaily !== null && (
        <ConfirmDialog
          title={dailyTexts.removeTitle}
          text={dailyTexts.removeText}
          confirm={goalTexts.removeConfirm}
          busy={busy}
          onConfirm={() => void removeDaily(removingDaily)}
          onCancel={() => setRemovingDaily(null)}
        />
      )}
    </KozakScreen>
  );
}

// §24.13: a new goal: how many repetitions, of which exercises together. It counts from now on.
function GoalDialog({ catalog, onSaved, onClose }: { catalog: readonly ExerciseRef[]; onSaved: () => void; onClose: () => void }) {
  const { storage, deps } = useGame();
  const [target, setTarget] = useState(String(GOAL_TARGET_DEFAULT));
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<StorageErrorCode | null>(null);
  const targetId = useId();
  const targetHintId = useId();
  const errorsId = useId();
  // In the order of the catalog.
  const validation = validateGoalDraft({ exercises: catalog.filter(({ id }) => chosen.includes(id)), target });
  const errors = submitted && !validation.ok ? validation.errors : [];
  const toggle = (id: string) =>
    setChosen((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));
  // §4.3: a number beyond the limits stops at the nearest one; an empty field stays empty.
  const settle = () => {
    if (target.trim() !== '') {
      setTarget(String(clampGoalTarget(Number(target))));
    }
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);

    if (!validation.ok || saving) {
      return;
    }
    setTarget(String(validation.target));
    setSaving(true);
    setFailure(null);

    try {
      await storage.goals.save(newGoal(deps.newId(), validation.exercises, validation.target, deps.now()));
      onSaved();
    } catch (error) {
      setFailure(errorCode(error));
      setSaving(false);
    }
  }

  return (
    <Dialog title={goalTexts.create} onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void save(event)}>
        <div className="field">
          <label className="field__label" htmlFor={targetId}>
            {goalTexts.target}
          </label>
          <input
            id={targetId}
            className="input k-goal-form__target"
            type="text"
            inputMode="numeric"
            enterKeyHint="done"
            autoComplete="off"
            value={target}
            aria-invalid={errors.includes('goal-target-required') || undefined}
            aria-describedby={errors.length > 0 ? `${targetHintId} ${errorsId}` : targetHintId}
            onChange={(event) => setTarget(event.target.value.replace(/\D/g, '').slice(0, 7))}
            onBlur={settle}
          />
          <p id={targetHintId} className="hint">
            {goalTexts.targetHint}
          </p>
        </div>
        <fieldset className="k-goal-form__exercises" aria-describedby={errors.length > 0 ? errorsId : undefined}>
          <legend className="field__label">{goalTexts.exercises}</legend>
          <div className="k-goal-form__options">
            {catalog.map(({ id, name }) => (
              <label key={id} className="k-chip">
                <input type="checkbox" className="k-chip__input" checked={chosen.includes(id)} onChange={() => toggle(id)} />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="hint">{goalTexts.counts}</p>
        {(errors.length > 0 || failure !== null) && (
          <div id={errorsId} className="field-errors" role="alert">
            {errors.map((code) => (
              <p key={code}>{goalTexts.errors[code]}</p>
            ))}
            {failure !== null && <p>{storageMessages[failure]}</p>}
          </div>
        )}
        <div className="dialog__actions">
          <button type="button" className="button button--outline button--large" onClick={onClose}>
            {commonTexts.cancel}
          </button>
          <button type="submit" className="button button--primary button--large" disabled={saving}>
            {goalTexts.add}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
