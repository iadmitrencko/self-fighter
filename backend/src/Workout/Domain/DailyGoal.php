<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\UserId;

/**
 * §24.14: a fight the player promises to win on chosen days of the week, in rounds or as a count. The
 * player fights it from the goal, so its attempts name it. A day of the goal is won by a fight of the
 * goal won that day and lost once it ends without one; the game counts that from the attempts
 * (frontend/src/domain/kozak/daily.ts), so the goal keeps no days.
 */
final class DailyGoal
{
    /**
     * @param array<mixed>              $plan
     * @param non-empty-list<int<1, 7>> $days
     */
    private function __construct(
        private readonly DailyGoalId $id,
        private readonly UserId $owner,
        private array $plan,
        private array $days,
        private \DateTimeImmutable $createdAt,
    ) {
    }

    public static function set(DailyGoalId $id, UserId $owner, DailyGoalDetails $details): self
    {
        return new self($id, $owner, $details->plan, $details->days, $details->createdAt);
    }

    public function change(DailyGoalDetails $details): void
    {
        $this->plan = $details->plan;
        $this->days = $details->days;
        $this->createdAt = $details->createdAt;
    }

    public function id(): DailyGoalId
    {
        return $this->id;
    }

    /**
     * @return array<mixed> the fight, its exercises named as the catalog named them when the goal was set
     */
    public function plan(): array
    {
        return $this->plan;
    }

    /**
     * @return non-empty-list<int<1, 7>> the days of the week as ISO 8601 numbers them, Monday first
     */
    public function days(): array
    {
        return $this->days;
    }

    // Its days start with the day this falls on by the calendar of the player.
    public function createdAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function belongsTo(UserId $user): bool
    {
        return $this->owner->equals($user);
    }
}
