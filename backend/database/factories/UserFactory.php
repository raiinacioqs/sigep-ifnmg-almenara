<?php

namespace Database\Factories;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password = null;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),

            'role_id' => null,
            'setor_id' => null,
            'siape' => fake()->unique()->numerify('########'),
            'status' => 'ativo',
        ];
    }

    /**
     * Usuário Administrador.
     */
    public function administrador(): static
    {
        return $this->state(fn () => [
            'role_id' => Role::where(
                'nome',
                'Administrador'
            )->firstOrFail()->id,
        ]);
    }

    /**
     * Usuário Gestor de Almoxarifado.
     */
    public function gestor(): static
    {
        return $this->state(fn () => [
            'role_id' => Role::where(
                'nome',
                'Gestor de Almoxarifado'
            )->firstOrFail()->id,
        ]);
    }

    /**
     * Usuário Servidor.
     */
    public function servidor(): static
    {
        return $this->state(fn () => [
            'role_id' => Role::where(
                'nome',
                'Servidor'
            )->firstOrFail()->id,
        ]);
    }

    /**
     * Usuário com e-mail não verificado.
     */
    public function unverified(): static
    {
        return $this->state(fn () => [
            'email_verified_at' => null,
        ]);
    }
}
