<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Dish;
use App\Models\Extra;
use App\Models\PromoCode;
use Illuminate\Database\Seeder;

/** Charge le menu de démo (database/seeders/data/menu.json). Rejouable sans doublons. */
class MenuSeeder extends Seeder
{
    public function run(): void
    {
        $data = json_decode(file_get_contents(database_path('seeders/data/menu.json')), true, flags: JSON_THROW_ON_ERROR);

        $categories = [];
        foreach ($data['categories'] as $c) {
            $categories[$c['slug']] = Category::updateOrCreate(['slug' => $c['slug']], $c);
        }

        foreach ($data['extras'] as $slug => $extras) {
            foreach ($extras as $e) {
                Extra::updateOrCreate(
                    ['category_id' => $categories[$slug]->id, 'code' => $e['code']],
                    ['label' => $e['label'], 'price' => $e['price']],
                );
            }
        }

        foreach ($data['dishes'] as $d) {
            $slug = $d['category'];
            unset($d['category']);
            Dish::updateOrCreate(['id' => $d['id']], $d + ['category_id' => $categories[$slug]->id]);
        }

        foreach ($data['promos'] as $p) {
            PromoCode::updateOrCreate(['code' => $p['code']], $p);
        }
    }
}
