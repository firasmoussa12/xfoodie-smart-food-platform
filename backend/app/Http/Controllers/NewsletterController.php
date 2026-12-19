<?php

namespace App\Http\Controllers;

use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NewsletterController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'string', 'email:rfc', 'max:255']]);

        NewsletterSubscriber::firstOrCreate(['email' => mb_strtolower($data['email'])]);

        // Même réponse pour un nouvel inscrit ou un doublon
        return response()->json(['message' => 'Merci, tu es inscrit !'], 201);
    }
}
