<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\Instant;

/**
 * §24.13: what the player sets a goal to: its exercises, each once, the repetitions of all of them
 * together and the moment from which the battles count.
 */
final readonly class GoalDetails
{
    /**
     * @param non-empty-list<array{id: string, name: string}> $exercises
     */
    private function __construct(
        public array $exercises,
        public int $target,
        public \DateTimeImmutable $createdAt,
    ) {
    }

    /**
     * Takes a goal of backend/schema/goal.schema.json, which holds its limits. Returns null when an
     * exercise repeats or the moment does not exist, for example February 30.
     *
     * @param array<mixed> $document
     */
    public static function fromDocument(array $document): ?self
    {
        $exercises = [];

        foreach (\is_array($document['exercises'] ?? null) ? $document['exercises'] : [] as $exercise) {
            $id = \is_array($exercise) ? ($exercise['id'] ?? null) : null;
            $name = \is_array($exercise) ? ($exercise['name'] ?? null) : null;

            if (!\is_string($id) || !\is_string($name) || isset($exercises[$id])) {
                return null;
            }
            $exercises[$id] = ['id' => $id, 'name' => $name];
        }
        $target = $document['target'] ?? null;
        $createdAt = Instant::parse(\is_string($document['createdAt'] ?? null) ? $document['createdAt'] : '');

        if ([] === $exercises || !\is_int($target) || $target < 1 || null === $createdAt) {
            return null;
        }

        return new self(array_values($exercises), $target, self::toTheSecond($createdAt));
    }

    // The database keeps the end of a fight to the second (attempt.finished_at), so a goal keeps its
    // moment the same way and both sides of the comparison agree.
    private static function toTheSecond(\DateTimeImmutable $time): \DateTimeImmutable
    {
        return $time->setTime((int) $time->format('G'), (int) $time->format('i'), (int) $time->format('s'));
    }
}
