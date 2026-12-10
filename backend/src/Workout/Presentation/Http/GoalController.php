<?php

declare(strict_types=1);

namespace App\Workout\Presentation\Http;

use App\Shared\Domain\UserId;
use App\Shared\Presentation\Http\Json;
use App\Shared\Presentation\Http\JsonBody;
use App\Workout\Application\GoalTracker;
use App\Workout\Application\RemoveGoal;
use App\Workout\Application\SetGoal;
use App\Workout\Domain\GoalId;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\Requirement;

/**
 * §24.13: the goals of the player and how far the fights have taken them.
 */
final readonly class GoalController
{
    // Twenty exercises with names of sixty characters, each written as a \u escape, take about 10 KB.
    private const int MAX_BYTES = 16 * 1024;

    public function __construct(
        private GoalTracker $tracker,
        private SetGoal $setGoal,
        private RemoveGoal $removeGoal,
    ) {
    }

    #[Route('/api/v1/goals', name: 'api_goals', methods: ['GET'])]
    public function list(UserId $user): JsonResponse
    {
        return Json::response($this->tracker->all($user));
    }

    #[Route('/api/v1/goals/{id}', name: 'api_goal_save', methods: ['PUT'], requirements: ['id' => Requirement::UUID_V7])]
    public function save(string $id, Request $request, UserId $user): JsonResponse
    {
        $saved = ($this->setGoal)($user, GoalId::fromString($id), JsonBody::read($request, self::MAX_BYTES));

        return Json::response($this->tracker->one($user, $saved->goal), $saved->created ? Response::HTTP_CREATED : Response::HTTP_OK);
    }

    #[Route('/api/v1/goals/{id}', name: 'api_goal_delete', methods: ['DELETE'], requirements: ['id' => Requirement::UUID_V7])]
    public function delete(string $id, UserId $user): Response
    {
        ($this->removeGoal)($user, GoalId::fromString($id));

        return new Response(null, Response::HTTP_NO_CONTENT);
    }
}
