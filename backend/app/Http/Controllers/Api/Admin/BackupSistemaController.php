<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BackupSistema;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class BackupSistemaController extends Controller
{
    public function index()
    {
        $backups = BackupSistema::query()
            ->with('usuario:id,name')
            ->latest('id')
            ->limit(30)
            ->get()
            ->map(fn (BackupSistema $backup) => [
                'id' => $backup->id,
                'nome_arquivo' => $backup->nome_arquivo,
                'tamanho_bytes' => $backup->tamanho_bytes,
                'status' => $backup->status,
                'mensagem' => $backup->mensagem,
                'administrador' => $backup->usuario?->name ?? 'Administrador',
                'criado_em' => $backup->created_at?->toISOString(),
                'download_url' => $backup->status === 'concluido'
                    ? "/api/admin/backups/{$backup->id}/download"
                    : null,
            ]);

        return response()->json(['backups' => $backups]);
    }

    public function store(Request $request)
    {
        $backup = null;
        $caminho = null;
        $nome = 'sigep_backup_' . now()->format('Ymd_His') . '_' . Str::lower(Str::random(6)) . '.sql';
        $relativo = 'backups/' . $nome;

        try {
            Storage::disk('local')->makeDirectory('backups');
            $caminho = Storage::disk('local')->path($relativo);
            $arquivo = fopen($caminho, 'wb');

            if ($arquivo === false) {
                throw new \RuntimeException('Não foi possível criar o arquivo de backup no armazenamento do servidor.');
            }

            try {
                $this->gerarDump($arquivo);
            } finally {
                fclose($arquivo);
            }

            $backup = BackupSistema::create([
                'nome_arquivo' => $nome,
                'caminho_arquivo' => $relativo,
                'tamanho_bytes' => filesize($caminho) ?: 0,
                'status' => 'concluido',
                'user_id' => $request->user()?->id,
            ]);

            return response()->json([
                'message' => 'Backup do banco de dados gerado com sucesso.',
                'backup' => [
                    'id' => $backup->id,
                    'nome_arquivo' => $backup->nome_arquivo,
                    'tamanho_bytes' => $backup->tamanho_bytes,
                    'download_url' => "/api/admin/backups/{$backup->id}/download",
                ],
            ], 201);
        } catch (Throwable $erro) {
            report($erro);

            if ($caminho && is_file($caminho)) {
                @unlink($caminho);
            }

            try {
                BackupSistema::create([
                    'nome_arquivo' => $nome,
                    'caminho_arquivo' => $relativo,
                    'tamanho_bytes' => 0,
                    'status' => 'falhou',
                    'mensagem' => 'Falha ao gerar o arquivo de backup.',
                    'user_id' => $request->user()?->id,
                ]);
            } catch (Throwable $erroHistorico) {
                report($erroHistorico);
            }

            return response()->json([
                'message' => 'Não foi possível gerar o backup. Verifique as permissões de gravação do servidor e a conexão com o banco de dados.',
            ], 500);
        }
    }

    public function download(BackupSistema $backup)
    {
        abort_unless($backup->status === 'concluido', 404);
        abort_unless(Storage::disk('local')->exists($backup->caminho_arquivo), 404, 'Arquivo de backup não encontrado.');

        return Storage::disk('local')->download(
            $backup->caminho_arquivo,
            $backup->nome_arquivo,
            ['Content-Type' => 'application/sql; charset=UTF-8']
        );
    }

    private function gerarDump($arquivo): void
    {
        $conexao = DB::connection();
        $pdo = $conexao->getPdo();
        $banco = $conexao->getDatabaseName();
        $tabelas = $conexao->select("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");

        $this->escrever($arquivo, "-- Backup manual do SIGEP\n-- Banco: {$banco}\n-- Gerado em: " . now()->toDateTimeString() . "\n\n");
        $this->escrever($arquivo, "SET FOREIGN_KEY_CHECKS=0;\nSET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';\n\n");

        foreach ($tabelas as $linha) {
            $valores = array_values((array) $linha);
            $tabela = (string) ($valores[0] ?? '');
            if ($tabela === '') continue;

            $identificador = str_replace('`', '``', $tabela);
            $definicao = $conexao->selectOne("SHOW CREATE TABLE `{$identificador}`");
            $definicaoArray = (array) $definicao;
            $createSql = (string) ($definicaoArray['Create Table'] ?? array_values($definicaoArray)[1] ?? '');
            if ($createSql === '') {
                throw new \RuntimeException("Não foi possível obter a estrutura da tabela {$tabela}.");
            }

            $this->escrever($arquivo, "\n-- Estrutura da tabela `{$identificador}`\nDROP TABLE IF EXISTS `{$identificador}`;\n{$createSql};\n\n");

            $colunas = $conexao->select("SHOW COLUMNS FROM `{$identificador}`");
            $tiposBinarios = [];
            foreach ($colunas as $coluna) {
                $colunaArray = (array) $coluna;
                $nomeColuna = (string) ($colunaArray['Field'] ?? '');
                $tipo = strtolower((string) ($colunaArray['Type'] ?? ''));
                if (str_contains($tipo, 'blob') || str_contains($tipo, 'binary')) {
                    $tiposBinarios[$nomeColuna] = true;
                }
            }

            $linhas = $conexao->table($tabela)->cursor();
            $lote = [];
            foreach ($linhas as $registro) {
                $valoresRegistro = [];
                foreach ((array) $registro as $coluna => $valor) {
                    if ($valor === null) {
                        $valoresRegistro[] = 'NULL';
                    } elseif (isset($tiposBinarios[$coluna])) {
                        $valoresRegistro[] = '0x' . bin2hex((string) $valor);
                    } else {
                        $valoresRegistro[] = $pdo->quote((string) $valor);
                    }
                }
                $lote[] = '(' . implode(', ', $valoresRegistro) . ')';

                if (count($lote) >= 250) {
                    $this->escreverInsert($arquivo, $identificador, $lote);
                    $lote = [];
                }
            }
            if ($lote !== []) {
                $this->escreverInsert($arquivo, $identificador, $lote);
            }
        }

        $this->escrever($arquivo, "\nSET FOREIGN_KEY_CHECKS=1;\n");
    }

    private function escreverInsert($arquivo, string $tabela, array $linhas): void
    {
        $this->escrever($arquivo, "INSERT INTO `{$tabela}` VALUES\n" . implode(",\n", $linhas) . ";\n\n");
    }

    private function escrever($arquivo, string $conteudo): void
    {
        if (fwrite($arquivo, $conteudo) === false) {
            throw new \RuntimeException('Falha ao gravar o arquivo de backup.');
        }
    }
}
