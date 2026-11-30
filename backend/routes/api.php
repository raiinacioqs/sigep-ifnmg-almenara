<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoriaController;
use App\Http\Controllers\Api\FornecedorController;
use App\Http\Controllers\Api\SetorController;
use App\Http\Controllers\Api\ResponsavelController;
use App\Http\Controllers\Api\MaterialController;
use App\Http\Controllers\Api\EntradaEstoqueController;
use App\Http\Controllers\Api\SolicitacaoRetiradaController;
use App\Http\Controllers\Api\Admin\UsuarioController;
use App\Http\Controllers\Api\MovimentacaoPatrimonialController;
use App\Http\Controllers\Api\ManutencaoController;
use App\Http\Controllers\Api\BemPatrimonialController;
use App\Http\Controllers\Api\Admin\SolicitacaoAcessoController;
use App\Http\Controllers\Api\Admin\LogSistemaController;
use App\Http\Controllers\Api\Admin\ConfiguracaoSistemaController;
use App\Http\Controllers\Api\Admin\BackupSistemaController;
use App\Http\Middleware\RegistrarAuditoria;

// =====================================================
// ROTAS PÚBLICAS
// =====================================================

Route::post('/login', [AuthController::class, 'login']);

Route::post(
    '/solicitacoes-acesso',
    [SolicitacaoAcessoController::class, 'store']
);

Route::post(
    '/forgot-password',
    [AuthController::class, 'solicitarRedefinicao']
);

Route::post(
    '/reset-password',
    [AuthController::class, 'redefinirSenha']
);

Route::get(
    '/setores-publicos',
    [SetorController::class, 'publicos']
);


// =====================================================
// ROTAS AUTENTICADAS
// =====================================================

Route::middleware(['auth:sanctum', 'usuario.ativo'])->group(function () {

    Route::get('/user', [AuthController::class, 'me']);

    Route::post('/logout', [AuthController::class, 'logout']);


    // =================================================
    // ADMINISTRADOR
    // =================================================

    Route::prefix('admin')
        ->middleware([
            'perfil:Administrador',
            RegistrarAuditoria::class,
        ])
        ->group(function () {

            // Configurações do sistema
            Route::get(
                '/configuracoes',
                [ConfiguracaoSistemaController::class, 'index']
            );

            Route::put(
                '/configuracoes',
                [ConfiguracaoSistemaController::class, 'update']
            );

            // Backups
            Route::get(
                '/backups',
                [BackupSistemaController::class, 'index']
            );

            Route::post(
                '/backups',
                [BackupSistemaController::class, 'store']
            );

            Route::get(
                '/backups/{backup}/download',
                [BackupSistemaController::class, 'download']
            );

            // Logs de auditoria
            Route::get(
                '/logs',
                [LogSistemaController::class, 'index']
            );

            Route::get(
                '/logs/exportar',
                [LogSistemaController::class, 'exportar']
            );

            // Usuários
            Route::get(
                '/usuarios',
                [UsuarioController::class, 'index']
            );

            Route::put(
                '/usuarios/{usuario}',
                [UsuarioController::class, 'update']
            );

            Route::patch(
                '/usuarios/{usuario}/status',
                [UsuarioController::class, 'atualizarStatus']
            );

            // Rota de teste do administrador
            Route::get('/teste', function () {
                return response()->json([
                    'message' => 'Acesso autorizado ao administrador.',
                ]);
            });

            // Solicitações de acesso
            Route::prefix('solicitacoes-acesso')->group(function () {

                Route::get(
                    '/',
                    [SolicitacaoAcessoController::class, 'index']
                );

                Route::get(
                    '/{solicitacao}',
                    [SolicitacaoAcessoController::class, 'show']
                );

                Route::post(
                    '/{solicitacao}/aprovar',
                    [SolicitacaoAcessoController::class, 'aprovar']
                );

                Route::post(
                    '/{solicitacao}/rejeitar',
                    [SolicitacaoAcessoController::class, 'rejeitar']
                );
            });
        });


    // =================================================
    // GESTÃO: ADMINISTRADOR E GESTOR
    // =================================================

    Route::prefix('gestao')
        ->middleware([
            'perfil:Administrador,Gestor de Almoxarifado',
            RegistrarAuditoria::class,
        ])
        ->group(function () {

            Route::get('/teste', function () {
                return response()->json([
                    'message' => 'Acesso autorizado à gestão do SIGEP.',
                ]);
            });

            // Solicitações de retirada
            Route::get(
                '/solicitacoes-retirada',
                [SolicitacaoRetiradaController::class, 'index']
            );

            Route::get(
                '/solicitacoes-retirada/{id}',
                [SolicitacaoRetiradaController::class, 'show']
            );

            // Movimentações patrimoniais
            Route::get(
                '/movimentacoes-patrimoniais',
                [MovimentacaoPatrimonialController::class, 'index']
            );

            // Movimentações de estoque
            Route::get(
                '/movimentacoes-estoque',
                [MovimentacaoPatrimonialController::class, 'estoque']
            );

            // Manutenções
            Route::get(
                '/manutencoes',
                [ManutencaoController::class, 'index']
            );

            Route::post(
                '/manutencoes',
                [ManutencaoController::class, 'store']
            );

            // Bens patrimoniais
            Route::get(
                '/bens-patrimoniais',
                [BemPatrimonialController::class, 'index']
            );

            Route::post(
                '/bens-patrimoniais',
                [BemPatrimonialController::class, 'store']
            );

            Route::get(
                '/bens-patrimoniais/{id}',
                [BemPatrimonialController::class, 'show']
            );

            Route::put(
                '/bens-patrimoniais/{id}',
                [BemPatrimonialController::class, 'update']
            );

            // Atendimento exclusivo do Gestor de Almoxarifado
            Route::post(
                '/solicitacoes-retirada/{id}/atender',
                [SolicitacaoRetiradaController::class, 'atender']
            )->middleware('perfil:Gestor de Almoxarifado');
        });


    // =================================================
    // SERVIDOR
    // =================================================

    Route::prefix('servidor')
        ->middleware([
            'perfil:Servidor',
            RegistrarAuditoria::class,
        ])
        ->group(function () {

            Route::get('/teste', function () {
                return response()->json([
                    'message' => 'Acesso autorizado ao servidor.',
                ]);
            });

            // Histórico de solicitações do servidor
            Route::get(
                '/solicitacoes-retirada',
                [SolicitacaoRetiradaController::class, 'minhasSolicitacoes']
            );

            // Bens disponíveis para solicitação
            Route::get(
                '/bens-patrimoniais',
                [BemPatrimonialController::class, 'indexServidor']
            );

            // Criar solicitação de retirada
            Route::post(
                '/solicitacoes-retirada',
                [SolicitacaoRetiradaController::class, 'store']
            );
        });


    // =================================================
    // CATEGORIAS
    // =================================================

    // Consulta para usuários autenticados
    Route::get(
        '/categorias',
        [CategoriaController::class, 'index']
    );

    Route::get(
        '/categorias/{id}',
        [CategoriaController::class, 'show']
    );

    // Operações restritas ao Administrador e Gestor de Almoxarifado
    Route::middleware([
        'perfil:Administrador,Gestor de Almoxarifado',
        RegistrarAuditoria::class,
    ])->group(function () {

        Route::post(
            '/categorias',
            [CategoriaController::class, 'store']
        );

        Route::put(
            '/categorias/{categoria}',
            [CategoriaController::class, 'update']
        );

        Route::delete(
            '/categorias/{id}',
            [CategoriaController::class, 'destroy']
        );
    });


    // =================================================
    // FORNECEDORES
    // =================================================

    // Consulta para usuários autenticados
    Route::get(
        '/fornecedores',
        [FornecedorController::class, 'index']
    );

    Route::get(
        '/fornecedores/{id}',
        [FornecedorController::class, 'show']
    );

    // Operações restritas à administração e gestão
    Route::middleware([
        'perfil:Administrador,Gestor de Almoxarifado',
        RegistrarAuditoria::class,
    ])->group(function () {

        Route::post(
            '/fornecedores',
            [FornecedorController::class, 'store']
        );

        Route::put(
            '/fornecedores/{id}',
            [FornecedorController::class, 'update']
        );

        Route::delete(
            '/fornecedores/{id}',
            [FornecedorController::class, 'destroy']
        );
    });


    // =================================================
    // SETORES
    // =================================================

    // Consulta para usuários autenticados
    Route::get(
        '/setores',
        [SetorController::class, 'index']
    );

    Route::get(
        '/setores/{id}',
        [SetorController::class, 'show']
    );

    // Operações restritas à administração e gestão
    Route::middleware([
        'perfil:Administrador,Gestor de Almoxarifado',
        RegistrarAuditoria::class,
    ])->group(function () {

        Route::post(
            '/setores',
            [SetorController::class, 'store']
        );

        Route::put(
            '/setores/{id}',
            [SetorController::class, 'update']
        );

        Route::delete(
            '/setores/{id}',
            [SetorController::class, 'destroy']
        );
    });


    // =================================================
    // RESPONSÁVEIS
    // =================================================

    // Consulta para usuários autenticados
    Route::get(
        '/responsaveis',
        [ResponsavelController::class, 'index']
    );

    Route::get(
        '/responsaveis/{id}',
        [ResponsavelController::class, 'show']
    );

    // Operações restritas à administração e gestão
    Route::middleware([
        'perfil:Administrador,Gestor de Almoxarifado',
        RegistrarAuditoria::class,
    ])->group(function () {

        Route::post(
            '/responsaveis',
            [ResponsavelController::class, 'store']
        );

        Route::put(
            '/responsaveis/{id}',
            [ResponsavelController::class, 'update']
        );

        Route::delete(
            '/responsaveis/{id}',
            [ResponsavelController::class, 'destroy']
        );
    });


    // =================================================
    // MATERIAIS
    // =================================================

    // Consulta para usuários autenticados
    Route::get(
        '/materiais',
        [MaterialController::class, 'index']
    );

    Route::get(
        '/materiais/{id}',
        [MaterialController::class, 'show']
    );

    // Operações restritas ao Administrador e Gestor de Almoxarifado
    Route::middleware([
        'perfil:Administrador,Gestor de Almoxarifado',
        RegistrarAuditoria::class,
    ])->group(function () {

        Route::post(
            '/materiais',
            [MaterialController::class, 'store']
        );

        Route::put(
            '/materiais/{id}',
            [MaterialController::class, 'update']
        );

        Route::delete(
            '/materiais/{id}',
            [MaterialController::class, 'destroy']
        );
    });


    // =================================================
    // ENTRADAS DE ESTOQUE
    // =================================================

    // Operações restritas à administração e gestão
    Route::middleware([
        'perfil:Administrador,Gestor de Almoxarifado',
        RegistrarAuditoria::class,
    ])->group(function () {

        // Cadastro de entrada
        Route::post(
            '/entradas-estoque',
            [EntradaEstoqueController::class, 'store']
        );

        // Consulta das entradas
        Route::get(
            '/entradas-estoque',
            [EntradaEstoqueController::class, 'index']
        );

        // Consulta de entrada específica
        Route::get(
            '/entradas-estoque/{id}',
            [EntradaEstoqueController::class, 'show']
        );

        // Download da nota fiscal
        Route::get(
            '/entradas-estoque/{id}/nota-fiscal',
            [EntradaEstoqueController::class, 'baixarNotaFiscal']
        );
    });
});
