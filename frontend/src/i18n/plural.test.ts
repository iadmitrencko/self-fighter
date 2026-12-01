import { describe, expect, it } from 'vitest';
import { formatDuration } from './format';
import { accountTexts, counts } from './uk';

describe('plural forms', () => {
  it.each([
    [1, '1 раунд'],
    [2, '2 раунди'],
    [5, '5 раундів'],
    [11, '11 раундів'],
    [21, '21 раунд'],
    [22, '22 раунди'],
  ])('says %i rounds as «%s»', (count, text) => {
    expect(counts.rounds(count)).toBe(text);
  });

  it('agrees the rest of the words with numbers as well', () => {
    expect([counts.exercises(3), counts.exercises(5), counts.fights(1), counts.fights(3), counts.fights(5)]).toEqual([
      '3 вправи',
      '5 вправ',
      '1 бій',
      '3 бої',
      '5 боїв',
    ]);
  });

  // One fight waits as «він», more of them as «вони», «21 бій» too.
  it('agrees the fights that wait to be sent with their number', () => {
    expect(accountTexts.signOutUnsent(1)).toBe(
      '1 бій ще не надіслано на сервер. Він зачекає в цьому браузері й надішлеться, коли ти знову ввійдеш тут.',
    );
    expect(accountTexts.signOutUnsent(21)).toBe(
      '21 бій ще не надіслано на сервер. Вони зачекають у цьому браузері й надішлються, коли ти знову ввійдеш тут.',
    );
  });
});

describe('durations', () => {
  it.each([
    [0, '0:00'],
    [59_400, '0:59'],
    [1_104_000, '18:24'],
    [3_723_000, '1:02:03'],
  ])('shows %i ms as %s', (milliseconds, text) => {
    expect(formatDuration(milliseconds)).toBe(text);
  });
});
