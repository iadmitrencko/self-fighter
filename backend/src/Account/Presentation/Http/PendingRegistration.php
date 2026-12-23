<?php

declare(strict_types=1);

namespace App\Account\Presentation\Http;

use App\Account\Application\ExternalIdentity;

// Kept only in the sign-in session. A form from an earlier sign-in cannot confirm a later one.
final readonly class PendingRegistration
{
    public function __construct(
        public ExternalIdentity $identity,
        public string $returnTo,
        public string $token,
        public \DateTimeImmutable $expiresAt,
    ) {
    }
}
