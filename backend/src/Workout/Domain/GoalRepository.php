<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\UserId;

interface GoalRepository
{
    public function add(Goal $goal): void;

    // Whoever owns it: two users must not share an id.
    public function find(GoalId $id): ?Goal;

    /**
     * @return list<Goal> in the order they were set
     */
    public function findAllOf(UserId $owner): array;

    public function remove(Goal $goal): void;

    public function removeAllOf(UserId $owner): void;
}
