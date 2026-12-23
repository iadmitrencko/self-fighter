<?php

declare(strict_types=1);

namespace App\Content\Infrastructure\Doctrine;

use App\Content\Domain\Page;
use App\Content\Domain\PageRepository;
use Doctrine\ORM\EntityManagerInterface;

final readonly class DoctrinePageRepository implements PageRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function replaceAll(array $pages): void
    {
        $this->entityManager->createQuery('DELETE FROM App\Content\Domain\Page p')->execute();

        foreach ($pages as $page) {
            $this->entityManager->persist($page);
        }
    }

    public function find(string $slug): ?Page
    {
        return $this->entityManager->find(Page::class, $slug);
    }
}
