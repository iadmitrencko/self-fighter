<?php

declare(strict_types=1);

namespace App\Tests\Workout\Presentation\Http;

use App\Tests\Shared\Presentation\Http\ApiTestCase;
use App\Tests\Workout\Documents;
use App\Workout\Domain\DailyGoalId;
use PHPUnit\Framework\Attributes\DataProvider;

final class DailyGoalControllerTest extends ApiTestCase
{
    // §24.14: a daily goal comes back as it was set, its moment to the second and its days in order;
    // the browser creates the id.
    public function testSetsADailyGoalAndChangesIt(): void
    {
        $this->signUp();
        $id = DailyGoalId::generate()->value;

        $this->send('PUT', '/api/v1/daily-goals/'.$id, $this->goal(Documents::fightConfig(), [5, 1, 3], '2026-11-02T11:00:00.618Z'));

        self::assertResponseStatusCodeSame(201);
        $goal = ['id' => $id, 'plan' => Documents::fightConfig(), 'days' => [1, 3, 5], 'createdAt' => '2026-11-02T11:00:00.000Z'];
        $this->send('GET', '/api/v1/daily-goals');
        self::assertEquals([$goal], $this->responseData());

        // §6.6: a goal of «набір кількості» as well.
        $this->send('PUT', '/api/v1/daily-goals/'.$id, $this->goal(Documents::tallyConfig(), [6, 7], '2026-11-02T11:00:00.000Z'));

        self::assertResponseStatusCodeSame(204);
        $this->send('GET', '/api/v1/daily-goals');
        self::assertEquals([[...$goal, 'plan' => Documents::tallyConfig(), 'days' => [6, 7]]], $this->responseData());
        self::assertSame(1, $this->rowCount('daily_goal'));
    }

    public function testDailyGoalsComeInTheOrderTheyWereSet(): void
    {
        $this->signUp();
        $later = DailyGoalId::generate()->value;
        $earlier = DailyGoalId::generate()->value;
        $this->send('PUT', '/api/v1/daily-goals/'.$later, $this->goal(Documents::fightConfig(), [1], '2026-11-02T11:00:00.000Z'));
        $this->send('PUT', '/api/v1/daily-goals/'.$earlier, $this->goal(Documents::tallyConfig(), [1], '2026-11-01T11:00:00.000Z'));

        $this->send('GET', '/api/v1/daily-goals');

        self::assertSame([$earlier, $later], array_column($this->responseData(), 'id'));
    }

    public function testUsersHaveSeparateDailyGoals(): void
    {
        $this->signUp();
        $id = DailyGoalId::generate()->value;
        $this->send('PUT', '/api/v1/daily-goals/'.$id, $this->goal(Documents::fightConfig(), [1, 2], '2026-11-02T10:00:00.000Z'));
        $mine = $this->deviceCookie();

        $this->switchBrowser();
        $this->signUp();

        $this->send('GET', '/api/v1/daily-goals');
        self::assertSame([], $this->responseData());

        $this->send('PUT', '/api/v1/daily-goals/'.$id, $this->goal(Documents::tallyConfig(), [7], '2026-11-02T10:00:00.000Z'));
        $this->assertError(409, 'conflict');

        $this->send('DELETE', '/api/v1/daily-goals/'.$id);
        self::assertResponseStatusCodeSame(204);

        $this->switchBrowser($mine);
        $this->send('GET', '/api/v1/daily-goals');
        self::assertSame([[$id, [1, 2]]], array_map(static fn (array $goal): array => [$goal['id'], $goal['days']], $this->responseData()));
    }

    /**
     * @param array<mixed> $goal
     */
    #[DataProvider('brokenGoals')]
    public function testDailyGoalOutsideTheFormatIsRefused(array $goal): void
    {
        $this->signUp();

        $this->send('PUT', '/api/v1/daily-goals/'.DailyGoalId::generate(), $goal);

        $this->assertError(422, 'invalid-daily-goal');
        self::assertSame(0, $this->rowCount('daily_goal'));
    }

    /**
     * @return iterable<string, array{array<mixed>}>
     */
    public static function brokenGoals(): iterable
    {
        $goal = ['plan' => Documents::tallyConfig(), 'days' => [1, 3, 5], 'createdAt' => '2026-11-02T10:00:00.000Z'];
        $count = static fn (int $number): array => ['id' => 'exercise-'.$number, 'name' => 'Вправа '.$number, 'target' => 10];

        yield 'no day' => [[...$goal, 'days' => []]];
        yield 'a day twice' => [[...$goal, 'days' => [1, 3, 1]]];
        yield 'day 0' => [[...$goal, 'days' => [0]]];
        yield 'day 8' => [[...$goal, 'days' => [8]]];
        yield 'a day in text' => [[...$goal, 'days' => ['monday']]];
        yield 'no fight' => [array_diff_key($goal, ['plan' => true])];
        yield 'a fight without exercises' => [[...$goal, 'plan' => ['mode' => 'tally', 'exercises' => []]]];
        yield '21 exercises' => [[...$goal, 'plan' => ['mode' => 'tally', 'exercises' => array_map($count, range(1, 21))]]];
        yield 'a count of nothing' => [[...$goal, 'plan' => ['mode' => 'tally', 'exercises' => [['id' => 'squats', 'name' => 'Присідання', 'target' => 0]]]]];
        yield 'a fight of eleven rounds' => [[...$goal, 'plan' => ['mode' => 'fight', 'exercises' => [['id' => 'squats', 'name' => 'Присідання', 'sets' => array_fill(0, 11, 5)]]]]];
        // §24.5: the journey sets its levels itself.
        yield 'a level of the journey' => [[...$goal, 'plan' => Documents::level()['config']]];
        yield 'no moment' => [array_diff_key($goal, ['createdAt' => true])];
        yield 'a moment without milliseconds' => [[...$goal, 'createdAt' => '2026-11-02T10:00:00Z']];
        yield 'a day that does not exist' => [[...$goal, 'createdAt' => '2026-02-30T10:00:00.000Z']];
        // The days won are counted from the fights (/api/v1/game), never sent.
        yield 'an unknown field' => [[...$goal, 'won' => ['2026-11-02']]];
        yield 'a list' => [[$goal]];
    }

    // The limits are inclusive: twenty exercises of ten rounds with names of sixty letters, every day.
    public function testKeepsTheLimits(): void
    {
        $this->signUp();
        $exercises = array_map(
            static fn (int $number): array => ['id' => 'exercise-'.$number, 'name' => str_repeat('ж', 59).($number % 10), 'sets' => array_fill(0, 10, 999)],
            range(1, 20),
        );

        $this->send('PUT', '/api/v1/daily-goals/'.DailyGoalId::generate(), $this->goal(['mode' => 'fight', 'exercises' => $exercises], [1, 2, 3, 4, 5, 6, 7], '2026-11-02T10:00:00.000Z'));

        self::assertResponseStatusCodeSame(201);
    }

    public function testDeletingIsSafeToRepeat(): void
    {
        $this->signUp();
        $id = DailyGoalId::generate()->value;
        $this->send('PUT', '/api/v1/daily-goals/'.$id, $this->goal(Documents::tallyConfig(), [1], '2026-11-02T10:00:00.000Z'));

        $this->send('DELETE', '/api/v1/daily-goals/'.$id);
        $this->send('DELETE', '/api/v1/daily-goals/'.$id);

        self::assertResponseStatusCodeSame(204);
        self::assertSame(0, $this->rowCount('daily_goal'));
    }

    // §23.1: the game needs an account.
    public function testDailyGoalsNeedAnAccount(): void
    {
        $this->send('GET', '/api/v1/daily-goals');
        $this->assertError(401, 'unauthorized');

        $this->send('PUT', '/api/v1/daily-goals/'.DailyGoalId::generate(), $this->goal(Documents::tallyConfig(), [1], '2026-11-02T10:00:00.000Z'));
        $this->assertError(401, 'unauthorized');

        $this->send('DELETE', '/api/v1/daily-goals/'.DailyGoalId::generate());
        $this->assertError(401, 'unauthorized');
    }

    /**
     * @param array<string, mixed> $plan
     * @param list<int>            $days
     *
     * @return array<string, mixed>
     */
    private function goal(array $plan, array $days, string $createdAt): array
    {
        return ['plan' => $plan, 'days' => $days, 'createdAt' => $createdAt];
    }
}
