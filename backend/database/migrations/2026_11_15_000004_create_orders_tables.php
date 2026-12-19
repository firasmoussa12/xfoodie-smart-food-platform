<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 12)->unique(); // ex. XF7K3M9P : visible côté client
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 20)->index();
            $table->string('payment_method', 10);
            $table->string('payment_status', 20);

            $table->string('customer_name');
            $table->string('customer_phone', 20);
            $table->string('address');
            $table->string('city', 100);
            $table->text('notes')->nullable();

            $table->string('promo_code', 40)->nullable();
            // Montants en millimes
            $table->unsignedInteger('subtotal');
            $table->unsignedInteger('discount')->default(0);
            $table->unsignedInteger('delivery_fee')->default(0);
            $table->unsignedInteger('total');

            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('dish_id')->nullable()->constrained()->nullOnDelete();
            // Instantané : le prix et le nom au moment de la commande
            $table->string('name');
            $table->unsignedInteger('unit_price'); // plat + suppléments
            $table->unsignedSmallInteger('quantity');
            $table->json('extras');   // [{code,label,price}]
            $table->json('removed');  // ["Pickles", ...]
            $table->unsignedInteger('line_total');
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('provider', 20);
            $table->string('provider_ref')->nullable()->index();
            $table->string('status', 20);
            $table->unsignedInteger('amount'); // millimes
            $table->json('payload')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
