import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Outlet, useMatch } from 'react-router';
import type { ExerciseRef } from '../../../domain/catalog/exercise';
import { restoreGrid, toConfig, type FightGrid } from '../../../domain/config/grid';
import type { FightConfig } from '../../../domain/config/types';
import { fightBriefingTexts, fightEditorTexts } from '../../../i18n/kozak';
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
}

const FightPlanContext = createContext<FightPlan | null>(null);

/**
 * §6.2: the briefing and the editor share one fight: the last one the player put together, or the
 * first two ready-made exercises in three rounds before any. It lives while the player moves between
 * the two, and the storage keeps it once the player is done with the editor or starts the fight.
 */
export function FightPlanRoute() {
  const { storage } = useGame();
  // Until the plan loads, the screen has the title of the one it opens.
  const editing = useMatch(kozakPaths.fightEdit) !== null;
  const listCustom = useCallback(() => storage.exercises.list(), [storage]);
  const [custom, reloadCustom] = useLoad(listCustom);
  // Without a fight of the player the plan starts from the ready-made exercises.
  const loadSaved = useCallback(() => storage.settings.get('fight').catch(() => null), [storage]);
  const [saved] = useLoad(loadSaved);

  if (saved.status !== 'ready' || custom.status === 'loading') {
    return (
      <KozakScreen title={editing ? fightEditorTexts.title : fightBriefingTexts.title}>
        <Loading />
      </KozakScreen>
    );
  }

  return (
    <Plan
      saved={saved.value}
      custom={custom.status === 'ready' ? custom.value : []}
      customError={custom.status === 'failed' ? custom.error : null}
      reloadCustom={reloadCustom}
    />
  );
}

function Plan({
  saved,
  custom,
  customError,
  reloadCustom,
}: {
  saved: FightConfig | null;
  custom: readonly CustomExercise[];
  customError: StorageErrorCode | null;
  reloadCustom: () => void;
}) {
  const { storage, exercises: readyMade } = useGame();
  const catalog = useMemo(() => [...readyMade, ...custom], [readyMade, custom]);
  const [grid, setPlainGrid] = useState(() => restoreGrid(saved, catalog, readyMade));
  // The fight as it is now, and whether it changed since it was last kept.
  const latest = useRef(grid);
  const changed = useRef(false);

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
  const plan = useMemo<FightPlan>(
    () => ({ grid, setGrid, catalog, custom, customError, reloadCustom, keep }),
    [grid, setGrid, catalog, custom, customError, reloadCustom, keep],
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
