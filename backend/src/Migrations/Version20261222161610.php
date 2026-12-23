<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * The guides of the site are gone (§21.2), so every page is a page about the service: it needs
 * neither a type nor a place among the pages of its type.
 */
final class Version20261222161610 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The pages of the site known by their slug alone, without a type and a position';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE content_page DROP position, DROP type, DROP PRIMARY KEY, ADD PRIMARY KEY (slug)');
    }

    public function down(Schema $schema): void
    {
        // Every page is a page about the service; app:content:sync puts back their positions.
        $this->addSql("ALTER TABLE content_page ADD position INT DEFAULT 1 NOT NULL, ADD type VARCHAR(16) DEFAULT 'service' NOT NULL, DROP PRIMARY KEY, ADD PRIMARY KEY (type, slug)");
        $this->addSql('ALTER TABLE content_page ALTER position DROP DEFAULT, ALTER type DROP DEFAULT');
    }
}
