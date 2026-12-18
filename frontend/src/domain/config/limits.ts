// Limits of a fight (§6) and of the catalog of exercises (§5.2).
export const ROUNDS_MIN = 1;
export const ROUNDS_MAX = 10;
export const ROUNDS_DEFAULT = 3;

export const EXERCISES_MAX = 20;

// The repetitions of one set of a fight.
export const SET_REPS_MIN = 1;
export const SET_REPS_MAX = 999;
export const SET_REPS_DEFAULT = 10;

// The repetitions the player did in a set of a fight (§6.4): none at all, or more than planned up to
// the same limit.
export const DONE_REPS_MIN = 0;
export const DONE_REPS_MAX = SET_REPS_MAX;

// §6.6: a fight of «набір кількості»: the repetitions of an exercise to reach, 30 for a new one, as
// many as three rounds of a new exercise of the grid. A set takes at least one repetition and may go
// past what is left, up to the limit of a set. So an exercise never takes more sets than its count.
export const TALLY_TARGET_MIN = 1;
export const TALLY_TARGET_MAX = 999;
export const TALLY_TARGET_DEFAULT = ROUNDS_DEFAULT * SET_REPS_DEFAULT;
export const TALLY_SET_MIN = 1;
export const TALLY_SET_MAX = SET_REPS_MAX;
// The first set of an exercise offers this many, or what is left when that is less.
export const TALLY_SET_DEFAULT = SET_REPS_DEFAULT;

export const EXERCISE_NAME_MAX = 60;
export const EXERCISE_DESCRIPTION_MAX = 200;
