import { useState, type Dispatch, type SetStateAction } from 'react';
import type { ExerciseRef } from '../../../domain/catalog/exercise';
import { addExercise, gridTotals, removeExercise, renameExercise } from '../../../domain/config/grid';
import { addTallyExercise, removeTallyExercise, renameTallyExercise, tallyTotal } from '../../../domain/config/tally';
import type { ArenaMode } from '../../../domain/config/types';
import { fightEditorTexts } from '../../../i18n/kozak';
import type { CustomExercise } from '../../../storage/contract';
import { AddExerciseDialog } from './AddExerciseDialog';
import { FightGrid } from './FightGrid';
import type { PlanDraft } from './FightPlan';
import { TallyGrid } from './TallyGrid';

const KINDS: readonly ArenaMode[] = ['fight', 'tally'];

/**
 * §6.2, §6.6: a fight as the player puts it together: its kind, «Раунди» or «Набір кількості», and
 * the grid of rounds or the count of every exercise. Each kind keeps its own exercises while the
 * player switches. A custom exercise made, renamed or deleted here changes both. The editor of the
 * fight and the screen of a new daily goal (§24.14) put a fight together alike.
 */
export function PlanEditor({
  draft,
  onChange,
  catalog,
  custom,
  reloadCustom,
}: {
  draft: PlanDraft;
  onChange: Dispatch<SetStateAction<PlanDraft>>;
  catalog: readonly ExerciseRef[];
  custom: readonly CustomExercise[];
  reloadCustom: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const exercises = draft.mode === 'fight' ? draft.grid.exercises : draft.tally.exercises;

  return (
    <>
      <fieldset className="k-filter">
        <legend className="k-filter__legend">{fightEditorTexts.kind}</legend>
        <div className="k-filter__options">
          {KINDS.map((mode) => (
            <label key={mode} className="k-chip">
              <input
                type="radio"
                name="kind"
                className="k-chip__input"
                checked={draft.mode === mode}
                onChange={() => onChange((current) => ({ ...current, mode }))}
              />
              {fightEditorTexts.kinds[mode]}
            </label>
          ))}
        </div>
      </fieldset>
      {draft.mode === 'fight' ? (
        <FightGrid grid={draft.grid} onChange={(grid) => onChange((current) => ({ ...current, grid }))} onAdd={() => setAdding(true)} />
      ) : (
        <TallyGrid plan={draft.tally} onChange={(tally) => onChange((current) => ({ ...current, tally }))} onAdd={() => setAdding(true)} />
      )}
      {adding && (
        <AddExerciseDialog
          catalog={catalog}
          custom={custom}
          taken={exercises.map(({ id }) => id)}
          onPick={(exercise) => {
            onChange((current) =>
              current.mode === 'fight'
                ? { ...current, grid: addExercise(current.grid, exercise) }
                : { ...current, tally: addTallyExercise(current.tally, exercise) },
            );
            setAdding(false);
          }}
          onRenamed={(exercise) =>
            onChange((current) => ({
              ...current,
              grid: renameExercise(current.grid, exercise),
              tally: renameTallyExercise(current.tally, exercise),
            }))
          }
          onDeleted={(id) =>
            onChange((current) => ({ ...current, grid: removeExercise(current.grid, id), tally: removeTallyExercise(current.tally, id) }))
          }
          onCustomChanged={reloadCustom}
          onClose={() => setAdding(false)}
        />
      )}
    </>
  );
}

// The sums of the fight in a line: «2 вправи · 3 раунди · 60 повторів» or «2 вправи · 60 повторів».
export function draftTotals({ mode, grid, tally }: PlanDraft): string {
  return mode === 'fight'
    ? fightEditorTexts.totals(grid.exercises.length, grid.rounds, gridTotals(grid).reps)
    : fightEditorTexts.tallyTotals(tally.exercises.length, tallyTotal(tally));
}
