export function DashboardSkeleton({ label = 'Carregando painel' }) {
  return (
    <section className="dashboard-skeleton" aria-label={label} aria-busy="true" role="status">
      <span className="sr-only">{label}</span>
      <div className="skeleton-metrics">
        {Array.from({ length: 4 }, (_, index) => <span key={index} />)}
      </div>
      <div className="skeleton-layout">
        <span className="skeleton-primary" />
        <div>
          <span />
          <span />
        </div>
      </div>
    </section>
  );
}
