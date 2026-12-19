<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Order */
class OrderResource extends JsonResource
{
    /** Même forme que l'objet commande de src/common/orders.js (dates en ISO 8601). */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->reference,
            'status' => $this->status->value,
            'stage' => $this->status->stage(),
            'payment' => $this->payment_method->value,
            'paymentStatus' => $this->payment_status->value,
            'createdAt' => $this->created_at?->toIso8601String(),
            'confirmedAt' => $this->confirmed_at?->toIso8601String(),
            'paidAt' => $this->paid_at?->toIso8601String(),
            'deliveredAt' => $this->delivered_at?->toIso8601String(),
            'customer' => [
                'name' => $this->customer_name,
                'phone' => $this->customer_phone,
                'address' => $this->address,
                'city' => $this->city,
            ],
            'notes' => $this->notes ?? '',
            'promo' => $this->promo_code,
            'lines' => $this->items->map(fn ($i) => [
                'name' => $i->name,
                'qty' => $i->quantity,
                'options' => $i->optionsLabel(),
                'lineTotal' => Money::dt($i->line_total),
            ])->values(),
            'subtotal' => Money::dt($this->subtotal),
            'discount' => Money::dt($this->discount),
            'delivery' => Money::dt($this->delivery_fee),
            'total' => Money::dt($this->total),
        ];
    }
}
