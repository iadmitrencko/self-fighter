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

export const EXERCISE_NAME_MAX = 60;
export const EXERCISE_DESCRIPTION_MAX = 200;
