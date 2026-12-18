<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Application\UserTransaction;
use App\Shared\Domain\UserId;
use App\Workout\Domain\DailyGoalId;
use App\Workout\Domain\DailyGoalRepository;

/**
 * §24.14: the daily goal goes, the fights fought for it stay in the history.
 */
final readonly class RemoveDailyGoal
{
    public function __construct(
        private DailyGoalRepository $goals,
        private UserTransaction $transaction,
    ) {
    }

    public function __invoke(UserId $owner, DailyGoalId $id): void
    {
        $this->transaction->run($owner, function () use ($owner, $id): void {
            $goal = $this->goals->find($id);

            if (null !== $goal && $goal->belongsTo($owner)) {
                $this->goals->remove($goal);
            }
        });
    }
}
