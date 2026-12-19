<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Database\Seeders\MenuSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(MenuSeeder::class);
        $this->customer = User::factory()->create();
        Sanctum::actingAs($this->customer);
    }

    private function payload(array $override = []): array
    {
        return array_merge([
            'name' => 'Karim M.', 'phone' => '22 123 456', 'address' => '12 rue de Marseille', 'city' => 'Tunis',
            'payment' => 'cash',
            'items' => [['dish_id' => 1, 'qty' => 1, 'extras' => [], 'removed' => []]],
        ], $override);
    }

    public function test_cash_order_is_confirmed_with_server_side_totals(): void
    {
        // Smash 17.5 + fromage 2 = 19.5, x2 = 39 ; livraison 4 DT (< 60 DT)
        $res = $this->postJson('/api/orders', $this->payload([
            'items' => [['dish_id' => 1, 'qty' => 2, 'extras' => ['cheese'], 'removed' => ['Pickles']]],
        ]))->assertCreated();

        $res->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.paymentStatus', 'cash_on_delivery')
            ->assertJsonPath('data.subtotal', 39)
            ->assertJsonPath('data.delivery', 4)
            ->assertJsonPath('data.total', 43)
            ->assertJsonPath('data.customer.phone', '+21622123456')
            ->assertJsonPath('data.lines.0.options', '+ Fromage en plus · Sans pickles')
            ->assertJsonMissingPath('payment_url'); // la réponse ne contient plus de lien de paiement par carte

        $this->assertMatchesRegularExpression('/^XF[A-Z2-9]{6}$/', $res->json('data.id'));
    }

    public function test_client_cannot_tamper_with_prices(): void
    {
        $res = $this->postJson('/api/orders', $this->payload([
            'items' => [['dish_id' => 1, 'qty' => 1, 'price' => 0, 'unit_price' => 0]],
            'total' => 1, 'subtotal' => 1,
        ]))->assertCreated();

        $res->assertJsonPath('data.subtotal', 17.5)->assertJsonPath('data.total', 21.5);
    }

    public function test_free_delivery_from_60_dt_and_promo_codes(): void
    {
        $items = [['dish_id' => 6, 'qty' => 3]]; // 22 x 3 = 66 DT

        $this->postJson('/api/quote', ['items' => $items])->assertOk()
            ->assertJsonPath('data.delivery', 0)->assertJsonPath('data.total', 66);

        $this->postJson('/api/quote', ['items' => $items, 'promo' => 'bienvenue10'])->assertOk()
            ->assertJsonPath('data.discount', 6.6)->assertJsonPath('data.total', 59.4);

        $small = [['dish_id' => 13, 'qty' => 1]]; // 3 DT
        $this->postJson('/api/quote', ['items' => $small, 'promo' => 'GOURMAND'])->assertOk()
            ->assertJsonPath('data.discount', 3)->assertJsonPath('data.total', 4);
        $this->postJson('/api/quote', ['items' => $small, 'promo' => 'LIVRAISON'])->assertOk()
            ->assertJsonPath('data.delivery', 0)->assertJsonPath('data.total', 3);
    }

    public function test_invalid_promo_extra_removed_and_phone_are_rejected(): void
    {
        $this->postJson('/api/orders', $this->payload(['promo' => 'NOPE']))->assertUnprocessable()->assertJsonValidationErrors('promo');
        $this->postJson('/api/orders', $this->payload(['items' => [['dish_id' => 1, 'qty' => 1, 'extras' => ['avocado']]]]))
            ->assertUnprocessable()->assertJsonValidationErrors('items.0.extras');
        $this->postJson('/api/orders', $this->payload(['items' => [['dish_id' => 1, 'qty' => 1, 'removed' => ['Pain brioché']]]]))
            ->assertUnprocessable()->assertJsonValidationErrors('items.0.removed');
        $this->postJson('/api/orders', $this->payload(['phone' => '12345']))->assertUnprocessable()->assertJsonValidationErrors('phone');
        $this->postJson('/api/orders', $this->payload(['items' => []]))->assertUnprocessable();
        $this->postJson('/api/orders', $this->payload(['items' => [['dish_id' => 999, 'qty' => 1]]]))->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_promo_usage_is_counted(): void
    {
        $this->postJson('/api/orders', $this->payload(['promo' => 'GOURMAND']))->assertCreated()->assertJsonPath('data.promo', 'GOURMAND');
        $this->assertDatabaseHas('promo_codes', ['code' => 'GOURMAND', 'used_count' => 1]);
    }

    // Le paiement par carte est supprimé : une commande "card" est refusée (erreur 422)
    public function test_card_payment_is_rejected(): void
    {
        $this->postJson('/api/orders', $this->payload(['payment' => 'card'])) // on tente de commander avec la carte
            ->assertUnprocessable() // le serveur doit refuser (422)
            ->assertJsonValidationErrors('payment'); // l'erreur porte sur le champ "payment"
    }

    public function test_show_by_reference_and_history_for_logged_in_user(): void
    {
        $user = $this->customer;
        $ref = $this->postJson('/api/orders', $this->payload())->assertCreated()->json('data.id');

        $this->assertSame($user->id, Order::where('reference', $ref)->value('user_id'));
        $this->getJson("/api/orders/$ref")->assertOk()->assertJsonPath('data.id', $ref);
        $this->getJson('/api/orders')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/orders/XFNOPE00')->assertNotFound();
    }

    public function test_order_is_saved_with_user_items_quantities_total_and_status(): void
    {
        $ref = $this->postJson('/api/orders', $this->payload([
            'items' => [['dish_id' => 3, 'qty' => 2], ['dish_id' => 12, 'qty' => 1]],
        ]))->assertCreated()->json('data.id');

        $order = Order::where('reference', $ref)->with('items')->firstOrFail();
        $this->assertSame($this->customer->id, $order->user_id);
        $this->assertSame('confirmed', $order->status->value);
        $this->assertSame(29500 + 4000, $order->total); // 12.5×2 + 4.5 + livraison 4
        $this->assertSame([2, 1], $order->items->pluck('quantity')->all());
    }

    public function test_a_customer_cannot_see_someone_elses_order(): void
    {
        $ref = $this->postJson('/api/orders', $this->payload())->assertCreated()->json('data.id'); // commande en espèces d'un premier client

        Sanctum::actingAs(User::factory()->create()); // on se connecte avec un autre client
        $this->getJson("/api/orders/$ref")->assertNotFound(); // il ne doit pas voir la commande du premier
        $this->getJson('/api/orders')->assertOk()->assertJsonCount(0, 'data'); // son historique est vide

        $this->assertDatabaseHas('orders', ['reference' => $ref, 'status' => 'confirmed']); // la commande reste confirmée en base
    }
}
