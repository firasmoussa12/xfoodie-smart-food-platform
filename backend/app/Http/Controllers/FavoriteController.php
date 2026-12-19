<?php

namespace App\Http\Controllers;

use App\Models\Dish;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    /** GET /api/favorites → { data: [1, 4, 8] } */
    public function index(Request $request): JsonResponse
    {
        return $this->ids($request);
    }

    /** PUT /api/favorites/{dish} (idempotent) */
    public function store(Request $request, Dish $dish): JsonResponse
    {
        $request->user()->favorites()->syncWithoutDetaching([$dish->id]);

        return $this->ids($request);
    }

    /** DELETE /api/favorites/{dish} */
    public function destroy(Request $request, Dish $dish): JsonResponse
    {
        $request->user()->favorites()->detach($dish->id);

        return $this->ids($request);
    }

    /** POST /api/favorites/sync {ids: [...]} : fusionne les favoris du localStorage à la connexion */
    public function sync(Request $request): JsonResponse
    {
        $data = $request->validate(['ids' => ['present', 'array', 'max:200'], 'ids.*' => ['integer']]);
        $valid = Dish::whereIn('id', $data['ids'])->pluck('id')->all();
        $request->user()->favorites()->syncWithoutDetaching($valid);

        return $this->ids($request);
    }

    private function ids(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $request->user()->favorites()->pluck('dishes.id')->values(),
        ]);
    }
}
