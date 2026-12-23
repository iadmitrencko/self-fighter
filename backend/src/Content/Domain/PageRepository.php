<?php

declare(strict_types=1);

namespace App\Content\Domain;

interface PageRepository
{
    /**
     * @param list<Page> $pages
     */
    public function replaceAll(array $pages): void;

    public function find(string $slug): ?Page;
}
