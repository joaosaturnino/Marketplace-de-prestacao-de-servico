const stages = [
  { status: 'SOLICITADO', label: 'Solicitado' },
  { status: 'ACEITO', label: 'Aceito' },
  { status: 'EM_ANDAMENTO', label: 'Em andamento' },
  { status: 'CONCLUIDO', label: 'Concluído' }
];

function getNextAction(request, role) {
  if (request.status === 'CANCELADO') return 'Esta solicitação foi cancelada.';
  if (request.payment_status !== 'PAGO') {
    return role === 'PRESTADOR'
      ? 'Aguarde a confirmação do pagamento para liberar o atendimento.'
      : role === 'ADMIN'
        ? 'Acompanhe a confirmação do pagamento.'
        : 'Conclua o pagamento para liberar o atendimento.';
  }
  if (role === 'ADMIN') {
    if (request.dispute_status === 'ABERTA' || request.dispute_status === 'EM_ANALISE') return 'Analise a contestação aberta.';
    if (request.reschedule_status === 'PENDENTE') return 'Aguarde a resposta ao reagendamento.';
    return 'Acompanhe o andamento do atendimento.';
  }
  if (request.status === 'SOLICITADO') {
    return role === 'PRESTADOR' ? 'Aceite a solicitação para confirmar o atendimento.' : 'Aguarde o prestador aceitar a solicitação.';
  }
  if (request.status === 'ACEITO') {
    if (!request.scheduled_at) {
      return role === 'PRESTADOR' ? 'Combine um horário com o cliente.' : 'Combine um horário com o prestador.';
    }
    return role === 'PRESTADOR' ? 'Inicie o atendimento quando estiver no local.' : 'Prepare-se para o atendimento agendado.';
  }
  if (request.status === 'EM_ANDAMENTO') {
    return role === 'PRESTADOR' ? 'Marque o atendimento como concluído ao finalizar.' : 'Acompanhe o atendimento até a conclusão.';
  }
  if (request.status === 'CONCLUIDO') {
    if (role === 'CLIENTE' && !request.review_rating) return 'Avalie o serviço para compartilhar sua experiência.';
    return role === 'PRESTADOR' ? 'Acompanhe o processamento do seu repasse.' : 'Atendimento concluído.';
  }
  return 'Consulte os detalhes da solicitação.';
}

export function RequestJourney({ request, role }) {
  const currentStage = stages.findIndex((stage) => stage.status === request.status);

  return (
    <section className="request-journey" aria-label="Etapas e próxima ação da solicitação">
      <ol className="request-journey-stages">
        {request.status === 'CANCELADO' ? (
          <li className="cancelled">Solicitação cancelada</li>
        ) : stages.map((stage, index) => (
          <li
            className={index < currentStage ? 'complete' : index === currentStage ? 'current' : ''}
            key={stage.status}
            aria-current={index === currentStage ? 'step' : undefined}
          >
            {stage.label}
          </li>
        ))}
      </ol>
      <p className="request-journey-next"><strong>Próxima ação:</strong> {getNextAction(request, role)}</p>
      {request.payment_status && (
        <p className="request-journey-payment">
          Pagamento: <strong>{request.payment_status === 'PAGO' ? 'Confirmado' : request.payment_status}</strong>
        </p>
      )}
    </section>
  );
}
