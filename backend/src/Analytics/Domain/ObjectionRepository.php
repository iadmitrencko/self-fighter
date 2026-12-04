<?php

declare(strict_types=1);

namespace App\Analytics\Domain;

use App\Shared\Domain\UserId;

interface ObjectionRepository
{
    public function add(Objection $objection): void;

    public function exists(UserId $user): bool;

    public function remove(UserId $user): void;
}
