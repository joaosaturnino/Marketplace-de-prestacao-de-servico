import {
  ChevronDown,
  Menu,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { WorkspaceBar } from './components/WorkspaceBar.jsx';
import { defaultViews, navGroups, navItems, roles } from './config/navigation.jsx';
import { demoFeaturesEnabled } from './config/features.js';
import { useAuth } from './hooks/useAuth.js';
import { AdminPlatformSettingsPanel, ClientAddressesPanel, ProviderAvailabilityPanel } from './features/workspace/WorkspaceTools.jsx';
import { PromotionsPanel } from './features/admin/PromotionsPanel.jsx';
import { OperationsCenter } from './features/operations/OperationsCenter.jsx';
import { ProviderDirectory, ProviderPortfolioPanel } from './features/providers/ProviderDirectory.jsx';
import { NotificationsPanel } from './features/notifications/NotificationsPanel.jsx';
import { ProfilePanel } from './features/account/ProfilePanel.jsx';
import { SecurityPanel } from './features/account/SecurityPanel.jsx';
import { VerificationPanel } from './features/account/VerificationPanel.jsx';
import { ClientDashboard } from './features/client/ClientDashboard.jsx';
import { ProviderDashboard } from './features/provider/ProviderDashboard.jsx';
import { AdminDashboard } from './features/admin/AdminDashboard.jsx';
import { BrandLockup, LegalDocument, LoginScreen, PLATFORM_FOOTER_DESCRIPTION, PlatformFooterBottom, PublicFooter, PublicHeader } from './features/public/PublicExperience.jsx';

function AppShell({ user, activeView, onNavigate, onLogout, children }) {
  const roleShellClass = `role-shell-${String(user.role || '').toLowerCase()}`;
  const itemsById = Object.fromEntries(navItems[user.role].map((item) => [item.id, item]));
  const groups = navGroups[user.role];
  const activeGroup = groups.find((group) => group.items.includes(activeView));
  const activeItem = itemsById[activeView];
  const [expandedGroup, setExpandedGroup] = useState(activeGroup?.label || groups[0]?.label);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [navigationQuery, setNavigationQuery] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebar:collapsed') === 'true');
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const mobilePrimaryIds = {
    CLIENTE: ['overview', 'services', 'requests', 'payments'],
    PRESTADOR: ['overview', 'requests', 'services', 'finance'],
    ADMIN: ['overview', 'operations', 'finance', 'users']
  }[user.role] || [];
  const mobileItems = navItems[user.role].filter((item) => mobilePrimaryIds.includes(item.id));

  useEffect(() => {
    if (activeGroup?.label) setExpandedGroup(activeGroup.label);
  }, [activeGroup?.label, user.role]);

  useEffect(() => {
    function handleNavigationShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setNavigationOpen(true);
      }
      if (event.key === 'Escape') setNavigationOpen(false);
    }

    window.addEventListener('keydown', handleNavigationShortcut);
    return () => window.removeEventListener('keydown', handleNavigationShortcut);
  }, []);

  useEffect(() => {
    let active = true;

    async function updateUnreadNotifications() {
      try {
        const rows = await api('/notifications');
        if (active) setUnreadNotifications(rows.filter((item) => !item.read_at).length);
      } catch {
        // O contador não deve interromper o restante do ambiente.
      }
    }

    updateUnreadNotifications();
    const interval = window.setInterval(updateUnreadNotifications, 60_000);
    window.addEventListener('notifications:changed', updateUnreadNotifications);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('notifications:changed', updateUnreadNotifications);
    };
  }, [activeView]);

  const normalizedQuery = navigationQuery.trim().toLocaleLowerCase('pt-BR');
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      visibleItems: group.items
        .map((itemId) => itemsById[itemId])
        .filter((item) => !normalizedQuery
          || item.label.toLocaleLowerCase('pt-BR').includes(normalizedQuery)
          || group.label.toLocaleLowerCase('pt-BR').includes(normalizedQuery))
    }))
    .filter((group) => group.visibleItems.length);

  function navigateFromPalette(view) {
    setNavigationOpen(false);
    setNavigationQuery('');
    onNavigate(view);
  }

  function toggleSidebar() {
    setSidebarCollapsed((current) => {
      const next = !current;
      localStorage.setItem('sidebar:collapsed', String(next));
      return next;
    });
  }

  return (
    <div className={`app-shell ${roleShellClass} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`} data-role={user.role}>
      <a className="skip-link" href="#app-content">Pular para o conteúdo</a>
      <aside className="sidebar">
        <div className="sidebar-brand-row">
          <BrandLockup role={user.role} userName={user.name} />
        </div>
        <button className="nav-search-trigger" type="button" onClick={() => setNavigationOpen(true)}>
          <Search size={16} /> <span>Buscar telas</span><kbd>Ctrl K</kbd>
        </button>
        <nav className={`nav-stack ${sidebarCollapsed ? 'nav-stack-compact' : ''}`} aria-label="Navegação principal">
          {sidebarCollapsed ? navItems[user.role].map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                type="button"
                key={item.id}
                title={item.label}
                aria-label={item.label}
                aria-current={activeView === item.id ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={18} /> <span>{item.label}</span>
              </button>
            );
          }) : groups.map((group) => {
            const expanded = expandedGroup === group.label;
            const containsActive = group.items.includes(activeView);
            const GroupIcon = group.icon;
            return (
              <div className={`nav-group ${expanded ? 'expanded' : ''} ${containsActive ? 'has-active' : ''}`} key={group.label}>
                <button
                  className="nav-group-trigger"
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`nav-group-${group.label.toLowerCase().replaceAll(' ', '-')}`}
                  onClick={() => setExpandedGroup((current) => current === group.label ? '' : group.label)}
                >
                  <span className="nav-group-title"><GroupIcon size={16} /> {group.label}</span>
                  <span className="nav-group-meta"><span>{group.items.length}</span><ChevronDown className="nav-group-chevron" size={15} /></span>
                </button>
                <div
                  className="nav-group-items"
                  id={`nav-group-${group.label.toLowerCase().replaceAll(' ', '-')}`}
                  hidden={!expanded}
                >
                  {group.items.map((itemId) => {
                    const item = itemsById[itemId];
                    const Icon = item.icon;
                    return (
                      <button
                        className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                        type="button"
                        key={item.id}
                        aria-current={activeView === item.id ? 'page' : undefined}
                        onClick={() => onNavigate(item.id)}
                      >
                        <Icon size={17} /> <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
        <nav className="mobile-tabs" aria-label="Navegação principal no celular">
          {mobileItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={activeView === item.id ? 'active' : ''}
                type="button"
                key={item.id}
                aria-current={activeView === item.id ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={16} /> <span>{item.label}</span>
              </button>
            );
          })}
          <button
            className={mobilePrimaryIds.includes(activeView) ? '' : 'active'}
            type="button"
            onClick={() => setNavigationOpen(true)}
            aria-label="Abrir todos os módulos"
          >
            <Menu size={16} /> <span>Mais</span>
          </button>
        </nav>
        <div className="sidebar-footer" title="É pra já, ambiente protegido">
          <span className="sidebar-footer-icon"><ShieldCheck size={16} /></span>
          <span><strong>Ambiente protegido</strong><small>É pra já · versão 1.0</small></span>
        </div>
      </aside>
      <main className="content" id="app-content" tabIndex="-1">
        <WorkspaceBar
          activeItem={activeItem}
          groupLabel={activeGroup?.label}
          roleLabel={roles[user.role]}
          user={user}
          unreadNotifications={unreadNotifications}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={toggleSidebar}
          onOpenNavigation={() => setNavigationOpen(true)}
          onNotifications={() => onNavigate('notifications')}
          onProfile={() => onNavigate('profile')}
          onSecurity={() => onNavigate('security')}
          onLogout={onLogout}
        />
        <div className="content-body">{children}</div>
        <footer className="app-footer site-footer" aria-label="Rodapé do sistema">
          <div className="app-footer-inner">
            <div className="app-footer-main">
              <div className="app-footer-brand">
                <BrandLockup variant="footer" />
                <p>{PLATFORM_FOOTER_DESCRIPTION}</p>
              </div>
              <div className="app-footer-trust">
                <span className="app-footer-trust-icon"><ShieldCheck size={19} /></span>
                <span className="app-footer-trust-copy">
                  <strong>Ambiente protegido</strong>
                  <small>Acesso organizado por perfil</small>
                </span>
                <span className="app-footer-status"><span />Protegido</span>
              </div>
            </div>
            <PlatformFooterBottom className="app-footer-bottom" />
          </div>
        </footer>
      </main>
      {navigationOpen && (
        <div className="navigation-palette-backdrop" role="presentation" onMouseDown={() => setNavigationOpen(false)}>
          <section
            className="navigation-palette"
            role="dialog"
            aria-modal="true"
            aria-label="Buscar telas do sistema"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="navigation-palette-head">
              <div>
                <span className="form-kicker">Navegação rápida</span>
                <h2>Para onde você quer ir?</h2>
              </div>
              <button className="palette-close" type="button" onClick={() => setNavigationOpen(false)} title="Fechar busca" aria-label="Fechar busca">
                <XCircle size={19} />
              </button>
            </header>
            <label className="palette-search">
              <Search size={18} />
              <input
                autoFocus
                value={navigationQuery}
                onChange={(event) => setNavigationQuery(event.target.value)}
                placeholder="Digite o nome de uma tela ou módulo"
              />
              <kbd>Esc</kbd>
            </label>
            <div className="palette-results">
              {filteredGroups.map((group) => {
                const GroupIcon = group.icon;
                return (
                  <section className="palette-group" key={group.label}>
                    <div className="palette-group-title"><GroupIcon size={15} /><span>{group.label}</span></div>
                    <div className="palette-group-items">
                      {group.visibleItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            className={activeView === item.id ? 'active' : ''}
                            type="button"
                            key={item.id}
                            onClick={() => navigateFromPalette(item.id)}
                          >
                            <span className="palette-result-icon"><Icon size={17} /></span>
                            <span>{item.label}</span>
                            {activeView === item.id && <small>Atual</small>}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
              {!filteredGroups.length && <div className="palette-empty">Nenhuma tela encontrada para “{navigationQuery}”.</div>}
            </div>
            <footer className="palette-footer"><span>{navItems[user.role].length} telas disponíveis para {roles[user.role]}</span><span>Selecione para abrir</span></footer>
          </section>
        </div>
      )}
    </div>
  );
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

export default function App() {
  const auth = useAuth();
  const [activeView, setActiveView] = useState(() => {
    try {
      const savedUser = JSON.parse(sessionStorage.getItem('user') || 'null');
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
      document.title = 'É pra já';
      return;
    }
    const allowed = navItems[auth.user.role]?.some((item) => item.id === activeView);
    if (!allowed) return;
    localStorage.setItem(`activeView:${auth.user.role}`, activeView);
    setViewAddress(activeView);
    document.title = `${getViewLabel(auth.user.role, activeView)} | É pra já`;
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
    return <LoginScreen onLogin={auth.saveSession} />;
  }

  return (
    <AppShell
      user={auth.user}
      activeView={activeView}
      onNavigate={navigate}
      onLogout={auth.logout}
    >
      {activeView === 'profile' && <ProfilePanel user={auth.user} onSessionUpdate={auth.saveSession} onLogout={auth.logout} />}
      {activeView === 'security' && <SecurityPanel user={auth.user} onSessionUpdate={auth.saveSession} />}
      {activeView === 'notifications' && <NotificationsPanel onNavigate={navigate} />}
      {['verification', 'verifications'].includes(activeView) && <VerificationPanel user={auth.user} />}
      {activeView === 'addresses' && auth.user.role === 'CLIENTE' && <ClientAddressesPanel />}
      {activeView === 'availability' && auth.user.role === 'PRESTADOR' && <ProviderAvailabilityPanel />}
      {activeView === 'settings' && auth.user.role === 'ADMIN' && <AdminPlatformSettingsPanel />}
      {activeView === 'promotions' && auth.user.role === 'ADMIN' && <PromotionsPanel />}
      {activeView === 'service-center' && <OperationsCenter user={auth.user} />}
      {activeView === 'providers' && auth.user.role === 'CLIENTE' && <ProviderDirectory onNavigate={navigate} />}
      {activeView === 'portfolio' && auth.user.role === 'PRESTADOR' && <ProviderPortfolioPanel />}
      {!['profile', 'security', 'notifications', 'verification', 'verifications', 'addresses', 'availability', 'settings', 'promotions', 'service-center', 'providers', 'portfolio'].includes(activeView) && auth.user.role === 'CLIENTE' && <ClientDashboard view={activeView} onNavigate={navigate} enableDemoPayments={demoFeaturesEnabled} />}
      {!['profile', 'security', 'notifications', 'verification', 'verifications', 'addresses', 'availability', 'settings', 'promotions', 'service-center', 'providers', 'portfolio'].includes(activeView) && auth.user.role === 'PRESTADOR' && <ProviderDashboard view={activeView} onNavigate={navigate} />}
      {!['profile', 'security', 'notifications', 'verification', 'verifications', 'addresses', 'availability', 'settings', 'promotions', 'service-center', 'providers', 'portfolio'].includes(activeView) && auth.user.role === 'ADMIN' && <AdminDashboard view={activeView} onNavigate={navigate} />}
    </AppShell>
  );
}
