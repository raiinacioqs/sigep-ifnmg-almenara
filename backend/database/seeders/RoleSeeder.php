<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'nome' => 'Administrador',
                'descricao' => 'Gerencia usuários, permissões e configurações do sistema.',
            ],
            [
                'nome' => 'Gestor de Almoxarifado',
                'descricao' => 'Gerencia materiais, estoque, entradas e retiradas.',
            ],
            [
                'nome' => 'Servidor',
                'descricao' => 'Consulta materiais e solicita retiradas do almoxarifado.',
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(
                ['nome' => $role['nome']],
                ['descricao' => $role['descricao']]
            );
        }
    }
}
