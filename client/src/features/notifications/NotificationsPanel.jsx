import { Bell, ClipboardList } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { DashboardPageHeader, MessageBanner, MetricCard, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';
import { useAutoRefresh } from '../../hooks/useAutoRefresh.js';

const defaultPreferences = {
  email_enabled: true,
  push_enabled: true,
  service_updates: true,
  billing_updates: true,
  marketing_enabled: false
};

const preferenceOptions = [
  ['email_enabled', 'Receber por email', 'Avisos importantes também no seu email.'],
  ['push_enabled', 'Notificações no celular', 'Atualizações mesmo quando o aplicativo estiver fechado.'],
  ['service_updates', 'Atualizações de serviços', 'Agenda, propostas e mudanças de status.'],
  ['billing_updates', 'Financeiro e cobranças', 'Pagamentos, boletos, taxas e repasses.'],
  ['marketing_enabled', 'Novidades e benefícios', 'Campanhas, cupons e novos recursos do É pra já.']
];

export function NotificationsPanel({ onNavigate }) {
  const [rows, setRows] = useState([]);
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [message, setMessage] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const unread = rows.filter((item) => !item.read_at).length;

  async function load() {
    try {
      const [notifications, savedPreferences] = await Promise.all([
        api('/notifications'),
        api('/notifications/preferences')
      ]);
      setRows(notifications);
      setPreferences(savedPreferences);
      setLastUpdated(new Date());
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    load().finally(() => setInitialLoading(false));
  }, []);

  useAutoRefresh({
    enabled: !initialLoading,
    onRefresh: load,
    onError: (error) => setMessage(error.message)
  });

  async function refreshNotifications() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  async function savePreference(field, checked) {
    const previous = preferences;
    const next = { ...preferences, [field]: checked };
    setPreferences(next);
    try {
      const result = await api('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(next)
      });
      setPreferences(result);
      setMessage(result.message);
    } catch (error) {
      setPreferences(previous);
      setMessage(error.message);
    }
  }

  async function markRead(item) {
    try {
      await api(`/notifications/${item.id}/read`, { method: 'PATCH' });
      window.dispatchEvent(new Event('notifications:changed'));
      if (item.action_view) onNavigate(item.action_view);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function markAll() {
    try {
      const result = await api('/notifications/read-all', { method: 'PATCH' });
      window.dispatchEvent(new Event('notifications:changed'));
      await load();
      setMessage(result.message);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      <DashboardPageHeader icon={Bell} eyebrow="Notificações" title="Central de notificações" description="Acompanhe avisos de segurança, operação, pagamentos e atualizações administrativas." lastUpdated={lastUpdated} refreshing={refreshing} onRefresh={refreshNotifications} />
      {unread ? <div className="notification-actions"><span>{unread} aviso(s) não lido(s)</span><button type="button" onClick={markAll}>Marcar todas como lidas</button></div> : null}
      <MessageBanner message={message} />
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Preferências de comunicação</h2>
            <p>Escolha quais avisos devem chegar fora da central do sistema.</p>
          </div>
        </div>
        <div className="settings-group notification-preferences-grid">
          {preferenceOptions.map(([field, title, detail]) => (
            <label className="settings-toggle" key={field}>
              <span><strong>{title}</strong><small>{detail}</small></span>
              <input type="checkbox" checked={Boolean(preferences[field])} onChange={(event) => savePreference(field, event.target.checked)} />
            </label>
          ))}
        </div>
      </section>
      <section className="section active-section">
        <div className="metrics-grid">
          <MetricCard label="Não lidas" value={unread} icon={Bell} />
          <MetricCard label="Total" value={rows.length} icon={ClipboardList} />
        </div>
        <PaginatedList
          items={rows}
          className="notification-list"
          label="Paginação de notificações"
          emptyContent={initialLoading ? <div className="empty" role="status">Carregando notificações...</div> : <div className="empty">Nenhuma notificação no momento.</div>}
          renderItem={(item) => (
            <article className={`notification-card ${item.read_at ? '' : 'unread'}`} key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small>{new Date(item.created_at).toLocaleString('pt-BR')}</small>
              </div>
              <div>
                <StatusBadge value={item.type} />
                <button type="button" onClick={() => markRead(item)}>{item.action_view ? 'Abrir' : 'Lida'}</button>
              </div>
            </article>
          )}
        />
      </section>
    </>
  );
}
