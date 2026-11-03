import { ShieldCheck } from 'lucide-react';
import { DataTable } from '../../components/DataTable.jsx';
import { StatusBadge } from '../../components/DashboardPrimitives.jsx';

function isBoletoOverdue(boleto) {
  if ((boleto?.boletoStatus || boleto?.status || boleto?.payment_status) !== 'PENDENTE') return false;
  const dueDate = String(boleto?.due_date || boleto?.boleto_due_date || boleto?.expires_at || '').slice(0, 10);
  if (!dueDate) return false;
  return new Date(`${dueDate}T23:59:59`).getTime() < Date.now();
}

export function AdminAuditDashboard({ users, requests, withdrawals, planBilling, onNavigate }) {
  const openStatuses = ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'];
  const activePastRequests = requests.filter((request) => (
    request.scheduled_at
    && new Date(request.scheduled_at).getTime() < Date.now()
    && openStatuses.includes(request.status)
  ));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const overdueBillings = planBilling.filter((billing) => isBoletoOverdue({
    ...billing,
    boletoStatus: billing.status
  }));
  const missingProfileUsers = users.filter((user) => !user.phone || !user.city || !user.state);
  const unverifiedProviders = users.filter((user) => user.role === 'PRESTADOR' && !user.is_verified);
  const blockedUsers = users.filter((user) => user.status === 'BLOQUEADO');
  const pendingWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  const checks = [
    {
      title: 'Atendimentos atrasados',
      count: activePastRequests.length,
      detail: 'Solicitações abertas com data agendada vencida.',
      status: activePastRequests.length ? 'PENDENTE' : 'ATIVO',
      view: 'operations'
    },
    {
      title: 'Pagamentos pendentes',
      count: pendingPayments.length,
      detail: 'Serviços contratados sem confirmação de pagamento.',
      status: pendingPayments.length ? 'PENDENTE' : 'ATIVO',
      view: 'finance'
    },
    {
      title: 'Boletos vencidos',
      count: overdueBillings.length,
      detail: 'Cobranças de planos que precisam de cobrança ou regularização.',
      status: overdueBillings.length ? 'VENCIDO' : 'ATIVO',
      view: 'boletos'
    },
    {
      title: 'Perfis incompletos',
      count: missingProfileUsers.length,
      detail: 'Usuários sem telefone, cidade ou estado cadastrado.',
      status: missingProfileUsers.length ? 'PENDENTE' : 'ATIVO',
      view: 'users'
    },
    {
      title: 'Prestadores não verificados',
      count: unverifiedProviders.length,
      detail: 'Profissionais aguardando avaliação de confiabilidade.',
      status: unverifiedProviders.length ? 'EM_ANDAMENTO' : 'ATIVO',
      view: 'users'
    },
    {
      title: 'Saques em fila',
      count: pendingWithdrawals.length,
      detail: 'Solicitações financeiras ainda em processamento.',
      status: pendingWithdrawals.length ? 'PROCESSANDO' : 'ATIVO',
      view: 'withdrawals'
    }
  ];
  const penalty = checks.reduce((total, check) => total + Math.min(18, check.count * 3), 0) + Math.min(12, blockedUsers.length * 4);
  const score = Math.max(0, 100 - penalty);
  const criticalRows = activePastRequests.slice(0, 8);

  return (
    <section className="audit-page">
      <section className="section active-section audit-hero">
        <div>
          <span className="eyebrow"><ShieldCheck size={16} /> Pontuação de controle</span>
          <h2>{score}%</h2>
          <p>
            Quanto mais perto de 100, menor o volume de pendências operacionais, financeiras e cadastrais.
          </p>
        </div>
        <div className="audit-score-panel">
          <div className="progress-track">
            <span style={{ width: `${score}%` }} />
          </div>
          <small>{checks.filter((check) => check.count > 0).length} áreas com atenção e {blockedUsers.length} usuários bloqueados.</small>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Checklist de auditoria</h2>
            <p>Use os atalhos para ir direto ao ponto de correção.</p>
          </div>
        </div>
        <div className="audit-grid">
          {checks.map((check) => (
            <article className="audit-card" key={check.title}>
              <div>
                <span>{check.title}</span>
                <StatusBadge value={check.status} />
              </div>
              <strong>{check.count}</strong>
              <small>{check.detail}</small>
              <button type="button" onClick={() => onNavigate(check.view)}>Abrir tela</button>
            </article>
          ))}
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Atendimentos que exigem revisão</h2>
            <p>Lista curta dos compromissos abertos que já passaram da data agendada.</p>
          </div>
          <button type="button" onClick={() => onNavigate('operations')}>Ver operação completa</button>
        </div>
        <DataTable rows={criticalRows} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'scheduled_at']} />
      </section>
    </section>
  );
}

