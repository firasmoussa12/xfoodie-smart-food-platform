<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'email' => ['required', 'string', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'max:100', Password::min(8)->letters()->numbers()],
            'confirm' => ['required', 'same:password'], // champ envoyé par le formulaire React
        ], [
            'name.required' => 'Le nom est requis.',
            'name.min' => 'Le nom est trop court.',
            'email.required' => 'L’email est requis.',
            'email.email' => 'Cette adresse email n’est pas valide.',
            'email.unique' => 'Un compte existe déjà avec cet email. Connecte-toi plutôt.',
            'password.required' => 'Le mot de passe est requis.',
            'password.min' => 'Le mot de passe doit faire au moins 8 caractères.',
            'password.letters' => 'Le mot de passe doit contenir au moins une lettre.',
            'password.numbers' => 'Le mot de passe doit contenir au moins un chiffre.',
            'confirm.required' => 'Confirme ton mot de passe.',
            'confirm.same' => 'Les mots de passe ne correspondent pas.',
        ]);

        $user = User::create([
            'name' => trim($data['name']),
            'email' => mb_strtolower($data['email']),
            'password' => $data['password'], // haché par le cast du modèle
        ]);

        return $this->tokenResponse($user, 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'L’email est requis.',
            'email.email' => 'Cette adresse email n’est pas valide.',
            'password.required' => 'Le mot de passe est requis.',
        ]);

        $user = User::where('email', mb_strtolower($data['email']))->first();

        // Même message que l'email existe ou non : on ne révèle pas quels comptes existent
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'Email ou mot de passe incorrect.']);
        }

        return $this->tokenResponse($user);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Déconnecté.']);
    }

    private function tokenResponse(User $user, int $status = 200): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($user),
            'token' => $user->createToken('web')->plainTextToken,
        ], $status);
    }
}
