<?php

namespace App\Http\Controllers;

use App\Http\Resources\CategoryResource;
use App\Http\Resources\DishResource;
use App\Http\Resources\Money;
use App\Models\Category;
use App\Models\Dish;
use Illuminate\Http\Request;

class MenuController extends Controller
{
    /** GET /api/settings : règles de livraison (en DT), pour l'affichage côté React. */
    public function settings()
    {
        return response()->json(['data' => [
            'deliveryFee' => Money::dt((int) config('xfoodie.delivery_fee')),
            'freeDeliveryFrom' => Money::dt((int) config('xfoodie.free_delivery_from')),
        ]]);
    }

    public function categories()
    {
        return CategoryResource::collection(Category::orderBy('position')->get());
    }

    /** GET /api/dishes?category=burgers&search=cheese&popular=1 */
    public function index(Request $request)
    {
        $request->validate([
            'category' => ['sometimes', 'string', 'max:50'],
            'search' => ['sometimes', 'string', 'max:100'],
            'popular' => ['sometimes', 'boolean'],
        ]);

        $dishes = Dish::with('category.extras')
            ->where('is_available', true)
            ->when($request->query('category'), fn ($q, $slug) => $q->whereHas('category', fn ($c) => $c->where('slug', $slug)))
            ->when($request->query('search'), function ($q, $term) {
                $like = '%'.addcslashes($term, '%_\\').'%';
                $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('description', 'like', $like));
            })
            ->when($request->boolean('popular'), fn ($q) => $q->where('is_popular', true))
            ->orderBy('id')
            ->get();

        return DishResource::collection($dishes);
    }

    public function show(Dish $dish)
    {
        abort_unless($dish->is_available, 404);

        return new DishResource($dish->load('category.extras'));
    }
}
