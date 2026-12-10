<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\JsonSchema;

use App\Workout\Application\GoalFormat;
use Opis\JsonSchema\Parsers\SchemaParser;
use Opis\JsonSchema\Resolvers\SchemaResolver;
use Opis\JsonSchema\SchemaLoader;
use Opis\JsonSchema\Validator;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class JsonSchemaGoalFormat implements GoalFormat
{
    // An identifier for references inside the file. It is never fetched.
    private const string URI = 'https://schema.self-fighter.invalid/goal.json';
    private const int DEPTH = 32;

    private Validator $validator;

    public function __construct(#[Autowire('%kernel.project_dir%/schema/goal.schema.json')] string $file)
    {
        $resolver = new SchemaResolver();
        $resolver->registerFile(self::URI, $file);
        $this->validator = new Validator(new SchemaLoader(new SchemaParser(), $resolver));
    }

    public function readGoal(string $json): ?array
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
