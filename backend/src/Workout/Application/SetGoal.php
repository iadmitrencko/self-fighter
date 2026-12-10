<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Application\Refusal;
use App\Shared\Application\UserTransaction;
use App\Shared\Domain\UserId;
use App\Workout\Domain\Goal;
use App\Workout\Domain\GoalDetails;
use App\Workout\Domain\GoalId;
use App\Workout\Domain\GoalRepository;

/**
 * §24.13: sets a goal of the player or changes it. The browser creates the id, so a repeated request
 * does not add a copy.
 */
final readonly class SetGoal
{
    public function __construct(
        private GoalRepository $goals,
        private GoalFormat $format,
        private UserTransaction $transaction,
    ) {
    }

    /**
     * @throws Refusal when the goal breaks the format or its id belongs to another user
     */
    public function __invoke(UserId $owner, GoalId $id, string $json): SavedGoal
    {
        $document = $this->format->readGoal($json);
        $details = (null === $document ? null : GoalDetails::fromDocument($document))
            ?? throw Refusal::invalid('invalid-goal');

        return $this->transaction->run($owner, function () use ($owner, $id, $details): SavedGoal {
            $goal = $this->goals->find($id);

            if (null === $goal) {
                $goal = Goal::set($id, $owner, $details);
                $this->goals->add($goal);

                return new SavedGoal($goal, true);
            }
            if (!$goal->belongsTo($owner)) {
                throw Refusal::conflict('conflict');
            }
            $goal->change($details);

            return new SavedGoal($goal, false);
        });
    }
}
