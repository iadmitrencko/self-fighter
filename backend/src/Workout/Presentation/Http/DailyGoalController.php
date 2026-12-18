<?php

declare(strict_types=1);

namespace App\Workout\Presentation\Http;

use App\Shared\Domain\UserId;
use App\Shared\Presentation\Http\Json;
use App\Shared\Presentation\Http\JsonBody;
use App\Workout\Application\ListDailyGoals;
use App\Workout\Application\RemoveDailyGoal;
use App\Workout\Application\SetDailyGoal;
use App\Workout\Domain\DailyGoalId;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;

/**
 * §24.14: the daily goals of the player. The days won come with the record of the game (/api/v1/game).
 */
final readonly class DailyGoalController
{
    // The largest goal, twenty exercises of ten rounds with ids of sixty-four characters and names of
    // sixty, each written as a \u escape, on every day, takes about 10 KB.
    private const int MAX_BYTES = 16 * 1024;

    public function __construct(
        private ListDailyGoals $listGoals,
        private SetDailyGoal $setGoal,
        private RemoveDailyGoal $removeGoal,
    ) {
    }

    #[Route('/api/v1/daily-goals', name: 'api_daily_goals', methods: ['GET'])]
    public function list(UserId $user): JsonResponse
    {
        return Json::response(($this->listGoals)($user));
    }

    #[Route('/api/v1/daily-goals/{id}', name: 'api_daily_goal_save', methods: ['PUT'], requirements: ['id' => Requirement::UUID_V7])]
    public function save(string $id, Request $request, UserId $user): Response
    {
        $created = ($this->setGoal)($user, DailyGoalId::fromString($id), JsonBody::read($request, self::MAX_BYTES));

        return new Response(null, $created ? Response::HTTP_CREATED : Response::HTTP_NO_CONTENT);
    }

    #[Route('/api/v1/daily-goals/{id}', name: 'api_daily_goal_delete', methods: ['DELETE'], requirements: ['id' => Requirement::UUID_V7])]
    public function delete(string $id, UserId $user): Response
    {
        ($this->removeGoal)($user, DailyGoalId::fromString($id));

        return new Response(null, Response::HTTP_NO_CONTENT);
    }
}
