import { useCallback, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { roundsOf, toConfig } from '../../../domain/config/grid';
import type { FightConfig } from '../../../domain/config/types';
import type { FightSession } from '../../../domain/engine/session';
import { FIGHT_GLORY } from '../../../domain/kozak/glory';
import { energyStatus, fightBriefingTexts, fightEditorTexts, foeTexts, formatWait, lookTexts } from '../../../i18n/kozak';
import { Title } from '../../components/Screen';
import { MemoryWarning } from '../../components/notices';
import { useGame } from '../../game';
import { useLoad } from '../../useLoad';
import { VersusScene } from '../art/Versus';
import { kozakPaths } from '../paths';
import { cossackName, EnergyCost, EnergyMeter, KozakIcon, KozakScreen, WithCossack } from '../parts';
import { useNow, type Cossack } from '../record';
import { useFightStart, type FightRefusal } from './FightArena';
import { useFightPlan } from './FightPlan';

// §24.11: a name longer than this takes a smaller size under the cossack, so even the longest name the
// player may give him, 40 letters, fits in its two lines.
const LONG_NAME = 20;

/**
 * §6, §24.6: the fight before it starts, laid out as the task of a level of the journey. The cossack
 * stands face to face with a foe of the era, who does the plan round by round as the card beside them
 * says; doing no less wins a set (§6.4). The title names the foe. The card leads to the editor, and
 * the one button at the bottom starts the fight for a unit of the energy of fights.
 */
export function FightBriefing() {
  const { foe } = useFightPlan();

  return (
    <KozakScreen title={foeTexts[foe].title} className="k-brief">
      <WithCossack>{(cossack) => <Briefing cossack={cossack} />}</WithCossack>
    </KozakScreen>
  );
}

function Briefing({ cossack }: { cossack: Cossack }) {
  const { storage, analytics } = useGame();
  const { grid, customError, repeated, foe } = useFightPlan();
  const fights = useFightStart();
  const navigate = useNavigate();
  const now = useNow();
  const loadUser = useCallback(() => storage.account.current(), [storage]);
  const [user] = useLoad(loadUser);
  const [refusal, setRefusal] = useState<FightRefusal | null>(null);
  const config = toConfig(grid);
  const energy = cossack.energy('fight', now);
  const session = storage.gameSessions.fight.load();
  const { look } = cossack.standing;
  // §24.11: the names stand under the two only when the cossack has one.
  const name = user.status === 'ready' ? cossackName(user.value) : null;

  const start = (fight: FightConfig) => {
    const refused = fights.start(fight);

    if (refused !== null) {
      setRefusal(refused);

      return;
    }
    // The next fight starts from this one (§6.2); a failure is not worth stopping a fight for.
    void storage.settings.save(fight).catch(() => undefined);
    // §19: a past fight «Повторити» brought counts as a repeat as well as a start.
    if (repeated) {
      analytics.track({ name: 'workout_repeated', mode: 'fight' });
    }
    analytics.track({ name: 'workout_started', mode: 'fight' });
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
        <p className="k-lead">{fightBriefingTexts.lead}</p>
        <MemoryWarning />
        {customError !== null && <p className="notice notice--warning">{fightEditorTexts.customFailed}</p>}
        {session !== null && <Resume session={session} />}
        {config === null ? <p className="k-brief__empty">{fightBriefingTexts.empty}</p> : <PlanCard config={config} />}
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

// §6.3: the plan of the fight round by round, what the foe does and the player has to match, and
// the way to change it. Every round has its line, the same as the one before it too.
function PlanCard({ config }: { config: FightConfig }) {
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
