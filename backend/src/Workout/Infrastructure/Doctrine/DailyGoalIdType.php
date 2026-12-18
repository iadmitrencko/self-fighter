<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\Doctrine;

use App\Shared\Infrastructure\Doctrine\Uuid7Type;
use App\Workout\Domain\DailyGoalId;

final class DailyGoalIdType extends Uuid7Type
{
    public const string NAME = 'daily_goal_id';

    protected function idClass(): string
    {
        return DailyGoalId::class;
    }
}
