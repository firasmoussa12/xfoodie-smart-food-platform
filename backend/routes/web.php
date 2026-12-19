<?php

use Illuminate\Support\Facades\Route;

// Le site est l'application React (dossier frontend). Laravel ne sert que l'API (/api/...).
Route::get('/', fn () => response()->json([
    'name' => 'XFoodie API',
    'docs' => 'Voir API.md',
]));
