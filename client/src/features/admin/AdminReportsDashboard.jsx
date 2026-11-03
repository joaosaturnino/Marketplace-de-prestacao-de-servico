import { ArrowUpDown, ClipboardList, Download, ReceiptText, ShieldCheck, UsersRound, WalletCards } from 'lucide-react';
import { exportCsv } from '../../components/DataTable.jsx';

export function AdminReportsDashboard({ users, requests, transactions, withdrawals, planBilling, planSummary }) {
  const reportCards = [
    {
      title: 'Usuários',
      icon: UsersRound,
      tone: 'primary',
      detail: `${users.length} contas cadastradas`,
      rows: users,
      columns: ['name', 'email', 'role', 'status', 'city', 'state', 'services_count', 'requests_count', 'gross_volume'],
      filename: 'relatorio-usuários.csv'
    },
    {
      title: 'Operação',
      icon: ClipboardList,
      tone: 'info',
      detail: `${requests.length} solicitações`,
      rows: requests,
      columns: ['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'payment_method', 'total_amount', 'platform_fee', 'provider_amount'],
      filename: 'relatorio-operação.csv'
    },
    {
      title: 'Transações',
      icon: ArrowUpDown,
      tone: 'success',
      detail: `${transactions.length} lançamentos financeiros`,
      rows: transactions,
      columns: ['request_id', 'type', 'description', 'amount', 'created_at'],
      filename: 'relatorio-transações.csv'
    },
    {
      title: 'Boletos de planos',
      icon: ReceiptText,
      tone: 'warning',
      detail: `${planBilling.length} cobranças de assinatura`,
      rows: planBilling,
      columns: ['plan_name', 'target_role', 'amount', 'late_fee_rate', 'status', 'due_date', 'paid_at'],
      filename: 'relatorio-boletos-planos.csv'
    },
    {
      title: 'Saques',
      icon: WalletCards,
      tone: 'accent',
      detail: `${withdrawals.length} solicitações de saque`,
      rows: withdrawals,
      columns: ['provider_name', 'provider_email', 'amount', 'method', 'status', 'created_at', 'paid_at'],
      filename: 'relatorio-saques.csv'
    },
    {
      title: 'Planos',
      icon: ShieldCheck,
      tone: 'neutral',
      detail: `${planSummary.plans?.length || 0} planos comerciais`,
      rows: planSummary.plans || [],
      columns: ['name', 'target_role', 'monthly_price', 'commission_rate', 'late_fee_rate', 'billing_due_days', 'active_subscriptions', 'monthly_recurring_revenue'],
      filename: 'relatorio-planos.csv'
    }
  ];

  return (
    <section className="reports-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Central de relatórios</h2>
            <p>Escolha uma base e exporte os dados visíveis em CSV para conferência externa.</p>
          </div>
        </div>
        <div className="report-grid">
          {reportCards.map((report) => {
            const Icon = report.icon;
            return (
              <article className={`report-card report-${report.tone}`} key={report.title}>
                <div className="report-card-head">
                  <span className="report-icon"><Icon size={18} /></span>
                  <span className="report-label">{report.title}</span>
                </div>
                <strong>{report.detail}</strong>
                <div className="report-card-footer">
                  <small>{report.columns.length} campos padronizados</small>
                  <button
                    type="button"
                    onClick={() => exportCsv(report.filename, report.rows, report.columns)}
                    disabled={!report.rows.length}
                    title={`Exportar relatório de ${report.title.toLowerCase()}`}
                  >
                    <Download size={16} /> <span>Exportar CSV</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Resumo dos relatórios</h2>
            <p>Indicadores rápidos para conferir a cobertura dos dados exportáveis.</p>
          </div>
        </div>
        <div className="insight-grid">
          <article className="insight-card insight-neutral"><span>Bases</span><strong>{reportCards.length}</strong><small>Relatórios disponíveis</small></article>
          <article className="insight-card insight-success"><span>Registros</span><strong>{reportCards.reduce((total, report) => total + report.rows.length, 0)}</strong><small>Total exportável</small></article>
          <article className="insight-card insight-warning"><span>Pendências</span><strong>{requests.filter((request) => request.payment_status !== 'PAGO').length}</strong><small>Pagamentos não confirmados</small></article>
        </div>
      </section>
    </section>
  );
}

