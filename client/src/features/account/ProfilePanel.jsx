import { Download, Save, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { roles } from '../../config/navigation.jsx';

export function ProfilePanel({ user, onSessionUpdate, onLogout }) {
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
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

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

  async function exportAccountData() {
    setMessage('');
    try {
      const data = await api('/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `praja-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage('Arquivo com seus dados gerado com sucesso.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteAccount() {
    if (!deletePassword) {
      setMessage('Confirme sua senha para excluir a conta.');
      return;
    }
    setDeleting(true);
    setMessage('');
    try {
      await api('/profile', {
        method: 'DELETE',
        body: JSON.stringify({ password: deletePassword })
      });
      await onLogout();
    } catch (error) {
      setMessage(error.message);
      setDeleting(false);
    }
  }

  function requestDeleteAccount() {
    if (!deletePassword) {
      setMessage('Confirme sua senha para excluir a conta.');
      return;
    }
    setConfirmDeleteOpen(true);
  }

  const relevantFields = [form.name, form.email];
  if (user.role !== 'ADMIN') relevantFields.push(form.phone, form.city, form.state);
  if (user.role === 'CLIENTE') relevantFields.push(form.address);
  if (user.role === 'PRESTADOR') relevantFields.push(form.document, form.bio);
  const profileCompletion = Math.round((relevantFields.filter((value) => String(value || '').trim()).length / relevantFields.length) * 100);
  const initials = String(form.name || user.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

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

      <section className="profile-summary" aria-label="Resumo do perfil">
        <span className="profile-avatar" aria-hidden="true">{initials}</span>
        <div className="profile-summary-copy">
          <span className={`profile-role role-${String(user.role).toLowerCase()}`}>{roles[user.role]}</span>
          <h3>{form.name || user.name}</h3>
          <p>{form.email || user.email}{form.city ? ` · ${form.city}${form.state ? `, ${form.state}` : ''}` : ''}</p>
        </div>
        <div className="profile-completion">
          <div><span>Perfil completo</span><strong>{profileCompletion}%</strong></div>
          <span className="profile-progress-track" role="progressbar" aria-label="Completude do perfil" aria-valuemin="0" aria-valuemax="100" aria-valuenow={profileCompletion}>
            <span style={{ width: `${profileCompletion}%` }} />
          </span>
          <small>{profileCompletion === 100 ? 'Cadastro pronto para uso' : 'Complete seus dados para aproveitar todos os recursos'}</small>
        </div>
      </section>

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
            <div className="empty compact">Administradores editam nome e email da conta nesta versão.</div>
          )}

          <button className="primary" type="submit" disabled={loading || saving}>
            <Save size={18} /> {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </section>
      </form>

      <section className="panel profile-data-controls">
        <div className="panel-title">
          <div><h3>Privacidade e dados</h3><p>Baixe uma cópia das informações vinculadas à sua conta.</p></div>
          <ShieldCheck size={18} />
        </div>
        <button type="button" onClick={exportAccountData}><Download size={17} /> Exportar meus dados</button>
        {user.role !== 'ADMIN' && (
          <div className="profile-delete-account">
            <div><strong>Excluir minha conta</strong><p>Os dados pessoais serão anonimizados e as sessões encerradas. Registros financeiros obrigatórios permanecem sem identificação pessoal.</p></div>
            <label>Senha atual<input type="password" autoComplete="current-password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} /></label>
            <button className="danger" type="button" disabled={deleting} onClick={requestDeleteAccount}><Trash2 size={17} /> {deleting ? 'Excluindo...' : 'Excluir conta'}</button>
          </div>
        )}
      </section>
      {confirmDeleteOpen && (
        <ConfirmDialog
          title="Excluir minha conta"
          description="Excluir sua conta remove os dados pessoais e encerra todas as sessões. Deseja continuar?"
          confirmLabel="Excluir conta"
          danger
          onCancel={() => setConfirmDeleteOpen(false)}
          onConfirm={() => {
            setConfirmDeleteOpen(false);
            deleteAccount();
          }}
        />
      )}
    </>
  );
}


