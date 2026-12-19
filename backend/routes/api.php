<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\MenuController;
use App\Http\Controllers\NewsletterController;
use App\Http\Controllers\OrderController;
// (PaymentController supprimé : plus de paiement par carte, l'import n'existe plus)
use App\Http\Controllers\QuoteController;
use Illuminate\Support\Facades\Route;

// Public ---------------------------------------------------------------------
// Lecture du catalogue : limite large (plusieurs clients peuvent partager une IP)
Route::middleware('throttle:300,1,catalog')->group(function () {
    Route::get('/settings', [MenuController::class, 'settings']);
    Route::get('/categories', [MenuController::class, 'categories']);
    Route::get('/dishes', [MenuController::class, 'index']);
    Route::get('/dishes/{dish}', [MenuController::class, 'show'])->whereNumber('dish');
    // (Route du webhook Konnect supprimée : plus de paiement par carte en ligne)
});

// Calculs et formulaires publics : limite plus stricte
Route::middleware('throttle:60,1,public')->group(function () {
    Route::post('/quote', [QuoteController::class, 'quote']);
    Route::post('/promo-codes/validate', [QuoteController::class, 'promo'])->middleware('throttle:20,1,promo');
    Route::post('/newsletter', [NewsletterController::class, 'store'])->middleware('throttle:10,1,newsletter');
});

// Auth -----------------------------------------------------------------------
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1,auth');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1,auth');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// Compte client : tout achat exige un compte connecté ------------------------
// Chaque commande appartient à son client (voir App\Policies\OrderPolicy).
Route::middleware(['auth:sanctum', 'throttle:120,1,account'])->group(function () {
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:20,1,orders');
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    // (Routes pay-on-delivery, payment et payment/simulate supprimées : paiement par carte retiré)

    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites/sync', [FavoriteController::class, 'sync']);
    Route::put('/favorites/{dish}', [FavoriteController::class, 'store'])->whereNumber('dish');
    Route::delete('/favorites/{dish}', [FavoriteController::class, 'destroy'])->whereNumber('dish');
});

// Équipe ---------------------------------------------------------------------
Route::prefix('admin')->middleware(['auth:sanctum', 'admin', 'throttle:240,1,admin'])->group(function () {
    Route::get('/orders', [Admin\OrderController::class, 'index']);
    Route::get('/orders/{order}', [Admin\OrderController::class, 'show']);
    Route::patch('/orders/{order}/status', [Admin\OrderController::class, 'updateStatus']);

    Route::get('/dishes', [Admin\DishController::class, 'index']);
    Route::post('/dishes', [Admin\DishController::class, 'store']);
    Route::patch('/dishes/{dish}', [Admin\DishController::class, 'update']);
    Route::delete('/dishes/{dish}', [Admin\DishController::class, 'destroy']);
    // Suggestions d'allergènes par le microservice ML (ml-service/), sans enregistrement
    Route::post('/allergens/detect', [Admin\AllergenController::class, 'detect'])->middleware('throttle:30,1,allergen-ai');

    Route::get('/stats', [Admin\StatsController::class, 'index']);
    // (Routes /admin/promo-codes supprimées : l'admin ne gère plus les codes promo)

    Route::get('/subscribers', [Admin\SubscriberController::class, 'index']);
    Route::delete('/subscribers/{subscriber}', [Admin\SubscriberController::class, 'destroy']);
});
