import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { DONE_REPS_MAX, DONE_REPS_MIN, TALLY_SET_MAX, TALLY_SET_MIN } from '../../../domain/config/limits';
import { nextStageIndex, sessionReps, type Session, type StagedSession, type TallySession } from '../../../domain/engine/session';
import { tallyCounts, tallySetDefault, tallyTurn } from '../../../domain/engine/tally';
import { finalize, type Attempt } from '../../../domain/history/attempt';
import { clampDoneReps, clampTallyReps, completeSet, retreat } from '../../../domain/kozak/battle';
import { battleExercises, goalExercises, goalsReachedBy, type TrackedGoal } from '../../../domain/kozak/goals';
import { battleTexts, fightBattleTexts, goalTexts } from '../../../i18n/kozak';
import { commonTexts } from '../../../i18n/uk';
import type { ActiveSessionStore } from '../../../storage/contract';
import { ConfirmDialog, Dialog } from '../../components/Dialog';
import { useGame } from '../../game';
import { showToast } from '../../toast';
import { useLoad } from '../../useLoad';
import { KozakIcon } from '../parts';

// What the screen says about the set to do now: what it is above the line, whose repetitions below it.
export interface CurrentSet {
  readonly label: string;
  readonly value: ReactNode;
  readonly repsLabel: string;
}

// A line under the progress: what it counts and how much, such as the score of the rounds of a fight.
export interface BattleScore {
  readonly label: string;
  readonly value: ReactNode;
}

export interface BattleView<TSession extends Session> {
  readonly title: (session: TSession) => string;
  readonly subtitle: (session: TSession) => string;
  readonly current: (session: TSession, index: number) => CurrentSet;
  // What the question before a retreat says the battle loses.
  readonly retreatText: string;
  // What the screen says while the player rests, and once every set is through.
  readonly rest: string;
  readonly finished: string;
  // §6.4: a fight asks how many repetitions every set took and keeps the score of its rounds; the
  // journey only asks whether a set is done.
  readonly countsReps?: boolean;
  readonly score?: (session: TSession) => BattleScore | null;
}

// What the player said of a set until it is done: the repetitions, and in a fight of «набір
// кількості» the exercise it goes to (§6.6).
interface SaidSet {
  readonly index: number;
  readonly reps?: number;
  readonly exercise?: string;
}

// A long fight shows its sets as one bar: segments would be too thin to tell apart.
const SEGMENTS_MAX = 30;

/**
 * Screen 6 of kozak_design for a level of the journey and a fight alike: one set after another,
 * as big as can be read from two meters. There is no timer: the player rests as long as needed and
 * says when a set is done (§6, §24.5). A fight of «набір кількості» goes set by set until every count
 * is reached (§6.6). Leaving in the middle loses the battle. The set that takes a goal of the player
 * to its target says so in a toast (§24.13).
 */
export function Battle<TSession extends Session>({
  store,
  exitTo,
  resultOf,
  view,
  onSaved,
}: {
  store: ActiveSessionStore<TSession>;
  // Where the screen leads without a battle in progress.
  exitTo: string;
  resultOf: (id: string) => string;
  view: BattleView<TSession>;
  onSaved?: (attempt: Attempt) => void;
}) {
  const { storage, deps } = useGame();
  const navigate = useNavigate();
  const [session, setSession] = useState<TSession | null>(() => store.load());
  const [paused, setPaused] = useState(false);
  const [retreating, setRetreating] = useState(false);
  // A battle the browser could not keep, and whether the player stays to finish it or leaves it.
  const [unsaved, setUnsaved] = useState<{ session: TSession; leaving: boolean } | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [said, setSaid] = useState<SaidSet | null>(null);
  const finishing = useRef(false);

  useWakeLock();
  const toastGoals = useGoalToasts();

  if (session === null) {
    return <Navigate to={exitTo} replace />;
  }

  // The attempt waits in the browser first, so a battle won without the network still counts (§15.4).
  const finish = (finished: TSession, leaving: boolean) => {
    const attempt = finalize(finished, deps.now());

    storage.attempts.save(attempt).then(
      () => {
        store.clear();
        onSaved?.(attempt);

        if (leaving) {
          void navigate(resultOf(attempt.id), { replace: true, state: { fresh: true } });
        } else {
          setSavedId(attempt.id);
        }
      },
      () => {
        finishing.current = false;
        setUnsaved({ session: finished, leaving });
      },
    );
  };

  const setDone = () => {
    if (finishing.current) {
      return;
    }
    const index = nextStageIndex(session);
    const own = said !== null && said.index === index ? said : null;
    const next = completeSet(session, view.countsReps === true ? own?.reps : undefined, own?.exercise);

    setPaused(false);
    setSaid(null);
    setSession(next);
    toastGoals(session, next);

    if (nextStageIndex(next) === null) {
      finishing.current = true;
      finish(next, false);
    } else {
      store.save(next);
    }
  };

  const leave = () => {
    setRetreating(false);

    if (!finishing.current) {
      finishing.current = true;
      finish(retreat(session), true);
    }
  };

  return (
    <BattleDialog
      session={session}
      view={view}
      said={said}
      paused={paused}
      done={savedId !== null}
      onPause={() => setPaused((value) => !value)}
      onReps={setSaid}
      onSetDone={setDone}
      onFinish={() => {
        if (savedId !== null) {
          void navigate(resultOf(savedId), { replace: true, state: { fresh: true } });
        }
      }}
      onRetreat={() => setRetreating(true)}
    >
      {retreating && (
        <ConfirmDialog
          title={battleTexts.retreatTitle}
          text={view.retreatText}
          cancel={battleTexts.keepGoing}
          confirm={battleTexts.retreatConfirm}
          onConfirm={leave}
          onCancel={() => setRetreating(false)}
        />
      )}
      {unsaved !== null && (
        <Dialog title={battleTexts.saveFailedTitle} onClose={() => setUnsaved(null)}>
          <p className="dialog__text">{battleTexts.saveFailed}</p>
          <div className="dialog__actions">
            <button
              type="button"
              className="button button--primary button--large"
              onClick={() => {
                setUnsaved(null);
                finishing.current = true;
                finish(unsaved.session, unsaved.leaving);
              }}
            >
              {commonTexts.retry}
            </button>
          </div>
        </Dialog>
      )}
    </BattleDialog>
  );
}

function BattleDialog<TSession extends Session>({
  session,
  view,
  said,
  paused,
  done,
  onPause,
  onReps,
  onSetDone,
  onFinish,
  onRetreat,
  children,
}: {
  session: TSession;
  view: BattleView<TSession>;
  said: SaidSet | null;
  paused: boolean;
  done: boolean;
  onPause: () => void;
  onReps: (said: SaidSet) => void;
  onSetDone: () => void;
  onFinish: () => void;
  onRetreat: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const plain: Session = session;
  const index = nextStageIndex(session);
  const finished = index === null;
  const reps = sessionReps(session);
  const score = view.score?.(session) ?? null;

  // The battle covers the whole screen: the page behind it waits, and Escape asks to retreat.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();

    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="k-battle"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();

        if (!finished) {
          onRetreat();
        }
      }}
    >
      <div className="k-battle__top">
        <div className="k-battle__title">
          <h1 id={titleId} className="k-battle__name">
            {view.title(session)}
          </h1>
          <p className="k-battle__exercise">{view.subtitle(session)}</p>
        </div>
        {!finished && (
          <>
            <button
              type="button"
              className="k-battle__round"
              aria-label={paused ? battleTexts.resume : battleTexts.pause}
              aria-pressed={paused}
              onClick={onPause}
            >
              <KozakIcon name={paused ? 'play' : 'pause'} className="k-battle__round-icon" />
            </button>
            <button type="button" className="k-battle__retreat" onClick={onRetreat}>
              {battleTexts.retreat}
            </button>
          </>
        )}
      </div>
      {plain.mode === 'tally' ? <TallyProgress session={plain} /> : <Progress stages={plain.stages} current={index} />}
      <p className="k-battle__count">
        <span>{battleTexts.doneReps}</span>
        <b>{battleTexts.doneOf(reps.done, reps.total)}</b>
      </p>
      {score !== null && (
        <p className="k-battle__count k-battle__count--score">
          <span>{score.label}</span>
          <b>{score.value}</b>
        </p>
      )}
      {paused && !finished && (
        <p className="k-battle__paused" role="status">
          {battleTexts.paused}
        </p>
      )}
      {finished ? (
        <>
          <div className="k-battle__center">
            <span className="k-battle__check" aria-hidden="true">
              <KozakIcon name="check" className="k-battle__check-icon" />
            </span>
            <p className="k-battle__done" role="status">
              {view.finished}
            </p>
            <p className="k-battle__done-reps">{battleTexts.allDoneReps(reps.done, reps.total)}</p>
          </div>
          <button type="button" className="k-battle__main" disabled={!done} onClick={onFinish}>
            {battleTexts.finish}
          </button>
        </>
      ) : (
        <>
          <CurrentSetView session={session} index={index} view={view} said={said} onReps={onReps} />
          <button type="button" className="k-battle__main" onClick={onSetDone}>
            {battleTexts.setDone}
          </button>
        </>
      )}
      {children}
    </dialog>
  );
}

// The set to do now, what it is above the line and its repetitions below it.
function CurrentSetView<TSession extends Session>({
  session,
  index,
  view,
  said,
  onReps,
}: {
  session: TSession;
  index: number;
  view: BattleView<TSession>;
  said: SaidSet | null;
  onReps: (said: SaidSet) => void;
}) {
  const plain: Session = session;
  const set = view.current(session, index);
  const own = said !== null && said.index === index ? said : null;

  return (
    <div className="k-battle__center" aria-live="polite">
      <p className="k-battle__label">{set.label}</p>
      <p className="k-battle__set">{set.value}</p>
      <span className="k-battle__divider" aria-hidden="true" />
      {plain.mode === 'tally' ? (
        <TallySet session={plain} index={index} said={own} onReps={onReps} />
      ) : (
        <>
          <p className="k-battle__label k-battle__label--gold">{set.repsLabel}</p>
          {view.countsReps === true ? (
            <PlannedReps key={index} exercise={set.repsLabel} target={plain.stages[index]?.target ?? 0} said={own} index={index} onReps={onReps} />
          ) : (
            <p className="k-battle__reps">{plain.stages[index]?.target ?? 0}</p>
          )}
        </>
      )}
      <p className="k-battle__rest">{view.rest}</p>
    </div>
  );
}

// §6.4: a set of a fight takes the repetitions planned until the player says otherwise, and under
// them, how far it is from the plan.
function PlannedReps({
  exercise,
  target,
  said,
  index,
  onReps,
}: {
  exercise: string;
  target: number;
  said: SaidSet | null;
  index: number;
  onReps: (said: SaidSet) => void;
}) {
  const reps = said?.reps ?? target;

  return (
    <RepsDone
      exercise={exercise}
      reps={reps}
      min={DONE_REPS_MIN}
      max={DONE_REPS_MAX}
      clamp={clampDoneReps}
      note={battleTexts.plan(target, reps)}
      short={reps < target}
      onChange={(value) => onReps({ index, reps: value })}
    />
  );
}

/**
 * §6.6: a set of «набір кількості»: the exercise it goes to, and the repetitions done in it, as many as
 * the last set of the exercise until the player says otherwise and no more than is left of its count.
 * While two exercises or more are short of their counts, the player may take another one; an exercise
 * whose count is reached takes no more sets.
 */
function TallySet({
  session,
  index,
  said,
  onReps,
}: {
  session: TallySession;
  index: number;
  said: SaidSet | null;
  onReps: (said: SaidSet) => void;
}) {
  const name = useId();
  const turn = tallyTurn(session, said?.exercise);
  const counts = tallyCounts(session);
  const count = counts.find(({ exercise }) => exercise.id === turn?.id);

  if (turn === null || count === undefined) {
    return null;
  }
  const reps = said?.reps !== undefined && said.exercise === turn.id ? said.reps : tallySetDefault(session, turn.id);
  const left = count.exercise.target - count.done;

  return (
    <>
      {counts.length > 1 ? (
        <fieldset className="k-battle__pick">
          <legend className="visually-hidden">{fightBattleTexts.tallyPick}</legend>
          {counts.map(({ exercise, done, reached }) => (
            <label key={exercise.id} className="k-battle__option">
              <input
                type="radio"
                name={name}
                className="k-battle__option-input"
                checked={exercise.id === turn.id}
                disabled={reached}
                onChange={() => onReps({ index, exercise: exercise.id })}
              />
              <span className="k-battle__option-name">{exercise.name}</span>{' '}
              <span className="k-battle__option-count">
                {reached && <KozakIcon name="check" className="k-battle__option-icon" />}
                {fightBattleTexts.tallyCount(done, exercise.target)}
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="k-battle__label k-battle__label--gold">{turn.name}</p>
      )}
      <RepsDone
        key={`${index}:${turn.id}`}
        exercise={turn.name}
        reps={reps}
        min={TALLY_SET_MIN}
        max={TALLY_SET_MAX}
        clamp={clampTallyReps}
        note={reps >= left ? fightBattleTexts.tallyReached : fightBattleTexts.tallyLeft(left)}
        short={false}
        onChange={(value) => onReps({ index, exercise: turn.id, reps: value })}
      />
    </>
  );
}

/**
 * §6.4, §6.6: the repetitions the player did in the set: «−» and «+», the arrows of a keyboard or a
 * number typed in. Under them, how far it is from the plan or from the count.
 */
function RepsDone({
  exercise,
  reps,
  min,
  max,
  clamp,
  note,
  short,
  onChange,
}: {
  exercise: string;
  reps: number;
  min: number;
  max: number;
  clamp: (reps: number) => number;
  // What the number means: how far it is from the plan, or what is left of the count.
  note: string;
  // Fewer than planned loses the round, and the number says so.
  short: boolean;
  onChange: (reps: number) => void;
}) {
  // What the player is typing, until the field is left.
  const [typing, setTyping] = useState<string | null>(null);
  const step = (by: number) => {
    setTyping(null);
    onChange(clamp(reps + by));
  };
  const value = typing ?? String(reps);

  return (
    <div className="k-battle__done-set">
      <div className="k-battle__stepper">
        <button type="button" className="k-battle__step" aria-label={battleTexts.less} disabled={reps <= min} onClick={() => step(-1)}>
          −
        </button>
        <input
          className={short ? 'k-battle__reps k-battle__reps--input k-battle__reps--short' : 'k-battle__reps k-battle__reps--input'}
          style={{ '--digits': Math.max(1, value.length) } as CSSProperties}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          role="spinbutton"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={reps}
          aria-label={battleTexts.repsField(exercise)}
          value={value}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 3);

            setTyping(digits);

            if (digits !== '') {
              onChange(clamp(Number(digits)));
            }
          }}
          onBlur={() => setTyping(null)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              step(event.key === 'ArrowUp' ? 1 : -1);
            }
          }}
        />
        <button type="button" className="k-battle__step" aria-label={battleTexts.more} disabled={reps >= max} onClick={() => step(1)}>
          +
        </button>
      </div>
      <p className={short ? 'k-battle__plan k-battle__plan--short' : 'k-battle__plan'}>{note}</p>
    </div>
  );
}

// The sets as segments, done, current and ahead; a long fight shows one bar instead.
function Progress({ stages, current }: { stages: StagedSession['stages']; current: number | null }) {
  const done = stages.filter((stage) => stage.done !== null).length;
  const common = {
    role: 'progressbar',
    'aria-label': battleTexts.progress,
    'aria-valuemin': 0,
    'aria-valuemax': stages.length,
    'aria-valuenow': current === null ? stages.length : current,
  } as const;

  if (stages.length > SEGMENTS_MAX) {
    return (
      <div className="k-battle__bar" {...common}>
        <span className="k-battle__bar-fill" style={{ '--share': `${(done / stages.length) * 100}%` } as CSSProperties} />
      </div>
    );
  }

  return (
    <div className="k-battle__segments" style={{ '--count': stages.length } as CSSProperties} {...common}>
      {stages.map((stage, position) => (
        <span
          key={position}
          className={`k-battle__segment${stage.done !== null ? ' k-battle__segment--done' : position === current ? ' k-battle__segment--current' : ''}`}
        />
      ))}
    </div>
  );
}

// §6.6: a fight of «набір кількості» fills one bar with the repetitions of its counts, each no further
// than its count, so the bar is full only once every count is reached.
function TallyProgress({ session }: { session: TallySession }) {
  const counts = tallyCounts(session);
  const total = counts.reduce((sum, { exercise }) => sum + exercise.target, 0);
  const done = counts.reduce((sum, { exercise, done: reps }) => sum + Math.min(reps, exercise.target), 0);

  return (
    <div
      className="k-battle__bar"
      role="progressbar"
      aria-label={fightBattleTexts.tallyDone}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
    >
      <span className="k-battle__bar-fill" style={{ '--share': `${total === 0 ? 0 : (done / total) * 100}%` } as CSSProperties} />
    </div>
  );
}

const NO_GOALS: readonly TrackedGoal[] = [];

/**
 * §24.13: a set that takes a goal of the player to its target says so in a toast, in a fight, a level
 * of the journey and a battle of the duel alike. The goals stand as the battles before this one left
 * them; without them the battle goes on in silence.
 */
function useGoalToasts(): (before: Session, after: Session) => void {
  const { storage } = useGame();
  const listGoals = useCallback(() => storage.goals.list(), [storage]);
  const [goals] = useLoad(listGoals);
  const tracked = goals.status === 'ready' ? goals.value : NO_GOALS;

  return (before, after) => {
    for (const goal of goalsReachedBy(tracked, before, after)) {
      // The battle names its exercises as the player knows them now.
      const names = goalTexts.names(goalExercises(goal, battleExercises(after)).map(({ name }) => name));

      showToast(goalTexts.reachedTitle, goalTexts.reached(names, goal.target));
    }
  };
}

// The screen must not go dark in the middle of a set (§6 of the spec): the Wake Lock keeps it on.
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let active = true;

    const request = () => {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') {
        return;
      }
      navigator.wakeLock.request('screen').then(
        (sentinel) => {
          if (active) {
            lock = sentinel;
          } else {
            void sentinel.release();
          }
        },
        () => undefined,
      );
    };

    request();
    // The browser drops the lock when the tab hides, so it is taken again on the way back.
    document.addEventListener('visibilitychange', request);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, []);
}
