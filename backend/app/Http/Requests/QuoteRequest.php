<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class QuoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'promo' => ['nullable', 'string', 'max:40'],
            'items' => ['present', 'array', 'max:50'],
            'items.*.dish_id' => ['required', 'integer'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:20'],
            'items.*.extras' => ['sometimes', 'array', 'max:10'],
            'items.*.extras.*' => ['string', 'max:40'],
            'items.*.removed' => ['sometimes', 'array', 'max:10'],
            'items.*.removed.*' => ['string', 'max:100'],
        ];
    }
}
