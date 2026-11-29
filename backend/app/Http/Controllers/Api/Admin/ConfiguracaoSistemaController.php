<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ConfiguracaoSistema;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ConfiguracaoSistemaController extends Controller
{
    private const PADROES = [
        'campus_nome' => 'Campus Almenara',
        'ano_letivo' => '2026',
        'email_notificacoes' => 'almoxarifado.almenara@ifnmg.edu.br',
    ];

    public function index()
    {
        $salvas = ConfiguracaoSistema::query()
            ->whereIn('chave', array_keys(self::PADROES))
            ->pluck('valor', 'chave')
            ->all();

        return response()->json([
            'configuracoes' => array_merge(self::PADROES, $salvas),
        ]);
    }

    public function update(Request $request)
    {
        $dados = $request->validate([
            'campus_nome' => ['required', 'string', 'max:120'],
            'ano_letivo' => ['required', 'integer', 'min:2000', 'max:2100'],
            'email_notificacoes' => ['required', 'email', 'max:150'],
        ]);

        DB::transaction(function () use ($dados) {
            foreach ($dados as $chave => $valor) {
                ConfiguracaoSistema::updateOrCreate(
                    ['chave' => $chave],
                    ['valor' => (string) $valor]
                );
            }
        });

        return response()->json([
            'message' => 'Configurações salvas com sucesso.',
            'configuracoes' => $dados,
        ]);
    }
}
