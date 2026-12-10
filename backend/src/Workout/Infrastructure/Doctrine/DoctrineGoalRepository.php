<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\Doctrine;

use App\Shared\Domain\UserId;
use App\Shared\Infrastructure\Doctrine\UserIdType;
use App\Workout\Domain\Goal;
use App\Workout\Domain\GoalId;
use App\Workout\Domain\GoalRepository;
use Doctrine\ORM\EntityManagerInterface;

final readonly class DoctrineGoalRepository implements GoalRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function add(Goal $goal): void
    {
        $this->entityManager->persist($goal);
    }

    public function find(GoalId $id): ?Goal
    {
        return $this->entityManager->find(Goal::class, $id);
    }

    public function findAllOf(UserId $owner): array
    {
        return $this->entityManager->getRepository(Goal::class)->findBy(['owner' => $owner], ['createdAt' => 'ASC', 'id' => 'ASC']);
    }

    public function remove(Goal $goal): void
    {
        $this->entityManager->remove($goal);
    }

    public function removeAllOf(UserId $owner): void
    {
        $this->entityManager
            ->createQuery('DELETE FROM App\Workout\Domain\Goal g WHERE g.owner = :owner')
            ->setParameter('owner', $owner, UserIdType::NAME)
            ->execute();
    }
}
