<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261218112641 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The whole schema: accounts, the battles and goals of the players, the content of the site and the analytics';
    }

    public function up(Schema $schema): void
    {
        // A table refers to a user by id only, so none has a foreign key: deleting an account goes
        // through every module that keeps data of users (UserDataHolder).

        // Account: users, their ways to sign in and their browsers.
        $this->addSql(<<<'SQL'
            CREATE TABLE user (
              created_at DATETIME NOT NULL,
              email VARCHAR(254) DEFAULT NULL,
              name VARCHAR(100) DEFAULT NULL,
              nickname VARCHAR(40) DEFAULT NULL,
              id BINARY(16) NOT NULL,
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE user_identity (
              user_id BINARY(16) NOT NULL,
              created_at DATETIME NOT NULL,
              provider VARCHAR(16) NOT NULL,
              subject VARCHAR(255) NOT NULL COLLATE `utf8mb4_bin`,
              INDEX idx_user_identity_user_id (user_id),
              PRIMARY KEY (provider, subject)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE device (
              user_id BINARY(16) NOT NULL,
              token_hash CHAR(64) NOT NULL,
              created_at DATETIME NOT NULL,
              last_seen_at DATETIME NOT NULL,
              id BINARY(16) NOT NULL,
              INDEX idx_device_user_id (user_id),
              INDEX idx_device_last_seen_at (last_seen_at),
              UNIQUE INDEX uniq_device_token_hash (token_hash),
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);

        // Workout: the battles of the game, the custom exercises, the last fight of every kind and
        // the goals of the players.
        $this->addSql(<<<'SQL'
            CREATE TABLE attempt (
              user_id BINARY(16) NOT NULL,
              mode VARCHAR(20) NOT NULL,
              outcome VARCHAR(4) NOT NULL,
              pool VARCHAR(8) NOT NULL,
              level VARCHAR(80) DEFAULT NULL,
              energy_full_at DATETIME NOT NULL,
              schema_version SMALLINT NOT NULL,
              started_at DATETIME NOT NULL,
              finished_at DATETIME NOT NULL,
              document JSON NOT NULL,
              daily_goal BINARY(16) DEFAULT NULL,
              id BINARY(16) NOT NULL,
              INDEX idx_attempt_user_finished_at (user_id, finished_at),
              INDEX idx_attempt_user_mode_finished_at (user_id, mode, finished_at),
              INDEX idx_attempt_user_outcome_finished_at (user_id, outcome, finished_at),
              INDEX idx_attempt_user_pool_outcome (user_id, pool, outcome),
              INDEX idx_attempt_user_pool_started_at (user_id, pool, started_at),
              INDEX idx_attempt_user_daily_goal (user_id, daily_goal),
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE custom_exercise (
              user_id BINARY(16) NOT NULL,
              name VARCHAR(60) NOT NULL,
              name_key VARCHAR(255) NOT NULL COLLATE `utf8mb4_bin`,
              description VARCHAR(200) NOT NULL,
              created_at DATETIME NOT NULL,
              updated_at DATETIME NOT NULL,
              id BINARY(16) NOT NULL,
              UNIQUE INDEX uniq_custom_exercise_user_name_key (user_id, name_key),
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE workout_settings (
              configurations JSON NOT NULL,
              updated_at DATETIME NOT NULL,
              chosen VARCHAR(20) DEFAULT NULL,
              user_id BINARY(16) NOT NULL,
              PRIMARY KEY (user_id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE goal (
              user_id BINARY(16) NOT NULL,
              exercises JSON NOT NULL,
              target INT NOT NULL,
              created_at DATETIME NOT NULL,
              id BINARY(16) NOT NULL,
              INDEX idx_goal_user_created_at (user_id, created_at),
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE daily_goal (
              user_id BINARY(16) NOT NULL,
              plan JSON NOT NULL,
              days JSON NOT NULL,
              created_at DATETIME NOT NULL,
              id BINARY(16) NOT NULL,
              INDEX idx_daily_goal_user_created_at (user_id, created_at),
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);

        // Content: what app:content:sync brings from backend/content.
        $this->addSql(<<<'SQL'
            CREATE TABLE exercise (
              name VARCHAR(60) NOT NULL,
              position INT NOT NULL,
              slug VARCHAR(80) NOT NULL,
              PRIMARY KEY (slug)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE content_page (
              position INT NOT NULL,
              reviewed TINYINT NOT NULL,
              updated_at DATETIME NOT NULL,
              type VARCHAR(16) NOT NULL,
              slug VARCHAR(80) NOT NULL,
              title VARCHAR(60) NOT NULL,
              description VARCHAR(155) NOT NULL,
              heading VARCHAR(160) NOT NULL,
              lead_text LONGTEXT NOT NULL,
              html MEDIUMTEXT NOT NULL,
              PRIMARY KEY (type, slug)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);

        // Analytics: the events of §19 and the players who turned them off (§22).
        $this->addSql(<<<'SQL'
            CREATE TABLE analytics_event (
              name VARCHAR(32) NOT NULL,
              mode VARCHAR(20) NOT NULL,
              outcome VARCHAR(4) DEFAULT NULL,
              error VARCHAR(40) DEFAULT NULL,
              user_id BINARY(16) DEFAULT NULL,
              occurred_at DATETIME NOT NULL,
              id BINARY(16) NOT NULL,
              INDEX idx_analytics_event_user_name_occurred_at (user_id, name, occurred_at),
              INDEX idx_analytics_event_name_occurred_at (name, occurred_at),
              INDEX idx_analytics_event_occurred_at (occurred_at),
              PRIMARY KEY (id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
        $this->addSql(<<<'SQL'
            CREATE TABLE analytics_objection (
              made_at DATETIME NOT NULL,
              user_id BINARY(16) NOT NULL,
              PRIMARY KEY (user_id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE user');
        $this->addSql('DROP TABLE user_identity');
        $this->addSql('DROP TABLE device');
        $this->addSql('DROP TABLE attempt');
        $this->addSql('DROP TABLE custom_exercise');
        $this->addSql('DROP TABLE workout_settings');
        $this->addSql('DROP TABLE goal');
        $this->addSql('DROP TABLE daily_goal');
        $this->addSql('DROP TABLE exercise');
        $this->addSql('DROP TABLE content_page');
        $this->addSql('DROP TABLE analytics_event');
        $this->addSql('DROP TABLE analytics_objection');
    }
}
