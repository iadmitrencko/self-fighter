import { useCallback, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { roundsOf } from '../../../domain/config/grid';
import { tallyTotal } from '../../../domain/config/tally';
import type { ArenaConfig, FightConfig, TallyConfig } from '../../../domain/config/types';
import { sessionReps, type ArenaSession } from '../../../domain/engine/session';
import { dailyPlan, type DailyGoal } from '../../../domain/kozak/daily';
import { FIGHT_GLORY } from '../../../domain/kozak/glory';
import {
  dailyTexts,
  energyStatus,
  fightBriefingTexts,
  fightEditorTexts,
  foeTexts,
  formatWait,
  lookTexts,
} from '../../../i18n/kozak';
import { Title } from '../../components/Screen';
import { Loading, MemoryWarning } from '../../components/notices';
import { useGame } from '../../game';
import { useLoad } from '../../useLoad';
import { VersusScene } from '../art/VersusScene';
import { kozakPaths } from '../paths';
import { cossackName, EnergyCost, EnergyMeter, KozakIcon, KozakScreen, WithCossack } from '../parts';
import { useNow, type Cossack } from '../record';
import { draftConfig, useFightPlan } from './FightPlan';
import { startFight, type FightRefusal } from './start';

// §24.11: a name longer than this takes a smaller size under the cossack, so even the longest name the
// player may give him, 40 letters, fits in its two lines.
const LONG_NAME = 20;

// The address of the briefing of a fight of a daily goal: /game/fight?goal=… (§24.14).
export const GOAL_PARAM = 'goal';

/**
 * §6, §24.6: the fight before it starts, laid out as the task of a level of the journey. The cossack
 * stands face to face with a foe of the era, who does the plan as the card beside them says: round by
 * round, or every count of «набір кількості» (§6.6). The title names the foe. The card leads to the
 * editor, and the one button at the bottom starts the fight for a unit of the energy of fights. A
 * fight of a daily goal (§24.14) starts from the goal itself; «Повторити» on its result brings it here,
 * as the goal set it, so its card has no way to the editor.
 */
export function FightBriefing() {
  const { foe } = useFightPlan();
  const [params] = useSearchParams();
  const goal = params.get(GOAL_PARAM);

  return (
    <KozakScreen title={foeTexts[foe].title} className="k-brief">
      <WithCossack>{(cossack) => (goal === null ? <Briefing cossack={cossack} goal={null} /> : <GoalBriefing cossack={cossack} id={goal} />)}</WithCossack>
    </KozakScreen>
  );
}

// §24.14: the fight of a daily goal, once the goals of the player tell it. A goal gone leaves the fight
// of the player.
function GoalBriefing({ cossack, id }: { cossack: Cossack; id: string }) {
  const { storage } = useGame();
  const listGoals = useCallback(() => storage.dailyGoals.list(), [storage]);
  const [goals] = useLoad(listGoals);

  if (goals.status === 'loading') {
    return <Loading />;
  }
  const goal = goals.status === 'ready' ? (goals.value.find((candidate) => candidate.id === id) ?? null) : null;

  return <Briefing cossack={cossack} goal={goal} gone={goal === null} />;
}

function Briefing({ cossack, goal, gone = false }: { cossack: Cossack; goal: DailyGoal | null; gone?: boolean }) {
  const game = useGame();
  const { storage, analytics } = game;
  const { draft, catalog, customError, repeated, foe } = useFightPlan();
  const navigate = useNavigate();
  const now = useNow();
  const loadUser = useCallback(() => storage.account.current(), [storage]);
  const [user] = useLoad(loadUser);
  const [refusal, setRefusal] = useState<FightRefusal | null>(null);
  // A fight of a goal names its exercises as the player knows them now.
  const config = goal === null ? draftConfig(draft) : dailyPlan(goal, catalog);
  const energy = cossack.energy('fight', now);
  const session = storage.gameSessions.fight.load();
  const { look } = cossack.standing;
  // §24.11: the names stand under the two only when the cossack has one.
  const name = user.status === 'ready' ? cossackName(user.value) : null;

  const start = (fight: ArenaConfig) => {
    const refused = startFight(game, cossack, fight, goal?.id);

    if (refused !== null) {
      setRefusal(refused);

      return;
    }
    // The next fight starts from this one (§6.2); a failure is not worth stopping a fight for. A fight
    // of a goal leaves the fight of the player as it was.
    if (goal === null) {
      void storage.settings.save(fight).catch(() => undefined);
    }
    // §19: a past fight «Повторити» brought counts as a repeat as well as a start.
    if (repeated && goal === null) {
      analytics.track({ name: 'workout_repeated', mode: fight.mode });
    }
    analytics.track({ name: 'workout_started', mode: fight.mode });
    void navigate(kozakPaths.fightBattle);
  };

  return (
    <div className="k-prep__layout">
      <div className="k-prep__scene k-versus">
        <VersusScene look={look} foe={foe} label={fightBriefingTexts.scene(lookTexts[look].figure, foeTexts[foe].figure)} />
        <p className="k-versus__cast">
          {name !== null && (
            <span className={[...name].length > LONG_NAME ? 'k-versus__name k-versus__name--long' : 'k-versus__name'} aria-hidden="true">
              {name}
            </span>
          )}
          <span className="k-versus__vs" aria-hidden="true">
            {fightBriefingTexts.versus}
          </span>
          {name !== null && (
            <>
              <span className="k-versus__name k-versus__name--foe" aria-hidden="true">
                {foeTexts[foe].name}
              </span>
              <span className="visually-hidden">{fightBriefingTexts.versusSpoken(name, foeTexts[foe].against)}</span>
            </>
          )}
        </p>
      </div>
      <div className="k-prep__content">
        <Title className="k-title">{foeTexts[foe].title}</Title>
        {goal !== null && (
          <p className="k-brief__goal">
            <KozakIcon name="target" className="k-brief__goal-icon" />
            {dailyTexts.briefing(goal.days)}
          </p>
        )}
        <p className="k-lead">{config?.mode === 'tally' ? fightBriefingTexts.leadTally : fightBriefingTexts.lead}</p>
        <MemoryWarning />
        {gone && <p className="notice notice--warning">{dailyTexts.gone}</p>}
        {customError !== null && <p className="notice notice--warning">{fightEditorTexts.customFailed}</p>}
        {session !== null && <Resume session={session} />}
        {config === null ? (
          <p className="k-brief__empty">{fightBriefingTexts.empty}</p>
        ) : config.mode === 'fight' ? (
          <PlanCard config={config} editable={goal === null} />
        ) : (
          <TallyCard config={config} editable={goal === null} />
        )}
        <p className="k-prep__glory">{fightBriefingTexts.reward(FIGHT_GLORY)}</p>
        <EnergyMeter pool="fight" energy={energy} now={now} compact />
      </div>
      <div className="k-prep__action">
        {/* A fight without exercises comes first: the editor is the only way on, energy or not. */}
        {config === null ? (
          <Link className="k-button k-button--primary k-button--large" to={kozakPaths.fightEdit}>
            {fightBriefingTexts.compose}
          </Link>
        ) : energy.value === 0 ? (
          <div className="k-refusal">
            <button type="button" className="k-button k-button--locked k-button--large" disabled>
              <KozakIcon name="lock" className="k-button__icon" />
              {fightBriefingTexts.noEnergy}
            </button>
            <p className="k-refusal__text">
              {energyStatus.empty(formatWait(Date.parse(energy.nextAt ?? now.toISOString()) - now.getTime()))}
            </p>
          </div>
        ) : (
          <>
            {refusal !== null && (
              <p className="notice notice--warning" role="alert">
                {refusal === 'busy' ? fightBriefingTexts.busy : fightBriefingTexts.refusal}
              </p>
            )}
            <button type="button" className="k-button k-button--primary k-button--large" onClick={() => start(config)}>
              {fightBriefingTexts.start} <EnergyCost />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// The way to the editor under the plan, unless the fight comes from a daily goal.
function EditLink() {
  return (
    <Link className="k-button k-button--secondary k-plan__edit" to={kozakPaths.fightEdit}>
      <KozakIcon name="settings" className="k-button__icon" />
      {fightBriefingTexts.edit}
    </Link>
  );
}

// §6.3: the plan of the fight round by round, what the foe does and the player has to match, and
// the way to change it. Every round has its line, the same as the one before it too.
function PlanCard({ config, editable }: { config: FightConfig; editable: boolean }) {
  const titleId = useId();
  const exercises = config.exercises.length;
  const rounds = roundsOf(config);
  const reps = config.exercises.reduce((total, { sets }) => total + sets.reduce((sum, count) => sum + count, 0), 0);

  return (
    <section className="k-plan" aria-labelledby={titleId}>
      <h2 id={titleId} className="visually-hidden">
        {fightBriefingTexts.plan}
      </h2>
      {/* The counts in one line and one size: the numbers stand out by their weight alone. */}
      <p className="k-plan__head">
        <b>{exercises}</b> {fightBriefingTexts.exercises(exercises)} · <b>{rounds}</b> {fightBriefingTexts.rounds(rounds)} ·{' '}
        <b>{reps}</b> {fightBriefingTexts.reps(reps)}
      </p>
      <ol className="k-plan__rounds" role="list">
        {Array.from({ length: rounds }, (_, round) => (
          <li key={round} className="k-plan__round">
            <span className="k-plan__name">{fightBriefingTexts.round(round + 1)}</span>
            <span className="k-plan__sets">
              {config.exercises.map(({ id, name, sets }) => (
                <span key={id} className="k-plan__set">
                  {name} <b>{sets[round]}</b>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
      {editable && <EditLink />}
    </section>
  );
}

// §6.6: the counts of a fight of «набір кількості», what the foe does and the player has to match.
function TallyCard({ config, editable }: { config: TallyConfig; editable: boolean }) {
  const titleId = useId();
  const exercises = config.exercises.length;
  const reps = tallyTotal(config);

  return (
    <section className="k-plan" aria-labelledby={titleId}>
      <h2 id={titleId} className="visually-hidden">
        {fightBriefingTexts.plan}
      </h2>
      <p className="k-plan__head">
        {fightEditorTexts.kinds.tally} · <b>{exercises}</b> {fightBriefingTexts.exercises(exercises)} · <b>{reps}</b>{' '}
        {fightBriefingTexts.reps(reps)}
      </p>
      <ol className="k-plan__rounds" role="list">
        <li className="k-plan__round">
          <span className="k-plan__name">{fightBriefingTexts.tallyTitle}</span>
          <span className="k-plan__sets">
            {config.exercises.map(({ id, name, target }) => (
              <span key={id} className="k-plan__set">
                {name} <b>{target}</b>
              </span>
            ))}
          </span>
        </li>
      </ol>
      {editable && <EditLink />}
    </section>
  );
}

// A fight in progress waits for the player: the briefing offers it back.
function Resume({ session }: { session: ArenaSession }) {
  const titleId = useId();
  const reps = sessionReps(session);

  return (
    <section className="k-card k-card--active" aria-labelledby={titleId}>
      <h2 id={titleId} className="k-card__title">
        {fightBriefingTexts.resumeTitle}
      </h2>
      <p className="k-card__text">
        {session.mode === 'tally'
          ? fightBriefingTexts.resumeTally(reps.done, reps.total)
          : fightBriefingTexts.resumeProgress(session.stages.filter(({ done }) => done !== null).length, session.stages.length)}
      </p>
      <Link className="k-button k-button--primary" to={kozakPaths.fightBattle}>
        {fightBriefingTexts.resume}
      </Link>
    </section>
  );
}
