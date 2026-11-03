import { Activity, Clock3, Database, PlugZap, Server, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { DashboardPageHeader, MessageBanner, MetricCard, StatusBadge } from '../../components/DashboardPrimitives.jsx';

function duration(seconds = 0) {
  const total = Number(seconds || 0);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes}min` : `${minutes}min`;
}

function dateTime(value) {
  return value ? new Date(value).toLocaleString('pt-BR') : 'Nenhuma';
}

export function SystemHealthPanel() {
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function load() {
    setRefreshing(true);
    setMessage('');
    try {
      const result = await api('/admin/system-health');
      setData(result);
      setLastUpdated(new Date());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  async function reconcilePayments() {
    setReconciling(true);
    setMessage('');
    try {
      const result = await api('/admin/payments/reconcile', { method: 'POST', body: JSON.stringify({ limit: 50 }) });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setReconciling(false);
    }
  }

  const queues = data?.queues || {};
  const paymentWebhooks = data?.paymentWebhooks24h || {};
  const security = data?.security24h || {};
  const integrations = data?.integrations || {};
  const paymentReadiness = integrations.payment_readiness || {};

  return (
    <>
      <DashboardPageHeader
        icon={Activity}
        eyebrow="Monitoramento"
        title="Saúde do sistema"
        description="Acompanhe API, banco, migrações, sessões, integrações e filas operacionais em um único painel."
        lastUpdated={lastUpdated}
        refreshing={refreshing}
        onRefresh={load}
      />
      <MessageBanner message={message} />
      {data ? (
        <>
          <section className="system-health-hero">
            <div className="health-pulse"><Activity size={28} /></div>
            <div><span>Estado atual</span><h2>Plataforma operacional</h2><p>Última leitura em {dateTime(data.generatedAt)}.</p></div>
            <StatusBadge value="ATIVO" />
          </section>

          <section className="section active-section">
            <div className="metrics-grid health-metrics">
              <MetricCard label="API ativa há" value={duration(data.application?.uptimeSeconds)} icon={Clock3} />
              <MetricCard label="Memória da API" value={`${data.application?.memoryMb || 0} MB`} icon={Server} />
              <MetricCard label="Sessões ativas" value={Number(data.sessions?.active || 0)} icon={ShieldAlert} />
              <MetricCard label="Migrações aplicadas" value={Number(data.migrations?.applied || 0)} icon={Database} />
            </div>
          </section>

          <div className="health-layout">
            <section className="section active-section health-card">
              <div className="section-heading compact-heading"><div><h2>Infraestrutura</h2><p>Versões e sincronização do ambiente.</p></div><Database size={20} /></div>
              <dl className="health-details">
                <div><dt>Banco atual</dt><dd>{data.database?.database_name || 'Não informado'}</dd></div>
                <div><dt>MySQL / MariaDB</dt><dd>{data.database?.version || 'Não informado'}</dd></div>
                <div><dt>TLS do banco</dt><dd className={data.database?.tls_enabled ? '' : 'health-danger'}>{data.database?.tls_enabled ? (data.database?.tls_verify_certificate ? 'Ativo e verificado' : 'Ativo sem verificar certificado') : 'Desativado'}</dd></div>
                <div><dt>Node.js</dt><dd>{data.application?.nodeVersion}</dd></div>
                <div><dt>Última migração</dt><dd>{dateTime(data.migrations?.last_applied_at)}</dd></div>
                <div><dt>Métricas</dt><dd>{data.application?.metricsProtected ? 'Protegidas por token' : 'Somente desenvolvimento'}</dd></div>
                <div><dt>Reconciliação</dt><dd>{Number(data.application?.paymentReconciliationIntervalMs || 0) >= 60000 ? `${Math.round(Number(data.application.paymentReconciliationIntervalMs) / 60000)} min` : 'Manual'}</dd></div>
              </dl>
            </section>

            <section className="section active-section health-card">
              <div className="section-heading compact-heading"><div><h2>Segurança em 24 horas</h2><p>Eventos que merecem acompanhamento.</p></div><ShieldAlert size={20} /></div>
              <dl className="health-details">
                <div><dt>Alertas</dt><dd className={Number(security.alerts) ? 'health-danger' : ''}>{Number(security.alerts || 0)}</dd></div>
                <div><dt>Avisos</dt><dd>{Number(security.warnings || 0)}</dd></div>
                <div><dt>Total de eventos</dt><dd>{Number(security.total || 0)}</dd></div>
                <div><dt>Sessões encerradas</dt><dd>{Number(data.sessions?.inactive || 0)}</dd></div>
              </dl>
            </section>

            <section className="section active-section health-card">
              <div className="section-heading compact-heading"><div><h2>Filas operacionais</h2><p>Itens que ainda exigem tratamento.</p></div><Activity size={20} /></div>
              <dl className="health-details">
                <div><dt>Atendimentos ativos</dt><dd>{Number(queues.active_requests || 0)}</dd></div>
                <div><dt>Pagamentos pendentes</dt><dd>{Number(queues.pending_payments || 0)}</dd></div>
                <div><dt>Chamados abertos</dt><dd>{Number(queues.open_tickets || 0)}</dd></div>
                <div><dt>Saques / verificações</dt><dd>{Number(queues.pending_withdrawals || 0)} / {Number(queues.pending_verifications || 0)}</dd></div>
                <div><dt>Webhooks com falha (24h)</dt><dd className={Number(paymentWebhooks.failed) ? 'health-danger' : ''}>{Number(paymentWebhooks.failed || 0)}</dd></div>
              </dl>
            </section>

            <section className="section active-section health-card">
              <div className="section-heading compact-heading"><div><h2>Integrações</h2><p>Provedores selecionados na plataforma.</p></div><PlugZap size={20} /></div>
              <dl className="health-details">
                <div><dt>Pagamentos</dt><dd>{integrations.payment_provider || 'DEMO'}</dd></div>
                <div><dt>Checkout</dt><dd>{paymentReadiness.checkoutConfigured ? 'Configurado' : 'Pendente'}</dd></div>
                <div><dt>Webhook</dt><dd>{paymentReadiness.webhookConfigured ? 'Configurado' : 'Pendente'}</dd></div>
                <div><dt>Eventos processados (24h)</dt><dd>{Number(paymentWebhooks.processed || 0)}</dd></div>
                <div><dt>Email</dt><dd>{integrations.email_provider || 'DISABLED'}</dd></div>
                <div><dt>Push</dt><dd>{integrations.push_provider || 'DISABLED'}</dd></div>
                <div><dt>Atualização automática</dt><dd>A cada 60 segundos</dd></div>
              </dl>
              <button className="primary" type="button" onClick={reconcilePayments} disabled={reconciling || integrations.payment_provider === 'DEMO'}>
                {reconciling ? 'Reconciliando...' : 'Reconciliar pagamentos'}
              </button>
            </section>
          </div>
        </>
      ) : !message ? <div className="empty">Carregando diagnóstico do sistema...</div> : null}
    </>
  );
}
