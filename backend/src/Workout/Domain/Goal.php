<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\UserId;

/**
 * §24.13: a number of repetitions of one exercise or of several together that the player sets out
 * to do. Every fight that finishes after the goal is set brings it the repetitions of its exercises;
 * the levels of the journey and the battles of the duel bring nothing. The progress is not kept: it
 * is counted from the attempts every time, as the rest of the record of the game (§24.3).
 */
final class Goal
{
    /**
     * @param non-empty-list<array{id: string, name: string}> $exercises
     */
    private function __construct(
        private readonly GoalId $id,
        private readonly UserId $owner,
        private array $exercises,
        private int $target,
        private \DateTimeImmutable $createdAt,
    ) {
    }

    public static function set(GoalId $id, UserId $owner, GoalDetails $details): self
    {
        return new self($id, $owner, $details->exercises, $details->target, $details->createdAt);
    }

    public function change(GoalDetails $details): void
    {
        $this->exercises = $details->exercises;
        $this->target = $details->target;
        $this->createdAt = $details->createdAt;
    }

    public function id(): GoalId
    {
        return $this->id;
    }

    /**
     * @return non-empty-list<array{id: string, name: string}> as the catalog named them when the goal was set
     */
    public function exercises(): array
    {
        return $this->exercises;
    }

    public function target(): int
    {
        return $this->target;
    }

    // From this moment the fights count.
    public function createdAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function belongsTo(UserId $user): bool
    {
        return $this->owner->equals($user);
    }

    /**
     * The repetitions of the exercises of the goal in the fights that finished since it was set, and
     * when the fight that reached the target finished. The repetitions come for each exercise of each
     * fight, in the order the fights finished.
     *
     * @param iterable<array{finishedAt: \DateTimeImmutable, exercise: string, reps: int}> $fightReps
     */
    public function progress(iterable $fightReps): GoalProgress
    {
        $counted = array_column($this->exercises, 'id');
        $reps = 0;
        $achievedAt = null;

        foreach ($fightReps as ['finishedAt' => $finishedAt, 'exercise' => $exercise, 'reps' => $done]) {
            // A goal reached counts no more: it stays at its target.
            if (null !== $achievedAt || $finishedAt < $this->createdAt || !\in_array($exercise, $counted, true)) {
                continue;
            }
            $reps = min($this->target, $reps + $done);

            if ($reps === $this->target) {
                $achievedAt = $finishedAt;
            }
        }

        return new GoalProgress($reps, $achievedAt);
    }
}
