import { Clock3, RefreshCw } from 'lucide-react';

export function StatusBadge({ value }) {
  return <span className={`badge badge-${String(value).toLowerCase()}`}>{value}</span>;
}

export function MessageBanner({ message }) {
  if (!message) return null;
  const normalized = String(message).toLowerCase();
  const errorSignals = ['erro', 'nao ', 'não ', 'inval', 'bloque', 'atingiu', 'indisponível', 'obrigatório', 'falha', 'expirado'];
  const success = !errorSignals.some((signal) => normalized.includes(signal));
  return <div className={success ? 'notice' : 'error'} role={success ? 'status' : 'alert'} aria-live="polite">{message}</div>;
}

export function MetricCard({ label, value, icon: Icon }) {
  return (
    <article className="metric-card">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      {Icon ? <Icon size={20} /> : null}
    </article>
  );
}

export function MetricGrid({ metrics }) {
  return (
    <section className="metrics">
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <article className="metric" key={metric.label}>
            <span className="metric-icon"><Icon size={21} /></span>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            {metric.detail ? <small className="metric-detail">{metric.detail}</small> : null}
          </article>
        );
      })}
    </section>
  );
}

export function DashboardPageHeader({ icon: Icon, eyebrow, title, description, lastUpdated, refreshing = false, onRefresh }) {
  const updatedLabel = lastUpdated
    ? new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(lastUpdated)
    : '--:--';

  return (
    <header className="page-header">
      <div className="page-header-copy">
        <span className="eyebrow"><Icon size={16} /> {eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <div className="page-header-status" aria-live="polite">
        <span><Clock3 size={14} /> Sincronizado às {updatedLabel}</span>
        <button type="button" onClick={onRefresh} disabled={refreshing} title="Atualizar dados da tela">
          <RefreshCw className={refreshing ? 'is-spinning' : ''} size={16} />
          <span>{refreshing ? 'Atualizando' : 'Atualizar'}</span>
        </button>
      </div>
    </header>
  );
}
