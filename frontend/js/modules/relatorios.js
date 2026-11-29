document.addEventListener('DOMContentLoaded', () => {
    const botaoRelatorioQuantitativo = document.getElementById('btnRelatorioQuantitativo');

    botaoRelatorioQuantitativo.addEventListener('click', async () => {
        try {
            const resposta = await SIGEPAPI.requisicao('/gestao/bens-patrimoniais');

            const resultado = document.getElementById('resultadoRelatorioQuantitativo');

            resultado.innerHTML = `
                <div class="alert alert-success mb-0">
                    <strong>Total de bens cadastrados:</strong> ${resposta.total}
                </div>
            `;

            const contagemCategorias = {};

            for (let pagina = 1; pagina <= resposta.last_page; pagina++) {
                const dadosPagina = pagina === 1
                    ? resposta
                    : await SIGEPAPI.requisicao(
                        `/gestao/bens-patrimoniais?page=${pagina}`
                    );

                dadosPagina.data.forEach(bem => {
                    const nomeCategoria = bem.categoria?.nome || 'Sem categoria';

                    contagemCategorias[nomeCategoria] =
                        (contagemCategorias[nomeCategoria] || 0) + 1;
                });
            }

            const resultadoCategorias = document.getElementById('resultadoCategorias');

            resultadoCategorias.innerHTML = `
                <h6 class="fw-bold text-dark mb-2">Bens por categoria</h6>
                <ul class="list-group list-group-flush">
                    ${Object.entries(contagemCategorias).map(([categoria, quantidade]) => `
                        <li class="list-group-item d-flex justify-content-between px-0">
                            <span>${categoria}</span>
                            <span class="badge bg-success rounded-pill">${quantidade}</span>
                        </li>
                    `).join('')}
                </ul>
            `;

            const contagemConservacao = {};

            for (let pagina = 1; pagina <= resposta.last_page; pagina++) {
                const dadosPagina = pagina === 1
                    ? resposta
                    : await SIGEPAPI.requisicao(
                        `/gestao/bens-patrimoniais?page=${pagina}`
                    );

                dadosPagina.data.forEach(bem => {
                    const estado = bem.estado_conservacao || 'Não informado';

                    contagemConservacao[estado] =
                        (contagemConservacao[estado] || 0) + 1;
                });
            }

            const resultadoConservacao = document.getElementById('resultadoConservacao');

            resultadoConservacao.innerHTML = `
                <h6 class="fw-bold text-dark mb-2">Bens por estado de conservação</h6>
                <ul class="list-group list-group-flush">
                    ${Object.entries(contagemConservacao).map(([estado, quantidade]) => `
                        <li class="list-group-item d-flex justify-content-between px-0">
                            <span>${estado}</span>
                            <span class="badge bg-secondary rounded-pill">${quantidade}</span>
                        </li>
                    `).join('')}
                </ul>
            `;

        } catch (erro) {
            console.error('Erro ao buscar bens patrimoniais:', erro);
        }
    });

        

        

        // Relatório de estoque de materiais
        const botaoEstoqueMateriais = document.getElementById(
            'btnRelatorioEstoqueMateriais'
        );

        if (botaoEstoqueMateriais) {
            botaoEstoqueMateriais.addEventListener('click', () => {
                console.log('Clique no botão Relatório de Estoque de Materiais');

                gerarRelatorioEstoqueMateriais();
            });
        }

            // Histórico de baixas de materiais
            const botaoHistoricoBaixas = document.getElementById(
                'btnRelatorioHistoricoBaixas'
            );

            if (botaoHistoricoBaixas) {
                botaoHistoricoBaixas.addEventListener('click', () => {
                    gerarRelatorioHistoricoBaixas();
                });
            }

            const btnRelatorioPorFornecedor = document.getElementById(
                'btnRelatorioPorFornecedor'
            );

            if (btnRelatorioPorFornecedor) {
                btnRelatorioPorFornecedor.addEventListener('click', () => {
                    gerarRelatorioPorFornecedor();
                });
            }

    
});

    // Relatório de movimentações por período
    const botaoMovimentacoes = document.getElementById(
        'btnRelatorioMovimentacoesPeriodo'
    );

    if (botaoMovimentacoes) {
        botaoMovimentacoes.addEventListener('click', async () => {
            const mensagem = document.getElementById(
                'mensagemMovimentacoes'
            );

            const containerGrafico = document.getElementById(
                'containerGraficoMovimentacoes'
            );

            mensagem.innerHTML = `
                <div class="text-center py-2">
                    <div class="spinner-border spinner-border-sm text-success"></div>
                    <span class="text-muted small ms-2">
                        Carregando movimentações...
                    </span>
                </div>
            `;

            try {
                const resposta = await SIGEPAPI.requisicao(
                    '/gestao/movimentacoes-patrimoniais?periodo=30'
                );

                console.log('Resposta das movimentações:', resposta);

                if (!resposta.data || resposta.data.length === 0) {
                    mensagem.innerHTML = `
                        <div class="alert alert-secondary small mb-0">
                            Nenhuma movimentação patrimonial encontrada
                            nos últimos 30 dias.
                        </div>
                    `;

                    containerGrafico.classList.add('d-none');
                    return;
                }

                const movimentacoes = [...resposta.data];

                const ultimaPagina = resposta.last_page || 1;

                for (let pagina = 2; pagina <= ultimaPagina; pagina++) {
                    const dadosPagina = await SIGEPAPI.requisicao(
                        `/gestao/movimentacoes-patrimoniais?periodo=30&page=${pagina}`
                    );

                    movimentacoes.push(...(dadosPagina.data || []));
                }

                const obterNome = valor => {
                    if (!valor) return '—';

                    if (typeof valor === 'string') {
                        return valor;
                    }

                    return valor.nome
                        || valor.name
                        || valor.descricao
                        || '—';
                };

                const formatarData = valor => {
                    if (!valor) return '—';

                    const data = new Date(valor);

                    if (Number.isNaN(data.getTime())) {
                        return valor;
                    }

                    return data.toLocaleString('pt-BR');
                };

                mensagem.innerHTML = `
                    <div class="alert alert-success small mb-2">
                        <strong>Total de movimentações:</strong>
                        ${movimentacoes.length}
                        <span class="ms-2">Últimos 30 dias</span>
                    </div>

                    <div class="table-responsive">
                        <table class="table table-sm table-striped table-hover align-middle">
                            <thead>
                                <tr>
                                    <th>Data</th>
                                    <th>Tipo</th>
                                    <th>Bem / Item</th>
                                    <th>Tombo</th>
                                    <th>Qtd.</th>
                                    <th>Origem</th>
                                    <th>Destino</th>
                                    <th>Responsável</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${movimentacoes.map(movimentacao => {
                                    const bem = movimentacao.bem_patrimonial;

                                    const item = bem?.descricao || '—';

                                    const tombo = bem?.numero_tombo || '—';

                                    const origem = movimentacao.setor_origem?.nome || '—';

                                    const destino = movimentacao.setor_destino?.nome || '—';

                                    const responsavel = movimentacao.usuario?.name || '—';

                                    return `
                                        <tr>
                                            <td>
                                                ${formatarData(
                                                    movimentacao.data_movimentacao
                                                    || movimentacao.created_at
                                                )}
                                            </td>

                                            <td>${obterNome(movimentacao.tipo)}</td>
                                            <td>${item}</td>
                                            <td>${tombo}</td>
                                            <td>${movimentacao.quantidade ?? 1}</td>
                                            <td>${origem}</td>
                                            <td>${destino}</td>
                                            <td>${responsavel}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                `;

                containerGrafico.classList.remove('d-none');

            } catch (erro) {
                console.error('Erro ao carregar movimentações:', erro);

                mensagem.innerHTML = `
                    <div class="alert alert-danger small mb-0">
                        Não foi possível carregar as movimentações.
                    </div>
                `;

                containerGrafico.classList.add('d-none');
            }
        });
    }

async function gerarRelatorioEstoqueMateriais() {
    const resultado = document.getElementById(
        'resultadoRelatorioEstoqueMateriais'
    );

    try {
        resultado.innerHTML = `
            <div class="text-muted small">
                Carregando estoque de materiais...
            </div>
        `;

        const resposta = await SIGEPAPI.requisicao('/materiais');

        const materiais = [...(resposta.data || [])];
        const ultimaPagina = resposta.meta?.last_page || resposta.last_page || 1;

        for (let pagina = 2; pagina <= ultimaPagina; pagina++) {
            const dadosPagina = await SIGEPAPI.requisicao(
                `/materiais?page=${pagina}`
            );

            materiais.push(...(dadosPagina.data || []));
        }

        const materiaisConsumo = materiais.filter(
            material => material.categoria?.tipo === 'consumo'
        );

        const materiaisBaixoEstoque = materiaisConsumo.filter(material => {
            const quantidadeAtual = Number(
                material.estoque?.quantidade_atual ?? 0
            );

            const quantidadeMinima = Number(
                material.quantidade_minima ?? 0
            );

            return quantidadeAtual <= quantidadeMinima;
        });

        resultado.innerHTML = `
            <div class="alert alert-success mb-2">
                <strong>Materiais de consumo:</strong>
                ${materiaisConsumo.length}
                <br>
                <strong>Materiais no estoque mínimo ou abaixo:</strong>
                ${materiaisBaixoEstoque.length}
            </div>

            <div class="table-responsive">
                <table class="table table-sm table-striped align-middle">
                    <thead>
                        <tr>
                            <th>Material</th>
                            <th>Saldo</th>
                            <th>Unidade</th>
                            <th>Estoque mínimo</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${materiaisConsumo.map(material => {
                            const quantidadeAtual = Number(
                                material.estoque?.quantidade_atual ?? 0
                            );

                            const quantidadeMinima = Number(
                                material.quantidade_minima ?? 0
                            );

                            const estoqueBaixo =
                                quantidadeAtual <= quantidadeMinima;

                            return `
                                <tr>
                                    <td>${material.nome}</td>
                                    <td>
                                        <span class="${estoqueBaixo ? 'text-danger fw-bold' : ''}">
                                            ${quantidadeAtual}
                                        </span>
                                    </td>
                                    <td>${material.unidade_medida || '—'}</td>
                                    <td>${quantidadeMinima}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;

    } catch (erro) {
        console.error('Erro ao gerar relatório de estoque:', erro);

        resultado.innerHTML = `
            <div class="alert alert-danger mb-0">
                Não foi possível carregar o estoque de materiais.
            </div>
        `;
    }
}

async function gerarRelatorioHistoricoBaixas() {
    const resultado = document.getElementById(
        'resultadoRelatorioHistoricoBaixas'
    );

    try {
        resultado.innerHTML = `
            <div class="text-muted small">
                Carregando histórico de baixas...
            </div>
        `;

        const resposta = await SIGEPAPI.requisicao(
            '/gestao/movimentacoes-estoque?tipo=saida'
        );

        console.log('Resposta do histórico de baixas:', resposta);

        console.log(
            'Primeira movimentação:',
            resposta.data[0]
        );

        console.log(
            'Usuário responsável:',
            resposta.data[0]?.usuario
        );

        const movimentacoes = [...(resposta.data || [])];
        const ultimaPagina = resposta.last_page || resposta.meta?.last_page || 1;

        for (let pagina = 2; pagina <= ultimaPagina; pagina++) {
            const dadosPagina = await SIGEPAPI.requisicao(
                `/gestao/movimentacoes-estoque?tipo=saida&page=${pagina}`
            );

            movimentacoes.push(...(dadosPagina.data || []));
        }

        resultado.innerHTML = `
            <div class="alert alert-success mb-2">
                <strong>Total de baixas:</strong>
                ${movimentacoes.length}
            </div>

            <div class="table-responsive">
                <table class="table table-sm table-striped align-middle"
                    style="min-width: 650px;">
                    <thead>
                        <tr>
                            <th style="min-width: 130px;">Data e hora</th>
                            <th style="min-width: 120px;">Material</th>
                            <th style="min-width: 100px;">Quantidade</th>
                            <th style="min-width: 130px;">Responsável</th>
                            <th style="min-width: 180px;">Justificativa</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${movimentacoes.map(movimentacao => {
                            const data = movimentacao.data_movimentacao
                                ? new Date(movimentacao.data_movimentacao)
                                    .toLocaleString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })
                                : '—';

                            return `
                                <tr>
                                    <td>${data}</td>
                                    <td>${movimentacao.material?.nome || 'Material não informado'}</td>
                                    <td>${movimentacao.quantidade}</td>
                                    <td>${movimentacao.usuario?.name || 'Não informado'}</td>
                                    <td>${movimentacao.observacao || '—'}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;

    } catch (erro) {
        console.error('Erro ao gerar histórico de baixas:', erro);

        resultado.innerHTML = `
            <div class="alert alert-danger mb-0">
                Não foi possível carregar o histórico de baixas.
            </div>
        `;
    }
}

async function buscarTodasEntradasEstoque() {
    let todasEntradas = [];
    let pagina = 1;
    let ultimaPagina = 1;

    do {
        const resposta = await SIGEPAPI.requisicao(
            `/entradas-estoque?page=${pagina}`
        );

        if (!resposta || !Array.isArray(resposta.data)) {
            throw new Error('Não foi possível carregar as entradas de estoque.');
        }

        todasEntradas = todasEntradas.concat(resposta.data);

        ultimaPagina = resposta.last_page
            || resposta.meta?.last_page
            || 1;

        pagina++;
    } while (pagina <= ultimaPagina);

    return todasEntradas;
}

async function gerarRelatorioPorFornecedor() {
    const resultado = document.getElementById(
        'resultadoRelatorioPorFornecedor'
    );

    if (!resultado) return;

    resultado.innerHTML = `
        <div class="text-center py-3">
            <div class="spinner-border spinner-border-sm text-success"></div>
            <span class="text-muted small ms-2">
                Gerando relatório...
            </span>
        </div>
    `;

    try {
        const entradas = await buscarTodasEntradasEstoque();

        if (entradas.length === 0) {
            resultado.innerHTML = `
                <p class="text-muted small text-center py-3 mb-0">
                    Nenhuma entrada de estoque encontrada.
                </p>
            `;
            return;
        }

        const fornecedores = {};

        entradas.forEach(entrada => {
            const fornecedor = entrada.fornecedor;

            const nomeFornecedor = fornecedor
                ? fornecedor.nome_fantasia || fornecedor.razao_social
                : 'Fornecedor não informado';

            const cnpj = fornecedor?.cnpj || 'CNPJ não informado';

            if (!fornecedores[nomeFornecedor]) {
                fornecedores[nomeFornecedor] = {
                    cnpj,
                    entradas: [],
                    valorTotal: 0
                };
            }

            let valorEntrada = 0;

            const itens = (entrada.itens || []).map(item => {
                const quantidade = Number(item.quantidade) || 0;
                const valorUnitario = Number(item.valor_unitario) || 0;
                const subtotal = quantidade * valorUnitario;

                valorEntrada += subtotal;

                return {
                    nome: item.material?.nome || 'Material não identificado',
                    unidade: item.material?.unidade_medida || '',
                    quantidade,
                    valorUnitario,
                    subtotal
                };
            });

            fornecedores[nomeFornecedor].entradas.push({
                notaFiscal: entrada.numero_nota_fiscal || 'Não informada',
                data: entrada.data_entrada || '',
                itens,
                valorEntrada
            });

            fornecedores[nomeFornecedor].valorTotal += valorEntrada;
        });

        const formatarMoeda = valor =>
            Number(valor).toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });

        const formatarData = data => {
            if (!data) return 'Não informada';

            const partes = data.split('-');

            return partes.length === 3
                ? `${partes[2]}/${partes[1]}/${partes[0]}`
                : data;
        };

        let html = '';

        Object.entries(fornecedores).forEach(([nome, fornecedor]) => {
            html += `
                <div class="border rounded-3 p-3 mb-3">
                    <div class="d-flex justify-content-between
                                align-items-start flex-wrap gap-2 mb-2">
                        <div>
                            <h6 class="fw-bold mb-1">${nome}</h6>
                            <small class="text-muted">
                                ${fornecedor.cnpj}
                            </small>
                        </div>

                        <span class="badge bg-success-subtle text-success">
                            ${formatarMoeda(fornecedor.valorTotal)}
                        </span>
                    </div>
            `;

            fornecedor.entradas.forEach(entrada => {
                html += `
                    <div class="bg-light rounded-2 p-2 mb-2">
                        <div class="d-flex justify-content-between
                                    flex-wrap gap-1 mb-2">
                            <small class="fw-semibold">
                                Nota fiscal: ${entrada.notaFiscal}
                            </small>

                            <small class="text-muted">
                                ${formatarData(entrada.data)}
                            </small>
                        </div>

                        <div class="table-responsive">
                            <table class="table table-sm table-bordered
                                          bg-white mb-2">
                                <thead class="table-light">
                                    <tr>
                                        <th>Material</th>
                                        <th>Qtd.</th>
                                        <th>Valor unit.</th>
                                        <th>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                `;

                entrada.itens.forEach(item => {
                    html += `
                        <tr>
                            <td>${item.nome}</td>
                            <td>
                                ${item.quantidade}
                                ${item.unidade}
                            </td>
                            <td>${formatarMoeda(item.valorUnitario)}</td>
                            <td>${formatarMoeda(item.subtotal)}</td>
                        </tr>
                    `;
                });

                html += `
                                </tbody>
                            </table>
                        </div>

                        <div class="text-end">
                            <small class="fw-semibold">
                                Total da entrada:
                                ${formatarMoeda(entrada.valorEntrada)}
                            </small>
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
        });

        resultado.innerHTML = html;

    } catch (erro) {
        console.error('Erro ao gerar relatório por fornecedor:', erro);

        resultado.innerHTML = `
            <div class="alert alert-danger small mb-0">
                Não foi possível gerar o relatório por fornecedor.
                Verifique a conexão com a API.
            </div>
        `;
    }
}

// Exportação rápida de relatórios
document.addEventListener('DOMContentLoaded', () => {
    const botaoExportar = document.getElementById('btnExportarRapido');
    const seletorPeriodo = document.getElementById('periodoExportacaoRapida');
    const resultado = document.getElementById('resultadoExportacaoRapida');

    if (!botaoExportar || !seletorPeriodo || !resultado) {
        console.warn('Elementos da exportação rápida não encontrados.');
        return;
    }

    botaoExportar.addEventListener('click', async () => {
        const periodoSelecionado = seletorPeriodo.value;

        // O endpoint recebe o período em dias.
        const periodoDias = periodoSelecionado === 'ano'
            ? 365
            : Number(periodoSelecionado);

        botaoExportar.disabled = true;

        resultado.innerHTML = `
            <div class="text-center small text-muted py-2">
                <div class="spinner-border spinner-border-sm text-success"></div>
                Preparando arquivos...
            </div>
        `;

        try {
            const movimentacoes = [];
            let pagina = 1;
            let ultimaPagina = 1;

            do {
                const resposta = await SIGEPAPI.requisicao(
                    `/gestao/movimentacoes-patrimoniais?periodo=${periodoDias}&page=${pagina}`
                );

                if (!Array.isArray(resposta.data)) {
                    throw new Error('Formato inesperado da resposta da API.');
                }

                movimentacoes.push(...resposta.data);

                ultimaPagina = resposta.last_page
                    || resposta.meta?.last_page
                    || 1;

                pagina++;
            } while (pagina <= ultimaPagina);

            if (movimentacoes.length === 0) {
                resultado.innerHTML = `
                    <div class="alert alert-secondary small mb-0">
                        Não há movimentações para exportar neste período.
                    </div>
                `;
                return;
            }

            const obterTexto = valor => {
                if (valor === null || valor === undefined || valor === '') {
                    return '—';
                }

                if (typeof valor === 'object') {
                    return valor.nome
                        || valor.name
                        || valor.descricao
                        || '—';
                }

                return String(valor);
            };

            const linhas = movimentacoes.map(movimentacao => ({
                'Data': obterTexto(
                    movimentacao.data_movimentacao
                    || movimentacao.created_at
                    || movimentacao.data
                ),
                'Tipo': obterTexto(
                    movimentacao.tipo
                    || movimentacao.tipo_movimentacao
                ),
                'Bem / Item': obterTexto(
                    movimentacao.bem
                    || movimentacao.material
                    || movimentacao.nome
                    || movimentacao.descricao
                ),
                'Setor de origem': obterTexto(
                    movimentacao.setor_origem
                    || movimentacao.origem
                ),
                'Setor de destino': obterTexto(
                    movimentacao.setor_destino
                    || movimentacao.destino
                ),
                'Responsável': obterTexto(
                    movimentacao.usuario
                    || movimentacao.responsavel
                ),
                'Quantidade': obterTexto(movimentacao.quantidade),
                'Observação': obterTexto(
                    movimentacao.observacao
                    || movimentacao.justificativa
                )
            }));

            // Gerar Excel
            if (!window.XLSX) {
                throw new Error('Biblioteca XLSX não foi carregada.');
            }

            const planilha = XLSX.utils.json_to_sheet(linhas);
            const livro = XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                livro,
                planilha,
                'Movimentações'
            );

            XLSX.writeFile(
                livro,
                `sigep_movimentacoes_${periodoDias}_dias.xlsx`
            );

            // Gerar PDF
            if (!window.jspdf || !window.jspdf.jsPDF) {
                throw new Error('Biblioteca jsPDF não foi carregada.');
            }

            const { jsPDF } = window.jspdf;
            const documento = new jsPDF({
                orientation: 'landscape'
            });

            documento.setFontSize(16);
            documento.text('SIGEP - Movimentações Patrimoniais', 14, 15);

            documento.setFontSize(10);
            documento.text(
                `Período: ${periodoDias} dias | Registros: ${linhas.length}`,
                14,
                22
            );

            documento.autoTable({
                startY: 28,
                head: [Object.keys(linhas[0])],
                body: linhas.map(linha => Object.values(linha)),
                styles: {
                    fontSize: 8,
                    cellPadding: 2
                },
                headStyles: {
                    fillColor: [25, 135, 84]
                }
            });

            documento.save(
                `sigep_movimentacoes_${periodoDias}_dias.pdf`
            );

            resultado.innerHTML = `
                <div class="alert alert-success small mb-0">
                    Exportação concluída: ${linhas.length} movimentação(ões).
                    Os arquivos PDF e Excel foram gerados.
                </div>
            `;

        } catch (erro) {
            console.error('Erro na exportação rápida:', erro);

            resultado.innerHTML = `
                <div class="alert alert-danger small mb-0">
                    Não foi possível exportar os relatórios.
                    Verifique o Console (F12) para mais detalhes.
                </div>
            `;
        } finally {
            botaoExportar.disabled = false;
        }
    });
});