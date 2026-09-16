import {
  ArrowUpDown,
  Banknote,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Copy,
  Clock3,
  CreditCard,
  Download,
  Handshake,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  MonitorSmartphone,
  Moon,
  Pencil,
  Printer,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Save,
  Star,
  Sun,
  Tags,
  Trash2,
  XCircle,
  ReceiptText,
  UserCog,
  UserRoundPlus,
  UsersRound,
  WalletCards
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { columnLabels, defaultViews, navItems, roles } from './config/navigation.jsx';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function useAuth() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      if (!saved) return null;

      const parsed = JSON.parse(saved);
      return parsed?.role && defaultViews[parsed.role] ? parsed : null;
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return null;
    }
  });

  useEffect(() => {
    function handleExpiredSession() {
      setUser(null);
    }
    window.addEventListener('auth:expired', handleExpiredSession);
    return () => window.removeEventListener('auth:expired', handleExpiredSession);
  }, []);

  function saveSession(session) {
    if (!session?.token || !session?.user?.role || !defaultViews[session.user.role]) {
      throw new Error('Sessão inválida recebida da API.');
    }

    localStorage.setItem('token', session.token);
    localStorage.setItem('user', JSON.stringify(session.user));
    setUser(session.user);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  return { user, saveSession, logout };
}

function useTheme() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMédia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  return { theme, toggleTheme };
}

function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark';

  return (
    <button className="theme-toggle" type="button" onClick={onToggle} title={isDark ? 'Usar modo claro' : 'Usar modo escuro'}>
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
      <span>{isDark ? 'Claro' : 'Escuro'}</span>
    </button>
  );
}

function LoginScreen({ onLogin, theme, onToggleTheme }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('CLIENTE');
  const [form, setForm] = useState({
    name: '',
    email: 'cliente@servicos.local',
    password: 'cliente123',
    resetToken: '',
    newPassword: '',
    phone: '',
    city: '',
    state: '',
    address: '',
    document: '',
    bio: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : { ...form, role };
      const session = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      onLogin(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function requestPasswordReset() {
    setError('');
    setLoading(true);
    try {
      const result = await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: form.email })
      });
      setError(result.resetToken ? `${result.message} Token de teste: ${result.resetToken}` : result.message);
      if (result.resetToken) update('resetToken', result.resetToken);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword() {
    setError('');
    setLoading(true);
    try {
      const session = await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: form.resetToken, password: form.newPassword })
      });
      onLogin(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function useDemo(email, password) {
    setMode('login');
    setForm((current) => ({ ...current, email, password }));
  }

  return (
    <main className="auth-shell">
      <div className="auth-theme">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <section className="auth-panel">
        <div>
          <span className="eyebrow"><Sparkles size={16} /> Plataforma de serviços</span>
          <h1>Operação completa para serviços, agenda e financeiro.</h1>
          <p>
            Clientes encontram profissionais, prestadores gerenciam ofertas e a administração acompanha
            pagamentos, taxas e repasses com visão centralizada.
          </p>
        </div>

        <div className="auth-proof">
          <div>
            <strong>3</strong>
            <span>perfis de acesso</span>
          </div>
          <div>
            <strong>3</strong>
            <span>planos comerciais</span>
          </div>
          <div>
            <strong>JWT</strong>
            <span>sessão protegida</span>
          </div>
        </div>
      </section>

      <form className="auth-card" onSubmit={submit}>
        <div>
          <span className="form-kicker">{mode === 'login' ? 'Acesso ao painel' : 'Novo cadastro'}</span>
          <h2>{mode === 'login' ? 'Entrar na conta' : 'Criar conta'}</h2>
        </div>

        <div className="segmented">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
            Entrar
          </button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
            Cadastrar
          </button>
        </div>

        {mode === 'register' && (
          <>
            <label>
              Tipo de cadastro
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="CLIENTE">Cliente</option>
                <option value="PRESTADOR">Prestador</option>
              </select>
            </label>
            <label>
              Nome
              <input value={form.name} onChange={(event) => update('name', event.target.value)} />
            </label>
          </>
        )}

        <label>
          Email
          <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} />
        </label>
        <label>
          Senha
          <input type="password" value={form.password} onChange={(event) => update('password', event.target.value)} />
        </label>
        {mode === 'register' && <p className="hint">Use pelo menos 8 caracteres com maiúscula, minúscula e número.</p>}

        {mode === 'register' && (
          <>
            <div className="form-grid">
              <label>
                Telefone
                <input value={form.phone} onChange={(event) => update('phone', event.target.value)} />
              </label>
              <label>
                UF
                <input maxLength="2" value={form.state} onChange={(event) => update('state', event.target.value.toUpperCase())} />
              </label>
            </div>
            <label>
              Cidade
              <input value={form.city} onChange={(event) => update('city', event.target.value)} />
            </label>
            {role === 'CLIENTE' ? (
              <label>
                Endereço
                <input value={form.address} onChange={(event) => update('address', event.target.value)} />
              </label>
            ) : (
              <>
                <label>
                  CPF/CNPJ
                  <input value={form.document} onChange={(event) => update('document', event.target.value)} />
                </label>
                <label>
                  Apresentação
                  <textarea value={form.bio} onChange={(event) => update('bio', event.target.value)} />
                </label>
              </>
            )}
          </>
        )}

        {mode === 'login' && (
          <details className="password-reset-box">
            <summary>Esqueci minha senha</summary>
            <p className="hint">Informe o email, gere o token e defina uma nova senha forte.</p>
            <button type="button" onClick={requestPasswordReset} disabled={loading}>Gerar token de recuperação</button>
            <label>
              Token
              <input value={form.resetToken} onChange={(event) => update('resetToken', event.target.value)} />
            </label>
            <label>
              Nova senha
              <input type="password" value={form.newPassword} onChange={(event) => update('newPassword', event.target.value)} />
            </label>
            <button type="button" className="primary" onClick={resetPassword} disabled={loading}>Redefinir senha</button>
          </details>
        )}

        {error && <div className="error">{error}</div>}
        <button className="primary" type="submit" disabled={loading}>
          {loading ? 'Enviando...' : mode === 'login' ? 'Entrar no sistema' : 'Criar cadastro'}
        </button>

        <div className="demo-block">
          <span>Contas de demonstração</span>
          <div className="demo-row">
            <button type="button" onClick={() => useDemo('cliente@servicos.local', 'cliente123')}>
              Cliente
            </button>
            <button type="button" onClick={() => useDemo('prestador@servicos.local', 'prestador123')}>
              Prestador
            </button>
            <button type="button" onClick={() => useDemo('admin@servicos.local', 'admin123')}>
              Admin
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}

function AppShell({ user, theme, activeView, onNavigate, onToggleTheme, onLogout, children }) {
  const roleClass = `role-${String(user.role || '').toLowerCase()}`;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Handshake size={21} /></span>
          <div>
            <strong>Pra Já</strong>
            <span>serviços certos, sem espera</span>
            <strong className={`role-indicator brand-role ${roleClass}`}>{roles[user.role]}</strong>
            <small className="brand-user">{user.name}</small>
          </div>
        </div>
        <nav className="nav-stack" aria-label="Navegação principal">
          {navItems[user.role].map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={activeView === item.id ? 'active' : ''}
                type="button"
                key={item.id}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={17} /> {item.label}
              </button>
            );
          })}
        </nav>
        <nav className="mobile-tabs" aria-label="Navegação secundária">
          {navItems[user.role].map((item) => (
            <button
              className={activeView === item.id ? 'active' : ''}
              type="button"
              key={item.id}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <button className={`user-box ${activeView === 'profile' ? 'active' : ''}`} type="button" onClick={() => onNavigate('profile')}>
          <strong>{user.name}</strong>
          <small>{user.email}</small>
          <span>Meu perfil</span>
        </button>
        <div className="sidebar-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button className="ghost" type="button" onClick={onLogout}>
            <LogOut size={18} /> Sair
          </button>
        </div>
      </aside>
      <section className="content">
        {children}
      </section>
    </div>
  );
}

function StatusBadge({ value }) {
  return <span className={`badge badge-${String(value).toLowerCase()}`}>{value}</span>;
}

function MessageBanner({ message }) {
  if (!message) return null;
  return <div className={isSuccessMessage(message) ? 'notice' : 'error'}>{message}</div>;
}

function MetricCard({ label, value, icon: Icon }) {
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

function ProfilePanel({ user, onSessionUpdate }) {
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: '',
    city: '',
    state: '',
    address: '',
    document: '',
    bio: ''
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      setMessage('');

      try {
        const data = await api('/profile');
        setForm({
          name: data.name || '',
          email: data.email || '',
          phone: data.profile?.phone || '',
          city: data.profile?.city || '',
          state: data.profile?.state || '',
          address: data.profile?.address || '',
          document: data.profile?.document || '',
          bio: data.profile?.bio || ''
        });
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [user.id]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const session = await api('/profile', {
        method: 'PATCH',
        body: JSON.stringify(form)
      });
      onSessionUpdate(session);
      setMessage(session.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><UserCog size={16} /> Meu perfil</span>
          <h2>Dados da conta</h2>
          <p>Atualize suas informações de contato e os dados usados na operação da plataforma.</p>
        </div>
      </header>

      {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}

      <form className="profile-layout" onSubmit={submit} autoComplete="off">
        <section className="panel">
          <div className="panel-title">
            <h3>Identificação</h3>
            <UserCog size={18} />
          </div>
          <label>
            Nome
            <input
              autoComplete="off"
              disabled={loading}
              name="profile-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
            />
          </label>
          <label>
            Email
            <input
              autoComplete="off"
              disabled={loading}
              name="profile-email"
              type="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
            />
          </label>
          <label>
            Tipo de acesso
            <input disabled value={roles[user.role]} />
          </label>
        </section>

        <section className="panel">
          <div className="panel-title">
            <h3>Contato e operação</h3>
            <Save size={18} />
          </div>

          {user.role !== 'ADMIN' && (
            <>
              <div className="form-grid">
                <label>
                  Telefone
                  <input autoComplete="off" disabled={loading} name="profile-phone" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
                </label>
                <label>
                  UF
                  <input autoComplete="off" disabled={loading} maxLength="2" name="profile-state" value={form.state} onChange={(event) => update('state', event.target.value.toUpperCase())} />
                </label>
              </div>
              <label>
                Cidade
                <input autoComplete="off" disabled={loading} name="profile-city" value={form.city} onChange={(event) => update('city', event.target.value)} />
              </label>
            </>
          )}

          {user.role === 'CLIENTE' && (
            <label>
              Endereço
              <input autoComplete="off" disabled={loading} name="profile-address" value={form.address} onChange={(event) => update('address', event.target.value)} />
            </label>
          )}

          {user.role === 'PRESTADOR' && (
            <>
              <label>
                CPF/CNPJ
                <input autoComplete="off" disabled={loading} name="profile-document" value={form.document} onChange={(event) => update('document', event.target.value)} />
              </label>
              <label>
                Apresentação
                <textarea disabled={loading} value={form.bio} onChange={(event) => update('bio', event.target.value)} />
              </label>
            </>
          )}

          {user.role === 'ADMIN' && (
            <div className="empty compact">Administradores editam nome e email da conta nestá versão.</div>
          )}

          <button className="primary" type="submit" disabled={loading || saving}>
            <Save size={18} /> {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </section>
      </form>
    </>
  );
}

function SecurityPanel({ user, onSessionUpdate }) {
  const [security, setSecurity] = useState(null);
  const [adminSummary, setAdminSummary] = useState(null);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  const account = security?.user || {};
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

function NotificationsPanel({ onNavigate }) {
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('');
  const unread = rows.filter((item) => !item.read_at).length;

  async function load() {
    try {
      const data = await api('/notifications');
      setRows(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(item) {
    try {
      await api(`/notifications/${item.id}/read`, { method: 'PATCH' });
      if (item.action_view) onNavigate(item.action_view);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function markAll() {
    try {
      const result = await api('/notifications/read-all', { method: 'PATCH' });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><Bell size={16} /> Notificações</span>
          <h2>Central de notificações</h2>
          <p>Acompanhe avisos de segurança, operação, pagamentos e atualizações administrativas.</p>
        </div>
        <button type="button" onClick={markAll} disabled={!unread}>Marcar todas como lidas</button>
      </header>
      <MessageBanner message={message} />
      <section className="section active-section">
        <div className="metrics-grid">
          <MetricCard label="Não lidas" value={unread} icon={Bell} />
          <MetricCard label="Total" value={rows.length} icon={ClipboardList} />
        </div>
        <div className="notification-list">
          {rows.length ? rows.map((item) => (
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
          )) : <div className="empty">Nenhuma notificação no momento.</div>}
        </div>
      </section>
    </>
  );
}

function VerificationPanel({ user }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ documentType: 'CPF', documentNumber: '', documentUrl: '', notes: '' });
  const [reviewNote, setReviewNote] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    try {
      const data = await api(user.role === 'ADMIN' ? '/verification/admin' : '/verification/mine');
      setRows(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    load();
  }, [user.role]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    try {
      const result = await api('/verification/mine', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      setForm({ documentType: 'CPF', documentNumber: '', documentUrl: '', notes: '' });
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function review(item, status) {
    try {
      const result = await api(`/verification/admin/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote })
      });
      setMessage(result.message);
      setReviewNote('');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  if (user.role !== 'PRESTADOR' && user.role !== 'ADMIN') {
    return (
      <section className="section active-section">
        <div className="empty">A verificação documental é usada para prestadores e administradores.</div>
      </section>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><ShieldCheck size={16} /> Verificação</span>
          <h2>{user.role === 'ADMIN' ? 'Verificações de prestadores' : 'Minha verificação'}</h2>
          <p>{user.role === 'ADMIN' ? 'Analise documentos enviados e aprove prestadores.' : 'Envie seus dados para receber o selo de prestador verificado.'}</p>
        </div>
      </header>
      <MessageBanner message={message} />

      {user.role === 'PRESTADOR' && (
        <form className="panel verification-form" onSubmit={submit}>
          <div className="panel-title">
            <h3>Enviar documentação</h3>
            <ShieldCheck size={18} />
          </div>
          <div className="form-grid">
            <label>
              Tipo
              <select value={form.documentType} onChange={(event) => update('documentType', event.target.value)}>
                <option value="CPF">CPF</option>
                <option value="CNPJ">CNPJ</option>
                <option value="MEI">MEI</option>
                <option value="OUTRO">Outro</option>
              </select>
            </label>
            <label>
              Número
              <input value={form.documentNumber} onChange={(event) => update('documentNumber', event.target.value)} />
            </label>
          </div>
          <label>
            Link do documento ou comprovante
            <input value={form.documentUrl} onChange={(event) => update('documentUrl', event.target.value)} placeholder="https://..." />
          </label>
          <label>
            Observações
            <textarea value={form.notes} onChange={(event) => update('notes', event.target.value)} />
          </label>
          <button className="primary" type="submit"><ShieldCheck size={18} /> Enviar para análise</button>
        </form>
      )}

      {user.role === 'ADMIN' && (
        <section className="panel verification-review">
          <label>
            Observação para aprovação ou recusa
            <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
          </label>
        </section>
      )}

      <section className="section active-section">
        <div className="verification-list">
          {rows.length ? rows.map((item) => (
            <article className="verification-card" key={item.id}>
              <div>
                <strong>{user.role === 'ADMIN' ? item.provider_name : `${item.document_type} ${item.document_number}`}</strong>
                <p>{item.notes || item.review_note || 'Sem observações.'}</p>
                <small>{item.provider_email || item.document_url || 'Sem link informado'} - {new Date(item.created_at).toLocaleString('pt-BR')}</small>
              </div>
              <div>
                <StatusBadge value={item.status} />
                {user.role === 'ADMIN' && item.status === 'PENDENTE' && (
                  <>
                    <button type="button" onClick={() => review(item, 'APROVADO')}>Aprovar</button>
                    <button type="button" className="danger" onClick={() => review(item, 'RECUSADO')}>Recusar</button>
                  </>
                )}
              </div>
            </article>
          )) : <div className="empty">Nenhuma verificação encontrada.</div>}
        </div>
      </section>
    </>
  );
}

function ClientDashboard({ view, onNavigate }) {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [requests, setRequests] = useState([]);
  const [planInfo, setPlanInfo] = useState({ plans: [], subscription: null, usage: { requests_count: 0 } });
  const [filters, setFilters] = useState({ search: '', categoryId: '', maxPrice: '', verifiedOnly: false });
  const [selected, setSelected] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [conversation, setConversation] = useState({ request: null, messages: [], text: '', loading: false });
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [requestForm, setRequestForm] = useState({
    scheduledAt: '',
    address: '',
    notes: '',
    paymentMethod: 'PIX',
    cardHolderName: '',
    cardNumber: '',
    cardExpiry: '',
    cardCvv: ''
  });
  const [message, setMessage] = useState('');
  const [favoriteServiceIds, setFavoriteServiceIds] = useState(() => readJsonStorage('favoriteServices', []));
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [serviceSort, setServiceSort] = useState('RELEVANCIA');

  async function load() {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.categoryId) params.set('categoryId', filters.categoryId);
    const [serviceRows, categoryRows, requestRows, planRows] = await Promise.all([
      api(`/services?${params.toString()}`),
      api('/categories'),
      api('/requests/mine'),
      api('/plans/mine')
    ]);
    setServices(serviceRows);
    setCategories(categoryRows);
    setRequests(uniqueById(requestRows));
    setPlanInfo(planRows);
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      load().catch((error) => setMessage(error.message));
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [filters.search, filters.categoryId]);

  async function search(event) {
    event.preventDefault();
    await load();
  }

  async function createRequest(event) {
    event.preventDefault();
    if (requesting) return;

    setMessage('');
    setRequesting(true);

    try {
      const result = await api('/requests', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: selected.id,
          scheduledAt: requestForm.scheduledAt,
          address: requestForm.address,
          notes: requestForm.notes,
          paymentMethod: requestForm.paymentMethod,
          card: {
            holderName: requestForm.cardHolderName,
            number: requestForm.cardNumber,
            expiry: requestForm.cardExpiry,
            cvv: requestForm.cardCvv
          }
        })
      });
      setPaymentResult(result.payment ? { requestId: result.id, ...result.payment } : null);
      setMessage(result.message || 'Solicitação enviada ao prestador.');
      if (!['PIX', 'BOLETO'].includes(requestForm.paymentMethod)) {
        setSelected(null);
        resetRequestForm();
      }
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setRequesting(false);
    }
  }

  function resetRequestForm() {
    setRequestForm({
      scheduledAt: '',
      address: '',
      notes: '',
      paymentMethod: 'PIX',
      cardHolderName: '',
      cardNumber: '',
      cardExpiry: '',
      cardCvv: ''
    });
    setPaymentResult(null);
  }

  function toggleFavoriteService(serviceId) {
    setFavoriteServiceIds((current) => {
      const next = current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId];
      localStorage.setItem('favoriteServices', JSON.stringify(next));
      return next;
    });
  }

  async function confirmPixPayment(requestId) {
    setMessage('');

    try {
      const result = await api(`/requests/${requestId}/confirm-payment`, { method: 'PATCH' });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function confirmPixFromModal() {
    if (!paymentResult?.requestId) return;

    setMessage('');

    try {
      const result = await api(`/requests/${paymentResult.requestId}/confirm-payment`, { method: 'PATCH' });
      setMessage(result.message);
      setSelected(null);
      resetRequestForm();
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function refreshPlans() {
    const planRows = await api('/plans/mine');
    setPlanInfo(planRows);
    await load();
  }

  async function submitReview(requestId, rating, comment) {
    setMessage('');

    try {
      const result = await api('/reviews', {
        method: 'POST',
        body: JSON.stringify({ requestId, rating, comment })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function cancelRequest(id) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELADO' })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function deleteRequest(id) {
    setDeleteCandidate(requests.find((request) => request.id === id) || null);
  }

  async function confirmDeleteRequest() {
    if (!deleteCandidate) return;

    setMessage('');

    try {
      const result = await api(`/requests/${deleteCandidate.id}`, { method: 'DELETE' });
      setDeleteCandidate(null);
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function openConversation(request) {
    setConversation({ request, messages: [], text: '', loading: true });

    try {
      const messages = await api(`/messages/${request.id}`);
      setConversation({ request, messages, text: '', loading: false });
    } catch (error) {
      setMessage(error.message);
      setConversation({ request: null, messages: [], text: '', loading: false });
    }
  }

  async function sendConversationMessage(event) {
    event.preventDefault();
    if (!conversation.request || !conversation.text.trim()) return;

    const text = conversation.text;
    setConversation((current) => ({ ...current, text: '', loading: true }));

    try {
      await api(`/messages/${conversation.request.id}`, {
        method: 'POST',
        body: JSON.stringify({ message: text })
      });
      const messages = await api(`/messages/${conversation.request.id}`);
      setConversation((current) => ({ ...current, messages, loading: false }));
    } catch (error) {
      setMessage(error.message);
      setConversation((current) => ({ ...current, text, loading: false }));
    }
  }

  const metrics = [
    { label: 'Serviços ativos', value: services.length, icon: BriefcaseBusiness },
    { label: 'Minhas solicitações', value: requests.length, icon: ClipboardList },
    { label: 'Plano atual', value: planInfo.subscription?.name || 'Cliente Gratuito', icon: ShieldCheck },
    {
      label: 'Em andamento',
      value: requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM ANDAMENTO'].includes(request.status)).length,
      icon: CalendarDays
    },
    { label: 'Favoritos salvos', value: favoriteServiceIds.length, icon: Star }
  ];
  const visibleServices = useMemo(() => {
    const filtered = (showFavoritesOnly
      ? services.filter((service) => favoriteServiceIds.includes(service.id))
      : services)
      .filter((service) => !filters.maxPrice || Number(service.price || 0) <= Number(filters.maxPrice))
      .filter((service) => !filters.verifiedOnly || Boolean(service.is_verified));

    return [...filtered].sort((a, b) => {
      if (serviceSort === 'PRECO_ASC') return Number(a.price || 0) - Number(b.price || 0);
      if (serviceSort === 'PRECO_DESC') return Number(b.price || 0) - Number(a.price || 0);
      if (serviceSort === 'AVALIACAO') return Number(b.rating || 0) - Number(a.rating || 0);
      return Number(b.is_verified || 0) - Number(a.is_verified || 0);
    });
  }, [favoriteServiceIds, filters.maxPrice, filters.verifiedOnly, serviceSort, services, showFavoritesOnly]);
  const headers = {
    overview: {
      eyebrow: 'Central do cliente',
      title: 'Seu painel de contratações',
      description: 'Veja próximos atendimentos, pendências financeiras, plano atual e atalhos para contratar com rapidez.',
      icon: LayoutDashboard
    },
    alerts: {
      eyebrow: 'Alertas do cliente',
      title: 'Pendências e próximas ações',
      description: 'Priorize pagamentos, atendimentos, avaliações e oportunidades para organizar suas contratações.',
      icon: Bell
    },
    support: {
      eyebrow: 'Suporte',
      title: 'Atendimento da plataforma',
      description: 'Abra chamados, acompanhe respostas e mantenha o histórico de suporte organizado.',
      icon: MessageSquareText
    },
    routine: {
      eyebrow: 'Minha rotina',
      title: 'Organize suas contratações',
      description: 'Acompanhe pendências pessoais, pagamentos e atendimentos que precisam de ação.',
      icon: CheckCircle2
    },
    budget: {
      eyebrow: 'Orçamento do cliente',
      title: 'Controle seus gastos com serviços',
      description: 'Defina um limite mensal, acompanhe pagamentos e entenda onde seu dinheiro está indo.',
      icon: WalletCards
    },
    agenda: {
      eyebrow: 'Agenda do cliente',
      title: 'Acompanhe seus atendimentos',
      description: 'Veja próximos compromissos, atendimentos atrasados e histórico concluído em uma linha do tempo.',
      icon: CalendarDays
    },
    services: {
      eyebrow: 'Buscar serviços',
      title: 'Encontre um profissional disponível',
      description: 'Filtre por categoria, compare prestadores e acompanhe cada contratação pelo painel.',
      icon: Search
    },
    requests: {
      eyebrow: 'Minhas solicitações',
      title: 'Acompanhe seus pedidos',
      description: 'Veja o status de cada serviço solicitado, prestador responsável e valor contratado.',
      icon: ClipboardList
    },
    payments: {
      eyebrow: 'Pagamentos',
      title: 'Histórico financeiro',
      description: 'Consulte valores, formas de pagamento e situação financeira das suas contratações.',
      icon: CreditCard
    },
    boletos: {
      eyebrow: 'Boletos',
      title: 'Central de boletos',
      description: 'Copie linhas digitaveis, acompanhe vencimentos e confirme pagamentos de teste.',
      icon: ReceiptText
    },
    plans: {
      eyebrow: 'Planos do cliente',
      title: 'Escolha como quer contratar',
      description: 'O plano do cliente controla o limite mensal de solicitações e o nível de atendimento.',
      icon: ShieldCheck
    }
  };
  const header = headers[view] || headers.services;
  const HeaderIcon = header.icon;

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><HeaderIcon size={16} /> {header.eyebrow}</span>
          <h2>{header.title}</h2>
          <p>{header.description}</p>
        </div>
      </header>

      <MetricGrid metrics={metrics} />

      <MessageBanner message={message} />

      {view === 'overview' && (
        <ClientOverviewDashboard
          requests={requests}
          services={services}
          planInfo={planInfo}
          favoriteServiceIds={favoriteServiceIds}
          onNavigate={onNavigate}
        />
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard role="CLIENTE" requests={requests} planInfo={planInfo} onNavigate={onNavigate} />
      )}

      {view === 'support' && (
        <SupportDashboard />
      )}

      {view === 'routine' && (
        <ClientRoutineDashboard requests={requests} planInfo={planInfo} onNavigate={onNavigate} />
      )}

      {view === 'budget' && (
        <ClientBudgetDashboard requests={requests} planInfo={planInfo} onNavigate={onNavigate} />
      )}

      {view === 'agenda' && (
        <ClientAgendaDashboard requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'services' && (
        <>
          <form className="toolbar" onSubmit={search}>
            <input
              placeholder="Buscar por serviço, descrição ou prestador"
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            />
            <select
              value={filters.categoryId}
              onChange={(event) => setFilters((current) => ({ ...current, categoryId: event.target.value }))}
            >
              <option value="">Todas as categorias</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            <input
              inputMode="decimal"
              placeholder="Preço máximo"
              value={filters.maxPrice}
              onChange={(event) => setFilters((current) => ({ ...current, maxPrice: event.target.value }))}
            />
            <button className="primary" type="submit">Atualizar</button>
          </form>
          <div className="quick-filter-row" role="group" aria-label="Filtros rápidos de serviços">
            <button className={showFavoritesOnly ? 'active' : ''} type="button" onClick={() => setShowFavoritesOnly((current) => !current)}>
              <Star size={16} /> Favoritos
            </button>
            <button className={filters.verifiedOnly ? 'active' : ''} type="button" onClick={() => setFilters((current) => ({ ...current, verifiedOnly: !current.verifiedOnly }))}>
              <ShieldCheck size={16} /> Verificados
            </button>
            <label className="quick-sort-control">
              Ordenar
              <select value={serviceSort} onChange={(event) => setServiceSort(event.target.value)}>
                <option value="RELEVANCIA">Relevância</option>
                <option value="PRECO_ASC">Menor preço</option>
                <option value="PRECO_DESC">Maior preço</option>
                <option value="AVALIACAO">Melhor avaliação</option>
              </select>
            </label>
            {(filters.search || filters.categoryId || filters.maxPrice || filters.verifiedOnly || showFavoritesOnly) && (
              <button type="button" onClick={() => { setFilters({ search: '', categoryId: '', maxPrice: '', verifiedOnly: false }); setShowFavoritesOnly(false); }}>
                Limpar filtros
              </button>
            )}
          </div>

          <section className="grid cards">
            {visibleServices.length === 0 ? (
              <div className="empty">Nenhum serviço encontrado com os filtros atuais.</div>
            ) : visibleServices.map((service) => {
              const isFavorite = favoriteServiceIds.includes(service.id);
              return (
              <article className="card" key={service.id}>
                <div className="card-top">
                  <span>{service.category_name}</span>
                  <div className="card-badges">
                    <button
                      className={`favorite-button ${isFavorite ? 'active' : ''}`}
                      type="button"
                      onClick={() => toggleFavoriteService(service.id)}
                      title={isFavorite ? 'Remover dos favoritos' : 'Salvar favorito'}
                      aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar favorito'}
                    >
                      <Star size={15} />
                    </button>
                    {Number(service.rating || 0) > 0 && <span className="rating-pill"><Star size={15} /> {Number(service.rating).toFixed(1)}</span>}
                    {service.is_verified ? <span className="verified"><ShieldCheck size={16} /> Verificado</span> : null}
                  </div>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <div className="meta">
                  <strong>{currency.format(service.price)}</strong>
                  <span>{service.provider_name} - {service.city || 'Cidade não informada'} {service.state || ''}</span>
                </div>
                <button className="card-action" type="button" onClick={() => setSelected(service)}>Solicitar</button>
              </article>
              );
            })}
          </section>
        </>
      )}

      {view === 'requests' && (
        <ClientRequestsDashboard
          requests={requests}
          onSubmitReview={submitReview}
          onCancelRequest={cancelRequest}
          onDeleteRequest={deleteRequest}
          onOpenConversation={openConversation}
        />
      )}

      {view === 'payments' && (
        <ClientPaymentsDashboard requests={requests} onConfirmPix={confirmPixPayment} />
      )}

      {view === 'boletos' && (
        <BoletoDashboard requests={requests} billings={planInfo.billings} onConfirmPayment={confirmPixPayment} />
      )}

      {view === 'plans' && (
        <ClientPlansDashboard planInfo={planInfo} onChanged={refreshPlans} />
      )}

      {selected && (
        <div className="modal-backdrop" role="presentation">
          <form className="modal" onSubmit={createRequest}>
            <h3>Solicitar {selected.title}</h3>
            <label>
              Data e horário
              <input
                type="datetime-local"
                value={requestForm.scheduledAt}
                onChange={(event) => setRequestForm((current) => ({ ...current, scheduledAt: event.target.value }))}
              />
            </label>
            <label>
              Endereço
              <input
                value={requestForm.address}
                onChange={(event) => setRequestForm((current) => ({ ...current, address: event.target.value }))}
              />
            </label>
            <label>
              Observações
              <textarea
                value={requestForm.notes}
                onChange={(event) => setRequestForm((current) => ({ ...current, notes: event.target.value }))}
              />
            </label>
            <label>
              Pagamento
              <select
                value={requestForm.paymentMethod}
                onChange={(event) => setRequestForm((current) => ({ ...current, paymentMethod: event.target.value }))}
              >
                <option value="PIX">PIX</option>
                <option value="BOLETO">Boleto</option>
                <option value="CARTAO_CREDITO">Cartão de crédito</option>
                <option value="CARTAO_DEBITO">Cartão de debito</option>
                <option value="DINHEIRO">Dinheiro</option>
              </select>
            </label>
            {requestForm.paymentMethod === 'PIX' && (
              <div className="payment-method-note">
                <strong>Pagamento por PIX</strong>
                <span>Ao confirmar, o sistema gera um QR Code para o cliente pagar e liberar o repasse ao prestador.</span>
              </div>
            )}
            {requestForm.paymentMethod === 'BOLETO' && (
              <div className="payment-method-note">
                <strong>Pagamento por boleto</strong>
                <span>O pedido fica pendente ate o boleto ser confirmado. Em testes, você pode marcar como pago pelo sistema.</span>
              </div>
            )}
            {requestForm.paymentMethod.startsWith('CARTAO') && (
              <div className="card-payment-fields">
                <label>
                  Nome no cartão
                  <input value={requestForm.cardHolderName} onChange={(event) => setRequestForm((current) => ({ ...current, cardHolderName: event.target.value }))} />
                </label>
                <label>
                  Número do cartão
                  <input inputMode="numeric" value={requestForm.cardNumber} onChange={(event) => setRequestForm((current) => ({ ...current, cardNumber: event.target.value }))} />
                </label>
                <div className="form-grid">
                  <label>
                    Validade
                    <input placeholder="MM/AA" value={requestForm.cardExpiry} onChange={(event) => setRequestForm((current) => ({ ...current, cardExpiry: event.target.value }))} />
                  </label>
                  <label>
                    CVV
                    <input inputMode="numeric" value={requestForm.cardCvv} onChange={(event) => setRequestForm((current) => ({ ...current, cardCvv: event.target.value }))} />
                  </label>
                </div>
              </div>
            )}
            {requestForm.paymentMethod === 'DINHEIRO' && (
              <div className="payment-method-note">
                <strong>Dinheiro direto ao prestador</strong>
                <span>A taxa da plataforma será descontada do saldo do prestador. Se não houver saldo, fica pendente para o próximo repasse.</span>
              </div>
            )}
            {paymentResult?.pix_qr_payload && (
              <div className="pix-box">
                <div className="pix-qr" aria-label="QR Code PIX simulado">
                  {paymentResult.pix_code}
                </div>
                <div>
                  <strong>PIX gerado</strong>
                  <span>{paymentResult.pix_qr_payload}</span>
                  <small>O pedido fica aguardando pagamento ate você confirmar o PIX neste ambiente de teste.</small>
                </div>
              </div>
            )}
            {(paymentResult?.digitable_line || paymentResult?.boleto_digitable_line) && (
              <PlanBoleto
                payment={paymentResult}
                title="Boleto do serviço"
                description="Use a linha digitavel para pagar a solicitação. Em teste, confirme o pagamento pelo botao abaixo."
                compact
              />
            )}
            <div className="modal-actions">
              <button type="button" onClick={() => { setSelected(null); resetRequestForm(); }}>Cancelar</button>
              {paymentResult && ['PIX', 'BOLETO'].includes(paymentResult.method) ? (
                <button className="primary" type="button" onClick={confirmPixFromModal}>Já paguei, finalizar teste</button>
              ) : (
                <button className="primary" type="submit" disabled={requesting}>
                  {requesting ? 'Processando...' : 'Confirmar'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {conversation.request && (
        <ConversationModal
          conversation={conversation}
          setConversation={setConversation}
          onSubmit={sendConversationMessage}
          currentRole="CLIENTE"
        />
      )}

      {deleteCandidate && (
        <DeleteRequestModal
          request={deleteCandidate}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={confirmDeleteRequest}
        />
      )}
    </>
  );
}

function ClientOverviewDashboard({ requests, services, planInfo, favoriteServiceIds, onNavigate }) {
  const activeRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingBillings = (planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE');
  const scheduledActiveRequests = [...activeRequests].filter((request) => request.scheduled_at);
  const overdueRequests = scheduledActiveRequests.filter((request) => new Date(request.scheduled_at).getTime() < Date.now());
  const nextRequest = scheduledActiveRequests
    .filter((request) => new Date(request.scheduled_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0];
  const planLimit = planInfo.subscription?.max_requests_per_month;
  const usedRequests = Number(planInfo.usage?.requests_count || 0);
  const planUsage = planLimit ? Math.min(100, Math.round((usedRequests / Number(planLimit)) * 100)) : 0;
  const recommendedServices = [...services]
    .sort((a, b) => {
      const verified = Number(b.is_verified || 0) - Number(a.is_verified || 0);
      if (verified !== 0) return verified;
      return Number(b.rating || 0) - Number(a.rating || 0);
    })
    .slice(0, 3);

  return (
    <section className="overview-grid">
      <article className="overview-hero client-overview-hero">
        <span className="eyebrow"><Sparkles size={16} /> Próximo passo</span>
        <h3>{nextRequest ? nextRequest.service_title : overdueRequests.length ? `${overdueRequests.length} atendimento(s) precisam de atualização` : 'Encontre um serviço para contratar'}</h3>
        <p>
          {nextRequest
            ? `${formatDateOnly(nextRequest.scheduled_at)} as ${formatTimeOnly(nextRequest.scheduled_at)} com ${nextRequest.provider_name}.`
            : overdueRequests.length
              ? 'Revise suas solicitações em aberto para confirmar andamento, conversar com o prestador ou encerrar o que já foi resolvido.'
            : 'Busque profissionais, salve favoritos e acompanhe tudo pelo painel.'}
        </p>
        <div className="action-strip">
          <button className="primary" type="button" onClick={() => onNavigate('services')}>Buscar serviços</button>
          <button type="button" onClick={() => onNavigate(activeRequests.length ? 'requests' : 'plans')}>{activeRequests.length ? 'Ver solicitações' : 'Ver planos'}</button>
        </div>
      </article>

      <section className="overview-stack">
        <article className="overview-card">
          <span>Plano atual</span>
          <strong>{planInfo.subscription?.name || 'Cliente Gratuito'}</strong>
          <small>{planLimit ? `${usedRequests} de ${planLimit} solicitações usadas neste mes` : 'Solicitações ilimitadas neste plano'}</small>
          {planLimit ? <div className="progress-track"><span style={{ width: `${planUsage}%` }} /></div> : null}
        </article>
        <article className="overview-card">
          <span>Pendências</span>
          <strong>{pendingPayments.length + pendingBillings.length}</strong>
          <small>{pendingPayments.length} pagamentos de serviço e {pendingBillings.length} boletos de plano</small>
          <button type="button" onClick={() => onNavigate('boletos')}>Abrir boletos</button>
        </article>
      </section>

      <section className="section active-section overview-wide">
        <div className="section-heading compact-heading">
          <div>
            <h2>Serviços recomendados</h2>
            <p>Opcoes verificadas ou bem avaliadas para contratar mais rapido.</p>
          </div>
          <button type="button" onClick={() => onNavigate('services')}>Ver catálogo</button>
        </div>
        <div className="compact-card-grid">
          {recommendedServices.map((service) => (
            <article className="mini-card" key={service.id}>
              <span>{service.category_name}</span>
              <strong>{service.title}</strong>
              <small>{service.provider_name} - {currency.format(service.price)}</small>
              <div className="mini-card-meta">
                {favoriteServiceIds.includes(service.id) ? <span><Star size={14} /> Favorito</span> : null}
                {service.is_verified ? <span><ShieldCheck size={14} /> Verificado</span> : null}
              </div>
            </article>
          ))}
          {recommendedServices.length === 0 && <div className="empty compact">Nenhum serviço ativo para recomendar.</div>}
        </div>
      </section>
    </section>
  );
}

function ClientRoutineDashboard({ requests, planInfo, onNavigate }) {
  const [checklist, setChecklist] = useState(() => readJsonStorage('clientOverviewChecklist', {
    profile: false,
    favorites: false,
    payments: false,
    review: false
  }));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingBillings = (planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE');
  const waitingReview = requests.filter((request) => request.status === 'CONCLUIDO' && !request.review_rating);
  const activeRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const completion = Object.values(checklist).length
    ? Math.round((Object.values(checklist).filter(Boolean).length / Object.values(checklist).length) * 100)
    : 0;
  const checklistItems = [
    { id: 'profile', label: 'Perfil com endereço e telefone revisados', detail: 'Facilita o contato do prestador.', view: 'profile' },
    { id: 'favorites', label: 'Salvar prestadores favoritos', detail: 'Monte uma lista para contratar mais rapido.', view: 'services' },
    { id: 'payments', label: 'Conferir pagamentos e boletos', detail: `${pendingPayments.length + pendingBillings.length} pendência(s) financeira(s).`, view: 'boletos' },
    { id: 'review', label: 'Avaliar serviços concluídos', detail: `${waitingReview.length} avaliações disponíveis.`, view: 'requests' }
  ];

  function toggleChecklist(id) {
    setChecklist((current) => {
      const next = { ...current, [id]: !current[id] };
      localStorage.setItem('clientOverviewChecklist', JSON.stringify(next));
      return next;
    });
  }

  return (
    <section className="routine-layout">
      <article className="overview-card routine-summary">
        <span>Progresso da rotina</span>
        <strong>{completion}% concluído</strong>
        <small>{activeRequests.length} atendimento(s) em aberto e {waitingReview.length} aguardando avaliação.</small>
        <div className="progress-track"><span style={{ width: `${completion}%` }} /></div>
      </article>
      <section className="section active-section preference-panel">
        <div className="section-heading compact-heading">
          <div>
            <h2>Checklist do cliente</h2>
            <p>Marque o que já foi resolvido e abra a tela certa quando precisar agir.</p>
          </div>
        </div>
        <div className="checklist-grid">
          {checklistItems.map((item) => (
            <label className="checklist-item expanded-checklist-item" key={item.id}>
              <input type="checkbox" checked={Boolean(checklist[item.id])} onChange={() => toggleChecklist(item.id)} />
              <span>
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </span>
              <button type="button" onClick={(event) => { event.preventDefault(); onNavigate(item.view); }}>Abrir</button>
            </label>
          ))}
        </div>
      </section>
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Pendências automaticas</h2>
            <p>Resumo gerado com base nas suas solicitações e assinaturas.</p>
          </div>
        </div>
        <div className="attention-list">
          <article>
            <StatusBadge value={pendingPayments.length + pendingBillings.length ? 'PENDENTE' : 'PAGO'} />
            <div>
              <strong>Financeiro</strong>
              <span>{pendingPayments.length} pagamento(s) de serviço e {pendingBillings.length} boleto(s) de plano.</span>
            </div>
            <button type="button" onClick={() => onNavigate('boletos')}>Boletos</button>
          </article>
          <article>
            <StatusBadge value={waitingReview.length ? 'PENDENTE' : 'ATIVO'} />
            <div>
              <strong>Avaliações</strong>
              <span>{waitingReview.length ? 'Existem serviços concluídos aguardando sua avaliação.' : 'Nenhuma avaliação pendente.'}</span>
            </div>
            <button type="button" onClick={() => onNavigate('requests')}>Pedidos</button>
          </article>
        </div>
      </section>
    </section>
  );
}

function ClientBudgetDashboard({ requests, planInfo, onNavigate }) {
  const [monthlyBudget, setMonthlyBudget] = useState(() => readJsonStorage('clientMonthlyBudget', '800'));
  const normalizedBudget = Number(monthlyBudget || 0);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthRequests = requests.filter((request) => String(request.created_at || '').slice(0, 7) === currentMonth);
  const paidAmount = monthRequests
    .filter((request) => request.payment_status === 'PAGO')
    .reduce((total, request) => total + Number(request.total_amount || 0), 0);
  const pendingAmount = monthRequests
    .filter((request) => request.payment_status !== 'PAGO')
    .reduce((total, request) => total + Number(request.total_amount || 0), 0);
  const budgetProgress = normalizedBudget > 0 ? Math.min(100, Math.round((paidAmount / normalizedBudget) * 100)) : 0;
  const remainingBudget = Math.max(0, normalizedBudget - paidAmount);
  const categoryRows = Object.values(monthRequests.reduce((acc, request) => {
    const key = request.service_title || 'Serviço';
    acc[key] = acc[key] || { title: key, amount: 0, count: 0 };
    acc[key].amount += Number(request.total_amount || 0);
    acc[key].count += 1;
    return acc;
  }, {})).sort((a, b) => b.amount - a.amount);

  function updateBudget(value) {
    setMonthlyBudget(value);
    localStorage.setItem('clientMonthlyBudget', JSON.stringify(value));
  }

  return (
    <section className="budget-page">
      <section className="section active-section budget-hero">
        <div className="section-heading compact-heading">
          <div>
            <h2>Limite mensal</h2>
            <p>Controle quanto pretende gastar com serviços neste mes.</p>
          </div>
          <button type="button" onClick={() => onNavigate('payments')}>Ver pagamentos</button>
        </div>
        <div className="budget-grid">
          <article className="overview-card">
            <label>
              Orçamento mensal
              <input type="number" min="0" step="50" value={monthlyBudget} onChange={(event) => updateBudget(event.target.value)} />
            </label>
            <strong>{budgetProgress}% utilizado</strong>
            <small>{currency.format(paidAmount)} pagos de {currency.format(normalizedBudget || 0)} definidos.</small>
            <div className="progress-track"><span style={{ width: `${budgetProgress}%` }} /></div>
          </article>
          <article className="overview-card">
            <span>Saldo planejádo</span>
            <strong>{currency.format(remainingBudget)}</strong>
            <small>{currency.format(pendingAmount)} ainda pendente neste mes.</small>
            <button type="button" onClick={() => onNavigate('boletos')}>Abrir boletos</button>
          </article>
          <article className="overview-card">
            <span>Plano e limite</span>
            <strong>{planInfo.subscription?.name || 'Cliente Gratuito'}</strong>
            <small>{formatRequestLimit(planInfo.subscription?.max_requests_per_month)}</small>
            <button type="button" onClick={() => onNavigate('plans')}>Comparar planos</button>
          </article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Gastos por serviço</h2>
            <p>Ranking do mes atual por valor contratado.</p>
          </div>
        </div>
        <div className="ranking-list">
          {categoryRows.map((item) => (
            <article key={item.title}>
              <div>
                <strong>{item.title}</strong>
                <span>{item.count} contratação(oes)</span>
              </div>
              <b>{currency.format(item.amount)}</b>
            </article>
          ))}
          {categoryRows.length === 0 && <div className="empty compact">Nenhum gasto registrado neste mes.</div>}
        </div>
      </section>
    </section>
  );
}

function ClientAgendaDashboard({ requests, onNavigate }) {
  const [filter, setFilter] = useState('PROXIMOS');
  const scheduled = requests.filter((request) => request.scheduled_at);
  const buckets = {
    PROXIMOS: scheduled
      .filter((request) => new Date(request.scheduled_at).getTime() >= Date.now() && request.status !== 'CANCELADO')
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime()),
    ATRASADOS: scheduled
      .filter((request) => new Date(request.scheduled_at).getTime() < Date.now() && ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status))
      .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()),
    CONCLUIDOS: scheduled
      .filter((request) => request.status === 'CONCLUIDO')
      .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()),
    TODOS: [...scheduled].sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime())
  };
  const visible = buckets[filter] || buckets.PROXIMOS;

  return (
    <section className="agenda-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Linha do tempo</h2>
            <p>Organize seus atendimentos por data e status.</p>
          </div>
          <div className="segmented inline-segmented">
            {[
              ['PROXIMOS', 'Próximos'],
              ['ATRASADOS', 'Atrasados'],
              ['CONCLUIDOS', 'Concluídos'],
              ['TODOS', 'Todos']
            ].map(([value, label]) => (
              <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="timeline-list">
          {visible.map((request) => (
            <article key={request.id}>
              <div className="timeline-date">
                <strong>{formatDateOnly(request.scheduled_at)}</strong>
                <span>{formatTimeOnly(request.scheduled_at)}</span>
              </div>
              <div>
                <strong>{request.service_title}</strong>
                <span>{request.provider_name} - {formatPaymentMethod(request.payment_method)}</span>
              </div>
              <StatusBadge value={request.status} />
            </article>
          ))}
          {visible.length === 0 && <div className="empty compact">Nenhum atendimento encontrado neste filtro.</div>}
        </div>
      </section>
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Ações rapidas</h2>
            <p>Resolva pendências sem voltar para a tela inicial.</p>
          </div>
        </div>
        <div className="action-strip">
          <button type="button" onClick={() => onNavigate('services')}>Novo serviço</button>
          <button type="button" onClick={() => onNavigate('requests')}>Minhas solicitações</button>
          <button type="button" onClick={() => onNavigate('boletos')}>Boletos</button>
        </div>
      </section>
    </section>
  );
}

function ClientRequestsDashboard({ requests, onSubmitReview, onCancelRequest, onDeleteRequest, onOpenConversation }) {
  const [reviewForm, setReviewForm] = useState({ requestId: null, rating: 5, comment: '' });
  const [filter, setFilter] = useState('TODOS');
  const visibleRequests = filter === 'TODOS' ? requests : requests.filter((request) => request.status === filter);

  function startReview(request) {
    setReviewForm({ requestId: request.id, rating: 5, comment: '' });
  }

  async function submit(event) {
    event.preventDefault();
    await onSubmitReview(reviewForm.requestId, Number(reviewForm.rating), reviewForm.comment);
    setReviewForm({ requestId: null, rating: 5, comment: '' });
  }

  return (
    <section className="section active-section">
      <div className="section-heading">
        <div>
          <h2>Minhas solicitações</h2>
          <p>Acompanhe atendimento, pagamento e avalie serviços concluídos.</p>
        </div>
        <div className="segmented inline-segmented">
          {['TODOS', 'SOLICITADO', 'ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'].map((status) => (
            <button className={filter === status ? 'active' : ''} type="button" key={status} onClick={() => setFilter(status)}>
              {status === 'TODOS' ? 'Todas' : status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="finance-table">
        {visibleRequests.length === 0 ? (
          <div className="empty">Nenhuma solicitação encontrada.</div>
        ) : (
          visibleRequests.map((request) => (
            <article className="finance-row request-history-row" key={request.id}>
              <div className="finance-row-main">
                <strong>{request.service_title}</strong>
                <span>{request.provider_name} - {formatCell('scheduled_at', request.scheduled_at)}</span>
              </div>
              <div className="finance-values">
                <div>
                  <span>Status</span>
                  <strong>{request.status}</strong>
                </div>
                <div>
                  <span>Pagamento</span>
                  <strong>{request.payment_status || 'PENDENTE'}</strong>
                </div>
                <div>
                  <span>Valor</span>
                  <strong>{currency.format(request.total_amount || 0)}</strong>
                </div>
              </div>
              <div className="finance-actions">
                <button type="button" onClick={() => onOpenConversation(request)}>
                  <MessageSquareText size={16} /> Conversar
                </button>
                {!['CONCLUIDO', 'CANCELADO'].includes(request.status) && (
                  <button type="button" onClick={() => onCancelRequest(request.id)}>
                    <XCircle size={16} /> Cancelar
                  </button>
                )}
                {request.status === 'CANCELADO' && (
                  <button type="button" onClick={() => onDeleteRequest(request.id)}>
                    <Trash2 size={16} /> Excluir
                  </button>
                )}
                {request.review_rating ? (
                  <span className="rating-pill"><Star size={15} /> {request.review_rating}/5</span>
                ) : request.status === 'CONCLUIDO' && request.payment_status === 'PAGO' ? (
                  <button type="button" onClick={() => startReview(request)}>Avaliar</button>
                ) : (
                  <small>Avaliação após conclusao</small>
                )}
              </div>
              {reviewForm.requestId === request.id && (
                <form className="review-form" onSubmit={submit}>
                  <label>
                    Nota
                    <select value={reviewForm.rating} onChange={(event) => setReviewForm((current) => ({ ...current, rating: event.target.value }))}>
                      <option value="5">5 - Excelente</option>
                      <option value="4">4 - Muito bom</option>
                      <option value="3">3 - Bom</option>
                      <option value="2">2 - Regular</option>
                      <option value="1">1 - Ruim</option>
                    </select>
                  </label>
                  <label>
                    Comentario
                    <textarea value={reviewForm.comment} onChange={(event) => setReviewForm((current) => ({ ...current, comment: event.target.value }))} />
                  </label>
                  <div className="modal-actions">
                    <button type="button" onClick={() => setReviewForm({ requestId: null, rating: 5, comment: '' })}>Cancelar</button>
                    <button className="primary" type="submit">Enviar avaliação</button>
                  </div>
                </form>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function ConversationModal({ conversation, setConversation, onSubmit, currentRole }) {
  const request = conversation.request;

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal conversation-modal" onSubmit={onSubmit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow"><MessageSquareText size={16} /> Conversa da solicitação</span>
            <h3>{request.service_title}</h3>
            <p>{request.client_name ? `Cliente: ${request.client_name}` : `Prestador: ${request.provider_name}`}</p>
          </div>
          <StatusBadge value={request.status} />
        </div>

        <div className="conversation-log">
          {conversation.loading && conversation.messages.length === 0 ? (
            <div className="empty compact">Carregando conversa...</div>
          ) : conversation.messages.length === 0 ? (
            <div className="empty compact">Nenhuma mensagem ainda.</div>
          ) : (
            conversation.messages.map((message) => {
              const isOwn = message.sender_role === currentRole;

              return (
                <div className={`message-bubble ${isOwn ? 'own' : ''}`} key={message.id}>
                  <div>
                    <strong>{message.sender_name}</strong>
                    <small>{formatCell('created_at', message.created_at)}</small>
                  </div>
                  <p>{message.message}</p>
                </div>
              );
            })
          )}
        </div>

        <label>
          Mensagem
          <textarea
            value={conversation.text}
            onChange={(event) => setConversation((current) => ({ ...current, text: event.target.value }))}
            placeholder="Combine detalhes do atendimento, acesso ao local ou observações finais"
          />
        </label>
        <div className="modal-actions">
          <button type="button" onClick={() => setConversation({ request: null, messages: [], text: '', loading: false })}>Fechar</button>
          <button className="primary" type="submit" disabled={conversation.loading || !conversation.text.trim()}>
            {conversation.loading ? 'Enviando...' : 'Enviar mensagem'}
          </button>
        </div>
      </form>
    </div>
  );
}

function DeleteRequestModal({ request, onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop modal-backdrop-alert" role="presentation">
      <section className="modal modal-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-request-title">
        <div className="confirm-icon"><Trash2 size={22} /></div>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Histórico da solicitação</span>
            <h3 id="delete-request-title">Excluir solicitação?</h3>
            <p>{request.service_title}</p>
          </div>
        </div>
        <div className="confirm-copy">
          <p>Esta solicitação e os dados relacionados serao removidos do histórico. Essa ação não pode ser desfeita.</p>
        </div>
        <div className="modal-actions">
          <button type="button" onClick={onCancel}>Voltar</button>
          <button className="danger" type="button" onClick={onConfirm}><Trash2 size={16} /> Excluir</button>
        </div>
      </section>
    </div>
  );
}

function ClientPaymentsDashboard({ requests, onConfirmPix }) {
  const [filter, setFilter] = useState('TODOS');
  const visibleRequests = filter === 'TODOS'
    ? requests
    : requests.filter((request) => (request.payment_status || 'PENDENTE') === filter);

  return (
    <section className="section active-section">
      <div className="section-heading">
        <div>
          <h2>Pagamentos dos serviços</h2>
          <p>Acompanhe PIX, boleto, cartão e dinheiro, incluindo pagamentos pendentes e comprovação interna.</p>
        </div>
        <div className="segmented inline-segmented">
          {['TODOS', 'PENDENTE', 'PAGO', 'ESTORNADO'].map((status) => (
            <button className={filter === status ? 'active' : ''} type="button" key={status} onClick={() => setFilter(status)}>
              {status === 'TODOS' ? 'Todos' : status}
            </button>
          ))}
        </div>
      </div>

      <div className="finance-table">
        {visibleRequests.length === 0 ? (
          <div className="empty">Nenhum pagamento encontrado.</div>
        ) : (
          visibleRequests.map((request) => {
            const canConfirm = ['PIX', 'BOLETO'].includes(request.payment_method) && request.payment_status !== 'PAGO';
            const reference = request.pix_code || request.boleto_code || request.card_last4 || '-';
            return (
              <article className="finance-row payment-row" key={request.id}>
                <div className="finance-row-main">
                  <strong>{request.service_title}</strong>
                  <span>{request.provider_name} - {formatPaymentMethod(request.payment_method)}</span>
                </div>
                <div className="finance-values">
                  <div>
                    <span>Total</span>
                    <strong>{currency.format(request.total_amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Pagamento</span>
                    <strong>{request.payment_status || 'PENDENTE'}</strong>
                  </div>
                  <div>
                    <span>Referencia</span>
                    <strong>{reference}</strong>
                  </div>
                </div>
                <div className="finance-actions">
                  <StatusBadge value={request.payment_status || 'PENDENTE'} />
                  {canConfirm ? (
                    <button type="button" onClick={() => onConfirmPix(request.id)}>Confirmar {request.payment_method === 'BOLETO' ? 'boleto' : 'PIX'}</button>
                  ) : (
                    <small>{request.paid_at ? `Pago em ${formatCell('paid_at', request.paid_at)}` : 'Aguardando'}</small>
                  )}
                </div>
                {request.pix_qr_payload && request.payment_status !== 'PAGO' && (
                  <div className="pix-box compact-pix">
                    <div className="pix-qr">{request.pix_code}</div>
                    <span>{request.pix_qr_payload}</span>
                  </div>
                )}
                {request.boleto_digitable_line && request.payment_status !== 'PAGO' && (
                  <PlanBoleto payment={request} title="Boleto do serviço" description="Cobrança gerada para está solicitação." compact />
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}

function PlanBoleto({ payment, title = 'Boleto da assinatura', description = 'Use a linha digitavel abaixo para pagar o plano selecionado.', compact = false }) {
  const [copied, setCopied] = useState(false);
  const digitableLine = payment.digitable_line || payment.boleto_digitable_line;
  const boletoCode = payment.boleto_code;
  const dueDate = payment.due_date || payment.boleto_due_date;
  const lateFeeRate = Number(payment.late_fee_rate || 0);
  const lateFeeAmount = calculateLateFee(payment.amount || payment.total_amount || 0, lateFeeRate);
  const totalWithLateFee = Number(payment.amount || payment.total_amount || 0) + lateFeeAmount;
  const printId = `boleto-${payment.boletoType || payment.method || 'item'}-${payment.id || boletoCode || 'recente'}`;
  const isPaid = (payment.status || payment.payment_status) === 'PAGO';
  const isOverdue = dueDate && !isPaid && new Date(`${dueDate}T23:59:59`).getTime() < Date.now();
  const formattedLine = formatBoletoLine(digitableLine);

  async function copyLine() {
    if (!digitableLine) return;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(digitableLine);
      } else {
        const input = document.createElement('textarea');
        input.value = digitableLine;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  async function copyBarcode() {
    if (!boletoCode) return;
    try {
      await navigator.clipboard?.writeText(boletoCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  function printBoleto() {
    const boleto = document.getElementById(printId);
    if (!boleto) return;
    const printWindow = window.open('', '_blank', 'width=760,height=860');
    if (!printWindow) return;
    printWindow.document.write(`<!doctype html><html><head><title>${title}</title><style>body{margin:0;padding:32px;font-family:Arial,sans-serif;color:#18212f} .print-boleto{max-width:680px;margin:auto;border:1px solid #c5d0da;border-top:5px solid #0f766e;border-radius:10px;padding:24px} h2{margin:10px 0 8px} p{color:#667587;line-height:1.5} .summary{display:flex;gap:12px;margin:24px 0}.summary div{flex:1;padding:14px;border:1px solid #d9e1e8;border-radius:8px;background:#f3f6f8}.label{display:block;color:#667587;font-size:12px;text-transform:uppercase;font-weight:bold;margin-bottom:6px}.line{padding:16px;border:1px dashed #9aa8b6;border-radius:8px;background:#f3f6f8;font:16px monospace;overflow-wrap:anywhere}.code{margin-top:18px;color:#667587;font-size:12px}</style></head><body><div class="print-boleto">${boleto.querySelector('.boleto-head')?.outerHTML || ''}${boleto.querySelector('.boleto-summary')?.outerHTML || ''}${boleto.querySelector('.boleto-line-label')?.outerHTML || ''}${boleto.querySelector('.boleto-line')?.outerHTML || ''}${boleto.querySelector('.boleto-footer')?.outerHTML || ''}</div></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  }

  return (
    <section className={`boleto-box ${compact ? 'compact-boleto' : ''}`} id={printId}>
      <div className="boleto-head">
        <div>
          <span className="eyebrow"><ReceiptText size={16} /> {title}</span>
          <h3>{payment.plan_name || payment.service_title || 'Cobrança da plataforma'}</h3>
          <p>{description}</p>
        </div>
        <div className="boleto-status-stack">
          <StatusBadge value={payment.status || payment.payment_status || 'PENDENTE'} />
          {isOverdue && <span className="boleto-overdue">Vencido</span>}
        </div>
      </div>
      <div className="boleto-summary">
        <div>
          <span>Valor do boleto</span>
          <strong>{currency.format(payment.amount || payment.total_amount || 0)}</strong>
        </div>
        <div>
          <span>Vencimento</span>
          <strong className={isOverdue ? 'boleto-date-overdue' : ''}>{formatDateOnly(dueDate)}</strong>
        </div>
        <div>
          <span>Multa vencimento</span>
          <strong>{formatLateFee(lateFeeRate)}</strong>
        </div>
        <div>
          <span>Total se vencido</span>
          <strong>{currency.format(totalWithLateFee)}</strong>
        </div>
      </div>
      <div className="boleto-line-label">
        <span>Linha digitável</span>
        <small>Copie e cole no aplicativo do seu banco</small>
      </div>
      <div className="boleto-line">
        <strong>{formattedLine || 'Linha digitável indisponível'}</strong>
        <button type="button" className="icon-button" onClick={copyLine} disabled={!digitableLine} title="Copiar linha digitável" aria-label="Copiar linha digitável">
          {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <div className="boleto-footer">
        <small>Código de barras: {boletoCode || '-'}</small>
        <div className="boleto-actions">
          <button type="button" onClick={copyBarcode} disabled={!boletoCode} title="Copiar código de barras"><Copy size={16} /> Copiar código</button>
          <button type="button" onClick={printBoleto} title="Imprimir boleto"><Printer size={16} /> Imprimir</button>
        </div>
      </div>
    </section>
  );
}

function BoletoDashboard({ requests = [], billings = [], admin = false, onConfirmPayment, onBillingStatusChange }) {
  const [filter, setFilter] = useState('TODOS');
  const serviceBoletos = requests.filter((request) => request.payment_method === 'BOLETO' && request.boleto_digitable_line);
  const planBoletos = billings.filter((billing) => billing.boleto_digitable_line || billing.digitable_line);
  const allBoletos = [
    ...serviceBoletos.map((boleto) => ({ ...boleto, boletoType: 'SERVICO', boletoStatus: boleto.payment_status || 'PENDENTE' })),
    ...planBoletos.map((boleto) => ({ ...boleto, boletoType: 'PLANO', boletoStatus: boleto.status || 'PENDENTE' }))
  ].sort(sortBoletosByPriority);
  const visibleBoletos = allBoletos.filter((boleto) => {
    if (filter === 'TODOS') return true;
    if (filter === 'VENCIDO') return isBoletoOverdue(boleto);
    return boleto.boletoStatus === filter;
  });
  const pendingCount = allBoletos.filter((boleto) => boleto.boletoStatus === 'PENDENTE').length;
  const paidCount = allBoletos.filter((boleto) => boleto.boletoStatus === 'PAGO').length;
  const overdueCount = allBoletos.filter(isBoletoOverdue).length;
  const canceledCount = allBoletos.filter((boleto) => boleto.boletoStatus === 'CANCELADO').length;
  const totalAmount = allBoletos.reduce((total, boleto) => total + Number(boleto.amount || boleto.total_amount || 0), 0);

  return (
    <section className="section active-section boleto-dashboard">
      <div className="section-heading">
        <div>
          <span className="eyebrow"><ReceiptText size={16} /> Central financeira</span>
          <h2>Boletos</h2>
          <p>Encontre suas cobranças, copie os dados de pagamento e acompanhe o vencimento em um só lugar.</p>
        </div>
      </div>

      <section className="boleto-dashboard-summary">
        <article><span>Total em boletos</span><strong>{currency.format(totalAmount)}</strong></article>
        <article><span>Pendentes</span><strong>{pendingCount}</strong></article>
        <article><span>Vencidos</span><strong>{overdueCount}</strong></article>
        <article><span>Pagos</span><strong>{paidCount}</strong></article>
        <article><span>Cancelados</span><strong>{canceledCount}</strong></article>
      </section>

      <div className="boleto-filters" role="group" aria-label="Filtrar boletos">
        {[
          ['TODOS', 'Todos'],
          ['PENDENTE', 'Pendentes'],
          ['VENCIDO', 'Vencidos'],
          ['PAGO', 'Pagos'],
          ['CANCELADO', 'Cancelados']
        ].map(([value, label]) => (
          <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>

      {visibleBoletos.length === 0 ? (
        <div className="empty">Nenhum boleto encontrado para este filtro.</div>
      ) : (
        <div className="boleto-dashboard-list">
          {visibleBoletos.map((boleto) => (
            <article className="boleto-dashboard-item" key={`${boleto.boletoType}-${boleto.id}`}>
              <div className="boleto-dashboard-item-head">
                <div>
                  <span className="eyebrow">{boleto.boletoType === 'PLANO' ? 'Boleto de plano' : 'Boleto de serviço'}</span>
                  <h3>{boleto.plan_name || boleto.service_title || 'Cobrança'}</h3>
                  <p>{boleto.boletoType === 'PLANO' ? boleto.user_email || 'Assinatura da plataforma' : boleto.provider_name || boleto.client_name || 'Solicitação de serviço'}</p>
                </div>
                <StatusBadge value={isBoletoOverdue(boleto) ? 'VENCIDO' : boleto.boletoStatus} />
              </div>
              <PlanBoleto
                payment={boleto}
                title={boleto.boletoType === 'PLANO' ? `Boleto ${boleto.plan_name || ''}` : 'Boleto do serviço'}
                description={boleto.boletoType === 'PLANO' ? 'Cobrança da assinatura do plano.' : 'Cobrança gerada para está solicitação de serviço.'}
                compact
              />
              <div className="boleto-dashboard-actions">
                {boleto.boletoType === 'SERVICO' && boleto.boletoStatus === 'PENDENTE' && onConfirmPayment && (
                  <button className="primary" type="button" onClick={() => onConfirmPayment(boleto.id)}>Confirmar boleto</button>
                )}
                {admin && boleto.boletoType === 'PLANO' && boleto.boletoStatus === 'PENDENTE' && onBillingStatusChange && (
                  <>
                    <button className="primary" type="button" onClick={() => onBillingStatusChange(boleto.id, 'PAGO')}>Marcar pago</button>
                    <button type="button" onClick={() => onBillingStatusChange(boleto.id, 'CANCELADO')}>Cancelar</button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ClientPlansDashboard({ planInfo, onChanged }) {
  const [message, setMessage] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const subscription = planInfo.subscription;
  const pendingPlanIds = new Set((planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE').map((billing) => billing.plan_id));
  const pendingBilling = (planInfo.billings || []).find((billing) => billing.status === 'PENDENTE');
  const lockedPlanId = pendingBilling?.plan_id ?? selectedPlanId;
  const used = Number(planInfo.usage?.requests_count || 0);
  const limit = subscription?.max_requests_per_month;
  const selectedPlan = planInfo.plans.find((plan) => plan.id === selectedPlanId);

  async function subscribe(planId) {
    setMessage('');
    setLoadingPlan(planId);

    try {
      const result = await api('/plans/subscribe', {
        method: 'POST',
        body: JSON.stringify({ planId })
      });
      setMessage(result.message);
      setSelectedPlanId(null);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingPlan(null);
    }
  }

  async function cancelPendingPlan() {
    if (!pendingBilling) return;
    setMessage('');
    setLoadingPlan(pendingBilling.plan_id);

    try {
      const result = await api(`/plans/billing/${pendingBilling.id}/cancel`, { method: 'PATCH' });
      setMessage(result.message);
      setSelectedPlanId(null);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}

      <section className="plans-overview">
        <article className="plan-current">
          <span className="eyebrow"><ShieldCheck size={16} /> Plano do cliente</span>
          <h3>{subscription?.name || 'Cliente Gratuito'}</h3>
          <p>
            {subscription
              ? `${currency.format(subscription.monthly_price)} por mês com ${formatRequestLimit(limit)}.`
              : 'O cliente inicia no plano gratuito para contratar serviços pela plataforma.'}
          </p>
          <div className="plan-current-grid">
            <div>
              <span>Uso no mes</span>
              <strong>{limit === null || limit === undefined ? `${used} solicitações` : `${used} de ${limit}`}</strong>
            </div>
            <div>
              <span>Suporte</span>
              <strong>{subscription?.support_level || 'Central de ajuda'}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-title">
            <h3>Beneficios para contratar</h3>
            <CreditCard size={18} />
          </div>
          <div className="stack">
            <div className="list-item">
              <div>
                <strong>Mais solicitações</strong>
                <span>Planos pagos ampliam o volume mensal de contratações.</span>
              </div>
            </div>
            <div className="list-item">
              <div>
                <strong>Pagamentos no sistema</strong>
                <span>PIX, crédito, debito e dinheiro ficam registrados no histórico.</span>
              </div>
            </div>
          </div>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Planos para clientes</h2>
            <p>Escolha o limite mensal adequado para sua rotina de contratação.</p>
          </div>
        </div>

        {selectedPlan && (
          <div className="plan-selection-bar">
            <div>
              <span className="eyebrow"><CheckCircle2 size={16} /> Plano selecionado</span>
              <strong>{selectedPlan.name}</strong>
              <small>{currency.format(selectedPlan.monthly_price)} por mês</small>
            </div>
            <div className="plan-selection-actions">
              <button type="button" onClick={() => setSelectedPlanId(null)}>Trocar plano</button>
              <button className="primary" type="button" disabled={loadingPlan === selectedPlan.id} onClick={() => subscribe(selectedPlan.id)}>
                {loadingPlan === selectedPlan.id ? 'Gerando boleto...' : Number(selectedPlan.monthly_price) > 0 ? 'Confirmar e gerar boleto' : 'Confirmar plano gratuito'}
              </button>
            </div>
          </div>
        )}

        <div className="plans-grid">
          {planInfo.plans.map((plan) => {
            const isCurrent = subscription?.id === plan.id;
            const isSelected = selectedPlanId === plan.id;
            const exceedsRequestLimit = plan.max_requests_per_month !== null && plan.max_requests_per_month !== undefined && used >= Number(plan.max_requests_per_month);
            const hasPendingBilling = pendingPlanIds.has(plan.id);
            const isPendingPlan = pendingBilling?.plan_id === plan.id;
            const blockedByPendingPlan = lockedPlanId && lockedPlanId !== plan.id;
            return (
              <article className={`plan-card ${isCurrent ? 'chosen' : isSelected ? 'selected' : isPendingPlan ? 'pending' : ''}`} key={plan.id}>
                <div className="plan-card-head">
                  <span>{isCurrent ? 'Plano atual' : isPendingPlan ? 'Aguardando pagamento' : isSelected ? 'Selecionado' : blockedByPendingPlan ? 'Indisponível' : 'Disponível'}</span>
                  <StatusBadge value={plan.is_active ? 'ATIVO' : 'PAUSADO'} />
                </div>
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
                <div className="plan-price">
                  <strong>{currency.format(plan.monthly_price)}</strong>
                  <span>/ mes</span>
                </div>
                <div className="plan-features">
                  <span><ClipboardList size={16} /> {formatRequestLimit(plan.max_requests_per_month)}</span>
                  <span><CreditCard size={16} /> PIX, boleto, crédito, debito e dinheiro</span>
                  <span><ShieldCheck size={16} /> {plan.support_level}</span>
                </div>
                {exceedsRequestLimit && <small className="plan-warning">Limite de {plan.max_requests_per_month} solicitações por mês atingido. Você já utilizou {used}.</small>}
                {hasPendingBilling && <small className="plan-pending">Plano selecionado. Aguardando confirmação do pagamento.</small>}
                <button className={isPendingPlan ? 'danger' : isCurrent ? 'primary selected-plan-button' : isSelected ? 'ghost' : exceedsRequestLimit || blockedByPendingPlan ? 'ghost' : 'primary'} type="button" disabled={isCurrent || exceedsRequestLimit || blockedByPendingPlan || (hasPendingBilling && loadingPlan === plan.id)} onClick={isPendingPlan ? cancelPendingPlan : () => setSelectedPlanId(plan.id)}>
                  {isPendingPlan ? (loadingPlan === plan.id ? 'Cancelando...' : 'Cancelar plano') : isCurrent ? 'Plano atual' : isSelected ? 'Selecionado' : exceedsRequestLimit ? 'Limite mensal atingido' : blockedByPendingPlan ? 'Indisponível enquanto houver plano selecionado' : 'Selecionar plano'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

function ProviderDashboard({ view, onNavigate }) {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [planInfo, setPlanInfo] = useState({ plans: [], subscription: null, usage: { services_count: 0 } });
  const [payoutInfo, setPayoutInfo] = useState({ account: null, balance: { available_amount: 0, pending_fee_amount: 0 }, withdrawals: [] });
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ categoryId: '', title: '', description: '', price: '', durationMinutes: 60 });
  const [editingService, setEditingService] = useState(null);
  const [conversation, setConversation] = useState({ request: null, messages: [], text: '', loading: false });
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [requestFilter, setRequestFilter] = useState('TODOS');
  const [serviceStatusFilter, setServiceStatusFilter] = useState('TODOS');

  async function load() {
    const [categoryRows, serviceRows, requestRows, reviewRows, planRows, payoutRows] = await Promise.all([
      api('/categories'),
      api('/services/mine'),
      api('/requests/mine'),
      api('/reviews/mine'),
      api('/plans/mine'),
      api('/payouts/account')
    ]);
    setCategories(categoryRows);
    setServices(serviceRows);
    setRequests(uniqueById(requestRows));
    setReviews(reviewRows);
    setPlanInfo(planRows);
    setPayoutInfo(payoutRows);
  }

  useEffect(() => {
    load().catch((error) => setMessage(error.message));
  }, []);

  function resetServiceForm() {
    setEditingService(null);
    setForm({ categoryId: '', title: '', description: '', price: '', durationMinutes: 60 });
  }

  function startServiceEdit(service) {
    setEditingService(service);
    setForm({
      categoryId: service.category_id,
      title: service.title,
      description: service.description,
      price: service.price,
      durationMinutes: service.duration_minutes
    });
  }

  async function saveService(event) {
    event.preventDefault();
    setMessage('');

    try {
      const path = editingService ? `/services/${editingService.id}` : '/services';
      const method = editingService ? 'PATCH' : 'POST';
      const result = await api(path, { method, body: JSON.stringify(form) });
      resetServiceForm();
      setMessage(result.message || (editingService ? 'Serviço atualizado.' : 'Serviço cadastrado.'));
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateRequest(id, status) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setMessage(result.message || 'Solicitação atualizada.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function deleteRequest(id) {
    setDeleteCandidate(requests.find((request) => request.id === id) || null);
  }

  async function confirmDeleteRequest() {
    if (!deleteCandidate) return;

    setMessage('');

    try {
      const result = await api(`/requests/${deleteCandidate.id}`, { method: 'DELETE' });
      setDeleteCandidate(null);
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateServiceStatus(id, status) {
    setMessage('');

    try {
      const result = await api(`/services/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage(result.message);
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function openConversation(request) {
    setConversation({ request, messages: [], text: '', loading: true });

    try {
      const messages = await api(`/messages/${request.id}`);
      setConversation({ request, messages, text: '', loading: false });
    } catch (error) {
      setMessage(error.message);
      setConversation({ request: null, messages: [], text: '', loading: false });
    }
  }

  async function sendConversationMessage(event) {
    event.preventDefault();
    if (!conversation.request || !conversation.text.trim()) return;

    const text = conversation.text;
    setConversation((current) => ({ ...current, text: '', loading: true }));

    try {
      await api(`/messages/${conversation.request.id}`, {
        method: 'POST',
        body: JSON.stringify({ message: text })
      });
      const messages = await api(`/messages/${conversation.request.id}`);
      setConversation((current) => ({ ...current, messages, loading: false }));
    } catch (error) {
      setMessage(error.message);
      setConversation((current) => ({ ...current, text, loading: false }));
    }
  }

  async function refreshPlans() {
    const planRows = await api('/plans/mine');
    setPlanInfo(planRows);
    await load();
  }

  const metrics = [
    { label: 'Serviços cadastrados', value: services.length, icon: BriefcaseBusiness },
    { label: 'Solicitações recebidas', value: requests.length, icon: ClipboardList },
    { label: 'Avaliação média', value: formatRatingAverage(reviews), icon: Star },
    { label: 'Plano atual', value: planInfo.subscription?.name || 'Sem plano', icon: ShieldCheck },
    { label: 'Saldo disponível', value: currency.format(payoutInfo.balance?.available_amount || 0), icon: Banknote },
    { label: 'A receber líquido', value: currency.format(requests.reduce((total, item) => total + Number(item.provider_amount || 0), 0)), icon: WalletCards }
  ];
  const financeTotals = useMemo(() => {
    const gross = requests.reduce((total, request) => total + Number(request.total_amount || 0), 0);
    const fees = requests.reduce((total, request) => total + Number(request.platform_fee || 0), 0);
    const net = requests.reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const paidNet = requests
      .filter((request) => request.payment_status === 'PAGO')
      .reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const pendingNet = requests
      .filter((request) => request.payment_status !== 'PAGO')
      .reduce((total, request) => total + Number(request.provider_amount || 0), 0);

    return {
      gross,
      fees,
      net,
      paidNet,
      pendingNet,
      paidCount: requests.filter((request) => request.payment_status === 'PAGO').length,
      pendingCount: requests.filter((request) => request.payment_status !== 'PAGO').length
    };
  }, [requests]);
  const hasActivePlan = Boolean(planInfo.subscription);
  const planLimit = planInfo.subscription?.max_services;
  const hasServiceSlots = hasActivePlan && (planLimit === null || planLimit === undefined || services.length < Number(planLimit));
  const filteredServices = serviceStatusFilter === 'TODOS'
    ? services
    : services.filter((service) => service.status === serviceStatusFilter);
  const filteredRequests = requestFilter === 'TODOS' ? requests : requests.filter((request) => request.status === requestFilter);
  const headers = {
    overview: {
      eyebrow: 'Central do prestador',
      title: 'Sua operação em tempo real',
      description: 'Acompanhe pedidos, agenda, serviços publicados, saldo e alertas para vender melhor.',
      icon: LayoutDashboard
    },
    alerts: {
      eyebrow: 'Alertas do prestador',
      title: 'Pendências da operação',
      description: 'Veja pedidos aguardando resposta, taxas, saques e pontos de melhoria dos serviços.',
      icon: Bell
    },
    support: {
      eyebrow: 'Suporte',
      title: 'Atendimento da plataforma',
      description: 'Abra chamados, acompanhe respostas e resolva pendências com a administração.',
      icon: MessageSquareText
    },
    goals: {
      eyebrow: 'Metas do prestador',
      title: 'Planeje receita e desempenho',
      description: 'Defina meta mensal, vejá progresso e identifique os serviços que mais movimentam sua agenda.',
      icon: Sparkles
    },
    pricing: {
      eyebrow: 'Precificação',
      title: 'Análise de preços e demanda dos serviços',
      description: 'Compare valor atual, volume contratado e sugestoes para melhorar rentabilidade.',
      icon: Banknote
    },
    clients: {
      eyebrow: 'Carteira de clientes',
      title: 'Entenda recorrência e valor por cliente',
      description: 'Veja quem mais contrata, ticket líquido e oportunidades de relacionamento.',
      icon: UsersRound
    },
    services: {
      eyebrow: 'Área do prestador',
      title: 'Publique serviços e acompanhe sua oferta',
      description: 'Cadastre sua oferta, ajuste preços e mantenha seus serviços disponíveis para clientes.',
      icon: UserRoundPlus
    },
    requests: {
      eyebrow: 'Solicitações',
      title: 'Gerencie pedidos recebidos',
      description: 'Aceite atendimentos, conclua serviços e acompanhe os valores relacionados.',
      icon: ClipboardList
    },
    agenda: {
      eyebrow: 'Agenda',
      title: 'Próximos atendimentos',
      description: 'Veja solicitações em aberto e organize sua operação diaria.',
      icon: CalendarDays
    },
    finance: {
      eyebrow: 'Financeiro do prestador',
      title: 'Valores a receber e taxas',
      description: 'Acompanhe o bruto contratado, as taxas da plataforma e o valor líquido de cada serviço.',
      icon: WalletCards
    },
    boletos: {
      eyebrow: 'Boletos',
      title: 'Boletos de clientes e planos',
      description: 'Acompanhe cobranças pendentes e dados de pagamento gerados para sua operação.',
      icon: ReceiptText
    },
    payouts: {
      eyebrow: 'Saques e conta',
      title: 'Saldo disponível e retirada',
      description: 'Cadastre PIX ou conta bancária, acompanhe taxas pendentes e solicite saque.',
      icon: Banknote
    },
    plans: {
      eyebrow: 'Planos e assinatura',
      title: 'Defina sua capacidade comercial',
      description: 'Escolha o plano que controla limite de serviços, taxa da plataforma e nível de suporte.',
      icon: ShieldCheck
    },
    reviews: {
      eyebrow: 'Reputação',
      title: 'Avaliações dos clientes',
      description: 'Acompanhe notas, comentarios e qualidade percebida nos atendimentos concluídos.',
      icon: Star
    }
  };
  const header = headers[view] || headers.services;
  const HeaderIcon = header.icon;

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><HeaderIcon size={16} /> {header.eyebrow}</span>
          <h2>{header.title}</h2>
          <p>{header.description}</p>
        </div>
      </header>

      <MessageBanner message={message} />
      <MetricGrid metrics={metrics} />

      {view === 'overview' && (
        <ProviderOverviewDashboard
          services={services}
          requests={requests}
          reviews={reviews}
          planInfo={planInfo}
          payoutInfo={payoutInfo}
          financeTotals={financeTotals}
          onNavigate={onNavigate}
        />
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard
          role="PRESTADOR"
          requests={requests}
          services={services}
          planInfo={planInfo}
          payoutInfo={payoutInfo}
          onNavigate={onNavigate}
        />
      )}

      {view === 'support' && (
        <SupportDashboard />
      )}

      {view === 'goals' && (
        <ProviderGoalsDashboard requests={requests} financeTotals={financeTotals} />
      )}

      {view === 'pricing' && (
        <ProviderPricingDashboard services={services} requests={requests} />
      )}

      {view === 'clients' && (
        <ProviderClientsDashboard requests={requests} onNavigate={onNavigate} />
      )}

      {view === 'services' && (
        <section className="split">
          <form className="panel" onSubmit={saveService}>
            <div className="panel-title">
              <h3>{editingService ? 'Editar serviço' : 'Novo serviço'}</h3>
              {editingService ? <Pencil size={18} /> : <Plus size={18} />}
            </div>
            <div className={hasServiceSlots ? 'form-note' : 'form-note warning'}>
              <strong>{hasActivePlan ? `Plano ${planInfo.subscription.name}` : 'Plano necessario'}</strong>
              <span>
                {hasActivePlan
                  ? `${formatPlanLimit(planLimit)} permitidos. Você usa ${services.length}.`
                  : 'Assine um plano para publicar serviços na plataforma.'}
              </span>
            </div>
            <label>
              Categoria
              <select required value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}>
                <option value="">Selecione</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              Titulo
              <input required minLength="2" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </label>
            <label>
              Descrição
              <textarea required minLength="2" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
            </label>
            <div className="form-grid">
              <label>
                Preço
                  <input required type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} />
              </label>
              <label>
                Minutos
                  <input required type="number" min="15" step="1" value={form.durationMinutes} onChange={(event) => setForm((current) => ({ ...current, durationMinutes: event.target.value }))} />
              </label>
            </div>
            <button className="primary" type="submit" disabled={!editingService && !hasServiceSlots}>
              {editingService ? 'Salvar alterações' : hasServiceSlots ? 'Cadastrar serviço' : hasActivePlan ? 'Limite do plano atingido' : 'Escolha um plano'}
            </button>
            {editingService && (
              <button type="button" onClick={resetServiceForm}>Cancelar edicao</button>
            )}
          </form>

          <section className="panel">
            <div className="panel-title">
              <h3>Meus serviços</h3>
              <div className="segmented mini-segmented">
                {['TODOS', 'ATIVO', 'PAUSADO'].map((status) => (
                  <button className={serviceStatusFilter === status ? 'active' : ''} type="button" key={status} onClick={() => setServiceStatusFilter(status)}>
                    {status === 'TODOS' ? 'Todos' : status}
                  </button>
                ))}
              </div>
            </div>
            <div className="stack">
              {filteredServices.length === 0 ? (
                <div className="empty compact">Nenhum serviço encontrado neste filtro.</div>
              ) : (
                filteredServices.map((service) => (
                  <div className="list-item service-management-row" key={service.id}>
                    <div>
                      <strong>{service.title}</strong>
                      <span>{service.category_name} - {currency.format(service.price)} - {service.duration_minutes} min</span>
                    </div>
                    <div className="row-actions">
                      <StatusBadge value={service.status} />
                      <button type="button" onClick={() => startServiceEdit(service)}>
                        <Pencil size={16} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => updateServiceStatus(service.id, service.status === 'ATIVO' ? 'PAUSADO' : 'ATIVO')}
                      >
                        {service.status === 'ATIVO' ? 'Pausar' : 'Ativar'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </section>
      )}

      {(view === 'requests' || view === 'agenda') && (
      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>{view === 'agenda' ? 'Agenda operacional' : 'Solicitações recebidas'}</h2>
            <p>{view === 'agenda' ? 'Filtre por etapa para organizar os próximos atendimentos.' : 'Atualize cada atendimento conforme pagamento e andamento.'}</p>
          </div>
          <div className="segmented inline-segmented">
            {['TODOS', 'SOLICITADO', 'ACEITO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO'].map((status) => (
              <button className={requestFilter === status ? 'active' : ''} type="button" key={status} onClick={() => setRequestFilter(status)}>
                {status === 'TODOS' ? 'Todas' : status.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          {filteredRequests.length === 0 ? (
            <div className="empty">Nenhuma solicitação encontrada para este filtro.</div>
          ) : filteredRequests.map((request) => (
            <article className="request-row" key={request.id}>
              <div className="request-main">
                <strong>{request.service_title}</strong>
                <span>Cliente: {request.client_name}</span>
              </div>
              <div className="request-details-grid">
                <div>
                  <span>Data</span>
                  <strong>{formatDateOnly(request.scheduled_at)}</strong>
                </div>
                <div>
                  <span>Horário</span>
                  <strong>{formatTimeOnly(request.scheduled_at)}</strong>
                </div>
                <div>
                  <span>Endereço</span>
                  <strong>{request.address || 'Não informado'}</strong>
                </div>
                <div>
                  <span>Pagamento</span>
                  <strong>{formatPaymentMethod(request.payment_method)}</strong>
                </div>
              </div>
              {request.notes && (
                <div className="request-note">
                  <span>Observações</span>
                  <strong>{request.notes}</strong>
                </div>
              )}
              <div className="request-value">
                <span>Valor líquido</span>
                <strong>{currency.format(request.provider_amount || 0)}</strong>
              </div>
              <StatusBadge value={request.status} />
              <StatusBadge value={request.payment_status || 'PENDENTE'} />
              <div className="actions">
                <button type="button" onClick={() => openConversation(request)}>
                  <MessageSquareText size={16} /> Conversar
                </button>
                <button
                  type="button"
                  disabled={request.payment_status !== 'PAGO' || request.status !== 'SOLICITADO'}
                  onClick={() => updateRequest(request.id, 'ACEITO')}
                >
                  Aceitar
                </button>
                <button
                  type="button"
                  disabled={request.payment_status !== 'PAGO' || request.status !== 'ACEITO'}
                  onClick={() => updateRequest(request.id, 'EM_ANDAMENTO')}
                >
                  Iniciar
                </button>
                <button
                  type="button"
                  disabled={request.payment_status !== 'PAGO' || request.status !== 'EM_ANDAMENTO'}
                  onClick={() => updateRequest(request.id, 'CONCLUIDO')}
                >
                  Concluir
                </button>
                {request.status === 'CANCELADO' && (
                  <button type="button" onClick={() => deleteRequest(request.id)}>
                    <Trash2 size={16} /> Excluir
                  </button>
                )}
              </div>
              {request.payment_status !== 'PAGO' && (
                <small className="row-warning">Aguardando pagamento para liberar o atendimento.</small>
              )}
            </article>
          ))}
        </div>
      </section>
      )}

      {view === 'finance' && (
        <ProviderFinanceDashboard requests={requests} totals={financeTotals} subscription={planInfo.subscription} />
      )}

      {view === 'boletos' && (
        <BoletoDashboard requests={requests} billings={planInfo.billings} />
      )}

      {view === 'plans' && (
        <ProviderPlansDashboard planInfo={planInfo} onChanged={refreshPlans} />
      )}

      {view === 'payouts' && (
        <ProviderPayoutDashboard payoutInfo={payoutInfo} onChanged={load} />
      )}

      {view === 'reviews' && (
        <ProviderReviewsDashboard reviews={reviews} />
      )}

      {conversation.request && (
        <ConversationModal
          conversation={conversation}
          setConversation={setConversation}
          onSubmit={sendConversationMessage}
          currentRole="PRESTADOR"
        />
      )}

      {deleteCandidate && (
        <DeleteRequestModal
          request={deleteCandidate}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={confirmDeleteRequest}
        />
      )}
    </>
  );
}

function ProviderOverviewDashboard({ services, requests, reviews, planInfo, payoutInfo, financeTotals, onNavigate }) {
  const waitingRequests = requests.filter((request) => request.status === 'SOLICITADO');
  const activeServices = services.filter((service) => service.status === 'ATIVO');
  const pausedServices = services.filter((service) => service.status === 'PAUSADO');
  const unpaidRequests = requests.filter((request) => (request.payment_status || 'PENDENTE') !== 'PAGO');
  const scheduledRequests = [...requests].filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status) && request.scheduled_at);
  const overdueAgenda = scheduledRequests.filter((request) => new Date(request.scheduled_at).getTime() < Date.now());
  const nextAgenda = scheduledRequests
    .filter((request) => new Date(request.scheduled_at).getTime() >= Date.now())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0];
  const planLimit = planInfo.subscription?.max_services;
  const serviceUsage = planLimit ? Math.min(100, Math.round((services.length / Number(planLimit)) * 100)) : 0;

  return (
    <section className="overview-grid">
      <article className="overview-hero provider-overview-hero">
        <span className="eyebrow"><BriefcaseBusiness size={16} /> Painel comercial</span>
        <h3>{waitingRequests.length ? `${waitingRequests.length} solicitação(oes) aguardando` : overdueAgenda.length ? `${overdueAgenda.length} atendimento(s) precisam de atualização` : 'Operação em dia'}</h3>
        <p>
          {nextAgenda
            ? `Próximo atendimento: ${nextAgenda.service_title}, ${formatDateOnly(nextAgenda.scheduled_at)} as ${formatTimeOnly(nextAgenda.scheduled_at)}.`
            : overdueAgenda.length
              ? 'Revise a agenda para atualizar atendimentos que ficaram abertos depois da data marcada.'
            : 'Mantenha serviços ativos, acompanhe pagamentos e solicite saques quando houver saldo disponível.'}
        </p>
        <div className="action-strip">
          <button className="primary" type="button" onClick={() => onNavigate(waitingRequests.length ? 'requests' : 'services')}>
            {waitingRequests.length ? 'Responder pedidos' : 'Gerenciar serviços'}
          </button>
          <button type="button" onClick={() => onNavigate('goals')}>Abrir metas</button>
        </div>
      </article>

      <section className="overview-stack">
        <article className="overview-card">
          <span>Serviços publicados</span>
          <strong>{activeServices.length} ativos</strong>
          <small>{pausedServices.length} pausados - {planLimit ? `${services.length}/${planLimit} do plano` : 'limite ilimitado'}</small>
          {planLimit ? <div className="progress-track"><span style={{ width: `${serviceUsage}%` }} /></div> : null}
        </article>
        <article className="overview-card">
          <span>Saldo disponível</span>
          <strong>{currency.format(payoutInfo.balance?.available_amount || 0)}</strong>
          <small>{currency.format(financeTotals.pendingNet)} aguardando pagamento</small>
          <button type="button" onClick={() => onNavigate('finance')}>Abrir financeiro</button>
        </article>
      </section>

      <section className="section active-section overview-wide">
        <div className="section-heading compact-heading">
          <div>
            <h2>Alertas do prestador</h2>
            <p>Pontos que merecem ação para manter a operação fluindo.</p>
          </div>
        </div>
        <div className="attention-list">
          <article>
            <StatusBadge value={waitingRequests.length ? 'PENDENTE' : 'ATIVO'} />
            <div>
              <strong>{waitingRequests.length ? 'Pedidos aguardando resposta' : 'Nenhum pedido novo parado'}</strong>
              <span>{waitingRequests.length ? 'Aceite quando o pagamento estiver confirmado.' : 'Sua fila de solicitações está organizada.'}</span>
            </div>
            <button type="button" onClick={() => onNavigate('requests')}>Solicitações</button>
          </article>
          <article>
            <StatusBadge value={unpaidRequests.length ? 'PENDENTE' : 'PAGO'} />
            <div>
              <strong>{unpaidRequests.length ? 'Pagamentos pendentes' : 'Pagamentos em dia'}</strong>
              <span>{unpaidRequests.length} atendimento(s) ainda sem confirmação financeira.</span>
            </div>
            <button type="button" onClick={() => onNavigate('boletos')}>Boletos</button>
          </article>
          <article>
            <StatusBadge value={reviews.length ? 'ATIVO' : 'PENDENTE'} />
            <div>
              <strong>Reputação</strong>
              <span>Média atual {formatRatingAverage(reviews)} em {reviews.length} avaliações.</span>
            </div>
            <button type="button" onClick={() => onNavigate('reviews')}>Avaliações</button>
          </article>
        </div>
      </section>
    </section>
  );
}

function ProviderGoalsDashboard({ requests, financeTotals }) {
  const [monthlyGoal, setMonthlyGoal] = useState(() => readJsonStorage('providerMonthlyGoal', '5000'));
  const [ticketGoal, setTicketGoal] = useState(() => readJsonStorage('providerTicketGoal', '250'));
  const normalizedGoal = Number(monthlyGoal || 0);
  const normalizedTicketGoal = Number(ticketGoal || 0);
  const goalProgress = normalizedGoal > 0 ? Math.min(100, Math.round((financeTotals.net / normalizedGoal) * 100)) : 0;
  const paidRequests = requests.filter((request) => request.payment_status === 'PAGO');
  const averageTicket = paidRequests.length
    ? paidRequests.reduce((total, request) => total + Number(request.provider_amount || 0), 0) / paidRequests.length
    : 0;
  const ticketProgress = normalizedTicketGoal > 0 ? Math.min(100, Math.round((averageTicket / normalizedTicketGoal) * 100)) : 0;
  const remainingGoal = Math.max(0, normalizedGoal - financeTotals.net);
  const serviceRanking = Object.values(requests.reduce((acc, request) => {
    const key = request.service_title || 'Serviço';
    acc[key] = acc[key] || { title: key, count: 0, amount: 0 };
    acc[key].count += 1;
    acc[key].amount += Number(request.provider_amount || 0);
    return acc;
  }, {})).sort((a, b) => b.amount - a.amount);

  function updateMonthlyGoal(value) {
    setMonthlyGoal(value);
    localStorage.setItem('providerMonthlyGoal', JSON.stringify(value));
  }

  function updateTicketGoal(value) {
    setTicketGoal(value);
    localStorage.setItem('providerTicketGoal', JSON.stringify(value));
  }

  return (
    <section className="goals-page">
      <section className="section active-section goal-panel">
        <div className="section-heading compact-heading">
          <div>
            <h2>Metas financeiras</h2>
            <p>Defina metas locais para acompanhar progresso sem depender de configuração do servidor.</p>
          </div>
        </div>
        <div className="goal-grid">
          <article className="overview-card goal-card">
            <label>
              Meta mensal líquida
              <input type="number" min="0" step="50" value={monthlyGoal} onChange={(event) => updateMonthlyGoal(event.target.value)} />
            </label>
            <strong>{goalProgress}% da meta</strong>
            <small>{currency.format(financeTotals.net)} de {currency.format(normalizedGoal || 0)}. Faltam {currency.format(remainingGoal)}.</small>
            <div className="progress-track"><span style={{ width: `${goalProgress}%` }} /></div>
          </article>
          <article className="overview-card goal-card">
            <label>
              Meta de ticket médio
              <input type="number" min="0" step="10" value={ticketGoal} onChange={(event) => updateTicketGoal(event.target.value)} />
            </label>
            <strong>{currency.format(averageTicket)}</strong>
            <small>{ticketProgress}% da meta de {currency.format(normalizedTicketGoal || 0)}</small>
            <div className="progress-track"><span style={{ width: `${ticketProgress}%` }} /></div>
          </article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Ranking de serviços</h2>
            <p>Veja quais ofertas mais contribuem para sua receita líquida.</p>
          </div>
        </div>
        <div className="ranking-list">
          {serviceRanking.map((item, index) => (
            <article key={item.title}>
              <div>
                <strong>{index + 1}. {item.title}</strong>
                <span>{item.count} atendimento(s)</span>
              </div>
              <b>{currency.format(item.amount)}</b>
            </article>
          ))}
          {serviceRanking.length === 0 && <div className="empty compact">Sem atendimentos para ranquear ainda.</div>}
        </div>
      </section>
    </section>
  );
}

function ProviderPricingDashboard({ services, requests }) {
  const [marginTarget, setMarginTarget] = useState(() => readJsonStorage('providerMarginTarget', '20'));
  const normalizedMargin = Number(marginTarget || 0);
  const rows = services.map((service) => {
    const serviceRequests = requests.filter((request) => request.service_title === service.title);
    const revenue = serviceRequests.reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const averageNet = serviceRequests.length ? revenue / serviceRequests.length : 0;
    const price = Number(service.price || 0);
    const suggestedPrice = Number((price * (1 + normalizedMargin / 100)).toFixed(2));
    const demand = serviceRequests.length >= 5 ? 'Alta' : serviceRequests.length >= 2 ? 'Média' : 'Baixa';
    const action = serviceRequests.length >= 3 && averageNet >= price * 0.7
      ? 'Pode testár reajuste'
      : serviceRequests.length === 0
        ? 'Melhorar descrição/oferta'
        : 'Manter e observar';
    return { service, serviceRequests, revenue, averageNet, suggestedPrice, demand, action };
  }).sort((a, b) => b.revenue - a.revenue);

  function updateMargin(value) {
    setMarginTarget(value);
    localStorage.setItem('providerMarginTarget', JSON.stringify(value));
  }

  return (
    <section className="pricing-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Regra de reajuste</h2>
            <p>Use uma margem alvo para simular novos preços sobre a tabela atual.</p>
          </div>
        </div>
        <div className="pricing-control">
          <label>
            Margem alvo %
            <input type="number" min="0" max="100" step="1" value={marginTarget} onChange={(event) => updateMargin(event.target.value)} />
          </label>
          <article>
            <span>Serviços analisados</span>
            <strong>{services.length}</strong>
            <small>{requests.length} solicitação(oes) consideradas.</small>
          </article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Análise por oferta</h2>
            <p>Compare preço, demanda, receita líquida e sugestão comercial.</p>
          </div>
        </div>
        <div className="pricing-list">
          {rows.map(({ service, serviceRequests, revenue, averageNet, suggestedPrice, demand, action }) => (
            <article key={service.id}>
              <div className="pricing-main">
                <span>{service.category_name}</span>
                <strong>{service.title}</strong>
                <small>{service.duration_minutes} min - {service.status}</small>
              </div>
              <div className="pricing-values">
                <div><span>Atual</span><strong>{currency.format(service.price)}</strong></div>
                <div><span>Sugerido</span><strong>{currency.format(suggestedPrice)}</strong></div>
                <div><span>Demanda</span><strong>{demand}</strong></div>
                <div><span>Receita</span><strong>{currency.format(revenue)}</strong></div>
                <div><span>Ticket líquido</span><strong>{currency.format(averageNet)}</strong></div>
              </div>
              <StatusBadge value={action === 'Pode testár reajuste' ? 'ATIVO' : action === 'Melhorar descrição/oferta' ? 'PENDENTE' : 'EM_ANDAMENTO'} />
              <small className="pricing-action">{action} - {serviceRequests.length} atendimento(s)</small>
            </article>
          ))}
          {rows.length === 0 && <div className="empty compact">Cadastre serviços para analisar precificação.</div>}
        </div>
      </section>
    </section>
  );
}

function ProviderClientsDashboard({ requests, onNavigate }) {
  const [filter, setFilter] = useState('TODOS');
  const clients = Object.values(requests.reduce((acc, request) => {
    const key = request.client_name || 'Cliente';
    acc[key] = acc[key] || {
      name: key,
      requests: 0,
      completed: 0,
      pending: 0,
      revenue: 0,
      lastDate: request.scheduled_at || request.created_at,
      services: new Set()
    };
    acc[key].requests += 1;
    acc[key].completed += request.status === 'CONCLUIDO' ? 1 : 0;
    acc[key].pending += ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status) ? 1 : 0;
    acc[key].revenue += Number(request.provider_amount || 0);
    acc[key].services.add(request.service_title);
    const currentDate = new Date(acc[key].lastDate || 0).getTime();
    const nextDate = new Date(request.scheduled_at || request.created_at || 0).getTime();
    if (nextDate > currentDate) acc[key].lastDate = request.scheduled_at || request.created_at;
    return acc;
  }, {})).map((client) => ({
    ...client,
    services: Array.from(client.services)
  })).sort((a, b) => b.revenue - a.revenue);
  const visibleClients = clients.filter((client) => {
    if (filter === 'RECORRENTES') return client.requests > 1;
    if (filter === 'PENDENTES') return client.pending > 0;
    return true;
  });

  return (
    <section className="clients-page">
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Carteira de clientes</h2>
            <p>Acompanhe recorrência, receita líquida e status por cliente.</p>
          </div>
          <div className="segmented inline-segmented">
            {[
              ['TODOS', 'Todos'],
              ['RECORRENTES', 'Recorrentes'],
              ['PENDENTES', 'Pendentes']
            ].map(([value, label]) => (
              <button className={filter === value ? 'active' : ''} type="button" key={value} onClick={() => setFilter(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="client-book-grid">
          {visibleClients.map((client) => (
            <article className="client-book-card" key={client.name}>
              <div>
                <span>Cliente</span>
                <strong>{client.name}</strong>
                <small>Último atendimento: {formatDateOnly(client.lastDate)}</small>
              </div>
              <div className="client-book-stats">
                <div><span>Pedidos</span><strong>{client.requests}</strong></div>
                <div><span>Concluídos</span><strong>{client.completed}</strong></div>
                <div><span>Receita</span><strong>{currency.format(client.revenue)}</strong></div>
              </div>
              <small>{client.services.slice(0, 3).join(', ') || 'Sem serviço informado'}</small>
              <button type="button" onClick={() => onNavigate('requests')}>Ver solicitações</button>
            </article>
          ))}
          {visibleClients.length === 0 && <div className="empty compact">Nenhum cliente encontrado neste filtro.</div>}
        </div>
      </section>
    </section>
  );
}

function ProviderFinanceDashboard({ requests, totals, subscription }) {
  const commissionLabel = subscription ? `${Number(subscription.commission_rate).toFixed(1)}%` : 'Sem plano';
  const statusRows = [
    { label: 'Total líquido a receber', value: requests.length, amount: totals.net, icon: WalletCards },
    { label: 'Taxas da plataforma', value: commissionLabel, amount: totals.fees, icon: Banknote },
    { label: 'Já confirmado', value: totals.paidCount, amount: totals.paidNet, icon: CheckCircle2 },
    { label: 'Pendente de pagamento', value: totals.pendingCount, amount: totals.pendingNet, icon: Clock3 }
  ];

  return (
    <>
      <section className="finance-grid">
        <article className="finance-hero provider-finance-hero">
          <span className="eyebrow"><WalletCards size={16} /> Meu financeiro</span>
          <h3>{currency.format(totals.net)}</h3>
          <p>Valor líquido estimado após desconto das taxas da plataforma.</p>
          <div className="finance-split">
            <div>
              <span>Bruto contratado</span>
              <strong>{currency.format(totals.gross)}</strong>
            </div>
            <div>
              <span>Taxas</span>
              <strong>{currency.format(totals.fees)}</strong>
            </div>
          </div>
        </article>

        <section className="finance-status">
          {statusRows.map((item) => {
            const Icon = item.icon;
            return (
              <article className="finance-status-item" key={item.label}>
                <span className="metric-icon"><Icon size={20} /></span>
                <div>
                  <span>{item.label}</span>
                  <strong>{currency.format(item.amount)}</strong>
                  <small>{item.value}</small>
                </div>
              </article>
            );
          })}
        </section>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Extrato por serviço</h2>
            <p>Veja quanto o cliente pagou, quanto ficou como taxa e quanto sera repassado para você.</p>
          </div>
        </div>

        <div className="finance-table">
          {requests.length === 0 ? (
            <div className="empty">Nenhum valor financeiro encontrado.</div>
          ) : (
            requests.map((request) => (
              <article className="finance-row" key={request.id}>
                <div className="finance-row-main">
                  <strong>{request.service_title}</strong>
                  <span>{request.client_name} - {request.status}</span>
                </div>
                <div className="finance-values">
                  <div>
                    <span>Valor bruto</span>
                    <strong>{currency.format(request.total_amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Taxa plataforma</span>
                    <strong>{currency.format(request.platform_fee || 0)}</strong>
                  </div>
                  <div>
                    <span>Seu repasse</span>
                    <strong>{currency.format(request.provider_amount || 0)}</strong>
                  </div>
                </div>
                <div className="finance-actions">
                  <StatusBadge value={request.payment_status || 'PENDENTE'} />
                  <small>{formatPaymentMethod(request.payment_method)}</small>
                  {request.provider_fee_status && request.provider_fee_status !== 'NAO_APLICA' && (
                    <small>Taxa: {formatFeeStatus(request.provider_fee_status)}</small>
                  )}
                  <small>{request.paid_at ? `Pago em ${formatCell('paid_at', request.paid_at)}` : 'Aguardando pagamento'}</small>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}

function ProviderPlansDashboard({ planInfo, onChanged }) {
  const [message, setMessage] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const subscription = planInfo.subscription;
  const pendingPlanIds = new Set((planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE').map((billing) => billing.plan_id));
  const pendingBilling = (planInfo.billings || []).find((billing) => billing.status === 'PENDENTE');
  const lockedPlanId = pendingBilling?.plan_id ?? selectedPlanId;
  const usageCount = Number(planInfo.usage?.services_count || 0);
  const usageLimit = subscription?.max_services;
  const usageLabel = usageLimit === null || usageLimit === undefined ? `${usageCount} publicados` : `${usageCount} de ${usageLimit} serviços`;
  const selectedPlan = planInfo.plans.find((plan) => plan.id === selectedPlanId);

  async function subscribe(planId) {
    setMessage('');
    setLoadingPlan(planId);

    try {
      const result = await api('/plans/subscribe', {
        method: 'POST',
        body: JSON.stringify({ planId })
      });
      setMessage(result.message);
      setSelectedPlanId(null);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingPlan(null);
    }
  }

  async function cancelPendingPlan() {
    if (!pendingBilling) return;
    setMessage('');
    setLoadingPlan(pendingBilling.plan_id);

    try {
      const result = await api(`/plans/billing/${pendingBilling.id}/cancel`, { method: 'PATCH' });
      setMessage(result.message);
      setSelectedPlanId(null);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}

      <section className="plans-overview">
        <article className="plan-current">
          <span className="eyebrow"><ShieldCheck size={16} /> Assinatura ativa</span>
          <h3>{subscription?.name || 'Nenhum plano ativo'}</h3>
          <p>
            {subscription
              ? `${currency.format(subscription.monthly_price)} por mês com taxa de ${Number(subscription.commission_rate).toFixed(1)}% por contratação.`
              : 'Escolha um plano para publicar serviços e liberar a operação financeira.'}
          </p>
          <div className="plan-current-grid">
            <div>
              <span>Uso atual</span>
              <strong>{usageLabel}</strong>
            </div>
            <div>
              <span>Suporte</span>
              <strong>{subscription?.support_level || '-'}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-title">
            <h3>Como o plano afeta o financeiro</h3>
            <Banknote size={18} />
          </div>
          <div className="stack">
            <div className="list-item">
              <div>
                <strong>Taxa por serviço</strong>
                <span>Aplicada automaticamente quando o cliente contrata um serviço.</span>
              </div>
              <strong>{subscription ? `${Number(subscription.commission_rate).toFixed(1)}%` : '-'}</strong>
            </div>
            <div className="list-item">
              <div>
                <strong>Limite de publicação</strong>
                <span>Controla quantos serviços o prestador pode manter cadastrados.</span>
              </div>
              <strong>{usageLimit ?? 'Ilimitado'}</strong>
            </div>
          </div>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Planos disponíveis</h2>
            <p>Compare mensalidade, taxa da plataforma, limite de serviços e suporte.</p>
          </div>
        </div>

        {selectedPlan && (
          <div className="plan-selection-bar">
            <div>
              <span className="eyebrow"><CheckCircle2 size={16} /> Plano selecionado</span>
              <strong>{selectedPlan.name}</strong>
              <small>{currency.format(selectedPlan.monthly_price)} por mês</small>
            </div>
            <div className="plan-selection-actions">
              <button type="button" onClick={() => setSelectedPlanId(null)}>Trocar plano</button>
              <button className="primary" type="button" disabled={loadingPlan === selectedPlan.id} onClick={() => subscribe(selectedPlan.id)}>
                {loadingPlan === selectedPlan.id ? 'Gerando boleto...' : Number(selectedPlan.monthly_price) > 0 ? 'Confirmar e gerar boleto' : 'Confirmar plano gratuito'}
              </button>
            </div>
          </div>
        )}

        <div className="plans-grid">
          {planInfo.plans.map((plan) => {
            const isCurrent = subscription?.id === plan.id;
            const isSelected = selectedPlanId === plan.id;
            const exceedsServiceLimit = plan.max_services !== null && plan.max_services !== undefined && usageCount > Number(plan.max_services);
            const hasPendingBilling = pendingPlanIds.has(plan.id);
            const isPendingPlan = pendingBilling?.plan_id === plan.id;
            const blockedByPendingPlan = lockedPlanId && lockedPlanId !== plan.id;
            return (
              <article className={`plan-card ${isCurrent ? 'chosen' : isSelected ? 'selected' : isPendingPlan ? 'pending' : ''}`} key={plan.id}>
                <div className="plan-card-head">
                  <span>{isCurrent ? 'Plano atual' : isPendingPlan ? 'Aguardando pagamento' : isSelected ? 'Selecionado' : blockedByPendingPlan ? 'Indisponível' : 'Disponível'}</span>
                  <StatusBadge value={plan.is_active ? 'ATIVO' : 'PAUSADO'} />
                </div>
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
                <div className="plan-price">
                  <strong>{currency.format(plan.monthly_price)}</strong>
                  <span>/ mes</span>
                </div>
                <div className="plan-features">
                  <span><Banknote size={16} /> {Number(plan.commission_rate).toFixed(1)}% de taxa</span>
                  <span><BriefcaseBusiness size={16} /> {formatPlanLimit(plan.max_services)}</span>
                  <span><ShieldCheck size={16} /> {plan.support_level}</span>
                </div>
                {exceedsServiceLimit && <small className="plan-warning">Limite de {plan.max_services} serviços. Você usa {usageCount}.</small>}
                {hasPendingBilling && <small className="plan-pending">Plano selecionado. Aguardando confirmação do pagamento.</small>}
                <button className={isPendingPlan ? 'danger' : isCurrent ? 'primary selected-plan-button' : isSelected ? 'ghost' : exceedsServiceLimit || blockedByPendingPlan ? 'ghost' : 'primary'} type="button" disabled={isCurrent || exceedsServiceLimit || blockedByPendingPlan || (hasPendingBilling && loadingPlan === plan.id)} onClick={isPendingPlan ? cancelPendingPlan : () => setSelectedPlanId(plan.id)}>
                  {isPendingPlan ? (loadingPlan === plan.id ? 'Cancelando...' : 'Cancelar plano') : isCurrent ? 'Plano atual' : isSelected ? 'Selecionado' : exceedsServiceLimit ? 'Indisponível para seu uso' : blockedByPendingPlan ? 'Indisponível enquanto houver plano selecionado' : 'Selecionar plano'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

function ProviderPayoutDashboard({ payoutInfo, onChanged }) {
  const [accountForm, setAccountForm] = useState(() => ({
    payoutMethod: payoutInfo.account?.payout_method || 'PIX',
    pixKey: payoutInfo.account?.pix_key || '',
    bankName: payoutInfo.account?.bank_name || '',
    agency: payoutInfo.account?.agency || '',
    accountNumber: payoutInfo.account?.account_number || '',
    accountType: payoutInfo.account?.account_type || 'CORRENTE',
    holderName: payoutInfo.account?.holder_name || '',
    document: payoutInfo.account?.document || ''
  }));
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', method: 'PIX' });
  const [message, setMessage] = useState('');
  const balance = payoutInfo.balance || { available_amount: 0, pending_fee_amount: 0 };

  useEffect(() => {
    setAccountForm({
      payoutMethod: payoutInfo.account?.payout_method || 'PIX',
      pixKey: payoutInfo.account?.pix_key || '',
      bankName: payoutInfo.account?.bank_name || '',
      agency: payoutInfo.account?.agency || '',
      accountNumber: payoutInfo.account?.account_number || '',
      accountType: payoutInfo.account?.account_type || 'CORRENTE',
      holderName: payoutInfo.account?.holder_name || '',
      document: payoutInfo.account?.document || ''
    });
  }, [payoutInfo.account]);

  function updateAccount(field, value) {
    setAccountForm((current) => ({ ...current, [field]: value }));
  }

  async function saveAccount(event) {
    event.preventDefault();
    setMessage('');

    try {
      const result = await api('/payouts/account', {
        method: 'PATCH',
        body: JSON.stringify(accountForm)
      });
      setMessage(result.message);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function withdraw(event) {
    event.preventDefault();
    setMessage('');

    try {
      const result = await api('/payouts/withdraw', {
        method: 'POST',
        body: JSON.stringify(withdrawForm)
      });
      setMessage(result.message);
      setWithdrawForm({ amount: '', method: withdrawForm.method });
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') || message.includes('salvos') ? 'notice' : 'error'}>{message}</div>}

      <section className="finance-grid">
        <article className="finance-hero provider-finance-hero">
          <span className="eyebrow"><Banknote size={16} /> Saldo do prestador</span>
          <h3>{currency.format(balance.available_amount || 0)}</h3>
          <p>Valor disponível para saque após pagamentos feitos pelo sistema e compensação de taxas pendentes.</p>
          <div className="finance-split">
            <div>
              <span>Taxa pendente</span>
              <strong>{currency.format(balance.pending_fee_amount || 0)}</strong>
            </div>
            <div>
              <span>Saques solicitados</span>
              <strong>{payoutInfo.withdrawals?.length || 0}</strong>
            </div>
          </div>
        </article>

        <form className="panel" onSubmit={withdraw}>
          <div className="panel-title">
            <h3>Solicitar saque</h3>
            <WalletCards size={18} />
          </div>
          <div className="form-grid">
            <label>
              Valor
              <input type="number" min="1" step="0.01" value={withdrawForm.amount} onChange={(event) => setWithdrawForm((current) => ({ ...current, amount: event.target.value }))} />
            </label>
            <label>
              Método
              <select value={withdrawForm.method} onChange={(event) => setWithdrawForm((current) => ({ ...current, method: event.target.value }))}>
                <option value="PIX">PIX</option>
                <option value="BOLETO">Boleto</option>
                <option value="CONTA_BANCARIA">Conta bancária</option>
              </select>
            </label>
          </div>
          <div className="form-note">
            <strong>Regra do dinheiro</strong>
            <span>Quando o cliente paga em dinheiro, a plataforma desconta a taxa do saldo disponível. Se não houver saldo, a taxa fica pendente para o próximo repasse.</span>
          </div>
          <button className="primary" type="submit">Solicitar retirada</button>
        </form>
      </section>

      <section className="split">
        <form className="panel" onSubmit={saveAccount}>
          <div className="panel-title">
            <h3>Conta para recebimento</h3>
            <Save size={18} />
          </div>
          <label>
            Tipo de saque
            <select value={accountForm.payoutMethod} onChange={(event) => updateAccount('payoutMethod', event.target.value)}>
              <option value="PIX">PIX</option>
                <option value="BOLETO">Boleto</option>
              <option value="CONTA_BANCARIA">Conta bancária</option>
            </select>
          </label>
          {accountForm.payoutMethod === 'PIX' ? (
            <label>
              Chave PIX
              <input value={accountForm.pixKey} onChange={(event) => updateAccount('pixKey', event.target.value)} />
            </label>
          ) : (
            <>
              <label>
                Banco
                <input value={accountForm.bankName} onChange={(event) => updateAccount('bankName', event.target.value)} />
              </label>
              <div className="form-grid">
                <label>
                  Agencia
                  <input value={accountForm.agency} onChange={(event) => updateAccount('agency', event.target.value)} />
                </label>
                <label>
                  Conta
                  <input value={accountForm.accountNumber} onChange={(event) => updateAccount('accountNumber', event.target.value)} />
                </label>
              </div>
              <label>
                Tipo de conta
                <select value={accountForm.accountType} onChange={(event) => updateAccount('accountType', event.target.value)}>
                  <option value="CORRENTE">Corrente</option>
                  <option value="POUPANCA">Poupanca</option>
                </select>
              </label>
            </>
          )}
          <div className="form-grid">
            <label>
              Titular
              <input value={accountForm.holderName} onChange={(event) => updateAccount('holderName', event.target.value)} />
            </label>
            <label>
              CPF/CNPJ
              <input value={accountForm.document} onChange={(event) => updateAccount('document', event.target.value)} />
            </label>
          </div>
          <button className="primary" type="submit">Salvar conta</button>
        </form>

        <section className="panel">
          <div className="panel-title">
            <h3>Histórico de saques</h3>
            <ReceiptText size={18} />
          </div>
          <div className="stack">
            {payoutInfo.withdrawals?.length ? (
              payoutInfo.withdrawals.map((withdrawal) => (
                <div className="list-item" key={withdrawal.id}>
                  <div>
                    <strong>{currency.format(withdrawal.amount || 0)}</strong>
                    <span>{formatPaymentMethod(withdrawal.method)} - {formatCell('created_at', withdrawal.created_at)}</span>
                  </div>
                  <StatusBadge value={withdrawal.status} />
                </div>
              ))
            ) : (
              <div className="empty compact">Nenhum saque solicitado.</div>
            )}
          </div>
        </section>
      </section>
    </>
  );
}

function ProviderReviewsDashboard({ reviews }) {
  const average = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length
    : 0;

  return (
    <>
      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><Star size={21} /></span>
          <span>Média geral</span>
          <strong>{average ? average.toFixed(1) : '-'}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><ClipboardList size={21} /></span>
          <span>Avaliações recebidas</span>
          <strong>{reviews.length}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><ShieldCheck size={21} /></span>
          <span>Notas 4 ou 5</span>
          <strong>{reviews.filter((review) => Number(review.rating) >= 4).length}</strong>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Comentarios recentes</h2>
            <p>Use o feedback dos clientes para melhorar atendimento, pontualidade e descrição dos serviços.</p>
          </div>
        </div>

        <div className="review-grid">
          {reviews.length === 0 ? (
            <div className="empty">Nenhuma avaliação recebida ainda.</div>
          ) : (
            reviews.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-head">
                  <span className="rating-pill"><Star size={15} /> {review.rating}/5</span>
                  <small>{formatCell('created_at', review.created_at)}</small>
                </div>
                <h3>{review.service_title}</h3>
                <p>{review.comment || 'Cliente não deixou comentario.'}</p>
                <span>{review.client_name}</span>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}

function AdminDashboard({ view, onNavigate }) {
  const [overview, setOverview] = useState(null);
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [planBilling, setPlanBilling] = useState([]);
  const [planSummary, setPlanSummary] = useState({ plans: [], totals: { active_subscriptions: 0, monthly_recurring_revenue: 0, active_plans: 0 } });
  const [message, setMessage] = useState('');

  async function load() {
    const [overviewData, requestRows, transactionRows, withdrawalRows, planRows, billingRows, userRows, categoryRows] = await Promise.all([
      api('/admin/overview'),
      api('/admin/requests'),
      api('/admin/transactions'),
      api('/admin/withdrawals'),
      api('/plans/admin/summary'),
      api('/admin/plan-billing'),
      api('/admin/users'),
      api('/categories')
    ]);
    setOverview(overviewData);
    setRequests(uniqueById(requestRows));
    setTransactions(transactionRows);
    setWithdrawals(withdrawalRows);
    setPlanSummary(planRows);
    setPlanBilling(billingRows);
    setUsers(userRows);
    setCategories(categoryRows);
  }

  useEffect(() => {
    load().catch((error) => setMessage(error.message));
  }, []);

  async function confirmPayment(id) {
    setMessage('');

    try {
      const result = await api(`/requests/${id}/pay`, { method: 'PATCH' });
      setMessage(result.message || 'Pagamento confirmado.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateUserStatus(id, status) {
    setMessage('');

    try {
      await api(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage('Status do usuário atualizado.');
      await load();
    } catch (error) {
      setMessage(error.message);
      throw error;
    }
  }

  async function updateProviderVerification(id, isVerified) {
    setMessage('');

    try {
      await api(`/admin/providers/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({ isVerified })
      });
      setMessage('Verificação do prestador atualizada.');
      await load();
    } catch (error) {
      setMessage(error.message);
      throw error;
    }
  }

  async function updateWithdrawalStatus(id, status) {
    setMessage('');

    try {
      await api(`/admin/withdrawals/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage('Saque atualizado.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updatePlanBillingStatus(id, status) {
    setMessage('');

    try {
      await api(`/admin/plan-billing/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage('Boleto de plano atualizado.');
      await load();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const metrics = useMemo(() => {
    if (!overview) return [];
    return [
      { label: 'Clientes', value: overview.users.clients || 0, icon: UsersRound },
      { label: 'Prestadores', value: overview.users.providers || 0, icon: BriefcaseBusiness },
      { label: 'Volume bruto', value: currency.format(overview.requests.gross_volume || 0), icon: Banknote },
      { label: 'Receita plataforma', value: currency.format(overview.requests.platform_revenue || 0), icon: CheckCircle2 },
      { label: 'Receita mensal planos', value: currency.format(planSummary.totals.monthly_recurring_revenue || 0), icon: ShieldCheck },
      { label: 'Avaliação média', value: overview.quality?.average_rating ? Number(overview.quality.average_rating).toFixed(1) : '-', icon: Star },
      { label: 'Pagamentos pendentes', value: overview.payments.pending || 0, icon: CreditCard },
      { label: 'Saques em aberto', value: withdrawals.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status)).length, icon: Banknote }
    ];
  }, [overview, planSummary, withdrawals]);
  const financeTotals = useMemo(() => {
    const gross = requests.reduce((total, request) => total + Number(request.total_amount || 0), 0);
    const platform = requests.reduce((total, request) => total + Number(request.platform_fee || 0), 0);
    const payable = requests.reduce((total, request) => total + Number(request.provider_amount || 0), 0);
    const paid = requests
      .filter((request) => request.payment_status === 'PAGO')
      .reduce((total, request) => total + Number(request.total_amount || 0), 0);
    const pending = requests
      .filter((request) => request.payment_status !== 'PAGO')
      .reduce((total, request) => total + Number(request.total_amount || 0), 0);

    return {
      gross,
      platform,
      payable,
      paid,
      pending,
      paidCount: requests.filter((request) => request.payment_status === 'PAGO').length,
      pendingCount: requests.filter((request) => request.payment_status !== 'PAGO').length
    };
  }, [requests]);
  const headers = {
    overview: {
      eyebrow: 'Administração',
      title: 'Visão geral do sistema',
      description: 'Acompanhe usuários, demanda, pagamentos pendentes e desempenho financeiro.',
      icon: LayoutDashboard
    },
    alerts: {
      eyebrow: 'Alertas da plataforma',
      title: 'Centro de prioridades',
      description: 'Concentre riscos operacionais, financeiros e cadastrais em uma fila unica de ação.',
      icon: Bell
    },
    support: {
      eyebrow: 'Suporte',
      title: 'Chamados da plataforma',
      description: 'Acompanhe demandas de clientes e prestadores, responda e organize prioridades.',
      icon: MessageSquareText
    },
    simulator: {
      eyebrow: 'Simulador gerencial',
      title: 'Projete crescimento e receita',
      description: 'Estime MRR, volume bruto e impacto comercial antes de ajustar campanhas e planos.',
      icon: Sparkles
    },
    reports: {
      eyebrow: 'Relatórios',
      title: 'Exporte dados gerenciais',
      description: 'Baixe bases operacionais em CSV e acompanhe os principais volumes administrativos.',
      icon: Download
    },
    audit: {
      eyebrow: 'Auditoria operacional',
      title: 'Verifique riscos e inconsistencias',
      description: 'Encontre atendimentos parados, pagamentos pendentes, usuários incompletos e alertas de controle.',
      icon: ShieldCheck
    },
    finance: {
      eyebrow: 'Financeiro',
      title: 'Pagamentos, taxas e repasses',
      description: 'Controle entradas, taxa da plataforma e valores a repassar aos prestadores.',
      icon: WalletCards
    },
    withdrawals: {
      eyebrow: 'Saques',
      title: 'Aprovação e acompanhamento de saques',
      description: 'Valide contas de recebimento, acompanhe valores solicitados e finalize repasses aos prestadores.',
      icon: Banknote
    },
    operations: {
      eyebrow: 'Operação',
      title: 'Solicitações da plataforma',
      description: 'Monitore contratações, clientes, prestadores e status operacional dos serviços.',
      icon: ClipboardList
    },
    users: {
      eyebrow: 'Usuários e prestadores',
      title: 'Controle de acesso e verificação',
      description: 'Gerencie clientes, prestadores, bloqueios, verificação profissional e indicadores por usuário.',
      icon: UsersRound
    },
    boletos: {
      eyebrow: 'Boletos',
      title: 'Cobranças por boleto',
      description: 'Concilie boletos de serviços e assinaturas, confirmando ou cancelando pendências.',
      icon: ReceiptText
    },
    categories: {
      eyebrow: 'Catálogo',
      title: 'Categorias de serviços',
      description: 'Organize o catálogo para facilitar busca, cadastro e operação comercial.',
      icon: Tags
    },
    plans: {
      eyebrow: 'Planos comerciais',
      title: 'Planos, assinaturas e receita recorrente',
      description: 'Gerencie os planos do marketplace, acompanhe assinantes ativos e receita mensal prevista.',
      icon: ShieldCheck
    }
  };
  const header = headers[view] || headers.overview;
  const HeaderIcon = header.icon;

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow"><HeaderIcon size={16} /> {header.eyebrow}</span>
          <h2>{header.title}</h2>
          <p>{header.description}</p>
        </div>
      </header>

      <MessageBanner message={message} />

      <MetricGrid metrics={metrics} />

      {view === 'overview' && (
        <section className="section active-section">
          <AdminOverviewInsights overview={overview} requests={requests} withdrawals={withdrawals} planSummary={planSummary} />
          <AdminAttentionCenter
            requests={requests}
            users={users}
            withdrawals={withdrawals}
            planBilling={planBilling}
            onNavigate={onNavigate}
          />
          <DataTable rows={requests.slice(0, 6)} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'total_amount']} />
        </section>
      )}

      {view === 'alerts' && (
        <SystemAlertsDashboard
          role="ADMIN"
          requests={requests}
          users={users}
          withdrawals={withdrawals}
          planBilling={planBilling}
          onNavigate={onNavigate}
        />
      )}

      {view === 'support' && (
        <SupportDashboard admin />
      )}

      {view === 'simulator' && (
        <AdminGrowthSimulator overview={overview} planSummary={planSummary} />
      )}

      {view === 'reports' && (
        <AdminReportsDashboard
          users={users}
          requests={requests}
          transactions={transactions}
          withdrawals={withdrawals}
          planBilling={planBilling}
          planSummary={planSummary}
        />
      )}

      {view === 'audit' && (
        <AdminAuditDashboard
          users={users}
          requests={requests}
          withdrawals={withdrawals}
          planBilling={planBilling}
          onNavigate={onNavigate}
        />
      )}

      {view === 'finance' && (
        <FinanceDashboard
          requests={requests}
          transactions={transactions}
          totals={financeTotals}
          onConfirmPayment={confirmPayment}
        />
      )}

      {view === 'boletos' && (
        <BoletoDashboard
          requests={requests}
          billings={planBilling}
          admin
          onConfirmPayment={confirmPayment}
          onBillingStatusChange={updatePlanBillingStatus}
        />
      )}

      {view === 'withdrawals' && (
        <AdminWithdrawalsDashboard withdrawals={withdrawals} onStatusChange={updateWithdrawalStatus} />
      )}

      {view === 'operations' && (
        <section className="section active-section">
          <DataTable rows={requests} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'total_amount']} />
        </section>
      )}

      {view === 'plans' && (
        <AdminPlansDashboard planSummary={planSummary} onChanged={load} />
      )}

      {view === 'users' && (
        <AdminUsersDashboard
          users={users}
          onStatusChange={updateUserStatus}
          onVerificationChange={updateProviderVerification}
        />
      )}

      {view === 'categories' && (
        <AdminCategoriesDashboard categories={categories} onChanged={load} />
      )}
    </>
  );
}

function AdminWithdrawalsDashboard({ withdrawals, onStatusChange }) {
  const totals = {
    processing: withdrawals
      .filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status))
      .reduce((total, item) => total + Number(item.amount || 0), 0),
    paid: withdrawals
      .filter((item) => item.status === 'PAGO')
      .reduce((total, item) => total + Number(item.amount || 0), 0),
    refused: withdrawals.filter((item) => item.status === 'RECUSADO').length
  };

  return (
    <>
      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><Clock3 size={21} /></span>
          <span>Em processamento</span>
          <strong>{currency.format(totals.processing)}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><CheckCircle2 size={21} /></span>
          <span>Já pagos</span>
          <strong>{currency.format(totals.paid)}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><XCircle size={21} /></span>
          <span>Recusados</span>
          <strong>{totals.refused}</strong>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Solicitações de saque</h2>
            <p>Confira o método cadastrado antes de finalizar o repasse ao prestador.</p>
          </div>
        </div>

        <div className="withdrawal-grid">
          {withdrawals.length === 0 ? (
            <div className="empty">Nenhum saque solicitado.</div>
          ) : (
            withdrawals.map((withdrawal) => (
              <article className="withdrawal-card" key={withdrawal.id}>
                <div className="user-card-head">
                  <div>
                    <strong>{withdrawal.provider_name}</strong>
                    <span>{withdrawal.provider_email}</span>
                  </div>
                  <StatusBadge value={withdrawal.status} />
                </div>

                <div className="user-card-stats">
                  <div>
                    <span>Valor</span>
                    <strong>{currency.format(withdrawal.amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Método</span>
                    <strong>{formatPayoutMethod(withdrawal.method)}</strong>
                  </div>
                  <div>
                    <span>Solicitado</span>
                    <strong>{formatCell('created_at', withdrawal.created_at)}</strong>
                  </div>
                </div>

                <div className="provider-control-strip">
                  {withdrawal.method === 'PIX' ? (
                    <span>PIX: <strong>{withdrawal.pix_key || 'Não informado'}</strong></span>
                  ) : (
                    <>
                      <span>Banco: <strong>{withdrawal.bank_name || '-'}</strong></span>
                      <span>Agencia: <strong>{withdrawal.agency || '-'}</strong></span>
                      <span>Conta: <strong>{withdrawal.account_number || '-'}</strong></span>
                    </>
                  )}
                  <span>Titular: <strong>{withdrawal.holder_name || '-'}</strong></span>
                  <span>Documento: <strong>{withdrawal.document || '-'}</strong></span>
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    disabled={withdrawal.status === 'PAGO' || withdrawal.status === 'RECUSADO'}
                    onClick={() => onStatusChange(withdrawal.id, 'PROCESSANDO')}
                  >
                    Processando
                  </button>
                  <button
                    className="primary"
                    type="button"
                    disabled={withdrawal.status === 'PAGO' || withdrawal.status === 'RECUSADO'}
                    onClick={() => onStatusChange(withdrawal.id, 'PAGO')}
                  >
                    Marcar pago
                  </button>
                  <button
                    type="button"
                    disabled={withdrawal.status === 'PAGO' || withdrawal.status === 'RECUSADO'}
                    onClick={() => onStatusChange(withdrawal.id, 'RECUSADO')}
                  >
                    Recusar
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}

function AdminUsersDashboard({ users, onStatusChange, onVerificationChange }) {
  const [filter, setFilter] = useState('TODOS');
  const [message, setMessage] = useState('');
  const filteredUsers = users.filter((user) => filter === 'TODOS' || user.role === filter);
  const totals = {
    active: users.filter((user) => user.status === 'ATIVO').length,
    blocked: users.filter((user) => user.status === 'BLOQUEADO').length,
    verified: users.filter((user) => user.role === 'PRESTADOR' && Boolean(user.is_verified)).length,
    providers: users.filter((user) => user.role === 'PRESTADOR').length
  };

  async function changeStatus(user) {
    setMessage('');

    try {
      await onStatusChange(user.id, user.status === 'ATIVO' ? 'BLOQUEADO' : 'ATIVO');
      setMessage('Status do usuário atualizado.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function changeVerification(user) {
    setMessage('');

    try {
      await onVerificationChange(user.id, !Boolean(user.is_verified));
      setMessage('Verificação do prestador atualizada.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      {message && <div className={message.includes('atualizada') ? 'notice' : 'error'}>{message}</div>}

      <section className="metrics">
        <article className="metric">
          <span className="metric-icon"><UsersRound size={21} /></span>
          <span>Usuários ativos</span>
          <strong>{totals.active}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><ShieldCheck size={21} /></span>
          <span>Prestadores verificados</span>
          <strong>{totals.verified} de {totals.providers}</strong>
        </article>
        <article className="metric">
          <span className="metric-icon"><Clock3 size={21} /></span>
          <span>Contas bloqueadas</span>
          <strong>{totals.blocked}</strong>
        </article>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Diretorio de usuários</h2>
            <p>Análise perfil, status, plano, volume e a situação comercial de cada conta.</p>
          </div>
          <div className="segmented inline-segmented">
            {['TODOS', 'CLIENTE', 'PRESTADOR', 'ADMIN'].map((role) => (
              <button
                className={filter === role ? 'active' : ''}
                type="button"
                key={role}
                onClick={() => setFilter(role)}
              >
                {role === 'TODOS' ? 'Todos' : roles[role]}
              </button>
            ))}
          </div>
        </div>

        <div className="user-management-grid">
          {filteredUsers.length === 0 ? (
            <div className="empty">Nenhum usuário encontrado.</div>
          ) : (
            filteredUsers.map((user) => (
              <article className="user-management-card" key={user.id}>
                <div className="user-card-head">
                  <div>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <StatusBadge value={user.status} />
                </div>

                <div className="user-card-meta">
                  <span>{roles[user.role]}</span>
                  <span>{user.city || '-'}{user.state ? `, ${user.state}` : ''}</span>
                  <span>{user.phone || 'Sem telefone'}</span>
                </div>

                <div className="user-card-stats">
                  <div>
                    <span>Solicitações</span>
                    <strong>{user.requests_count || 0}</strong>
                  </div>
                  <div>
                    <span>Volume</span>
                    <strong>{currency.format(user.gross_volume || 0)}</strong>
                  </div>
                  <div>
                    <span>Serviços</span>
                    <strong>{user.services_count || 0}</strong>
                  </div>
                </div>

                {user.role === 'PRESTADOR' && (
                  <div className="provider-control-strip">
                    <span>Plano: <strong>{user.plan_name || 'Sem plano'}</strong></span>
                    <span>Taxa: <strong>{user.commission_rate ? `${Number(user.commission_rate).toFixed(1)}%` : '-'}</strong></span>
                    <span>Verificação: <strong>{user.is_verified ? 'Aprovado' : 'Pendente'}</strong></span>
                  </div>
                )}

                <div className="card-actions">
                  <button type="button" onClick={() => changeStatus(user)}>
                    {user.status === 'ATIVO' ? 'Bloquear' : 'Desbloquear'}
                  </button>
                  {user.role === 'PRESTADOR' && (
                    <button type="button" onClick={() => changeVerification(user)}>
                      {user.is_verified ? 'Remover verificação' : 'Verificar prestador'}
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}

function AdminCategoriesDashboard({ categories, onChanged }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');

  function startEdit(category) {
    setEditing(category.id);
    setForm({ name: category.name, description: category.description || '' });
  }

  function reset() {
    setEditing(null);
    setForm({ name: '', description: '' });
  }

  async function submit(event) {
    event.preventDefault();
    setMessage('');

    try {
      const result = await api(editing ? `/categories/${editing}` : '/categories', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      reset();
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="split">
      <form className="panel" onSubmit={submit}>
        <div className="panel-title">
          <h3>{editing ? 'Editar categoria' : 'Nova categoria'}</h3>
          <Tags size={18} />
        </div>
        {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}
        <label>
          Nome
          <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
        </label>
        <label>
          Descrição
          <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
        </label>
        <div className="modal-actions">
          {editing && <button type="button" onClick={reset}>Cancelar edicao</button>}
          <button className="primary" type="submit">{editing ? 'Salvar categoria' : 'Criar categoria'}</button>
        </div>
      </form>

      <section className="panel">
        <div className="panel-title">
          <h3>Categorias cadastradas</h3>
          <span className="rating-pill">{categories.length}</span>
        </div>
        <div className="stack">
          {categories.map((category) => (
            <div className="list-item service-management-row" key={category.id}>
              <div>
                <strong>{category.name}</strong>
                <span>{category.description || 'Sem descrição'}</span>
              </div>
              <button type="button" onClick={() => startEdit(category)}>Editar</button>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}

function AdminPlansDashboard({ planSummary, onChanged }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    targetRole: 'PRESTADOR',
    monthlyPrice: '',
    commissionRate: '',
    lateFeeRate: '2',
    billingDueDays: '3',
    maxServices: '',
    maxRequestsPerMonth: '',
    supportLevel: ''
  });
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const totals = planSummary.totals || {};

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetPlanForm(targetRole = form.targetRole) {
    setEditingPlanId(null);
    setForm({
      name: '',
      description: '',
      targetRole,
      monthlyPrice: '',
      commissionRate: '',
      lateFeeRate: '2',
      billingDueDays: '3',
      maxServices: '',
      maxRequestsPerMonth: '',
      supportLevel: ''
    });
  }

  function startEditPlan(plan) {
    setEditingPlanId(plan.id);
    setForm({
      name: plan.name || '',
      description: plan.description || '',
      targetRole: plan.target_role || 'PRESTADOR',
      monthlyPrice: plan.monthly_price ?? '',
      commissionRate: plan.commission_rate ?? '',
      lateFeeRate: plan.late_fee_rate ?? '0',
      billingDueDays: plan.billing_due_days ?? '3',
      maxServices: plan.max_services ?? '',
      maxRequestsPerMonth: plan.max_requests_per_month ?? '',
      supportLevel: plan.support_level || ''
    });
  }

  async function createPlan(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const result = await api(editingPlanId ? `/plans/${editingPlanId}` : '/plans', {
        method: editingPlanId ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      resetPlanForm(form.targetRole);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePlan(plan) {
    setMessage('');

    try {
      const result = await api(`/plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !plan.is_active })
      });
      setMessage(result.message);
      await onChanged();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <>
      {message && <div className={message.includes('sucesso') ? 'notice' : 'error'}>{message}</div>}

      <section className="finance-grid">
        <article className="finance-hero plans-hero">
          <span className="eyebrow"><ShieldCheck size={16} /> Receita de planos</span>
          <h3>{currency.format(totals.monthly_recurring_revenue || 0)}</h3>
          <p>Receita mensal prevista considerando apenas assinaturas ativas dos prestadores.</p>
          <div className="finance-split">
            <div>
              <span>Assinaturas ativas</span>
              <strong>{totals.active_subscriptions || 0}</strong>
            </div>
            <div>
              <span>Planos ativos</span>
              <strong>{totals.active_plans || 0}</strong>
            </div>
          </div>
          <div className="finance-split">
            <div>
              <span>Planos prestador</span>
              <strong>{totals.provider_plans || 0}</strong>
            </div>
            <div>
              <span>Planos cliente</span>
              <strong>{totals.client_plans || 0}</strong>
            </div>
          </div>
        </article>

        <form className="panel plan-form" onSubmit={createPlan}>
          <div className="panel-title">
            <h3>{editingPlanId ? 'Editar plano' : 'Novo plano'}</h3>
            <Plus size={18} />
          </div>
          <div className="form-grid">
            <label>
              Nome
              <input value={form.name} onChange={(event) => update('name', event.target.value)} />
            </label>
            <label>
              Público
              <select value={form.targetRole} onChange={(event) => update('targetRole', event.target.value)}>
                <option value="PRESTADOR">Prestador</option>
                <option value="CLIENTE">Cliente</option>
              </select>
            </label>
          </div>
          <label>
            Mensalidade
            <input type="number" min="0" step="0.01" value={form.monthlyPrice} onChange={(event) => update('monthlyPrice', event.target.value)} />
          </label>
          <label>
            Descrição
            <input value={form.description} onChange={(event) => update('description', event.target.value)} />
          </label>
          <div className="form-grid">
            <label>
              Taxa prestador %
              <input type="number" min="0" max="100" step="0.01" value={form.commissionRate} onChange={(event) => update('commissionRate', event.target.value)} disabled={form.targetRole === 'CLIENTE'} />
            </label>
            <label>
              Limite serviços
              <input type="number" min="1" value={form.maxServices} onChange={(event) => update('maxServices', event.target.value)} placeholder="Ilimitado" disabled={form.targetRole === 'CLIENTE'} />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Multa por vencimento %
              <input type="number" min="0" max="100" step="0.01" value={form.lateFeeRate} onChange={(event) => update('lateFeeRate', event.target.value)} />
            </label>
            <label>
              Vencimento boleto
              <input type="number" min="1" max="90" step="1" value={form.billingDueDays} onChange={(event) => update('billingDueDays', event.target.value)} />
            </label>
          </div>
          <div className="form-note">
            <strong>Regra dos boletos do plano</strong>
            <span>Novos boletos vencem em {form.billingDueDays || 3} dias e mostram multa de {formatLateFee(form.lateFeeRate)} após o vencimento.</span>
          </div>
          <label>
            Limite solicitações mensais
            <input type="number" min="1" value={form.maxRequestsPerMonth} onChange={(event) => update('maxRequestsPerMonth', event.target.value)} placeholder="Ilimitado" disabled={form.targetRole === 'PRESTADOR'} />
          </label>
          <label>
            Nivel de suporte
            <input value={form.supportLevel} onChange={(event) => update('supportLevel', event.target.value)} />
          </label>
          <div className="modal-actions">
            {editingPlanId && <button type="button" onClick={() => resetPlanForm()}>Cancelar edicao</button>}
            <button className="primary" type="submit" disabled={saving}>
              {saving ? 'Salvando...' : editingPlanId ? 'Salvar plano' : 'Criar plano'}
            </button>
          </div>
        </form>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Carteira de planos</h2>
            <p>Controle comercial para prestadores, incluindo mensalidade, comissao, limite e adesao.</p>
          </div>
        </div>

        <div className="plans-grid admin-plans-grid">
          {planSummary.plans.map((plan) => (
            <article className={`plan-card ${plan.is_active ? '' : 'muted'}`} key={plan.id}>
              <div className="plan-card-head">
                <span>{plan.target_role === 'CLIENTE' ? 'Cliente' : 'Prestador'} - {plan.active_subscriptions} assinantes</span>
                <StatusBadge value={plan.is_active ? 'ATIVO' : 'PAUSADO'} />
              </div>
              <h3>{plan.name}</h3>
              <p>{plan.description}</p>
              <div className="plan-price">
                <strong>{currency.format(plan.monthly_price)}</strong>
                <span>/ mes</span>
              </div>
              <div className="plan-features">
                <span><Banknote size={16} /> {Number(plan.commission_rate).toFixed(1)}% por serviço</span>
                <span><ReceiptText size={16} /> Vence em {plan.billing_due_days || 3} dias</span>
                <span><Clock3 size={16} /> Multa {formatLateFee(plan.late_fee_rate)}</span>
                <span><BriefcaseBusiness size={16} /> {formatPlanLimit(plan.max_services)}</span>
                <span><ClipboardList size={16} /> {formatRequestLimit(plan.max_requests_per_month)}</span>
                <span><ReceiptText size={16} /> {currency.format(plan.monthly_recurring_revenue || 0)} mensais</span>
                <span><ShieldCheck size={16} /> {plan.support_level}</span>
              </div>
              <div className="card-actions">
                <button type="button" onClick={() => startEditPlan(plan)}>
                  <Pencil size={16} /> Editar
                </button>
                <button type="button" onClick={() => togglePlan(plan)}>
                  {plan.is_active ? 'Pausar plano' : 'Ativar plano'}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function FinanceDashboard({ requests, transactions, totals, onConfirmPayment }) {
  const statusRows = [
    { label: 'Pagamentos confirmados', value: totals.paidCount, amount: totals.paid, icon: CheckCircle2 },
    { label: 'Aguardando confirmação', value: totals.pendingCount, amount: totals.pending, icon: Clock3 },
    { label: 'Receita da plataforma', value: 'taxas variaveis', amount: totals.platform, icon: Banknote },
    { label: 'Repasse a prestadores', value: requests.length, amount: totals.payable, icon: WalletCards }
  ];

  return (
    <>
      <section className="finance-grid">
        <article className="finance-hero">
          <span className="eyebrow"><ReceiptText size={16} /> Resumo financeiro</span>
          <h3>{currency.format(totals.gross)}</h3>
          <p>Volume bruto registrado nas solicitações da plataforma.</p>
          <div className="finance-split">
            <div>
              <span>Pago</span>
              <strong>{currency.format(totals.paid)}</strong>
            </div>
            <div>
              <span>Pendente</span>
              <strong>{currency.format(totals.pending)}</strong>
            </div>
          </div>
        </article>

        <section className="finance-status">
          {statusRows.map((item) => {
            const Icon = item.icon;
            return (
              <article className="finance-status-item" key={item.label}>
                <span className="metric-icon"><Icon size={20} /></span>
                <div>
                  <span>{item.label}</span>
                  <strong>{currency.format(item.amount)}</strong>
                  <small>{item.value}</small>
                </div>
              </article>
            );
          })}
        </section>
      </section>

      <section className="section active-section">
        <div className="section-heading">
          <div>
            <h2>Conciliação de pagamentos</h2>
            <p>Confira o valor pago pelo cliente, a taxa da plataforma e o repasse do prestador.</p>
          </div>
        </div>

        <div className="finance-table">
          {requests.length === 0 ? (
            <div className="empty">Nenhum pagamento encontrado.</div>
          ) : (
            requests.map((request) => (
              <article className="finance-row" key={request.id}>
                <div className="finance-row-main">
                  <strong>{request.service_title}</strong>
                  <span>{request.client_name} para {request.provider_name}</span>
                </div>
                <div className="finance-values">
                  <div>
                    <span>Cliente</span>
                    <strong>{currency.format(request.total_amount || 0)}</strong>
                  </div>
                  <div>
                    <span>Taxa</span>
                    <strong>{currency.format(request.platform_fee || 0)}</strong>
                  </div>
                  <div>
                    <span>Repasse</span>
                    <strong>{currency.format(request.provider_amount || 0)}</strong>
                  </div>
                </div>
                <div className="finance-actions">
                  <StatusBadge value={request.payment_status || 'PENDENTE'} />
                  <small>{request.paid_at ? `Pago em ${formatCell('paid_at', request.paid_at)}` : formatPaymentMethod(request.payment_method || 'PIX')}</small>
                  {request.provider_fee_status && request.provider_fee_status !== 'NAO_APLICA' && (
                    <small>Taxa dinheiro: {formatFeeStatus(request.provider_fee_status)}</small>
                  )}
                  <button type="button" disabled={request.payment_status === 'PAGO'} onClick={() => onConfirmPayment(request.id)}>
                    {request.payment_status === 'PAGO' ? 'Confirmado' : 'Confirmar'}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Livro de transações</h2>
            <p>Lancamentos gerados automaticamente quando um pagamento e confirmado.</p>
          </div>
        </div>
        <DataTable rows={transactions} columns={['request_id', 'type', 'description', 'amount', 'created_at']} />
      </section>
    </>
  );
}

function AdminOverviewInsights({ overview, requests, withdrawals, planSummary }) {
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const openRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const overdueWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  const totalRequests = Number(overview?.requests?.total_requests || requests.length || 0);
  const completedRequests = Number(overview?.requests?.completed_requests || requests.filter((request) => request.status === 'CONCLUIDO').length);
  const completionRate = totalRequests > 0 ? Math.round((completedRequests / totalRequests) * 100) : 0;

  const insights = [
    {
      label: 'Operação em aberto',
      value: openRequests.length,
      detail: `${completionRate}% de conclusao geral`,
      tone: openRequests.length ? 'warning' : 'success'
    },
    {
      label: 'Pagamentos pendentes',
      value: pendingPayments.length,
      detail: currency.format(pendingPayments.reduce((total, request) => total + Number(request.total_amount || 0), 0)),
      tone: pendingPayments.length ? 'warning' : 'success'
    },
    {
      label: 'Saques aguardando',
      value: overdueWithdrawals.length,
      detail: currency.format(overdueWithdrawals.reduce((total, withdrawal) => total + Number(withdrawal.amount || 0), 0)),
      tone: overdueWithdrawals.length ? 'warning' : 'success'
    },
    {
      label: 'MRR de planos',
      value: currency.format(planSummary?.totals?.monthly_recurring_revenue || 0),
      detail: `${planSummary?.totals?.active_subscriptions || 0} assinaturas ativas`,
      tone: 'neutral'
    }
  ];

  return (
    <section className="insight-grid" aria-label="Resumo operacional">
      {insights.map((item) => (
        <article className={`insight-card insight-${item.tone}`} key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <small>{item.detail}</small>
        </article>
      ))}
    </section>
  );
}

function AdminAttentionCenter({ requests, users, withdrawals, planBilling, onNavigate }) {
  const pendingRequests = requests.filter((request) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const pendingWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  const blockedUsers = users.filter((user) => user.status === 'BLOQUEADO');
  const unverifiedProviders = users.filter((user) => user.role === 'PRESTADOR' && !user.is_verified);
  const overduePlanBillings = planBilling.filter((billing) => isBoletoOverdue({ ...billing, boletoStatus: billing.status }));
  const items = [
    {
      label: 'Operação',
      title: pendingRequests.length ? 'Atendimentos em andamento' : 'Fluxo operacional normal',
      detail: `${pendingRequests.length} solicitação(oes) abertas`,
      status: pendingRequests.length ? 'PENDENTE' : 'ATIVO',
      view: 'operations'
    },
    {
      label: 'Financeiro',
      title: pendingPayments.length ? 'Pagamentos esperando confirmação' : 'Pagamentos conciliados',
      detail: `${pendingPayments.length} pagamento(s) pendentes`,
      status: pendingPayments.length ? 'PENDENTE' : 'PAGO',
      view: 'finance'
    },
    {
      label: 'Boletos',
      title: overduePlanBillings.length ? 'Boletos de planos vencidos' : 'Sem boleto de plano vencido',
      detail: `${overduePlanBillings.length} vencido(s)`,
      status: overduePlanBillings.length ? 'VENCIDO' : 'ATIVO',
      view: 'boletos'
    },
    {
      label: 'Saques',
      title: pendingWithdrawals.length ? 'Saques aguardando análise' : 'Sem saque em aberto',
      detail: `${pendingWithdrawals.length} solicitação(oes)`,
      status: pendingWithdrawals.length ? 'PENDENTE' : 'PAGO',
      view: 'withdrawals'
    },
    {
      label: 'Usuários',
      title: blockedUsers.length ? 'Usuários bloqueados' : 'Usuários sem bloqueio ativo',
      detail: `${blockedUsers.length} bloqueado(s)`,
      status: blockedUsers.length ? 'BLOQUEADO' : 'ATIVO',
      view: 'users'
    },
    {
      label: 'Prestadores',
      title: unverifiedProviders.length ? 'Prestadores aguardando verificação' : 'Prestadores verificados',
      detail: `${unverifiedProviders.length} pendente(s)`,
      status: unverifiedProviders.length ? 'PENDENTE' : 'ATIVO',
      view: 'users'
    }
  ];

  return (
    <section className="section active-section admin-attention">
      <div className="section-heading compact-heading">
        <div>
          <h2>Centro de atenção</h2>
          <p>Fila executiva para decidir onde agir primeiro na plataforma.</p>
        </div>
      </div>
      <div className="attention-list">
        {items.map((item) => (
          <article key={item.label}>
            <StatusBadge value={item.status} />
            <div>
              <span>{item.label}</span>
              <strong>{item.title}</strong>
              <small>{item.detail}</small>
            </div>
            <button type="button" onClick={() => onNavigate(item.view)}>Abrir</button>
          </article>
        ))}
      </div>
    </section>
  );
}

function AdminGrowthSimulator({ overview, planSummary }) {
  const [projection, setProjection] = useState(() => readJsonStorage('adminGrowthProjection', {
    providers: '5',
    clients: '20',
    providerPlan: '79.90',
    clientPlan: '19.90',
    averageTicket: '180'
  }));
  const providerCount = Number(projection.providers || 0);
  const clientCount = Number(projection.clients || 0);
  const providerPlan = Number(projection.providerPlan || 0);
  const clientPlan = Number(projection.clientPlan || 0);
  const averageTicket = Number(projection.averageTicket || 0);
  const currentMrr = Number(planSummary?.totals?.monthly_recurring_revenue || 0);
  const currentGross = Number(overview?.requests?.gross_volume || 0);
  const extraMrr = providerCount * providerPlan + clientCount * clientPlan;
  const extraGross = providerCount * averageTicket * 4;

  function updateProjection(field, value) {
    setProjection((current) => {
      const next = { ...current, [field]: value };
      localStorage.setItem('adminGrowthProjection', JSON.stringify(next));
      return next;
    });
  }

  return (
    <section className="section active-section simulator-panel">
      <div className="section-heading compact-heading">
        <div>
          <h2>Simulador de crescimento</h2>
          <p>Projete impacto comercial a partir de novos assinantes e ticket médio dos serviços.</p>
        </div>
      </div>
      <div className="simulator-grid">
        <label>
          Novos prestadores
          <input type="number" min="0" value={projection.providers} onChange={(event) => updateProjection('providers', event.target.value)} />
        </label>
        <label>
          Novos clientes pagos
          <input type="number" min="0" value={projection.clients} onChange={(event) => updateProjection('clients', event.target.value)} />
        </label>
        <label>
          Plano médio prestador
          <input type="number" min="0" step="0.01" value={projection.providerPlan} onChange={(event) => updateProjection('providerPlan', event.target.value)} />
        </label>
        <label>
          Plano médio cliente
          <input type="number" min="0" step="0.01" value={projection.clientPlan} onChange={(event) => updateProjection('clientPlan', event.target.value)} />
        </label>
        <label>
          Ticket médio serviço
          <input type="number" min="0" step="0.01" value={projection.averageTicket} onChange={(event) => updateProjection('averageTicket', event.target.value)} />
        </label>
        <article className="simulator-result">
          <span>Projecao mensal</span>
          <strong>{currency.format(currentMrr + extraMrr)}</strong>
          <small>+{currency.format(extraMrr)} em MRR e +{currency.format(extraGross)} em volume bruto potencial.</small>
          <div className="finance-split">
            <div>
              <span>MRR atual</span>
              <strong>{currency.format(currentMrr)}</strong>
            </div>
            <div>
              <span>Volume atual</span>
              <strong>{currency.format(currentGross)}</strong>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function AdminReportsDashboard({ users, requests, transactions, withdrawals, planBilling, planSummary }) {
  const reportCards = [
    {
      title: 'Usuários',
      detail: `${users.length} contas cadastradas`,
      rows: users,
      columns: ['name', 'email', 'role', 'status', 'city', 'state', 'services_count', 'requests_count', 'gross_volume'],
      filename: 'relatorio-usuários.csv'
    },
    {
      title: 'Operação',
      detail: `${requests.length} solicitações`,
      rows: requests,
      columns: ['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'payment_method', 'total_amount', 'platform_fee', 'provider_amount'],
      filename: 'relatorio-operação.csv'
    },
    {
      title: 'Transações',
      detail: `${transactions.length} lancamentos financeiros`,
      rows: transactions,
      columns: ['request_id', 'type', 'description', 'amount', 'created_at'],
      filename: 'relatorio-transações.csv'
    },
    {
      title: 'Boletos de planos',
      detail: `${planBilling.length} cobranças de assinatura`,
      rows: planBilling,
      columns: ['plan_name', 'target_role', 'amount', 'late_fee_rate', 'status', 'due_date', 'paid_at'],
      filename: 'relatorio-boletos-planos.csv'
    },
    {
      title: 'Saques',
      detail: `${withdrawals.length} solicitações de saque`,
      rows: withdrawals,
      columns: ['provider_name', 'provider_email', 'amount', 'method', 'status', 'created_at', 'paid_at'],
      filename: 'relatorio-saques.csv'
    },
    {
      title: 'Planos',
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
            <p>Escolha uma base e exporte os dados visiveis em CSV para conferencia externa.</p>
          </div>
        </div>
        <div className="report-grid">
          {reportCards.map((report) => (
            <article className="report-card" key={report.title}>
              <span>{report.title}</span>
              <strong>{report.detail}</strong>
              <small>{report.columns.length} colunas padronizadas</small>
              <button type="button" onClick={() => exportCsv(report.filename, report.rows, report.columns)} disabled={!report.rows.length}>
                <Download size={16} /> Exportar CSV
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Resumo dos relatórios</h2>
            <p>Indicadores rápidos para conferir cobertura dos dados exportaveis.</p>
          </div>
        </div>
        <div className="insight-grid">
          <article className="insight-card insight-neutral"><span>Bases</span><strong>{reportCards.length}</strong><small>Relatórios disponíveis</small></article>
          <article className="insight-card insight-success"><span>Registros</span><strong>{reportCards.reduce((total, report) => total + report.rows.length, 0)}</strong><small>Total exportavel</small></article>
          <article className="insight-card insight-warning"><span>Pendências</span><strong>{requests.filter((request) => request.payment_status !== 'PAGO').length}</strong><small>Pagamentos não confirmados</small></article>
        </div>
      </section>
    </section>
  );
}

function AdminAuditDashboard({ users, requests, withdrawals, planBilling, onNavigate }) {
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
      detail: 'Usuários sem telefone, cidade ou estádo cadastrado.',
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
          <small>{checks.filter((check) => check.count > 0).length} area(s) com atenção e {blockedUsers.length} usuário(s) bloqueado(s).</small>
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
            <h2>Atendimentos que exigem revisao</h2>
            <p>Lista curta dos compromissos abertos que já passaram da data agendada.</p>
          </div>
          <button type="button" onClick={() => onNavigate('operations')}>Ver operação completa</button>
        </div>
        <DataTable rows={criticalRows} columns={['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'scheduled_at']} />
      </section>
    </section>
  );
}

function SystemAlertsDashboard({ role, requests = [], services = [], users = [], withdrawals = [], planBilling = [], planInfo = {}, payoutInfo = {}, onNavigate }) {
  const alerts = buildSystemAlerts({ role, requests, services, users, withdrawals, planBilling, planInfo, payoutInfo });
  const criticalCount = alerts.filter((alert) => alert.tone === 'danger').length;
  const warningCount = alerts.filter((alert) => alert.tone === 'warning').length;
  const okCount = alerts.filter((alert) => alert.tone === 'success').length;

  return (
    <section className="alerts-page">
      <section className="section active-section alerts-hero">
        <div>
          <span className="eyebrow"><Bell size={16} /> Central de alertas</span>
          <h2>{criticalCount ? `${criticalCount} prioridade(s) alta(s)` : warningCount ? `${warningCount} ponto(s) de atenção` : 'Tudo sob controle'}</h2>
          <p>Alertas calculados automaticamente a partir de pagamentos, agenda, boletos, planos e dados cadastrais.</p>
        </div>
        <div className="alerts-summary">
          <article><strong>{criticalCount}</strong><span>Criticos</span></article>
          <article><strong>{warningCount}</strong><span>Atenção</span></article>
          <article><strong>{okCount}</strong><span>OK</span></article>
        </div>
      </section>

      <section className="section active-section">
        <div className="section-heading compact-heading">
          <div>
            <h2>Fila de ações recomendadas</h2>
            <p>Abra a tela relacionada para resolver rapidamente cada item.</p>
          </div>
        </div>
        <div className="alerts-list">
          {alerts.map((alert) => (
            <article className={`alert-card alert-${alert.tone}`} key={alert.title}>
              <div>
                <StatusBadge value={alert.status} />
                <span>{alert.area}</span>
              </div>
              <strong>{alert.title}</strong>
              <p>{alert.detail}</p>
              <button type="button" onClick={() => onNavigate(alert.view)}>Resolver</button>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

function SupportDashboard({ admin = false }) {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [form, setForm] = useState({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
  const [reply, setReply] = useState('');
  const [message, setMessage] = useState('');
  const openTickets = tickets.filter((ticket) => ticket.status !== 'FECHADO');
  const highPriority = tickets.filter((ticket) => ticket.priority === 'ALTA' && ticket.status !== 'FECHADO');

  async function loadTickets() {
    const rows = await api('/support/tickets');
    setTickets(rows);
    if (selectedTicket) {
      const fresh = rows.find((ticket) => ticket.id === selectedTicket.id);
      setSelectedTicket(fresh || null);
    }
  }

  async function loadMessages(ticket) {
    setSelectedTicket(ticket);
    const rows = await api(`/support/tickets/${ticket.id}/messages`);
    setMessages(rows);
  }

  useEffect(() => {
    loadTickets().catch((error) => setMessage(error.message));
  }, []);

  async function createTicket(event) {
    event.preventDefault();
    setMessage('');
    try {
      const result = await api('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setMessage(result.message);
      setForm({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
      await loadTickets();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function sendReply(event) {
    event.preventDefault();
    if (!selectedTicket || !reply.trim()) return;
    setMessage('');
    try {
      const result = await api(`/support/tickets/${selectedTicket.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: reply })
      });
      setReply('');
      setMessage(result.message);
      await loadTickets();
      await loadMessages(selectedTicket);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateStatus(status) {
    if (!selectedTicket) return;
    setMessage('');
    try {
      const result = await api(`/support/tickets/${selectedTicket.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setMessage(result.message);
      await loadTickets();
      await loadMessages({ ...selectedTicket, status });
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="support-page">
      <MessageBanner message={message} />
      <div className="insight-grid">
        <article className="insight-card insight-neutral"><span>Chamados</span><strong>{tickets.length}</strong><small>Total registrado</small></article>
        <article className="insight-card insight-warning"><span>Em aberto</span><strong>{openTickets.length}</strong><small>Aguardando resolucao</small></article>
        <article className="insight-card insight-success"><span>Alta prioridade</span><strong>{highPriority.length}</strong><small>Demandas sensiveis</small></article>
      </div>

      <section className="support-layout">
        <form className="panel" onSubmit={createTicket}>
          <div className="panel-title">
            <h3>Novo chamado</h3>
            <MessageSquareText size={18} />
          </div>
          <label>
            Assunto
            <input required minLength="4" maxLength="160" value={form.subject} onChange={(event) => setForm((current) => ({ ...current, subject: event.target.value }))} />
          </label>
          <div className="form-grid">
            <label>
              Categoria
              <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
                <option value="PAGAMENTO">Pagamento</option>
                <option value="ATENDIMENTO">Atendimento</option>
                <option value="PLANO">Plano</option>
                <option value="CONTA">Conta</option>
                <option value="TECNICO">Técnico</option>
                <option value="OUTRO">Outro</option>
              </select>
            </label>
            <label>
              Prioridade
              <select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}>
                <option value="BAIXA">Baixa</option>
                <option value="MEDIA">Média</option>
                <option value="ALTA">Alta</option>
              </select>
            </label>
          </div>
          <label>
            Mensagem
            <textarea required minLength="4" maxLength="4000" value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} />
          </label>
          <button className="primary" type="submit">Abrir chamado</button>
        </form>

        <section className="section active-section">
          <div className="section-heading compact-heading">
            <div>
              <h2>{admin ? 'Todos os chamados' : 'Meus chamados'}</h2>
              <p>Selecione um chamado para acompanhar a conversa.</p>
            </div>
          </div>
          <div className="ticket-list">
            {tickets.map((ticket) => (
              <button className={selectedTicket?.id === ticket.id ? 'ticket-card active' : 'ticket-card'} type="button" key={ticket.id} onClick={() => loadMessages(ticket)}>
                <span>{ticket.category} - {ticket.priority}</span>
                <strong>{ticket.subject}</strong>
                <small>{admin ? `${ticket.user_name} - ${ticket.user_role}` : `${ticket.messages_count} mensagem(ns)`}</small>
                <StatusBadge value={ticket.status} />
              </button>
            ))}
            {tickets.length === 0 && <div className="empty compact">Nenhum chamado encontrado.</div>}
          </div>
        </section>

        <section className="section active-section support-thread">
          <div className="section-heading compact-heading">
            <div>
              <h2>{selectedTicket ? selectedTicket.subject : 'Conversa'}</h2>
              <p>{selectedTicket ? 'Histórico do chamado selecionado.' : 'Selecione um chamado para ver mensagens.'}</p>
            </div>
            {selectedTicket ? <StatusBadge value={selectedTicket.status} /> : null}
          </div>
          <div className="support-messages">
            {messages.map((item) => (
              <article key={item.id}>
                <div>
                  <strong>{item.sender_name}</strong>
                  <small>{item.sender_role} - {formatCell('created_at', item.created_at)}</small>
                </div>
                <p>{item.message}</p>
              </article>
            ))}
            {selectedTicket && messages.length === 0 && <div className="empty compact">Nenhuma mensagem neste chamado.</div>}
            {!selectedTicket && <div className="empty compact">A conversa aparece aqui.</div>}
          </div>
          {selectedTicket && selectedTicket.status !== 'FECHADO' ? (
            <form className="support-reply" onSubmit={sendReply}>
              <textarea value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Escreva uma resposta" />
              <div className="action-strip">
                <button className="primary" type="submit">Enviar resposta</button>
                {admin && selectedTicket.status !== 'EM_ANALISE' ? <button type="button" onClick={() => updateStatus('EM_ANALISE')}>Em análise</button> : null}
                <button type="button" onClick={() => updateStatus('FECHADO')}>Fechar chamado</button>
              </div>
            </form>
          ) : null}
        </section>
      </section>
    </section>
  );
}

function DataTable({ rows, columns }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sort, setSort] = useState({ column: columns[0], direction: 'asc' });

  useEffect(() => {
    if (!columns.includes(sort.column)) {
      setSort({ column: columns[0], direction: 'asc' });
    }
  }, [columns, sort.column]);

  const visibleRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const filteredRows = term
      ? rows.filter((row) => columns.some((column) => String(formatCell(column, row[column])).toLowerCase().includes(term)))
      : rows;
    return [...filteredRows].sort((a, b) => compareTableValues(a[sort.column], b[sort.column], sort.direction));
  }, [rows, columns, searchTerm, sort]);

  function changeSort(column) {
    setSort((current) => ({
      column,
      direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  }

  function exportRows() {
    exportCsv('prestáção-dados.csv', visibleRows, columns);
  }

  if (!rows.length) {
    return <div className="empty">Nenhum registro encontrado.</div>;
  }

  return (
    <>
      <div className="table-tools">
        <label>
          Buscar na tabela
          <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Filtrar registros visiveis" />
        </label>
        <button type="button" onClick={exportRows} disabled={!visibleRows.length}>
          <Download size={16} /> Exportar CSV
        </button>
      </div>
      <div className="table-wrap">
        {visibleRows.length === 0 ? (
          <div className="empty compact">Nenhum registro encontrado para a busca.</div>
        ) : (
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>
                    <button type="button" onClick={() => changeSort(column)}>
                      {columnLabels[column] || column.replaceAll('_', ' ')}
                      <ArrowUpDown size={14} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => {
                    const value = row[column];
                    const content = formatCell(column, value);
                    return <td key={column}>{column.includes('status') ? <StatusBadge value={content} /> : content}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function MetricGrid({ metrics }) {
  return (
    <section className="metrics">
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <article className="metric" key={metric.label}>
            <span className="metric-icon"><Icon size={21} /></span>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </article>
        );
      })}
    </section>
  );
}

function buildSystemAlerts({ role, requests = [], services = [], users = [], withdrawals = [], planBilling = [], planInfo = {}, payoutInfo = {} }) {
  const openStatuses = ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'];
  const pendingRequests = requests.filter((request) => openStatuses.includes(request.status));
  const pendingPayments = requests.filter((request) => (request.payment_status || 'PENDENTE') === 'PENDENTE');
  const overdueRequests = requests.filter((request) => (
    request.scheduled_at
    && new Date(request.scheduled_at).getTime() < Date.now()
    && openStatuses.includes(request.status)
  ));
  const pendingPlanBillings = (planInfo.billings || []).filter((billing) => billing.status === 'PENDENTE');

  if (role === 'CLIENTE') {
    return [
      {
        area: 'Agenda',
        title: overdueRequests.length ? `${overdueRequests.length} atendimento(s) atrasado(s)` : 'Agenda sem atrasos',
        detail: overdueRequests.length ? 'Revise solicitações abertas que já passaram da data combinada.' : 'Seus atendimentos agendados estão dentro do prazo.',
        status: overdueRequests.length ? 'PENDENTE' : 'ATIVO',
        tone: overdueRequests.length ? 'warning' : 'success',
        view: 'agenda'
      },
      {
        area: 'Financeiro',
        title: pendingPayments.length + pendingPlanBillings.length ? 'Pagamentos aguardando ação' : 'Pagamentos em dia',
        detail: `${pendingPayments.length} pagamento(s) de serviço e ${pendingPlanBillings.length} boleto(s) de plano pendente(s).`,
        status: pendingPayments.length + pendingPlanBillings.length ? 'PENDENTE' : 'PAGO',
        tone: pendingPayments.length + pendingPlanBillings.length ? 'danger' : 'success',
        view: 'boletos'
      },
      {
        area: 'Contratações',
        title: pendingRequests.length ? 'Solicitações em andamento' : 'Nenhum pedido em aberto',
        detail: pendingRequests.length ? 'Acompanhe status, converse com o prestador e confirme próximos passos.' : 'Você pode buscar novos serviços quando precisar.',
        status: pendingRequests.length ? 'EM_ANDAMENTO' : 'ATIVO',
        tone: pendingRequests.length ? 'warning' : 'success',
        view: pendingRequests.length ? 'requests' : 'services'
      }
    ];
  }

  if (role === 'PRESTADOR') {
    const waitingAcceptance = requests.filter((request) => request.status === 'SOLICITADO');
    const pausedServices = services.filter((service) => service.status === 'PAUSADO');
    const pendingFee = Number(payoutInfo.balance?.pending_fee_amount || 0);
    return [
      {
        area: 'Pedidos',
        title: waitingAcceptance.length ? `${waitingAcceptance.length} pedido(s) aguardando resposta` : 'Nenhum pedido novo pendente',
        detail: waitingAcceptance.length ? 'Responda rapidamente para melhorar conversao e experiencia do cliente.' : 'Sua fila de novos pedidos está controlada.',
        status: waitingAcceptance.length ? 'PENDENTE' : 'ATIVO',
        tone: waitingAcceptance.length ? 'danger' : 'success',
        view: 'requests'
      },
      {
        area: 'Serviços',
        title: pausedServices.length ? 'Serviços pausados' : 'Serviços ativos disponíveis',
        detail: pausedServices.length ? `${pausedServices.length} serviço(s) não aparecem como oferta ativa no catálogo.` : 'Sua vitrine está pronta para receber clientes.',
        status: pausedServices.length ? 'PAUSADO' : 'ATIVO',
        tone: pausedServices.length ? 'warning' : 'success',
        view: 'services'
      },
      {
        area: 'Financeiro',
        title: pendingFee ? 'Taxa pendente de dinheiro' : 'Taxas sem pendência',
        detail: pendingFee ? `${currency.format(pendingFee)} em taxas ainda precisam ser compensadas no saldo.` : 'Não há taxas pendentes no saldo do prestador.',
        status: pendingFee ? 'PENDENTE' : 'PAGO',
        tone: pendingFee ? 'warning' : 'success',
        view: 'finance'
      }
    ];
  }

  const overdueBillings = planBilling.filter((billing) => isBoletoOverdue({ ...billing, boletoStatus: billing.status }));
  const missingProfileUsers = users.filter((user) => !user.phone || !user.city || !user.state);
  const pendingWithdrawals = withdrawals.filter((withdrawal) => ['SOLICITADO', 'PROCESSANDO'].includes(withdrawal.status));
  return [
    {
      area: 'Operação',
      title: overdueRequests.length ? 'Atendimentos atrasados' : 'Operação sem atrasos',
      detail: `${overdueRequests.length} solicitação(oes) abertas passaram da data agendada.`,
      status: overdueRequests.length ? 'PENDENTE' : 'ATIVO',
      tone: overdueRequests.length ? 'danger' : 'success',
      view: 'operations'
    },
    {
      area: 'Boletos',
      title: overdueBillings.length ? 'Boletos de plano vencidos' : 'Boletos controlados',
      detail: `${overdueBillings.length} cobrança(s) de assinatura precisam de regularização.`,
      status: overdueBillings.length ? 'VENCIDO' : 'ATIVO',
      tone: overdueBillings.length ? 'danger' : 'success',
      view: 'boletos'
    },
    {
      area: 'Usuários',
      title: missingProfileUsers.length ? 'Perfis incompletos' : 'Cadastros completos',
      detail: `${missingProfileUsers.length} usuário(s) sem telefone, cidade ou estádo.`,
      status: missingProfileUsers.length ? 'PENDENTE' : 'ATIVO',
      tone: missingProfileUsers.length ? 'warning' : 'success',
      view: 'users'
    },
    {
      area: 'Saques',
      title: pendingWithdrawals.length ? 'Saques em fila' : 'Nenhum saque pendente',
      detail: `${pendingWithdrawals.length} solicitação(oes) aguardam processamento.`,
      status: pendingWithdrawals.length ? 'PROCESSANDO' : 'ATIVO',
      tone: pendingWithdrawals.length ? 'warning' : 'success',
      view: 'withdrawals'
    }
  ];
}

function formatCell(column, value) {
  if (column === 'monthly_price' || column === 'monthly_recurring_revenue') return currency.format(value || 0);
  if (column === 'commission_rate') return `${Number(value || 0).toFixed(1)}%`;
  if (column === 'late_fee_rate') return formatLateFee(value);
  if (column === 'billing_due_days') return `${Number(value || 3)} dias`;
  if (column === 'max_services') return value ?? 'Ilimitado';
  if (column === 'max_requests_per_month') return formatRequestLimit(value);
  if (column === 'gross_volume') return currency.format(value || 0);
  if (column === 'payment_method') return formatPaymentMethod(value);
  if (column === 'provider_fee_status') return formatFeeStatus(value);
  if (column.includes('amount')) return currency.format(value || 0);
  if (column.endsWith('_at') && value) return new Date(value).toLocaleString('pt-BR');
  return value || '-';
}

function formatPlanLimit(value) {
  return value === null || value === undefined ? 'Serviços ilimitados' : `${value} serviços`;
}

function formatRequestLimit(value) {
  return value === null || value === undefined ? 'Solicitações ilimitadas' : `${value} solicitações por mês`;
}

function formatRatingAverage(reviews) {
  if (!reviews.length) return '-';
  const average = reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length;
  return average.toFixed(1);
}

function formatDateOnly(value) {
  if (!value) return 'Não agendada';
  return new Date(value).toLocaleDateString('pt-BR');
}

function normalizeDateInput(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function getBoletoDueDate(boleto) {
  return boleto?.due_date || boleto?.boleto_due_date || boleto?.expires_at || '';
}

function isBoletoOverdue(boleto) {
  if ((boleto?.boletoStatus || boleto?.status || boleto?.payment_status) !== 'PENDENTE') return false;
  const dueDate = normalizeDateInput(getBoletoDueDate(boleto));
  if (!dueDate) return false;
  return new Date(`${dueDate}T23:59:59`).getTime() < Date.now();
}

function sortBoletosByPriority(a, b) {
  const statusPriority = Number(isBoletoOverdue(b)) - Number(isBoletoOverdue(a));
  if (statusPriority !== 0) return statusPriority;
  const pendingPriority = Number(b.boletoStatus === 'PENDENTE') - Number(a.boletoStatus === 'PENDENTE');
  if (pendingPriority !== 0) return pendingPriority;
  const aDate = new Date(normalizeDateInput(getBoletoDueDate(a)) || '9999-12-31').getTime();
  const bDate = new Date(normalizeDateInput(getBoletoDueDate(b)) || '9999-12-31').getTime();
  return aDate - bDate;
}

function formatBoletoLine(value) {
  if (!value) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

function formatTimeOnly(value) {
  if (!value) return '-';
  return new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatPaymentMethod(value) {
  const labels = {
    PIX: 'PIX',
    CARTAO_CREDITO: 'Cartão de crédito',
    CARTAO_DEBITO: 'Cartão de debito',
    DINHEIRO: 'Dinheiro',
    BOLETO: 'Boleto',
    CONTA_BANCARIA: 'Conta bancária'
  };

  return labels[value] || value || '-';
}

function formatPayoutMethod(value) {
  const labels = {
    PIX: 'PIX',
    CONTA_BANCARIA: 'Conta bancária'
  };

  return labels[value] || value || '-';
}

function formatSecurityEvent(value) {
  const labels = {
    AUTH_REGISTER: 'Cadastro realizado',
    AUTH_REGISTER_DUPLICATE_EMAIL: 'Tentativa de cadastro duplicado',
    AUTH_LOGIN_SUCCESS: 'Login realizado',
    AUTH_LOGIN_FAILED: 'Login inválido',
    AUTH_LOGIN_UNKNOWN_EMAIL: 'Login com email desconhecido',
    AUTH_LOGIN_LOCKED: 'Login em conta bloqueada',
    AUTH_LOGIN_LOCKED_BY_FAILURES: 'Conta bloqueada por tentativas',
    AUTH_LOGIN_BLOCKED_USER: 'Login de usuário bloqueado',
    PROFILE_UPDATED: 'Perfil atualizado',
    SECURITY_PASSWORD_CHANGE_FAILED: 'Falha ao trocar senha',
    SECURITY_PASSWORD_CHANGED: 'Senha alterada',
    SECURITY_SESSION_REVOKED: 'Sessão encerrada',
    SECURITY_OTHER_SESSIONS_REVOKED: 'Outras sessões encerradas',
    ADMIN_USER_STATUS_CHANGED: 'Status de usuário alterado',
    ADMIN_PROVIDER_VERIFICATION_CHANGED: 'Verificação de prestador alterada',
    ADMIN_WITHDRAWAL_STATUS_CHANGED: 'Status de saque alterado',
    ADMIN_PLAN_BILLING_STATUS_CHANGED: 'Status de boleto alterado',
    ADMIN_PLAN_BILLING_RULES_CHANGED: 'Regra de boleto alterada'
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

function formatFeeStatus(value) {
  const labels = {
    NAO_APLICA: 'Não aplica',
    DESCONTADA: 'Descontada',
    PENDENTE: 'Pendente'
  };

  return labels[value] || value || '-';
}

function formatLateFee(value) {
  return `${Number(value || 0).toFixed(2)}%`;
}

function calculateLateFee(amount, rate) {
  const normalizedAmount = Number(amount || 0);
  const normalizedRate = Number(rate || 0);
  if (!Number.isFinite(normalizedAmount) || !Number.isFinite(normalizedRate)) return 0;
  return Number(((normalizedAmount * normalizedRate) / 100).toFixed(2));
}

function uniqueById(rows) {
  return Array.from(new Map(rows.map((row) => [row.id, row])).values());
}

function readJsonStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

function getHashView() {
  return window.location.hash.replace(/^#\/?/, '');
}

function getViewLabel(role, view) {
  return navItems[role]?.find((item) => item.id === view)?.label || 'Painel';
}

function setViewAddress(view) {
  const nextUrl = `${window.location.pathname}#${view}`;
  if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
    window.history.replaceState(null, '', nextUrl);
  }
}

function isSuccessMessage(message) {
  const normalized = String(message || '').toLowerCase();
  const errorSignals = ['erro', 'nao ', 'não ', 'inval', 'bloque', 'atingiu', 'indisponível', 'obrigatório', 'falha', 'expirado'];
  return !errorSignals.some((signal) => normalized.includes(signal));
}

function compareTableValues(a, b, direction) {
  const modifier = direction === 'asc' ? 1 : -1;
  const firstNumber = Number(a);
  const secondNumber = Number(b);
  if (Number.isFinite(firstNumber) && Number.isFinite(secondNumber)) {
    return (firstNumber - secondNumber) * modifier;
  }

  const firstDate = Date.parse(a);
  const secondDate = Date.parse(b);
  if (Number.isFinite(firstDate) && Number.isFinite(secondDate)) {
    return (firstDate - secondDate) * modifier;
  }

  return String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR', { numeric: true, sensitivity: 'base' }) * modifier;
}

function exportCsv(filename, rows, columns) {
  const labels = columns.map((column) => columnLabels[column] || column.replaceAll('_', ' '));
  const csvRows = [
    labels,
    ...rows.map((row) => columns.map((column) => formatCell(column, row[column])))
  ];
  const csv = csvRows
    .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const auth = useAuth();
  const theme = useTheme();
  const [activeView, setActiveView] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
      if (!savedUser?.role || !navItems[savedUser.role]) return defaultViews.CLIENTE;
      const hashView = getHashView();
      if (navItems[savedUser.role].some((item) => item.id === hashView)) return hashView;
      const savedView = localStorage.getItem(`activeView:${savedUser.role}`);
      return navItems[savedUser.role].some((item) => item.id === savedView)
        ? savedView
        : defaultViews[savedUser.role];
    } catch {
      return defaultViews.CLIENTE;
    }
  });

  useEffect(() => {
    if (!auth.user) return;
    const allowedViews = navItems[auth.user.role] || [];
    const hashView = getHashView();
    if (allowedViews.some((item) => item.id === hashView)) {
      localStorage.setItem(`activeView:${auth.user.role}`, hashView);
      setActiveView(hashView);
      return;
    }
    const savedView = localStorage.getItem(`activeView:${auth.user.role}`);
    const nextView = allowedViews.some((item) => item.id === savedView)
      ? savedView
      : defaultViews[auth.user.role] || defaultViews.CLIENTE;
    setActiveView(nextView);
  }, [auth.user?.role]);

  useEffect(() => {
    if (!auth.user) {
      document.title = 'Pra Já';
      return;
    }
    const allowed = navItems[auth.user.role]?.some((item) => item.id === activeView);
    if (!allowed) return;
    localStorage.setItem(`activeView:${auth.user.role}`, activeView);
    setViewAddress(activeView);
    document.title = `${getViewLabel(auth.user.role, activeView)} | Pra Já`;
  }, [activeView, auth.user?.role]);

  useEffect(() => {
    if (!auth.user) return;

    function syncHashView() {
      const hashView = getHashView();
      const allowed = navItems[auth.user.role]?.some((item) => item.id === hashView);
      if (!allowed) return;
      localStorage.setItem(`activeView:${auth.user.role}`, hashView);
      setActiveView(hashView);
    }

    window.addEventListener('hashchange', syncHashView);
    return () => window.removeEventListener('hashchange', syncHashView);
  }, [auth.user?.role]);

  function navigate(view) {
    if (!auth.user) return;
    const allowed = navItems[auth.user.role]?.some((item) => item.id === view);
    if (!allowed) return;
    localStorage.setItem(`activeView:${auth.user.role}`, view);
    setViewAddress(view);
    setActiveView(view);
  }

  if (!auth.user) {
    return <LoginScreen onLogin={auth.saveSession} theme={theme.theme} onToggleTheme={theme.toggleTheme} />;
  }

  return (
    <AppShell
      user={auth.user}
      theme={theme.theme}
      activeView={activeView}
      onNavigate={navigate}
      onToggleTheme={theme.toggleTheme}
      onLogout={auth.logout}
    >
      {activeView === 'profile' && <ProfilePanel user={auth.user} onSessionUpdate={auth.saveSession} />}
      {activeView === 'security' && <SecurityPanel user={auth.user} onSessionUpdate={auth.saveSession} />}
      {activeView === 'notifications' && <NotificationsPanel onNavigate={navigate} />}
      {['verification', 'verifications'].includes(activeView) && <VerificationPanel user={auth.user} />}
      {!['profile', 'security', 'notifications', 'verification', 'verifications'].includes(activeView) && auth.user.role === 'CLIENTE' && <ClientDashboard view={activeView} onNavigate={navigate} />}
      {!['profile', 'security', 'notifications', 'verification', 'verifications'].includes(activeView) && auth.user.role === 'PRESTADOR' && <ProviderDashboard view={activeView} onNavigate={navigate} />}
      {!['profile', 'security', 'notifications', 'verification', 'verifications'].includes(activeView) && auth.user.role === 'ADMIN' && <AdminDashboard view={activeView} onNavigate={navigate} />}
    </AppShell>
  );
}
