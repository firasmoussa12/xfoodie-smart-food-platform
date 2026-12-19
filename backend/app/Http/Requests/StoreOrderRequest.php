<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    /** Jamais d'achat sans compte (la route est déjà derrière auth:sanctum). */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->phone)) {
            $this->merge(['phone' => preg_replace('/\s+/', '', $this->phone)]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            // Numéro tunisien : 8 chiffres, avec ou sans +216 / 00216
            'phone' => ['required', 'string', 'regex:/^(?:\+216|00216)?[2-9]\d{7}$/'],
            'address' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'payment' => ['required', Rule::in(['cash'])], // seul le paiement en espèces est accepté ("card" est refusé)
            'promo' => ['nullable', 'string', 'max:40'],

            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.dish_id' => ['required', 'integer'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:20'],
            'items.*.extras' => ['sometimes', 'array', 'max:10'],
            'items.*.extras.*' => ['string', 'max:40'],
            'items.*.removed' => ['sometimes', 'array', 'max:10'],
            'items.*.removed.*' => ['string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'Numéro tunisien invalide (8 chiffres).',
            'items.required' => 'Ton panier est vide.',
        ];
    }

    /** Numéro normalisé : +216XXXXXXXX */
    public function validatedOrder(): array
    {
        $data = $this->validated();
        $data['phone'] = '+216'.substr($data['phone'], -8);

        return $data;
    }
}
