<?php

declare(strict_types=1);

namespace App\Analytics\Infrastructure\Doctrine;

use App\Analytics\Domain\Objection;
use App\Analytics\Domain\ObjectionRepository;
use App\Shared\Domain\UserId;
use App\Shared\Infrastructure\Doctrine\UserIdType;
use Doctrine\ORM\EntityManagerInterface;

final readonly class DoctrineObjectionRepository implements ObjectionRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function add(Objection $objection): void
    {
        $this->entityManager->persist($objection);
    }

    public function exists(UserId $user): bool
    {
        return null !== $this->entityManager->find(Objection::class, $user);
    }

    public function remove(UserId $user): void
    {
        $this->entityManager
            ->createQuery('DELETE FROM App\Analytics\Domain\Objection o WHERE o.user = :user')
            ->setParameter('user', $user, UserIdType::NAME)
            ->execute();
    }
}
