<?php

// Seules les clés modifiées sont ici : le reste vient de la config par défaut du package.
return [
    // Durée de vie des tokens en minutes (30 jours par défaut)
    'expiration' => (int) env('SANCTUM_TOKEN_EXPIRATION', 60 * 24 * 7),
];
