<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('backups_sistema', function (Blueprint $table) {
            $table->id();
            $table->string('nome_arquivo', 255);
            $table->string('caminho_arquivo', 500);
            $table->unsignedBigInteger('tamanho_bytes')->default(0);
            $table->string('status', 20)->default('concluido');
            $table->text('mensagem')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('backups_sistema');
    }
};
