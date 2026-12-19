<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\Money;
use App\Models\Dish;
use App\Models\NewsletterSubscriber;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class StatsController extends Controller
{
    /** GET /api/admin/stats : chiffres du tableau de bord. */
    public function index(): JsonResponse
    {
        // Une commande "compte" dans le chiffre d'affaires si elle n'est ni annulée ni en attente de paiement
        $counted = [OrderStatus::Confirmed, OrderStatus::Preparing, OrderStatus::OnTheWay, OrderStatus::Delivered];

        $byStatus = Order::selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status');

        $today = now()->startOfDay();
        $todayOrders = Order::where('created_at', '>=', $today)->whereIn('status', $counted);

        // 7 derniers jours (calculés en PHP : fonctionne sur SQLite comme sur MySQL)
        $since = now()->subDays(6)->startOfDay();
        $recent = Order::where('created_at', '>=', $since)->whereIn('status', $counted)->get(['created_at', 'total']);
        $days = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = now()->subDays($i)->startOfDay();
            $key = $day->format('Y-m-d');
            $rows = $recent->filter(fn ($o) => $o->created_at->format('Y-m-d') === $key);
            $days[] = [
                'date' => $key,
                'label' => $day->locale('fr')->isoFormat('dd D'),
                'orders' => $rows->count(),
                'revenue' => Money::dt((int) $rows->sum('total')),
            ];
        }

        $top = OrderItem::selectRaw('name, sum(quantity) as qty, sum(line_total) as revenue')
            ->whereHas('order', fn ($q) => $q->whereIn('status', $counted))
            ->groupBy('name')
            ->orderByDesc('qty')
            ->limit(5)
            ->get()
            ->map(fn ($r) => ['name' => $r->name, 'qty' => (int) $r->qty, 'revenue' => Money::dt((int) $r->revenue)]);

        return response()->json(['data' => [
            'today' => [
                'orders' => (clone $todayOrders)->count(),
                'revenue' => Money::dt((int) (clone $todayOrders)->sum('total')),
            ],
            'allTime' => [
                'orders' => Order::whereIn('status', $counted)->count(),
                'revenue' => Money::dt((int) Order::whereIn('status', $counted)->sum('total')),
            ],
            'toProcess' => (int) (($byStatus[OrderStatus::Confirmed->value] ?? 0) + ($byStatus[OrderStatus::Preparing->value] ?? 0) + ($byStatus[OrderStatus::OnTheWay->value] ?? 0)),
            'byStatus' => $byStatus,
            'last7Days' => $days,
            'topDishes' => $top,
            'counts' => [
                'dishes' => Dish::count(),
                'customers' => User::where('is_admin', false)->count(),
                'subscribers' => NewsletterSubscriber::count(),
            ],
        ]]);
    }
}
