<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OrderService
{
    public function __construct(private PricingService $pricing) {}

    /**
     * @param  array{name: string, phone: string, address: string, city: string, notes?: ?string, payment: string, promo?: ?string, items: array}  $data
     */
    public function create(array $data, User $user): Order
    {
        return DB::transaction(function () use ($data, $user) {
            $quote = $this->pricing->quote($data['items'], $data['promo'] ?? null, lockPromo: true);
            // (plus de variable $isCard : toutes les commandes sont payées en espèces)

            $order = Order::create([
                'reference' => Order::generateReference(),
                'user_id' => $user->id,
                'status' => OrderStatus::Confirmed, // la commande est confirmée tout de suite (pas d'attente de paiement en ligne)
                'payment_method' => PaymentMethod::Cash, // mode de paiement toujours "espèces"
                'payment_status' => PaymentStatus::CashOnDelivery, // le client paie le livreur à la livraison
                'customer_name' => $data['name'],
                'customer_phone' => $data['phone'],
                'address' => $data['address'],
                'city' => $data['city'],
                'notes' => $data['notes'] ?? null,
                'promo_code' => $quote->promo?->code,
                'subtotal' => $quote->subtotal,
                'discount' => $quote->discount,
                'delivery_fee' => $quote->delivery,
                'total' => $quote->total,
                'confirmed_at' => now(), // date de confirmation = maintenant
            ]);

            foreach ($quote->lines as $line) {
                $order->items()->create([
                    'dish_id' => $line['dish']->id,
                    'name' => $line['dish']->name,
                    'unit_price' => $line['unit_price'],
                    'quantity' => $line['quantity'],
                    'extras' => $line['extras'],
                    'removed' => $line['removed'],
                    'line_total' => $line['line_total'],
                ]);
            }

            $quote->promo?->increment('used_count');

            return $order->load('items');
        });
    }

    // (Méthode switchToCash supprimée : elle servait seulement aux commandes payées par carte)

    /** Changement de statut par l'équipe (cuisine, livreur). */
    public function transition(Order $order, OrderStatus $to): Order
    {
        $order->update(array_filter([
            'status' => $to,
            'delivered_at' => $to === OrderStatus::Delivered ? now() : null,
            'cancelled_at' => $to === OrderStatus::Cancelled ? now() : null,
        ]));

        return $order;
    }
}
