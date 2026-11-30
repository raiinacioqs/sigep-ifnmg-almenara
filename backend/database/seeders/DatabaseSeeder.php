<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Setor;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            SetorSeeder::class,
        ]);

        $setorTI = Setor::where('sigla', 'TI')->firstOrFail();

        $administrador = Role::where(
            'nome',
            'Administrador'
        )->firstOrFail();

        $gestor = Role::where(
            'nome',
            'Gestor de Almoxarifado'
        )->firstOrFail();

        $servidor = Role::where(
            'nome',
            'Servidor'
        )->firstOrFail();

        User::updateOrCreate(
            ['email' => 'admin@sigep.local'],
            [
                'name' => 'Administrador de Teste',
                'password' => 'password',
                'role_id' => $administrador->id,
                'status' => 'ativo',
            ]
        );

        User::updateOrCreate(
            ['email' => 'gestor@sigep.local'],
            [
                'name' => 'Gestor de Teste',
                'password' => 'password',
                'role_id' => $gestor->id,
                'setor_id' => $setorTI->id,
                'status' => 'ativo',
            ]
        );

        User::updateOrCreate(
            ['email' => 'servidor@sigep.local'],
            [
                'name' => 'Servidor de Teste',
                'password' => 'password',
                'role_id' => $servidor->id,
                'setor_id' => $setorTI->id,
                'status' => 'ativo',
            ]
        );
    }
}
