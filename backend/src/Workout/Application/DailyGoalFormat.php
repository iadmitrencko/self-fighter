<?php

declare(strict_types=1);

namespace App\Workout\Application;

/**
 * §24.14: the structure and limits of a daily goal (backend/schema/daily-goal.schema.json), whose fight
 * is that of the attempts (attempt.schema.json). The browser checks the same files in its tests, so
 * both sides agree on them.
 */
interface DailyGoalFormat
{
    /**
     * @return array<mixed>|null the daily goal, or null when the JSON is not one
     */
    public function readDailyGoal(string $json): ?array;
}
