<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('label');
            $table->string('emoji', 16)->nullable();
            $table->string('image_url', 500)->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('dishes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('description');
            $table->unsignedInteger('price'); // millimes
            $table->string('image_url', 500)->nullable();
            $table->decimal('rating', 2, 1)->default(0);
            $table->unsignedSmallInteger('prep_time')->default(15); // minutes
            $table->string('emoji', 16)->nullable();
            $table->boolean('is_popular')->default(false);
            $table->boolean('is_available')->default(true);
            $table->json('ingredients');
            $table->json('removable');
            $table->json('allergens');
            $table->timestamps();

            $table->index(['category_id', 'is_available']);
        });

        Schema::create('extras', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->string('code', 40); // ex. "cheese" : identifiant utilisé par le frontend
            $table->string('label');
            $table->unsignedInteger('price'); // millimes
            $table->boolean('is_available')->default(true);
            $table->timestamps();

            $table->unique(['category_id', 'code']);
        });

        Schema::create('promo_codes', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('type', 20);
            $table->unsignedInteger('value')->nullable();
            $table->string('label');
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->unsignedInteger('max_uses')->nullable();
            $table->unsignedInteger('used_count')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('promo_codes');
        Schema::dropIfExists('extras');
        Schema::dropIfExists('dishes');
        Schema::dropIfExists('categories');
    }
};
