import { BadgeCheck, BriefcaseBusiness, ExternalLink, Heart, Images, MapPin, Search, Star, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { DashboardPageHeader, MessageBanner, StatusBadge } from '../../components/DashboardPrimitives.jsx';
import { PaginatedList } from '../../components/PaginatedList.jsx';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const weekDays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

export function ProviderDirectory({ onNavigate }) {
  const [providers, setProviders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({ search: '', city: '', favoritesOnly: false });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const [providerRows, favoriteRows] = await Promise.all([api('/providers'), api('/providers/favorites/mine')]);
      setProviders(providerRows);
      setFavorites(favoriteRows.map(Number));
      setLastUpdated(new Date());
    } catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const visible = useMemo(() => providers.filter((provider) => {
    const term = filters.search.toLowerCase();
    const matchesSearch = !term || [provider.name, provider.bio, provider.categories].some((value) => String(value || '').toLowerCase().includes(term));
    const matchesCity = !filters.city || String(provider.city || '').toLowerCase().includes(filters.city.toLowerCase());
    return matchesSearch && matchesCity && (!filters.favoritesOnly || favorites.includes(Number(provider.id)));
  }), [favorites, filters, providers]);

  async function openProfile(providerId) {
    setMessage('');
    try { setSelected(await api(`/providers/${providerId}`)); }
    catch (error) { setMessage(error.message); }
  }

  async function toggleFavorite(providerId) {
    const favorite = favorites.includes(Number(providerId));
    try {
      const result = await api(`/providers/favorites/${providerId}`, { method: favorite ? 'DELETE' : 'POST' });
      setFavorites((current) => favorite ? current.filter((id) => id !== Number(providerId)) : [...current, Number(providerId)]);
      setMessage(result.message);
    } catch (error) { setMessage(error.message); }
  }

  return (
    <>
      <DashboardPageHeader icon={BriefcaseBusiness} eyebrow="Rede de profissionais" title="Encontre seu prestador" description="Compare experiência, especialidades, avaliações, portfólio e disponibilidade antes de contratar." lastUpdated={lastUpdated} refreshing={loading} onRefresh={load} />
      <MessageBanner message={message} />
      <section className="provider-directory-toolbar">
        <label><Search size={17} /><input aria-label="Buscar prestador" placeholder="Nome, serviço ou especialidade" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} /></label>
        <label><MapPin size={17} /><input aria-label="Filtrar por cidade" placeholder="Cidade" value={filters.city} onChange={(event) => setFilters((current) => ({ ...current, city: event.target.value }))} /></label>
        <button className={filters.favoritesOnly ? 'active' : ''} type="button" onClick={() => setFilters((current) => ({ ...current, favoritesOnly: !current.favoritesOnly }))}><Heart size={16} /> Favoritos ({favorites.length})</button>
      </section>

      <PaginatedList
        items={visible}
        className="provider-directory-grid"
        label="Paginação dos profissionais"
        emptyContent={!loading && <div className="empty">Nenhum profissional encontrado com esses filtros.</div>}
        renderItem={(provider) => {
          const favorite = favorites.includes(Number(provider.id));
          return (
            <article className="provider-directory-card" key={provider.id}>
              <div className="provider-avatar">{provider.name?.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div>
              <div className="provider-card-copy"><span className="provider-name-line"><h3>{provider.name}</h3>{provider.is_verified ? <BadgeCheck size={17} aria-label="Prestador verificado" /> : null}</span><p>{provider.bio || 'Profissional cadastrado na plataforma.'}</p></div>
              <button className={`icon-only favorite-provider ${favorite ? 'active' : ''}`} type="button" onClick={() => toggleFavorite(provider.id)} title={favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}><Heart size={17} fill={favorite ? 'currentColor' : 'none'} /></button>
              <div className="provider-card-stats"><span><Star size={15} /> {Number(provider.rating || 0).toFixed(1)} ({provider.reviews_count})</span><span><BriefcaseBusiness size={15} /> {provider.services_count} serviço(s)</span><span><MapPin size={15} /> {provider.city || 'Local não informado'}{provider.state ? ` - ${provider.state}` : ''}</span></div>
              <small>{provider.categories || 'Especialidades ainda não informadas'}</small>
              <div className="provider-card-footer"><span>A partir de <strong>{provider.starting_price ? money.format(provider.starting_price) : 'consultar'}</strong></span><button className="primary" type="button" onClick={() => openProfile(provider.id)}>Ver perfil</button></div>
            </article>
          );
        }}
      />

      {selected && <ProviderProfile detail={selected} favorite={favorites.includes(Number(selected.provider.id))} onFavorite={() => toggleFavorite(selected.provider.id)} onClose={() => setSelected(null)} onNavigate={onNavigate} />}
    </>
  );
}

function ProviderProfile({ detail, favorite, onFavorite, onClose, onNavigate }) {
  const { provider, services, reviews, portfolio, availability } = detail;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="provider-profile-modal" role="dialog" aria-modal="true" aria-labelledby="provider-profile-title">
        <header className="provider-profile-head"><div className="provider-avatar large">{provider.name?.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div><div><span className="eyebrow">{provider.is_verified ? 'Profissional verificado' : 'Perfil profissional'}</span><h2 id="provider-profile-title">{provider.name}</h2><p><MapPin size={15} /> {provider.city || 'Local não informado'}{provider.state ? ` - ${provider.state}` : ''}</p></div><button className="icon-only" type="button" onClick={onClose} aria-label="Fechar perfil">×</button></header>
        <div className="provider-profile-body">
          <div className="provider-profile-intro"><p>{provider.bio || 'Este profissional ainda não adicionou uma apresentação.'}</p><div><span><Star size={16} /> <strong>{Number(provider.rating || 0).toFixed(1)}</strong> avaliação</span><span><BriefcaseBusiness size={16} /> <strong>{services.length}</strong> serviços</span><button type="button" onClick={onFavorite}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} /> {favorite ? 'Favorito' : 'Salvar'}</button></div></div>
          <section><div className="section-heading compact-heading"><div><h3>Serviços disponíveis</h3><p>Valores e duração informados pelo profissional.</p></div></div><PaginatedList className="public-services-list" items={services} label="Paginação dos serviços do profissional" renderItem={(service) => <article key={service.id}><div><span>{service.category_name}</span><strong>{service.title}</strong><small>{service.description}</small></div><div><strong>{money.format(service.price)}</strong><small>{service.duration_minutes} min</small></div></article>} emptyContent={<div className="empty compact">Nenhum serviço disponível.</div>} /></section>
          {portfolio.length > 0 && (
            <section>
              <div className="section-heading compact-heading">
                <div><h3>Portfólio</h3><p>Trabalhos apresentados pelo prestador.</p></div>
              </div>
              <PaginatedList
                className="portfolio-showcase"
                items={portfolio}
                label="Paginação do portfólio"
                renderItem={(item) => (
                  <article key={item.id}>
                    {item.image_url ? <img src={item.image_url} alt={`Trabalho ${item.title}`} loading="lazy" /> : <span className="portfolio-placeholder"><Images size={24} /></span>}
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                      {item.project_url && <a href={item.project_url} target="_blank" rel="noreferrer">Ver referência <ExternalLink size={14} /></a>}
                    </div>
                  </article>
                )}
              />
            </section>
          )}
          <section className="provider-detail-columns"><div><h3>Disponibilidade</h3>{availability.length ? availability.map((slot) => <span key={slot.weekday}>{weekDays[slot.weekday]} · {String(slot.start_time).slice(0, 5)} às {String(slot.end_time).slice(0, 5)}</span>) : <span>Consulte horários no agendamento.</span>}</div><div><h3>Avaliações recentes</h3>{reviews.length ? reviews.slice(0, 4).map((review) => <span key={review.id}><strong>{review.rating}/5 · {review.client_name}</strong>{review.comment || 'Sem comentário'}</span>) : <span>Ainda não há avaliações.</span>}</div></section>
        </div>
        <footer className="provider-profile-footer"><button type="button" onClick={onClose}>Voltar</button><button className="primary" type="button" onClick={() => { onClose(); onNavigate('services'); }}>Ver serviços no catálogo</button></footer>
      </section>
    </div>
  );
}

export function ProviderPortfolioPanel() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', imageUrl: '', projectUrl: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  async function load() { setLoading(true); try { setRows(await api('/providers/portfolio/mine')); setLastUpdated(new Date()); } catch (error) { setMessage(error.message); } finally { setLoading(false); } }
  useEffect(() => { load(); }, []);
  async function save(event) { event.preventDefault(); try { const result = await api('/providers/portfolio', { method: 'POST', body: JSON.stringify(form) }); setMessage(result.message); setForm({ title: '', description: '', imageUrl: '', projectUrl: '' }); await load(); } catch (error) { setMessage(error.message); } }
  async function remove(id) { try { const result = await api(`/providers/portfolio/${id}`, { method: 'DELETE' }); setMessage(result.message); await load(); } catch (error) { setMessage(error.message); } }
  return <><DashboardPageHeader icon={Images} eyebrow="Presença profissional" title="Meu portfólio" description="Apresente trabalhos reais para aumentar a confiança antes da contratação." lastUpdated={lastUpdated} refreshing={loading} onRefresh={load} /><MessageBanner message={message} /><div className="workspace-tool-layout"><section className="section active-section"><div className="section-heading compact-heading"><div><h2>Trabalhos publicados</h2><p>{rows.length} item(ns) visível(is) no perfil público.</p></div></div>  <PaginatedList className="portfolio-manager-list" items={rows} label="Paginação dos trabalhos publicados" emptyContent={<div className="empty">Use o formulário para adicionar seu primeiro trabalho.</div>} renderItem={(item) => <article key={item.id}>{item.image_url ? <img src={item.image_url} alt={item.title} /> : <span className="portfolio-placeholder"><Images size={22} /></span>}<div><strong>{item.title}</strong><p>{item.description}</p>{item.project_url && <a href={item.project_url} target="_blank" rel="noreferrer">Abrir referência <ExternalLink size={14} /></a>}</div><button className="icon-only danger" type="button" onClick={() => remove(item.id)} title="Remover trabalho"><Trash2 size={16} /></button></article>} /></section><form className="section workspace-tool-form" onSubmit={save}><div className="section-heading compact-heading"><div><h2>Novo trabalho</h2><p>Use links HTTPS de imagens hospedadas pela sua equipe.</p></div></div><label>Título<input required maxLength="120" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></label><label>Descrição<textarea required maxLength="700" rows="5" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} /></label><label>URL da imagem<input type="url" placeholder="https://..." value={form.imageUrl} onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))} /></label><label>URL de referência<input type="url" placeholder="https://..." value={form.projectUrl} onChange={(event) => setForm((current) => ({ ...current, projectUrl: event.target.value }))} /></label><button className="primary" type="submit">Publicar no portfólio</button></form></div></>;
}
