import { lazy, Suspense, useMemo, useState } from 'react';
import { NavLink, Outlet, Route, Routes } from 'react-router';
import { kozakTexts } from '../../i18n/kozak';
import { ScrollToTop, SiteLinks } from '../components/routing';
import { SignInOutcome } from '../components/SignIn';
import { DataVersionContext } from '../data';
import { GameProvider, type Game } from '../game';
import { CossackScreen } from './CossackScreen';
import { DailyGoalScreen } from './DailyGoalScreen';
import { FightArena } from './fight/FightArena';
import { FightBattle } from './fight/FightBattle';
import { FightBriefing } from './fight/FightBriefing';
import { FightEditor } from './fight/FightEditor';
import { FightPlanRoute } from './fight/FightPlan';
import { FightResult } from './fight/FightResult';
import { GameStatus, PlayerMenu } from './GameHeader';
import { GoalsScreen } from './GoalsScreen';
import { HistoryScreen } from './HistoryScreen';
import { KozakNotFound } from './journey/common';
import { KOZAK_BASE, kozakPaths } from './paths';
import { KozakIcon, type KozakIconName } from './parts';
import { RanksScreen } from './RanksScreen';
import { SettingsScreen } from './SettingsScreen';
import { SignedIn } from './SignInScreen';
import { CossackProvider } from './record';

/*
 * §24.5: the journey loads when the player opens it. Its maps, its story and the duel with the King
 * are the largest part of the game, so the other sections start without them (section 6.4 of the plan).
 */
const BattleScreen = lazy(() => import('./journey/BattleScreen').then((module) => ({ default: module.BattleScreen })));
const CampaignScreen = lazy(() => import('./journey/CampaignScreen').then((module) => ({ default: module.CampaignScreen })));
const JourneyScreen = lazy(() => import('./journey/JourneyScreen').then((module) => ({ default: module.JourneyScreen })));
const OutcomeScreen = lazy(() => import('./journey/OutcomeScreen').then((module) => ({ default: module.OutcomeScreen })));
const PrepScreen = lazy(() => import('./journey/PrepScreen').then((module) => ({ default: module.PrepScreen })));
const StageScreen = lazy(() => import('./journey/StageScreen').then((module) => ({ default: module.StageScreen })));

// §24: the section «Гра» under /game, the cossack game of the site and the only place of its workouts.
// §23.1: it needs an account, so a browser nobody signed in on sees the way in on every screen.
export function KozakApp({ game }: { game: Game }) {
  const [version, setVersion] = useState(0);
  const data = useMemo(() => ({ version, changed: () => setVersion((value) => value + 1) }), [version]);

  return (
    <GameProvider game={game}>
      <DataVersionContext value={data}>
        <ScrollToTop />
        <SiteLinks base={KOZAK_BASE} />
        {/* §23.2: Google brings the browser back to the screen the sign-in started from. */}
        <SignInOutcome />
        <SignedIn>
          <CossackProvider>
            <GameStatus />
            <KozakRoutes />
          </CossackProvider>
        </SignedIn>
      </DataVersionContext>
    </GameProvider>
  );
}

function KozakRoutes() {
  return (
    <Routes>
      {/* A battle covers the whole screen. */}
      <Route
        path="journey/battle"
        element={
          <Suspense fallback={null}>
            <BattleScreen />
          </Suspense>
        }
      />
      <Route path="fight/battle" element={<FightBattle />} />
      <Route element={<KozakLayout />}>
        <Route index element={<CossackScreen />} />
        <Route path="ranks" element={<RanksScreen />} />
        <Route path="goals" element={<GoalsScreen />} />
        <Route path="goals/daily/new" element={<DailyGoalScreen />} />
        <Route path="history" element={<HistoryScreen />} />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="fight" element={<FightArena />}>
          {/* The briefing and the editor share the fight the player is putting together. */}
          <Route element={<FightPlanRoute />}>
            <Route index element={<FightBriefing />} />
            <Route path="edit" element={<FightEditor />} />
          </Route>
          <Route path="result/:id" element={<FightResult />} />
        </Route>
        <Route path="journey">
          <Route index element={<JourneyScreen />} />
          <Route path="result/:id" element={<OutcomeScreen />} />
          <Route path=":campaign" element={<CampaignScreen />} />
          <Route path=":campaign/:stage" element={<StageScreen />} />
          <Route path=":campaign/:stage/:level" element={<PrepScreen />} />
        </Route>
        <Route path="*" element={<KozakNotFound />} />
      </Route>
    </Routes>
  );
}

// The goals and the history are `more`: a phone finds them behind «Ще» beside the menu of the player.
// The settings belong to the player rather than to the game, so only that menu leads there
// (GameHeader.tsx).
const SECTIONS: readonly { to: string; icon: KozakIconName; label: string; end: boolean; more: boolean }[] = [
  { to: kozakPaths.cossack, icon: 'cossack', label: kozakTexts.nav.cossack, end: true, more: false },
  { to: kozakPaths.fight, icon: 'fight', label: kozakTexts.nav.fight, end: false, more: false },
  { to: kozakPaths.journey, icon: 'journey', label: kozakTexts.nav.journey, end: false, more: false },
  { to: kozakPaths.ranks, icon: 'ranks', label: kozakTexts.nav.ranks, end: false, more: false },
  { to: kozakPaths.goals, icon: 'target', label: kozakTexts.nav.goals, end: false, more: true },
  { to: kozakPaths.history, icon: 'history', label: kozakTexts.nav.history, end: false, more: true },
];

// The sections of the game on the left of a wide screen; on a phone a bar at the bottom of the
// screen, in reach of the thumb, with the four main sections and «Ще».
function KozakLayout() {
  return (
    <div className="kozak">
      <div className="kozak__aside">
        <nav className="kozak-nav" aria-label={kozakTexts.section}>
          {SECTIONS.map(({ to, icon, label, end, more }) => (
            <NavLink key={to} to={to} end={end} className={more ? 'kozak-nav__link kozak-nav__link--more' : 'kozak-nav__link'}>
              <KozakIcon name={icon} className="kozak-nav__icon" />
              <span>{label}</span>
            </NavLink>
          ))}
          <PlayerMenu place="tabs" />
        </nav>
      </div>
      <div className="kozak__main">
        {/* The screens of the journey come a moment later, while the sections stay in place. */}
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
