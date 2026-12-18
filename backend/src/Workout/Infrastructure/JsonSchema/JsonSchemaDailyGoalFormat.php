<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\JsonSchema;

use App\Workout\Application\DailyGoalFormat;
use Opis\JsonSchema\Parsers\SchemaParser;
use Opis\JsonSchema\Resolvers\SchemaResolver;
use Opis\JsonSchema\SchemaLoader;
use Opis\JsonSchema\Validator;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class JsonSchemaDailyGoalFormat implements DailyGoalFormat
{
    // Identifiers for references between the files. They are never fetched: the fight of a daily goal
    // refers to the configurations of attempt.json beside it.
    private const string URI = 'https://schema.self-fighter.invalid/daily-goal.json';
    private const string ATTEMPT_URI = 'https://schema.self-fighter.invalid/attempt.json';
    private const int DEPTH = 32;

    private Validator $validator;

    public function __construct(
        #[Autowire('%kernel.project_dir%/schema/daily-goal.schema.json')] string $file,
        #[Autowire('%kernel.project_dir%/schema/attempt.schema.json')] string $attemptFile,
    ) {
        $resolver = new SchemaResolver();
        $resolver->registerFile(self::URI, $file);
        $resolver->registerFile(self::ATTEMPT_URI, $attemptFile);
        $this->validator = new Validator(new SchemaLoader(new SchemaParser(), $resolver));
    }

    public function readDailyGoal(string $json): ?array
    {
        try {
            // Objects stay objects for the check: a schema tells an empty object from an empty list.
            $valid = $this->validator->validate(json_decode($json, false, self::DEPTH, \JSON_THROW_ON_ERROR), self::URI)->isValid();
            $value = json_decode($json, true, self::DEPTH, \JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return null;
        }

        return $valid && \is_array($value) ? $value : null;
    }
}
