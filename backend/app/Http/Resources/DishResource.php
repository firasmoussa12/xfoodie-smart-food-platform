<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Dish */
class DishResource extends JsonResource
{
    /** Même forme que les objets de src/data/menu.js du frontend. */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'desc' => $this->description,
            'price' => Money::dt($this->price),
            'category' => $this->category->slug,
            'img' => $this->image_url,
            'rating' => $this->rating,
            'time' => $this->prep_time,
            'emoji' => $this->emoji,
            'popular' => $this->is_popular,
            'available' => $this->is_available,
            'ingredients' => $this->ingredients,
            'removable' => $this->removable,
            'allergens' => $this->allergens,
            'extras' => $this->category->extras
                ->where('is_available', true)
                ->map(fn ($e) => ['id' => $e->code, 'label' => $e->label, 'price' => Money::dt($e->price)])
                ->values(),
        ];
    }
}
