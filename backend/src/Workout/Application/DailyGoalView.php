<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Domain\Instant;
use App\Workout\Domain\DailyGoal;

// §24.14: a daily goal as the browser sees it (DailyGoal in frontend/src/domain/kozak/daily.ts).
final class DailyGoalView
{
    /**
     * @return array{id: string, plan: array<mixed>, days: list<int>, createdAt: string}
     */
    public static function of(DailyGoal $goal): array
    {
        return [
            'id' => $goal->id()->value,
            'plan' => $goal->plan(),
            'days' => $goal->days(),
            'createdAt' => Instant::format($goal->createdAt()),
        ];
    }
}
