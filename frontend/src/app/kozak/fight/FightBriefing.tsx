import { useCallback, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { ExerciseRef } from '../../../domain/catalog/exercise';
import { roundsOf, toConfig } from '../../../domain/config/grid';
import type { FightConfig } from '../../../domain/config/types';
import type { FightSession } from '../../../domain/engine/session';
import { FIGHT_GLORY } from '../../../domain/kozak/glory';
import { energyStatus, fightBriefingTexts, fightEditorTexts, formatWait, lookTexts, rankNames } from '../../../i18n/kozak';
import { Title } from '../../components/Screen';
import { MemoryWarning } from '../../components/notices';
import { useGame } from '../../game';
import { useLoad } from '../../useLoad';
import { ShadowDuel } from '../art/Cossack';
import { kozakPaths } from '../paths';
import { cossackName, EnergyCost, EnergyMeter, KozakIcon, KozakScreen, WithCossack } from '../parts';
import { useNow, type Cossack } from '../record';
import { useFightStart, type FightRefusal } from './FightArena';
import { useFightPlan } from './FightPlan';

/**
 * §6, §24.6: «Бій з тінню», the fight before it starts, laid out as the task of a level of the
 * journey. The cossack stands face to face with his shadow, which does the plan round by round as the
 * card beside them says; doing no less wins a set (§6.4). The card leads to the editor, and the one
 * button at the bottom starts the fight for a unit of the energy of fights.
 */
export function FightBriefing() {
  return (
    <KozakScreen title={fightBriefingTexts.title} className="k-brief">
      <WithCossack>{(cossack) => <Briefing cossack={cossack} />}</WithCossack>
    </KozakScreen>
  );
}

function Briefing({ cossack }: { cossack: Cossack }) {
  const { storage, analytics } = useGame();
  const { grid, customError } = useFightPlan();
  const fights = useFightStart();
  const navigate = useNavigate();
  const now = useNow();
  const loadUser = useCallback(() => storage.account.current(), [storage]);
  const [user] = useLoad(loadUser);
  const [refusal, setRefusal] = useState<FightRefusal | null>(null);
  const config = toConfig(grid);
  const energy = cossack.energy('fight', now);
  const session = storage.gameSessions.fight.load();
  const { look, rank } = cossack.standing;
  const name = user.status === 'ready' ? cossackName(user.value) : null;

  const start = (fight: FightConfig) => {
    const refused = fights.start(fight);

    if (refused !== null) {
      setRefusal(refused);

      return;
    }
    // The next fight starts from this one (§6.2); a failure is not worth stopping a fight for.
    void storage.settings.save(fight).catch(() => undefined);
    analytics.track({ name: 'workout_started', mode: 'fight' });
    void navigate(kozakPaths.fightBattle);
  };

  return (
    <div className="k-prep__layout">
      <div className="k-prep__scene k-duel">
        <ShadowDuel look={look} label={fightBriefingTexts.scene(lookTexts[look].figure)} />
        <p className="k-duel__plate">
          <b>{name ?? rankNames[rank.id]}</b>
          {name !== null && ` · ${rankNames[rank.id]}`}
        </p>
        <span className="k-duel__versus" aria-hidden="true">
          {fightBriefingTexts.versus}
        </span>
        <p className="k-duel__plate k-duel__plate--shadow">
          <b>{fightBriefingTexts.shadow}</b> · {fightBriefingTexts.shadowRole}
        </p>
      </div>
      <div className="k-prep__content">
        <Title className="k-title">{fightBriefingTexts.title}</Title>
        <p className="k-lead">{fightBriefingTexts.lead}</p>
        <MemoryWarning />
        {customError !== null && <p className="notice notice--warning">{fightEditorTexts.customFailed}</p>}
        {session !== null && <Resume session={session} />}
        {config === null ? <p className="k-brief__empty">{fightBriefingTexts.empty}</p> : <PlanCard config={config} />}
        <p className="k-brief__rules">
          <b>{fightBriefingTexts.roundWon}</b>
          {fightBriefingTexts.roundRule}
          <b>{fightBriefingTexts.fightWon}</b>
          {fightBriefingTexts.fightRule}
        </p>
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

// A round of the plan with the sets of every exercise, or rounds in a row that repeat it: «Раунди 1–3».
interface RoundGroup {
  readonly from: number;
  readonly to: number;
  readonly sets: readonly { readonly exercise: ExerciseRef; readonly reps: number }[];
}

function roundGroups(config: FightConfig): RoundGroup[] {
  const groups: RoundGroup[] = [];

  for (let round = 0; round < roundsOf(config); round += 1) {
    const sets = config.exercises.flatMap(({ id, name, sets: reps }) => reps.slice(round, round + 1).map((count) => ({ exercise: { id, name }, reps: count })));
    const last = groups.at(-1);

    if (last !== undefined && last.sets.length === sets.length && last.sets.every((set, index) => set.reps === sets[index]?.reps)) {
      groups[groups.length - 1] = { ...last, to: round + 1 };
    } else {
      groups.push({ from: round + 1, to: round + 1, sets });
    }
  }

  return groups;
}

// §6.3: the plan of the fight round by round, what the shadow does and the player has to match, and
// the way to change it.
function PlanCard({ config }: { config: FightConfig }) {
  const titleId = useId();
  const reps = config.exercises.reduce((total, { sets }) => total + sets.reduce((sum, count) => sum + count, 0), 0);

  return (
    <section className="k-plan" aria-labelledby={titleId}>
      <h2 id={titleId} className="visually-hidden">
        {fightBriefingTexts.plan}
      </h2>
      <p className="k-plan__head">
        <span>{fightBriefingTexts.summary(config.exercises.length, roundsOf(config))}</span>
        <span>
          <b>{reps}</b> {fightBriefingTexts.reps(reps)}
        </span>
      </p>
      <ol className="k-plan__rounds" role="list">
        {roundGroups(config).map(({ from, to, sets }) => (
          <li key={from} className="k-plan__round">
            <span className="k-plan__name">{from === to ? fightBriefingTexts.round(from) : fightBriefingTexts.rounds(from, to)}</span>
            <span className="k-plan__sets">
              {sets.map(({ exercise, reps: count }) => (
                <span key={exercise.id} className="k-plan__set">
                  {exercise.name} <b>{count}</b>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <Link className="k-button k-button--secondary k-plan__edit" to={kozakPaths.fightEdit}>
        <KozakIcon name="settings" className="k-button__icon" />
        {fightBriefingTexts.edit}
      </Link>
    </section>
  );
}

// A fight in progress waits for the player: the briefing offers it back.
function Resume({ session }: { session: FightSession }) {
  const titleId = useId();

  return (
    <section className="k-card k-card--active" aria-labelledby={titleId}>
      <h2 id={titleId} className="k-card__title">
        {fightBriefingTexts.resumeTitle}
      </h2>
      <p className="k-card__text">
        {fightBriefingTexts.resumeProgress(session.stages.filter(({ done }) => done !== null).length, session.stages.length)}
      </p>
      <Link className="k-button k-button--primary" to={kozakPaths.fightBattle}>
        {fightBriefingTexts.resume}
      </Link>
    </section>
  );
}
