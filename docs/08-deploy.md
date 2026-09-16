# Deploy e publicação

Este guia resume os cuidados para publicar API, web e mobile.

## Checklist antes de publicar

- Definir `NODE_ENV=production`.
- Trocar `JWT_SECRET` por uma chave forte.
- Configurar banco MySQL de produção.
- Ajustar `CLIENT_URLS` com os domínios reais.
- Remover ou trocar contas de teste.
- Ativar HTTPS.
- Configurar backup do banco.
- Testar login, contratação, pagamento, boletos, planos, suporte e saques.

## API

Exemplo de variáveis:

```env
NODE_ENV=production
PORT=3333
CLIENT_URLS=https://seudominio.com.br,https://app.seudominio.com.br
JWT_SECRET=troque-por-uma-chave-forte
DB_HOST=host-do-banco
DB_PORT=3306
DB_USER=usuario
DB_PASSWORD=senha
DB_NAME=prestacao_servicos
DB_POOL_SIZE=10
```

Comando de inicialização:

```bash
npm run start --workspace server
```

## Web

Gerar build:

```bash
npm run build --workspace client
```

Publicar o conteúdo de:

```txt
client/build
```

Como a aplicação usa rotas/hash no navegador, configure o servidor web para entregar o arquivo principal da aplicação quando necessário.

## Mobile

Antes de gerar uma versão mobile, configure:

```env
EXPO_PUBLIC_API_URL=https://api.seudominio.com.br/api
EXPO_PUBLIC_WEB_URL=https://seudominio.com.br
```

Depois valide o app em ambiente real, principalmente:

- login;
- listagem de serviços;
- criação de solicitação;
- pagamentos;
- chamados;
- navegação por perfil.

## Banco de dados

Em produção, execute migrações com cuidado:

```bash
npm run db:init
```

Antes de qualquer alteração estrutural:

- faça backup;
- teste em homologação;
- registre data, responsável e objetivo da alteração;
- confira se a API nova é compatível com a estrutura do banco.

## Segurança

- Nunca versionar arquivos `.env`.
- Nunca usar `JWT_SECRET` de desenvolvimento.
- Usar HTTPS em todos os acessos externos.
- Restringir origens no CORS.
- Restringir acesso direto ao banco.
- Monitorar erros `401`, `403` e `500`.

## Monitoramento

Rota de saúde:

```txt
GET /api/health
```

Itens para acompanhar:

- disponibilidade da API;
- falhas de login;
- erros de CORS;
- falhas em boletos e pagamentos;
- saques pendentes;
- chamados sem resposta;
- tempo de resposta das rotas administrativas.
