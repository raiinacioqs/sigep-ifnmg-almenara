# SIGEP — Sistema de Gestão Patrimonial do IFNMG – Campus Almenara

Sistema acadêmico para apoiar a gestão de materiais, estoque, bens patrimoniais, setores e movimentações do IFNMG – Campus Almenara. O projeto possui front-end próprio e uma **API REST própria**, desenvolvida em Laravel, com persistência em MySQL.

> **Status:** projeto em desenvolvimento/testes. Não utilizar em produção sem configuração e revisão de segurança, HTTPS, backups e permissões.

## 1. Funcionalidades

- Autenticação e encerramento de sessão;
- Cadastros e consultas de categorias, setores, materiais, fornecedores, usuários e bens patrimoniais;
- Registro de entrada de materiais de consumo e consulta de estoque;
- Solicitações de retirada por servidores;
- Atendimento de solicitações pelo gestor do almoxarifado;
- Atualização e consulta de movimentações patrimoniais.

## 2. Perfis

- **Servidor:** consulta itens disponíveis e registra solicitações conforme suas permissões.
- **Gestor do Almoxarifado:** acompanha e atende solicitações e executa operações relacionadas ao almoxarifado.
- **Administrador:** administra cadastros e usuários.

Utilize contas de teste previamente criadas. Este README não define credenciais padrão.

## 3. Regras de negócio principais

### Solicitação de retirada

1. O servidor autenticado seleciona o item e informa os dados solicitados pelo formulário (por exemplo, quantidade, justificativa e data necessária).
2. O setor de destino é obtido pelo cadastro do usuário; não é escolhido livremente no formulário.
3. A solicitação é registrada como **Pendente**.
4. O gestor do almoxarifado pode visualizar e atender a solicitação.

### Atendimento de bem patrimonial

Ao atender uma solicitação de bem patrimonial, o sistema registra o atendimento, atualiza o setor atual do bem para o setor do servidor solicitante e registra a movimentação patrimonial no histórico. Portanto, o atendimento não se limita a alterar o status da solicitação: também atualiza o controle do bem.

### Entrada de materiais de consumo

O usuário autorizado registra a entrada, seleciona fornecedor e materiais, informa quantidades e valores requeridos pelo formulário; a entrada é persistida e o estoque é atualizado conforme a operação.

## 4. Tecnologias

- PHP e Laravel (API REST);
- Laravel Sanctum (autenticação por token);
- MySQL;
- HTML, CSS, JavaScript e Bootstrap (front-end);
- Apache (XAMPP no Windows ou LAMPP no Linux).

A versão de PHP exigida deve ser conferida em `backend/composer.json` e `composer.lock`. O projeto foi testado localmente com PHP 8.2.12.

## 5. Programas necessários

1. **XAMPP para Windows** ou **LAMPP/XAMPP para Linux**, com Apache, PHP e MySQL/MariaDB;
2. **Composer**;
3. **Git** (caso clone o repositório);
4. Navegador atualizado;
5. Editor de código, recomendado Visual Studio Code.

Verifique as extensões PHP exigidas pelo Laravel e pelos pacotes do projeto, como `fileinfo`, `mbstring`, `openssl`, `pdo_mysql`, `tokenizer`, `xml`, `ctype`, `curl` e `intl` quando exigida.

## 6. Instalação no Windows (XAMPP)

### 6.1 Iniciar serviços

Instale o XAMPP, abra o Control Panel e inicie **Apache** e **MySQL**. Instale o Composer para Windows.

### 6.2 Obter o projeto e instalar dependências

Clone o repositório ou copie a pasta do projeto. Exemplo:

```powershell
cd C:\caminho\para\sigep-ifnmg\backend
composer install
```

Se não existir `.env`, crie a partir do exemplo:

```powershell
Copy-Item .env.example .env
```

Gere a chave da aplicação:

```powershell
php artisan key:generate
```

### 6.3 Criar e configurar o banco

No phpMyAdmin (`http://localhost/phpmyadmin`), crie o banco:

```sql
CREATE DATABASE sigep_ifnmg
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Configure o `.env` do backend com os dados locais, por exemplo:

```dotenv
APP_NAME=SIGEP
APP_ENV=local
APP_DEBUG=true
APP_URL=http://api.sigep.local

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=sigep_ifnmg
DB_USERNAME=root
DB_PASSWORD=
```

Use as credenciais do seu MySQL. Senha vazia é apenas exemplo de instalação local padrão; não use em produção.

### 6.4 Criar tabelas e dados iniciais

```powershell
php artisan config:clear
php artisan migrate
php artisan db:seed
```

Execute `db:seed` somente se os seeders estiverem preparados e você desejar os dados iniciais. Verifique antes se eles podem ser executados novamente.

> **Cuidado:** `php artisan migrate:fresh` apaga as tabelas e recria o banco. Não execute em uma base com dados que deseja preservar.

### 6.5 Servir a API

Para teste local rápido:

```powershell
php artisan serve
```

A API fica, por padrão, em `http://127.0.0.1:8000`. Configure o front-end para usar essa URL como base.

Se utilizar os domínios locais `api.sigep.local` e `sigep.local`, configure os VirtualHosts do Apache para apontar, respectivamente, para `backend/public` e para a pasta do front-end. O DocumentRoot do Laravel deve ser **`backend/public`**, nunca a raiz do projeto.

## 7. Instalação no Linux (LAMPP)

Os exemplos consideram LAMPP instalado em `/opt/lampp`; ajuste os caminhos conforme sua máquina.

### 7.1 Iniciar serviços

```bash
sudo /opt/lampp/lampp start
```

Confirme que Apache e MySQL/MariaDB estão ativos. Instale Git e Composer conforme sua distribuição.

### 7.2 Dependências e configuração

```bash
cd /caminho/para/sigep-ifnmg/backend
composer install
cp .env.example .env
php artisan key:generate
```

Se `.env` já existir, não o sobrescreva; apenas confira as configurações.

### 7.3 Banco de dados

Crie o banco `sigep_ifnmg` no phpMyAdmin ou no cliente MySQL:

```sql
CREATE DATABASE sigep_ifnmg
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Configure no `.env` os campos `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=sigep_ifnmg`, `DB_USERNAME` e `DB_PASSWORD` conforme seu ambiente.

Depois execute:

```bash
php artisan config:clear
php artisan migrate
php artisan db:seed
```

Execute os seeders apenas após conferir o conteúdo. Não use `migrate:fresh` se houver dados a preservar.

### 7.4 Permissões e servidor

O usuário do Apache/PHP precisa de permissão de escrita em `storage/` e `bootstrap/cache/`. O usuário pode ser `daemon` (LAMPP) ou `www-data` (Apache do sistema); confirme conforme a instalação. Evite `chmod -R 777`.

Para teste rápido:

```bash
php artisan serve
```

Ou configure um VirtualHost apontando o domínio da API para `backend/public`, com `mod_rewrite` habilitado e acesso ao `.htaccess` de `public`.

## 8. Configuração do front-end e API

O front-end deve apontar para a URL correta da API. Procure a configuração `SIGEPAPI.baseURL` (ou equivalente) no JavaScript e ajuste:

- Laravel com `artisan serve`: `http://127.0.0.1:8000/api`;
- VirtualHost local: `http://api.sigep.local/api`.

Configure CORS no Laravel para permitir a origem do front-end. Se os hosts forem diferentes, o navegador poderá bloquear chamadas sem CORS adequado. Faça login pelo sistema para obter o token; nunca compartilhe tokens ou senhas.

## 9. Roteiro de teste

1. Entre como Administrador e confira usuários, setores e categorias.
2. Cadastre ou consulte materiais e fornecedores.
3. Registre uma entrada de materiais de consumo.
4. Confira o saldo na tela de estoque.
5. Entre como Servidor e registre uma solicitação.
6. Confirme que ela aparece como **Pendente**.
7. Entre como Gestor do Almoxarifado e atenda a solicitação.
8. Para bem patrimonial, confira se o setor atual mudou para o setor do solicitante.
9. Consulte o histórico e confirme o registro da movimentação.

Para demonstrar a regra de negócio, use o fluxo: **Servidor → solicitação pendente → Gestor atende → bem muda de setor → movimentação aparece no histórico**.

Na aba Network/Rede do navegador, é possível conferir as requisições HTTP. Durante os testes do projeto, foram observados `201 Created` em operações de criação e `200 OK` em consultas, edições e atendimento; o código exato depende do endpoint.

## 10. Problemas comuns

### MySQL não conecta

- Confirme que o serviço MySQL está iniciado;
- Confira host, porta, banco, usuário e senha no `.env`;
- Confirme que o banco foi criado;
- Após alterar `.env`, execute `php artisan config:clear`.

### Tabela não encontrada / `no such table`

Confirme que o Laravel está usando a conexão e o banco corretos:

```bash
php artisan tinker
```

No Tinker:

```php
DB::connection()->getName();
DB::connection()->getDatabaseName();
Schema::hasTable('personal_access_tokens');
```

Neste projeto, espera-se `mysql`, o banco configurado e `true` para a tabela de tokens após as migrations.

### 401 Unauthorized

A sessão/token pode ter expirado. Saia e entre novamente. Não compartilhe o token.

### 403 Forbidden

O usuário pode não ter permissão para a funcionalidade. Confira o perfil e as permissões.

### 422 Unprocessable Entity

A API rejeitou dados por validação. Confira campos obrigatórios e a resposta de validação.

### 500 Server Error

Confira o log do Laravel:

PowerShell:

```powershell
Get-Content .\storage\logs\laravel.log -Tail 50
```

Linux:

```bash
tail -n 50 storage/logs/laravel.log
```

Verifique também se o Apache aponta para a aplicação correta e se está lendo o `.env` esperado.

### Configuração antiga após alterar `.env`

```bash
php artisan config:clear
php artisan cache:clear
```

Se estiver usando VirtualHost, reinicie o Apache e faça login novamente.

## 11. Segurança antes de produção

- `APP_DEBUG=false` e ambiente de produção configurado;
- HTTPS;
- Credenciais fortes e privilégios mínimos no banco;
- CORS limitado às origens autorizadas;
- Rate limiting;
- Arquivos enviados protegidos e armazenados fora de diretórios públicos quando necessário;
- Backups e teste de restauração;
- Revisão de permissões por perfil;
- Não publicar `.env`, tokens, senhas ou logs com dados sensíveis.

## 12. Estrutura ilustrativa

Os nomes exatos podem variar conforme o repositório:

```text
sigep-ifnmg/
├── backend/
│   ├── app/Http/Controllers/
│   ├── app/Models/
│   ├── routes/api.php
│   ├── database/migrations/
│   ├── database/seeders/
│   ├── public/
│   ├── storage/
│   ├── composer.json
│   └── artisan
└── frontend/
    └── arquivos HTML, CSS e JavaScript
```

## 13. Recomendações para quem testar

- Use somente dados de teste;
- Confirme que cada usuário está associado ao setor correto;
- Para testar transferência, use um bem de teste e um servidor de setor diferente do setor atual do bem;
- Após atender, confira status, setor atualizado e histórico;
- Não execute comandos que apaguem o banco sem backup;
- Ao reportar um problema, informe perfil, passos para reproduzir, horário e resposta HTTP; não inclua senhas nem tokens.

---

**Projeto acadêmico:** SIGEP — Sistema de Gestão Patrimonial do IFNMG – Campus Almenara.
