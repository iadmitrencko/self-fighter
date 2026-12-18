import { useId, type CSSProperties } from 'react';
import { TALLY_TARGET_MAX, TALLY_TARGET_MIN } from '../../../domain/config/limits';
import { canAddTallyExercise, removeTallyExercise, setTarget, tallyTotal, type TallyPlan } from '../../../domain/config/tally';
import { fightEditorTexts } from '../../../i18n/kozak';
import { KozakIcon } from '../parts';
import { RepsCell } from './FightGrid';

/**
 * §6.6: a fight of «набір кількості»: every exercise in a row with the repetitions to reach in it, in
 * the grid of a fight of one column (FightGrid.tsx), so both kinds look and change alike. With two
 * exercises or more the sum of the fight stands under them.
 */
export function TallyGrid({ plan, onChange, onAdd }: { plan: TallyPlan; onChange: (plan: TallyPlan) => void; onAdd: () => void }) {
  const hintId = useId();

  return (
    <section className="k-grid" aria-label={fightEditorTexts.tallyList} data-rounds={1} style={{ '--rounds': 1 } as CSSProperties}>
      {plan.exercises.map((exercise, row) => (
        <div key={exercise.id} className="k-grid__row">
          <p className="k-grid__lead k-grid__exercise">
            <span className="k-grid__index" aria-hidden="true">
              {String(row + 1).padStart(2, '0')}
            </span>
            <span className="k-grid__name">{exercise.name}</span>
          </p>
          <div className="k-grid__cells">
            <RepsCell
              label={fightEditorTexts.target(exercise.name)}
              less={fightEditorTexts.targetLess(exercise.name)}
              more={fightEditorTexts.targetMore(exercise.name)}
              min={TALLY_TARGET_MIN}
              max={TALLY_TARGET_MAX}
              reps={exercise.target}
              hintId={hintId}
              onChange={(value) => onChange(setTarget(plan, exercise.id, value))}
            />
          </div>
          <button
            type="button"
            className="k-grid__end k-grid__remove"
            aria-label={fightEditorTexts.removeExercise(exercise.name)}
            onClick={() => onChange(removeTallyExercise(plan, exercise.id))}
          >
            <KozakIcon name="close" className="k-grid__remove-icon" />
          </button>
        </div>
      ))}
      {plan.exercises.length > 1 && (
        <div className="k-grid__row k-grid__row--foot">
          <p className="k-grid__lead k-grid__caption" aria-hidden="true">
            {fightEditorTexts.roundsTotal}
          </p>
          <div className="k-grid__cells">
            <p className="k-grid__sum k-grid__sum--grand">
              <span className="visually-hidden">{fightEditorTexts.grandTotal}: </span>
              {tallyTotal(plan)}
            </p>
          </div>
          <span className="k-grid__end" />
        </div>
      )}
      <div className="k-grid__more">
        <button type="button" className="k-grid__add" disabled={!canAddTallyExercise(plan)} onClick={onAdd}>
          <KozakIcon name="plus" className="k-grid__add-icon" />
          {fightEditorTexts.addExercise}
        </button>
        {plan.exercises.length > 0 && (
          <p id={hintId} className="k-grid__hint">
            {fightEditorTexts.tallyHint}
          </p>
        )}
      </div>
    </section>
  );
}
