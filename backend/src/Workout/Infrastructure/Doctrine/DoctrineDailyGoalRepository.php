<?php

declare(strict_types=1);

namespace App\Workout\Infrastructure\Doctrine;

use App\Shared\Domain\UserId;
use App\Shared\Infrastructure\Doctrine\UserIdType;
use App\Workout\Domain\DailyGoal;
use App\Workout\Domain\DailyGoalId;
use App\Workout\Domain\DailyGoalRepository;
use Doctrine\ORM\EntityManagerInterface;

final readonly class DoctrineDailyGoalRepository implements DailyGoalRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function add(DailyGoal $goal): void
    {
        $this->entityManager->persist($goal);
    }

    public function find(DailyGoalId $id): ?DailyGoal
    {
        return $this->entityManager->find(DailyGoal::class, $id);
    }

    public function findAllOf(UserId $owner): array
    {
        return $this->entityManager->getRepository(DailyGoal::class)->findBy(['owner' => $owner], ['createdAt' => 'ASC', 'id' => 'ASC']);
    }

    public function remove(DailyGoal $goal): void
    {
        $this->entityManager->remove($goal);
    }

    public function removeAllOf(UserId $owner): void
    {
        $this->entityManager
            ->createQuery('DELETE FROM App\Workout\Domain\DailyGoal g WHERE g.owner = :owner')
            ->setParameter('owner', $owner, UserIdType::NAME)
            ->execute();
    }
}
