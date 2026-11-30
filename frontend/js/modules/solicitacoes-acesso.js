(() => {
    const elementoLista = document.getElementById(
        'lista-solicitacoes-acesso'
    );

    if (!elementoLista) {
        return;
    }

    const endpoint = '/admin/solicitacoes-acesso';

    const elementoModal = document.getElementById('modalSenhaInicial');

    const modalAprovar = bootstrap.Modal.getOrCreateInstance(
        elementoModal
    );

    const formSenha = document.getElementById('formSenhaInicial');

    const campoSenha = document.getElementById('senhaInicial');

    const campoConfirmarSenha = document.getElementById(
        'confirmarSenhaInicial'
    );

    const botaoConfirmarAprovacao = document.getElementById(
        'btnConfirmarAprovacao'
    );

    let solicitacaoSelecionada = null;

    function escaparHTML(valor) {
        return String(valor ?? '').replace(/[&<>"']/g, caractere => {
            const entidades = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            };

            return entidades[caractere];
        });
    }

    function formatarData(data) {
        if (!data) {
            return 'Data não informada';
        }

        const dataObjeto = new Date(data);

        if (Number.isNaN(dataObjeto.getTime())) {
            return 'Data não informada';
        }

        return dataObjeto.toLocaleDateString('pt-BR');
    }

    function exibirMensagem(mensagem, tipo = 'info') {
        elementoLista.innerHTML = `
            <div class="col-12">
                <div class="alert alert-${tipo} mb-0">
                    ${escaparHTML(mensagem)}
                </div>
            </div>
        `;
    }

    function exibirCarregamento() {
        elementoLista.innerHTML = `
            <div class="col-12">
                <div class="text-center py-5 text-muted">
                    <div class="spinner-border spinner-border-sm text-success"
                         role="status">
                        </div>
                        <p class="mt-2 mb-0">
                            Carregando solicitações...
                        </p>
                    </div>
                </div>
            </div>
        `;
    }

    function criarCard(solicitacao) {
        const nome = escaparHTML(solicitacao.nome_completo);
        const email = escaparHTML(solicitacao.email_institucional);
        const siape = escaparHTML(solicitacao.siape);
        const perfil = escaparHTML(
            solicitacao.role?.nome ?? 'Perfil não informado'
        );
        const setor = escaparHTML(
            solicitacao.setor?.nome ?? 'Setor não informado'
        );
        const data = escaparHTML(formatarData(solicitacao.created_at));
        const id = Number(solicitacao.id);

        return `
            <div class="col-12 col-md-6 col-xl-4">
                <div class="card border-0 shadow-sm p-3 rounded-4 h-100">
                    <div class="d-flex justify-content-between
                                align-items-start mb-2">
                        <span class="badge bg-primary bg-opacity-10 text-primary"
                              style="font-size: 0.65rem;">
                            Pendente
                        </span>

                        <small class="text-muted"
                               style="font-size: 0.7rem;">
                            ${data}
                        </small>
                    </div>

                    <h6 class="fw-bold text-dark mb-1">
                        ${nome}
                    </h6>

                    <p class="text-muted small mb-1">
                        ${email}
                    </p>

                    <p class="text-muted small mb-2">
                        SIAPE: ${siape}
                    </p>

                    <div class="bg-light p-2 rounded-2 mb-3 small">
                        <div class="mb-1">
                            <strong>Perfil:</strong> ${perfil}
                        </div>

                        <div>
                            <strong>Setor:</strong> ${setor}
                        </div>
                    </div>

                    <div class="d-flex justify-content-end
                                flex-wrap gap-2 mt-auto">
                        <button
                            type="button"
                            class="btn btn-sm btn-outline-danger
                                   px-3 py-1 fw-semibold"
                            data-acao="rejeitar"
                            data-id="${id}">
                            Rejeitar
                        </button>

                        <button
                            type="button"
                            class="btn btn-sm btn-success
                                   px-3 py-1 fw-semibold"
                            data-acao="aprovar"
                            data-id="${id}">
                            Aprovar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async function carregarSolicitacoes() {
        exibirCarregamento();

        try {
            const resposta = await SIGEPAPI.requisicao(
                `${endpoint}?status=pendente`
            );

            const solicitacoes = resposta.data ?? [];

            if (!Array.isArray(solicitacoes) ||
                solicitacoes.length === 0) {
                exibirMensagem(
                    'Não há solicitações de acesso pendentes.',
                    'secondary'
                );

                return;
            }

            elementoLista.innerHTML = solicitacoes
                .map(criarCard)
                .join('');

        } catch (erro) {
            console.error(
                'Erro ao carregar solicitações:',
                erro
            );

            exibirMensagem(
                'Não foi possível carregar as solicitações. ' +
                'Verifique sua conexão e tente novamente.',
                'danger'
            );
        }
    }

    async function analisarSolicitacao(id, acao, botao) {
        if (acao === 'aprovar') {
            solicitacaoSelecionada = id;

            formSenha.reset();

            campoSenha.setCustomValidity('');
            campoConfirmarSenha.setCustomValidity('');

            modalAprovar.show();

            return;
        }

        if (!confirm('Tem certeza de que deseja rejeitar esta solicitação?')) {
            return;
        }

        const observacao = prompt(
            'Informe o motivo da rejeição (opcional):'
        );

        if (observacao === null) {
            return;
        }

        const textoOriginal = botao.textContent;

        botao.disabled = true;
        botao.textContent = 'Processando...';

        try {
            const resposta = await SIGEPAPI.requisicao(
                `${endpoint}/${id}/rejeitar`,
                {
                    method: 'POST',
                    body: {
                        observacao: observacao.trim()
                    }
                }
            );

            alert(resposta.message ?? 'Solicitação rejeitada com sucesso.');

            await carregarSolicitacoes();

        } catch (erro) {
            console.error('Erro ao rejeitar solicitação:', erro);

            alert(erro.message || 'Não foi possível rejeitar a solicitação.');

            botao.disabled = false;
            botao.textContent = textoOriginal;
        }
    }

    elementoLista.addEventListener('click', evento => {
        const botao = evento.target.closest('button[data-acao]');

        if (!botao) {
            return;
        }

        const id = botao.dataset.id;
        const acao = botao.dataset.acao;

        analisarSolicitacao(id, acao, botao);
    });

    document.addEventListener('DOMContentLoaded', () => {
        carregarSolicitacoes();
    });


    formSenha.addEventListener('submit', async function (evento) {
        evento.preventDefault();

        if (!formSenha.checkValidity()) {
            formSenha.classList.add('was-validated');
            return;
        }

        const senha = campoSenha.value;
        const confirmacao = campoConfirmarSenha.value;

        if (senha.length < 8) {
            campoSenha.setCustomValidity(
                'A senha deve ter pelo menos 8 caracteres.'
            );

            campoSenha.reportValidity();
            return;
        }

        campoSenha.setCustomValidity('');

        if (senha !== confirmacao) {
            campoConfirmarSenha.setCustomValidity(
                'As senhas não correspondem.'
            );

            campoConfirmarSenha.reportValidity();
            return;
        }

        campoConfirmarSenha.setCustomValidity('');

        if (!solicitacaoSelecionada) {
            alert('Nenhuma solicitação foi selecionada.');
            return;
        }

        botaoConfirmarAprovacao.disabled = true;
        botaoConfirmarAprovacao.textContent = 'Aprovando...';

        try {
            const resposta = await SIGEPAPI.requisicao(
                `${endpoint}/${solicitacaoSelecionada}/aprovar`,
                {
                    method: 'POST',
                    body: {
                        password: senha,
                        password_confirmation: confirmacao
                    }
                }
            );

            modalAprovar.hide();

            alert(
                resposta.message ??
                'Solicitação aprovada e usuário criado com sucesso.'
            );

            await carregarSolicitacoes();

        } catch (erro) {
            console.error('Erro ao aprovar solicitação:', erro);

            alert(
                erro.message ||
                'Não foi possível aprovar a solicitação.'
            );

        } finally {
            botaoConfirmarAprovacao.disabled = false;
            botaoConfirmarAprovacao.textContent =
                'Aprovar e criar usuário';
        }
    });

    elementoModal.addEventListener('hidden.bs.modal', function () {
        formSenha.reset();
        formSenha.classList.remove('was-validated');

        campoSenha.setCustomValidity('');
        campoConfirmarSenha.setCustomValidity('');

        solicitacaoSelecionada = null;
    });
})();