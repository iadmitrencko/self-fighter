<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\Instant;

/**
 * §24.14: what the player sets a daily goal to: its fight, in rounds or as a count, the days of the
 * week it asks for the fight, each once and in order, and the moment it was set.
 */
final readonly class DailyGoalDetails
{
    /**
     * @param array<mixed>              $plan a configuration of a fight of backend/schema/attempt.schema.json
     * @param non-empty-list<int<1, 7>> $days
     */
    private function __construct(
        public array $plan,
        public array $days,
        public \DateTimeImmutable $createdAt,
    ) {
    }

    /**
     * Takes a daily goal of backend/schema/daily-goal.schema.json, which holds its limits. Returns null
     * when the moment does not exist, for example February 30.
     *
     * @param array<mixed> $document
     */
    public static function fromDocument(array $document): ?self
    {
        $plan = $document['plan'] ?? null;
        $days = [];

        foreach (\is_array($document['days'] ?? null) ? $document['days'] : [] as $day) {
            if (!\is_int($day) || $day < 1 || $day > 7 || \in_array($day, $days, true)) {
                return null;
            }
            $days[] = $day;
        }
        sort($days);
        $createdAt = Instant::parse(\is_string($document['createdAt'] ?? null) ? $document['createdAt'] : '');

        if (!\is_array($plan) || [] === $days || null === $createdAt) {
            return null;
        }

        return new self($plan, $days, self::toTheSecond($createdAt));
    }

    // The database keeps the end of a fight to the second (attempt.finished_at), so a goal keeps its
    // moment the same way, as the goals of a number of repetitions do (GoalDetails).
    private static function toTheSecond(\DateTimeImmutable $time): \DateTimeImmutable
    {
        return $time->setTime((int) $time->format('G'), (int) $time->format('i'), (int) $time->format('s'));
    }
}
