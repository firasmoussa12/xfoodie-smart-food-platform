<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * Client du microservice Python de détection d'allergènes (ml-service/).
 * Le navigateur ne parle jamais au microservice : seul Laravel connaît la clé API.
 */
class AllergenDetectionService
{
    /** Les 14 allergènes de l'Annexe II (UE 1169/2011), libellés identiques à ceux des plats. */
    public const LABELS = [
        'Gluten', 'Crustacés', 'Œuf', 'Poisson', 'Arachides', 'Soja', 'Lait',
        'Fruits à coque', 'Céleri', 'Moutarde', 'Sésame', 'Sulfites', 'Lupin', 'Mollusques',
    ];

    /**
     * @param  list<string>  $ingredients
     *
     * @throws RuntimeException si le service est mal configuré, injoignable ou répond une erreur
     */
    public function detect(array $ingredients): array
    {
        $config = config('services.allergen_ai');
        if (blank($config['key'])) {
            throw new RuntimeException('ALLERGEN_AI_KEY non configurée.');
        }

        try {
            $response = Http::baseUrl($config['url'])
                ->withHeaders(['X-API-Key' => $config['key']])
                ->acceptJson()
                ->timeout($config['timeout'])
                ->post('/predict', ['ingredients' => array_values($ingredients)]);
        } catch (ConnectionException $e) {
            Log::warning('Allergen AI injoignable', ['error' => $e->getMessage()]);
            throw new RuntimeException('Service injoignable.', previous: $e);
        }

        if (! $response->successful() || ! is_array($response->json('suggested'))) {
            Log::warning('Allergen AI : réponse invalide', ['status' => $response->status()]);
            throw new RuntimeException('Réponse invalide du service.');
        }

        return $this->sanitize($response->json());
    }

    /** Ne renvoie au navigateur que des champs connus et des libellés de la liste officielle. */
    private function sanitize(array $body): array
    {
        $group = fn ($items) => collect($items)
            ->filter(fn ($a) => in_array($a['label'] ?? null, self::LABELS, true))
            ->map(fn ($a) => [
                'label' => $a['label'],
                'confidence' => round((float) ($a['confidence'] ?? 0), 3),
                'ingredients' => array_values(array_map('strval', (array) ($a['ingredients'] ?? []))),
            ])
            ->values()
            ->all();

        return [
            'model_version' => (string) ($body['model_version'] ?? ''),
            'suggested' => $group($body['suggested'] ?? []),
            'possible' => $group($body['possible'] ?? []),
            'ingredients' => collect($body['ingredients'] ?? [])->map(fn ($i) => [
                'text' => (string) ($i['text'] ?? ''),
                'status' => in_array($i['status'] ?? null, ['known', 'unknown', 'vague'], true) ? $i['status'] : 'unknown',
                'nearest' => isset($i['nearest']) ? (string) $i['nearest'] : null,
            ])->values()->all(),
            'unknown_ingredients' => array_values(array_map('strval', (array) ($body['unknown_ingredients'] ?? []))),
            'disclaimer' => (string) ($body['disclaimer'] ?? ''),
        ];
    }
}
