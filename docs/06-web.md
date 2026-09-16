# Versão web

A versão web é feita em React com Vite e fica na pasta `client/`.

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
| `client/src/App.jsx` | Telas, estados e regras principais da web. |
| `client/src/api.js` | Comunicação com a API. |
| `client/src/config/navigation.jsx` | Configuração de navegação e menus. |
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
Relatórios | Pra Já
```

## Identificação do usuário

O cabeçalho exibe:

- nome do sistema;
- slogan;
- nome do usuário logado;
- tipo de usuário.

Isso ajuda a saber rapidamente se a sessão atual é de cliente, prestador ou administrador.

## Telas por perfil

### Cliente

- início;
- alertas;
- suporte;
- rotina;
- orçamento;
- agenda;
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
