<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(MenuSeeder::class);
    }

    private function asAdmin(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));
    }

    public function test_new_admin_endpoints_are_forbidden_to_regular_users(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/stats')->assertForbidden();
        $this->getJson('/api/admin/subscribers')->assertForbidden();
    }

    public function test_stats_count_confirmed_orders(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/orders', [
            'name' => 'A', 'phone' => '22123456', 'address' => 'x', 'city' => 'Tunis', 'payment' => 'cash',
            'items' => [['dish_id' => 1, 'qty' => 2]],
        ])->assertCreated();

        $this->asAdmin();
        $this->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('data.today.orders', 1)
            ->assertJsonPath('data.toProcess', 1)
            ->assertJsonPath('data.topDishes.0.qty', 2)
            ->assertJsonCount(7, 'data.last7Days');
    }

    // Les codes promo ne sont plus gérés par l'admin : la route n'existe plus (404)
    public function test_promo_codes_admin_is_removed(): void
    {
        $this->asAdmin(); // on se connecte en admin
        $this->getJson('/api/admin/promo-codes')->assertNotFound(); // la route a été supprimée
    }

    public function test_subscribers_listing(): void
    {
        $this->postJson('/api/newsletter', ['email' => 'a@b.tn'])->assertCreated();
        $this->asAdmin();
        $this->getJson('/api/admin/subscribers')->assertOk()->assertJsonCount(1, 'data');
    }
}
