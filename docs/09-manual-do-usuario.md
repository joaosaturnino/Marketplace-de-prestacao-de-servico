# Manual de uso do Pra Já

Este manual explica como usar o Pra Já para encontrar e contratar serviços, oferecer atendimentos ou administrar a plataforma. Ele cobre a versão web e o aplicativo mobile. As telas disponíveis dependem do perfil da conta: Cliente, Prestador ou Administrador.

## 1. Antes de começar

1. Abra o endereço da versão web fornecido pela equipe responsável ou o aplicativo Pra Já no celular.
2. Na tela inicial, escolha **Entrar** e informe email e senha. Para criar uma conta, escolha **Cadastrar** e selecione **Cliente** ou **Prestador**. O perfil de Administrador é disponibilizado pela equipe responsável.
3. No cadastro, preencha os dados solicitados. A senha deve ter pelo menos oito caracteres, com letra maiúscula, minúscula e número.
4. Após entrar, confira seu nome e tipo de usuário no cabeçalho ou no menu. Use **Sair** ao terminar, principalmente em um aparelho compartilhado.

Na web, **Esqueci minha senha** fica na tela de entrada. No ambiente de desenvolvimento, o sistema pode mostrar um token de teste. Em produção, a recuperação depende da configuração de envio das instruções pela equipe responsável. O aplicativo mobile permite entrar e cadastrar; para recuperar a senha, use a versão web.

## 2. Como navegar

**Web:** use o menu lateral para abrir as áreas do seu perfil. O nome da tela também aparece no título da aba do navegador. Você pode alternar o tema claro ou escuro no cabeçalho.

**Mobile:** a barra inferior reúne as áreas mais usadas. Toque em **Menu** para ver as demais telas agrupadas por assunto. O menu mostra seu nome, email e perfil. Há controles de tema e saída no cabeçalho.

Em ambos, **Visão geral** ou **Resumo** apresenta indicadores e atalhos; **Alertas** mostra pendências; **Notificações** reúne avisos da conta; **Suporte** permite abrir e acompanhar chamados; **Meu perfil** permite corrigir dados cadastrais; **Segurança** reúne senha, acessos e sessões.

## 3. Cliente

### Buscar e solicitar um serviço

1. Abra **Buscar serviços** na web ou **Buscar** no app.
2. Pesquise pelo nome e use os filtros de categoria, preço ou prestador verificado. A lista de favoritos ajuda a voltar aos serviços de interesse.
3. Abra o serviço desejado e escolha **Solicitar**.
4. Informe data e horário, endereço e observações. Escolha PIX, boleto, cartão ou dinheiro, conforme as opções apresentadas.
5. Confira o resumo e confirme. A solicitação aparece em **Minhas solicitações** ou **Solicitações**.

O sistema registra a forma de pagamento escolhida. PIX e boletos exibidos no ambiente atual usam confirmação manual de teste; confirme somente quando souber que o pagamento foi realizado. Para dinheiro, o pagamento ocorre diretamente com o prestador. A tela não representa uma integração bancária ou de adquirência em tempo real.

### Acompanhar o atendimento

Em **Solicitações**, acompanhe a situação do pedido, o prestador, o valor e o agendamento. Na web, é possível conversar com o prestador, cancelar ou excluir pedidos quando a ação estiver disponível e avaliar um atendimento concluído. No mobile, é possível acompanhar e cancelar um pedido em aberto. A **Agenda** organiza os atendimentos por data.

### Pagamentos, boletos e planos

**Pagamentos** mostra a forma escolhida e a situação de cada cobrança. **Boletos** reúne boletos de serviços e de assinaturas, com valor, vencimento e linha digitável. Na web, a linha pode ser copiada e o boleto pode ser impresso. Consulte **Planos** para comparar mensalidade e limite de solicitações; escolha **Assinar** para mudar de plano. Um plano pago pode gerar boleto, e uma cobrança pendente pode limitar nova troca de plano.

### Organização pessoal

**Minha rotina** ou **Rotina** resume tarefas e pendências. **Orçamento** na web, ou **Gastos** no mobile, mostra valores de serviços e ajuda no controle mensal. Essas visões usam os dados da conta e não substituem um extrato bancário.

## 4. Prestador

### Preparar a conta

1. Abra **Meu perfil** e complete telefone, cidade, documento e apresentação.
2. Em **Verificação**, informe o tipo e número do documento, um link para o documento e observações. Acompanhe a situação da análise na mesma tela.
3. Consulte **Planos** para entender mensalidade, comissão e limite de serviços antes de assinar.

### Cadastrar e atender serviços

Na web, abra **Meus serviços**, selecione a categoria, descreva o trabalho, informe preço e duração e salve. Você pode editar e pausar ou ativar o anúncio. No mobile, **Serviços** permite cadastrar, pausar e ativar; a categoria é informada pelo identificador mostrado na tela.

Em **Solicitações**, veja cliente, data, endereço, valor, taxa e repasse. Use **Aceitar**, **Iniciar** e **Finalizar** conforme o andamento real. A **Agenda** reúne atendimentos programados. Na web, a conversa do pedido permite trocar mensagens com o cliente.

### Acompanhar resultados e retirar saldo

**Financeiro** mostra receitas, taxas e valores de repasse. **Saques** permite cadastrar conta ou chave PIX e solicitar uma retirada quando houver saldo disponível. O administrador acompanha o processamento da solicitação. **Boletos** mostra cobranças dos planos. **Avaliações**, **Clientes**, **Metas** e **Precificação** ajudam a acompanhar a operação e o desempenho comercial.

## 5. Administrador

### Acompanhar a operação

**Visão geral** ou **Resumo** mostra os indicadores da plataforma. **Alertas** aponta pendências. **Operação** reúne solicitações e estados de atendimento. **Auditoria** sinaliza situações que exigem revisão, como atendimento atrasado, pagamento pendente, boleto vencido, perfil incompleto ou saque em fila. Esses indicadores são calculados pelos dados registrados no sistema.

### Administrar cadastros

Na web, **Usuários** permite consultar contas e alterar o status de acesso ou a verificação do prestador. **Categorias** permite criar e editar as áreas de serviço. **Verificações** permite analisar solicitações documentais, aprovar ou recusar e registrar uma observação. No mobile, Usuários e Categorias são telas de consulta; Verificações permite aprovar ou recusar.

### Planos, boletos e saques

Na web, **Planos** permite criar, editar, ativar e pausar planos para Cliente ou Prestador. Informe mensalidade, comissão quando aplicável, limites, nível de suporte, percentual de multa por atraso e o número de dias até o vencimento do boleto. O campo de vencimento é um prazo em dias para novas cobranças, não uma data fixa do calendário.

**Boletos** é a área para acompanhar as cobranças de serviços e de planos. Não procure a lista de boletos dentro de **Planos**. Na web, o administrador pode marcar uma cobrança de plano como paga ou cancelada, conforme a operação realizada. **Saques** permite acompanhar e atualizar o estado das retiradas de prestadores. No mobile, Planos, Usuários, Categorias e Saques administrativos oferecem principalmente consulta; para editar regras de plano e outras ações administrativas completas, use a web.

### Relatórios e suporte

**Relatórios** na web permite examinar bases gerenciais e exportar CSV. No mobile, a tela mostra resumos das bases. **Simulador** oferece projeções comerciais estimadas; elas não são valores recebidos. Em **Suporte**, abra um chamado, leia a conversa, responda e atualize o status quando a ação estiver disponível.

## 6. Telas comuns

### Notificações e suporte

Abra **Notificações** para ver avisos e, quando houver ação associada, ir para a tela relacionada. Na web, é possível marcar uma notificação ou todas como lidas. Para pedir ajuda, abra **Suporte**, crie um chamado com assunto, categoria, prioridade e mensagem; depois acompanhe as respostas na conversa. O administrador pode responder e fechar chamados.

### Perfil e segurança

Em **Meu perfil**, atualize nome, email e os dados próprios do seu perfil. Em **Segurança**, confira acessos recentes, altere a senha e encerre outras sessões. Na web, também é possível encerrar uma sessão específica; no mobile, use **Encerrar outras sessões**. Se a senha for alterada, os acessos antigos são encerrados. Caso a sessão expire, entre novamente.

## 7. Entenda os estados

| Área | Estados principais | O que significam |
| --- | --- | --- |
| Solicitação | Solicitado, Aceito, Em andamento, Concluído, Cancelado | Mostram a etapa do atendimento. |
| Pagamento | Pendente, Pago, Estornado | Mostram a situação financeira do pedido. |
| Boleto | Pendente, Pago, Cancelado | Mostram a situação da cobrança. |
| Saque | Solicitado, Processando, Pago, Recusado | Mostram a etapa da retirada. |
| Suporte | Aberto, Em análise, Respondido, Fechado | Mostram o andamento do chamado. |
| Verificação | Pendente, Aprovado, Recusado | Mostram a análise do prestador. |

## 8. Quando algo não funcionar

- **Não consigo entrar:** confira email e senha. Após várias tentativas inválidas, a conta pode ficar temporariamente bloqueada. Use a recuperação de senha na web ou contate o suporte.
- **Uma tela não aparece:** confirme o perfil da conta. Algumas funções são exclusivas de Cliente, Prestador ou Administrador. No mobile, veja também **Menu**.
- **O app não carrega dados:** verifique a internet e tente abrir a tela novamente. Em uma instalação local, o celular precisa acessar a API configurada pela equipe responsável.
- **Um pagamento ou boleto continua pendente:** confira a situação da cobrança antes de usar uma confirmação manual. Se houver divergência, abra um chamado em **Suporte**.
- **Uma alteração não apareceu:** atualize a página web ou volte à tela no app. Se persistir, saia e entre novamente.

## 9. Diferenças importantes entre web e mobile

A web concentra ferramentas administrativas de edição, exportação de relatórios, impressão de boletos, conversa em solicitações, avaliação de serviços e recuperação de senha. O app concentra consulta, acompanhamento e ações frequentes em telas compactas. A sessão mobile atual não é preservada após fechar completamente o aplicativo; entre novamente ao reabri-lo.

Este manual descreve as funções presentes no código revisado em setembro de 2026. O acesso efetivo depende da configuração da API, do banco de dados e das permissões da conta.
