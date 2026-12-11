<?php

declare(strict_types=1);

namespace App\Tests\Workout\Presentation\Http;

use App\Tests\Shared\Presentation\Http\ApiTestCase;
use App\Tests\Workout\Documents;
use App\Workout\Domain\GoalId;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class GoalControllerTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    private const array PUSH_UPS = ['id' => 'push-ups', 'name' => 'Відтискання'];
    private const array SQUATS = ['id' => 'squats', 'name' => 'Присідання'];

    // The documents start on November 2 at 10:00, and the server takes a battle of the last days only (§24.4).
    protected function setUp(): void
    {
        parent::setUp();
        self::mockTime('2026-11-02 12:00:00');
    }

    // §24.13: a goal comes back with what the fights have brought it; the browser creates the id.
    public function testSetsAGoalAndChangesIt(): void
    {
        $this->signUp();
        $id = GoalId::generate()->value;

        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([self::PUSH_UPS, self::SQUATS], 1000, '2026-11-02T11:00:00.618Z'));

        self::assertResponseStatusCodeSame(201);
        $goal = ['id' => $id, 'exercises' => [self::PUSH_UPS, self::SQUATS], 'target' => 1000, 'createdAt' => '2026-11-02T11:00:00.000Z', 'reps' => 0, 'achievedAt' => null];
        self::assertSame($goal, $this->responseData());

        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([self::SQUATS], 500, '2026-11-02T11:00:00.000Z'));

        self::assertResponseStatusCodeSame(200);
        $this->send('GET', '/api/v1/goals');
        self::assertSame([[...$goal, 'exercises' => [self::SQUATS], 'target' => 500]], $this->responseData());
        self::assertSame(1, $this->rowCount('goal'));
    }

    // §24.13: every battle since the goal was set brings it repetitions, as it brings them to the
    // statistics (§24.10): a fight those done, a level of the journey and a battle of the duel those of
    // the sets done.
    public function testCountsTheRepetitionsOfItsExercisesInEveryBattle(): void
    {
        $this->signUp();
        $id = GoalId::generate()->value;
        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([self::PUSH_UPS], 90, '2026-11-02T10:15:00.000Z'));
        $battles = [
            // Push-ups 10 and 12 before the goal was set.
            Documents::fight('win', '2026-11-02T10:14:59.000Z'),
            // Push-ups 10 and 12, squats left out of the goal.
            Documents::fight('win', '2026-11-02T10:18:24.000Z'),
            // A level left in the middle: two sets of 5 push-ups done, the last one not.
            Documents::level('black-flag/1/1', 'loss', sets: [5, 5, 5], overrides: ['startedAt' => '2026-11-02T10:20:00.000Z', 'finishedAt' => '2026-11-02T10:26:00.000Z'], exercise: self::PUSH_UPS),
            // A battle of the duel: 15 push-ups twice, the squats left out of the goal.
            Documents::duel(sets: [['push-ups', 15], ['squats', 25], ['push-ups', 15]], overrides: ['startedAt' => '2026-11-02T10:30:00.000Z', 'finishedAt' => '2026-11-02T10:40:00.000Z']),
            // A retreat keeps the push-ups done: 10 and 12.
            Documents::fight('loss', '2026-11-02T10:50:00.000Z'),
            // 10 and 11 of a draw reach the target.
            Documents::fight('draw', '2026-11-02T11:20:00.250Z'),
            Documents::fight('win', '2026-11-02T11:40:00.000Z'),
        ];

        foreach ($battles as $battle) {
            $this->send('PUT', '/api/v1/attempts/'.$battle['id'], $battle);
            self::assertResponseStatusCodeSame(201);
        }
        $this->send('GET', '/api/v1/goals');

        self::assertSame([
            'id' => $id,
            'exercises' => [self::PUSH_UPS],
            'target' => 90,
            'createdAt' => '2026-11-02T10:15:00.000Z',
            // 22, 10, 30 and 22 again, then 10 and 11 of the draw pass the target: the goal stops at it,
            // reached when the draw finished to the millisecond, and the fight after it counts no more.
            'reps' => 90,
            'achievedAt' => '2026-11-02T11:20:00.250Z',
        ], $this->responseData()[0] ?? null);
    }

    // The exercises of a goal add up: a custom exercise too, and a set of none brings nothing.
    public function testAddsUpEveryExerciseOfTheGoal(): void
    {
        $this->signUp();
        $crunches = ['id' => '0195f2a4-6b1e-7c3d-8e9f-0a1b2c3d4e5f', 'name' => 'Скручування'];
        $id = GoalId::generate()->value;
        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([$crunches, self::SQUATS], 1000, '2026-11-02T10:00:00.000Z'));
        $fights = [
            Documents::fight('win', '2026-11-02T10:18:24.000Z'),
            Documents::fight('win', '2026-11-02T10:40:00.000Z', overrides: [
                'config' => ['mode' => 'fight', 'exercises' => [[...$crunches, 'sets' => [30, 40]]]],
                'result' => [
                    'exercises' => [['exercise' => $crunches, 'sets' => [['target' => 30, 'reps' => 35], ['target' => 40, 'reps' => 0]]]],
                    'outcome' => 'draw',
                ],
            ]),
        ];

        foreach ($fights as $fight) {
            $this->send('PUT', '/api/v1/attempts/'.$fight['id'], $fight);
        }
        $this->send('GET', '/api/v1/goals');

        self::assertSame(15 + 20 + 35, $this->responseData()[0]['reps'] ?? null);
    }

    public function testGoalsComeInTheOrderTheyWereSet(): void
    {
        $this->signUp();
        $later = GoalId::generate()->value;
        $earlier = GoalId::generate()->value;
        $this->send('PUT', '/api/v1/goals/'.$later, $this->goal([self::PUSH_UPS], 1000, '2026-11-02T11:00:00.000Z'));
        $this->send('PUT', '/api/v1/goals/'.$earlier, $this->goal([self::SQUATS], 1000, '2026-11-01T11:00:00.000Z'));

        $this->send('GET', '/api/v1/goals');

        self::assertSame([$earlier, $later], array_column($this->responseData(), 'id'));
    }

    public function testUsersHaveSeparateGoals(): void
    {
        $this->signUp();
        $id = GoalId::generate()->value;
        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([self::PUSH_UPS], 1000, '2026-11-02T10:00:00.000Z'));
        $fight = Documents::fight();
        $this->send('PUT', '/api/v1/attempts/'.$fight['id'], $fight);
        $mine = $this->deviceCookie();

        $this->switchBrowser();
        $this->signUp();

        $this->send('GET', '/api/v1/goals');
        self::assertSame([], $this->responseData());

        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([self::SQUATS], 5, '2026-11-02T10:00:00.000Z'));
        $this->assertError(409, 'conflict');

        $this->send('DELETE', '/api/v1/goals/'.$id);
        self::assertResponseStatusCodeSame(204);

        // The fights of another player bring nothing.
        $theirs = GoalId::generate()->value;
        $this->send('PUT', '/api/v1/goals/'.$theirs, $this->goal([self::PUSH_UPS], 1000, '2026-11-02T10:00:00.000Z'));
        self::assertSame(0, $this->responseData()['reps'] ?? null);

        $this->switchBrowser($mine);
        $this->send('GET', '/api/v1/goals');
        self::assertSame([[$id, 1000, 22]], array_map(static fn (array $goal): array => [$goal['id'], $goal['target'], $goal['reps']], $this->responseData()));
    }

    /**
     * @param array<mixed> $goal
     */
    #[DataProvider('brokenGoals')]
    public function testGoalOutsideTheFormatIsRefused(array $goal): void
    {
        $this->signUp();

        $this->send('PUT', '/api/v1/goals/'.GoalId::generate(), $goal);

        $this->assertError(422, 'invalid-goal');
        self::assertSame(0, $this->rowCount('goal'));
    }

    /**
     * @return iterable<string, array{array<mixed>}>
     */
    public static function brokenGoals(): iterable
    {
        $goal = ['exercises' => [self::PUSH_UPS], 'target' => 1000, 'createdAt' => '2026-11-02T10:00:00.000Z'];
        $exercise = static fn (int $number): array => ['id' => 'exercise-'.$number, 'name' => 'Вправа '.$number];

        yield 'an exercise twice' => [[...$goal, 'exercises' => [self::PUSH_UPS, self::SQUATS, self::PUSH_UPS]]];
        yield 'no exercise' => [[...$goal, 'exercises' => []]];
        yield '21 exercises' => [[...$goal, 'exercises' => array_map($exercise, range(1, 21))]];
        yield 'an exercise without a name' => [[...$goal, 'exercises' => [['id' => 'push-ups', 'name' => '']]]];
        yield 'a name of 61 characters' => [[...$goal, 'exercises' => [['id' => 'push-ups', 'name' => str_repeat('ж', 61)]]]];
        yield 'an id that is no slug' => [[...$goal, 'exercises' => [['id' => 'Push-Ups', 'name' => 'Відтискання']]]];
        yield 'no target' => [[...$goal, 'target' => 0]];
        yield 'a target over a million' => [[...$goal, 'target' => 1_000_001]];
        yield 'a fraction' => [[...$goal, 'target' => 10.5]];
        yield 'a target in text' => [[...$goal, 'target' => '1000']];
        yield 'no moment' => [['exercises' => [self::PUSH_UPS], 'target' => 1000]];
        yield 'a moment without milliseconds' => [[...$goal, 'createdAt' => '2026-11-02T10:00:00Z']];
        yield 'a day that does not exist' => [[...$goal, 'createdAt' => '2026-02-30T10:00:00.000Z']];
        yield 'an unknown field' => [[...$goal, 'reps' => 0]];
        yield 'a list' => [[$goal]];
    }

    // The limits are inclusive: twenty exercises with names of sixty letters and a million repetitions.
    public function testKeepsTheLimits(): void
    {
        $this->signUp();
        $exercises = array_map(static fn (int $number): array => ['id' => 'exercise-'.$number, 'name' => str_repeat('ж', 59).($number % 10)], range(1, 20));

        $this->send('PUT', '/api/v1/goals/'.GoalId::generate(), $this->goal($exercises, 1_000_000, '2026-11-02T10:00:00.000Z'));

        self::assertResponseStatusCodeSame(201);
    }

    public function testDeletingIsSafeToRepeat(): void
    {
        $this->signUp();
        $id = GoalId::generate()->value;
        $this->send('PUT', '/api/v1/goals/'.$id, $this->goal([self::PUSH_UPS], 1000, '2026-11-02T10:00:00.000Z'));

        $this->send('DELETE', '/api/v1/goals/'.$id);
        $this->send('DELETE', '/api/v1/goals/'.$id);

        self::assertResponseStatusCodeSame(204);
        self::assertSame(0, $this->rowCount('goal'));
    }

    // §23.1: the game needs an account.
    public function testGoalsNeedAnAccount(): void
    {
        $this->send('GET', '/api/v1/goals');
        $this->assertError(401, 'unauthorized');

        $this->send('PUT', '/api/v1/goals/'.GoalId::generate(), $this->goal([self::PUSH_UPS], 1000, '2026-11-02T10:00:00.000Z'));
        $this->assertError(401, 'unauthorized');
    }

    /**
     * @param list<array{id: string, name: string}> $exercises
     *
     * @return array<string, mixed>
     */
    private function goal(array $exercises, int $target, string $createdAt): array
    {
        return ['exercises' => $exercises, 'target' => $target, 'createdAt' => $createdAt];
    }
}
