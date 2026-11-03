import { Clock3, Copy, MonitorSmartphone, Save, ShieldCheck, UsersRound, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { MessageBanner, MetricCard, StatusBadge } from '../../components/DashboardPrimitives.jsx';

function formatSecurityEvent(value) {
  const labels = {
    AUTH_REGISTER: 'Cadastro realizado', AUTH_REGISTER_DUPLICATE_EMAIL: 'Tentativa de cadastro duplicado', AUTH_LOGIN_SUCCESS: 'Login realizado', AUTH_LOGIN_FAILED: 'Login inválido', AUTH_LOGIN_UNKNOWN_EMAIL: 'Login com email desconhecido', AUTH_LOGIN_LOCKED: 'Login em conta bloqueada', AUTH_LOGIN_LOCKED_BY_FAILURES: 'Conta bloqueada por tentativas', AUTH_LOGIN_BLOCKED_USER: 'Login de usuário bloqueado', AUTH_TWO_FACTOR_REQUIRED: 'Segundo fator solicitado', AUTH_TWO_FACTOR_FAILED: 'Código de segundo fator inválido', PROFILE_UPDATED: 'Perfil atualizado', SECURITY_PASSWORD_CHANGE_FAILED: 'Falha ao trocar senha', SECURITY_PASSWORD_CHANGED: 'Senha alterada', SECURITY_SESSION_REVOKED: 'Sessão encerrada', SECURITY_OTHER_SESSIONS_REVOKED: 'Outras sessões encerradas', SECURITY_TWO_FACTOR_SETUP_STARTED: 'Configuração de 2FA iniciada', SECURITY_TWO_FACTOR_ENABLE_FAILED: 'Falha ao ativar 2FA', SECURITY_TWO_FACTOR_ENABLED: 'Autenticação em duas etapas ativada', SECURITY_TWO_FACTOR_DISABLED: 'Autenticação em duas etapas desativada', ADMIN_USER_STATUS_CHANGED: 'Status de usuário alterado', ADMIN_PROVIDER_VERIFICATION_CHANGED: 'Verificação de prestador alterada', ADMIN_PROVIDER_SERVICE_FEE_CHANGED: 'Taxa de serviço do prestador alterada', ADMIN_SERVICE_FEE_CHANGED: 'Taxa específica de serviço alterada', ADMIN_PLAN_CREATED: 'Plano criado', ADMIN_PLAN_UPDATED: 'Plano atualizado', ADMIN_CATEGORY_CREATED: 'Categoria criada', ADMIN_CATEGORY_UPDATED: 'Categoria atualizada', ADMIN_WITHDRAWAL_STATUS_CHANGED: 'Status de saque alterado', ADMIN_PLAN_BILLING_STATUS_CHANGED: 'Status de boleto alterado', ADMIN_PLAN_BILLING_RULES_CHANGED: 'Regra de boleto alterada'
  };
  return labels[value] || value || '-';
}

function formatSessionAgent(value) {
  if (!value) return 'Dispositivo não identificado';
  if (value.includes('Mobile') || value.includes('Android') || value.includes('iPhone')) return 'Acesso mobile';
  if (value.includes('Chrome')) return 'Navegador Chrome';
  if (value.includes('Firefox')) return 'Navegador Firefox';
  if (value.includes('Safari')) return 'Navegador Safari';
  if (value.includes('Edg')) return 'Navegador Edge';
  return 'Navegador ou aplicativo';
}

export function SecurityPanel({ user, onSessionUpdate }) {
  const [security, setSecurity] = useState(null);
  const [adminSummary, setAdminSummary] = useState(null);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [twoFactorSetup, setTwoFactorSetup] = useState(null);
  const [twoFactorForm, setTwoFactorForm] = useState({ code: '', password: '' });

  async function loadSecurity() {
    setLoading(true);
    setMessage('');

    try {
      const [ownData, sessionsData, adminData] = await Promise.all([
        api('/security/me'),
        api('/security/sessions'),
        user.role === 'ADMIN' ? api('/security/admin/summary') : Promise.resolve(null)
      ]);
      setSecurity({ ...ownData, sessions: sessionsData });
      setAdminSummary(adminData);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSecurity();
  }, [user.id, user.role]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function changePassword(event) {
    event.preventDefault();
    setMessage('');

    if (form.newPassword !== form.confirmPassword) {
      setMessage('A confirmação da senha não confere.');
      return;
    }

    setSaving(true);
    try {
      const session = await api('/security/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword
        })
      });
      onSessionUpdate(session);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage(session.message);
      await loadSecurity();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function revokeUserSession(sessionId) {
    setMessage('');
    try {
      const result = await api(`/security/sessions/${sessionId}/revoke`, { method: 'PATCH' });
      setMessage(result.message);
      await loadSecurity();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function revokeOtherUserSessions() {
    setMessage('');
    try {
      const result = await api('/security/sessions/revoke-others', { method: 'PATCH' });
      setMessage(result.message);
      await loadSecurity();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function startTwoFactorSetup() {
    setMessage('');
    try {
      const result = await api('/security/two-factor/setup', { method: 'POST' });
      setTwoFactorSetup(result);
      setMessage(result.message);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function enableTwoFactor(event) {
    event.preventDefault();
    setMessage('');
    try {
      const result = await api('/security/two-factor/enable', { method: 'POST', body: JSON.stringify({ code: twoFactorForm.code }) });
      setTwoFactorSetup(null);
      setTwoFactorForm({ code: '', password: '' });
      setMessage(result.message);
      await loadSecurity();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function disableTwoFactor(event) {
    event.preventDefault();
    setMessage('');
    try {
      const result = await api('/security/two-factor', { method: 'DELETE', body: JSON.stringify(twoFactorForm) });
      setTwoFactorForm({ code: '', password: '' });
      setMessage(result.message);
      await loadSecurity();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function copyTwoFactorSecret() {
    if (!twoFactorSetup?.secret) return;
    await navigator.clipboard.writeText(twoFactorSetup.secret);
    setMessage('Chave do autenticador copiada.');
  }

  const account = security?.user || {};
  const twoFactorEnabled = Boolean(account.two_factor_enabled);
  const events = security?.events || [];
  const sessions = security?.sessions || [];
  const stats = adminSummary?.stats || {};
  const recentEvents = adminSummary?.recentEvents || [];
  const eventsByType = adminSummary?.eventsByType || [];

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><ShieldCheck size={16} /> Segurança</span>
          <h2>Verificação e proteção da conta</h2>
          <p>Acompanhe acessos, troque sua senha e veja alertas de segurança do sistema.</p>
        </div>
        <button type="button" onClick={loadSecurity} disabled={loading}>
          <Clock3 size={18} /> Atualizar
        </button>
      </header>

      <MessageBanner message={message} />

      <section className="security-grid">
        <article className="panel">
          <div className="panel-title">
            <h3>Status da conta</h3>
            <ShieldCheck size={18} />
          </div>
          <div className="security-status-list">
            <div>
              <span>Status</span>
              <strong>{account.status || '-'}</strong>
            </div>
            <div>
              <span>Último login</span>
              <strong>{account.last_login_at ? new Date(account.last_login_at).toLocaleString('pt-BR') : 'Não registrado'}</strong>
            </div>
            <div>
              <span>Senha alterada em</span>
              <strong>{account.password_changed_at ? new Date(account.password_changed_at).toLocaleDateString('pt-BR') : '-'}</strong>
            </div>
            <div>
              <span>Tentativas inválidas</span>
              <strong>{account.failed_login_attempts || 0}</strong>
            </div>
          </div>
          <ul className="security-recommendations">
            {(security?.recommendations || ['Carregando recomendações...']).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="panel two-factor-panel">
          <div className="panel-title">
            <h3>Autenticação em duas etapas</h3>
            <ShieldCheck size={18} />
          </div>
          <StatusBadge value={twoFactorEnabled ? 'ATIVA' : 'DESATIVADA'} />
          <p className="hint">Use Google Authenticator, Microsoft Authenticator, Authy ou outro aplicativo compatível com TOTP.</p>
          {!twoFactorEnabled && !twoFactorSetup && <button className="primary" type="button" onClick={startTwoFactorSetup}>Configurar autenticador</button>}
          {!twoFactorEnabled && twoFactorSetup && (
            <form className="two-factor-setup" onSubmit={enableTwoFactor}>
              <label>Chave manual<div className="secret-field"><code>{twoFactorSetup.secret}</code><button className="icon-only" type="button" onClick={copyTwoFactorSecret} title="Copiar chave"><Copy size={16} /></button></div></label>
              <label>Código de confirmação<input required inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={twoFactorForm.code} onChange={(event) => setTwoFactorForm((current) => ({ ...current, code: event.target.value.replace(/\D/g, '').slice(0, 6) }))} placeholder="000000" /></label>
              <button className="primary" type="submit">Ativar proteção</button>
            </form>
          )}
          {twoFactorEnabled && (
            <form className="two-factor-setup" onSubmit={disableTwoFactor}>
              <label>Senha atual<input required type="password" autoComplete="current-password" value={twoFactorForm.password} onChange={(event) => setTwoFactorForm((current) => ({ ...current, password: event.target.value }))} /></label>
              <label>Código atual<input required inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={twoFactorForm.code} onChange={(event) => setTwoFactorForm((current) => ({ ...current, code: event.target.value.replace(/\D/g, '').slice(0, 6) }))} /></label>
              <button className="danger" type="submit">Desativar 2FA</button>
            </form>
          )}
        </article>

        <form className="panel" onSubmit={changePassword}>
          <div className="panel-title">
            <h3>Alterar senha</h3>
            <Save size={18} />
          </div>
          <label>
            Senha atual
            <input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => update('currentPassword', event.target.value)} />
          </label>
          <label>
            Nova senha
            <input type="password" autoComplete="new-password" value={form.newPassword} onChange={(event) => update('newPassword', event.target.value)} />
          </label>
          <label>
            Confirmar nova senha
            <input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} />
          </label>
          <p className="hint">Use pelo menos 8 caracteres com letras maiúsculas, minúsculas e número.</p>
          <button className="primary" type="submit" disabled={saving || loading}>
            <Save size={18} /> {saving ? 'Alterando...' : 'Alterar senha'}
          </button>
        </form>
      </section>

      <section className="section active-section">
        <div className="panel-title">
          <h3>Sessões e dispositivos</h3>
          <MonitorSmartphone size={18} />
        </div>
        <div className="security-session-actions">
          <span>{sessions.filter((item) => !item.revoked_at && new Date(item.expires_at).getTime() > Date.now()).length} sessão(ões) ativa(s)</span>
          <button type="button" onClick={revokeOtherUserSessions} disabled={!sessions.some((item) => !item.current && !item.revoked_at)}>
            Encerrar outras sessões
          </button>
        </div>
        <div className="security-events-list">
          {sessions.length === 0 ? (
            <div className="empty">Nenhuma sessão registrada para esta conta.</div>
          ) : (
            sessions.map((session) => (
              <article key={session.id} className={`security-event-card session-card ${session.current ? 'current' : ''}`}>
                <div>
                  <strong>{session.current ? 'Dispositivo atual' : formatSessionAgent(session.user_agent)}</strong>
                  <small>{session.ip_address || 'IP não identificado'} - criado em {new Date(session.created_at).toLocaleString('pt-BR')}</small>
                </div>
                <div>
                  <StatusBadge value={session.revoked_at ? 'ENCERRADA' : 'ATIVA'} />
                  <small>Último uso: {session.last_seen_at ? new Date(session.last_seen_at).toLocaleString('pt-BR') : '-'}</small>
                  {!session.current && !session.revoked_at && (
                    <button type="button" className="danger" onClick={() => revokeUserSession(session.id)}>Encerrar</button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="section active-section">
        <div className="panel-title">
          <h3>Eventos recentes da minha conta</h3>
          <Clock3 size={18} />
        </div>
        <div className="security-events-list">
          {events.length === 0 ? (
            <div className="empty">Nenhum evento de segurança registrado para sua conta.</div>
          ) : (
            events.map((event) => (
              <article key={event.id} className="security-event-card">
                <div>
                  <strong>{formatSecurityEvent(event.event_type)}</strong>
                  <small>{event.ip_address || 'IP não identificado'} - {event.user_agent || 'Dispositivo não informado'}</small>
                </div>
                <div>
                  <StatusBadge value={event.severity} />
                  <small>{new Date(event.created_at).toLocaleString('pt-BR')}</small>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {user.role === 'ADMIN' && (
        <section className="section active-section admin-security">
          <div className="panel-title">
            <h3>Segurança da plataforma</h3>
            <ShieldCheck size={18} />
          </div>
          <div className="metrics-grid">
            <MetricCard label="Usuários bloqueados" value={stats.blocked_users || 0} icon={UsersRound} />
            <MetricCard label="Bloqueios temporários" value={stats.locked_users || 0} icon={ShieldCheck} />
            <MetricCard label="Falhas de login" value={stats.users_with_failed_attempts || 0} icon={XCircle} />
            <MetricCard label="Senhas antigas" value={stats.stale_passwords || 0} icon={Clock3} />
            <MetricCard label="Contas com 2FA" value={`${stats.two_factor_users || 0} de ${stats.total_users || 0}`} icon={ShieldCheck} />
          </div>

          <div className="security-admin-grid">
            <div>
              <h4>Eventos por tipo</h4>
              <div className="security-events-list compact-list">
                {eventsByType.map((event) => (
                  <article key={`${event.event_type}-${event.severity}`} className="security-event-card">
                    <div>
                      <strong>{formatSecurityEvent(event.event_type)}</strong>
                      <small>Último em {event.last_seen_at ? new Date(event.last_seen_at).toLocaleString('pt-BR') : '-'}</small>
                    </div>
                    <div>
                      <StatusBadge value={event.severity} />
                      <strong>{event.total}</strong>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            <div>
              <h4>Eventos recentes</h4>
              <div className="security-events-list compact-list">
                {recentEvents.map((event) => (
                  <article key={event.id} className="security-event-card">
                    <div>
                      <strong>{formatSecurityEvent(event.event_type)}</strong>
                      <small>{event.user_name || 'Sistema'} - {event.user_email || event.ip_address || '-'}</small>
                    </div>
                    <div>
                      <StatusBadge value={event.severity} />
                      <small>{new Date(event.created_at).toLocaleString('pt-BR')}</small>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
