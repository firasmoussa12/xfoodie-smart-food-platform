<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AllergenDetectionTest extends TestCase
{
    use RefreshDatabase;

    private const KEY = 'test-allergen-key-0123456789abcdef0123456789';

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.allergen_ai.url' => 'http://ml.test',
            'services.allergen_ai.key' => self::KEY,
        ]);
    }

    private function fakeService(): void
    {
        Http::fake(['ml.test/predict' => Http::response([
            'model_version' => 'test',
            'suggested' => [
                ['label' => 'Lait', 'confidence' => 0.99, 'ingredients' => ['Mozzarella']],
                ['label' => 'Inventé', 'confidence' => 0.9, 'ingredients' => ['x']], // hors liste : filtré
            ],
            'possible' => [['label' => 'Moutarde', 'confidence' => 0.4, 'ingredients' => ['Sauce maison']]],
            'ingredients' => [
                ['text' => 'Mozzarella', 'status' => 'known', 'nearest' => 'mozzarella', 'similarity' => 1],
                ['text' => 'Sauce maison', 'status' => 'vague', 'nearest' => 'sauce césar', 'similarity' => 0.6],
            ],
            'unknown_ingredients' => ['Sauce maison'],
            'disclaimer' => 'Ne garantit jamais l’absence d’allergènes.',
        ])]);
    }

    private function actingAsAdmin(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));
    }

    public function test_admin_gets_suggestions_without_saving_anything(): void
    {
        $this->fakeService();
        $this->actingAsAdmin();

        $this->postJson('/api/admin/allergens/detect', ['ingredients' => ['Mozzarella', 'Sauce maison']])
            ->assertOk()
            ->assertJsonPath('data.suggested.0.label', 'Lait')
            ->assertJsonCount(1, 'data.suggested')
            ->assertJsonPath('data.possible.0.label', 'Moutarde')
            ->assertJsonPath('data.unknown_ingredients', ['Sauce maison'])
            ->assertJsonPath('data.ingredients.1.status', 'vague');

        Http::assertSent(fn (Request $r) => $r->url() === 'http://ml.test/predict'
            && $r->hasHeader('X-API-Key', self::KEY)
            && $r['ingredients'] === ['Mozzarella', 'Sauce maison']);
        $this->assertDatabaseCount('dishes', 0);
    }

    public function test_guests_and_customers_cannot_use_the_detector(): void
    {
        Http::fake();
        $this->postJson('/api/admin/allergens/detect', ['ingredients' => ['Lait']])->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/admin/allergens/detect', ['ingredients' => ['Lait']])->assertForbidden();
        Http::assertNothingSent();
    }

    public function test_ingredients_are_validated(): void
    {
        Http::fake();
        $this->actingAsAdmin();

        $this->postJson('/api/admin/allergens/detect', ['ingredients' => []])->assertUnprocessable();
        $this->postJson('/api/admin/allergens/detect', ['ingredients' => [str_repeat('a', 101)]])->assertUnprocessable();
        $this->postJson('/api/admin/allergens/detect', ['ingredients' => array_fill(0, 51, 'sel')])->assertUnprocessable();
        Http::assertNothingSent();
    }

    public function test_service_down_returns_503(): void
    {
        Http::fake(fn () => throw new ConnectionException('refused'));
        $this->actingAsAdmin();

        $this->postJson('/api/admin/allergens/detect', ['ingredients' => ['Lait']])
            ->assertStatus(503)
            ->assertJsonPath('message', fn ($m) => str_contains($m, 'manuellement'));
    }

    public function test_service_error_or_missing_key_returns_503(): void
    {
        Http::fake(['ml.test/*' => Http::response(['detail' => 'Clé API invalide.'], 401)]);
        $this->actingAsAdmin();
        $this->postJson('/api/admin/allergens/detect', ['ingredients' => ['Lait']])->assertStatus(503);

        config(['services.allergen_ai.key' => null]);
        $this->postJson('/api/admin/allergens/detect', ['ingredients' => ['Lait']])->assertStatus(503);
    }
}
