import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useLocation, useSearchParams } from 'react-router';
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
import { goalTexts } from '../../i18n/kozak';
import { commonTexts, storageMessages } from '../../i18n/uk';
import type { StorageErrorCode } from '../../storage/errors';
import { ConfirmDialog, Dialog } from '../components/Dialog';
import { ErrorNotice } from '../components/notices';
import { Title } from '../components/Screen';
import { useGame } from '../game';
import { errorCode, useLoad } from '../useLoad';
import { GoalTile, useToday } from './Goals';
import { FilterGroup, KozakIcon, KozakScreen } from './parts';

const STATUSES: readonly GoalStatus[] = ['active', 'reached'];

// The filter lives in the address of the screen, ?status=active|reached; what it cannot read is none.
function statusOf(params: URLSearchParams): GoalStatus | null {
  return STATUSES.find((status) => status === params.get('status')) ?? null;
}

/**
 * §24.13: the section «Цілі»: every goal of the player, those in progress first, with a filter of
 * those in progress and those reached; the way to set a new goal and to remove one. The screen of
 * the cossack shows the goals in progress (Goals.tsx).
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
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<TrackedGoal | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<StorageErrorCode | null>(null);
  // The goals removed here leave at once, before the list comes again.
  const [gone, setGone] = useState<readonly string[]>([]);
  const title = useRef<HTMLHeadingElement>(null);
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

  const kept = goals.status === 'ready' ? goals.value.filter(({ id }) => !gone.includes(id)) : [];
  const shown = goalsInProgressFirst(kept).filter((goal) => status === null || goalStatus(goal) === status);

  return (
    <KozakScreen title={goalTexts.title} className="k-goals-screen">
      <header className="k-goals-screen__head">
        <div className="k-head">
          <Title ref={title} className="k-title">
            {goalTexts.title}
          </Title>
          <p className="k-lead">{goalTexts.lead}</p>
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
      </header>
      <FilterGroup
        legend={goalTexts.filter}
        name="status"
        value={status}
        options={STATUSES.map((value) => ({ value, label: goalTexts.statuses[value] }))}
        onChange={choose}
      />
      {failure !== null && <ErrorNotice error={failure} />}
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
