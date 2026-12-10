<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Domain\Instant;
use App\Workout\Domain\Goal;
use App\Workout\Domain\GoalProgress;

// §24.13: a goal with its progress as the browser sees it (TrackedGoal in frontend/src/domain/kozak/goals.ts).
final class GoalView
{
    /**
     * @return array{id: string, exercises: list<array{id: string, name: string}>, target: int, createdAt: string, reps: int, achievedAt: ?string}
     */
    public static function of(Goal $goal, GoalProgress $progress): array
    {
        return [
            'id' => $goal->id()->value,
            'exercises' => $goal->exercises(),
            'target' => $goal->target(),
            'createdAt' => Instant::format($goal->createdAt()),
            'reps' => $progress->reps,
            'achievedAt' => null === $progress->achievedAt ? null : Instant::format($progress->achievedAt),
        ];
    }
}
