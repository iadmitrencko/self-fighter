import { useCallback, useId, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { newDailyGoal, validateDailyDraft, WEEKDAYS, type Weekday } from '../../domain/kozak/daily';
import { dailyTexts, fightEditorTexts } from '../../i18n/kozak';
import { storageMessages } from '../../i18n/uk';
import type { CustomExercise, Settings } from '../../storage/contract';
import type { StorageErrorCode } from '../../storage/errors';
import { Loading, MemoryWarning } from '../components/notices';
import { Title } from '../components/Screen';
import { useGame } from '../game';
import { errorCode, useLoad } from '../useLoad';
import { draftConfig, restoreDraft } from './fight/FightPlan';
import { draftTotals, PlanEditor } from './fight/PlanEditor';
import { kozakPaths } from './paths';
import { KozakScreen } from './parts';

/**
 * §24.14: a new daily goal: a fight put together as in the editor of a fight, in rounds or as a count,
 * and the days of the week to win it on. It starts from the last fight of the player, which it leaves
 * as it was, and on every day of the week.
 */
export function DailyGoalScreen() {
  const { storage } = useGame();
  const listCustom = useCallback(() => storage.exercises.list(), [storage]);
  const [custom, reloadCustom] = useLoad(listCustom);
  const loadSaved = useCallback(() => storage.settings.get().catch((): Settings => ({})), [storage]);
  const [saved] = useLoad(loadSaved);

  if (saved.status !== 'ready' || custom.status === 'loading') {
    return (
      <KozakScreen title={dailyTexts.create}>
        <Loading />
      </KozakScreen>
    );
  }

  return (
    <DailyGoalForm
      saved={saved.value}
      custom={custom.status === 'ready' ? custom.value : []}
      customError={custom.status === 'failed' ? custom.error : null}
      reloadCustom={reloadCustom}
    />
  );
}

function DailyGoalForm({
  saved,
  custom,
  customError,
  reloadCustom,
}: {
  saved: Settings;
  custom: readonly CustomExercise[];
  customError: StorageErrorCode | null;
  reloadCustom: () => void;
}) {
  const { storage, deps, exercises: readyMade } = useGame();
  const navigate = useNavigate();
  const catalog = useMemo(() => [...readyMade, ...custom], [readyMade, custom]);
  const [draft, setDraft] = useState(() => restoreDraft(saved, catalog, readyMade));
  const [days, setDays] = useState<readonly Weekday[]>(WEEKDAYS);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<StorageErrorCode | null>(null);
  const errorsId = useId();
  const validation = validateDailyDraft({ plan: draftConfig(draft), days });
  const errors = submitted && !validation.ok ? validation.errors : [];
  const toggle = (day: Weekday) => setDays((current) => (current.includes(day) ? current.filter((other) => other !== day) : [...current, day]));

  async function save() {
    setSubmitted(true);

    if (!validation.ok || saving) {
      return;
    }
    setSaving(true);
    setFailure(null);

    try {
      await storage.dailyGoals.save(newDailyGoal(deps.newId(), validation.plan, validation.days, deps.now()));
      void navigate(kozakPaths.goals);
    } catch (error) {
      setFailure(errorCode(error));
      setSaving(false);
    }
  }

  return (
    <KozakScreen title={dailyTexts.create} className="k-editor k-daily-form">
      <header className="k-head">
        <Title className="k-title">{dailyTexts.create}</Title>
        <p className="k-lead">{dailyTexts.createLead}</p>
      </header>
      <MemoryWarning />
      {customError !== null && <p className="notice notice--warning">{fightEditorTexts.customFailed}</p>}
      {/* No form: the dialogs of the exercises have forms of their own, and a number typed in the grid
          is no reason to set the goal. */}
      <div className="k-daily-form__body">
        <PlanEditor draft={draft} onChange={setDraft} catalog={catalog} custom={custom} reloadCustom={reloadCustom} />
        <fieldset className="k-filter" aria-describedby={errors.length > 0 ? errorsId : undefined}>
          <legend className="k-filter__legend">{dailyTexts.dayPicker}</legend>
          <div className="k-filter__options">
            {WEEKDAYS.map((day) => (
              <label key={day} className="k-chip k-daily-form__day">
                <input
                  type="checkbox"
                  className="k-chip__input"
                  checked={days.includes(day)}
                  aria-label={dailyTexts.weekdayName(day)}
                  onChange={() => toggle(day)}
                />
                <span aria-hidden="true">{dailyTexts.weekday(day)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="hint">{dailyTexts.counts}</p>
        {(errors.length > 0 || failure !== null) && (
          <div id={errorsId} className="field-errors" role="alert">
            {errors.map((code) => (
              <p key={code}>{dailyTexts.errors[code]}</p>
            ))}
            {failure !== null && <p>{storageMessages[failure]}</p>}
          </div>
        )}
        <div className="k-editor__bar">
          <p className="k-editor__totals">{draftTotals(draft)}</p>
          <div className="k-daily-form__actions">
            <Link className="k-button k-button--secondary" to={kozakPaths.goals}>
              {dailyTexts.cancel}
            </Link>
            <button type="button" className="k-button k-button--primary" disabled={saving} onClick={() => void save()}>
              {dailyTexts.save}
            </button>
          </div>
        </div>
      </div>
    </KozakScreen>
  );
}
