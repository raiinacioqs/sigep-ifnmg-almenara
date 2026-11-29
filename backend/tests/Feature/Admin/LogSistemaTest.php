<?php

namespace Tests\Feature\Admin;

use App\Models\LogSistema;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LogSistemaTest extends TestCase
{
    use RefreshDatabase;

    private function autenticarComo(string $perfil = 'Administrador'): User
    {
        $role = Role::create([
            'nome' => $perfil,
            'descricao' => 'Perfil utilizado nos testes',
        ]);

        $usuario = User::factory()->create([
            'role_id' => $role->id,
            'status' => 'ativo',
        ]);

        $this->withToken($usuario->createToken('teste')->plainTextToken);

        return $usuario;
    }

    public function test_administrador_consegue_listar_logs_com_paginacao(): void
    {
        $usuario = $this->autenticarComo();

        LogSistema::create([
            'user_id' => $usuario->id,
            'usuario_nome' => $usuario->name,
            'usuario_email' => $usuario->email,
            'acao' => 'Atualizar',
            'modulo' => 'Usuários',
            'descricao' => 'Atualização de usuário de teste',
        ]);

        $this->getJson('/api/admin/logs')
            ->assertOk()
            ->assertJsonPath('data.0.acao', 'Atualizar')
            ->assertJsonPath('data.0.modulo', 'Usuários')
            ->assertJsonPath('total', 1);
    }

    public function test_administrador_consegue_filtrar_logs_por_modulo(): void
    {
        $this->autenticarComo();

        LogSistema::create([
            'usuario_nome' => 'Admin',
            'acao' => 'Atualizar',
            'modulo' => 'Usuários',
            'descricao' => 'Alteração de perfil',
        ]);

        LogSistema::create([
            'usuario_nome' => 'Gestor',
            'acao' => 'Criar/Executar',
            'modulo' => 'Entradas de Estoque',
            'descricao' => 'Registro de entrada',
        ]);

        $this->getJson('/api/admin/logs?modulo=Usuários')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.modulo', 'Usuários');
    }

    public function test_servidor_nao_consegue_consultar_logs(): void
    {
        $this->autenticarComo('Servidor');

        $this->getJson('/api/admin/logs')
            ->assertForbidden();
    }
}
