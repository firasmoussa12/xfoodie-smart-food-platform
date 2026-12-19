<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Un client ne voit et ne paie que ses propres commandes.
 * On répond 404 (et non 403) pour ne pas révéler qu'une référence existe.
 */
class OrderPolicy
{
    public function view(User $user, Order $order): Response
    {
        return $this->owns($user, $order) || $user->is_admin
            ? Response::allow()
            : Response::denyAsNotFound('Commande introuvable.');
    }

    // (Règle "pay" supprimée : elle protégeait uniquement le paiement par carte)

    private function owns(User $user, Order $order): bool
    {
        return $order->user_id !== null && $order->user_id === $user->id;
    }
}
