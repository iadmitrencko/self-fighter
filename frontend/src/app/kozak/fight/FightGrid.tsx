import { useId, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import {
  addRound,
  canAddExercise,
  canAddRound,
  canRemoveRound,
  gridTotals,
  removeExercise,
  removeRound,
  setReps,
  type FightGrid as Grid,
} from '../../../domain/config/grid';
import { SET_REPS_MAX, SET_REPS_MIN } from '../../../domain/config/limits';
import { fightEditorTexts } from '../../../i18n/kozak';
import { KozakIcon } from '../parts';

/**
 * §6.2, resesign/Main.dc.html: the exercises in the rows, the rounds in the columns and the
 * repetitions of a set in every cell. A row keeps its exercise on the left while the rounds fit
 * beside it and puts them under it when they do not, so the grid never scrolls sideways, and the
 * grid is no wider than its rounds need. The sums show only where they add something: of every
 * exercise with two rounds or more, of every round with two exercises or more. The number of rounds
 * changes in the corner, where the rounds begin.
 */
export function FightGrid({ grid, onChange, onAdd }: { grid: Grid; onChange: (grid: Grid) => void; onAdd: () => void }) {
  const totals = gridTotals(grid);
  const rounds = Array.from({ length: grid.rounds }, (_, round) => round);
  const sums = grid.rounds > 1 && grid.exercises.length > 0;
  const roundsId = useId();
  const hintId = useId();

  return (
    <section
      className={sums ? 'k-grid k-grid--sums' : 'k-grid'}
      aria-label={fightEditorTexts.grid}
      data-rounds={grid.rounds}
      style={{ '--rounds': grid.rounds } as CSSProperties}
    >
      <div className="k-grid__row k-grid__row--head">
        <div className="k-grid__lead" role="group" aria-labelledby={roundsId}>
          <span id={roundsId} className="k-grid__caption">
            {fightEditorTexts.roundsLabel}
          </span>
          <span className="k-rounds">
            <button
              type="button"
              className="k-rounds__step"
              aria-label={fightEditorTexts.removeRound}
              disabled={!canRemoveRound(grid)}
              onClick={() => onChange(removeRound(grid, grid.rounds - 1))}
            >
              −
            </button>
            <output className="k-rounds__value">{grid.rounds}</output>
            <button
              type="button"
              className="k-rounds__step"
              aria-label={fightEditorTexts.addRound}
              disabled={!canAddRound(grid)}
              onClick={() => onChange(addRound(grid))}
            >
              +
            </button>
          </span>
        </div>
        <div className="k-grid__cells" aria-hidden="true">
          {rounds.map((round) => (
            <span key={round} className="k-grid__round">
              {fightEditorTexts.round(round + 1)}
            </span>
          ))}
        </div>
        {sums && (
          <span className="k-grid__total k-grid__total--head" aria-hidden="true">
            Σ
          </span>
        )}
        <span className="k-grid__end" />
      </div>
      {grid.exercises.map((exercise, row) => (
        <div key={exercise.id} className="k-grid__row">
          <p className="k-grid__lead k-grid__exercise">
            <span className="k-grid__index" aria-hidden="true">
              {String(row + 1).padStart(2, '0')}
            </span>
            <span className="k-grid__name">{exercise.name}</span>
          </p>
          <div className="k-grid__cells">
            {exercise.sets.map((reps, round) => (
              <RepsCell
                key={round}
                label={fightEditorTexts.cell(exercise.name, round + 1)}
                less={fightEditorTexts.less(exercise.name, round + 1)}
                more={fightEditorTexts.more(exercise.name, round + 1)}
                min={SET_REPS_MIN}
                max={SET_REPS_MAX}
                reps={reps}
                hintId={hintId}
                onChange={(value) => onChange(setReps(grid, exercise.id, round, value))}
              />
            ))}
          </div>
          {sums && (
            <p className="k-grid__total">
              <span className="visually-hidden">{fightEditorTexts.exerciseTotal(exercise.name)}: </span>
              {totals.exercises[row]}
            </p>
          )}
          <button
            type="button"
            className="k-grid__end k-grid__remove"
            aria-label={fightEditorTexts.removeExercise(exercise.name)}
            onClick={() => onChange(removeExercise(grid, exercise.id))}
          >
            <KozakIcon name="close" className="k-grid__remove-icon" />
          </button>
        </div>
      ))}
      {grid.exercises.length > 1 && (
        <div className="k-grid__row k-grid__row--foot">
          <p className="k-grid__lead k-grid__caption" aria-hidden="true">
            {fightEditorTexts.roundsTotal}
          </p>
          <div className="k-grid__cells">
            {totals.rounds.map((total, round) => (
              <p key={round} className="k-grid__sum">
                <span className="visually-hidden">{fightEditorTexts.roundTotal(round + 1)}: </span>
                {total}
              </p>
            ))}
          </div>
          {sums && (
            <p className="k-grid__total k-grid__total--grand">
              <span className="visually-hidden">{fightEditorTexts.grandTotal}: </span>
              {totals.reps}
            </p>
          )}
          <span className="k-grid__end" />
        </div>
      )}
      <div className="k-grid__more">
        <button type="button" className="k-grid__add" disabled={!canAddExercise(grid)} onClick={onAdd}>
          <KozakIcon name="plus" className="k-grid__add-icon" />
          {fightEditorTexts.addExercise}
        </button>
        {grid.exercises.length > 0 && (
          <p id={hintId} className="k-grid__hint">
            {fightEditorTexts.hint}
          </p>
        )}
      </div>
    </section>
  );
}

// A step keeps the focus in its cell, so the field stays open and the steps in place.
function keepFocus(event: MouseEvent) {
  event.preventDefault();
}

/**
 * A cell shows its repetitions; once it takes the focus, «+» opens above it and «−» below, over
 * the rows around. A number typed in counts once the field is left; the arrows of a keyboard step
 * by one, the keys of a page by ten. The value stays within the limits (§4.2), which the grid and the
 * count of «набір кількості» (§6.6) keep themselves.
 */
export function RepsCell({
  label,
  less,
  more,
  min,
  max,
  reps,
  hintId,
  onChange,
}: {
  // What a screen reader hears of the cell and of its steps.
  label: string;
  less: string;
  more: string;
  min: number;
  max: number;
  reps: number;
  hintId: string;
  onChange: (reps: number) => void;
}) {
  // What the player is typing, until the field is left.
  const [typing, setTyping] = useState<string | null>(null);
  const current = typing === null || typing === '' ? reps : Number(typing);
  const value = typing ?? String(reps);

  const commit = () => {
    if (typing !== null && typing !== '') {
      onChange(Number(typing));
    }
    setTyping(null);
  };
  const step = (by: number) => {
    setTyping(null);
    onChange(current + by);
  };
  const keys = (event: KeyboardEvent<HTMLInputElement>) => {
    const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];

    if (by !== undefined) {
      event.preventDefault();
      step(by);
    } else if (event.key === 'Enter') {
      commit();
    } else if (event.key === 'Escape' && typing !== null) {
      // Escape leaves the number as it was; the next Escape is for whatever waits outside the grid.
      event.stopPropagation();
      setTyping(null);
    }
  };

  return (
    <div className="k-cell">
      <button
        type="button"
        className="k-cell__step k-cell__step--more"
        tabIndex={-1}
        aria-label={more}
        disabled={current >= max}
        onMouseDown={keepFocus}
        onClick={() => step(1)}
      >
        +
      </button>
      <input
        className="k-cell__input"
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        role="spinbutton"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        aria-label={label}
        aria-describedby={hintId}
        value={value}
        style={{ '--digits': Math.max(1, value.length) } as CSSProperties}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setTyping(event.target.value.replace(/\D/g, '').slice(0, 3))}
        onBlur={commit}
        onKeyDown={keys}
      />
      <button
        type="button"
        className="k-cell__step k-cell__step--less"
        tabIndex={-1}
        aria-label={less}
        disabled={current <= min}
        onMouseDown={keepFocus}
        onClick={() => step(-1)}
      >
        −
      </button>
    </div>
  );
}
