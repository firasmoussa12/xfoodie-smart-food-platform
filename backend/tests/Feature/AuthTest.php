<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_returns_token_and_user(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Sarra', 'email' => 'Sarra@Example.com', 'password' => 'secret123', 'confirm' => 'secret123',
        ])->assertCreated()->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token'])
            ->assertJsonPath('user.email', 'sarra@example.com');
    }

    public function test_register_rejects_short_password_and_duplicates(): void
    {
        User::factory()->create(['email' => 'a@b.tn']);
        $this->postJson('/api/auth/register', ['name' => 'Xavier', 'email' => 'a@b.tn', 'password' => 'secret123', 'confirm' => 'secret123'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/api/auth/register', ['name' => 'Xavier', 'email' => 'c@d.tn', 'password' => 'short', 'confirm' => 'short'])
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->postJson('/api/auth/register', ['name' => 'Xavier', 'email' => 'c@d.tn', 'password' => 'onlyletters', 'confirm' => 'onlyletters'])
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->postJson('/api/auth/register', ['name' => 'Xavier', 'email' => 'c@d.tn', 'password' => 'secret123', 'confirm' => 'other123'])
            ->assertUnprocessable()->assertJsonValidationErrors('confirm');
    }

    public function test_login_me_and_logout(): void
    {
        User::factory()->create(['email' => 'a@b.tn', 'password' => 'secret123']);

        $this->postJson('/api/auth/login', ['email' => 'a@b.tn', 'password' => 'wrong'])->assertUnprocessable();

        $token = $this->postJson('/api/auth/login', ['email' => 'a@b.tn', 'password' => 'secret123'])
            ->assertOk()->json('token');

        $this->getJson('/api/auth/me', ['Authorization' => "Bearer $token"])->assertOk()->assertJsonPath('data.email', 'a@b.tn');
        $this->postJson('/api/auth/logout', [], ['Authorization' => "Bearer $token"])->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_password_is_hashed_and_never_returned(): void
    {
        $res = $this->postJson('/api/auth/register', [
            'name' => 'Sarra', 'email' => 's@x.tn', 'password' => 'secret123', 'confirm' => 'secret123',
        ])->assertCreated();

        $this->assertArrayNotHasKey('password', $res->json('user'));
        $this->assertNotSame('secret123', User::where('email', 's@x.tn')->value('password'));
    }

    public function test_guests_cannot_buy(): void
    {
        $this->postJson('/api/orders', [
            'name' => 'Invité', 'phone' => '22123456', 'address' => 'x', 'city' => 'Tunis', 'payment' => 'cash',
            'items' => [['dish_id' => 1, 'qty' => 1]],
        ])->assertUnauthorized();
        $this->getJson('/api/orders/XFABCDEF')->assertUnauthorized();
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_protected_routes_require_a_token(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/favorites')->assertUnauthorized();
        $this->getJson('/api/admin/orders')->assertUnauthorized();
    }
}
