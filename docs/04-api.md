# API

A API é construída em Express e fica disponível por padrão em:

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

## Serviços

Base: `/api/services`

| Método | Rota | Perfil | Descrição |
| --- | --- | --- | --- |
| GET | `/` | Público | Lista serviços ativos. |
| GET | `/mine` | Prestador | Lista serviços do prestador logado. |
| POST | `/` | Prestador | Cria serviço. |
| PATCH | `/:id` | Prestador | Atualiza serviço. |
| PATCH | `/:id/status` | Prestador | Ativa ou pausa serviço. |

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
| GET | `/overview` | Admin | Indicadores gerais. |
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

## Erros comuns

| Código | Significado |
| --- | --- |
| 400 | Dados inválidos. |
| 401 | Token ausente, inválido ou expirado. |
| 403 | Perfil sem permissão. |
| 404 | Registro não encontrado. |
| 409 | Conflito de regra de negócio. |
| 500 | Erro interno. |
