# É pra já

Marketplace de contratação e gestão de serviços com versão web, app mobile e API própria. O sistema atende três perfis: cliente, prestador e administrador.

Entre os fluxos principais estão catálogo e contratação, agenda sem conflitos, reagendamento com aprovação, mensagens, pagamentos demonstrativos ou por checkout hospedado no Mercado Pago/Stripe, planos e boletos, saques, notificações, suporte, verificação de prestadores, contestações e mediação administrativa.

## Documentação

- [Visão geral](docs/01-visao-geral.md)
- [Instalação e configuração](docs/02-instalacao.md)
- [Perfis e funcionalidades](docs/03-perfis-e-funcionalidades.md)
- [API](docs/04-api.md)
- [Banco de dados](docs/05-banco-de-dados.md)
- [Versão web](docs/06-web.md)
- [Versão mobile](docs/07-mobile.md)
- [Deploy e publicação](docs/08-deploy.md)
- [Manual do usuário web e mobile](docs/09-manual-do-usuario.md)
- [Política técnica de segurança](SECURITY.md)

## Começo rápido

```bash
npm install
npm run db:init
npm run dev
```

A web roda em:

```txt
http://localhost:4173
```

A API roda em:

```txt
http://localhost:3333/api
```

Na web, alterações concluídas na API também são sinalizadas por Server-Sent Events. Os eventos são locais ao processo da API; a atualização periódica permanece como contingência e mantém consistência entre instâncias. No mobile, a sincronização continua periódica e ao retornar ao aplicativo.

O app mobile pode ser iniciado com:

```bash
npm run mobile
```

## Contas de teste

```txt
admin@servicos.local / admin123
cliente@servicos.local / cliente123
prestador@servicos.local / prestador123
```

## Estrutura

```txt
client/      versão web em React + Vite
server/      API Express + MySQL
mobile/      app mobile Expo/React Native
database/    schema, seed e migrações
docs/        documentação do projeto
```

## Validação completa

Antes de publicar uma alteração, execute:

```bash
npm run verify
```

Esse comando roda os testes da API, web e navegador, gera o build web e exporta o bundle Android. O mesmo fluxo é executado automaticamente pelo GitHub Actions em pushes e pull requests.

Para executar o teste ponta a ponta da busca e contratação web, instale o Chromium do Playwright uma vez e rode:

```bash
npx playwright install chromium
npm run test:e2e
```

O teste usa uma API simulada e não precisa de credenciais ou banco de dados.

## Observações

Antes de rodar em outro computador ou rede, revise os arquivos `.env` e configure os endereços corretos da API, web e mobile. Veja o guia de [instalação](docs/02-instalacao.md).
