<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BackupSistema extends Model
{
    protected $table = 'backups_sistema';

    protected $fillable = [
        'nome_arquivo',
        'caminho_arquivo',
        'tamanho_bytes',
        'status',
        'mensagem',
        'user_id',
    ];

    protected function casts(): array
    {
        return ['tamanho_bytes' => 'integer'];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
