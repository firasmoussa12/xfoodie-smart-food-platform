<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AllergenDetectionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * Suggestions d'allergènes par le modèle ML. Rien n'est enregistré ici : l'admin vérifie,
 * coche ou décoche, puis enregistre le plat via PATCH/POST /admin/dishes (champ `allergens`).
 */
class AllergenController extends Controller
{
    public function detect(Request $request, AllergenDetectionService $service): JsonResponse
    {
        // Mêmes règles que le champ `ingredients` des plats (Admin\DishController)
        $data = $request->validate([
            'ingredients' => ['required', 'array', 'min:1', 'max:50'],
            'ingredients.*' => ['required', 'string', 'max:100'],
        ]);

        try {
            return response()->json(['data' => $service->detect($data['ingredients'])]);
        } catch (RuntimeException) {
            return response()->json([
                'message' => 'La détection automatique des allergènes est indisponible pour le moment. '
                    .'Renseigne les allergènes manuellement.',
            ], 503);
        }
    }
}
