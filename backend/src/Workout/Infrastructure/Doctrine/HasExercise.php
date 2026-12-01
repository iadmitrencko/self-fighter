<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\Doctrine;

use Doctrine\ORM\Query\AST\Functions\FunctionNode;
use Doctrine\ORM\Query\AST\Node;
use Doctrine\ORM\Query\Parser;
use Doctrine\ORM\Query\SqlWalker;
use Doctrine\ORM\Query\TokenType;

/**
 * §14.3: HAS_EXERCISE(a.document, :exercise) is 1 when an attempt has the exercise, 0 otherwise. The
 * settings of the attempt name it (backend/schema/attempt.schema.json): among the exercises of a
 * fight, as the exercise of a level of the journey or in a set of a battle of the duel. The id of an
 * exercise has neither «%» nor «_», so JSON_SEARCH finds exactly it.
 */
final class HasExercise extends FunctionNode
{
    private Node $document;
    private Node $exercise;

    public function parse(Parser $parser): void
    {
        $parser->match(TokenType::T_IDENTIFIER);
        $parser->match(TokenType::T_OPEN_PARENTHESIS);
        $this->document = $parser->StringPrimary();
        $parser->match(TokenType::T_COMMA);
        $this->exercise = $parser->StringPrimary();
        $parser->match(TokenType::T_CLOSE_PARENTHESIS);
    }

    public function getSql(SqlWalker $sqlWalker): string
    {
        return \sprintf(
            "(JSON_SEARCH(%s, 'one', %s, NULL, '$.config.exercises[*].id', '$.config.exercise.id', '$.config.sets[*].exercise.id') IS NOT NULL)",
            $this->document->dispatch($sqlWalker),
            $this->exercise->dispatch($sqlWalker),
        );
    }
}
