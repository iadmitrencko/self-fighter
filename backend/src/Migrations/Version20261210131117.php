<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210131117 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The goals of the players: repetitions of one exercise or of several together that the fights work toward (§24.13)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE goal (user_id BINARY(16) NOT NULL, exercises JSON NOT NULL, target INT NOT NULL, created_at DATETIME NOT NULL, id BINARY(16) NOT NULL, INDEX idx_goal_user_created_at (user_id, created_at), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE goal');
    }
}
