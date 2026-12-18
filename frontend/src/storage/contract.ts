import type { ExerciseRef } from '../domain/catalog/exercise';
import type { ArenaConfig, ArenaMode, FightConfig, TallyConfig } from '../domain/config/types';
import type { ArenaSession, JourneySession, Session } from '../domain/engine/session';
import type { Attempt } from '../domain/history/attempt';
import type { Statistics } from '../domain/history/statistics';
import type { DailyGoal } from '../domain/kozak/daily';
import type { EnergyPool } from '../domain/kozak/energy';
import type { Goal, TrackedGoal } from '../domain/kozak/goals';
import type { GameRecord } from '../domain/kozak/record';
import type { Outcome } from '../domain/results/results';

// Screens reach data only through these interfaces (section 3.7 of the plan).

// §24.11: the longest name the player may give the cossack.
export const NICKNAME_MAX = 40;

// The account of the player. The game needs one: signing in with Google opens it on any browser (§23.1).
export interface CurrentUser {
  readonly id: string;
  readonly createdAt: string;
  // §24.11: the name the player gave the cossack.
  readonly nickname: string | null;
  // What Google told about the person, so the screen shows whose account is open.
  readonly name: string | null;
  readonly email: string | null;
}

export interface CustomExercise extends ExerciseRef {
  readonly description: string;
}

// §6.2, §6.6: the last fight of each kind the player put together, in rounds and as a count, and the
// kind chosen last, so the next fight starts from it. The journey sets its levels itself.
export interface Settings {
  readonly fight?: FightConfig;
  readonly tally?: TallyConfig;
  readonly chosen?: ArenaMode;
}

// History filters (§14.3). Times are UTC instants: the period includes `from` and excludes `to`.
// The levels of the journey (§24.5) have a mode of their own.
export interface AttemptFilter {
  readonly mode?: Attempt['mode'];
  // §14.3: the battles of a pool of energy: the fights, or the journey with the duel.
  readonly pool?: EnergyPool;
  readonly outcome?: Outcome;
  // §14.3: the attempts that have this exercise, by its id.
  readonly exercise?: string;
  readonly from?: string;
  readonly to?: string;
}

export interface AttemptQuery extends AttemptFilter {
  readonly limit?: number;
  // The `nextCursor` of the previous page.
  readonly cursor?: string;
}

// pending: waits in the browser for the server (§15.4); rejected: the server refused it,
// so sending it again would not help.
export type AttemptStatus = 'saved' | 'pending' | 'rejected';

export interface StoredAttempt {
  readonly attempt: Attempt;
  readonly status: AttemptStatus;
}

export interface AttemptPage {
  readonly items: readonly StoredAttempt[];
  readonly nextCursor: string | null;
}

export interface AccountStore {
  // null until the person signs in with Google: the game needs an account (§23.1).
  current(): Promise<CurrentUser | null>;
  // §24.11: the name the player gives the cossack; null or an empty one takes it away.
  rename(nickname: string | null): Promise<void>;
  // §22: whether the game counts the battles of the player for the numbers of §19. It does until the
  // player turns the analytics off; the choice belongs to the account, so it holds on every browser.
  // A browser without an account counts nothing.
  analytics(): Promise<boolean>;
  // §22: the player turns the analytics of the account off or on again.
  setAnalytics(enabled: boolean): Promise<void>;
  // §23.2: the browser forgets the account. Its attempts that still wait here stay until the
  // account signs in on this browser again.
  signOut(): Promise<void>;
  // Removes the data on the server and in this browser, and the browser forgets the account (§15.5).
  deleteData(): Promise<void>;
}

export interface ExerciseStore {
  list(): Promise<readonly CustomExercise[]>;
  // Creates or changes the exercise with this id and returns it as saved.
  save(exercise: CustomExercise): Promise<CustomExercise>;
  remove(id: string): Promise<void>;
}

// The last fight of the player, so the next one starts from it (§6.2, §6.6).
export interface SettingsStore {
  get(): Promise<Settings>;
  // Keeps the fight as the last of its kind, and its kind as the one chosen last.
  save(config: ArenaConfig): Promise<void>;
}

export interface AttemptStore {
  // Resolves once the attempt is safe in the browser. It reaches the server in the background.
  save(attempt: Attempt): Promise<void>;
  get(id: string): Promise<StoredAttempt | null>;
  list(query?: AttemptQuery): Promise<AttemptPage>;
  // Counts every attempt the history shows, so the numbers always agree with it (§14.2).
  stats(filter?: AttemptFilter): Promise<Statistics>;
  // §24: what the attempts of the game add up to, the attempts that wait in the browser included.
  // Its days go by the calendar of the player in this time zone of the IANA database (§24.12).
  game(timeZone: string): Promise<GameRecord>;
  // Sends the attempts that wait in the browser. The game calls it on start and on a retry.
  flush(): Promise<void>;
  // How many attempts of the user still wait in this browser for the server (§15.4).
  unsent(): Promise<number>;
}

// §24.13: the goals of the player and how far the fights have taken them.
export interface GoalStore {
  // In the order they were set. The fights that wait in the browser count as well.
  list(): Promise<readonly TrackedGoal[]>;
  // Sets the goal with this id, or changes it.
  save(goal: Goal): Promise<void>;
  remove(id: string): Promise<void>;
}

// §24.14: the daily goals of the player: a fight to win on chosen days of the week. The days won come
// with the record of the game (GameRecord.daily), which counts the fights that wait in the browser too.
export interface DailyGoalStore {
  // In the order they were set.
  list(): Promise<readonly DailyGoal[]>;
  // Sets the goal with this id, or changes it.
  save(goal: DailyGoal): Promise<void>;
  remove(id: string): Promise<void>;
}

// The attempt in progress lives in the browser only, so a workout does not need the network.
export interface ActiveSessionStore<TSession extends Session = Session> {
  load(): TSession | null;
  save(session: TSession): void;
  clear(): void;
}

export interface GameSessions extends Readonly<Record<EnergyPool, ActiveSessionStore>> {
  // A fight in rounds or as a count: both take the energy of fights.
  readonly fight: ActiveSessionStore<ArenaSession>;
  // A level of the journey or a battle of the duel with the King: both take the energy of the journey.
  readonly campaign: ActiveSessionStore<JourneySession>;
}

export interface GameStorage {
  // false when the browser refuses localStorage: an attempt in progress will not survive a reload (§17.2).
  readonly persistent: boolean;
  readonly account: AccountStore;
  readonly exercises: ExerciseStore;
  readonly settings: SettingsStore;
  readonly attempts: AttemptStore;
  readonly goals: GoalStore;
  readonly dailyGoals: DailyGoalStore;
  // The battles of the game in progress, one for each pool of energy (§24.4): a fight and a level
  // of the journey wait apart from each other.
  readonly gameSessions: GameSessions;
}
