import type { ExerciseErrorCode } from '../domain/catalog/exercise';
import { EXERCISE_DESCRIPTION_MAX, EXERCISE_NAME_MAX } from '../domain/config/limits';
import type { Outcome, RoundScore } from '../domain/results/results';
import type { StorageErrorCode } from '../storage/errors';
import { plural } from './plural';

export const validationMessages: Record<ExerciseErrorCode, string> = {
  'exercise-name-required': 'Введи назву вправи.',
  'exercise-name-too-long': `Назва вправи може містити до ${EXERCISE_NAME_MAX} символів.`,
  'exercise-name-taken': 'Вправа з такою назвою вже є в каталозі.',
  'exercise-description-too-long': `Опис вправи може містити до ${EXERCISE_DESCRIPTION_MAX} символів.`,
};

// §17.2: a failed save is explained and can be repeated.
export const storageMessages: Record<StorageErrorCode, string> = {
  offline: "Немає зв'язку із сервером. Перевір інтернет і спробуй ще раз.",
  server: 'Сервер зараз не відповідає. Спробуй ще раз за хвилину.',
  'rate-limited': 'Забагато дій поспіль. Зачекай кілька хвилин і спробуй ще раз.',
  rejected: 'Сервер не прийняв ці дані. Онови сторінку й спробуй ще раз.',
  'signed-out': 'Вхід у гру завершився. Онови сторінку й увійди через Google ще раз.',
  'exercise-name-taken': validationMessages['exercise-name-taken'],
};

// Shown while the browser refuses localStorage and keeps the fight in memory only.
export const memoryOnlyWarning =
  'Браузер не дає зберегти бій на цьому пристрої. Якщо оновити сторінку, незавершений бій зникне.';

// Results are told by a symbol and a word, never by color alone (§16.2).
export const outcomeTexts: Record<Outcome, { symbol: string; name: string; plural: string }> = {
  win: { symbol: '▲', name: 'Перемога', plural: 'Перемоги' },
  draw: { symbol: '=', name: 'Нічия', plural: 'Нічиї' },
  loss: { symbol: '▼', name: 'Поразка', plural: 'Поразки' },
};

export const counts = {
  exercises: (n: number) => plural(n, { one: '{n} вправа', few: '{n} вправи', many: '{n} вправ' }),
  fights: (n: number) => plural(n, { one: '{n} бій', few: '{n} бої', many: '{n} боїв' }),
};

// A short message that floats over the screen and goes away by itself (app/toast.ts).
export const toastTexts = {
  close: 'Закрити',
};

export const commonTexts = {
  loading: 'Завантаження…',
  retry: 'Спробувати ще раз',
  cancel: 'Скасувати',
  save: 'Зберегти',
  pending: 'Очікує надсилання',
  rejected: 'Не прийнято сервером',
};

export const exerciseFormTexts = {
  create: 'Власна вправа',
  edit: 'Змінити вправу',
  name: 'Назва',
  nameHint: `до ${EXERCISE_NAME_MAX} символів`,
  description: 'Опис, якщо потрібен',
  descriptionHint: `до ${EXERCISE_DESCRIPTION_MAX} символів`,
  manage: 'Мої вправи',
  empty: 'Власних вправ ще немає.',
  change: 'Змінити',
  changeLabel: (name: string) => `Змінити вправу ${name}`,
  delete: 'Видалити',
  deleteLabel: (name: string) => `Видалити вправу ${name}`,
  deleteQuestion: (name: string) => `Видалити вправу «${name}»? Збережені бої не зміняться.`,
  close: 'Закрити',
};

export const resultTexts = {
  notFound: 'Спробу не знайдено',
  notFoundText: 'Можливо, її видалено разом з усіма даними.',
  duration: (value: string) => `Тривалість ${value}`,
  pending: "Спроба очікує надсилання: вона піде на сервер, щойно з'явиться зв'язок.",
  rejected: 'Сервер не прийняв цю спробу, тож вона лишається тільки в цьому браузері.',
};

// §14: the history, a section of the game (§24.1).
export const historyTexts = {
  stats: 'Загальна статистика',
  modeFilter: 'Режим',
  outcomeFilter: 'Результат',
  exerciseFilter: 'Вправа',
  all: 'Усі',
  // §6.4: a fight by its rounds won and lost, «раунди 2 : 1», and the drawn ones, «1 нічия»;
  // non-breaking spaces keep the score on one line.
  fightDetails: (exercises: number, { won, drawn, lost }: RoundScore) =>
    `${counts.exercises(exercises)} · раунди\u00a0${won}\u00a0:\u00a0${lost}${
      drawn > 0 ? `, ${plural(drawn, { one: '{n}\u00a0нічия', few: '{n}\u00a0нічиї', many: '{n}\u00a0нічиїх' })}` : ''
    }`,
  emptyFiltered: 'За цим фільтром боїв немає.',
  more: 'Показати ще',
};

// §23: signing in with Google. The texts do not guess the gender of the person: «Вхід виконано», not «Ти ввійшов».
export const signInTexts = {
  // «Sign in with Google» as the rules of Google put it, in the language of the site.
  button: 'Увійти через Google',
  embedded:
    'Схоже, сайт відкрито всередині іншого застосунку, а там Google може не дозволити вхід. Відкрий сайт у Safari чи Chrome: у меню застосунку обери «Відкрити в браузері».',
  // §23.1: the game needs an account, so every screen of it shows the way in until the person signs in.
  title: 'Увійди, щоб грати',
  lead: 'Увійди через Google, щоб зберігати прогрес у Self-Fighter і продовжувати гру на інших пристроях.',
  unavailable: 'Вхід через Google зараз недоступний. Спробуй пізніше.',
  terms: 'Правила користування',
  // The toast of a sign-in that went well: its title, and what it gives under it.
  doneTitle: 'Вхід виконано',
  doneText: 'Тепер ти можеш продовжити гру на будь-якому пристрої.',
  cancelled: 'Вхід скасовано. Щоб грати, увійди через Google.',
  failed: 'Не вдалося увійти через Google. Спробуй ще раз трохи згодом.',
  close: 'Закрити',
};

export const accountTexts = {
  intro: 'Зміни в обліковому записі діють на всіх твоїх пристроях.',
  accountTitle: 'Обліковий запис Google',
  signOut: 'Вийти',
  signOutTitle: 'Вийти з облікового запису?',
  // One fight waits as «він», more of them as «вони», «21 бій» too.
  signOutUnsent: (count: number) =>
    `${counts.fights(count)} ще не надіслано на сервер. ${
      count === 1 ? 'Він зачекає в цьому браузері й надішлеться' : 'Вони зачекають у цьому браузері й надішлються'
    }, коли ти знову ввійдеш тут.`,
  signedOut: 'Вихід виконано: дані облікового запису в цьому браузері більше не видно.',
  deleteTitle: 'Видалити дані',
  deleteText: 'Разом з обліковим записом Self-Fighter ти назавжди видалиш історію боїв, власні вправи, цілі й налаштування.',
  delete: 'Видалити всі дані',
  deleteQuestion: 'Видалити всі дані?',
  deleteWarning: 'Відновити обліковий запис Self-Fighter і дані гри не вдасться. Твій обліковий запис Google залишиться.',
  deleteConfirm: 'Видалити назавжди',
  deleted: 'Обліковий запис і всі його дані видалено.',
};

// §22: the analytics count the battles of the player until the player turns them off.
export const analyticsTexts = {
  label: 'Дозволити аналітику гри',
  turnedOff: 'Аналітику вимкнено.',
  turnedOn: 'Аналітику ввімкнено.',
};
