<?php

namespace App\Enums;

enum PromoType: string
{
    case Percent = 'percent';   // value = pourcentage
    case Fixed = 'fixed';       // value = millimes
    case Shipping = 'shipping'; // livraison offerte
}
