# Visão geral

O É pra já é uma plataforma para conectar clientes que precisam contratar serviços a prestadores que oferecem esses atendimentos. Além da contratação, o sistema cobre pagamentos, boletos, planos, saques, suporte, relatórios e administração da operação.

## Objetivo

Centralizar em um único sistema:

- busca e contratação de serviços;
- gestão de solicitações;
- controle financeiro;
- planos e assinaturas;
- boletos e pagamentos;
- suporte por chamados;
- painel administrativo;
- experiência web e mobile.

## Perfis do sistema

| Perfil | Finalidade |
| --- | --- |
| Cliente | Busca serviços, solicita atendimentos, paga, acompanha boletos e abre chamados. |
| Prestador | Cadastra serviços, atende solicitações, acompanha ganhos, configura saques e planos. |
| Administrador | Gerencia usuários, planos, boletos, saques, relatórios, auditoria e suporte. |

## Módulos principais

- **Autenticação**: cadastro, login, sessão por token JWT e expiração de sessão.
- **Segurança**: senha forte, autenticação em duas etapas, auditoria de eventos e invalidação de sessões antigas após troca de senha.
- **Serviços**: catálogo público, cadastro de serviços por prestadores e pausa/ativação.
- **Solicitações**: contratação, agenda, status e mensagens.
- **Pagamentos**: modo demonstrativo, PIX dinâmico com QR Code e valor exato pelo Mercado Pago, checkout hospedado Mercado Pago/Stripe, webhooks assinados, reconciliação e estornos idempotentes.
- **Planos**: assinaturas para clientes e prestadores, limites, comissões e cobranças.
- **Boletos**: boletos de serviços e de planos.
- **Financeiro**: taxas, repasses, saldo do prestador e saques.
- **Suporte**: chamados com mensagens, prioridade, categoria e status.
- **Administração**: visão geral, auditoria, relatórios, usuários, categorias e operações.
- **Mobile**: app Expo com navegação organizada por perfil.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Web | React, Vite, Lucide React |
| Mobile | Expo, React Native |
| API | Node.js, Express |
| Banco | MySQL |
| Autenticação | JWT, bcrypt |
| Observabilidade | Health checks, métricas Prometheus, logs estruturados e painel administrativo |

## Organização da API

- `server/src/app.js`: constrói a aplicação Express, registra segurança, observabilidade e rotas, sem abrir porta ou executar migrações.
- `server/src/index.js`: aplica migrações, inicia o servidor e controla reconciliação e encerramento seguro.
- `server/src/routes/`: módulos HTTP separados por domínio.
- `server/src/services/`: regras compartilhadas, integrações e tarefas de infraestrutura.

Essa separação permite testar a aplicação sem disputar a porta `3333` e mantém a inicialização de produção isolada das rotas.

## Endereços locais padrão

| Serviço | URL |
| --- | --- |
| Web | `http://localhost:4173` |
| API | `http://localhost:3333/api` |
| Mobile Expo | `exp://SEU_IP_LOCAL:8082` |

## Contas de demonstração

```txt
Administradores (senha admin123): admin@servicos.local, admin.operacao@servicos.local, admin.suporte@servicos.local
Clientes (senha cliente123): cliente@servicos.local, mariana.cliente@servicos.local, roberto.cliente@servicos.local, ana.cliente@servicos.local
Prestadores (senha prestador123): prestador@servicos.local, carolina.baba@servicos.local, luciana.faxineira@servicos.local, marcos.faztudo@servicos.local, rafael.eletricista@servicos.local, beatriz.jardineira@servicos.local, fernando.encanador@servicos.local, paulo.pintor@servicos.local, camila.montadora@servicos.local, daniela.manicure@servicos.local
```
