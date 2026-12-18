<?php

declare(strict_types=1);

namespace App\Tests\Workout\Domain;

use App\Shared\Domain\UserId;
use App\Tests\Workout\Documents;
use App\Workout\Domain\DailyGoal;
use App\Workout\Domain\DailyGoalDetails;
use App\Workout\Domain\DailyGoalId;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class DailyGoalTest extends TestCase
{
    // The end of a fight is kept to the second, so the moment of the goal is too; its days come in order.
    public function testKeepsTheMomentToTheSecondAndTheDaysInOrder(): void
    {
        $details = DailyGoalDetails::fromDocument(['plan' => Documents::tallyConfig(), 'days' => [7, 1, 3], 'createdAt' => '2026-12-18T10:00:00.456Z']);

        self::assertNotNull($details);
        self::assertSame(Documents::tallyConfig(), $details->plan);
        self::assertSame([1, 3, 7], $details->days);
        self::assertEquals(new \DateTimeImmutable('2026-12-18 10:00:00 UTC'), $details->createdAt);
    }

    /**
     * @param array<string, mixed> $document
     */
    #[DataProvider('brokenGoals')]
    public function testRefusesWhatIsNoDailyGoal(array $document): void
    {
        self::assertNull(DailyGoalDetails::fromDocument($document));
    }

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function brokenGoals(): iterable
    {
        $goal = ['plan' => Documents::fightConfig(), 'days' => [1], 'createdAt' => '2026-12-18T10:00:00.000Z'];

        yield 'no day' => [[...$goal, 'days' => []]];
        yield 'a day twice' => [[...$goal, 'days' => [2, 2]]];
        yield 'a day out of the week' => [[...$goal, 'days' => [8]]];
        yield 'no fight' => [[...$goal, 'plan' => null]];
        yield 'a day that does not exist' => [[...$goal, 'createdAt' => '2026-02-30T10:00:00.000Z']];
    }

    public function testChangesAndBelongsToItsOwnerOnly(): void
    {
        $owner = UserId::generate();
        $set = DailyGoalDetails::fromDocument(['plan' => Documents::fightConfig(), 'days' => [1, 2, 3, 4, 5], 'createdAt' => '2026-12-18T10:00:00.000Z']);
        $changed = DailyGoalDetails::fromDocument(['plan' => Documents::tallyConfig(), 'days' => [6, 7], 'createdAt' => '2026-12-19T10:00:00.000Z']);
        self::assertNotNull($set);
        self::assertNotNull($changed);

        $goal = DailyGoal::set(DailyGoalId::generate(), $owner, $set);
        $goal->change($changed);

        self::assertSame(Documents::tallyConfig(), $goal->plan());
        self::assertSame([6, 7], $goal->days());
        self::assertEquals(new \DateTimeImmutable('2026-12-19 10:00:00 UTC'), $goal->createdAt());
        self::assertTrue($goal->belongsTo($owner));
        self::assertFalse($goal->belongsTo(UserId::generate()));
    }
}
