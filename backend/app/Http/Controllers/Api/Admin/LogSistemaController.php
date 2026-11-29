<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\LogSistema;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LogSistemaController extends Controller
{
    public function index(Request $request)
    {
        $logs = $this->consulta($request)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        return response()->json($logs);
    }

    public function exportar(Request $request): StreamedResponse
    {
        $logs = $this->consulta($request)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(10000)
            ->get();

        $nomeArquivo = 'sigep-logs-' . now()->format('Y-m-d_H-i-s') . '.csv';

        return response()->streamDownload(function () use ($logs) {
            $saida = fopen('php://output', 'w');
            // BOM para facilitar a abertura do CSV com acentos no Excel.
            fwrite($saida, "\xEF\xBB\xBF");
            // Evita que valores iniciados por caracteres de fórmula sejam executados no Excel.
            $protegerCelula = static function ($valor): string {
                $valor = (string) ($valor ?? '');
                return preg_match('/^[=+\\-@]/', $valor) ? "'" . $valor : $valor;
            };
            fputcsv($saida, ['Data/Hora', 'Usuário', 'E-mail', 'Ação', 'Módulo', 'Descrição', 'IP'], ';');

            foreach ($logs as $log) {
                fputcsv($saida, array_map($protegerCelula, [
                    $log->created_at?->format('d/m/Y H:i:s'),
                    $log->usuario_nome,
                    $log->usuario_email,
                    $log->acao,
                    $log->modulo,
                    $log->descricao,
                    $log->ip_address,
                ]), ';');
            }

            fclose($saida);
        }, $nomeArquivo, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function consulta(Request $request)
    {
        $request->validate([
            'modulo' => ['nullable', 'string', 'max:80'],
            'busca' => ['nullable', 'string', 'max:150'],
            'data_inicio' => ['nullable', 'date_format:Y-m-d'],
            'data_fim' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:data_inicio'],
        ]);

        $query = LogSistema::query();

        if ($request->filled('modulo')) {
            $query->where('modulo', $request->string('modulo')->toString());
        }

        if ($request->filled('busca')) {
            $busca = $request->string('busca')->toString();
            $query->where(function ($sub) use ($busca) {
                $sub->where('usuario_nome', 'like', "%{$busca}%")
                    ->orWhere('usuario_email', 'like', "%{$busca}%")
                    ->orWhere('acao', 'like', "%{$busca}%")
                    ->orWhere('descricao', 'like', "%{$busca}%");
            });
        }

        if ($request->filled('data_inicio')) {
            $query->whereDate('created_at', '>=', $request->input('data_inicio'));
        }

        if ($request->filled('data_fim')) {
            $query->whereDate('created_at', '<=', $request->input('data_fim'));
        }

        return $query;
    }
}
