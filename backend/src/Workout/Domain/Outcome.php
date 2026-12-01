<?php

declare(strict_types=1);

namespace App\Workout\Domain;

// The result of a whole battle (§14.2). A fight may end in a draw (§6.4); a level of the journey
// and a battle of the duel are won or lost.
enum Outcome: string
{
    case Win = 'win';
    case Draw = 'draw';
    case Loss = 'loss';
}
