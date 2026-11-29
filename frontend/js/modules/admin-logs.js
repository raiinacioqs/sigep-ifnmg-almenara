(function () {
    'use strict';

    const API = window.SIGEPAPI;
    const elementos = {
        formulario: document.getElementById('formFiltrosLogs'),
        busca: document.getElementById('filtroBuscaLogs'),
        modulo: document.getElementById('filtroModuloLogs'),
        dataInicio: document.getElementById('filtroDataInicioLogs'),
        dataFim: document.getElementById('filtroDataFimLogs'),
        corpo: document.getElementById('corpoLogs'),
        mensagem: document.getElementById('mensagemLogs'),
        resumo: document.getElementById('resumoLogs'),
        pagina: document.getElementById('paginaLogs'),
        anterior: document.getElementById('btnLogsAnterior'),
        proxima: document.getElementById('btnLogsProxima'),
        limpar: document.getElementById('btnLimparFiltrosLogs'),
        exportar: document.getElementById('btnExportarLogs')
    };

    let paginaAtual = 1;
    let ultimaPagina = 1;
    let totalRegistros = 0;

    function escapar(valor) {
        return String(valor ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }

    function formatarData(valor) {
        if (!valor) return '—';
        const data = new Date(valor);
        if (Number.isNaN(data.getTime())) return escapar(valor);
        return data.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    function obterFiltros() {
        const parametros = new URLSearchParams();
        const busca = elementos.busca.value.trim();
        const modulo = elementos.modulo.value;
        const inicio = elementos.dataInicio.value;
        const fim = elementos.dataFim.value;

        if (busca) parametros.set('busca', busca);
        if (modulo) parametros.set('modulo', modulo);
        if (inicio) parametros.set('data_inicio', inicio);
        if (fim) parametros.set('data_fim', fim);

        return parametros;
    }

    function exibirMensagem(texto, tipo = 'danger') {
        elementos.mensagem.textContent = texto;
        elementos.mensagem.className = `alert alert-${tipo}`;
    }

    function ocultarMensagem() {
        elementos.mensagem.textContent = '';
        elementos.mensagem.className = 'alert d-none';
    }

    function renderizarLinhas(logs) {
        if (!logs.length) {
            elementos.corpo.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted py-5">
                        <i class="bi bi-journal-text fs-3 d-block mb-2"></i>
                        Nenhum registro encontrado para os filtros informados.
                    </td>
                </tr>`;
            return;
        }

        elementos.corpo.innerHTML = logs.map((log) => `
            <tr>
                <td class="text-muted text-nowrap">${formatarData(log.created_at)}</td>
                <td>
                    <div class="fw-semibold text-dark">${escapar(log.usuario_nome || 'Sistema')}</div>
                    <div class="text-muted small">${escapar(log.usuario_email || '')}</div>
                </td>
                <td class="text-nowrap">${escapar(log.acao || '—')}</td>
                <td><span class="badge bg-secondary bg-opacity-10 text-secondary">${escapar(log.modulo || 'Sistema')}</span></td>
                <td>${escapar(log.descricao || '—')}</td>
            </tr>`).join('');
    }

    async function carregarLogs(pagina = 1) {
        ocultarMensagem();
        elementos.corpo.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2" role="status"></span>Carregando logs...</td></tr>';
        elementos.anterior.disabled = true;
        elementos.proxima.disabled = true;

        const parametros = obterFiltros();
        parametros.set('page', pagina);

        try {
            const resposta = await API.requisicao(`/admin/logs?${parametros.toString()}`);
            const logs = Array.isArray(resposta.data) ? resposta.data : [];

            paginaAtual = resposta.current_page || 1;
            ultimaPagina = resposta.last_page || 1;
            totalRegistros = resposta.total || 0;

            renderizarLinhas(logs);
            elementos.resumo.textContent = `${totalRegistros} registro(s) encontrado(s)`;
            elementos.pagina.textContent = `Página ${paginaAtual} de ${ultimaPagina}`;
            elementos.anterior.disabled = paginaAtual <= 1;
            elementos.proxima.disabled = paginaAtual >= ultimaPagina;
        } catch (erro) {
            console.error('Erro ao carregar logs:', erro);
            elementos.corpo.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-4">Não foi possível carregar os logs.</td></tr>';
            elementos.resumo.textContent = 'Falha ao carregar';
            exibirMensagem(
                erro.status === 403
                    ? 'Seu perfil não tem permissão para consultar os logs.'
                    : 'Não foi possível consultar os logs. Verifique a conexão com a API e tente novamente.'
            );
        }
    }

    async function exportarLogs() {
        ocultarMensagem();
        const parametros = obterFiltros();
        const token = API.obterToken();
        const url = `${API.baseURL}/admin/logs/exportar?${parametros.toString()}`;

        elementos.exportar.disabled = true;
        const textoOriginal = elementos.exportar.innerHTML;
        elementos.exportar.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Exportando...';

        try {
            const resposta = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'text/csv',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                }
            });

            if (!resposta.ok) {
                throw new Error(`Falha na exportação (HTTP ${resposta.status}).`);
            }

            const arquivo = await resposta.blob();
            const link = document.createElement('a');
            link.href = URL.createObjectURL(arquivo);
            link.download = `sigep-logs-${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            const urlArquivo = link.href;
            setTimeout(() => URL.revokeObjectURL(urlArquivo), 1000);
        } catch (erro) {
            console.error('Erro ao exportar logs:', erro);
            exibirMensagem(erro.message || 'Não foi possível exportar os logs.');
        } finally {
            elementos.exportar.disabled = false;
            elementos.exportar.innerHTML = textoOriginal;
        }
    }

    elementos.formulario.addEventListener('submit', function (evento) {
        evento.preventDefault();

        if (elementos.dataInicio.value && elementos.dataFim.value &&
            elementos.dataInicio.value > elementos.dataFim.value) {
            exibirMensagem('A data inicial não pode ser posterior à data final.', 'warning');
            return;
        }

        carregarLogs(1);
    });

    elementos.anterior.addEventListener('click', () => carregarLogs(paginaAtual - 1));
    elementos.proxima.addEventListener('click', () => carregarLogs(paginaAtual + 1));

    elementos.limpar.addEventListener('click', function () {
        elementos.formulario.reset();
        carregarLogs(1);
    });

    elementos.exportar.addEventListener('click', exportarLogs);

    carregarLogs();
})();
