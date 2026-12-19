<?php

namespace App\Enums;

enum OrderStatus: string
{
    case PendingPayment = 'pending_payment';
    case Confirmed = 'confirmed';
    case Preparing = 'preparing';
    case OnTheWay = 'on_the_way';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    /** Étape de suivi affichée par le frontend (0 = reçue … 3 = livrée). */
    public function stage(): int
    {
        return match ($this) {
            self::PendingPayment => -1,
            self::Confirmed => 0,
            self::Preparing => 1,
            self::OnTheWay => 2,
            self::Delivered => 3,
            self::Cancelled => -2,
        };
    }

    /** @return list<self> */
    public function next(): array
    {
        return match ($this) {
            self::PendingPayment => [self::Cancelled],
            self::Confirmed => [self::Preparing, self::Cancelled],
            self::Preparing => [self::OnTheWay, self::Cancelled],
            self::OnTheWay => [self::Delivered, self::Cancelled],
            self::Delivered, self::Cancelled => [],
        };
    }

    public function canTransitionTo(self $to): bool
    {
        return in_array($to, $this->next(), true);
    }
}
