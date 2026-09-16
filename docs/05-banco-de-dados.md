# Banco de dados

O projeto usa MySQL. A estrutura fica dentro da pasta `database/` e a inicialização é executada pelo script `server/scripts/init-db.js`.

## Arquivos principais

| Arquivo | Finalidade |
| --- | --- |
| `database/schema.sql` | Criação das tabelas principais. |
| `database/seed.sql` | Dados iniciais e contas de demonstração. |
| `database/migrations/` | Ajustes incrementais do banco. |
| `server/scripts/init-db.js` | Script que prepara o banco local. |

## Inicialização

Na raiz do projeto:

```bash
npm run db:init
```

Esse comando cria ou atualiza o banco configurado em `server/.env`.

## Tabelas principais

| Tabela | Descrição |
| --- | --- |
| `users` | Usuários do sistema e seus perfis. |
| `client_profiles` | Dados específicos de clientes. |
| `provider_profiles` | Dados específicos de prestadores. |
| `provider_payout_accounts` | Dados bancários ou PIX para saque. |
| `provider_balances` | Saldo disponível e pendente do prestador. |
| `service_categories` | Categorias de serviços. |
| `services` | Serviços cadastrados pelos prestadores. |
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

## Regras financeiras

- Pagamentos por PIX, cartão e boleto podem gerar cobrança da plataforma.
- Pagamento em dinheiro é tratado como acerto direto entre cliente e prestador.
- A comissão do plano influencia a taxa cobrada sobre serviços.
- Valores pendentes só devem virar saldo disponível depois da confirmação de pagamento.
- Saques reduzem o saldo disponível do prestador quando aprovados.

## Regras de planos

- Cada plano pode atender cliente, prestador ou ambos, conforme o campo de perfil-alvo.
- Planos podem ter preço mensal, comissão, limite de serviços e recursos destacados.
- A cobrança de plano pode ter vencimento e multa por atraso.
- Assinaturas vencidas ou canceladas não devem contar como ativas.

## Contas de demonstração

```txt
admin@servicos.local / admin123
cliente@servicos.local / cliente123
prestador@servicos.local / prestador123
```

## Cuidados em produção

- Não use senhas de teste em produção.
- Crie backup automático do banco.
- Restrinja o acesso externo ao MySQL.
- Use usuário de banco com permissões limitadas.
- Guarde credenciais somente em variáveis de ambiente.
- Teste migrações em ambiente separado antes de aplicar em produção.
