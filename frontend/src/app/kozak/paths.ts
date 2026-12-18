// §24: the screens of the cossack game under /game. Symfony knows the same list (KozakShellController).
export const KOZAK_BASE = '/game';

export const kozakPaths = {
  cossack: '/',
  ranks: '/ranks',
  goals: '/goals',
  // §24.14: a new daily goal, a fight put together with the days of the week to win it on.
  dailyGoalNew: '/goals/daily/new',
  history: '/history',
  settings: '/settings',
  fight: '/fight',
  // §24.14: the briefing of the fight of a daily goal, where «Повторити» on its result leads.
  goalFight: (goal: string) => `/fight?goal=${encodeURIComponent(goal)}`,
  // §6.2: the editor of the fight the briefing at /fight shows.
  fightEdit: '/fight/edit',
  fightBattle: '/fight/battle',
  fightResult: (id: string) => `/fight/result/${id}`,
  journey: '/journey',
  campaign: (campaign: string) => `/journey/${campaign}`,
  stage: (campaign: string, stage: number) => `/journey/${campaign}/${stage}`,
  // The id of a level is its address: forest-ravens/1/2.
  level: (id: string) => `/journey/${id}`,
  battle: '/journey/battle',
  outcome: (id: string) => `/journey/result/${id}`,
};
