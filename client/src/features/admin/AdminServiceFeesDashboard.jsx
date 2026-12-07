import { Save, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { PaginatedList } from '../../components/PaginatedList.jsx';

function FeeRateRow({ id, title, detail, value, placeholder, onChange, onSave, onReset, saving, resetDisabled }) {
  return (
    <article>
      <div><strong>{title}</strong><span>{detail}</span></div>
      <label htmlFor={id}>Taxa (%)</label>
      <input
        id={id}
        type="number"
        min="0"
        max="100"
        step="0.01"
        inputMode="decimal"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button className="primary" type="button" disabled={saving} onClick={onSave}>
        <Save size={15} /> {saving ? 'Salvando' : 'Salvar'}
      </button>
      {onReset && (
        <button type="button" disabled={saving || resetDisabled} onClick={onReset}>
          Usar padrão
        </button>
      )}
    </article>
  );
}

function FeeRateSection({ title, description, children }) {
  return (
    <section className="service-fee-rules">
      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      {children}
    </section>
  );
}

export function AdminServiceFeesDashboard({ users, categories, onChanged }) {
  const [platformRate, setPlatformRate] = useState('');
  const [categoryRates, setCategoryRates] = useState({});
  const [providerRates, setProviderRates] = useState({});
  const [serviceRates, setServiceRates] = useState({});
  const [search, setSearch] = useState('');
  const [savingKey, setSavingKey] = useState('');
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);

  const providers = useMemo(() => users.filter((user) => user.role === 'PRESTADOR'), [users]);
  const services = useMemo(
    () => providers.flatMap((provider) => (provider.services || []).map((service) => ({
      ...service,
      provider_name: provider.name,
      provider_email: provider.email
    }))),
    [providers]
  );
  const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR');
  const matchesSearch = (...values) => !normalizedSearch || values.some((value) => (
    String(value || '').toLocaleLowerCase('pt-BR').includes(normalizedSearch)
  ));
  const visibleCategories = categories.filter((category) => matchesSearch(category.name, category.description));
  const visibleProviders = providers.filter((provider) => matchesSearch(provider.name, provider.email, provider.service_types));
  const visibleServices = services.filter((service) => matchesSearch(
    service.title,
    service.category_name,
    service.provider_name,
    service.provider_email
  ));

  useEffect(() => {
    let active = true;
    api('/workspace/settings')
      .then((settings) => {
        if (active) setPlatformRate(settings.service_fee_rate == null ? '' : String(settings.service_fee_rate));
      })
      .catch((error) => {
        if (active) {
          setMessage(error.message);
          setMessageIsError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setCategoryRates(Object.fromEntries(categories.map((category) => [
      category.id,
      category.service_fee_rate == null ? '' : String(category.service_fee_rate)
    ])));
  }, [categories]);

  useEffect(() => {
    setProviderRates(Object.fromEntries(providers.map((provider) => [
      provider.id,
      provider.service_fee_rate == null ? '' : String(provider.service_fee_rate)
    ])));
    setServiceRates(Object.fromEntries(services.map((service) => [
      service.id,
      service.service_fee_rate == null ? '' : String(service.service_fee_rate)
    ])));
  }, [providers, services]);

  async function updateRate(key, endpoint, rate, fallbackMessage) {
    setSavingKey(key);
    setMessage('');
    setMessageIsError(false);
    try {
      const result = await api(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({ serviceFeeRate: rate })
      });
      setMessage(result.message || fallbackMessage);
      if (key === 'platform') setPlatformRate(rate.toFixed(2));
      await onChanged();
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setSavingKey('');
    }
  }

  function saveDraft(key, endpoint, draft, fallbackMessage) {
    if (typeof draft !== 'string' || !draft.trim()) {
      setMessage('Informe uma taxa entre 0% e 100%.');
      setMessageIsError(true);
      return;
    }
    const rate = Number(draft);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setMessage('Informe uma taxa entre 0% e 100%.');
      setMessageIsError(true);
      return;
    }
    updateRate(key, endpoint, rate, fallbackMessage);
  }

  return (
    <section className="section active-section">
      <label className="table-search">
        <Search size={17} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar categoria, prestador ou serviço"
          aria-label="Buscar taxa por categoria, prestador ou serviço"
        />
      </label>

      {message && <div className={messageIsError ? 'error' : 'notice'} role={messageIsError ? 'alert' : 'status'}>{message}</div>}

      <FeeRateSection
        title="Taxa padrão da plataforma"
        description="Usada quando o serviço, a categoria e o prestador não têm uma taxa própria."
      >
        <FeeRateRow
          id="platform-service-fee"
          title="Padrão da plataforma"
          detail="Último nível de fallback"
          value={platformRate}
          placeholder="Ex.: 12,00"
          onChange={setPlatformRate}
          onSave={() => saveDraft('platform', '/workspace/settings/service-fee', platformRate, 'Taxa padrão da plataforma atualizada.')}
          saving={Boolean(savingKey)}
        />
      </FeeRateSection>

      <FeeRateSection
        title="Taxas por categoria"
        description="Aplicadas aos serviços da categoria, exceto quando houver uma taxa específica no serviço."
      >
        <PaginatedList
          items={visibleCategories}
          className="fee-rate-list"
          label="Paginação de taxas por categoria"
          emptyContent={<p className="empty">Nenhuma categoria encontrada.</p>}
          renderItem={(category) => (
          <FeeRateRow
            key={category.id}
            id={`category-service-fee-${category.id}`}
            title={category.name}
            detail={category.description || 'Categoria sem descrição'}
            value={categoryRates[category.id] ?? ''}
            placeholder="Usar taxas alternativas"
            onChange={(value) => setCategoryRates((current) => ({ ...current, [category.id]: value }))}
            onSave={() => saveDraft(`category-${category.id}`, `/categories/${category.id}`, categoryRates[category.id] ?? '', 'Taxa da categoria atualizada.')}
            onReset={() => updateRate(`category-${category.id}`, `/categories/${category.id}`, null, 'Taxa da categoria removida.')}
            saving={Boolean(savingKey)}
            resetDisabled={category.service_fee_rate == null}
          />
          )}
        />
      </FeeRateSection>

      <FeeRateSection
        title="Taxas por prestador"
        description="Uma taxa personalizada para os serviços do prestador, abaixo das exceções por serviço e categoria."
      >
        <PaginatedList
          items={visibleProviders}
          className="fee-rate-list"
          label="Paginação de taxas por prestador"
          emptyContent={<p className="empty">Nenhum prestador encontrado.</p>}
          renderItem={(provider) => (
          <FeeRateRow
            key={provider.id}
            id={`provider-service-fee-${provider.id}`}
            title={provider.name}
            detail={provider.service_types || provider.email}
            value={providerRates[provider.id] ?? ''}
            placeholder="Usar taxas alternativas"
            onChange={(value) => setProviderRates((current) => ({ ...current, [provider.id]: value }))}
            onSave={() => saveDraft(`provider-${provider.id}`, `/admin/providers/${provider.id}/service-fee`, providerRates[provider.id] ?? '', 'Taxa do prestador atualizada.')}
            onReset={() => updateRate(`provider-${provider.id}`, `/admin/providers/${provider.id}/service-fee`, null, 'Taxa personalizada removida.')}
            saving={Boolean(savingKey)}
            resetDisabled={provider.service_fee_rate == null}
          />
          )}
        />
      </FeeRateSection>

      <FeeRateSection
        title="Taxas por serviço"
        description="Exceções individuais. Salvar também aplica a taxa a serviços similares da mesma categoria; remover a exceção altera somente este serviço."
      >
        <PaginatedList
          items={visibleServices}
          className="fee-rate-list"
          label="Paginação de taxas por serviço"
          emptyContent={<p className="empty">Nenhum serviço encontrado.</p>}
          renderItem={(service) => (
          <FeeRateRow
            key={service.id}
            id={`service-fee-${service.id}`}
            title={service.title}
            detail={`${service.category_name} · ${service.provider_name} · ${service.status}`}
            value={serviceRates[service.id] ?? ''}
            placeholder="Usar taxas alternativas"
            onChange={(value) => setServiceRates((current) => ({ ...current, [service.id]: value }))}
            onSave={() => saveDraft(`service-${service.id}`, `/admin/services/${service.id}/service-fee`, serviceRates[service.id] ?? '', 'Taxa do serviço atualizada.')}
            onReset={() => updateRate(`service-${service.id}`, `/admin/services/${service.id}/service-fee`, null, 'Taxa específica removida.')}
            saving={Boolean(savingKey)}
            resetDisabled={service.service_fee_rate == null}
          />
          )}
        />
      </FeeRateSection>
    </section>
  );
}
