<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('logs_sistema', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            // Snapshot do usuário para manter o histórico se a conta for alterada/removida.
            $table->string('usuario_nome', 150)->default('Sistema');
            $table->string('usuario_email', 150)->nullable();
            $table->string('acao', 80);
            $table->string('modulo', 80)->index();
            $table->text('descricao');
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 1000)->nullable();
            $table->json('metadados')->nullable();
            $table->timestamps();
            $table->index('created_at');
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('logs_sistema');
    }
};
