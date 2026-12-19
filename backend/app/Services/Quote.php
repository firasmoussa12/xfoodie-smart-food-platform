<?php

namespace App\Services;

use App\Models\PromoCode;

/** Résultat d'un calcul de panier (tous les montants en millimes). */
final class Quote
{
    /**
     * @param  list<array{dish: \App\Models\Dish, quantity: int, extras: list<array{code: string, label: string, price: int}>, removed: list<string>, unit_price: int, line_total: int}>  $lines
     */
    public function __construct(
        public readonly array $lines,
        public readonly int $subtotal,
        public readonly int $discount,
        public readonly int $delivery,
        public readonly int $total,
        public readonly ?PromoCode $promo,
    ) {}
}
