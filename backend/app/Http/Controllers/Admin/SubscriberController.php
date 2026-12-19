<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class SubscriberController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => NewsletterSubscriber::latest()->get(['id', 'email', 'created_at']),
        ]);
    }

    public function destroy(NewsletterSubscriber $subscriber): Response
    {
        $subscriber->delete();

        return response()->noContent();
    }
}
