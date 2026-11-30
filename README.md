# SIGEP - Sistema de Gestão Patrimonial do IFNMG - Campus Almenara

Sistema de gestão patrimonial desenvolvido para o IFNMG - Campus
Almenara. Este documento orienta a instalação e execução do projeto em
uma máquina local com **Windows** ou **Linux**.

> **Atenção:** o SIGEP é executado localmente para desenvolvimento,
> demonstração e testes. Para disponibilizá-lo em uma rede institucional
> ou na internet, é necessário configurar um servidor e revisar as
> configurações de segurança.

## 1. Componentes

-   **Backend/API:** Laravel (PHP).
-   **Banco de dados:** MySQL.
-   **Frontend:** HTML, CSS, Bootstrap e JavaScript, consumindo a API.
-   **Endereço local da API:** `http://127.0.0.1:8000/api`.

O frontend e o backend podem estar em pastas separadas. Os comandos
abaixo devem ser executados dentro da pasta correspondente.

## 2. Requisitos

Instale os seguintes componentes:

-   Git, para clonar o repositório.
-   PHP em uma versão compatível com o `composer.json` do projeto.
-   Composer.
-   MySQL (por exemplo, instalado pelo XAMPP no Windows ou pelo pacote
    da distribuição Linux).
-   Um navegador atualizado.
-   Visual Studio Code (opcional, recomendado).

Confira as versões instaladas:

``` bash
php -v
composer --version
mysql --version
```

No Windows, os comandos podem ser executados no PowerShell ou no
terminal integrado do VS Code. Certifique-se de que PHP, Composer e
MySQL estejam disponíveis no `PATH`, ou utilize os caminhos fornecidos
pela instalação local.

## 3. Obter o projeto

Clone o repositório:

``` bash
git clone <URL_DO_REPOSITORIO>
cd <PASTA_DO_PROJETO>
```

Se o projeto já estiver no computador, abra a pasta do projeto no VS
Code.

## 4. Preparar o banco de dados MySQL

Inicie o serviço MySQL.

Crie um banco de dados para o SIGEP. No terminal do MySQL ou no
phpMyAdmin, execute:

``` sql
CREATE DATABASE sigep
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
```

Se o banco já existir, não é necessário criá-lo novamente.

## 5. Instalar e configurar o backend Laravel

Entre na pasta do backend, onde estão os arquivos `artisan` e
`composer.json`.

### Windows (PowerShell)

``` powershell
composer install
Copy-Item .env.example .env
```

### Linux

``` bash
composer install
cp .env.example .env
```

Se o arquivo `.env` já estiver configurado, **não o sobrescreva**.
Edite-o e informe os dados da conexão MySQL:

``` dotenv
APP_NAME=SIGEP
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=sigep
DB_USERNAME=SEU_USUARIO_MYSQL
DB_PASSWORD=SUA_SENHA_MYSQL
```

Substitua `DB_USERNAME` e `DB_PASSWORD` pelos dados da instalação local
do MySQL. Em instalações locais, o usuário pode variar; não presuma que
seja sempre `root` ou que não tenha senha.

Gere a chave da aplicação:

``` bash
php artisan key:generate
```

Execute as migrações e, se o projeto possuir seeders configurados,
carregue os dados iniciais:

``` bash
php artisan migrate --seed
```

> Se o banco já tiver sido preparado anteriormente, avalie o estado das
> migrações antes de executar comandos que apaguem ou recriem tabelas.
> **Não utilize `migrate:fresh` em um banco com dados que deseja
> preservar.**

### Iniciar a API

Na pasta do backend:

``` bash
php artisan serve
```

Por padrão, a API ficará disponível em:

``` text
http://127.0.0.1:8000
```

Mantenha esse terminal aberto enquanto estiver usando o sistema.

## 6. Configurar e executar o frontend

Abra a pasta do frontend. Localize o arquivo JavaScript de configuração
da API e confirme que a URL base está apontando para o backend local:

``` javascript
const API_BASE_URL = 'http://127.0.0.1:8000/api';
```

Ajuste o endereço caso a API esteja sendo executada em outra porta ou
host. Se o projeto utiliza a configuração global `SIGEPAPI`, confirme
que ela está carregando essa URL.

### Executar no navegador

Uma opção simples é abrir a pasta do frontend no Visual Studio Code e
iniciar o **Live Server** em uma página HTML inicial do sistema.

Também é possível servir os arquivos estáticos pelo terminal, a partir
da pasta do frontend:

``` bash
python -m http.server 5500
```

No Windows, se o comando `python` não estiver disponível, tente:

``` powershell
py -m http.server 5500
```

Acesse no navegador o endereço:

``` text
http://127.0.0.1:5500
```

Abra a página inicial do frontend, se ela não for carregada
automaticamente. Não feche o terminal que está servindo os arquivos.

> Se o navegador apresentar erro de CORS, verifique a configuração de
> CORS do Laravel e permita a origem local utilizada pelo frontend (por
> exemplo, `http://127.0.0.1:5500` ou a origem do Live Server). Não
> desative a proteção CORS do navegador.

## 7. Acessar o sistema

1.  Inicie o MySQL.
2.  Inicie a API Laravel com `php artisan serve`.
3.  Inicie o frontend pelo Live Server ou servidor local.
4.  Acesse a URL do frontend no navegador.
5.  Entre com uma conta cadastrada no sistema.

As contas iniciais, caso sejam criadas por seeders, devem ser conferidas
nos arquivos de seed do projeto ou com o responsável pela instalação.
Não compartilhe senhas em repositórios públicos.

## 8. Perfis de acesso

O sistema possui perfis de acesso, conforme as permissões configuradas
no backend:

-   **Administrador:** acesso às funcionalidades administrativas
    autorizadas.
-   **Gestor de Almoxarifado:** gestão de estoque e operações
    patrimoniais autorizadas.
-   **Servidor:** acesso às funcionalidades destinadas ao servidor, como
    solicitações.

As opções exibidas e as operações permitidas dependem do perfil
associado à conta.

## 9. Executar os testes

Na pasta do backend:

``` bash
php artisan test
```

Os testes utilizam o ambiente de teste configurado no projeto. A chave
de aplicação usada pelo PHPUnit deve estar configurada no `phpunit.xml`
ou no ambiente de testes.

Não utilize credenciais reais de produção nos testes.

## 10. Solução de problemas

### `php` ou `composer` não é reconhecido

Verifique se PHP e Composer estão instalados e configurados no `PATH`.
Feche e reabra o terminal após alterar as variáveis de ambiente.

### Erro de conexão com MySQL

-   Confirme que o serviço MySQL está iniciado.
-   Confira `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` e
    `DB_PASSWORD` no `.env`.
-   Verifique se o banco `sigep` foi criado.

### Erro de chave da aplicação

Execute na pasta do backend:

``` bash
php artisan key:generate
```

### Erro de dependências ou extensões PHP

Execute:

``` bash
composer install
```

Se o Composer indicar uma extensão PHP ausente, habilite ou instale a
extensão solicitada para a versão do PHP utilizada. Consulte também os
requisitos declarados no `composer.json`.

### O frontend não consegue acessar a API

-   Confirme que `php artisan serve` está em execução.
-   Verifique se a URL base está correta e termina em `/api`.
-   Confira os erros no Console e na aba Network do navegador.
-   Verifique a configuração de CORS do Laravel.

### Porta já está em uso

Inicie o Laravel em outra porta:

``` bash
php artisan serve --port=8001
```

Nesse caso, atualize também a URL base da API no frontend para
`http://127.0.0.1:8001/api`.

## 11. Encerrar o sistema

Para parar os servidores locais, volte aos terminais em que a API e o
frontend estão sendo executados e pressione:

``` text
Ctrl + C
```

Depois, pare o serviço MySQL se não for mais utilizá-lo.

## 12. Segurança e boas práticas

-   Não envie o arquivo `.env` para o Git.
-   Não publique senhas, tokens ou chaves de acesso.
-   Utilize contas de teste para demonstrações.
-   Mantenha o PHP e as dependências atualizados.
-   Não exponha o servidor de desenvolvimento `php artisan serve`
    diretamente à internet.
-   Antes de alterar ou apagar dados, faça backup do banco de dados.
