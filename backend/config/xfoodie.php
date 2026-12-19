<?php

return [
    // Montants en millimes (1 DT = 1000 millimes)
    'delivery_fee' => (int) env('DELIVERY_FEE', 4000),
    'free_delivery_from' => (int) env('FREE_DELIVERY_FROM', 60000),

    'frontend_url' => rtrim(env('FRONTEND_URL', 'http://localhost:5173'), '/'),

    // (Section 'payment' supprimée : plus de passerelle de paiement par carte)
];
