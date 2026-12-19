<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountAndAdminTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(MenuSeeder::class);
    }

    public function test_favorites_add_remove_and_sync(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->putJson('/api/favorites/3')->assertOk()->assertJsonPath('data', [3]);
        $this->putJson('/api/favorites/3')->assertOk()->assertJsonPath('data', [3]); // idempotent
        $this->postJson('/api/favorites/sync', ['ids' => [1, 3, 999]])->assertOk()->assertJsonCount(2, 'data');
        $this->deleteJson('/api/favorites/3')->assertOk()->assertJsonPath('data', [1]);
    }

    public function test_newsletter_is_idempotent(): void
    {
        $this->postJson('/api/newsletter', ['email' => 'a@b.tn'])->assertCreated();
        $this->postJson('/api/newsletter', ['email' => 'A@B.tn'])->assertCreated();
        $this->assertDatabaseCount('newsletter_subscribers', 1);
        $this->postJson('/api/newsletter', ['email' => 'nope'])->assertUnprocessable();
    }

    public function test_admin_area_is_forbidden_to_regular_users(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/orders')->assertForbidden();
    }

    public function test_admin_moves_an_order_through_its_statuses(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $ref = $this->postJson('/api/orders', [
            'name' => 'A', 'phone' => '22123456', 'address' => 'x', 'city' => 'Tunis', 'payment' => 'cash',
            'items' => [['dish_id' => 1, 'qty' => 1]],
        ])->json('data.id');

        $admin = User::factory()->create(['is_admin' => true]);
        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/orders?status=confirmed')->assertOk()->assertJsonCount(1, 'data');

        $this->patchJson("/api/admin/orders/$ref/status", ['status' => 'delivered'])->assertUnprocessable(); // saut interdit
        $this->patchJson("/api/admin/orders/$ref/status", ['status' => 'preparing'])->assertOk()->assertJsonPath('data.stage', 1);
        $this->patchJson("/api/admin/orders/$ref/status", ['status' => 'on_the_way'])->assertOk();
        $this->patchJson("/api/admin/orders/$ref/status", ['status' => 'delivered'])->assertOk()->assertJsonPath('data.stage', 3);
        $this->patchJson("/api/admin/orders/$ref/status", ['status' => 'cancelled'])->assertUnprocessable();
    }

    public function test_admin_can_manage_dishes(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));

        $id = $this->postJson('/api/admin/dishes', [
            'category' => 'boissons', 'name' => 'Jus d’orange', 'desc' => 'Pressé minute.', 'price' => 6.5,
            'ingredients' => ['Oranges'],
        ])->assertCreated()->assertJsonPath('data.price', 6.5)->json('data.id');

        $this->patchJson("/api/admin/dishes/$id", ['price' => 7, 'available' => false])->assertOk();
        $this->getJson("/api/dishes/$id")->assertNotFound(); // masqué du menu public

        $this->deleteJson("/api/admin/dishes/$id")->assertNoContent();
    }
}
