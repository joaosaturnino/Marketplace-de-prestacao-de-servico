const guides = {
  CLIENTE: {
    title: 'Comece a usar o marketplace',
    steps: [
      { title: 'Encontre um serviço', description: 'Pesquise por categoria, preço, avaliação ou disponibilidade.', view: 'services', action: 'Buscar serviços' },
      { title: 'Acompanhe seus pedidos', description: 'Veja os próximos atendimentos, pagamentos e conversas com prestadores.', view: 'requests', action: 'Ver solicitações' },
      { title: 'Precisa de ajuda?', description: 'Abra um chamado e acompanhe as respostas da equipe.', view: 'support', action: 'Acessar suporte' }
    ]
  },
  PRESTADOR: {
    title: 'Prepare sua operação',
    steps: [
      { title: 'Publique seus serviços', description: 'Cadastre ofertas com preço e duração para aparecer nas buscas.', view: 'services', action: 'Gerenciar serviços' },
      { title: 'Organize sua disponibilidade', description: 'Configure horários semanais e bloqueios pontuais na agenda.', view: 'availability', action: 'Configurar agenda' },
      { title: 'Configure seus recebimentos', description: 'Cadastre sua conta e acompanhe valores líquidos e saques.', view: 'payouts', action: 'Configurar recebimentos' }
    ]
  },
  ADMIN: {
    title: 'Configure a plataforma',
    steps: [
      { title: 'Organize o catálogo', description: 'Mantenha categorias claras para facilitar a busca de serviços.', view: 'categories', action: 'Gerenciar categorias' },
      { title: 'Revise as taxas', description: 'Centralize as taxas padrão e específicas por categoria, prestador ou serviço.', view: 'service-fees', action: 'Administrar taxas' },
      { title: 'Acompanhe a operação', description: 'Monitore solicitações, reagendamentos e contestações em andamento.', view: 'service-center', action: 'Abrir central' }
    ]
  }
};

export function RoleOnboardingGuide({ role, onNavigate, onDismiss }) {
  const guide = guides[role];
  if (!guide) return null;

  return (
    <section className="onboarding-guide" aria-label="Orientação inicial">
      <div className="onboarding-guide-heading">
        <div>
          <span className="eyebrow">Primeiros passos</span>
          <h2>{guide.title}</h2>
        </div>
        <button type="button" onClick={onDismiss}>Dispensar guia</button>
      </div>
      <div className="onboarding-guide-steps">
        {guide.steps.map((step) => (
          <article className="onboarding-guide-step" key={step.view}>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
            <button type="button" onClick={() => onNavigate(step.view)}>{step.action}</button>
          </article>
        ))}
      </div>
    </section>
  );
}
