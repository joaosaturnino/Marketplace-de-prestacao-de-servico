# Versão mobile

A versão mobile usa Expo e React Native. O código fica na pasta `mobile/`.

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
EXPO_PUBLIC_API_URL=http://SEU_IP_LOCAL:3333/api
EXPO_PUBLIC_WEB_URL=http://SEU_IP_LOCAL:4173
```

Use o IP da máquina onde a API está rodando. Não use `localhost` no celular, porque nesse caso `localhost` aponta para o próprio aparelho.

## Estrutura principal

| Arquivo | Finalidade |
| --- | --- |
| `mobile/App.js` | Entrada principal do app. |
| `mobile/src/api.js` | Comunicação com a API. |
| `mobile/src/navigation.js` | Configuração de telas por perfil. |
| `mobile/app.json` | Configuração do Expo. |
| `mobile/package.json` | Scripts e dependências mobile. |

## Navegação mobile

O mobile organiza a navegação por perfil para evitar menus muito extensos:

- cliente vê telas de contratação, rotina, pagamentos e suporte;
- prestador vê telas de operação, agenda, financeiro e serviços;
- administrador vê telas de gestão, relatórios, auditoria e suporte.

O menu deve priorizar as ações mais usadas e manter opções secundárias em agrupamentos ou telas específicas.

## Teste de exportação

Para validar se o app compila:

```bash
npm --workspace mobile exec expo -- export --platform android --output-dir %TEMP%\prestacao-expo
```

## Problemas comuns

### App não conecta na API

Verifique:

- se a API está rodando;
- se o celular está na mesma rede do computador;
- se `EXPO_PUBLIC_API_URL` usa o IP correto;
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
