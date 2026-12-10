<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\Doctrine;

use App\Shared\Infrastructure\Doctrine\Uuid7Type;
use App\Workout\Domain\GoalId;

final class GoalIdType extends Uuid7Type
{
    public const string NAME = 'goal_id';

    protected function idClass(): string
    {
        return GoalId::class;
    }
}
