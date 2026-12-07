import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Chip, Empty, Field, Info, Metric, Title } from '../../components/ui';
import { brl, labelStatus, payLabel, valueOr, when } from '../../formatters.mjs';
import { parseWithdrawalAmount } from '../../payout-validation.mjs';

export function ClientServicesScreen({ data, search, setSearch, category, setCategory, maxPrice, setMaxPrice, city, setCity, minimumRating, setMinimumRating, serviceSort, setServiceSort, verifiedOnly, setVerifiedOnly, favoritesOnly, setFavoritesOnly, favoriteIds, setFavoriteIds, onSelect, styles: s }) {
    const services = data.services || [];
    const categories = data.categories || [];
    const [visibleCount, setVisibleCount] = useState(12);
    const filtered = services.filter((item) => {
      const haystack = `${item.title} ${item.description} ${item.provider_name} ${item.category_name}`.toLocaleLowerCase('pt-BR');
      const favoriteMatch = !favoritesOnly || favoriteIds.includes(item.id);
      const priceMatch = !maxPrice || Number(item.price || 0) <= Number(maxPrice || 0);
      const verifiedMatch = !verifiedOnly || Boolean(item.is_verified);
      const cityMatch = !city.trim() || `${item.city || ''} ${item.state || ''}`.toLocaleLowerCase('pt-BR').includes(city.trim().toLocaleLowerCase('pt-BR'));
      const ratingMatch = !minimumRating || Number(item.rating || 0) >= Number(minimumRating);
      return haystack.includes(search.toLocaleLowerCase('pt-BR')) && (!category || item.category_name === category) && favoriteMatch && priceMatch && verifiedMatch && cityMatch && ratingMatch;
    });
    const sorted = [...filtered].sort((a, b) => {
      if (serviceSort === 'PRECO') return Number(a.price || 0) - Number(b.price || 0);
      if (serviceSort === 'AVALIACAO') return Number(b.rating || 0) - Number(a.rating || 0);
      return Number(b.is_verified || 0) - Number(a.is_verified || 0) || Number(b.rating || 0) - Number(a.rating || 0);
    });
    const visibleServices = sorted.slice(0, visibleCount);
    const hasFilters = Boolean(search || category || maxPrice || city || minimumRating || verifiedOnly || favoritesOnly);
    useEffect(() => setVisibleCount(12), [search, category, maxPrice, city, minimumRating, verifiedOnly, favoritesOnly, serviceSort]);
    const toggleFavorite = (id) => setFavoriteIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    return (
      <View style={s.stack}>
        <Title title="Buscar serviços" subtitle="Compare preço, avaliações, localização e disponibilidade." />
        <Field label="Pesquisar" value={search} onChangeText={setSearch} placeholder="Serviço, descrição ou prestador" />
        <View style={s.twoCols}>
          <Field label="Preço máximo" value={maxPrice} onChangeText={setMaxPrice} keyboardType="decimal-pad" placeholder="R$" />
          <Field label="Cidade ou UF" value={city} onChangeText={setCity} placeholder="Ex.: São Paulo, SP" />
        </View>
        <View style={s.field}>
          <Text style={s.label}>Nota mínima</Text>
          <View style={s.chips}>
            {[['', 'Qualquer'], ['3', '3+'], ['4', '4+'], ['4.5', '4,5+']].map(([value, label]) => (
              <Chip key={value || 'any'} active={minimumRating === value} onPress={() => setMinimumRating(value)}>{label}</Chip>
            ))}
          </View>
        </View>
        <View style={s.chips}>
          <Chip active={verifiedOnly} onPress={() => setVerifiedOnly(!verifiedOnly)}>Verificados</Chip>
          <Chip active={favoritesOnly} onPress={() => setFavoritesOnly(!favoritesOnly)}>Favoritos</Chip>
        </View>
        <View style={s.field}>
          <Text style={s.label}>Ordenar por</Text>
          <View style={s.chips}>
            {[['RELEVANCIA', 'Relevância'], ['PRECO', 'Menor preço'], ['AVALIACAO', 'Melhor avaliação']].map(([value, label]) => (
              <Chip key={value} active={serviceSort === value} onPress={() => setServiceSort(value)}>{label}</Chip>
            ))}
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          <Chip active={!category} onPress={() => setCategory('')}>Todas</Chip>
          {categories.map((item) => <Chip key={item.id} active={category === item.name} onPress={() => setCategory(item.name)}>{item.name}</Chip>)}
        </ScrollView>
        <View style={s.rowBetween}>
          <Text style={s.small}>{sorted.length} serviço(s) encontrado(s)</Text>
          {hasFilters ? <Button variant="ghost" onPress={() => { setSearch(''); setCategory(''); setMaxPrice(''); setCity(''); setMinimumRating(''); setVerifiedOnly(false); setFavoritesOnly(false); }}>Limpar filtros</Button> : null}
        </View>
        {visibleServices.length ? visibleServices.map((item) => (
          <Card key={item.id}>
            <View style={s.cardHead}>
              <View style={s.fill}>
                <Text style={s.small}>{item.category_name}</Text>
                <Text style={s.cardTitle}>{item.title}</Text>
                <Text style={s.muted}>{item.provider_name}</Text>
              </View>
              <Badge tone="primary">{brl(item.price)}</Badge>
            </View>
            <Text style={s.body}>{item.description}</Text>
            <View style={s.chips}>
              {item.is_verified ? <Badge tone="success">Verificado</Badge> : null}
              {Number(item.rating || 0) > 0 ? <Badge>{`${Number(item.rating).toFixed(1)}/5`}</Badge> : <Badge>Sem avaliações</Badge>}
            </View>
            <Info label="Local" value={`${valueOr(item.city)} / ${valueOr(item.state)}`} />
            <Info label="Duração" value={`${item.duration_minutes || 60} min`} />
            <View style={s.actions}>
              <Button variant="soft" onPress={() => toggleFavorite(item.id)}>{favoriteIds.includes(item.id) ? 'Remover favorito' : 'Favoritar'}</Button>
              <Button variant="primary" onPress={() => onSelect(item)}>Solicitar</Button>
            </View>
          </Card>
        )) : <Empty text={services.length ? 'Nenhum serviço encontrado. Ajuste ou limpe os filtros.' : 'Não há serviços ativos no momento.'} />}
        {sorted.length > visibleCount ? <Button variant="soft" onPress={() => setVisibleCount((current) => current + 12)}>Carregar mais serviços</Button> : null}
      </View>
    );
  }


export function RequestsScreen({ data, role, onConfirmPayment, onPatchRequest, enableDemoPayments = false, styles: s }) {
    const rows = data.requests || [];
    return <View style={s.stack}><Title title="Solicitações" subtitle={role === 'PRESTADOR' ? 'Nome do cliente, data, horário, endereço e valores.' : 'Acompanhe pagamento e execução do serviço.'} />{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{role === 'PRESTADOR' ? `Cliente: ${item.client_name}` : `Prestador: ${item.provider_name}`}</Text></View><Badge tone={item.status === 'CONCLUIDO' ? 'success' : item.status === 'CANCELADO' ? 'danger' : 'neutral'}>{labelStatus(item.status)}</Badge></View><Info label="Data e horário" value={when(item.scheduled_at)} /><Info label="Endereço" value={valueOr(item.address)} /><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} />{Number(item.discount_amount || 0) > 0 ? <><Info label={`Cupom ${item.coupon_code || ''}`} value={`- ${brl(item.discount_amount)}`} /><Info label="Subtotal" value={brl(item.subtotal_amount)} /></> : null}<Info label="Valor" value={brl(item.total_amount)} />{role === 'PRESTADOR' ? <><Info label="Percentual da taxa" value={`${Number(item.service_fee_rate || 0).toFixed(2)}%`} /><Info label="Taxa" value={brl(item.platform_fee)} /><Info label="Recebe" value={brl(item.provider_amount)} /></> : null}{item.notes ? <Text style={s.body}>Obs.: {item.notes}</Text> : null}<View style={s.actions}>{role === 'CLIENTE' && enableDemoPayments && item.payment_provider === 'DEMO' && ['PIX', 'BOLETO'].includes(item.payment_method) && item.payment_status !== 'PAGO' ? <Button variant="primary" onPress={() => onConfirmPayment(item.id)}>Confirmar pagamento de demonstração</Button> : null}{role === 'CLIENTE' && !['CONCLUIDO', 'CANCELADO'].includes(item.status) ? <Button variant="danger" onPress={() => onPatchRequest(item.id, 'CANCELADO')}>Cancelar</Button> : null}{role === 'PRESTADOR' && item.status === 'SOLICITADO' ? <Button variant="primary" onPress={() => onPatchRequest(item.id, 'ACEITO')}>Aceitar</Button> : null}{role === 'PRESTADOR' && item.status === 'ACEITO' ? <Button variant="primary" onPress={() => onPatchRequest(item.id, 'EM_ANDAMENTO')}>Iniciar</Button> : null}{role === 'PRESTADOR' && item.status === 'EM_ANDAMENTO' ? <Button variant="primary" onPress={() => onPatchRequest(item.id, 'CONCLUIDO')}>Finalizar</Button> : null}</View></Card>) : <Empty text="Nenhuma solicitação encontrada." />}</View>;
  }

export function PaymentsScreen({ data, styles: s }) {
    const rows = data.requests || [];
    return <View style={s.stack}><Title title="Pagamentos" subtitle="PIX, boleto, cartão e dinheiro direto com o prestador." />{rows.map((item) => <Card key={item.id}><View style={s.cardHead}><Text style={s.cardTitle}>{item.service_title}</Text><Badge tone={item.payment_status === 'PAGO' ? 'success' : 'neutral'}>{labelStatus(item.payment_status)}</Badge></View><Info label="Forma" value={payLabel(item.payment_method)} /><Info label="Valor" value={brl(item.total_amount)} />{item.pix_qr_payload && item.payment_status !== 'PAGO' ? <View style={s.pixBox}><View style={s.qr}><Text style={s.qrText}>PIX</Text><Text style={s.qrText}>####</Text><Text style={s.qrText}>####</Text></View><Text style={s.small}>PIX copia e cola</Text><Text style={s.body}>{item.pix_qr_payload}</Text></View> : null}{item.boleto_digitable_line && item.payment_status !== 'PAGO' ? <View style={s.pixBox}><Text style={s.small}>Linha digitável do boleto</Text><Text style={s.body}>{item.boleto_digitable_line}</Text><Info label="Vencimento" value={when(item.boleto_due_date)} /></View> : null}</Card>)}{!rows.length ? <Empty text="Nenhum pagamento encontrado." /> : null}</View>;
  }

export function BoletosScreen({ data, user, onConfirmPayment, enableDemoPayments = false, styles: s }) {
    const serviceRows = (data.requests || []).filter((item) => item.payment_method === 'BOLETO' && item.boleto_digitable_line);
    const total = serviceRows.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    return <View style={s.stack}><Title title="Boletos" subtitle="Cobranças emitidas para serviços contratados." /><Card><Text style={s.cardTitle}>Resumo</Text><Info label="Total" value={brl(total)} /><Info label="Pendentes" value={String(serviceRows.filter((item) => item.payment_status === 'PENDENTE').length)} /></Card>{serviceRows.length ? <Text style={s.sectionTitle}>Boletos de serviços</Text> : null}{serviceRows.map((item) => <Card key={`service-${item.id}`}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>Boleto do serviço</Text></View><Badge>{labelStatus(item.payment_status)}</Badge></View><Info label="Valor" value={brl(item.total_amount)} /><Info label="Vencimento" value={valueOr(item.boleto_due_date)} /><Text style={s.small}>Linha digitável: {valueOr(item.boleto_digitable_line)}</Text>{enableDemoPayments && item.payment_provider === 'DEMO' && item.payment_status !== 'PAGO' && user.role === 'CLIENTE' ? <Button variant="primary" onPress={() => onConfirmPayment(item.id)}>Confirmar boleto de demonstração</Button> : null}</Card>)}{!serviceRows.length ? <Empty text="Nenhum boleto de serviço encontrado." /> : null}</View>;
  }

export function ProviderServicesScreen({ data, serviceForm, setServiceForm, onSave, onToggle, styles: s }) {
    const rows = data.services || [];
    const cats = data.categories || [];
    const set = (field, value) => setServiceForm((cur) => ({ ...cur, [field]: value }));
    return <View style={s.stack}><Title title="Meus serviços" subtitle="Cadastre, pause e acompanhe seus serviços." /><Card><Text style={s.cardTitle}>Novo serviço</Text><View style={s.field}><Text style={s.label}>Categoria</Text><View style={s.chips}>{cats.map((item) => <Chip key={item.id} active={String(serviceForm.categoryId) === String(item.id)} onPress={() => set('categoryId', String(item.id))}>{item.name}</Chip>)}</View></View><Field label="Título" value={serviceForm.title} onChangeText={(v) => set('title', v)} /><Field label="Descrição" value={serviceForm.description} onChangeText={(v) => set('description', v)} multiline /><View style={s.twoCols}><Field label="Preço" value={serviceForm.price} onChangeText={(v) => set('price', v)} keyboardType="decimal-pad" /><Field label="Minutos" value={serviceForm.durationMinutes} onChangeText={(v) => set('durationMinutes', v)} keyboardType="numeric" /></View><Button variant="primary" disabled={!serviceForm.categoryId} onPress={onSave}>Cadastrar serviço</Button></Card>{rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.category_name}</Text></View><Badge tone={item.status === 'ATIVO' ? 'success' : 'neutral'}>{labelStatus(item.status)}</Badge></View><Text style={s.body}>{item.description}</Text><Info label="Preço" value={brl(item.price)} /><Button variant="soft" onPress={() => onToggle(item)}>{item.status === 'ATIVO' ? 'Pausar' : 'Ativar'}</Button></Card>)}</View>;
  }


export function PayoutsScreen({ data, payout, setPayout, withdrawAmount, setWithdrawAmount, onSave, onWithdraw, styles: s }) {
    const account = data.payouts?.account;
    const balance = data.payouts?.balance || {};
    const rows = data.payouts?.withdrawals || [];
    const available = Number(balance.available_amount || 0);
    const pendingFees = Number(balance.pending_fee_amount || 0);
    const amount = parseWithdrawalAmount(withdrawAmount);
    const [historyFilter, setHistoryFilter] = useState('TODOS');
    const [saving, setSaving] = useState(false);
    const [withdrawing, setWithdrawing] = useState(false);
    const savedAccountMatchesDraft = Boolean(account)
      && payout.payoutMethod === account.payout_method
      && String(payout.pixKey || '') === String(account.pix_key || '')
      && String(payout.bankName || '') === String(account.bank_name || '')
      && String(payout.agency || '') === String(account.agency || '')
      && String(payout.accountNumber || '') === String(account.account_number || '')
      && String(payout.accountType || 'CORRENTE') === String(account.account_type || 'CORRENTE')
      && String(payout.holderName || '') === String(account.holder_name || '')
      && String(payout.document || '') === String(account.document || '');
    const canWithdraw = savedAccountMatchesDraft && pendingFees <= 0 && amount !== null && amount <= available;
    const filteredRows = rows.filter((item) => {
      if (historyFilter === 'ABERTOS') return ['SOLICITADO', 'PROCESSANDO'].includes(item.status);
      if (historyFilter === 'FINALIZADOS') return ['PAGO', 'RECUSADO'].includes(item.status);
      return true;
    });
    const set = (field, value) => setPayout((cur) => ({ ...cur, [field]: value }));
    const saveAccount = async () => {
      setSaving(true);
      try {
        await onSave();
      } finally {
        setSaving(false);
      }
    };
    const requestWithdrawal = async () => {
      setWithdrawing(true);
      try {
        await onWithdraw();
      } finally {
        setWithdrawing(false);
      }
    };

    return (
      <View style={s.stack}>
        <Title title="Saques" subtitle="Acompanhe seu saldo, gerencie a conta de recebimento e solicite retiradas." />
        <View style={s.metricGrid}>
          <Metric label="Disponível para saque" value={brl(available)} tone="success" />
          <Metric label="Taxas pendentes" value={brl(pendingFees)} tone={pendingFees > 0 ? 'warning' : 'success'} />
          <Metric label="Solicitações" value={String(rows.length)} />
        </View>

        <Card>
          <View style={s.cardHead}>
            <View style={s.fill}>
              <Text style={s.cardTitle}>Conta de recebimento</Text>
              <Text style={s.small}>Os dados salvos serão usados pelo administrador para processar o repasse.</Text>
            </View>
            <Badge tone={account ? 'success' : 'warning'}>{account ? 'Cadastrada' : 'Pendente'}</Badge>
          </View>
          <View style={s.chips}>
            <Chip active={payout.payoutMethod === 'PIX'} onPress={() => set('payoutMethod', 'PIX')}>PIX</Chip>
            <Chip active={payout.payoutMethod === 'CONTA_BANCARIA'} onPress={() => set('payoutMethod', 'CONTA_BANCARIA')}>Conta bancária</Chip>
          </View>
          {payout.payoutMethod === 'PIX' ? (
            <Field label="Chave PIX" value={payout.pixKey} onChangeText={(value) => set('pixKey', value)} placeholder="CPF, e-mail, telefone ou chave aleatória" />
          ) : (
            <>
              <Field label="Banco" value={payout.bankName} onChangeText={(value) => set('bankName', value)} />
              <View style={s.twoCols}>
                <Field label="Agência" value={payout.agency} onChangeText={(value) => set('agency', value)} />
                <Field label="Conta" value={payout.accountNumber} onChangeText={(value) => set('accountNumber', value)} />
              </View>
              <View style={s.chips}>
                <Chip active={payout.accountType === 'CORRENTE'} onPress={() => set('accountType', 'CORRENTE')}>Corrente</Chip>
                <Chip active={payout.accountType === 'POUPANCA'} onPress={() => set('accountType', 'POUPANCA')}>Poupança</Chip>
              </View>
            </>
          )}
          <View style={s.twoCols}>
            <Field label="Titular" value={payout.holderName} onChangeText={(value) => set('holderName', value)} />
            <Field label="CPF/CNPJ" value={payout.document} onChangeText={(value) => set('document', value)} keyboardType="number-pad" />
          </View>
          <Button variant="primary" disabled={saving} onPress={saveAccount}>{saving ? 'Salvando...' : 'Salvar conta de recebimento'}</Button>
        </Card>

        <Card>
          <View style={s.cardHead}>
            <View style={s.fill}>
              <Text style={s.cardTitle}>Solicitar saque</Text>
              <Text style={s.small}>{account?.payout_method === 'CONTA_BANCARIA' ? 'Destino: conta bancária salva' : account ? 'Destino: PIX salvo' : 'Cadastre uma conta antes de solicitar.'}</Text>
            </View>
            {account ? <Badge tone="primary">{account.payout_method === 'CONTA_BANCARIA' ? 'Conta bancária' : 'PIX'}</Badge> : null}
          </View>
          <Field label="Valor" value={withdrawAmount} onChangeText={setWithdrawAmount} keyboardType="decimal-pad" placeholder="0,00" />
          <View style={s.rowBetween}>
            <Text style={s.small}>Saldo disponível: {brl(available)}</Text>
            <Button variant="soft" disabled={available <= 0} onPress={() => setWithdrawAmount(available.toFixed(2).replace('.', ','))}>Usar saldo</Button>
          </View>
          {pendingFees > 0 ? <Text style={s.tone_warning}>Resolva as taxas pendentes antes de solicitar um saque.</Text> : null}
          {account && !savedAccountMatchesDraft ? <Text style={s.tone_warning}>Salve os dados atualizados antes de solicitar o saque.</Text> : null}
          {amount !== null && amount > available ? <Text style={s.tone_warning}>O valor excede o saldo disponível.</Text> : null}
          <Button variant="primary" disabled={!canWithdraw || withdrawing} onPress={requestWithdrawal}>{withdrawing ? 'Enviando solicitação...' : 'Solicitar saque'}</Button>
        </Card>

        <Card>
          <View style={s.cardHead}>
            <Text style={s.cardTitle}>Histórico de saques</Text>
            <Badge>{rows.length}</Badge>
          </View>
          <View style={s.chips}>
            {[
              ['TODOS', 'Todos'],
              ['ABERTOS', 'Em andamento'],
              ['FINALIZADOS', 'Finalizados']
            ].map(([value, label]) => (
              <Chip key={value} active={historyFilter === value} onPress={() => setHistoryFilter(value)}>{label}</Chip>
            ))}
          </View>
          {filteredRows.length ? filteredRows.map((item) => (
            <View key={item.id} style={s.payoutHistoryItem}>
              <View style={s.fill}>
                <Text style={s.cardTitle}>{brl(item.amount)}</Text>
                <Text style={s.small}>{item.method === 'PIX' ? 'PIX' : 'Conta bancária'} · {when(item.created_at)}</Text>
              </View>
              <Badge tone={item.status === 'PAGO' ? 'success' : item.status === 'RECUSADO' ? 'danger' : 'warning'}>{labelStatus(item.status)}</Badge>
            </View>
          )) : <Empty text={rows.length ? 'Nenhum saque neste filtro.' : 'Você ainda não solicitou saques.'} />}
        </Card>
      </View>
    );
  }

export function ReviewsScreen({ data, styles: s }) {
    const rows = data.reviews || [];
    return <View style={s.stack}><Title title="Avaliações" subtitle="Feedbacks recebidos dos clientes." />{rows.length ? rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{`Nota ${Number(item.rating || 0).toFixed(1)}/5`}</Text><Text style={s.body}>{valueOr(item.comment, 'Sem comentário')}</Text><Text style={s.small}>{item.client_name} - {item.service_title}</Text></Card>) : <Empty text="Ainda não há avaliações." />}</View>;
  }

export function ProviderAgendaScreen({ data, styles: s }) {
    const rows = (data.requests || []).filter((item) => item.status !== 'CANCELADO');
    return <View style={s.stack}><Title title="Agenda" subtitle="Serviços programados por data e endereço." />{rows.length ? rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.service_title}</Text><Info label="Cliente" value={item.client_name} /><Info label="Quando" value={when(item.scheduled_at)} /><Info label="Endereço" value={valueOr(item.address)} /><Badge>{labelStatus(item.status)}</Badge></Card>) : <Empty text="Agenda vazia." />}</View>;
  }
