<?php

declare(strict_types=1);

namespace App\Analytics\Application;

use App\Analytics\Domain\EventRepository;
use App\Analytics\Domain\Objection;
use App\Analytics\Domain\ObjectionRepository;
use App\Shared\Application\Refusal;
use App\Shared\Application\UserTransaction;
use App\Shared\Domain\UserId;
use Psr\Clock\ClockInterface;

/**
 * §22: the player turns the analytics off or on again. The analytics rest on the legitimate interest
 * of the owner of the data, so turning them off is the objection the law lets the player make: the
 * events counted before stay in the numbers of §19 without the user, as after a deletion (§15.5).
 */
final readonly class TurnAnalytics
{
    public function __construct(
        private ObjectionRepository $objections,
        private EventRepository $events,
        private UserTransaction $userTransaction,
        private ClockInterface $clock,
    ) {
    }

    /**
     * @throws Refusal when the user is gone
     */
    public function __invoke(UserId $user, bool $on): void
    {
        $this->userTransaction->run($user, function () use ($user, $on): void {
            if ($on) {
                $this->objections->remove($user);
            } elseif (!$this->objections->exists($user)) {
                $this->objections->add(Objection::make($user, $this->clock->now()));
                $this->events->forget($user);
            }
        });
    }
}
