<?php

declare(strict_types=1);

namespace App\Analytics\Domain;

use App\Shared\Domain\UserId;

/**
 * §22: the player turned the analytics off. From then on nothing of the user is counted, and the
 * events counted before no longer lead to the user.
 */
final class Objection
{
    private function __construct(
        private readonly UserId $user,
        private readonly \DateTimeImmutable $madeAt,
    ) {
    }

    public static function make(UserId $user, \DateTimeImmutable $now): self
    {
        // The database keeps whole seconds.
        return new self($user, $now->setMicrosecond(0));
    }
}
