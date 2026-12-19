<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\DishResource;
use App\Http\Resources\Money;
use App\Models\Category;
use App\Models\Dish;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class DishController extends Controller
{
    public function index()
    {
        return DishResource::collection(Dish::with('category.extras')->orderBy('id')->get());
    }

    public function store(Request $request)
    {
        $dish = Dish::create($this->payload($request, creating: true));

        return (new DishResource($dish->load('category.extras')))->response()->setStatusCode(201);
    }

    public function update(Request $request, Dish $dish): DishResource
    {
        $dish->update($this->payload($request, creating: false));

        return new DishResource($dish->load('category.extras'));
    }

    public function destroy(Dish $dish): Response
    {
        $dish->delete(); // les anciennes commandes gardent leur instantané (dish_id → null)

        return response()->noContent();
    }

    /** Accepte la même forme que l'API publique (price en DT, desc, time, popular…). */
    private function payload(Request $request, bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';
        $data = $request->validate([
            'category' => [$req, 'string', 'exists:categories,slug'],
            'name' => [$req, 'string', 'max:255'],
            'desc' => [$req, 'string', 'max:1000'],
            'price' => [$req, 'numeric', 'min:0', 'max:10000'],
            'img' => ['nullable', 'url', 'max:500'],
            'rating' => ['sometimes', 'numeric', 'between:0,5'],
            'time' => ['sometimes', 'integer', 'min:1', 'max:240'],
            'emoji' => ['nullable', 'string', 'max:16'],
            'popular' => ['sometimes', 'boolean'],
            'available' => ['sometimes', 'boolean'],
            'ingredients' => [$req, 'array'],
            'ingredients.*' => ['string', 'max:100'],
            'removable' => ['sometimes', 'array'],
            'removable.*' => ['string', 'max:100'],
            'allergens' => ['sometimes', 'array'],
            'allergens.*' => ['string', 'max:50'],
        ]);

        $map = [
            'name' => 'name', 'desc' => 'description', 'img' => 'image_url', 'rating' => 'rating',
            'time' => 'prep_time', 'emoji' => 'emoji', 'popular' => 'is_popular', 'available' => 'is_available',
            'ingredients' => 'ingredients', 'removable' => 'removable', 'allergens' => 'allergens',
        ];

        $out = [];
        foreach ($map as $from => $to) {
            if (array_key_exists($from, $data)) {
                $out[$to] = $data[$from];
            }
        }
        if (isset($data['price'])) {
            $out['price'] = Money::millimes($data['price']);
        }
        if (isset($data['category'])) {
            $out['category_id'] = Category::where('slug', $data['category'])->value('id');
        }
        if ($creating) {
            $out += ['removable' => [], 'allergens' => []];
        }

        return $out;
    }
}
