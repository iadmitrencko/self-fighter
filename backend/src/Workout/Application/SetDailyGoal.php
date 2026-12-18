<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Application\Refusal;
use App\Shared\Application\UserTransaction;
use App\Shared\Domain\UserId;
use App\Workout\Domain\DailyGoal;
use App\Workout\Domain\DailyGoalDetails;
use App\Workout\Domain\DailyGoalId;
use App\Workout\Domain\DailyGoalRepository;

/**
 * §24.14: sets a daily goal of the player or changes it. The browser creates the id, so a repeated
 * request does not add a copy.
 */
final readonly class SetDailyGoal
{
    public function __construct(
        private DailyGoalRepository $goals,
        private DailyGoalFormat $format,
        private UserTransaction $transaction,
    ) {
    }

    /**
     * @return bool true for a new goal, false when it changed one
     *
     * @throws Refusal when the goal breaks the format or its id belongs to another user
     */
    public function __invoke(UserId $owner, DailyGoalId $id, string $json): bool
    {
        $document = $this->format->readDailyGoal($json);
        $details = (null === $document ? null : DailyGoalDetails::fromDocument($document))
            ?? throw Refusal::invalid('invalid-daily-goal');

        return $this->transaction->run($owner, function () use ($owner, $id, $details): bool {
            $goal = $this->goals->find($id);

            if (null === $goal) {
                $this->goals->add(DailyGoal::set($id, $owner, $details));

                return true;
            }
            if (!$goal->belongsTo($owner)) {
                throw Refusal::conflict('conflict');
            }
            $goal->change($details);

            return false;
        });
    }
}
