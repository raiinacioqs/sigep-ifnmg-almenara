<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\LogSistema;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;

class AuthController extends Controller
{
    /**
     * Realiza a autenticação do usuário.
     */
    public function login(Request $request)
    {
        $dados = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $usuario = User::where('email', $dados['email'])->first();

        if (
            !$usuario ||
            !Hash::check($dados['password'], $usuario->password)
        ) {
            throw ValidationException::withMessages([
                'email' => ['As credenciais informadas são inválidas.'],
            ]);
        }

        if ($usuario->status !== 'ativo') {
            return response()->json([
                'message' => 'Usuário inativo. Entre em contato com o administrador.',
            ], 403);
        }

        $token = $usuario->createToken('sigep-api')->plainTextToken;

        LogSistema::create([
            'user_id' => $usuario->id,
            'usuario_nome' => $usuario->name,
            'usuario_email' => $usuario->email,
            'acao' => 'Login',
            'modulo' => 'Autenticação',
            'descricao' => 'Autenticação realizada com sucesso.',
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
        ]);

        return response()->json([
            'message' => 'Autenticação realizada com sucesso.',
            'token' => $token,
            'usuario' => [
                'id' => $usuario->id,
                'nome' => $usuario->name,
                'email' => $usuario->email,
                'siape' => $usuario->siape,
                'status' => $usuario->status,
                'perfil' => $usuario->role?->nome,
                'setor' => $usuario->setor?->nome,
            ],
        ], 200);
    }

    /**
     * Encerra a sessão e revoga o token atual.
     */
    public function logout(Request $request)
    {
        $usuario = $request->user();

        LogSistema::create([
            'user_id' => $usuario->id,
            'usuario_nome' => $usuario->name,
            'usuario_email' => $usuario->email,
            'acao' => 'Logout',
            'modulo' => 'Autenticação',
            'descricao' => 'Sessão encerrada pelo usuário.',
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
        ]);

        $usuario->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout realizado com sucesso.',
        ], 200);
    }

    /**
     * Retorna os dados do usuário autenticado.
     */
    public function me(Request $request)
    {
        $usuario = $request->user()->load(['role', 'setor']);

        return response()->json([
            'usuario' => [
                'id' => $usuario->id,
                'nome' => $usuario->name,
                'email' => $usuario->email,
                'siape' => $usuario->siape,
                'status' => $usuario->status,
                'perfil' => $usuario->role?->nome,
                'setor' => $usuario->setor?->nome,
            ],
        ], 200);
    }


    /**
     * Solicita o envio do link de primeiro acesso/redefinição.
     */
    public function solicitarRedefinicao(Request $request)
    {
        $dados = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $status = Password::sendResetLink([
            'email' => $dados['email'],
        ]);

        if ($status === Password::RESET_LINK_SENT) {
            return response()->json([
                'message' =>
                    'Se o e-mail estiver cadastrado, você receberá um link para definir sua senha.',
            ]);
        }

        if ($status === Password::INVALID_USER) {
            // Mensagem genérica para não revelar quais e-mails existem.
            return response()->json([
                'message' =>
                    'Se o e-mail estiver cadastrado, você receberá um link para definir sua senha.',
            ]);
        }

        return response()->json([
            'message' => 'Não foi possível solicitar a redefinição neste momento.',
        ], 500);
    }

    /**
     * Define uma nova senha usando o token enviado por e-mail.
     */
    public function redefinirSenha(Request $request)
    {
        $dados = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => [
                'required',
                'confirmed',
                PasswordRule::min(8),
            ],
        ]);

        $status = Password::reset(
            [
                'token' => $dados['token'],
                'email' => $dados['email'],
                'password' => $dados['password'],
                'password_confirmation' =>
                    $dados['password_confirmation'],
            ],
            function ($usuario, $senha) {
                $usuario->forceFill([
                    'password' => Hash::make($senha),
                    'remember_token' => Str::random(60),
                ])->save();

                // Revoga tokens antigos, se houver.
                $usuario->tokens()->delete();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'Senha definida com sucesso. Você já pode entrar no SIGEP.',
            ]);
        }

        return response()->json([
            'message' => 'O link é inválido ou expirou. Solicite um novo.',
        ], 422);
    }

}
