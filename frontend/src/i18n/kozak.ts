import type { ArenaMode } from '../domain/config/types';
import type { DailyErrorCode, DayOutcome, Weekday } from '../domain/kozak/daily';
import type { KingStage } from '../domain/kozak/duel';
import type { EnergyPool } from '../domain/kozak/energy';
import type { Foe } from '../domain/kozak/foes';
import type { CampaignId, LevelType } from '../domain/kozak/journey';
import type { Status } from '../domain/kozak/progress';
import type { Look, RankId } from '../domain/kozak/ranks';
import type { Outcome, RoundScore } from '../domain/results/results';
import {
  GOAL_EXERCISES_MAX,
  GOAL_TARGET_DEFAULT,
  GOAL_TARGET_MAX,
  GOAL_TARGET_MIN,
  type GoalErrorCode,
  type GoalStatus,
} from '../domain/kozak/goals';
import { formatCount } from './format';
import { campaignNames } from './kozak-names';
import { plural } from './plural';

// §24: the texts of the cossack game. The game speaks to the player in the present tense, so
// every phrase stays the same whoever plays.

export const rankNames: Record<RankId, string> = {
  dzhura: 'Джура',
  zastavnyi: 'Заставний',
  roiovyi: 'Ройовий',
  kozak: 'Козак',
  znachkovyi: 'Значковий',
  vistun: 'Вістун',
  chotar: 'Чотар',
  pidkhorunzhyi: 'Підхорунжий',
  khorunzhyi: 'Хорунжий',
  sotnyk: 'Сотник',
  pidosavul: 'Підосавул',
  osavul: 'Осавул',
  'viiskovyi-starshyna': 'Військовий старшина',
  polkovnyk: 'Полковник',
  'heneral-osavul': 'Генерал-осавул',
  'heneral-khorunzhyi': 'Генерал-хорунжий',
  'heneral-polkovnyk': 'Генерал-полковник',
  heneral: 'Генерал',
  marshal: 'Маршал',
  hetman: 'Гетьман',
};

// §24.2: the look of the cossack grows richer with the rank, and the ranks of one look make a group.
export const lookTexts: Record<Look, { group: string; figure: string }> = {
  recruit: {
    group: 'Молодші',
    figure: 'Джура у вишиванці, синіх шароварах і з червоним поясом, із шаблею, на майдані Січі.',
  },
  cossack: {
    group: 'Козацтво',
    figure: 'Козак у шкіряній безрукавці поверх вишиванки, з червоним поясом і шаблею, на майдані Січі.',
  },
  officer: {
    group: 'Старшина',
    figure: 'Старшина в синьому жупані із золотими шнурами, з червоним поясом і шаблею, на майдані Січі.',
  },
  general: {
    group: 'Генералітет',
    figure: 'Генеральний старшина в багряному кунтуші із золотим шиттям і хутряним коміром, на майдані Січі.',
  },
  hetman: {
    group: 'Вершина',
    figure: 'Гетьман у синьому кунтуші із золотим шиттям, у хутряній шапці з пером і з булавою, на майдані Січі.',
  },
};

export const kozakTexts = {
  section: 'Розділи гри',
  nav: {
    cossack: 'Козак',
    fight: 'Бій',
    journey: 'Похід',
    ranks: 'Звання',
    goals: 'Цілі',
    history: 'Історія',
    settings: 'Налаштування',
    more: 'Ще',
  },
  loading: 'Збираємо літопис козака…',
  notFound: 'Тут нічого немає',
  notFoundText: 'Можливо, в адресі помилка. Повернись до козака або в похід.',
  toCossack: 'До козака',
};

const gloryAmount = (glory: number) => plural(glory, { one: '{n} слава', few: '{n} слави', many: '{n} слави' });
// The word after a number of glory: «2 слави».
const gloryWord = (glory: number) => plural(glory, { one: 'слава', few: 'слави', many: 'слави' });

// §24.2: the glory of the cossack and how much more the next rank needs, the same on the screens of the
// cossack and of the ranks and in the header of the game: «★ 11 слави», «Ще 14 слави до звання «Ройовий»».
export const gloryTexts = {
  word: gloryWord,
  more: 'Ще',
  toRank: 'до звання',
  quoted: (rank: string) => `«${rank}»`,
  // The way in one string, where its number cannot stand out: the hint of the header.
  left: (left: number, rank: string) => `Ще ${gloryAmount(left)} до звання «${rank}»`,
  // The bar of the way from the rank the cossack holds to the next one.
  progress: (rank: string) => `Поступ до звання «${rank}»`,
  top: 'Найвище звання здобуто',
};

// §24.3: what brings glory, on the page of the ranks.
export const gloryRewards = [
  ['Перемога в бою', '+1'],
  ['Рівень походу', '+2'],
  ['Бос етапу', '+5'],
  ['Раунд фінальної битви', '+5'],
  ['Кампанію пройдено', '+10'],
  ['Похід пройдено', '+30'],
] as const;

export const cossackTexts = {
  title: 'Козак',
  // Before the rank for a screen reader only: the screen shows the rank alone.
  rank: 'Звання:',
  // §24.11: over the rank, while the cossack has no name: «Як звати тебе, козаче? Напиши своє ім’я.»
  noName: 'Як звати тебе, козаче?',
  giveName: 'Напиши своє ім’я',
  // §24.7: every battle of the game, a large number over its word: «24 перемоги».
  record: 'Бойовий рахунок',
  wins: (count: number) => plural(count, { one: 'перемога', few: 'перемоги', many: 'перемог' }),
  draws: (count: number) => plural(count, { one: 'нічия', few: 'нічиї', many: 'нічиїх' }),
  losses: (count: number) => plural(count, { one: 'поразка', few: 'поразки', many: 'поразок' }),
  // §24.1: «Грати» of the site leads here, and the screen leads on to the battles.
  toFight: 'До бою',
  toJourney: 'У похід',
  // §24.12: the days in a row with a battle; a run without a battle today yet asks to go on.
  streak: (days: number) => plural(days, { one: '{n} день поспіль', few: '{n} дні поспіль', many: '{n} днів поспіль' }),
  streakToday: 'продовж сьогодні',
  // §24.10: every exercise of the player, the ready-made ones and their own.
  physical: 'Статистика',
  physicalExercise: 'Вправа',
  physicalBest: 'Рекорд за підхід',
  physicalWeek: 'За 7 днів',
  physicalTotal: 'Усього повторень',
  // Before the first set done, one card instead of a table of zeros and an empty chart.
  physicalEmpty: 'Після першого бою тут з’являться рекорди й повторення кожної вправи, а графік покаже останні 7 днів.',
  // §24.10: the repetitions of every day of the last seven, «840 повторень» over the chart.
  week: 'Останні 7 днів',
  // The exercises chosen in the table take the chart to themselves, and over it a pill with its name
  // takes each of them off again.
  weekPick: 'Вибрати для графіка за 7 днів',
  weekPicked: 'Вправи на графіку',
  weekDrop: (exercise: string) => `Прибрати вправу ${exercise} з графіка`,
  reps: (count: number) => plural(count, { one: 'повторення', few: 'повторення', many: 'повторень' }),
  dayReps: (count: number) => plural(count, { one: '{n} повторення', few: '{n} повторення', many: '{n} повторень' }),
  weekEmpty: 'За ці дні повторень не було. Наступний бій з’явиться тут.',
  weekNone: (exercises: number) => (exercises === 1 ? 'За ці дні цієї вправи не було.' : 'За ці дні цих вправ не було.'),
  customFailed: 'Не вдалося завантажити твої вправи, тут лише готові.',
};

// «Відтискання, Присідання і Підтягування»
const exerciseList = new Intl.ListFormat('uk', { type: 'conjunction' });
// After a number: «1 000 повторень», «ще 2 повторення».
const repsWord = (count: number) => plural(count, { one: 'повторення', few: 'повторення', many: 'повторень' });

// §24.13: the goals of the player: repetitions of one exercise or of several together that every
// battle since the goal was set brings closer, in fights and in the journey alike. «Кожен бій» says
// so: a level of the journey and a battle of the duel are battles too.
export const goalTexts = {
  title: 'Цілі',
  lead: 'Постав собі ціль: бій, який треба вигравати у вибрані дні тижня, або кількість повторень однієї вправи чи кількох разом.',
  // §24.13: the goals of a number of repetitions, under the daily goals of the section.
  totalTitle: 'Довгострокові цілі',
  totalLead: 'Кількість повторень однієї вправи чи кількох разом. Рахуються повторення і з боїв, і з походу.',
  add: 'Додати ціль',
  // Before the first goal, the start of the sentence leads to the section of the goals.
  setFirst: 'Постав собі ціль',
  setFirstRest: `, наприклад ${formatCount(GOAL_TARGET_DEFAULT)} відтискань, і кожен бій наближатиме її.`,
  // Every goal reached and none in progress: «Постав нову» leads to the section.
  allReached: 'Усі цілі досягнуто.',
  setNew: 'Постав нову',
  setNewRest: ', і кожен бій наближатиме її.',
  // The filter of the section and what it finds.
  filter: 'Стан',
  statuses: { active: 'У процесі', reached: 'Досягнуті' } satisfies Record<GoalStatus, string>,
  empty: `Ще жодної цілі. Постав першу, наприклад ${formatCount(GOAL_TARGET_DEFAULT)} відтискань, і кожен бій наближатиме її.`,
  emptyStatus: { active: 'Цілей у процесі немає.', reached: 'Досягнутих цілей ще немає.' } satisfies Record<GoalStatus, string>,
  // The exercises of a goal, which name it.
  names: (names: readonly string[]) => exerciseList.format(names),
  // The repetitions done of the target, both numbers alike: «412 з 1 000 повторень».
  of: 'з',
  repsOf: (target: number) => plural(target, { one: 'повторення', few: 'повторень', many: 'повторень' }),
  // Under the bar of a goal: «з 10 грудня · ще 588 повторень».
  since: (day: string) => `з ${day}`,
  left: (left: number) => `ще ${formatCount(left)} ${repsWord(left)}`,
  // A goal reached, «✓ Досягнуто 24 грудня»: the battles since count no more.
  achieved: 'Досягнуто',
  bar: (names: string) => `Поступ до цілі: ${names}`,
  remove: (names: string, target: number) => `Видалити ціль: ${names}, ${formatCount(target)} ${repsWord(target)}`,
  removeTitle: 'Видалити ціль?',
  removeText: 'Бої, які вже наблизили ціль, лишаться в історії.',
  removeConfirm: 'Видалити',
  // The dialog of a new goal.
  create: 'Нова ціль',
  target: 'Скільки повторень',
  targetHint: `Від ${formatCount(GOAL_TARGET_MIN)} до ${formatCount(GOAL_TARGET_MAX)}. Повторення вибраних вправ рахуються разом.`,
  exercises: 'Вправи',
  counts: 'Ціль рахує повторення з цієї хвилини: і в боях, і в поході.',
  errors: {
    'goal-exercise-required': 'Вибери хоча б одну вправу.',
    'goal-exercises-too-many': `Вибери не більше ${GOAL_EXERCISES_MAX} вправ.`,
    'goal-target-required': 'Напиши, скільки повторень.',
  } satisfies Record<GoalErrorCode, string>,
  // §24.13: the toast of the set of a battle that reaches a goal: «Відтискання: 1 000 повторень.»
  reachedTitle: 'Ціль досягнуто',
  reached: (names: string, target: number) => `${names}: ${formatCount(target)} ${repsWord(target)}.`,
};

// The days of the week as ISO 8601 numbers them, Monday first: «Пн» on a chip, the whole name in a sentence.
const WEEKDAY_SHORT: Readonly<Record<Weekday, string>> = { 1: 'Пн', 2: 'Вт', 3: 'Ср', 4: 'Чт', 5: 'Пт', 6: 'Сб', 7: 'Нд' };
const WEEKDAY_NAME: Readonly<Record<Weekday, string>> = {
  1: 'понеділок',
  2: 'вівторок',
  3: 'середа',
  4: 'четвер',
  5: 'п’ятниця',
  6: 'субота',
  7: 'неділя',
};
// «у понеділок», «у середу»: when the next fight of a goal comes.
const WEEKDAY_ON: Readonly<Record<Weekday, string>> = {
  1: 'у понеділок',
  2: 'у вівторок',
  3: 'у середу',
  4: 'у четвер',
  5: 'у п’ятницю',
  6: 'у суботу',
  7: 'у неділю',
};

// The days of a goal: «Щодня», «Пн, Ср, Пт».
function goalDays(days: readonly Weekday[]): string {
  return days.length === 7 ? 'Щодня' : days.map((day) => WEEKDAY_SHORT[day]).join(', ');
}

// §24.14: the daily goals of the player: a fight to win on chosen days of the week, in rounds or as a count.
export const dailyTexts = {
  title: 'Цілі на день',
  lead: 'Бій, який треба вигравати у вибрані дні тижня. День без перемоги в ньому — поразка.',
  add: 'Ціль на день',
  empty: 'Ще жодної цілі на день. Склади бій і вибери дні тижня, коли його треба вигравати.',
  // The fight of a goal in a line: «3 раунди · 96 повторень», «Набір кількості · 150 повторень».
  plan: (mode: ArenaMode, rounds: number, reps: number) =>
    `${mode === 'tally' ? 'Набір кількості' : plural(rounds, { one: '{n} раунд', few: '{n} раунди', many: '{n} раундів' })} · ${formatCount(reps)} ${repsWord(reps)}`,
  days: goalDays,
  weekday: (day: Weekday) => WEEKDAY_SHORT[day],
  weekdayName: (day: Weekday) => WEEKDAY_NAME[day],
  // What today asks of the goal.
  due: 'Сьогодні — бій цілі',
  won: 'Сьогодні виконано',
  next: (day: Weekday) => `Наступний бій ${WEEKDAY_ON[day]}`,
  fight: 'До бою',
  // The days won and lost since the goal was set: «5 перемог · 2 поразки».
  tally: (wins: number, losses: number) =>
    `${plural(wins, { one: '{n} перемога', few: '{n} перемоги', many: '{n} перемог' })} · ${plural(losses, {
      one: '{n} поразка',
      few: '{n} поразки',
      many: '{n} поразок',
    })}`,
  week: 'Цей тиждень',
  // A day of the week of the goal, as a screen reader hears it: «понеділок: виграно».
  dayOutcome: (day: Weekday, outcome: DayOutcome) =>
    `${WEEKDAY_NAME[day]}: ${{ won: 'виграно', lost: 'програно', due: 'сьогодні, ще можна виграти', ahead: 'попереду', off: 'не рахується' }[outcome]}`,
  remove: (names: string, days: readonly Weekday[]) => `Видалити ціль на день: ${names}, ${goalDays(days)}`,
  removeTitle: 'Видалити ціль на день?',
  removeText: 'Бої цілі лишаться в історії.',
  // The screen of a new daily goal.
  create: 'Нова ціль на день',
  createLead: 'Склади бій і вибери дні тижня, коли його треба вигравати. Бій цілі не зміниться, а почати його можна з цілі.',
  dayPicker: 'Дні тижня',
  counts: 'Ціль рахує дні з сьогодні. Якщо сьогодні один із її днів, бій цілі треба виграти до кінця дня, інакше день програно.',
  save: 'Додати ціль',
  cancel: 'Скасувати',
  errors: {
    'daily-exercise-required': 'Додай у бій хоча б одну вправу.',
    'daily-days-required': 'Вибери хоча б один день тижня.',
  } satisfies Record<DailyErrorCode, string>,
  // The briefing of a fight of the goal.
  briefing: (days: readonly Weekday[]) => `Ціль на день · ${goalDays(days)}`,
  gone: 'Такої цілі на день уже немає, тож тут твій звичайний бій.',
  // The result of a fight of the goal.
  resultWon: 'Ціль на день виконано: день виграно.',
  resultNot: 'Це бій цілі на день. День виграє лише перемога.',
  // The history marks the fights of a goal.
  history: 'ціль на день',
};

export const ranksTexts = {
  title: 'Звання',
  lead: 'Звання зростає зі славою, а з ним багатшає й вигляд козака.',
  all: 'Усі звання',
  current: 'Зараз',
  left: (left: number) => `Ще ${gloryAmount(left)}`,
  from: (glory: number) => `від ${glory}`,
  // Read before the name of a rank: the circle with its number is a picture.
  number: (number: number) => `${number}. `,
  progress: 'Твій поступ',
  toCossack: 'До козака',
  howTitle: 'Як здобути славу',
  // §24.6: the foe of every rank, the one the cossack fights while he holds it.
  foesTitle: 'Суперники',
  foesLead: 'На кожному званні ти б’єшся зі своїм суперником.',
  // Under the name of a foe stands the rank that brings him; a screen reader hears the word first.
  foeRank: 'Звання',
  // The foe of the rank the cossack holds, and the ones not met yet, which stand dark; a screen
  // reader hears it.
  foeNow: 'зараз',
  foeAhead: 'ще попереду',
};

// §24.1: the header of the game tells the state of the cossack instead of repeating its sections.
export const statusTexts = {
  label: 'Стан козака',
  // The badge reads «★ Джура 6», its hint how much more the next rank needs; a screen reader hears words.
  rank: (rank: string, glory: number) => `Звання «${rank}», ${gloryAmount(glory)}`,
  // The menu of the player: the account and its settings.
  menu: 'Меню гравця',
};

// §14, §24.1: the one history of every attempt, a section of the game.
export const gameHistoryTexts = {
  title: 'Історія',
  // A level of the journey and a battle of the duel are fights the game has planned, so «бої» says it all.
  lead: 'Усі завершені бої.',
  // The word after the number of attempts: «12 боїв».
  total: (count: number) => plural(count, { one: 'бій', few: 'бої', many: 'боїв' }),
  // Where an attempt comes from: a fight of the game, a level of the journey or a battle of the duel (§24.1).
  kinds: { fight: 'Бій', tally: 'Набір кількості', journey: 'Похід', duel: 'Фінальна битва' },
  // §6.6: a fight of «набір кількості» by its repetitions: «2 вправи · 150 з 150 повторень».
  tally: (exercises: number, done: number, target: number) =>
    `${plural(exercises, { one: '{n}\u00a0вправа', few: '{n}\u00a0вправи', many: '{n}\u00a0вправ' })} · ${done}\u00a0з\u00a0${target} повторень`,
  journey: 'Похід',
  // Non-breaking spaces keep «етап 1» and «3 з 4» on one line.
  level: (campaign: string, stage: number, done: number, total: number) =>
    `${campaign} · етап\u00a0${stage} · ${done}\u00a0з\u00a0${total} підходів`,
  round: (number: number, done: number, total: number) => `раунд\u00a0${number} · ${done}\u00a0з\u00a0${total} підходів`,
  empty: 'Історія ще порожня. Тут з’являться завершені бої.',
  toFight: 'До бою',
  toJourney: 'У похід',
};

// §15.5, §23, §24.1: the data of the player, a section of the game. The texts of its cards are those
// of the account (accountTexts).
export const settingsTexts = {
  title: 'Налаштування',
  // §24.11: the name the player gives the cossack.
  nameTitle: 'Ім’я козака',
  nameLabel: 'Ім’я або псевдонім',
  nameText: 'Його видно над званням козака.',
  nameFallback: (name: string) => `Без нього козак носитиме ім’я з Google: ${name}.`,
  namePlaceholder: 'Наприклад, Іван Сірко',
  nameSave: 'Зберегти',
  nameSaved: 'Ім’я козака збережено.',
  nameCleared: 'Козак лишився без власного імені.',
};

export const energyTexts: Record<EnergyPool, { name: string; every: string }> = {
  fight: { name: 'Енергія боїв', every: '+1 кожні 2 години' },
  campaign: { name: 'Енергія походу', every: '+1 кожні 2 години' },
};

export const energyStatus = {
  value: (value: number, max: number) => `${value} / ${max}`,
  // What a screen reader says instead of the slash.
  spoken: (value: number, max: number) => `${value} з ${max}`,
  // In the header of the game, where the bolt alone names the energy.
  named: (name: string, value: number, max: number) => `${name}: ${value} з ${max}`,
  full: 'Повна',
  next: (time: string) => `+1 через ${time}`,
  empty: (time: string) => `Енергії немає. Наступна одиниця через ${time}.`,
  soon: 'менше хвилини',
  // §24.4: what a start takes, next to its bolt: «⚡ −1»; a screen reader hears the word.
  cost: '−1',
  costSpoken: '−1 енергія',
};

// How long until the next unit: «1 год 5 хв», «35 хв», «менше хвилини».
export function formatWait(ms: number): string {
  const minutes = Math.ceil(ms / 60_000);

  if (minutes < 1) {
    return energyStatus.soon;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return [hours > 0 ? `${hours} год` : null, rest > 0 ? `${rest} хв` : null].filter(Boolean).join(' ');
}

// §6.2: the editor of a fight, exercises by rounds.
export const fightEditorTexts = {
  title: 'Склади бій',
  lead: 'Вправи в рядках, раунди в стовпцях.',
  // §6.6: the kind of the fight, «Раунди» or «Набір кількості».
  kind: 'Вид бою',
  kinds: { fight: 'Раунди', tally: 'Набір кількості' } satisfies Record<ArenaMode, string>,
  leadTally: 'Вправи й скільки повторень набрати в кожній: підходами, скільки їх знадобиться.',
  tallyList: 'Набір кількості',
  target: (exercise: string) => `${exercise}: скільки набрати`,
  targetLess: (exercise: string) => `Менше: ${exercise}`,
  targetMore: (exercise: string) => `Більше: ${exercise}`,
  tallyHint: 'Натисни число, щоб змінити кількість.',
  // «2 вправи · 60 повторів» at the bottom of the editor of a count.
  tallyTotals: (exercises: number, reps: number) =>
    [
      plural(exercises, { one: '{n} вправа', few: '{n} вправи', many: '{n} вправ' }),
      plural(reps, { one: '{n} повтор', few: '{n} повтори', many: '{n} повторів' }),
    ].join(' · '),
  grid: 'Сітка бою',
  exercise: 'Вправа',
  // «Р» for «раунд» in the head of a column; a screen reader hears the whole word.
  round: (round: number) => `Р${round}`,
  roundName: (round: number) => `Раунд ${round}`,
  // The number of rounds in the corner of the grid: «Раунди − 3 +».
  roundsLabel: 'Раунди',
  addRound: 'Додати раунд',
  removeRound: 'Прибрати останній раунд',
  cell: (exercise: string, round: number) => `${exercise}, раунд ${round}`,
  less: (exercise: string, round: number) => `Менше: ${exercise}, раунд ${round}`,
  more: (exercise: string, round: number) => `Більше: ${exercise}, раунд ${round}`,
  addExercise: 'Додати вправу',
  removeExercise: (exercise: string) => `Прибрати вправу ${exercise}`,
  exerciseTotal: (exercise: string) => `Разом ${exercise}`,
  roundTotal: (round: number) => `Разом за раунд ${round}`,
  roundsTotal: 'Разом',
  grandTotal: 'Разом за бій',
  hint: 'Натисни число, щоб змінити повтори.',
  customFailed: 'Не вдалося завантажити твої вправи, доступні лише готові.',
  pickTitle: 'Додати вправу',
  pickNone: 'Усі вправи каталогу вже в бою. Додай власну.',
  custom: 'Власна вправа',
  manage: 'Мої вправи',
  // The bar at the bottom of the editor: «2 вправи · 3 раунди · 60 повторів» and the way back to the briefing.
  totals: (exercises: number, rounds: number, reps: number) =>
    [
      plural(exercises, { one: '{n} вправа', few: '{n} вправи', many: '{n} вправ' }),
      plural(rounds, { one: '{n} раунд', few: '{n} раунди', many: '{n} раундів' }),
      plural(reps, { one: '{n} повтор', few: '{n} повтори', many: '{n} повторів' }),
    ].join(' · '),
  done: 'Готово',
};

// §24.6: the foes of the era by name, one for every rank (domain/kozak/foes.ts): under the foe in
// the picture, in the title of the briefing, in «Іван Сірко проти яничара» as a screen reader says the
// two, and what the picture shows of him.
export const foeTexts: Readonly<
  Record<Foe, { readonly name: string; readonly title: string; readonly against: string; readonly figure: string }>
> = {
  robber: {
    name: 'Розбійник',
    title: 'Бій із розбійником',
    against: 'проти розбійника',
    figure: 'розбійник у пошарпаному каптані й білій пов’язці з пером, із шаблею в руці.',
  },
  nogai: {
    name: 'Ногаєць',
    title: 'Бій із ногайцем',
    against: 'проти ногайця',
    figure: 'ногаєць у гостроверхій шапці й оливковому каптані, із сагайдаком стріл за спиною й шаблею.',
  },
  tatar: {
    name: 'Татарин',
    title: 'Бій із татарином',
    against: 'проти татарина',
    figure: 'татарин у шоломі з пером і синьому каптані, з луком і шаблею.',
  },
  corsair: {
    name: 'Корсар',
    title: 'Бій із корсаром',
    against: 'проти корсара',
    figure: 'корсар у червоній пов’язці, білій сорочці й шкіряному жилеті, із шаблею.',
  },
  muscovite: {
    name: 'Московит',
    title: 'Бій із московитом',
    against: 'проти московита',
    figure: 'московит у хутряній шапці й довгому синьому каптані, зі списом.',
  },
  sipahi: {
    name: 'Сипаг',
    title: 'Бій із сипагом',
    against: 'проти сипага',
    figure: 'сипаг у білому тюрбані й золотавому каптані, зі списом і круглим щитом.',
  },
  landsknecht: {
    name: 'Ландскнехт',
    title: 'Бій із ландскнехтом',
    against: 'проти ландскнехта',
    figure: 'ландскнехт у капелюсі з пером і смугастому червоно-синьо-жовтому вбранні, з алебардою.',
  },
  janissary: {
    name: 'Яничар',
    title: 'Бій із яничаром',
    against: 'проти яничара',
    figure: 'яничар у високому білому ковпаку й червоному каптані, зі списом.',
  },
  hussar: {
    name: 'Гусар',
    title: 'Бій із гусаром',
    against: 'проти гусара',
    figure: 'польський гусар у шоломі й латах, із крилами за спиною, червоним плащем і шаблею.',
  },
  mamluk: {
    name: 'Мамлюк',
    title: 'Бій із мамлюком',
    against: 'проти мамлюка',
    figure: 'мамлюк у білому тюрбані й зеленому халаті, із шаблею.',
  },
  reiter: {
    name: 'Рейтар',
    title: 'Бій із рейтаром',
    against: 'проти рейтара',
    figure: 'рейтар у чорних латах і шоломі, з палашем.',
  },
  szlachcic: {
    name: 'Шляхтич',
    title: 'Бій зі шляхтичем',
    against: 'проти шляхтича',
    figure: 'шляхтич у хутряній шапці й червоному кунтуші, із шаблею.',
  },
  boyar: {
    name: 'Боярин',
    title: 'Бій із боярином',
    against: 'проти боярина',
    figure: 'боярин у шоломі й довгій парчевій шубі.',
  },
  murza: {
    name: 'Мурза',
    title: 'Бій із мурзою',
    against: 'проти мурзи',
    figure: 'мурза в білому тюрбані й парчевому халаті, із шаблею.',
  },
  magnate: {
    name: 'Магнат',
    title: 'Бій із магнатом',
    against: 'проти магната',
    figure: 'магнат у хутряній шапці з червоним пером і парчевому жупані, із шаблею.',
  },
  pasha: {
    name: 'Паша',
    title: 'Бій із пашею',
    against: 'проти паші',
    figure: 'паша в білому тюрбані й бірюзовому халаті, з булавою.',
  },
  voivode: {
    name: 'Воєвода',
    title: 'Бій із воєводою',
    against: 'проти воєводи',
    figure: 'воєвода в шоломі й хутряній шубі, з булавою.',
  },
  'crown-hetman': {
    name: 'Коронний гетьман',
    title: 'Бій із коронним гетьманом',
    against: 'проти коронного гетьмана',
    figure: 'коронний гетьман у високій шапці з пером, латах і червоному плащі, із шаблею.',
  },
  khan: {
    name: 'Хан',
    title: 'Бій із ханом',
    against: 'проти хана',
    figure: 'хан у шоломі й синьому парчевому халаті, із шаблею.',
  },
  sultan: {
    name: 'Султан',
    title: 'Бій із султаном',
    against: 'проти султана',
    figure: 'султан із сивою бородою, у великому білому тюрбані з коштовним пером і червоно-золотому каптані, із шаблею.',
  },
};

// §6, §24.6: the fight before it starts: the cossack face to face with a foe of the era, who does the
// plan, and the plan round by round. The title names the foe (foeTexts).
export const fightBriefingTexts = {
  lead: 'Виконай план — забери раунд. Зробиш менше — програєш.',
  // §6.6: a fight of «набір кількості».
  leadTally: 'Набери кожну кількість — підходами, скільки їх знадобиться. Відступиш — програєш.',
  tallyTitle: 'Набрати',
  // The picture: the cossack as his look shows him, and the foe facing him.
  scene: (figure: string, foe: string) => `${figure} Навпроти стоїть ${foe}`,
  // Over the picture: «VS» between the two, and the names under them when the cossack has one (§24.11).
  versus: 'VS',
  versusSpoken: (name: string, against: string) => `${name} ${against}`,
  plan: 'План бою',
  // «2 вправи · 3 раунди · 60 повторень» over the plan: the word after each number.
  exercises: (count: number) => plural(count, { one: 'вправа', few: 'вправи', many: 'вправ' }),
  rounds: (count: number) => plural(count, { one: 'раунд', few: 'раунди', many: 'раундів' }),
  reps: (count: number) => plural(count, { one: 'повторення', few: 'повторення', many: 'повторень' }),
  // Every round of the plan by its number, the same as the one before it too.
  round: (round: number) => `Раунд ${round}`,
  reward: (glory: number) => `За перемогу: +${glory} слава`,
  start: 'До бою',
  edit: 'Змінити бій',
  // A fight without exercises starts in the editor.
  empty: 'У бою ще немає вправ.',
  compose: 'Скласти бій',
  noEnergy: 'Енергія боїв вичерпалася',
  resumeTitle: 'Незавершений бій',
  resumeProgress: (done: number, total: number) => `Виконано ${done} з ${total} підходів`,
  resumeTally: (done: number, total: number) => `Набрано ${done} з ${total} повторень`,
  resume: 'Продовжити бій',
  refusal: 'Енергії для бою немає. Відпочинь: вона відновиться сама.',
  busy: 'У тебе є незавершений бій. Продовж його або відступи, а тоді починай новий.',
};

// §6.4: the drawn rounds of a fight: «1 нічия», «2 нічиї», «5 нічиїх».
const drawnRounds = (drawn: number) => plural(drawn, { one: '{n} нічия', few: '{n} нічиї', many: '{n} нічиїх' });

// The fight itself, set by set, on the screen of a battle (§6).
export const fightBattleTexts = {
  title: 'Бій',
  subtitle: (exercises: number, rounds: number) =>
    `${plural(exercises, { one: '{n} вправа', few: '{n} вправи', many: '{n} вправ' })} · ${plural(rounds, { one: '{n} раунд', few: '{n} раунди', many: '{n} раундів' })}`,
  round: 'Раунд',
  // §6.4: the rounds won and lost so far, «2 : 1», and the drawn ones beside them, «1 нічия»; a
  // screen reader hears words.
  score: 'Рахунок раундів',
  scoreValue: ({ won, lost }: RoundScore) => `${won} : ${lost}`,
  scoreDrawn: drawnRounds,
  scoreSpoken: ({ won, drawn, lost }: RoundScore) => `виграно ${won}, програно ${lost}${drawn > 0 ? `, ${drawnRounds(drawn)}` : ''}`,
  rest: 'Відпочивай скільки потрібно. Якщо повторів вийшло більше чи менше, зміни число.',
  finished: 'Бій завершено',
  retreatText: 'Підходи, що лишилися, не буде виконано, а витрачена енергія не повернеться. У рахунку козака це поразка.',
  // §6.6: a fight of «набір кількості», set by set until every count is reached.
  tallySubtitle: (exercises: number) =>
    `Набір кількості · ${plural(exercises, { one: '{n} вправа', few: '{n} вправи', many: '{n} вправ' })}`,
  tallyDone: 'Набрано',
  tallyLeft: (left: number) => `Лишилося ${left}`,
  tallyReached: 'Цим підходом кількість набрано',
  tallyPick: 'Вправа підходу',
  tallyCount: (done: number, target: number) => `${done} з ${target}`,
  tallyRest: 'Відпочивай скільки потрібно. Зміни число, якщо повторів у підході вийшло інакше.',
  tallyFinished: 'Кількість набрано',
  tallyRetreatText: 'Кількість не буде набрано, а витрачена енергія не повернеться. У рахунку козака це поразка.',
};

// How a fight ended (§6.4, §24.3).
export const fightResultTexts = {
  title: { win: 'Бій виграно', draw: 'Сили рівні', loss: 'Бій програно' } satisfies Record<Outcome, string>,
  text: {
    win: 'Виграних раундів більше, ніж програних.',
    draw: 'Виграних і програних раундів порівну.',
    loss: 'Програних раундів більше. Енергія відновиться, і можна спробувати знову.',
  } satisfies Record<Outcome, string>,
  retreat: 'Бій покинуто посередині, тож це поразка. Енергія відновиться, і можна спробувати знову.',
  // §6.6: a fight of «набір кількості» won.
  tallyWon: 'Кожну кількість набрано.',
  sets: 'Підходів',
  tallyGrid: 'Підходи кожної вправи',
  tallyCount: (done: number, target: number) => `${done} з ${target}`,
  tallySets: (sets: readonly number[]) => sets.join(' · '),
  tallyNoSets: 'Жодного підходу',
  rounds: 'Раунди',
  reps: 'Повторень',
  glory: 'Слава',
  repsOf: (done: number, planned: number) => `${done} з ${planned}`,
  grid: 'Підходи бою',
  // A cell of the grid: the repetitions done over those planned, «12/10»; a screen reader hears words.
  setSpoken: (round: number, reps: number | null, target: number) =>
    reps === null ? `Раунд ${round}: не виконано` : `Раунд ${round}: ${reps} з ${target}, ${reps >= target ? 'за планом' : 'менше плану'}`,
  roundOutcome: (round: number, outcome: Outcome) => `Раунд ${round}: ${{ win: 'перемога', draw: 'нічия', loss: 'поразка' }[outcome]}`,
  roundsCaption: 'Раунд',
  gloryNote: 'Перемога в бою додає козакові славу.',
  noGlory: 'Слава приходить лише з перемогою.',
  repeat: 'Повторити',
  newFight: 'Новий бій',
  // §14.3: a result opened from the history goes back to it; any other opens it afresh.
  backToHistory: 'Назад до історії',
  toHistory: 'До історії',
};

export const journeyTexts = {
  title: 'Похід «Січ»',
  lead: 'Неспокійно на землях Січі: зникають подорожні, грабують валки й хутори. За нападами стоять три розбійницькі ватаги, яких об’єднав таємничий Король розбійників. Обери кампанію — кожне випробування наближає перемогу.',
  available: 'Доступна',
  started: (passed: number, total: number) => `Розпочато · ${passed}/${total}`,
  passed: 'Пройдено',
  locked: 'Закрита',
  unavailable: 'Недоступно',
  preparing: 'Ще готується',
  finalLocked: 'Відкриється після трьох кампаній',
  enter: 'Вирушити в кампанію',
  continue: 'Продовжити кампанію',
  review: 'Переглянути карту',
  progress: 'Прогрес',
  stagesOf: (passed: number, total: number) => `${passed} / ${total} етапів`,
  peak: (exercise: string, peak: number) => `${exercise} · до ${peak} за підхід`,
  toJourney: 'Кампанії',
};

export const campaignTexts: Record<
  CampaignId,
  { name: string; lead: string; story: string; exercise: string; finale?: string }
> = {
  'black-flag': {
    name: campaignNames['black-flag'],
    lead: 'Велика, нахабна й добре озброєна ватага, яка тримає в страху дороги навколо Січі.',
    story: '«Чорний прапор» — це не таємнича банда, яка ховається в лісах. Сила ватаги — чисельність, груба фізична сила, залякування та контроль над дорогами. Пройди від перших нападів до самого Короля розбійників.',
    exercise: 'Відтискання',
    finale: 'Від перших нападів до тронного двору: Короля розбійників переможено, а дороги й поселення навколо Січі звільнено від влади Чорного прапора.',
  },
  'steppe-wolves': {
    name: campaignNames['steppe-wolves'],
    lead: 'Вершники тримають степові шляхи: швидкі нальоти, засідки й грабунок торгових валок.',
    story: 'Швидкість, мобільність і напади зненацька. Вершників веде Сірий Вовк зі шаблею та списом. Пройди від перших слідів на степових дорогах до його останньої стоянки.',
    exercise: 'Присідання',
    finale: 'Від перших слідів до вовчого гнізда: Сірого Вовка переможено, ватага Степових вовків розпалася, а степові шляхи звільнено від її нападів.',
  },
  'forest-ravens': {
    name: campaignNames['forest-ravens'],
    lead: 'Банда лісових розбійників тримає дороги й переправи, а награбоване ховає в глухих хащах.',
    story: 'Банда «Лісових круків» тримає в страху дороги й переправи, а награбоване ховає в глухих хащах. Іди їхнім слідом — аж до Гнізда Чорного Крука.',
    exercise: 'Підтягування',
    finale: 'Від перших слідів до Гнізда Чорного Крука: найхитрішу банду лісу розбито, а лісові дороги знову безпечні.',
  },
  'final-battle': {
    name: campaignNames['final-battle'],
    lead: 'Король розбійників — колишній козак, що зрадив Січ і зібрав три ватаги в справжню армію.',
    story: 'Жорстокий, хитрий і владний ватажок чекає там, де сходяться шляхи всіх трьох банд.',
    exercise: 'Відтискання, присідання й підтягування',
    finale: 'Три ватаги розбито, а зрадник Січі впав у чесному двобої. Землі навколо Січі знову безпечні.',
  },
};

export const levelTypeNames: Record<LevelType, string> = {
  normal: 'Звичайний рівень',
  'ladder-up': 'Драбина вгору',
  'ladder-down': 'Драбина вниз',
  'ladder-return': 'Драбина з поверненням',
};

export const statusNames: Record<Status, string> = {
  done: 'Пройдено',
  current: 'Доступно',
  locked: 'Закрито',
};

export const counts = {
  reps: (n: number) => plural(n, { one: '{n} повторення', few: '{n} повторення', many: '{n} повторень' }),
  sets: (n: number) => plural(n, { one: '{n} підхід', few: '{n} підходи', many: '{n} підходів' }),
  levels: (n: number) => plural(n, { one: '{n} рівень', few: '{n} рівні', many: '{n} рівнів' }),
};

export const mapTexts = {
  toJourney: 'Кампанії',
  campaign: (journey: string) => `${journey} · Кампанія`,
  campaignShort: 'Кампанія',
  passedStages: 'Пройдено',
  stagesOf: (total: number) => `/ ${total} етапів`,
  legend: 'Позначки на карті',
  legendItems: { done: 'Пройдено', current: 'Поточний', locked: 'Закрито' },
  next: (number: number, total: number) => `Наступний етап · ${number} з ${total}`,
  stageOf: (number: number, total: number) => `Етап ${number} з ${total}`,
  levelsOf: (passed: number, total: number) => `${passed} / ${total} рівнів`,
  levelsLabel: 'Рівні етапу',
  open: 'Відкрити етап',
  youAreHere: (name: string) => `Ти тут · ${name}`,
  stageMarker: (number: number, name: string, status: Status) => `Етап ${number}: ${name}, ${statusNames[status].toLowerCase()}`,
  campaignDone: 'Кампанію пройдено',
  locked: 'Кампанія ще закрита',
  lockedText: 'Ця кампанія ще готується. Поки що рушай до інших кампаній походу.',
};

export const stageMapTexts = {
  toCampaign: 'Карта кампанії',
  eyebrow: (campaign: string, number: number) => `${campaign} · Етап ${number}`,
  stage: (number: number) => `Етап ${number}`,
  levels: 'Рівні',
  selected: 'Вибраний рівень',
  hint: 'Натисни на точку на карті, щоб переглянути рівень.',
  marker: (number: number, name: string, status: Status, boss: boolean) =>
    `${boss ? 'Бос · ' : ''}Рівень ${number}: ${name}, ${statusNames[status].toLowerCase()}`,
  levelEyebrow: (number: number, type: string) => `Рівень ${number} · ${type}`,
  bossEyebrow: (number: number) => `Бос · Рівень ${number}`,
  bossLabel: (name: string) => `Бос · ${name}`,
  bossBadge: 'Бос',
  exercise: 'Вправа',
  scheme: 'Схема',
  total: 'Повторень',
  status: 'Статус',
  go: 'Перейти до випробування',
  challenge: 'Кинути виклик ватажку',
  closed: 'Закрито',
  opensAfter: (name: string) => `Відкриється після «${name}»`,
  stageLocked: 'Етап відкриється після попереднього',
  portrait: (name: string) => `Портрет: ${name}`,
};

export const prepTexts = {
  back: 'Повернутися до карти етапу',
  crumbs: (campaign: string, stage: string) => `${campaign} › ${stage}`,
  task: 'Завдання',
  total: 'Загалом',
  set: (number: number) => `Підхід ${number}`,
  repsShort: 'повт.',
  scheme: (scheme: string, sets: number) => `Схема ${scheme} · ${counts.sets(sets)}`,
  rest: 'Відпочинок — скільки потрібно',
  start: 'Почати випробування',
  startBoss: 'Кинути виклик ватажку',
  glory: (glory: number) => `За перемогу: +${glory} слави`,
  passed: 'Цей рівень уже пройдено. Слава за нього вже з тобою.',
  locked: 'Цей рівень ще закритий.',
  busyTitle: 'Незавершене випробування',
  busy: (name: string) => `Ти ще в бою на рівні «${name}». Заверши його або відступи, щоб почати інший.`,
  resume: 'Повернутися до бою',
  scene: 'Сцена: на лісовій дорозі козак перекриває шлях розбійнику, що намагається втекти',
  bossScene: (name: string) => `Сцена: ${name} чекає у своєму укріпленні`,
};

export const battleTexts = {
  exercise: (exercise: string, scheme: string) => `${exercise} · ${scheme}`,
  pause: 'Пауза',
  resume: 'Продовжити',
  retreat: 'Завершити',
  paused: 'Пауза — відпочинь і продовж, коли відновиш сили',
  progress: 'Підходи',
  doneReps: 'Виконано повторень',
  doneOf: (done: number, total: number) => `${done} з ${total}`,
  set: 'Підхід',
  doReps: 'Виконай повторень',
  rest: 'Відпочивай між підходами стільки, скільки потрібно. Почни наступний, коли відновиш сили.',
  setDone: 'Підхід виконано',
  // §6.4: the repetitions done in a set of a fight, the planned ones until the player changes them.
  less: 'Менше повторів',
  more: 'Більше повторів',
  repsField: (exercise: string) => `${exercise}: зроблено повторів`,
  plan: (target: number, reps: number) =>
    reps === target ? `План: ${target}` : `План: ${target} · на ${Math.abs(reps - target)} ${reps > target ? 'більше' : 'менше'}`,
  allDone: 'Усі підходи виконано',
  allDoneReps: (done: number, total: number) => `${done} з ${total} повторень`,
  finish: 'Завершити бій',
  retreatTitle: 'Відступити з бою?',
  retreatText: 'Рівень не буде пройдено, а витрачена енергія не повернеться. У рахунку козака це поразка.',
  retreatConfirm: 'Відступити',
  keepGoing: 'Продовжити бій',
  saveFailedTitle: 'Не вдалося зберегти бій',
  saveFailed: 'Браузер не зберіг результат. Спробуй ще раз — без цього слава й рівень не зарахуються.',
};

export const victoryTexts = {
  badge: 'Перемога',
  bossBadge: 'Бос переможений',
  title: 'Розбійника схоплено',
  bossTitle: (accusative: string) => `${accusative} переможено`,
  passed: (number: number, name: string) => `Рівень ${number} · ${name} — пройдено`,
  exercise: 'Вправа',
  reps: 'Повторень',
  glory: 'Слава',
  nextLevel: 'Відкрито наступний рівень',
  stagePassed: (name: string) => `Етап «${name}» пройдено`,
  nextStage: (number: number) => `Відкрито етап ${number}`,
  campaignPassed: (name: string) => `Кампанію «${name}» пройдено`,
  campaignBonus: (glory: number) => `+${glory} слави за кампанію`,
  journeyBonus: (glory: number) => `+${glory} слави за похід`,
  newRank: 'Нове звання',
  // §24.6: the foe the new rank brings into the fights.
  newFoe: 'Новий суперник',
  next: 'Далі',
  toStage: 'До карти етапу',
  toCampaign: 'Далі — до карти кампанії',
  toJourney: 'Далі — до походу',
  scene: 'Сцена перемоги: козак стоїть над схопленим розбійником, зброя лежить на дорозі',
  bossScene: 'Сцена перемоги над босом: над захопленим укріпленням майорить козацький стяг, ворони розлітаються',
};

export const defeatTexts = {
  badge: 'Відступ',
  title: 'Цього разу ворог устояв',
  text: 'Відпочинь і повертайся, коли відновиш сили. Рівень чекає на тебе.',
  sets: 'Підходів',
  setsOf: (done: number, total: number) => `${done} / ${total}`,
  retry: 'Спробувати ще раз',
  toStage: 'До карти етапу',
  scene: 'Сцена: розбійник зникає в сутінковому лісі',
};

export const resultTexts = {
  notFound: 'Бій не знайдено',
  notFoundText: 'Можливо, його вже видалили разом із даними. Повертайся до походу.',
  pending: 'Бій збережено в цьому браузері. Він надішлеться на сервер, щойно з’явиться зв’язок.',
  rejected: 'Сервер не прийняв цей бій. Слава за нього не зарахується.',
};

// §24.9: the duel with the King of robbers, the final battle of the journey.
export const duelTexts = {
  eyebrow: 'Похід «Січ» · Фінальна битва',
  title: 'Король розбійників',
  story: 'Ти розбив усі три ватаги й нарешті дістався Короля розбійників. Колишній козак, що зрадив Січ, не тікає й не ховається за військом: він сам виходить на останній поєдинок. Це двобій двох козаків — зрадника й героя.',
  rules: 'Двобій має п’ять раундів, і кожен може забрати в Короля до 20 здоров’я. Шкода залежить від виконаних повторень. Зупинитися можна будь-коли: завдана шкода лишиться, а наступний бій почнеться з першого невиконаного підходу.',
  lockedTitle: 'Король чекає',
  lockedText: 'Двобій із Королем розбійників почнеться, коли ти пройдеш усі три кампанії походу.',
  health: 'Здоров’я Короля',
  healthLabel: (health: number, max: number) => `Здоров’я Короля: ${health} з ${max}`,
  rounds: 'Раунди двобою',
  round: (number: number) => `Раунд ${number}`,
  damage: 'Шкода',
  damageOf: (damage: number, max: number) => `${damage} / ${max}`,
  current: 'Наступний бій',
  sets: 'Підходи раунду',
  setDone: 'виконано',
  battleTitle: (number: number, name: string) => `Раунд ${number} · ${name}`,
  battleSubtitle: (sets: number) => `Двобій із Королем · ${counts.sets(sets)}`,
  retreatText: 'Завдана шкода лишиться, а наступний бій почнеться з першого невиконаного підходу. Витрачена енергія не повернеться.',
  start: 'До бою з Королем',
  goOn: 'Продовжити двобій',
  going: 'Двобій триває',
  busy: (name: string) => `Ти ще в бою на рівні «${name}». Заверши його або відступи, щоб вийти на двобій.`,
  glory: (glory: number) => `За раунд: +${glory} слави`,
  portrait: (stage: string) => `Король розбійників: ${stage}`,
  won: 'Короля розбійників переможено',
  toCossack: 'До козака',
  toJourney: 'До походу',
};

// §24.9: the King looks worse with every quarter of his health gone.
export const kingStageTexts: Record<KingStage, { name: string; text: string }> = {
  unbroken: { name: 'Незламний Король', text: 'Повністю екіпірований і впевнений у перемозі.' },
  wounded: { name: 'Поранений Король', text: 'Обладунки пошкоджені, з’явилися перші сліди поранень.' },
  enraged: { name: 'Розлючений Король', text: 'Спорядження сильно пошкоджене, а поза дедалі агресивніша.' },
  'last-breath': { name: 'Останній подих', text: 'Виснажений Король ледве тримається на ногах.' },
  defeated: { name: 'Переможений', text: 'Остаточна поразка Короля розбійників.' },
};

// §24.9: how a battle of the duel ended.
export const duelOutcomeTexts = {
  badge: 'Двобій',
  struck: 'Удар по Королю',
  title: (damage: number) => (damage > 0 ? `Король утратив ${damage} здоров’я` : 'Король устояв'),
  held: 'Король ще тримається. Відпочинь і повертайся: двобій продовжиться з першого невиконаного підходу.',
  dealt: 'Шкода',
  sets: 'Підходів',
  setsOf: (done: number, total: number) => `${done} / ${total}`,
  health: 'Здоров’я Короля',
  stage: (name: string) => `Король тепер: ${name}`,
  roundPassed: (name: string) => `Раунд «${name}» пройдено`,
  nextRound: (number: number) => `Відкрито раунд ${number}`,
  goOn: 'Продовжити двобій',
  toDuel: 'До двобою',
  scene: (stage: string) => `Сцена двобою: ${stage}`,
  victoryBadge: 'Перемога',
  victoryTitle: 'Короля розбійників переможено',
  victoryStory: 'Зрадник Січі впав у чесному двобої. Ватаги Чорного прапора, Степових вовків і Лісових круків розбито, а дороги, степи й ліси навколо Січі знову безпечні. Історію завершено, а твоє ім’я стає легендою Січі.',
  victoryScene: 'Сцена перемоги: Король розбійників лежить переможений, його шабля в руках козака, над Січчю майорить стяг',
};

// §24.9: the title and the trophy of the one who defeated the King, outside the ladder of ranks.
export const legendTexts = {
  heading: 'Легенда Січі',
  title: 'Оборонець Січі',
  titleLabel: 'Особливе звання',
  trophy: 'Шабля Короля розбійників',
  trophyLabel: 'Легендарна нагорода',
  trophyArt: 'Шабля Короля розбійників',
  won: (date: string) => `Короля розбійників переможено ${date}`,
};
