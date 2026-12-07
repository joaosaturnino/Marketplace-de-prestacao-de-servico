# API

A API é construída em Express e fica disponível por padrão em:

## Operações e mediação

- `GET /api/operations/center`: atendimentos, último reagendamento e última contestação acessíveis ao usuário.
- `POST /api/operations/requests/:id/reschedules`: propõe um novo horário.
- `PATCH /api/operations/reschedules/:id`: aceita ou recusa a proposta.
- `POST /api/operations/requests/:id/disputes`: abre uma contestação.
- `PATCH /api/operations/disputes/:id`: permite ao administrador analisar ou resolver o caso.

Novas solicitações e reagendamentos validam antecedência mínima, disponibilidade semanal e sobreposição de agenda.

## Prestadores e autenticação em duas etapas

- `GET /api/providers` e `GET /api/providers/:id`: diretório e perfil público.
- `GET|POST|DELETE /api/providers/favorites`: favoritos do cliente.
- `GET|POST|DELETE /api/providers/portfolio`: gestão do portfólio pelo prestador.
- `POST /api/security/two-factor/setup`: gera uma chave TOTP cifrada no banco.
- `POST /api/security/two-factor/enable`: confirma e ativa o segundo fator.
- `DELETE /api/security/two-factor`: desativa mediante senha e código válidos.

O login responde com HTTP `428` quando a conta exige o código do autenticador.

```txt
http://localhost:3333/api
```

## Autenticação

A maioria das rotas exige token JWT no header:

```http
Authorization: Bearer TOKEN
```

## Health check

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Verifica API e conexão com o banco. |

## Auth

Base: `/api/auth`

| Método | Rota | Descrição |
| --- | --- | --- |
| POST | `/register` | Cria usuário cliente ou prestador. |
| POST | `/login` | Autentica usuário e retorna token. |

## Categorias

Base: `/api/categories`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Público | Lista categorias. |
| POST | `/` | Admin | Cria categoria. |
| PATCH | `/:id` | Admin | Atualiza categoria. |

`POST /` exige `serviceFeeRate` entre 0 e 100. `PATCH /:id` também aceita esse campo; envie `null` para remover a taxa específica da categoria.

## Serviços

Base: `/api/services`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Público | Lista serviços ativos. |
| GET | `/mine` | Prestador | Lista serviços do prestador logado. |
| POST | `/` | Prestador | Cria serviço. |
| PATCH | `/:id` | Prestador | Atualiza serviço. |
| PATCH | `/:id/status` | Prestador | Ativa ou pausa serviço. |

`GET /` aceita `scheduledAt` em formato de data e hora local (`YYYY-MM-DDTHH:mm`) para retornar somente serviços cujo prestador esteja disponível durante toda a duração do serviço, sem bloqueio ou atendimento conflitante.

## Solicitações

Base: `/api/requests`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/mine` | Logado | Lista solicitações do usuário. |
| POST | `/` | Cliente | Cria solicitação de serviço. |
| PATCH | `/:id/status` | Cliente, prestador ou admin | Atualiza status. |
| DELETE | `/:id` | Cliente ou prestador | Exclui/cancela solicitação quando permitido. |
| PATCH | `/:id/pay` | Admin | Confirma pagamento administrativamente. |
| PATCH | `/:id/confirm-payment` | Cliente | Confirma pagamento de teste. |

Em provedores reais, `POST /api/requests` retorna `payment.checkout_url`. A confirmação financeira ocorre somente após webhook autenticado; a confirmação manual do cliente permanece restrita ao ambiente de desenvolvimento.

Web e mobile enviam `Idempotency-Key` ao criar uma solicitação. Repetir a mesma chave para o mesmo cliente recupera a contratação original, evitando pedidos e checkouts duplicados após timeout ou duplo toque.

## Webhooks de pagamento

Base: `/api/webhooks/payments`

| Método | Rota | Autenticação | Descrição |
| --- | --- | --- | --- |
| POST | `/mercado-pago` | Assinatura `x-signature` | Valida o evento, consulta o pagamento e liquida a solicitação de forma idempotente. |
| POST | `/stripe` | Assinatura `stripe-signature` | Processa eventos de Checkout assinados e liquida a solicitação de forma idempotente. |

O administrador pode executar `POST /api/admin/payments/reconcile` para consultar cobranças pendentes diretamente no provedor. Em produção, a mesma rotina pode ser executada automaticamente pelo intervalo configurado em `PAYMENT_RECONCILIATION_INTERVAL_MS`.

## Saúde e métricas

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health/live` | Confirma que o processo da API está ativo, sem depender do banco. |
| GET | `/api/health/ready` | Confirma banco, migrações e estado das integrações. |
| GET | `/api/metrics` | Métricas Prometheus; exige `METRICS_TOKEN` em produção. |

Todas as respostas incluem o cabeçalho `X-Request-Id`. O cliente pode enviar um identificador seguro nesse mesmo cabeçalho; caso contrário, a API gera um UUID. Respostas JSON com status de erro também incluem `requestId`, permitindo localizar a requisição nos logs sem registrar parâmetros da query string.

Operações administrativas sensíveis, incluindo alterações de planos, categorias, taxas, usuários, boletos e saques, são registradas em `security_events`. Os metadados recebem o mesmo `requestId` da requisição para correlação com os logs da API.

## Mensagens de solicitações

Base: `/api/messages`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/:requestId` | Participantes | Lista mensagens da solicitação. |
| POST | `/:requestId` | Participantes | Envia mensagem. |

## Avaliações

Base: `/api/reviews`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/mine` | Cliente, prestador ou admin | Lista avaliações. |
| POST | `/` | Cliente | Registra avaliação. |

## Perfil

Base: `/api/profile`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Logado | Busca perfil. |
| PATCH | `/` | Logado | Atualiza perfil. |
| GET | `/export` | Logado | Exporta os dados pessoais e operacionais da conta em JSON. |
| DELETE | `/` | Cliente ou prestador | Exclui e anonimiza a conta mediante confirmação da senha. |

## Segurança

Base: `/api/security`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/me` | Logado | Mostra status de segurança, últimos eventos e recomendações da conta. |
| PATCH | `/password` | Logado | Altera senha, invalida sessões antigas e registra auditoria. |
| GET | `/admin/summary` | Admin | Lista indicadores, eventos recentes e ocorrências de segurança da plataforma. |

## Planos

Base: `/api/plans`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Público/logado | Lista planos disponíveis. |
| GET | `/mine` | Cliente ou prestador | Lista plano, uso e boletos do usuário. |
| POST | `/subscribe` | Cliente ou prestador | Assina plano. |
| PATCH | `/billing/:id/cancel` | Cliente ou prestador | Cancela boleto pendente. |
| GET | `/admin/summary` | Admin | Resumo administrativo de planos. |
| POST | `/` | Admin | Cria plano. |
| PATCH | `/:id` | Admin | Atualiza plano. |

Na criação e edição, a API valida valores antes de consultar o banco: mensalidade não negativa, comissão e multa entre 0% e 100%, vencimento entre 1 e 90 dias e limites opcionais como números inteiros positivos. Ao mudar o público do plano, regras incompatíveis são removidas automaticamente.

## Saques

Base: `/api/payouts`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/account` | Prestador | Busca conta de saque e saldo. |
| PATCH | `/account` | Prestador | Atualiza dados de saque. |
| POST | `/withdraw` | Prestador | Solicita saque. |

## Suporte

Base: `/api/support`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/tickets` | Logado | Lista chamados. Admin vê todos. |
| GET | `/tickets/:id/messages` | Dono ou admin | Lista mensagens do chamado. |
| POST | `/tickets` | Logado | Abre chamado. |
| POST | `/tickets/:id/messages` | Dono ou admin | Responde chamado. |
| PATCH | `/tickets/:id/status` | Dono ou admin | Fecha ou atualiza status. |

## Administração

Base: `/api/admin`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/overview` | Admin | Indicadores gerais e métricas operacionais. Aceita `startDate` e `endDate` (`AAAA-MM-DD`), inclusivas, para filtrar registros pela data de criação. |
| GET | `/system-health` | Admin | Diagnóstico de API, banco, migrações, sessões, segurança, integrações e filas. |
| GET | `/requests` | Admin | Solicitações da plataforma. |
| GET | `/transactions` | Admin | Transações financeiras. |
| GET | `/plan-billing` | Admin | Boletos de planos. |
| PATCH | `/plan-billing/:id/status` | Admin | Atualiza status do boleto. |
| PATCH | `/plan-billing/:id` | Admin | Atualiza vencimento/multa do boleto. |
| GET | `/withdrawals` | Admin | Lista saques. |
| PATCH | `/withdrawals/:id/status` | Admin | Atualiza status de saque. |
| GET | `/users` | Admin | Lista usuários. |
| PATCH | `/users/:id/status` | Admin | Bloqueia/ativa usuário. |
| PATCH | `/providers/:id/verification` | Admin | Verifica/remove verificação de prestador. |
| PATCH | `/providers/:id/service-fee` | Admin | Define ou remove a taxa percentual personalizada do prestador. |
| PATCH | `/services/:id/service-fee` | Admin | Define ou remove a taxa percentual específica de um serviço. |

As taxas por categoria são atualizadas por `PATCH /api/categories/:id`, enviando `serviceFeeRate` entre 0 e 100 ou `null` para remover a taxa específica da categoria.

`GET /api/admin/overview` inclui `provider_response_rate`, `cancellation_rate` e `booking_conversion_rate` em `requests`, como percentuais sobre as solicitações do período. A resposta do prestador considera solicitações em `ACEITO`, `EM_ANDAMENTO` ou `CONCLUIDO`; cancelamento considera `CANCELADO`; conversão considera `CONCLUIDO`. Sem solicitações no intervalo, as taxas retornam `0`.

## Notificações e dispositivos

Base: `/api/notifications`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Logado | Lista as notificações da conta. |
| PATCH | `/:id/read` | Logado | Marca uma notificação como lida. |
| PATCH | `/read-all` | Logado | Marca todas como lidas. |
| GET | `/preferences` | Logado | Consulta preferências de email, push e categorias. |
| PUT | `/preferences` | Logado | Atualiza preferências de comunicação. |
| POST | `/devices` | Logado | Registra ou renova um token push do dispositivo. |
| DELETE | `/devices` | Logado | Remove o token push informado. |

Avisos externos respeitam as categorias escolhidas pelo usuário. Comunicações essenciais de segurança continuam habilitadas para proteger a conta.

## Cupons e campanhas

Base: `/api/promotions`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| POST | `/validate` | Cliente | Valida o cupom e calcula subtotal, desconto e total. |
| GET | `/` | Admin | Lista campanhas, utilizações e descontos concedidos. |
| POST | `/` | Admin | Cria uma campanha promocional. |
| PATCH | `/:id` | Admin | Atualiza regras, período ou estado da campanha. |

Ao criar uma solicitação, o cliente pode enviar `couponCode`. A API bloqueia o cupom durante a transação, revalida período e limites e registra a utilização junto ao pedido.

## Ferramentas por perfil

Base: `/api/workspace`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/addresses` | Cliente | Lista endereços de atendimento. |
| POST | `/addresses` | Cliente | Cadastra um endereço. |
| PATCH | `/addresses/:id/default` | Cliente | Define o endereço principal. |
| DELETE | `/addresses/:id` | Cliente | Remove um endereço. |
| GET | `/availability` | Prestador | Lista a disponibilidade semanal. |
| PUT | `/availability` | Prestador | Salva os horários da semana. |
| GET | `/availability/blocks` | Prestador | Lista bloqueios pontuais ativos e futuros da agenda. |
| POST | `/availability/blocks` | Prestador | Bloqueia um intervalo sem atendimento ativo ou bloqueio sobreposto. |
| DELETE | `/availability/blocks/:id` | Prestador | Remove um bloqueio pontual próprio. |
| GET | `/settings` | Admin | Consulta configurações operacionais. |
| PATCH | `/settings/service-fee` | Admin | Atualiza a taxa padrão da plataforma (0% a 100%). |
| PUT | `/settings` | Admin | Atualiza cadastros, suporte, SLA e aviso de manutenção. |

## Erros comuns

| Código | Significado |
| --- | --- |
| 400 | Dados inválidos. |
| 401 | Token ausente, inválido ou expirado. |
| 403 | Perfil sem permissão. |
| 404 | Registro não encontrado. |
| 409 | Conflito de regra de negócio. |
| 500 | Erro interno. |
