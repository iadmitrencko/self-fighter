<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261223175503 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The analytics count every player who signed in: the settings no longer turn them off (§22)';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('DROP TABLE analytics_objection');
    }

    public function down(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE analytics_objection (
              made_at DATETIME NOT NULL,
              user_id BINARY(16) NOT NULL,
              PRIMARY KEY (user_id)
            ) DEFAULT CHARACTER SET utf8mb4
        SQL);
    }
}
