<?php

namespace App\Http\Middleware;

use App\Models\LogSistema;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RegistrarAuditoria
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Registra operações de escrita concluídas com sucesso.
        if (
            auth()->check()
            && in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)
            && $response->getStatusCode() >= 200
            && $response->getStatusCode() < 300
        ) {
            $method = $request->method();
            $path = trim($request->path(), '/');
            $partes = explode('/', $path);
            $modulo = $this->identificarModulo($partes);
            $ultimoSegmento = end($partes);
            $acao = match ($ultimoSegmento) {
                'aprovar' => 'Aprovar',
                'rejeitar' => 'Rejeitar',
                'atender' => 'Atender',
                default => match ($method) {
                    'POST' => 'Cadastrar/Executar',
                    'PUT', 'PATCH' => 'Atualizar',
                    'DELETE' => 'Excluir',
                    default => 'Operação',
                },
            };

            LogSistema::registrar(
                $acao,
                $modulo,
                $this->descricao($method, $path),
                [
                    'metodo' => $method,
                    'rota' => $path,
                    'status_http' => $response->getStatusCode(),
                ]
            );
        }

        return $response;
    }

    private function identificarModulo(array $partes): string
    {
        $mapa = [
            'usuarios' => 'Usuários',
            'solicitacoes-acesso' => 'Solicitações de Acesso',
            'solicitacoes-retirada' => 'Solicitações de Retirada',
            'bens-patrimoniais' => 'Bens Patrimoniais',
            'entradas-estoque' => 'Entradas de Estoque',
            'manutencoes' => 'Manutenções',
            'categorias' => 'Categorias',
            'fornecedores' => 'Fornecedores',
            'setores' => 'Setores',
            'responsaveis' => 'Responsáveis',
            'materiais' => 'Materiais',
            'configuracoes' => 'Configurações',
            'login' => 'Autenticação',
            'logout' => 'Autenticação',
        ];

        foreach ($partes as $parte) {
            if (isset($mapa[$parte])) {
                return $mapa[$parte];
            }
        }

        return 'Sistema';
    }

    private function descricao(string $method, string $path): string
    {
        return sprintf(
            'Requisição de escrita %s em /%s',
            $method,
            $path
        );
    }
}
