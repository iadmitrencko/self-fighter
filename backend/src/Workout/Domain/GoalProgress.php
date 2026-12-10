<?php

declare(strict_types=1);

namespace App\Workout\Domain;

/**
 * §24.13: how far the fights have taken a goal.
 */
final readonly class GoalProgress
{
    public function __construct(
        // The repetitions of its exercises done in the fights since it was set, up to the target.
        public int $reps,
        // When the fight that reached the target finished, or null while the target is ahead.
        public ?\DateTimeImmutable $achievedAt,
    ) {
    }
}
