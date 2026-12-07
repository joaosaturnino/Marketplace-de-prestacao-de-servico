# Instalação e configuração

Este guia mostra como preparar o ambiente local para rodar API, web, mobile e banco de dados.

## Pré-requisitos

- Node.js compatível com o projeto.
- MySQL em execução.
- npm.
- Expo Go no celular, caso vá testar o app mobile.

## Instalar dependências

Na raiz do projeto:

```bash
npm install
```

## Configurar API

Copie o arquivo de exemplo:

```bash
copy server\.env.example server\.env
```

Edite `server/.env`:

```env
NODE_ENV=development
PORT=3333
CLIENT_URLS=http://localhost:4173,http://localhost:4174,http://localhost:5173,http://127.0.0.1:4173,http://127.0.0.1:4174,http://127.0.0.1:5173,http://SEU_IP_LOCAL:4173,http://SEU_IP_LOCAL:8082
JWT_SECRET=troque-por-uma-chave-longa-e-aleatoria
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=prestacao_servicos
DB_POOL_SIZE=10
DB_CONNECT_TIMEOUT_MS=10000
DB_FALLBACK_HOST=
DB_SSL=false
DB_SSL_REJECT_UNAUTHORIZED=true
```

Em desenvolvimento, `LOAD_DEMO_DATA=true` cria as contas de teste. Em produção, esses dados são desativados automaticamente. Para inicializar um banco de produção vazio, configure temporariamente `BOOTSTRAP_ADMIN_EMAIL` e uma `BOOTSTRAP_ADMIN_PASSWORD` com pelo menos 12 caracteres, incluindo maiúscula, minúscula, número e símbolo; remova essas variáveis após o primeiro `db:init`.

Substitua `SEU_IP_LOCAL` pelo IP da máquina quando precisar acessar a API de outro dispositivo da rede.

Em produção, `DB_SSL=true` é obrigatório. Mantenha `DB_SSL_REJECT_UNAUTHORIZED=true` para verificar o certificado do servidor MySQL; desative a verificação somente em infraestrutura privada controlada e com avaliação de risco documentada.

## Configurar mobile

Copie o arquivo de exemplo:

```bash
copy mobile\.env.example mobile\.env
```

Exemplo:

```env
EXPO_PUBLIC_API_URL=https://api.example.com/api
EXPO_PUBLIC_WEB_URL=http://SEU_IP_LOCAL:4173
```

Use o IP da máquina na rede local, não `localhost`, quando testar em celular físico.

## Inicializar banco

```bash
npm run db:init
```

Esse comando executa o script `server/scripts/init-db.js`, criando tabelas e dados iniciais. Planos de referência são sempre carregados; usuários e serviços demonstrativos dependem de `LOAD_DEMO_DATA`.

Para aplicar somente as migrações versionadas pendentes no banco já existente, sem importar dados demonstrativos, execute:

```bash
npm run db:migrate
```

## Rodar API e web juntos

```bash
npm run dev
```

Isso inicia:

- API em `http://localhost:3333/api`
- web em `http://localhost:4173`

## Rodar somente API

```bash
npm run dev --workspace server
```

## Rodar somente web

```bash
npm run dev --workspace client
```

## Rodar mobile

```bash
npm run mobile
```

Abra o QR Code no Expo Go.

## Erro comum: porta 3333 em uso

Se aparecer:

```txt
Porta 3333 já está em uso.
```

significa que já existe outra API rodando. Feche o terminal antigo ou use outra porta com a variável `PORT`.

## Erro comum: CORS

Se o navegador bloquear requisições, confira se o endereço da web está em `CLIENT_URLS` no `server/.env`.

Exemplo para rede local:

```env
CLIENT_URLS=http://localhost:4173,http://172.16.0.81:4173,http://172.16.0.81:8082
```
