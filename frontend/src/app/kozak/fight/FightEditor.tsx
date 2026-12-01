import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { addExercise, gridTotals, removeExercise, renameExercise } from '../../../domain/config/grid';
import { fightEditorTexts } from '../../../i18n/kozak';
import { Title } from '../../components/Screen';
import { MemoryWarning } from '../../components/notices';
import { kozakPaths } from '../paths';
import { KozakScreen } from '../parts';
import { AddExerciseDialog } from './AddExerciseDialog';
import { FightGrid } from './FightGrid';
import { useFightPlan } from './FightPlan';

/**
 * §6.2, §11: the editor of a fight, resesign/Main.dc.html: the grid of exercises and rounds takes the
 * whole width, and a bar under it keeps the sums of the fight in view with «Готово», which leads back
 * to the briefing. The fight is kept however the player leaves: by «Готово», by a section of the
 * game or by the back of the browser.
 */
export function FightEditor() {
  const { grid, setGrid, catalog, custom, customError, reloadCustom, keep } = useFightPlan();
  const [adding, setAdding] = useState(false);
  const totals = gridTotals(grid);

  useEffect(() => keep, [keep]);

  return (
    <KozakScreen title={fightEditorTexts.title} className="k-editor">
      <header className="k-head">
        <Title className="k-title">{fightEditorTexts.title}</Title>
        <p className="k-lead">{fightEditorTexts.lead}</p>
      </header>
      <MemoryWarning />
      {customError !== null && <p className="notice notice--warning">{fightEditorTexts.customFailed}</p>}
      <FightGrid grid={grid} onChange={setGrid} onAdd={() => setAdding(true)} />
      <div className="k-editor__bar">
        <p className="k-editor__totals">{fightEditorTexts.totals(grid.exercises.length, grid.rounds, totals.reps)}</p>
        <Link className="k-button k-button--primary k-editor__done" to={kozakPaths.fight}>
          {fightEditorTexts.done}
        </Link>
      </div>
      {adding && (
        <AddExerciseDialog
          catalog={catalog}
          custom={custom}
          taken={grid.exercises.map(({ id }) => id)}
          onPick={(exercise) => {
            setGrid((current) => addExercise(current, exercise));
            setAdding(false);
          }}
          onRenamed={(exercise) => setGrid((current) => renameExercise(current, exercise))}
          onDeleted={(id) => setGrid((current) => removeExercise(current, id))}
          onCustomChanged={reloadCustom}
          onClose={() => setAdding(false)}
        />
      )}
    </KozakScreen>
  );
}
