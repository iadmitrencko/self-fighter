<?php

declare(strict_types=1);

namespace App\Workout\Domain;

use App\Shared\Domain\UserId;

/**
 * The last configuration of each mode of one user, so the next fight starts from it, and the mode
 * chosen last, so the editor opens it (§6.2, §6.6).
 */
final class Settings
{
    /**
     * @param array<string, array<mixed>> $configurations keyed by the mode
     */
    private function __construct(
        private readonly UserId $owner,
        private array $configurations,
        private \DateTimeImmutable $updatedAt,
        private ?Mode $chosen,
    ) {
    }

    public static function empty(UserId $owner, \DateTimeImmutable $now): self
    {
        return new self($owner, [], $now, null);
    }

    /**
     * @param array<mixed> $configuration a configuration of the mode, checked against the schema
     */
    public function remember(Mode $mode, array $configuration, \DateTimeImmutable $now): void
    {
        $this->configurations[$mode->value] = $configuration;
        $this->updatedAt = $now;
        $this->chosen = $mode;
    }

    /**
     * @return array<string, array<mixed>>
     */
    public function configurations(): array
    {
        return $this->configurations;
    }

    // The mode saved last, or null before any.
    public function chosen(): ?Mode
    {
        return $this->chosen;
    }
}
