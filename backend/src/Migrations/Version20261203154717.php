<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203154717 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The analytics count every player until the player turns them off (§22): the players who did';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE analytics_objection (made_at DATETIME NOT NULL, user_id BINARY(16) NOT NULL, PRIMARY KEY (user_id)) DEFAULT CHARACTER SET utf8mb4');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE analytics_objection');
    }
}
