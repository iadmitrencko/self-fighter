<?php

declare(strict_types=1);

namespace App\Workout\Application;

use App\Shared\Domain\UserId;
use App\Workout\Domain\SettingsRepository;

final readonly class FindSettings
{
    public function __construct(private SettingsRepository $settings)
    {
    }

    /**
     * @return array<string, array<mixed>|string> the last configuration of each mode, keyed by the mode,
     *                                            and the mode saved last under «chosen» (§6.6)
     */
    public function __invoke(UserId $owner): array
    {
        $settings = $this->settings->find($owner);
        $chosen = $settings?->chosen();

        return [...$settings?->configurations() ?? [], ...null === $chosen ? [] : ['chosen' => $chosen->value]];
    }
}
