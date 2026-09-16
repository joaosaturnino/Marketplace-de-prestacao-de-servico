# Visão geral

O Pra Já é uma plataforma para conectar clientes que precisam contratar serviços a prestadores que oferecem esses atendimentos. Além da contratação, o sistema cobre pagamentos, boletos, planos, saques, suporte, relatórios e administração da operação.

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
- **Segurança**: senha forte, bloqueio temporário por tentativas inválidas, auditoria de eventos e invalidação de sessões antigas após troca de senha.
- **Serviços**: catálogo público, cadastro de serviços por prestadores e pausa/ativação.
- **Solicitações**: contratação, agenda, status e mensagens.
- **Pagamentos**: PIX, boleto, cartão e dinheiro.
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

## Endereços locais padrão

| Serviço | URL |
| --- | --- |
| Web | `http://localhost:4173` |
| API | `http://localhost:3333/api` |
| Mobile Expo | `exp://SEU_IP_LOCAL:8082` |

## Contas de demonstração

```txt
admin@servicos.local / admin123
cliente@servicos.local / cliente123
prestador@servicos.local / prestador123
```
