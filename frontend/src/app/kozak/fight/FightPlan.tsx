import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Outlet, useLocation, useMatch } from 'react-router';
import type { ExerciseRef } from '../../../domain/catalog/exercise';
import { restoreGrid, toConfig, type FightGrid } from '../../../domain/config/grid';
import { restoreTally, tallyToConfig, type TallyPlan } from '../../../domain/config/tally';
import type { ArenaConfig, ArenaMode } from '../../../domain/config/types';
import { foeOfRank, type Foe } from '../../../domain/kozak/foes';
import { fightBattleTexts, fightEditorTexts, foeTexts } from '../../../i18n/kozak';
import type { CustomExercise, Settings } from '../../../storage/contract';
import type { StorageErrorCode } from '../../../storage/errors';
import { Loading } from '../../components/notices';
import { useGame } from '../../game';
import { useLoad } from '../../useLoad';
import { kozakPaths } from '../paths';
import { KozakScreen } from '../parts';
import { useCossack } from '../record';

/**
 * §6.2, §6.6: a fight as the player puts it together: its kind, the grid of rounds and the count,
 * each kept while the player switches between them. Only the chosen kind starts.
 */
export interface PlanDraft {
  readonly mode: ArenaMode;
  readonly grid: FightGrid;
  readonly tally: TallyPlan;
}

// The fight the draft starts, or null while its kind has no exercise.
export function draftConfig({ mode, grid, tally }: PlanDraft): ArenaConfig | null {
  return mode === 'fight' ? toConfig(grid) : tallyToConfig(tally);
}

/**
 * The last fights of the player: the kind chosen last with both its grid and its count, or the past
 * fight «Повторити» brought (§13.3). Exercises that left the catalog are dropped (§6.2).
 */
export function restoreDraft(
  saved: Settings,
  catalog: readonly ExerciseRef[],
  readyMade: readonly ExerciseRef[],
  repeat: ArenaConfig | null = null,
): PlanDraft {
  const grid = restoreGrid(repeat?.mode === 'fight' ? repeat : (saved.fight ?? null), catalog, readyMade);

  return {
    mode: repeat?.mode ?? saved.chosen ?? 'fight',
    grid,
    tally: restoreTally(repeat?.mode === 'tally' ? repeat : (saved.tally ?? null), catalog, grid),
  };
}

// The fight the player is putting together, shared by the briefing and the editor (§6.2).
interface FightPlan {
  readonly draft: PlanDraft;
  readonly setDraft: Dispatch<SetStateAction<PlanDraft>>;
  // The ready-made exercises and those of the player, the catalog of the fight (§5).
  readonly catalog: readonly ExerciseRef[];
  readonly custom: readonly CustomExercise[];
  readonly customError: StorageErrorCode | null;
  readonly reloadCustom: () => void;
  // Keeps the fight changed since it was kept, so the next time starts from it (§6.2). A failure is
  // not worth stopping the player for.
  readonly keep: () => void;
  // The plan came from «Повторити» of a past fight (§13.3): §19 counts its start as a repeat.
  readonly repeated: boolean;
  // §24.6: the foe of the rank of the cossack, who faces him in this fight.
  readonly foe: Foe;
}

const FightPlanContext = createContext<FightPlan | null>(null);

// What «Повторити» of a past fight gives the editor along with the way there (§13.3).
interface RepeatState {
  readonly repeat: ArenaConfig;
}

export function repeatState(config: ArenaConfig): RepeatState {
  return { repeat: config };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// An exercise of a fight in rounds has its repetitions of every round, one of a count its target.
function isExerciseOf(mode: ArenaMode, exercise: unknown): boolean {
  if (!isObject(exercise) || typeof exercise.id !== 'string') {
    return false;
  }

  return mode === 'fight'
    ? Array.isArray(exercise.sets) && exercise.sets.every((reps: unknown) => typeof reps === 'number')
    : typeof exercise.target === 'number';
}

// The state of the history of the browser outlives a version of the game, so it is read with care.
function repeatOf(state: unknown): ArenaConfig | null {
  if (!isObject(state) || !isObject(state.repeat)) {
    return null;
  }
  const { mode, exercises } = state.repeat;
  const isConfig =
    (mode === 'fight' || mode === 'tally') && Array.isArray(exercises) && exercises.every((exercise) => isExerciseOf(mode, exercise));

  return isConfig ? (state.repeat as unknown as ArenaConfig) : null;
}

/**
 * §6.2: the briefing and the editor share one fight: the last one the player put together, or the
 * first two ready-made exercises in three rounds before any, or the past fight «Повторити» brought
 * (§13.3). It lives while the player moves between the two, and the storage keeps it once the player
 * is done with the editor or starts the fight.
 */
export function FightPlanRoute() {
  const { storage } = useGame();
  const { cossack } = useCossack();
  // React Router gives the state as any; it is read as unknown, with care.
  const state: unknown = useLocation().state;
  const [repeat] = useState(() => repeatOf(state));
  // Until the plan loads, the screen has the title of the one it opens.
  const editing = useMatch(kozakPaths.fightEdit) !== null;
  const listCustom = useCallback(() => storage.exercises.list(), [storage]);
  const [custom, reloadCustom] = useLoad(listCustom);
  // Without a fight of the player the plan starts from the ready-made exercises.
  const loadSaved = useCallback(() => storage.settings.get().catch((): Settings => ({})), [storage]);
  const [saved] = useLoad(loadSaved);
  // §24.6: the foe of the rank of the cossack, the robber of the first when his record fails.
  const foe = foeOfRank(cossack.status === 'ready' ? cossack.value.standing.number : 1);

  // The foe comes from the rank, so the record of the cossack is waited for too. The briefing takes
  // the title of the foe as soon as the record tells him, usually already known from the screen before.
  if (saved.status !== 'ready' || custom.status === 'loading' || cossack.status === 'loading') {
    return (
      <KozakScreen title={editing ? fightEditorTexts.title : cossack.status === 'ready' ? foeTexts[foe].title : fightBattleTexts.title}>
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
  saved: Settings;
  repeat: ArenaConfig | null;
  // §24.6: the foe of the rank of the cossack, the robber of the first while his record does not come.
  foe: Foe;
  custom: readonly CustomExercise[];
  customError: StorageErrorCode | null;
  reloadCustom: () => void;
}) {
  const { storage, exercises: readyMade } = useGame();
  const catalog = useMemo(() => [...readyMade, ...custom], [readyMade, custom]);
  const [draft, setPlainDraft] = useState(() => restoreDraft(saved, catalog, readyMade, repeat));
  // The fight as it is now, and whether it changed since it was last kept: a repeated fight is new.
  const latest = useRef(draft);
  const changed = useRef(repeat !== null);

  useEffect(() => {
    latest.current = draft;
  }, [draft]);

  const setDraft = useCallback<Dispatch<SetStateAction<PlanDraft>>>((update) => {
    changed.current = true;
    setPlainDraft(update);
  }, []);
  // The kind chosen is kept as well, so the next time opens it.
  const keep = useCallback(() => {
    const config = draftConfig(latest.current);

    if (changed.current && config !== null) {
      changed.current = false;
      void storage.settings.save(config).catch(() => undefined);
    }
  }, [storage]);
  const repeated = repeat !== null;
  const plan = useMemo<FightPlan>(
    () => ({ draft, setDraft, catalog, custom, customError, reloadCustom, keep, repeated, foe }),
    [draft, setDraft, catalog, custom, customError, reloadCustom, keep, repeated, foe],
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
