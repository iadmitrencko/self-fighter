<?php

declare(strict_types=1);

namespace App\Tests\Analytics\Presentation\Http;

use App\Shared\Domain\UserId;
use App\Tests\Shared\Presentation\Http\ApiTestCase;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

// §22: the analytics count every player until the player turns them off in the settings of the game.
final class AnalyticsControllerTest extends ApiTestCase
{
    use ClockSensitiveTrait;

    // §23.1: the game needs an account, and so does its choice.
    public function testChoiceWithoutAccountIsRefused(): void
    {
        $this->send('GET', '/api/v1/analytics');
        $this->assertError(401, 'unauthorized');

        $this->send('PUT', '/api/v1/analytics', ['enabled' => false]);
        $this->assertError(401, 'unauthorized');
        self::assertSame(0, $this->rowCount('analytics_objection'));
    }

    public function testAnalyticsCountANewPlayer(): void
    {
        $this->signUp();

        $this->send('GET', '/api/v1/analytics');

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['enabled' => true], $this->responseData());
    }

    // The objection the law lets the player make: nothing more is counted, and what was counted no
    // longer leads to the player.
    public function testTurningTheAnalyticsOffStopsTheEventsAndForgetsThePlayer(): void
    {
        $user = $this->signUp();
        $this->send('POST', '/api/v1/events', ['name' => 'workout_started', 'mode' => 'fight']);
        self::mockTime('2026-12-03 18:30:00');

        $this->send('PUT', '/api/v1/analytics', ['enabled' => false]);

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['enabled' => false], $this->responseData());
        self::assertSame(
            [['user_id' => UserId::fromString($user)->toBytes(), 'made_at' => '2026-12-03 18:30:00']],
            $this->database()->fetchAllAssociative('SELECT user_id, made_at FROM analytics_objection'),
        );
        self::assertSame([['workout_started', null]], $this->events());

        // Whatever a browser still sends, the server counts nothing.
        $this->send('POST', '/api/v1/events', ['name' => 'workout_completed', 'mode' => 'fight', 'outcome' => 'win']);

        $this->assertError(409, 'analytics-off');
        self::assertSame([['workout_started', null]], $this->events());
    }

    // The choice belongs to the account, so it holds on every browser that signs in to it.
    public function testChoiceHoldsOnEveryBrowserOfTheAccount(): void
    {
        $this->signInWithGoogle(['sub' => 'sub-analytics']);
        $this->send('PUT', '/api/v1/analytics', ['enabled' => false]);
        $this->switchBrowser();

        $this->signInWithGoogle(['sub' => 'sub-analytics']);
        $this->send('GET', '/api/v1/analytics');

        self::assertSame(['enabled' => false], $this->responseData());
    }

    public function testTurningTheAnalyticsOnCountsThePlayerAgain(): void
    {
        $user = $this->signUp();
        $this->send('PUT', '/api/v1/analytics', ['enabled' => false]);
        $this->send('PUT', '/api/v1/analytics', ['enabled' => false]);

        $this->send('PUT', '/api/v1/analytics', ['enabled' => true]);

        self::assertResponseStatusCodeSame(200);
        self::assertSame(['enabled' => true], $this->responseData());
        self::assertSame(0, $this->rowCount('analytics_objection'));

        $this->send('POST', '/api/v1/events', ['name' => 'workout_repeated', 'mode' => 'fight']);

        self::assertResponseStatusCodeSame(204);
        self::assertSame([['workout_repeated', UserId::fromString($user)->toBytes()]], $this->events());
    }

    #[DataProvider('foreignChoices')]
    public function testChoiceIsAYesOrANo(mixed $body): void
    {
        $this->signUp();

        $this->send('PUT', '/api/v1/analytics', $body);

        $this->assertError(422, 'invalid-analytics');
        self::assertSame(0, $this->rowCount('analytics_objection'));
    }

    /**
     * @return iterable<string, array{mixed}>
     */
    public static function foreignChoices(): iterable
    {
        yield 'nothing' => [new \stdClass()];
        yield 'a word' => [['enabled' => 'no']];
        yield 'a number' => [['enabled' => 0]];
        yield 'null' => [['enabled' => null]];
        yield 'another field' => [['enabled' => false, 'events' => []]];
        yield 'a list' => [[false]];
    }

    // §15.5: the deletion takes the choice too.
    public function testDeletingTheUserTakesTheChoice(): void
    {
        $this->signUp();
        $this->send('PUT', '/api/v1/analytics', ['enabled' => false]);

        $this->send('DELETE', '/api/v1/me');

        self::assertResponseStatusCodeSame(204);
        self::assertSame(0, $this->rowCount('analytics_objection'));
    }

    /**
     * @return list<list<mixed>> the name and the user of every event
     */
    private function events(): array
    {
        return $this->database()->fetchAllNumeric('SELECT name, user_id FROM analytics_event ORDER BY occurred_at, name');
    }
}
