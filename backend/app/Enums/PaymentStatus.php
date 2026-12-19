<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case Failed = 'failed';
    case CashOnDelivery = 'cash_on_delivery';
    case Cancelled = 'cancelled';
}
