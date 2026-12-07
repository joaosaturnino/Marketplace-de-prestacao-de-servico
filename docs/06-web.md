# Versão web

A versão web é feita em React com Vite e fica na pasta `client/`.

## Central operacional

A tela **Central de atendimentos** fica em um módulo separado em `client/src/features/operations/`. Ela adapta ações e dados ao perfil conectado: cliente e prestador negociam reagendamentos e abrem contestações; o administrador realiza a mediação. A interface possui filtros, estados vazios, atualização manual e layout responsivo.

As telas **Profissionais** e **Meu portfólio** ficam em `client/src/features/providers/`. O diretório reúne filtros, favoritos persistidos e perfil detalhado; o portfólio mantém sua própria gestão de conteúdo.

## Rodar em desenvolvimento

Na raiz do projeto:

```bash
npm run dev --workspace client
```

Endereço padrão:

```txt
http://localhost:4173
```

## Rodar API e web juntas

```bash
npm run dev
```

Esse comando inicia a API e a interface web ao mesmo tempo.

## Build de produção

```bash
npm run build --workspace client
```

O resultado fica em:

```txt
client/build
```

## Preview do build

```bash
npm run dev:preview --workspace client
```

## Estrutura principal

| Arquivo | Finalidade |
| --- | --- |
| `client/src/main.jsx` | Entrada da aplicação React. |
| `client/src/App.jsx` | Composição das telas, estados globais e orquestração principal. |
| `client/src/features/admin/AdminUsersDashboard.jsx` | Gestão modular de usuários, verificação de prestadores e configuração de taxas. |
| `client/src/features/admin/AdminPlansDashboard.jsx` | Gestão modular de planos, mensalidades, limites, comissões, vencimentos e multas. |
| `client/src/features/admin/FinanceDashboard.jsx` | Conciliação administrativa, taxas, repasses e livro de transações. |
| `client/src/features/admin/AdminReportsDashboard.jsx` | Relatórios administrativos e exportação padronizada em CSV. |
| `client/src/features/admin/AdminAuditDashboard.jsx` | Pontuação de controle e checklist de riscos operacionais, financeiros e cadastrais. |
| `client/src/features/admin/AdminWithdrawalsDashboard.jsx` | Análise e processamento de solicitações de saque. |
| `client/src/features/admin/AdminCategoriesDashboard.jsx` | Cadastro e edição das categorias de serviço. |
| `client/src/api.js` | Comunicação com a API. |
| `client/src/config/navigation.jsx` | Configuração de navegação e menus. |
| `client/src/features/payments/ServiceRequestModal.jsx` | Fluxo modular de contratação e escolha de pagamento. |
| `client/src/features/payments/PlanBoleto.jsx` | Exibição, cópia e impressão reutilizável de boletos. |
| `client/src/features/support/SupportDashboard.jsx` | Abertura, acompanhamento e resposta de chamados. |
| `client/src/components/DataTable.jsx` | Tabela compartilhada com pesquisa, ordenação e exportação CSV. |
| `client/src/styles.css` | Estilos globais, responsividade e aparência mobile/web. |

## Navegação

A web usa navegação por hash. Exemplos:

```txt
http://localhost:4173/#dashboard
http://localhost:4173/#requests
http://localhost:4173/#plans
http://localhost:4173/#reports
```

O título da aba também muda conforme a tela aberta, por exemplo:

```txt
Relatórios | É pra já
```

## Identificação do usuário

O cabeçalho exibe:

- nome do sistema;
- slogan;
- nome do usuário logado;
- tipo de usuário.

Isso ajuda a saber rapidamente se a sessão atual é de cliente, prestador ou administrador.

Na administração, a tela **Taxas de serviços** reúne a taxa padrão da plataforma, as taxas por categoria e prestador e as exceções específicas por serviço. Ao salvar uma exceção, ela também é aplicada a serviços da mesma categoria com nomes pelo menos 80% semelhantes; remover uma exceção afeta apenas o serviço selecionado. A prioridade é: taxa específica do serviço, taxa da categoria, taxa do prestador e taxa padrão da plataforma.

## Telas por perfil

### Cliente

- início;
- alertas;
- suporte;
- rotina;
- orçamento;
- agenda;
- endereços;
- serviços;
- favoritos;
- solicitações;
- pagamentos;
- boletos;
- planos;
- perfil.

### Prestador

- início;
- alertas;
- suporte;
- metas;
- precificação;
- clientes;
- serviços;
- solicitações;
- agenda;
- disponibilidade semanal;
- financeiro;
- boletos;
- saques;
- planos;
- avaliações;
- perfil.

### Administrador

- início;
- alertas;
- suporte;
- simulador;
- relatórios;
- auditoria;
- financeiro;
- boletos;
- saques;
- planos;
- usuários;
- categorias;
- configurações da plataforma;
- operação;
- perfil.

## Problemas comuns

### Tela branca

Execute:

```bash
npm run build --workspace client
```

Se o build falhar, corrija o erro indicado no terminal. Também vale limpar cache do navegador e abrir com um parâmetro novo, como:

```txt
http://localhost:4173/?fresh=1
```

### Alteração não aparece na web

Em desenvolvimento, use o servidor Vite:

```bash
npm run dev --workspace client
```

Evite testar alterações pelo build antigo se estiver esperando atualização imediata.

### Erro de CORS

Inclua o endereço da web em `CLIENT_URLS` no arquivo `server/.env`.

Exemplo:

```env
CLIENT_URLS=http://localhost:4173,http://172.16.0.81:4173
```

Depois reinicie a API.
