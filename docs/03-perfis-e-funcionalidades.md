# Perfis e funcionalidades

O sistema possui três perfis principais. Cada perfil recebe telas e permissões específicas.

## Central de atendimentos

Todos os perfis possuem uma central operacional específica. Clientes e prestadores podem propor reagendamentos, responder a horários sugeridos e abrir contestações. Administradores acompanham os casos, colocam contestações em análise e registram a decisão final. A agenda impede horários fora da disponibilidade configurada e conflitos entre atendimentos do mesmo prestador.

## Segurança e presença profissional

- Todos os perfis podem ativar autenticação em duas etapas por aplicativo autenticador.
- Clientes possuem um diretório de profissionais e favoritos sincronizados com a conta.
- Prestadores publicam um portfólio exibido no perfil público, junto de serviços, avaliações e disponibilidade.

## Cliente

O cliente usa o sistema para encontrar, contratar e acompanhar serviços.

Funcionalidades principais:

- visão geral com resumo da conta;
- alertas de pendências;
- suporte por chamados;
- rotina/checklist pessoal;
- orçamento e controle de gastos;
- agenda de atendimentos;
- endereços de atendimento, com definição do local principal;
- busca de serviços;
- favoritos e filtros;
- solicitações;
- pagamentos;
- boletos;
- planos;
- perfil.

Fluxo básico:

1. Cliente entra na plataforma.
2. Busca um serviço.
3. Seleciona forma de pagamento.
4. Cria solicitação.
5. Acompanha status, mensagens e pagamento.
6. Avalia o atendimento quando concluído.

## Prestador

O prestador usa o sistema para cadastrar serviços e gerenciar sua operação.

Funcionalidades principais:

- visão geral de atendimentos e receita;
- alertas operacionais;
- suporte por chamados;
- metas;
- precificação;
- carteira de clientes;
- cadastro e edição de serviços;
- consulta transparente da taxa administrativa e do repasse registrado em cada contratação;
- solicitações recebidas;
- agenda;
- disponibilidade semanal por dia e horário;
- financeiro;
- boletos;
- conta de saque;
- planos;
- avaliações;
- perfil.

Fluxo básico:

1. Prestador cria ou atualiza seu perfil.
2. Escolhe plano, quando necessário.
3. Cadastra serviços.
4. Recebe solicitações.
5. Aceita, inicia e conclui atendimentos.
6. Acompanha taxas, saldo e saques.

## Administrador

O administrador gerencia a plataforma como um todo.

Ao criar uma categoria, informa também a taxa percentual dos serviços dela. Depois, na tela **Taxas de serviços**, administra a taxa padrão da plataforma, as taxas por categoria e prestador e as exceções por serviço. Ao salvar uma taxa específica de serviço, ela também é aplicada a serviços da mesma categoria cujos nomes tenham pelo menos 80% de similaridade; remover a exceção afeta somente o serviço selecionado. A prioridade nas novas contratações é: taxa do serviço, taxa da categoria, taxa do prestador e taxa padrão da plataforma (12% quando não configurada). Alterações futuras não modificam pedidos já calculados.

Funcionalidades principais:

- visão geral do sistema;
- alertas da plataforma;
- chamados de suporte;
- simulador comercial;
- relatórios;
- auditoria;
- financeiro;
- boletos;
- saques;
- planos;
- usuários;
- categorias;
- configurações operacionais da plataforma;
- operação;
- perfil.

Fluxo básico:

1. Administrador monitora indicadores.
2. Revisa pendências em auditoria.
3. Acompanha boletos, pagamentos e saques.
4. Gerencia planos, categorias e usuários.
5. Responde chamados de clientes e prestadores.

## Status importantes

### Solicitações

```txt
SOLICITADO
ACEITO
EM_ANDAMENTO
CONCLUIDO
CANCELADO
```

### Pagamentos

```txt
PENDENTE
PAGO
ESTORNADO
```

### Chamados

```txt
ABERTO
EM_ANALISE
RESPONDIDO
FECHADO
```

### Saques

```txt
SOLICITADO
PROCESSANDO
PAGO
RECUSADO
```

## Contas de teste locais

Estas contas só existem quando `database/seed-demo.sql` é importado deliberadamente em desenvolvimento. Elas são bloqueadas pela verificação de segurança em produção.

```txt
Administradores (senha admin123): admin@servicos.local, admin.operacao@servicos.local, admin.suporte@servicos.local
Clientes (senha cliente123): cliente@servicos.local, mariana.cliente@servicos.local, roberto.cliente@servicos.local, ana.cliente@servicos.local
Prestadores (senha prestador123): prestador@servicos.local, carolina.baba@servicos.local, luciana.faxineira@servicos.local, marcos.faztudo@servicos.local, rafael.eletricista@servicos.local, beatriz.jardineira@servicos.local, fernando.encanador@servicos.local, paulo.pintor@servicos.local, camila.montadora@servicos.local, daniela.manicure@servicos.local
```
