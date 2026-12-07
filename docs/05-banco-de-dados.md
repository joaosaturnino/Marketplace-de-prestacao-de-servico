# Banco de dados

O projeto usa MySQL. A estrutura fica dentro da pasta `database/` e a inicialização é executada pelo script `server/scripts/init-db.js`.

## Histórico operacional

- `request_reschedules`: propostas de novos horários, resposta e responsáveis.
- `service_disputes`: categoria, relato, andamento e resolução administrativa das contestações.
- `provider_portfolio`: trabalhos publicados no perfil do prestador.
- `client_favorite_providers`: profissionais favoritos persistidos por cliente.

As colunas `users.two_factor_secret` e `users.two_factor_enabled` armazenam o estado do segundo fator. O segredo TOTP é cifrado com AES-256-GCM usando uma chave derivada de `JWT_SECRET`.

## Arquivos principais

| Arquivo | Finalidade |
| --- | --- |
| `database/schema.sql` | Criação das tabelas principais. |
| `database/seed.sql` | Planos e dados de referência seguros para todos os ambientes. |
| `database/seed-demo.sql` | Contas e serviços demonstrativos, somente para desenvolvimento explícito. |
| `database/migrations/` | Ajustes incrementais do banco. |
| `server/scripts/init-db.js` | Script que prepara o banco local. |

## Inicialização

Na raiz do projeto:

```bash
npm run db:init
```

Esse comando cria ou atualiza o banco configurado em `server/.env`.

Em bancos já inicializados, use `npm run db:migrate` para aplicar apenas os arquivos ainda não registrados em `schema_migrations`. O checksum impede que uma migração aplicada seja modificada silenciosamente.

Para consultar sem alterar o banco:

```bash
npm run db:migrate:status
```

Para usar a verificação como etapa de publicação e falhar quando houver migrações pendentes, modificadas ou sem arquivo local:

```bash
npm run db:migrate:check
```

## Tabelas principais

| Tabela | Descrição |
| --- | --- |
| `users` | Usuários do sistema, perfis e data de exclusão/anonimização. |
| `client_profiles` | Dados específicos de clientes. |
| `client_addresses` | Endereços de atendimento salvos pelo cliente. |
| `provider_profiles` | Dados específicos de prestadores, incluindo a taxa personalizada de serviço. |
| `provider_availability` | Disponibilidade semanal dos prestadores. |
| `provider_availability_blocks` | Bloqueios pontuais que impedem novos atendimentos em intervalos específicos. |
| `provider_payout_accounts` | Dados bancários ou PIX para saque. |
| `provider_balances` | Saldo disponível e pendente do prestador. |
| `service_categories` | Categorias de serviços, incluindo a taxa percentual administrativa opcional. |
| `services` | Serviços cadastrados pelos prestadores, incluindo taxa administrativa específica opcional. |
| `service_requests` | Solicitações feitas por clientes. |
| `service_request_messages` | Mensagens dentro de uma solicitação. |
| `payments` | Pagamentos de serviços. |
| `reviews` | Avaliações dos atendimentos. |
| `plans` | Planos disponíveis para cliente e prestador. |
| `provider_subscriptions` | Assinaturas de prestadores. |
| `client_subscriptions` | Assinaturas de clientes. |
| `plan_billing` | Cobranças e boletos dos planos. |
| `financial_transactions` | Movimentações financeiras da plataforma. |
| `withdrawals` | Solicitações de saque. |
| `support_tickets` | Chamados de suporte. |
| `support_ticket_messages` | Mensagens dos chamados. |
| `platform_settings` | Parâmetros operacionais administráveis. |
| `schema_migrations` | Histórico e checksum das migrações aplicadas. |
| `notification_preferences` | Preferências de comunicação de cada usuário. |
| `user_device_tokens` | Dispositivos autorizados a receber push. |
| `coupons` | Regras, período, limites e utilizações acumuladas de campanhas. |
| `coupon_redemptions` | Uso de cupons por cliente e solicitação. |

## Migrações versionadas

Ao iniciar, a API ordena os arquivos `AAAA-MM-DD-descricao.sql`, aplica apenas os pendentes e registra o checksum em `schema_migrations`. Um arquivo já aplicado não deve ser alterado; crie uma nova migração para qualquer correção posterior.

Em desenvolvimento, `RUN_MIGRATIONS_ON_STARTUP` usa `true` por padrão. Em produção, o padrão é `false`: aplique as migrações explicitamente durante a publicação. Se o banco estiver desatualizado ou divergente, a API recusa a inicialização em vez de alterar a estrutura automaticamente.

Cada arquivo deve conter uma alteração aditiva e idempotente sempre que o MariaDB permitir. Migrações destrutivas precisam de backup e homologação prévia.

Para conferir, em modo somente leitura, a estrutura do módulo promocional:

```bash
npm run db:verify-coupons
```

## Regras financeiras

- Pagamentos por PIX, cartão e boleto podem gerar cobrança da plataforma.
- Pagamento em dinheiro é tratado como acerto direto entre cliente e prestador.
- `platform_settings.service_fee_rate` guarda a taxa padrão da plataforma, configurável pelo administrador entre 0% e 100%; o padrão inicial é 12%.
- `provider_profiles.service_fee_rate` guarda a taxa padrão individual definida pelo administrador para o prestador.
- `service_categories.service_fee_rate` guarda a taxa percentual descontada dos serviços da categoria, administrada na tela **Taxas de serviços**.
- `services.service_fee_rate` guarda uma exceção opcional para um serviço específico. A ordem de prioridade é: taxa do serviço, taxa da categoria, taxa do prestador e taxa padrão da plataforma.
- O percentual aplicado é congelado em `service_requests.service_fee_rate`, o valor calculado em `service_requests.platform_fee` e o líquido em `service_requests.provider_amount`, preservando o histórico após futuras mudanças da regra.
- Valores pendentes só devem virar saldo disponível depois da confirmação de pagamento.
- Saques reduzem o saldo disponível do prestador quando aprovados.
- Cupons reduzem o subtotal antes do cálculo da taxa da plataforma e do repasse, preservando `subtotal_amount`, `discount_amount` e `total_amount` no pedido.

## Regras de planos

- Cada plano pode atender cliente, prestador ou ambos, conforme o campo de perfil-alvo.
- Planos podem ter preço mensal, comissão, limite de serviços e recursos destacados.
- A cobrança de plano pode ter vencimento e multa por atraso.
- Assinaturas vencidas ou canceladas não devem contar como ativas.

## Contas de demonstração

```txt
Administradores (senha admin123): admin@servicos.local, admin.operacao@servicos.local, admin.suporte@servicos.local
Clientes (senha cliente123): cliente@servicos.local, mariana.cliente@servicos.local, roberto.cliente@servicos.local, ana.cliente@servicos.local
Prestadores (senha prestador123): prestador@servicos.local, carolina.baba@servicos.local, luciana.faxineira@servicos.local, marcos.faztudo@servicos.local, rafael.eletricista@servicos.local, beatriz.jardineira@servicos.local, fernando.encanador@servicos.local, paulo.pintor@servicos.local, camila.montadora@servicos.local, daniela.manicure@servicos.local
```

## Cuidados em produção

- Não use senhas de teste em produção.
- Crie backup automático do banco.
- Restrinja o acesso externo ao MySQL.
- Use usuário de banco com permissões limitadas.
- Guarde credenciais somente em variáveis de ambiente.
- Teste migrações em ambiente separado antes de aplicar em produção.
