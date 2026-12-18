<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Domain\UserId;
use App\Workout\Domain\DailyGoalRepository;

final readonly class ListDailyGoals
{
    public function __construct(private DailyGoalRepository $goals)
    {
    }

    /**
     * @return list<array{id: string, plan: array<mixed>, days: list<int>, createdAt: string}> in the order they were set
     */
    public function __invoke(UserId $owner): array
    {
        return array_map(DailyGoalView::of(...), $this->goals->findAllOf($owner));
    }
}
