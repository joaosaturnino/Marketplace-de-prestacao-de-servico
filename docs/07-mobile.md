# Versão mobile

A versão mobile usa Expo e React Native. O código fica na pasta `mobile/`.

## Recursos operacionais

O menu dos três perfis inclui **Atendimentos** ou **Mediação**. A tela permite acompanhar novos horários, aceitar ou recusar reagendamentos, abrir contestações e registrar decisões administrativas. Os dados usam as mesmas regras e permissões da versão web.

Clientes também possuem o diretório **Profissionais** e prestadores administram **Portfólio**. A tela **Segurança** permite configurar 2FA, usando a mesma chave e as mesmas regras da versão web.

## Rodar o app

Na raiz do projeto:

```bash
npm run mobile
```

Depois abra o QR Code no Expo Go.

## Configurar ambiente

Copie o arquivo de exemplo:

```bash
copy mobile\.env.example mobile\.env
```

Exemplo para celular físico na mesma rede:

```env
EXPO_PUBLIC_API_URL=https://api.example.com/api
EXPO_PUBLIC_WEB_URL=http://SEU_IP_LOCAL:4173
```

Use o IP da máquina onde a API está rodando. Não use `localhost` no celular, porque nesse caso `localhost` aponta para o próprio aparelho.

## Estrutura principal

| Arquivo | Finalidade |
| --- | --- |
| `mobile/App.js` | Entrada principal, autenticação e orquestração das telas. |
| `mobile/src/features/admin/AdminUsersScreen.js` | Gestão modular de usuários, verificação e taxas padrão ou específicas por serviço. |
| `mobile/src/features/admin/AdminPlansScreen.js` | Criação, edição, ativação e configuração comercial de planos. |
| `mobile/src/features/admin/AdminFinanceScreen.js` | Conciliação de pagamentos, taxas, repasses e transações. |
| `mobile/src/features/admin/AdminWithdrawalsScreen.js` | Análise e processamento administrativo de saques. |
| `mobile/src/features/admin/AdminReportsScreen.js` | Relatórios administrativos com compartilhamento em CSV. |
| `mobile/src/features/admin/AdminAuditScreen.js` | Pontuação de controle e atalhos para riscos operacionais. |
| `mobile/src/features/admin/AdminCategoriesScreen.js` | Criação e edição das categorias de serviço. |
| `mobile/src/api.js` | Comunicação com a API. |
| `mobile/src/navigation.js` | Configuração de telas por perfil. |
| `mobile/src/session.js` | Sessão criptografada no SecureStore. |
| `mobile/src/push.js` | Permissão, token e abertura de notificações push. |
| `mobile/src/components/ServiceRequestModal.js` | Modal modular de contratação, cupons e pagamento. |
| `mobile/src/components/ui.js` | Componentes visuais compartilhados, mensagens e ícones de navegação. |
| `mobile/src/api.test.mjs` | Testes de regressão da API e da serialização das taxas administrativas. |
| `mobile/app.json` | Configuração do Expo. |
| `mobile/package.json` | Scripts e dependências mobile. |

## Navegação mobile

O mobile organiza a navegação por perfil para evitar menus muito extensos:

- cliente vê telas de contratação, rotina, pagamentos e suporte;
- cliente também pode cadastrar e definir o endereço principal de atendimento;
- prestador vê telas de operação, agenda, disponibilidade, financeiro e serviços;
- administrador vê telas de gestão, configurações, relatórios, auditoria, suporte e saúde do sistema;
- administrador pode consultar os tipos de serviço e definir a taxa padrão do prestador ou uma taxa específica por serviço na tela **Usuários**.

A tela **Saúde do sistema** mostra API, banco, sessões, migrações, integrações e filas operacionais sem expor credenciais.

O menu deve priorizar as ações mais usadas e manter opções secundárias em agrupamentos ou telas específicas.

## Sessão e notificações

- Android e iOS armazenam a sessão no `expo-secure-store`.
- O app restaura a conta automaticamente ao ser reaberto.
- O token é apagado quando a sessão expira ou o usuário sai.
- Em aparelho físico, o app solicita permissão e registra o token Expo Push na API.
- Tocar em uma notificação abre o módulo relacionado.
- Simuladores não registram token remoto.

## Teste de exportação

Para validar se o app compila:

```bash
npm run build:mobile
```

Para conferir também a consistência de versões e módulos nativos, execute `npx expo-doctor` dentro de `mobile/`.

## Problemas comuns

### App não conecta na API

Verifique:

- se a API está rodando;
- se o celular está na mesma rede do computador;
- se `EXPO_PUBLIC_API_URL` usa uma URL HTTPS válida em builds de produção;
- se o firewall permite acesso à porta `3333`;
- se `CLIENT_URLS` no servidor inclui o endereço usado pelo app/web.

### Alteração não aparece no app

Reinicie o Expo limpando cache:

```bash
npm --workspace mobile exec expo start -- --clear
```

### QR Code não abre

Confirme se o Expo Go está instalado e se computador e celular estão na mesma rede.

## Boas práticas

- Mantenha ações principais próximas do polegar.
- Evite telas com listas muito longas sem agrupamento.
- Use textos curtos em botões.
- Dê destaque visual somente para ações principais.
- Teste em Android e iOS quando possível.
