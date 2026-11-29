(function () {
    'use strict';

    const API = window.SIGEPAPI;
    const form = document.getElementById('formConfiguracoesSistema');
    const campus = document.getElementById('configCampusNome');
    const ano = document.getElementById('configAnoLetivo');
    const email = document.getElementById('configEmailNotificacoes');
    const mensagem = document.getElementById('mensagemConfiguracoes');
    const botaoSalvar = document.getElementById('btnSalvarConfiguracoes');
    const botaoDescartar = document.getElementById('btnDescartarConfiguracoes');

    const botaoBackup = document.getElementById('btnGerarBackup');
    const mensagemBackup = document.getElementById('mensagemBackup');
    const tabelaBackups = document.getElementById('tabelaHistoricoBackups');

    let valoresCarregados = null;

    function valoresFormulario() {
        return {
            campus_nome: campus.value.trim(),
            ano_letivo: Number(ano.value),
            email_notificacoes: email.value.trim()
        };
    }

    function preencher(dados) {
        campus.value = dados.campus_nome ?? '';
        ano.value = dados.ano_letivo ?? '';
        email.value = dados.email_notificacoes ?? '';
    }

    function mostrarMensagem(texto, tipo = 'success') {
        mensagem.textContent = texto;
        mensagem.className = `alert alert-${tipo}`;
    }

    function mostrarMensagemBackup(texto, tipo = 'success') {
        mensagemBackup.textContent = texto;
        mensagemBackup.className = `alert alert-${tipo} mt-3 mb-2`;
    }

    function formatarData(data) {
        if (!data) return '—';
        const valor = new Date(data);
        return Number.isNaN(valor.getTime()) ? '—' : valor.toLocaleString('pt-BR');
    }

    function formatarTamanho(bytes) {
        const tamanho = Number(bytes || 0);
        if (tamanho < 1024) return `${tamanho} B`;
        if (tamanho < 1024 * 1024) return `${(tamanho / 1024).toFixed(1)} KB`;
        return `${(tamanho / (1024 * 1024)).toFixed(2)} MB`;
    }

    async function carregarHistoricoBackups() {
        tabelaBackups.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Carregando histórico...</td></tr>';
        try {
            const resposta = await API.requisicao('/admin/backups');
            const backups = resposta.backups || [];

            if (!backups.length) {
                tabelaBackups.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhum backup realizado ainda.</td></tr>';
                return;
            }

            tabelaBackups.replaceChildren();
            backups.forEach((backup) => {
                const linha = document.createElement('tr');
                const status = backup.status === 'concluido'
                    ? '<span class="badge bg-success-subtle text-success">Concluído</span>'
                    : '<span class="badge bg-danger-subtle text-danger">Falhou</span>';

                const valores = [
                    formatarData(backup.criado_em),
                    backup.nome_arquivo || '—',
                    backup.administrador || 'Administrador',
                    formatarTamanho(backup.tamanho_bytes)
                ];

                valores.forEach((valor) => {
                    const celula = document.createElement('td');
                    celula.textContent = valor;
                    if (valor === backup.nome_arquivo) celula.classList.add('text-break');
                    linha.appendChild(celula);
                });

                const celulaStatus = document.createElement('td');
                celulaStatus.innerHTML = status;
                linha.appendChild(celulaStatus);

                const celulaAcao = document.createElement('td');
                celulaAcao.className = 'text-end';
                if (backup.status === 'concluido') {
                    const botao = document.createElement('button');
                    botao.type = 'button';
                    botao.className = 'btn btn-outline-success btn-sm';
                    botao.innerHTML = '<i class="bi bi-download me-1"></i>Baixar';
                    botao.addEventListener('click', () => baixarBackup(backup.id, backup.nome_arquivo, botao));
                    celulaAcao.appendChild(botao);
                } else {
                    celulaAcao.textContent = '—';
                }
                linha.appendChild(celulaAcao);
                tabelaBackups.appendChild(linha);
            });
        } catch (erro) {
            console.error('Erro ao carregar histórico de backups:', erro);
            tabelaBackups.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-3">Não foi possível carregar o histórico.</td></tr>';
        }
    }

    async function baixarBackup(id, nomeArquivo, botao = null) {
        if (botao) {
            botao.disabled = true;
            botao.dataset.textoOriginal = botao.textContent;
            botao.textContent = 'Baixando...';
        }

        try {
            const headers = new Headers({ 'Accept': 'application/sql, application/octet-stream, application/json' });
            const token = API.obterToken();
            if (token) headers.set('Authorization', `Bearer ${token}`);

            const resposta = await fetch(`${API.baseURL}/admin/backups/${id}/download`, { headers });
            if (!resposta.ok) {
                let detalhe = 'Não foi possível baixar o arquivo de backup.';
                try {
                    const dados = await resposta.json();
                    detalhe = dados.message || detalhe;
                } catch (_) { /* resposta sem JSON */ }
                throw new Error(detalhe);
            }

            const blob = await resposta.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = nomeArquivo || 'sigep_backup.sql';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (erro) {
            console.error('Erro ao baixar backup:', erro);
            mostrarMensagemBackup(erro.message || 'Falha ao baixar o backup.', 'danger');
        } finally {
            if (botao) {
                botao.disabled = false;
                botao.textContent = botao.dataset.textoOriginal || 'Baixar';
            }
        }
    }

    async function gerarBackup() {
        if (!confirm('Deseja gerar agora uma cópia completa do banco de dados SIGEP? O arquivo SQL será baixado para este computador.')) return;

        botaoBackup.disabled = true;
        const textoOriginal = botaoBackup.innerHTML;
        botaoBackup.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Gerando backup...';
        mensagemBackup.className = 'alert d-none';

        try {
            const resposta = await API.requisicao('/admin/backups', { method: 'POST' });
            mostrarMensagemBackup(resposta.message || 'Backup gerado. Iniciando download...');
            await carregarHistoricoBackups();
            await baixarBackup(resposta.backup.id, resposta.backup.nome_arquivo);
        } catch (erro) {
            console.error('Erro ao gerar backup:', erro);
            mostrarMensagemBackup(erro.message || 'Não foi possível gerar o backup.', 'danger');
        } finally {
            botaoBackup.disabled = false;
            botaoBackup.innerHTML = textoOriginal;
        }
    }

    async function carregarConfiguracoes() {
        mensagem.className = 'alert d-none';
        botaoSalvar.disabled = true;
        try {
            const resposta = await API.requisicao('/admin/configuracoes');
            valoresCarregados = { ...resposta.configuracoes };
            preencher(valoresCarregados);
        } catch (erro) {
            console.error('Erro ao carregar configurações:', erro);
            mostrarMensagem(
                erro.status === 403
                    ? 'Seu perfil não tem permissão para acessar as configurações.'
                    : 'Não foi possível carregar as configurações salvas. Confira a conexão com a API.',
                'danger'
            );
        } finally {
            botaoSalvar.disabled = false;
        }
    }

    form.addEventListener('submit', async function (evento) {
        evento.preventDefault();
        if (!form.reportValidity()) return;

        const dados = valoresFormulario();
        botaoSalvar.disabled = true;
        botaoDescartar.disabled = true;
        const textoOriginal = botaoSalvar.textContent;
        botaoSalvar.textContent = 'Salvando...';
        mensagem.className = 'alert d-none';

        try {
            const resposta = await API.requisicao('/admin/configuracoes', {
                method: 'PUT',
                body: dados
            });
            valoresCarregados = { ...resposta.configuracoes };
            preencher(valoresCarregados);
            mostrarMensagem(resposta.message || 'Configurações salvas com sucesso.');
        } catch (erro) {
            console.error('Erro ao salvar configurações:', erro);
            const detalhe = erro.dados?.errors
                ? Object.values(erro.dados.errors).flat().join(' ')
                : erro.message;
            mostrarMensagem(detalhe || 'Não foi possível salvar as configurações.', 'danger');
        } finally {
            botaoSalvar.disabled = false;
            botaoDescartar.disabled = false;
            botaoSalvar.textContent = textoOriginal;
        }
    });

    botaoDescartar.addEventListener('click', function () {
        if (valoresCarregados) preencher(valoresCarregados);
        mensagem.className = 'alert d-none';
    });

    botaoBackup.addEventListener('click', gerarBackup);
    carregarConfiguracoes();
    carregarHistoricoBackups();
})();
