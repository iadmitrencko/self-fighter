<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Application\UserTransaction;
use App\Shared\Domain\UserId;
use App\Workout\Domain\GoalId;
use App\Workout\Domain\GoalRepository;

/**
 * §24.13: the goal goes, the fights that worked toward it stay in the history.
 */
final readonly class RemoveGoal
{
    public function __construct(
        private GoalRepository $goals,
        private UserTransaction $transaction,
    ) {
    }

    public function __invoke(UserId $owner, GoalId $id): void
    {
        $this->transaction->run($owner, function () use ($owner, $id): void {
            $goal = $this->goals->find($id);

            if (null !== $goal && $goal->belongsTo($owner)) {
                $this->goals->remove($goal);
            }
        });
    }
}
