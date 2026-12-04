<?php

declare(strict_types=1);

namespace App\Analytics\Presentation\Http;

use App\Analytics\Application\FindAnalytics;
use App\Analytics\Application\TurnAnalytics;
use App\Shared\Domain\UserId;
use App\Shared\Presentation\Http\ApiProblem;
use App\Shared\Presentation\Http\Json;
use App\Shared\Presentation\Http\JsonBody;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * §22: whether the game counts the battles of the player for the numbers of §19. The player turns
 * the analytics off in the settings of the game, and the choice holds on every browser of the account.
 */
final readonly class AnalyticsController
{
    // {"enabled": false} and some room.
    private const int MAX_BYTES = 64;

    public function __construct(
        private FindAnalytics $findAnalytics,
        private TurnAnalytics $turnAnalytics,
    ) {
    }

    #[Route('/api/v1/analytics', name: 'api_analytics', methods: ['GET'])]
    public function show(UserId $user): JsonResponse
    {
        return Json::response(['enabled' => ($this->findAnalytics)($user)]);
    }

    #[Route('/api/v1/analytics', name: 'api_analytics_turn', methods: ['PUT'])]
    public function turn(Request $request, UserId $user): JsonResponse
    {
        $fields = JsonBody::fields($request, self::MAX_BYTES) ?? [];
        $enabled = $fields['enabled'] ?? null;

        if (1 !== \count($fields) || !\is_bool($enabled)) {
            throw new ApiProblem(Response::HTTP_UNPROCESSABLE_ENTITY, 'invalid-analytics');
        }
        ($this->turnAnalytics)($user, $enabled);

        return Json::response(['enabled' => ($this->findAnalytics)($user)]);
    }
}
