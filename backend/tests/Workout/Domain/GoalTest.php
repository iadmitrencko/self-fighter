<?php

declare(strict_types=1);

namespace App\Tests\Workout\Domain;

use App\Shared\Domain\UserId;
use App\Workout\Domain\Goal;
use App\Workout\Domain\GoalDetails;
use App\Workout\Domain\GoalId;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class GoalTest extends TestCase
{
    private const array PUSH_UPS = ['id' => 'push-ups', 'name' => 'Відтискання'];
    private const array SQUATS = ['id' => 'squats', 'name' => 'Присідання'];

    // The end of a fight is kept to the second, so the moment of the goal is too.
    public function testKeepsTheMomentToTheSecond(): void
    {
        $details = GoalDetails::fromDocument(['exercises' => [self::PUSH_UPS, self::SQUATS], 'target' => 1000, 'createdAt' => '2026-12-10T13:11:17.456Z']);

        self::assertNotNull($details);
        self::assertSame([self::PUSH_UPS, self::SQUATS], $details->exercises);
        self::assertSame(1000, $details->target);
        self::assertEquals(new \DateTimeImmutable('2026-12-10 13:11:17 UTC'), $details->createdAt);
    }

    /**
     * @param array<string, mixed> $document
     */
    #[DataProvider('brokenGoals')]
    public function testRefusesWhatIsNoGoal(array $document): void
    {
        self::assertNull(GoalDetails::fromDocument($document));
    }

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function brokenGoals(): iterable
    {
        $goal = ['exercises' => [self::PUSH_UPS], 'target' => 1000, 'createdAt' => '2026-12-10T13:11:17.000Z'];

        yield 'an exercise twice' => [[...$goal, 'exercises' => [self::PUSH_UPS, self::SQUATS, ['id' => 'push-ups', 'name' => 'Ще раз']]]];
        yield 'no exercise' => [[...$goal, 'exercises' => []]];
        yield 'no target' => [[...$goal, 'target' => 0]];
        yield 'a day that does not exist' => [[...$goal, 'createdAt' => '2026-02-30T10:00:00.000Z']];
    }

    // §24.13: the battles since the goal was set bring the repetitions of its exercises.
    public function testCountsTheRepetitionsOfItsExercisesInTheBattlesSinceItWasSet(): void
    {
        $goal = $this->goal([self::PUSH_UPS], 50, '2026-12-10T10:00:00.000Z');

        $progress = $goal->progress([
            // Finished a second before the goal was set.
            $this->reps('2026-12-10T09:59:59.999Z', 'push-ups', 40),
            $this->reps('2026-12-10T10:00:00.000Z', 'push-ups', 22),
            $this->reps('2026-12-10T10:00:00.000Z', 'squats', 35),
            $this->reps('2026-12-11T18:30:12.345Z', 'push-ups', 20),
        ]);

        self::assertSame(42, $progress->reps);
        self::assertNull($progress->achievedAt);
    }

    // The exercises of a goal add up, and the battle that reaches the target achieves it: the goal
    // stops at the target, and later battles count no more.
    public function testIsAchievedByTheBattleThatReachesTheTarget(): void
    {
        $goal = $this->goal([self::PUSH_UPS, self::SQUATS], 100, '2026-12-10T10:00:00.000Z');

        $progress = $goal->progress([
            $this->reps('2026-12-10T11:00:00.000Z', 'push-ups', 30),
            $this->reps('2026-12-10T11:00:00.000Z', 'squats', 40),
            $this->reps('2026-12-11T11:00:00.000Z', 'push-ups', 20),
            $this->reps('2026-12-11T11:00:00.000Z', 'squats', 10),
            $this->reps('2026-12-12T11:00:00.000Z', 'squats', 25),
        ]);

        self::assertSame(100, $progress->reps);
        self::assertEquals(new \DateTimeImmutable('2026-12-11 11:00:00 UTC'), $progress->achievedAt);
    }

    public function testChangesWhatItCounts(): void
    {
        $goal = $this->goal([self::PUSH_UPS], 50, '2026-12-10T10:00:00.000Z');
        $fights = [$this->reps('2026-12-10T11:00:00.000Z', 'push-ups', 30), $this->reps('2026-12-11T11:00:00.000Z', 'squats', 30)];

        $goal->change(GoalDetails::fromDocument(['exercises' => [self::SQUATS], 'target' => 20, 'createdAt' => '2026-12-11T00:00:00.000Z']) ?? self::fail());

        self::assertSame([self::SQUATS], $goal->exercises());
        self::assertSame(20, $goal->target());
        self::assertSame(20, $goal->progress($fights)->reps);
        self::assertEquals(new \DateTimeImmutable('2026-12-11 11:00:00 UTC'), $goal->progress($fights)->achievedAt);
    }

    public function testBelongsToTheOneWhoSetIt(): void
    {
        $owner = UserId::generate();
        $goal = Goal::set(GoalId::generate(), $owner, GoalDetails::fromDocument(['exercises' => [self::PUSH_UPS], 'target' => 1, 'createdAt' => '2026-12-10T10:00:00.000Z']) ?? self::fail());

        self::assertTrue($goal->belongsTo($owner));
        self::assertFalse($goal->belongsTo(UserId::generate()));
    }

    /**
     * @param non-empty-list<array{id: string, name: string}> $exercises
     */
    private function goal(array $exercises, int $target, string $createdAt): Goal
    {
        $details = GoalDetails::fromDocument(['exercises' => $exercises, 'target' => $target, 'createdAt' => $createdAt]);
        self::assertNotNull($details);

        return Goal::set(GoalId::generate(), UserId::generate(), $details);
    }

    /**
     * @return array{finishedAt: \DateTimeImmutable, exercise: string, reps: int}
     */
    private function reps(string $finishedAt, string $exercise, int $reps): array
    {
        return ['finishedAt' => new \DateTimeImmutable($finishedAt), 'exercise' => $exercise, 'reps' => $reps];
    }
}
