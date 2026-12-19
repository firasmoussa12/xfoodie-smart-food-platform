<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MenuTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\MenuSeeder::class);
    }

    public function test_lists_categories_and_dishes_in_frontend_shape(): void
    {
        $this->getJson('/api/categories')->assertOk()->assertJsonCount(6, 'data')
            ->assertJsonPath('data.0.id', 'burgers');

        $this->getJson('/api/dishes')->assertOk()->assertJsonCount(15, 'data')
            ->assertJsonPath('data.0.name', 'Smash Double Cheese')
            ->assertJsonPath('data.0.price', 17.5)
            ->assertJsonPath('data.0.category', 'burgers')
            ->assertJsonPath('data.0.extras.0.id', 'cheese');
    }

    public function test_filters_by_category_and_search(): void
    {
        $this->getJson('/api/dishes?category=pizzas')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/dishes?search=carbonara')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/dishes?popular=1')->assertOk()->assertJsonCount(5, 'data');
    }

    public function test_shows_one_dish_and_404s_unknown(): void
    {
        $this->getJson('/api/dishes/3')->assertOk()->assertJsonPath('data.name', 'Margherita Fior di Latte');
        $this->getJson('/api/dishes/999')->assertNotFound();
    }

    public function test_settings_expose_delivery_rules_in_dinars(): void
    {
        $this->getJson('/api/settings')->assertOk()
            ->assertJsonPath('data.deliveryFee', 4)
            ->assertJsonPath('data.freeDeliveryFrom', 60);
    }

    public function test_browsing_the_menu_does_not_use_up_the_checkout_rate_limit(): void
    {
        config(['cache.default' => 'array']);
        for ($i = 0; $i < 70; $i++) {
            $this->getJson('/api/dishes')->assertOk();
        }

        $this->postJson('/api/quote', ['items' => [['dish_id' => 1, 'qty' => 1]]])->assertOk();
    }
}
