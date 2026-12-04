<?php

declare(strict_types=1);

namespace App\Analytics\Application;

use App\Analytics\Domain\ObjectionRepository;
use App\Shared\Domain\UserId;

/**
 * §22: whether the game counts the battles of the user for the numbers of §19. It does until the
 * player turns the analytics off.
 */
final readonly class FindAnalytics
{
    public function __construct(private ObjectionRepository $objections)
    {
    }

    public function __invoke(UserId $user): bool
    {
        return !$this->objections->exists($user);
    }
}
