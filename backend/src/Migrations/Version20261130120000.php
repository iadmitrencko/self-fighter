<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261130120000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'A set of a fight keeps the repetitions the player did, so a fight may end in a draw (§6.4): attempts move to version 7';
    }

    public function up(Schema $schema): void
    {
        // Version 6 marked a set of a fight done once it had the repetitions planned, and left undone
        // only the sets after a retreat. So a set done did as many as planned, and the outcome stays.
        $this->convertFights(6, 7, static function (\stdClass $set): void {
            $set->reps = true === ($set->done ?? null) ? $set->target : null;
            unset($set->done);
        });
        // A level of the journey and a battle of the duel change the number alone.
        $this->addSql('UPDATE attempt SET schema_version = 7, document = JSON_SET(document, \'$.schemaVersion\', 7) WHERE schema_version = 6');
    }

    public function down(Schema $schema): void
    {
        // Version 6 knows a set done or not and a fight won or lost: a set short of the plan was not
        // done, and a draw becomes a loss.
        $this->convertFights(7, 6, static function (\stdClass $set): void {
            $set->done = \is_int($set->reps ?? null) && \is_int($set->target ?? null) && $set->reps >= $set->target;
            unset($set->reps);
        });
        $this->addSql('UPDATE attempt SET schema_version = 6, document = JSON_SET(document, \'$.schemaVersion\', 6) WHERE schema_version = 7');
    }

    /**
     * Rewrites every set of the fights saved in the format version `$from`. The statements wait
     * until this method returns, so the fights are read as they were.
     *
     * @param callable(\stdClass): void $convert
     */
    private function convertFights(int $from, int $to, callable $convert): void
    {
        $fights = $this->connection->iterateAssociative(
            'SELECT HEX(id) AS id, document FROM attempt WHERE mode = \'fight\' AND schema_version = ?',
            [$from],
        );

        foreach ($fights as $fight) {
            $id = \is_string($fight['id']) ? $fight['id'] : '';
            $document = json_decode(\is_string($fight['document']) ? $fight['document'] : '', flags: \JSON_THROW_ON_ERROR);
            $result = $document instanceof \stdClass ? ($document->result ?? null) : null;

            if (!$document instanceof \stdClass || !$result instanceof \stdClass) {
                throw new \UnexpectedValueException(\sprintf('The fight %s has no result.', $id));
            }
            foreach (self::sets($result, $id) as $set) {
                $convert($set);
            }
            $document->schemaVersion = $to;

            if (6 === $to && 'draw' === ($result->outcome ?? null)) {
                $result->outcome = 'loss';
            }
            $this->addSql('UPDATE attempt SET schema_version = ?, outcome = ?, document = ? WHERE id = UNHEX(?)', [
                $to,
                $result->outcome ?? null,
                json_encode($document, \JSON_THROW_ON_ERROR | \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES | \JSON_PRESERVE_ZERO_FRACTION),
                $id,
            ]);
        }
    }

    /**
     * Every set of every exercise of a fight.
     *
     * @return list<\stdClass>
     */
    private static function sets(\stdClass $result, string $id): array
    {
        $sets = [];

        foreach (\is_array($result->exercises ?? null) ? $result->exercises : [] as $exercise) {
            foreach ($exercise instanceof \stdClass && \is_array($exercise->sets ?? null) ? $exercise->sets : [] as $set) {
                $sets[] = $set instanceof \stdClass ? $set : throw new \UnexpectedValueException(\sprintf('The fight %s has a strange set.', $id));
            }
        }

        return $sets;
    }
}
