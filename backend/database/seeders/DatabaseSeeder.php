<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(MenuSeeder::class);

        // Compte équipe : ADMIN_EMAIL / ADMIN_PASSWORD dans .env.
        // Sans mot de passe défini, on en génère un aléatoire et on l'affiche une seule fois.
        $email = env('ADMIN_EMAIL') ?: 'admin@xfoodie.tn';
        $password = env('ADMIN_PASSWORD');
        $admin = User::firstOrNew(['email' => $email]);

        if (! $password && $admin->exists) {
            return; // admin déjà créé : on ne touche pas à son mot de passe
        }

        $generated = ! $password;
        $password = $password ?: Str::password(16, symbols: false);

        $admin->forceFill(['name' => 'Admin XFoodie', 'password' => $password, 'is_admin' => true])->save();

        if ($generated) {
            $this->command?->warn("Compte admin créé : {$email} / {$password} (note-le, il ne sera plus affiché)");
        }
    }
}
