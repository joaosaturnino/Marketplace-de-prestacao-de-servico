# Deploy e publicação

Este guia resume os cuidados para publicar API, web e mobile.

## Checklist antes de publicar

- Definir `NODE_ENV=production`.
- Trocar `JWT_SECRET` por uma chave forte.
- Usar no mínimo 32 bytes aleatórios em `JWT_SECRET` e `METRICS_TOKEN`; a API recusa produção com valores curtos ou de exemplo.
- Configurar apenas URLs HTTPS em `CLIENT_URLS`, `PUBLIC_API_URL` e `PUBLIC_WEB_URL`.
- Manter `VITE_ENABLE_DEMO_ACCESS=false` e `EXPO_PUBLIC_ENABLE_DEMO_ACCESS=false` nos builds públicos.
- Manter `LOAD_DEMO_DATA=false`; bancos vazios exigem credenciais fortes em `BOOTSTRAP_ADMIN_EMAIL` e `BOOTSTRAP_ADMIN_PASSWORD` somente durante a inicialização.
- Configurar banco MySQL de produção.
- Ativar `DB_SSL=true` e manter `DB_SSL_REJECT_UNAUTHORIZED=true` para criptografar e validar a conexão MySQL.
- Ajustar `CLIENT_URLS` com os domínios reais.
- Confirmar que nenhuma conta de teste foi carregada no banco de produção.
- Ativar HTTPS.
- Configurar backup do banco.
- Testar login, contratação, pagamento, boletos, planos, suporte e saques.
- Testar ativação e login com 2FA em um aplicativo autenticador real.
- Configurar credenciais apenas para integrações habilitadas no painel administrativo.

## API

Exemplo de variáveis:

```env
NODE_ENV=production
PORT=3333
RUN_MIGRATIONS_ON_STARTUP=false
PAYMENT_RECONCILIATION_INTERVAL_MS=300000
METRICS_TOKEN=gere-um-token-longo-e-aleatorio
TRUST_PROXY_HOPS=1
CLIENT_URLS=https://seudominio.com.br,https://app.seudominio.com.br
JWT_SECRET=troque-por-uma-chave-forte
DB_HOST=host-do-banco
DB_PORT=3306
DB_USER=usuario
DB_PASSWORD=senha
DB_NAME=prestacao_servicos
DB_POOL_SIZE=10
DB_CONNECT_TIMEOUT_MS=10000
DB_FALLBACK_HOST=

# Preencha conforme os provedores escolhidos no painel
PUBLIC_API_URL=https://api.seudominio.com.br
PUBLIC_WEB_URL=https://seudominio.com.br
MERCADO_PAGO_ACCESS_TOKEN=
MERCADO_PAGO_WEBHOOK_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=É pra já <noreply@seudominio.com.br>
RESEND_API_KEY=
EXPO_ACCESS_TOKEN=
FIREBASE_CREDENTIALS_PATH=
```

O provedor selecionado em **Configurações** só é ativado quando as credenciais correspondentes existem. Para pagamentos, configure também as URLs públicas HTTPS e o segredo de assinatura do webhook. Cadastre no Mercado Pago a URL `https://api.seudominio.com.br/api/webhooks/payments/mercado-pago` ou, na Stripe, `https://api.seudominio.com.br/api/webhooks/payments/stripe`. Use `SMTP` ou `RESEND` para email e `EXPO` para push. O modo desabilitado mantém apenas a central interna de notificações.

`PAYMENT_RECONCILIATION_INTERVAL_MS` controla a conferência automática de cobranças pendentes. Use no mínimo `60000`; o valor `300000` executa a cada cinco minutos e `0` desativa a rotina.

Configure `METRICS_TOKEN` em produção e use `Authorization: Bearer <token>` ao coletar `GET /api/metrics`. As sondas de infraestrutura devem usar `/api/health/live` para processo ativo e `/api/health/ready` para confirmar também o banco e as integrações.

Defina `TRUST_PROXY_HOPS=1` somente quando a API estiver realmente atrás de um proxy reverso conhecido. Em acesso direto, mantenha a variável vazia para impedir falsificação do IP usado em auditoria e rate limit.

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

Depois da implantação da integração financeira, valide a estrutura sem alterar dados:

```bash
npm run db:verify-payments
```

Antes de qualquer alteração estrutural:

- faça backup;
- teste em homologação;
- registre data, responsável e objetivo da alteração;
- confira se a API nova é compatível com a estrutura do banco.

Na publicação, execute `npm run db:migrate` em uma etapa controlada e depois `npm run db:migrate:check`. Em produção, mantenha `RUN_MIGRATIONS_ON_STARTUP=false`; a API falhará de forma segura se houver migrações pendentes ou checksums divergentes.

No Windows, um backup manual pode ser criado com:

```bash
npm run db:backup
```

O comando usa `mysqldump`, grava em `backups/`, remove arquivos parciais em caso de falha e cria um manifesto com tamanho e checksum SHA-256. Backups e manifestos com mais de 14 dias são removidos em conjunto. Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME` no ambiente antes da execução.

Depois de gerar o arquivo, valide o backup mais recente:

```bash
npm run db:backup:verify
```

Para validar um arquivo específico dentro de `backups/`:

```bash
npm run db:backup:verify -- --file backups/NOME-DO-ARQUIVO.sql
```

O verificador confere localização segura, tamanho mínimo, estrutura reconhecível do dump, ausência de mensagens de erro, tamanho registrado e SHA-256. A restauração deve ser ensaiada periodicamente em um banco isolado de homologação; nunca execute o teste sobre o banco de produção.

## Segurança

- Nunca versionar arquivos `.env`.
- Nunca usar `JWT_SECRET` de desenvolvimento.
- Nunca habilitar atalhos de contas demonstrativas no ambiente público.
- Usar HTTPS em todos os acessos externos.
- Restringir origens no CORS.
- Restringir acesso direto ao banco.
- Monitorar erros `401`, `403` e `500`.
- Armazenar `JWT_SECRET` em cofre de segredos e manter seu valor estável, pois ele também protege os segredos TOTP.
- Nunca publicar o modo de pagamento demonstrativo. A API bloqueia pagamentos online simulados quando `NODE_ENV=production`.
- Não colete números de cartão no sistema. PIX pelo Mercado Pago gera cobrança dinâmica e QR Code; os demais pagamentos online usam checkout hospedado. A confirmação ocorre por webhook assinado.
- Para PIX real, configure `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET` e `PUBLIC_API_URL` com a URL pública HTTPS da API. Cadastre no Mercado Pago o webhook de pagamentos em `PUBLIC_API_URL/api/webhooks/payments/mercado-pago`; o QR só é exibido quando o provedor retorna o código e a imagem válidos.
- Monitore a tabela `payment_webhook_events`; eventos com estado `FALHOU` podem ser reenviados com segurança graças à idempotência.
- Cancelamentos de cobranças reais só são marcados como estornados depois que Mercado Pago ou Stripe aceita o reembolso; falhas mantêm o pagamento intacto para tratamento seguro.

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
