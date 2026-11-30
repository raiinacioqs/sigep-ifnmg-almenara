document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('solicitacaoForm');

    // Carregar setores do banco de dados
    
    async function carregarSetores() {
        const selectSetor = document.getElementById('setor');

        if (!selectSetor) return;

        try {
            const resposta = await fetch(
                'http://api.sigep.local/api/setores-publicos',
                {
                    headers: {
                        'Accept': 'application/json'
                    }
                }
            );

            if (!resposta.ok) {
                throw new Error('Não foi possível carregar os setores.');
            }

            const setores = await resposta.json();

            selectSetor.innerHTML = `
                <option value="">Selecione seu setor</option>
            `;

            setores.forEach(setor => {
                const option = document.createElement('option');

                option.value = setor.id;
                option.textContent = setor.sigla
                    ? `${setor.nome} (${setor.sigla})`
                    : setor.nome;

                selectSetor.appendChild(option);
            });

        } catch (erro) {
            console.error('Erro ao carregar setores:', erro);

            selectSetor.innerHTML = `
                <option value="">Erro ao carregar setores</option>
            `;
        }
    }

    // Chama a função assim que a página carregar
    carregarSetores();


    
    // Envio da solicitação de acesso
    
    if (form) {
        form.addEventListener('submit', async function (event) {
            event.preventDefault();
            event.stopPropagation();

            if (!form.checkValidity()) {
                form.classList.add('was-validated');
                return;
            }

            const dadosSolicitacao = {
                nome_completo: document.getElementById('nome').value.trim(),
                email_institucional: document.getElementById('email').value.trim(),
                siape: document.getElementById('siape').value.trim(),
                setor_id: Number(document.getElementById('setor').value),
                role_id: Number(document.getElementById('perfil').value)
            };

            try {
                const resposta = await fetch(
                    'http://api.sigep.local/api/solicitacoes-acesso',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify(dadosSolicitacao)
                    }
                );

                if (resposta.ok) {
                    alert(
                        'Solicitação enviada com sucesso! O administrador irá analisar o seu pedido.'
                    );

                    form.reset();
                    form.classList.remove('was-validated');

                }  else {
                    const erroServidor = await resposta.json();

                    let mensagem = erroServidor.message || 'Erro desconhecido.';

                    if (erroServidor.errors) {
                        const detalhes = Object.values(erroServidor.errors)
                            .flat()
                            .join('\n');

                        mensagem += '\n\n' + detalhes;
                    }

    alert(`Não foi possível concluir a solicitação:\n\n${mensagem}`);
}

            } catch (erro) {
                console.error('Erro de conexão com o servidor:', erro);

                alert(
                    'O serviço está indisponível no momento. Tente novamente em alguns minutos.'
                );
            }
        });
    }
});