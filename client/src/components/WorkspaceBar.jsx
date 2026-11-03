import { Bell, CheckCircle2, LogOut, Moon, Search, ShieldCheck, Sun, UserCog } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function WorkspaceBar({ activeItem, groupLabel, roleLabel, user, theme, unreadNotifications = 0, onOpenNavigation, onNotifications, onProfile, onSecurity, onToggleTheme, onLogout }) {
  const ActiveIcon = activeItem?.icon;
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const initials = String(user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    function closeAccountMenu(event) {
      if (event.key === 'Escape') setAccountOpen(false);
      if (event.type === 'pointerdown' && !accountRef.current?.contains(event.target)) setAccountOpen(false);
    }

    document.addEventListener('pointerdown', closeAccountMenu);
    window.addEventListener('keydown', closeAccountMenu);
    return () => {
      document.removeEventListener('pointerdown', closeAccountMenu);
      window.removeEventListener('keydown', closeAccountMenu);
    };
  }, []);

  function runAccountAction(action) {
    setAccountOpen(false);
    action();
  }

  return (
    <header className="workspace-bar">
      <div className="workspace-context">
        <span className="workspace-module-icon" aria-hidden="true">
          {ActiveIcon ? <ActiveIcon size={18} /> : null}
        </span>
        <div>
          <small>{roleLabel} <span>/</span> {groupLabel || 'Principal'}</small>
          <strong>{activeItem?.label || 'Visão geral'}</strong>
        </div>
      </div>

      <div className="workspace-actions">
        <span className="workspace-brand-signature" aria-hidden="true">
          <i /><i /><i />
        </span>
        <button className="workspace-search" type="button" onClick={onOpenNavigation}>
          <Search size={16} />
          <span>Ir para um módulo</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          className="workspace-icon-button"
          type="button"
          onClick={onNotifications}
          title="Abrir notificações"
          aria-label="Abrir notificações"
        >
          <Bell size={18} />
          {unreadNotifications > 0 ? (
            <span className="workspace-notification-count" aria-label={`${unreadNotifications} notificações não lidas`}>
              {unreadNotifications > 99 ? '99+' : unreadNotifications}
            </span>
          ) : null}
        </button>
        <div className="workspace-account" ref={accountRef}>
          <button
            className="workspace-account-trigger"
            type="button"
            onClick={() => setAccountOpen((current) => !current)}
            aria-expanded={accountOpen}
            aria-controls="workspace-account-menu"
            aria-label="Abrir opções da conta"
          >
            <span className="workspace-avatar" aria-hidden="true">{initials}</span>
            <span className="workspace-account-copy">
              <strong>{user?.name}</strong>
              <small>{roleLabel}</small>
            </span>
          </button>

          {accountOpen ? (
            <section className="workspace-account-menu" id="workspace-account-menu" aria-label="Opções da conta">
              <header>
                <span className="workspace-avatar" aria-hidden="true">{initials}</span>
                <div><strong>{user?.name}</strong><small>{user?.email}</small></div>
              </header>
              <div className="workspace-account-status"><CheckCircle2 size={14} /> Acesso ativo como {roleLabel}</div>
              <nav>
                <button type="button" onClick={() => runAccountAction(onProfile)}><UserCog size={17} /><span>Meu perfil</span></button>
                <button type="button" onClick={() => runAccountAction(onSecurity)}><ShieldCheck size={17} /><span>Segurança</span></button>
                <button type="button" onClick={() => runAccountAction(onToggleTheme)}>
                  {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                  <span>{theme === 'dark' ? 'Usar modo claro' : 'Usar modo escuro'}</span>
                </button>
              </nav>
              <button className="workspace-account-logout" type="button" onClick={() => runAccountAction(onLogout)}>
                <LogOut size={17} /><span>Sair do sistema</span>
              </button>
            </section>
          ) : null}
        </div>
      </div>
    </header>
  );
}
