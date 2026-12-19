<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // (Liaison PaymentGateway → FakeGateway / KonnectGateway supprimée : plus de paiement par carte)
    }

    public function boot(): void
    {
        //
    }
}
