(function () {
    'use strict';

    const API = window.SIGEPAPI;

    const formulario = document.getElementById('formSolicitacaoRetirada');
    const campoMaterial = document.getElementById('material');
    const campoTipoItem = document.getElementById('tipoItem');
    const campoQuantidade = document.getElementById('quantidade');
    const campoData = document.getElementById('dataNecessaria');
    const campoJustificativa = document.getElementById('justificativa');
    const mensagem = document.getElementById('mensagemSolicitacao');
    const botaoEnviar = document.getElementById('btnEnviarSolicitacao');

    function atualizarCampoQuantidade() {
        const patrimonio = campoTipoItem.value === 'patrimonio';

        if (patrimonio) {
            campoQuantidade.value = 1;
            campoQuantidade.min = 1;
            campoQuantidade.max = 1;
            campoQuantidade.step = 1;
            campoQuantidade.disabled = true;
        } else {
            campoQuantidade.disabled = false;
            campoQuantidade.min = 0.001;
            campoQuantidade.removeAttribute('max');
            campoQuantidade.step = 0.001;

            if (!campoQuantidade.value || Number(campoQuantidade.value) < 0.001) {
                campoQuantidade.value = '';
            }
        }
    }

    function exibirMensagem(texto, tipo = 'danger') {
        mensagem.innerHTML = '';

        const alerta = document.createElement('div');
        alerta.className = `alert alert-${tipo} alert-dismissible fade show`;
        alerta.setAttribute('role', 'alert');
        alerta.textContent = texto;

        mensagem.appendChild(alerta);
    }

    async function carregarItens() {
        const tipo = campoTipoItem.value;

        campoMaterial.innerHTML = `
            <option value="">Carregando itens...</option>
        `;

        try {
            let itens = [];
            let pagina = 1;
            let temProximaPagina = true;

            while (temProximaPagina) {
                const endpoint = tipo === 'patrimonio'
                    ? `/servidor/bens-patrimoniais?page=${pagina}`
                    : `/materiais?status=ativo&page=${pagina}`;

                const resposta = await API.requisicao(endpoint);

                const dados = resposta.data || [];

                itens = itens.concat(dados);

                temProximaPagina = Boolean(resposta.links?.next);
                pagina++;
            }

            if (tipo === 'consumo') {
                itens = itens.filter(item =>
                    item.categoria?.tipo === 'consumo'
                );
            }

            campoMaterial.innerHTML = `
                <option value="">Selecione um item...</option>
            `;

            if (itens.length === 0) {
                campoMaterial.innerHTML = `
                    <option value="">Nenhum item disponível</option>
                `;
                return;
            }

            itens.forEach(item => {
                console.log('Material retornado pela API:', item);
                const opcao = document.createElement('option');

                opcao.value = item.id;

                if (tipo === 'patrimonio') {
                    opcao.textContent =
                        `${item.numero_tombo} - ${item.descricao} ` +
                        `(Setor: ${item.setor?.nome || 'Não informado'})`;
                } else {
                    const quantidadeEstoque = Number(
                        item.estoque?.quantidade_atual ?? 0
                    );

                    opcao.textContent =
                        `${item.nome} - Estoque: ${quantidadeEstoque}`;
                }

                campoMaterial.appendChild(opcao);
            });

        } catch (erro) {
            console.error('Erro ao carregar itens:', erro);

            campoMaterial.innerHTML = `
                <option value="">Erro ao carregar itens</option>
            `;
        }
    }

    async function enviarSolicitacao(evento) {
        evento.preventDefault();

        mensagem.innerHTML = '';

        const tipo = campoTipoItem.value;
        const itemId = Number(campoMaterial.value);
        const quantidade = tipo === 'patrimonio'
            ? 1
            : Number(campoQuantidade.value);

        if (
            !itemId ||
            !Number.isFinite(quantidade) ||
            quantidade <= 0
        ) {
            exibirMensagem('Selecione um item e informe uma quantidade válida.');
            return;
        }

        const itemSolicitado = tipo === 'patrimonio'
            ? {
                bem_patrimonial_id: itemId,
                quantidade_solicitada: 1
            }
            : {
                material_id: itemId,
                quantidade_solicitada: quantidade
            };

        const dados = {
            data_necessaria: campoData.value,
            justificativa: campoJustificativa.value.trim(),
            itens: [itemSolicitado]
        };

        botaoEnviar.disabled = true;
        botaoEnviar.textContent = 'Enviando...';

        try {
            await API.requisicao('/servidor/solicitacoes-retirada', {
                method: 'POST',
                body: dados
            });

            exibirMensagem(
                'Solicitação registrada com sucesso!',
                'success'
            );

            formulario.reset();

            atualizarCampoQuantidade();
            await carregarItens();
            await carregarHistorico();

        } catch (erro) {
            console.error('Erro ao enviar solicitação:', erro);

            const erros = erro.dados?.errors;

            if (erros) {
                const primeiroErro = Object.values(erros).flat()[0];

                exibirMensagem(
                    primeiroErro || 'Verifique os dados informados.'
                );
            } else {
                exibirMensagem(
                    erro.dados?.message ||
                    'Não foi possível registrar a solicitação.'
                );
            }

        } finally {
            botaoEnviar.disabled = false;
            botaoEnviar.textContent = 'Enviar Solicitação';
        }
    }

        const listaHistorico = document.getElementById(
        'listaHistoricoSolicitacoes'
    );

    const listaHistoricoMobile = document.getElementById(
        'listaHistoricoMobile'
    );

    function formatarQuantidade(valor) {
        const quantidade = Number(valor);

        if (!Number.isFinite(quantidade)) {
            return '—';
        }

        return quantidade.toLocaleString('pt-BR', {
            maximumFractionDigits: 3
        });
    }

    function formatarData(data) {
        if (!data) return '—';

        const somenteData = String(data).substring(0, 10);
        const partes = somenteData.split('-');

        if (partes.length !== 3) return somenteData;

        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    function formatarStatus(status) {
        const statusMap = {
            pendente: {
                texto: 'Pendente',
                classe: 'bg-warning bg-opacity-10 text-warning'
            },
            atendida: {
                texto: 'Atendida',
                classe: 'bg-success bg-opacity-10 text-success'
            },
            rejeitada: {
                texto: 'Rejeitada',
                classe: 'bg-danger bg-opacity-10 text-danger'
            }
        };

        return statusMap[String(status || '').toLowerCase()] || {
            texto: status || '—',
            classe: 'bg-secondary bg-opacity-10 text-secondary'
        };
    }

    function criarBadgeStatus(status) {
        const configuracao = formatarStatus(status);
        const badge = document.createElement('span');

        badge.className = `badge ${configuracao.classe} px-2 py-1`;
        badge.textContent = configuracao.texto;

        return badge;
    }

    function obterItensSolicitacao(solicitacao) {
        const itens = solicitacao.itens || [];

        if (!Array.isArray(itens) || itens.length === 0) {
            return [{
                nome: 'Solicitação de retirada',
                quantidade: '—'
            }];
        }

        return itens.map(item => ({
            nome:
                item.material?.nome ||
                item.material?.descricao ||
                item.bem_patrimonial?.descricao ||
                item.bemPatrimonial?.descricao ||
                item.nome_material ||
                'Material',
            quantidade:
                item.quantidade_solicitada ??
                item.quantidade ??
                '—',
            unidade:
                item.material?.unidade_medida || ''
        }));
    }

    function renderizarHistorico(solicitacoes) {
        listaHistorico.innerHTML = '';
        listaHistoricoMobile.innerHTML = '';

        if (!solicitacoes.length) {
            const linha = document.createElement('tr');
            const celula = document.createElement('td');

            celula.colSpan = 4;
            celula.className = 'text-center text-muted py-4';
            celula.textContent = 'Você ainda não possui solicitações.';

            linha.appendChild(celula);
            listaHistorico.appendChild(linha);

            const vazio = document.createElement('div');
            vazio.className = 'text-center text-muted py-4';
            vazio.textContent = 'Você ainda não possui solicitações.';

            listaHistoricoMobile.appendChild(vazio);
            return;
        }

        solicitacoes.forEach(solicitacao => {
            const data = formatarData(
                solicitacao.data_solicitacao ||
                solicitacao.created_at
            );

            const itens = obterItensSolicitacao(solicitacao);

            itens.forEach(item => {

                const quantidadeFormatada = formatarQuantidade(item.quantidade);

                const quantidadeComUnidade = item.unidade
                    ? `${quantidadeFormatada} ${item.unidade}`
                    : quantidadeFormatada;

                // Linha para desktop
                const linha = document.createElement('tr');

                const celulaNome = document.createElement('td');
                celulaNome.className = 'text-secondary fw-semibold';
                celulaNome.textContent = item.nome;

                const celulaQuantidade = document.createElement('td');
                celulaQuantidade.className = 'text-dark fw-bold';
                celulaQuantidade.textContent = quantidadeComUnidade;

                const celulaData = document.createElement('td');
                celulaData.className = 'text-muted';
                celulaData.textContent = data;

                const celulaStatus = document.createElement('td');
                celulaStatus.appendChild(
                    criarBadgeStatus(solicitacao.status)
                );

                linha.append(
                    celulaNome,
                    celulaQuantidade,
                    celulaData,
                    celulaStatus
                );

                listaHistorico.appendChild(linha);

                // Card para mobile
                const card = document.createElement('div');
                card.className = 'p-3 bg-light rounded-3';

                const cabecalho = document.createElement('div');
                cabecalho.className =
                    'd-flex justify-content-between align-items-start gap-2 mb-1';

                const nome = document.createElement('span');
                nome.className = 'fw-bold text-dark small';
                nome.textContent = item.nome;

                cabecalho.append(
                    nome,
                    criarBadgeStatus(solicitacao.status)
                );

                const detalhes = document.createElement('div');
                detalhes.className =
                    'd-flex justify-content-between text-muted';
                detalhes.style.fontSize = '0.75rem';

                const textoData = document.createElement('span');
                textoData.textContent = `Data: ${data}`;

                const textoQuantidade = document.createElement('span');
                textoQuantidade.textContent = `Quantidade: ${quantidadeComUnidade}`;

                detalhes.append(textoData, textoQuantidade);
                card.append(cabecalho, detalhes);

                listaHistoricoMobile.appendChild(card);
            });
        });
    }

    async function carregarHistorico() {
        listaHistorico.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted py-4">
                    Carregando histórico...
                </td>
            </tr>
        `;

        listaHistoricoMobile.textContent = 'Carregando histórico...';

        try {
            const resposta = await API.requisicao(
                '/servidor/solicitacoes-retirada'
            );

            const solicitacoes = resposta.data || [];

            renderizarHistorico(solicitacoes);

        } catch (erro) {
            console.error('Erro ao carregar histórico:', erro);

            listaHistorico.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-danger py-4">
                        Não foi possível carregar o histórico.
                    </td>
                </tr>
            `;

            listaHistoricoMobile.textContent =
                'Não foi possível carregar o histórico.';
        }
    }

    campoTipoItem.addEventListener('change', () => {
        atualizarCampoQuantidade();
        carregarItens();
    });

    formulario.addEventListener('submit', enviarSolicitacao);

    atualizarCampoQuantidade();
    carregarItens();
    carregarHistorico();

})();
