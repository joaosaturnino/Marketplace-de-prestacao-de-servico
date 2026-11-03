import React from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, Chip, Empty, Info, Metric, Stat, Title } from '../../components/ui';
import { brl, labelStatus, payLabel, when } from '../../formatters.mjs';

export function ClientOverviewScreen({ data, favoriteIds, onNavigate, styles: s }) {
    const requests = data.requests || [];
    const services = data.services || [];
    const planInfo = data.plans || {};
    const active = requests.filter((item) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status));
    const pending = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');
    const next = active.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() >= Date.now()).sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
    const recommended = [...services].sort((a, b) => Number(b.is_verified || 0) - Number(a.is_verified || 0) || Number(b.rating || 0) - Number(a.rating || 0)).slice(0, 3);
    return <View style={s.stack}><Title title="Resumo do cliente" subtitle="Atalhos, pendências e próximas contratações." /><View style={s.metricGrid}><Metric label="Em andamento" value={String(active.length)} /><Metric label="Pendências" value={String(pending.length)} tone={pending.length ? 'warning' : 'success'} /><Metric label="Favoritos" value={String(favoriteIds.length)} /><Metric label="Plano" value={planInfo.subscription?.name || 'Gratuito'} /></View><Card><Text style={s.cardTitle}>{next ? 'Próximo atendimento' : 'Próximo passo'}</Text><Text style={s.body}>{next ? `${next.service_title} com ${next.provider_name}` : 'Busque um serviço, salve favoritos e acompanhe tudo pelo celular.'}</Text>{next ? <Info label="Quando" value={when(next.scheduled_at)} /> : null}<View style={s.actions}><Button variant="primary" onPress={() => onNavigate('services')}>Buscar</Button><Button variant="soft" onPress={() => onNavigate(active.length ? 'requests' : 'plans')}>{active.length ? 'Solicitações' : 'Planos'}</Button></View></Card><Text style={s.sectionTitle}>Recomendados</Text>{recommended.length ? recommended.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.provider_name} - {brl(item.price)}</Text>{item.is_verified ? <Badge tone="success">Verificado</Badge> : null}</Card>) : <Empty text="Nenhuma recomendação disponível." />}</View>;
  }

export function ClientRoutineScreen({ data, favoriteIds, onNavigate, styles: s }) {
    const requests = data.requests || [];
    const plans = data.plans || {};
    const pendingPayments = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE').length;
    const billings = (plans.billings || []).filter((item) => item.status === 'PENDENTE').length;
    const reviews = requests.filter((item) => item.status === 'CONCLUIDO' && !item.review_rating).length;
    const tasks = [
      ['Perfil atualizado', 'Mantenha telefone e endereço revisados.', 'profile'],
      ['Pagamentos e boletos', `${pendingPayments + billings} pendência(s) financeira(s).`, 'boletos'],
      ['Avaliações', `${reviews} atendimento(s) podem receber avaliação.`, 'requests'],
      ['Favoritos', `${favoriteIds.length} serviço(s) salvo(s).`, 'services']
    ];
    return <View style={s.stack}><Title title="Minha rotina" subtitle="Checklist rápido para manter sua conta organizada." />{tasks.map(([title, detail, target]) => <Card key={title}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{detail}</Text></View><Button variant="soft" onPress={() => onNavigate(target)}>Abrir</Button></View></Card>)}</View>;
  }

export function ClientBudgetScreen({ data, styles: s }) {
    const paid = (data.requests || []).filter((item) => item.payment_status === 'PAGO');
    const total = paid.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    const byService = Object.values(paid.reduce((acc, item) => {
      const key = item.service_title || 'Serviço';
      acc[key] = acc[key] || { title: key, count: 0, amount: 0 };
      acc[key].count += 1;
      acc[key].amount += Number(item.total_amount || 0);
      return acc;
    }, {})).sort((a, b) => b.amount - a.amount);
    return <View style={s.stack}><Title title="Gastos" subtitle="Controle quanto você já contratou em serviços." /><View style={s.metricGrid}><Metric label="Total pago" value={brl(total)} tone="success" /><Metric label="Contratações" value={String(paid.length)} /></View>{byService.length ? byService.map((item) => <Card key={item.title}><Text style={s.cardTitle}>{item.title}</Text><Info label="Contratações" value={String(item.count)} /><Info label="Total" value={brl(item.amount)} /></Card>) : <Empty text="Nenhum gasto pago encontrado." />}</View>;
  }

export function ClientAgendaScreen({ data, filter, setFilter, styles: s }) {
    const scheduled = (data.requests || []).filter((item) => item.scheduled_at);
    const buckets = {
      PROXIMOS: scheduled.filter((item) => new Date(item.scheduled_at).getTime() >= Date.now() && item.status !== 'CANCELADO').sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)),
      ATRASADOS: scheduled.filter((item) => new Date(item.scheduled_at).getTime() < Date.now() && ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status)),
      CONCLUIDOS: scheduled.filter((item) => item.status === 'CONCLUIDO'),
      TODOS: scheduled
    };
    const rows = buckets[filter] || buckets.PROXIMOS;
    return <View style={s.stack}><Title title="Agenda" subtitle="Linha do tempo dos seus atendimentos." /><View style={s.chips}>{['PROXIMOS', 'ATRASADOS', 'CONCLUIDOS', 'TODOS'].map((item) => <Chip key={item} active={filter === item} onPress={() => setFilter(item)}>{item === 'PROXIMOS' ? 'Próximos' : item === 'ATRASADOS' ? 'Atrasados' : item === 'CONCLUIDOS' ? 'Concluídos' : 'Todos'}</Chip>)}</View>{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{item.provider_name}</Text></View><Badge>{labelStatus(item.status)}</Badge></View><Info label="Quando" value={when(item.scheduled_at)} /><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /></Card>) : <Empty text="Nenhum atendimento neste filtro." />}</View>;
  }
