<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['status' => ['sometimes', Rule::enum(OrderStatus::class)]]);

        $orders = Order::with('items')
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->latest()
            ->paginate(30);

        return OrderResource::collection($orders);
    }

    public function show(Order $order): OrderResource
    {
        return new OrderResource($order->load('items'));
    }

    /** PATCH /api/admin/orders/{reference}/status {status} */
    public function updateStatus(Request $request, Order $order, OrderService $service): OrderResource
    {
        $data = $request->validate(['status' => ['required', Rule::enum(OrderStatus::class)]]);
        $to = OrderStatus::from($data['status']);

        if (! $order->status->canTransitionTo($to)) {
            throw ValidationException::withMessages([
                'status' => "Passage impossible de « {$order->status->value} » à « {$to->value} ».",
            ]);
        }

        return new OrderResource($service->transition($order, $to)->load('items'));
    }
}
