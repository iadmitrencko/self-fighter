<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261218100000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Fights of «набір кількості» (§6.6) and the daily goals of the players (§24.14): attempts move to version 8, name the daily goal of their fight, and the settings keep the kind of fight chosen last';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE daily_goal (user_id BINARY(16) NOT NULL, plan JSON NOT NULL, days JSON NOT NULL, created_at DATETIME NOT NULL, id BINARY(16) NOT NULL, INDEX idx_daily_goal_user_created_at (user_id, created_at), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE workout_settings ADD chosen VARCHAR(20) DEFAULT NULL');
        $this->addSql('ALTER TABLE attempt ADD daily_goal BINARY(16) DEFAULT NULL');
        $this->addSql('CREATE INDEX idx_attempt_user_daily_goal ON attempt (user_id, daily_goal)');
        // Version 8 only adds what version 7 did not have, so every attempt of version 7 is one of version 8.
        $this->addSql('UPDATE attempt SET schema_version = 8, document = JSON_SET(document, \'$.schemaVersion\', 8) WHERE schema_version = 7');
    }

    public function down(Schema $schema): void
    {
        // Version 7 knows neither fights of «набір кількості» nor daily goals, so they go.
        $this->addSql('DELETE FROM attempt WHERE mode = \'tally\'');
        $this->addSql('UPDATE attempt SET document = JSON_REMOVE(document, \'$.dailyGoal\') WHERE daily_goal IS NOT NULL');
        $this->addSql('UPDATE attempt SET schema_version = 7, document = JSON_SET(document, \'$.schemaVersion\', 7) WHERE schema_version = 8');
        $this->addSql('UPDATE workout_settings SET configurations = JSON_REMOVE(configurations, \'$.tally\')');
        $this->addSql('DROP INDEX idx_attempt_user_daily_goal ON attempt');
        $this->addSql('ALTER TABLE attempt DROP daily_goal');
        $this->addSql('ALTER TABLE workout_settings DROP chosen');
        $this->addSql('DROP TABLE daily_goal');
    }
}
