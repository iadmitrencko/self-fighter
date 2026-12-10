<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Domain\UserId;
use App\Workout\Domain\AttemptRepository;
use App\Workout\Domain\Goal;
use App\Workout\Domain\GoalRepository;

/**
 * §24.13: the goals of the player, each with how far the fights have taken it. The progress is
 * counted from the attempts every time, so it always agrees with the history.
 */
final readonly class GoalTracker
{
    public function __construct(
        private GoalRepository $goals,
        private AttemptRepository $attempts,
    ) {
    }

    /**
     * @return list<array{id: string, exercises: list<array{id: string, name: string}>, target: int, createdAt: string, reps: int, achievedAt: ?string}> in the order they were set
     */
    public function all(UserId $owner): array
    {
        $goals = $this->goals->findAllOf($owner);

        if ([] === $goals) {
            return [];
        }
        // One query reads the fights since the oldest of the goals, and every goal takes those of its own.
        $since = min(array_map(static fn (Goal $goal): \DateTimeImmutable => $goal->createdAt(), $goals));
        $fights = $this->attempts->fightRepsSince($owner, $since);

        return array_map(static fn (Goal $goal): array => GoalView::of($goal, $goal->progress($fights)), $goals);
    }

    /**
     * @return array{id: string, exercises: list<array{id: string, name: string}>, target: int, createdAt: string, reps: int, achievedAt: ?string}
     */
    public function one(UserId $owner, Goal $goal): array
    {
        return GoalView::of($goal, $goal->progress($this->attempts->fightRepsSince($owner, $goal->createdAt())));
    }
}
