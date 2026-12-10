<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Workout\Domain\Goal;

final readonly class SavedGoal
{
    public function __construct(
        public Goal $goal,
        public bool $created,
    ) {
    }
}
