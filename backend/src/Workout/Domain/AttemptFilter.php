<?php

declare(strict_types=1);

namespace App\Workout\Domain;

/**
 * History filters (§14.3). The period includes its start and excludes its end. The game counts
 * its battles by their pool of energy (§24): the pool of the journey holds its levels and the
 * battles of the duel. An exercise, by its id, keeps the attempts that have it.
 */
final readonly class AttemptFilter
{
    public function __construct(
        public ?Mode $mode = null,
        public ?Outcome $outcome = null,
        public ?\DateTimeImmutable $from = null,
        public ?\DateTimeImmutable $to = null,
        public ?GamePool $pool = null,
        public ?string $exercise = null,
    ) {
    }
}
