<?php

namespace App\Services;

use App\Enums\PromoType;
use App\Models\Dish;
use App\Models\PromoCode;
use Illuminate\Validation\ValidationException;

/**
 * Seule source de vérité pour les prix : le client envoie des ids et des quantités,
 * jamais des montants.
 */
class PricingService
{
    /**
     * @param  list<array{dish_id: int|string, qty: int|string, extras?: list<string>, removed?: list<string>}>  $items
     */
    public function quote(array $items, ?string $promoCode = null, bool $lockPromo = false): Quote
    {
        $dishes = Dish::with('category.extras')
            ->whereIn('id', collect($items)->pluck('dish_id')->map(fn ($id) => (int) $id)->unique())
            ->get()
            ->keyBy('id');

        $lines = [];
        $subtotal = 0;

        foreach (array_values($items) as $i => $item) {
            /** @var Dish|null $dish */
            $dish = $dishes->get((int) $item['dish_id']);
            if (! $dish || ! $dish->is_available) {
                throw ValidationException::withMessages([
                    "items.$i.dish_id" => 'Ce plat n’est pas disponible.',
                ]);
            }

            $codes = array_values(array_unique($item['extras'] ?? []));
            $extras = $dish->category->extras
                ->where('is_available', true)
                ->whereIn('code', $codes)
                ->values();
            if ($extras->count() !== count($codes)) {
                throw ValidationException::withMessages([
                    "items.$i.extras" => 'Un supplément demandé n’existe pas pour ce plat.',
                ]);
            }

            $removed = array_values(array_unique($item['removed'] ?? []));
            if (array_diff($removed, $dish->removable ?? [])) {
                throw ValidationException::withMessages([
                    "items.$i.removed" => 'Un ingrédient à retirer n’est pas modifiable pour ce plat.',
                ]);
            }

            $quantity = (int) $item['qty'];
            $unit = $dish->price + (int) $extras->sum('price');
            $lineTotal = $unit * $quantity;
            $subtotal += $lineTotal;

            $lines[] = [
                'dish' => $dish,
                'quantity' => $quantity,
                'extras' => $extras->map(fn ($e) => ['code' => $e->code, 'label' => $e->label, 'price' => $e->price])->all(),
                'removed' => $removed,
                'unit_price' => $unit,
                'line_total' => $lineTotal,
            ];
        }

        $promo = $promoCode ? $this->resolvePromo($promoCode, $lockPromo) : null;

        $discount = match ($promo?->type) {
            PromoType::Percent => intdiv($subtotal * (int) $promo->value + 50, 100),
            PromoType::Fixed => min((int) $promo->value, $subtotal),
            default => 0,
        };

        $freeShipping = $promo?->type === PromoType::Shipping
            || $subtotal >= config('xfoodie.free_delivery_from');
        $delivery = $lines === [] || $freeShipping ? 0 : (int) config('xfoodie.delivery_fee');

        return new Quote($lines, $subtotal, $discount, $delivery, $subtotal - $discount + $delivery, $promo);
    }

    public function resolvePromo(string $code, bool $lock = false): PromoCode
    {
        $query = PromoCode::where('code', PromoCode::normalize($code));
        if ($lock) {
            $query->lockForUpdate();
        }
        $promo = $query->first();

        if (! $promo || ! $promo->isUsable()) {
            throw ValidationException::withMessages(['promo' => 'Ce code n’est pas valide.']);
        }

        return $promo;
    }
}
