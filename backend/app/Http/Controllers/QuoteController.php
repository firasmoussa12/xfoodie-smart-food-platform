<?php

namespace App\Http\Controllers;

use App\Http\Requests\QuoteRequest;
use App\Http\Resources\Money;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuoteController extends Controller
{
    public function __construct(private PricingService $pricing) {}

    /** POST /api/quote : totaux calculés par le serveur pour un panier. */
    public function quote(QuoteRequest $request): JsonResponse
    {
        $data = $request->validated();
        $quote = $this->pricing->quote($data['items'], $data['promo'] ?? null);

        return response()->json(['data' => [
            'lines' => collect($quote->lines)->map(fn ($l) => [
                'dish_id' => $l['dish']->id,
                'name' => $l['dish']->name,
                'qty' => $l['quantity'],
                'unitPrice' => Money::dt($l['unit_price']),
                'lineTotal' => Money::dt($l['line_total']),
            ])->values(),
            'subtotal' => Money::dt($quote->subtotal),
            'discount' => Money::dt($quote->discount),
            'delivery' => Money::dt($quote->delivery),
            'total' => Money::dt($quote->total),
            'promo' => $quote->promo?->code,
        ]]);
    }

    /** POST /api/promo-codes/validate {code} */
    public function promo(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:40']]);
        $promo = $this->pricing->resolvePromo($data['code']);

        return response()->json(['data' => [
            'code' => $promo->code,
            'type' => $promo->type->value,
            'value' => $promo->value,
            'label' => $promo->label,
        ]]);
    }
}
