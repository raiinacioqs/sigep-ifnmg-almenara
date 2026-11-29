<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LogSistema extends Model
{
    protected $table = 'logs_sistema';

    protected $fillable = [
        'user_id',
        'usuario_nome',
        'usuario_email',
        'acao',
        'modulo',
        'descricao',
        'ip_address',
        'user_agent',
        'metadados',
    ];

    protected function casts(): array
    {
        return [
            'metadados' => 'array',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public static function registrar(
        string $acao,
        string $modulo,
        string $descricao,
        array $metadados = []
    ): void {
        $usuario = auth()->user();
        $request = request();

        static::create([
            'user_id' => $usuario?->id,
            'usuario_nome' => $usuario?->name ?? 'Sistema',
            'usuario_email' => $usuario?->email,
            'acao' => $acao,
            'modulo' => $modulo,
            'descricao' => $descricao,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
            'metadados' => $metadados ?: null,
        ]);
    }
}
