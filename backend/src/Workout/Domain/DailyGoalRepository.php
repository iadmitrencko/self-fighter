<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\UserId;

interface DailyGoalRepository
{
    public function add(DailyGoal $goal): void;

    // Whoever owns it: two users must not share an id.
    public function find(DailyGoalId $id): ?DailyGoal;

    /**
     * @return list<DailyGoal> in the order they were set
     */
    public function findAllOf(UserId $owner): array;

    public function remove(DailyGoal $goal): void;

    public function removeAllOf(UserId $owner): void;
}
