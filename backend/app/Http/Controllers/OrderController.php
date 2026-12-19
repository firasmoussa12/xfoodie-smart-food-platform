<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function __construct(private OrderService $orders) {} // on injecte uniquement le service des commandes (PaymentService supprimé)

    /** GET /api/orders : historique du client connecté */
    public function index(Request $request)
    {
        $orders = $request->user()->orders()->with('items')->latest()->paginate(15);

        return OrderResource::collection($orders);
    }

    /**
     * POST /api/orders : réservé aux clients connectés (auth:sanctum).
     * Paiement uniquement en espèces → commande confirmée tout de suite.
     */
    public function store(StoreOrderRequest $request): JsonResponse // reçoit la requête déjà validée (paiement "cash" uniquement)
    {
        $order = $this->orders->create($request->validatedOrder(), $request->user()); // crée la commande pour le client connecté

        return (new OrderResource($order->refresh()->load('items'))) // renvoie la commande avec ses lignes (plats)
            ->response() // transforme la ressource en réponse HTTP JSON
            ->setStatusCode(201); // code 201 = ressource créée
    }

    /** GET /api/orders/{reference} : uniquement le propriétaire (ou l'équipe). */
    public function show(Order $order): OrderResource
    {
        Gate::authorize('view', $order);

        return new OrderResource($order->load('items'));
    }

    // (Méthode payOnDelivery supprimée : elle servait à passer une commande "carte" en espèces)
}
