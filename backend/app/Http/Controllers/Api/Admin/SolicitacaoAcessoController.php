<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\SolicitacaoAcesso;
use App\Models\LogSistema;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Models\Role;
use App\Models\Setor;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Hash;

class SolicitacaoAcessoController extends Controller
{
    /**
     * Lista as solicitações de acesso.
     */
    public function index(Request $request)
    {
        $query = SolicitacaoAcesso::with([
            'setor',
            'role',
            'analisador',
        ]);

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('busca')) {
            $busca = $request->busca;

            $query->where(function ($q) use ($busca) {
                $q->where('nome_completo', 'like', "%{$busca}%")
                    ->orWhere('email_institucional', 'like', "%{$busca}%")
                    ->orWhere('siape', 'like', "%{$busca}%");
            });
        }

        return response()->json(
            $query->orderByDesc('created_at')->paginate(10)
        );
    }

    /**
     * Exibe os detalhes de uma solicitação.
     */
    public function show(SolicitacaoAcesso $solicitacao)
    {
        $solicitacao->load([
            'setor',
            'role',
            'analisador',
            'user',
        ]);

        return response()->json($solicitacao);
    }

    
    /**
     * Aprova a solicitação e cria a conta do usuário.
     */
    public function aprovar(Request $request, SolicitacaoAcesso $solicitacao)
    {
        // Validar a senha definida pelo administrador
        $dados = $request->validate([
            'password' => [
                'required',
                'string',
                'min:8',
                'max:72',
                'confirmed',
            ],
        ], [
            'password.required' => 'Informe a senha inicial do usuário.',
            'password.min' => 'A senha deve ter pelo menos 8 caracteres.',
            'password.max' => 'A senha não pode ultrapassar 72 caracteres.',
            'password.confirmed' => 'A confirmação da senha não corresponde.',
        ]);

        $resultado = DB::transaction(function () use ($solicitacao, $dados) {
            $solicitacao = SolicitacaoAcesso::whereKey($solicitacao->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($solicitacao->status !== 'pendente') {
                throw ValidationException::withMessages([
                    'status' => 'Esta solicitação já foi analisada.',
                ]);
            }

            $email = $solicitacao->email_institucional;
            $siape = $solicitacao->siape;

            if (User::where('email', $email)->exists()) {
                throw ValidationException::withMessages([
                    'email' => 'Já existe uma conta com este e-mail.',
                ]);
            }

            if (User::where('siape', $siape)->exists()) {
                throw ValidationException::withMessages([
                    'siape' => 'Já existe uma conta com este SIAPE.',
                ]);
            }

            $usuario = User::create([
                'name' => $solicitacao->nome_completo,
                'email' => $email,
                'siape' => $siape,
                'role_id' => $solicitacao->role_id,
                'setor_id' => $solicitacao->setor_id,
                'status' => 'ativo',
                'password' => Hash::make($dados['password']),
            ]);

            $solicitacao->update([
                'status' => 'aprovada',
                'analisado_por' => auth()->id(),
                'analisado_em' => now(),
                'user_id' => $usuario->id,
            ]);

            return [
                'solicitacao' => $solicitacao->fresh([
                    'setor',
                    'role',
                    'analisador',
                    'user',
                ]),
            ];
        });

        return response()->json([
            'message' => 'Solicitação aprovada e usuário criado com sucesso.',
            'data' => $resultado['solicitacao'],
        ]);
    }


    /**
     * Rejeita uma solicitação de acesso.
     */
    public function rejeitar(Request $request, SolicitacaoAcesso $solicitacao)
    {
        $dados = $request->validate([
            'observacao' => ['nullable', 'string', 'max:2000'],
        ]);

        if ($solicitacao->status !== 'pendente') {
            throw ValidationException::withMessages([
                'status' => 'Esta solicitação já foi analisada.',
            ]);
        }

        $solicitacao->update([
            'status' => 'rejeitada',
            'analisado_por' => auth()->id(),
            'analisado_em' => now(),
            'observacao' => $dados['observacao'] ?? $solicitacao->observacao,
        ]);

        return response()->json([
            'message' => 'Solicitação rejeitada com sucesso.',
            'data' => $solicitacao->fresh([
                'setor',
                'role',
                'analisador',
            ]),
        ]);
    }


    /**
     * Registra uma nova solicitação pública de acesso.
     */
    public function store(Request $request)
    {
        $dados = $request->validate([
            'nome_completo' => [
                'required',
                'string',
                'max:150',
            ],

            'email_institucional' => [
                'required',
                'email',
                'max:150',
                'unique:solicitacoes_acesso,email_institucional',
                'unique:users,email',
            ],

            'siape' => [
                'required',
                'string',
                'max:20',
                'unique:solicitacoes_acesso,siape',
                'unique:users,siape',
            ],

            'setor_id' => [
                'required',
                Rule::exists('setores', 'id')
                    ->where('status', 'ativo'),
            ],

            'role_id' => [
                'required',
                Rule::in([2, 3]),
            ],
        ], [
            'email_institucional.unique' =>
                'Já existe uma solicitação ou conta com este e-mail.',

            'siape.unique' =>
                'Já existe uma solicitação ou conta com este SIAPE.',

            'setor_id.exists' =>
                'O setor informado não existe ou está inativo.',

            'role_id.in' =>
                'O perfil solicitado não é permitido.',
        ]);

        $solicitacao = SolicitacaoAcesso::create([
            'nome_completo' => $dados['nome_completo'],
            'email_institucional' => $dados['email_institucional'],
            'siape' => $dados['siape'],
            'setor_id' => $dados['setor_id'],
            'role_id' => $dados['role_id'],
            'status' => 'pendente',
        ]);

        LogSistema::create([
            'usuario_nome' => $solicitacao->nome_completo,
            'usuario_email' => $solicitacao->email_institucional,
            'acao' => 'Solicitar Acesso',
            'modulo' => 'Solicitações de Acesso',
            'descricao' => 'Nova solicitação de acesso enviada para análise.',
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
            'metadados' => ['solicitacao_id' => $solicitacao->id],
        ]);

        return response()->json([
            'message' => 'Solicitação de acesso enviada com sucesso.',
            'data' => $solicitacao,
        ], 201);
    }

}