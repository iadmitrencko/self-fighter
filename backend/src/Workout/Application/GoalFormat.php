<?php

declare(strict_types=1);

namespace App\Workout\Application;

/**
 * §24.13: the structure and limits of a goal (backend/schema/goal.schema.json). The browser checks
 * the same file in its tests, so both sides agree on them.
 */
interface GoalFormat
{
    /**
     * @return array<mixed>|null the goal, or null when the JSON is not a goal
     */
    public function readGoal(string $json): ?array;
}
