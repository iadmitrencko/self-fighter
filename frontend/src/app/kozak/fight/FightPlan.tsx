import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router';
import type { ExerciseRef } from '../../../domain/catalog/exercise';
import { restoreGrid, toConfig, type FightGrid } from '../../../domain/config/grid';
import type { FightConfig } from '../../../domain/config/types';
import type { Foe } from '../../../domain/kozak/foes';
import { fightEditorTexts, foeTexts } from '../../../i18n/kozak';
import type { CustomExercise } from '../../../storage/contract';
import type { StorageErrorCode } from '../../../storage/errors';
import { Loading } from '../../components/notices';
import { useGame } from '../../game';
import { useLoad } from '../../useLoad';
import { kozakPaths } from '../paths';
import { KozakScreen } from '../parts';

// The fight the player is putting together, shared by the briefing and the editor (§6.2).
interface FightPlan {
  readonly grid: FightGrid;
  readonly setGrid: Dispatch<SetStateAction<FightGrid>>;
  // The ready-made exercises and those of the player, the catalog of the grid (§5).
  readonly catalog: readonly ExerciseRef[];
  readonly custom: readonly CustomExercise[];
  readonly customError: StorageErrorCode | null;
  readonly reloadCustom: () => void;
  // Keeps the fight changed since it was kept, so the next time starts from it (§6.2). A failure is
  // not worth stopping the player for.
  readonly keep: () => void;
  // The plan came from «Повторити» of a past fight (§13.4): §19 counts its start as a repeat.
  readonly repeated: boolean;
  // §24.6: the foe of the era who faces the cossack in this fight.
  readonly foe: Foe;
}

const FightPlanContext = createContext<FightPlan | null>(null);

// What «Повторити» of a past fight gives the editor along with the way there (§13.4).
interface RepeatState {
  readonly repeat: FightConfig;
}

export function repeatState(config: FightConfig): RepeatState {
  return { repeat: config };
}

// The state of the history of the browser outlives a version of the game, so it is read with care.
function repeatOf(state: unknown): FightConfig | null {
  if (typeof state !== 'object' || state === null || !('repeat' in state)) {
    return null;
  }
  const { repeat } = state;
  const isConfig =
    typeof repeat === 'object' &&
    repeat !== null &&
    'mode' in repeat &&
    repeat.mode === 'fight' &&
    'exercises' in repeat &&
    Array.isArray(repeat.exercises) &&
    repeat.exercises.every(
      (exercise: unknown) =>
        typeof exercise === 'object' &&
        exercise !== null &&
        'id' in exercise &&
        typeof exercise.id === 'string' &&
        'sets' in exercise &&
        Array.isArray(exercise.sets) &&
        exercise.sets.every((reps: unknown) => typeof reps === 'number'),
    );

  return isConfig ? (repeat as FightConfig) : null;
}

/**
 * §6.2: the briefing and the editor share one fight: the last one the player put together, or the
 * first two ready-made exercises in three rounds before any, or the past fight «Повторити» brought
 * (§13.4). It lives while the player moves between the two, and the storage keeps it once the player
 * is done with the editor or starts the fight.
 */
export function FightPlanRoute() {
  const { storage, nextFoe } = useGame();
  // §24.6: a foe of the era by chance, the same while the player goes between the briefing and the
  // editor; coming back to fight brings another.
  const [foe] = useState(nextFoe);
  // React Router gives the state as any; it is read as unknown, with care.
  const state: unknown = useLocation().state;
  const [repeat] = useState(() => repeatOf(state));
  // Until the plan loads, the screen has the title of the one it opens.
  const editing = useMatch(kozakPaths.fightEdit) !== null;
  const listCustom = useCallback(() => storage.exercises.list(), [storage]);
  const [custom, reloadCustom] = useLoad(listCustom);
  // Without a fight of the player the plan starts from the ready-made exercises.
  const loadSaved = useCallback(() => storage.settings.get('fight').catch(() => null), [storage]);
  const [saved] = useLoad(loadSaved);

  if (saved.status !== 'ready' || custom.status === 'loading') {
    return (
      <KozakScreen title={editing ? fightEditorTexts.title : foeTexts[foe].title}>
        <Loading />
      </KozakScreen>
    );
  }

  return (
    <Plan
      saved={saved.value}
      repeat={repeat}
      foe={foe}
      custom={custom.status === 'ready' ? custom.value : []}
      customError={custom.status === 'failed' ? custom.error : null}
      reloadCustom={reloadCustom}
    />
  );
}

function Plan({
  saved,
  repeat,
  foe,
  custom,
  customError,
  reloadCustom,
}: {
  saved: FightConfig | null;
  repeat: FightConfig | null;
  foe: Foe;
  custom: readonly CustomExercise[];
  customError: StorageErrorCode | null;
  reloadCustom: () => void;
}) {
  const { storage, exercises: readyMade } = useGame();
  const catalog = useMemo(() => [...readyMade, ...custom], [readyMade, custom]);
  const [grid, setPlainGrid] = useState(() => restoreGrid(repeat ?? saved, catalog, readyMade));
  // The fight as it is now, and whether it changed since it was last kept: a repeated fight is new.
  const latest = useRef(grid);
  const changed = useRef(repeat !== null);

  useEffect(() => {
    latest.current = grid;
  }, [grid]);

  const setGrid = useCallback<Dispatch<SetStateAction<FightGrid>>>((update) => {
    changed.current = true;
    setPlainGrid(update);
  }, []);
  const keep = useCallback(() => {
    const config = toConfig(latest.current);

    if (changed.current && config !== null) {
      changed.current = false;
      void storage.settings.save(config).catch(() => undefined);
    }
  }, [storage]);
  const repeated = repeat !== null;
  const plan = useMemo<FightPlan>(
    () => ({ grid, setGrid, catalog, custom, customError, reloadCustom, keep, repeated, foe }),
    [grid, setGrid, catalog, custom, customError, reloadCustom, keep, repeated, foe],
  );

  return (
    <FightPlanContext value={plan}>
      <Outlet />
    </FightPlanContext>
  );
}

export function useFightPlan(): FightPlan {
  const plan = use(FightPlanContext);

  if (plan === null) {
    throw new Error('The briefing and the editor of a fight live inside the FightPlanRoute.');
  }

  return plan;
}
