import React from 'react';
import { View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Chip, Empty, Info, Metric, Stat, Title } from '../../components/ui';
import { brl, labelStatus, payLabel, when } from '../../formatters.mjs';

export function ProviderOverviewScreen({ data, onNavigate, styles: s }) {
    const requests = data.requests || [];
    const services = data.services || [];
    const balance = data.payouts?.balance || {};
    const active = requests.filter((item) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status));
    const done = requests.filter((item) => item.status === 'CONCLUIDO');
    const net = requests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
    const next = active.filter((item) => item.scheduled_at).sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
    return <View style={s.stack}><Title title="Resumo do prestador" subtitle="Atendimentos, receita e próximos passos." /><View style={s.metricGrid}><Metric label="Serviços ativos" value={String(services.filter((item) => item.status === 'ATIVO').length)} /><Metric label="Em andamento" value={String(active.length)} /><Metric label="Receita líquida" value={brl(net)} tone="success" /><Metric label="Saldo" value={brl(balance.available_amount)} tone="success" /></View><Card><Text style={s.cardTitle}>{next ? 'Próximo cliente' : 'Pronto para receber pedidos'}</Text><Text style={s.body}>{next ? `${next.client_name} - ${next.service_title}` : 'Mantenha seus serviços ativos e acompanhe oportunidades pelo painel.'}</Text>{next ? <Info label="Quando" value={when(next.scheduled_at)} /> : null}<View style={s.actions}><Button variant="primary" onPress={() => onNavigate('requests')}>Solicitações</Button><Button variant="soft" onPress={() => onNavigate(done.length ? 'finance' : 'services')}>{done.length ? 'Financeiro' : 'Serviços'}</Button></View></Card></View>;
  }

export function ProviderGoalsScreen({ data, onNavigate, styles: s }) {
    const requests = data.requests || [];
    const services = data.services || [];
    const completed = requests.filter((item) => item.status === 'CONCLUIDO').length;
    const revenue = requests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
    const activeServices = services.filter((item) => item.status === 'ATIVO').length;
    const cards = [
      ['Concluir 10 atendimentos', completed, 10, 'requests'],
      ['Alcançar R$ 2.000 líquidos', revenue, 2000, 'finance'],
      ['Manter 3 serviços ativos', activeServices, 3, 'services']
    ];
    return <View style={s.stack}><Title title="Metas" subtitle="Acompanhe progresso comercial no celular." />{cards.map(([title, current, target, nextView]) => <Card key={title}><Text style={s.cardTitle}>{title}</Text><Info label="Progresso" value={`${Number(current).toFixed(current > 20 ? 2 : 0)} de ${target}`} /><View style={s.progress}><View style={[s.progressFill, { width: `${Math.min(100, (Number(current || 0) / Number(target || 1)) * 100)}%` }]} /></View><Button variant="soft" onPress={() => onNavigate(nextView)}>Abrir</Button></Card>)}</View>;
  }

export function ProviderPricingScreen({ data, styles: s }) {
    const services = data.services || [];
    const requests = data.requests || [];
    return <View style={s.stack}><Title title="Precificação" subtitle="Compare demanda, receita e sugestão de preço." />{services.length ? services.map((service) => {
      const serviceRequests = requests.filter((item) => item.service_id === service.id || item.service_title === service.title);
      const revenue = serviceRequests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
      const demand = serviceRequests.length;
      const suggested = Number(service.price || 0) * (demand >= 5 ? 1.12 : demand <= 1 ? 0.95 : 1);
      return <Card key={service.id}><Text style={s.cardTitle}>{service.title}</Text><Text style={s.muted}>{service.category_name}</Text><View style={s.metricGrid}><Stat label="Atual" value={brl(service.price)} /><Stat label="Sugerido" value={brl(suggested)} tone="success" /><Stat label="Pedidos" value={String(demand)} /><Stat label="Receita" value={brl(revenue)} /></View><Text style={s.small}>{demand >= 5 ? 'Boa demanda: pode testar reajuste.' : demand <= 1 ? 'Baixa demanda: revise descrição ou oferta.' : 'Preço em faixa saudável.'}</Text></Card>;
    }) : <Empty text="Cadastre serviços para analisar precificação." />}</View>;
  }

export function ProviderClientsScreen({ data, filter, setFilter, styles: s }) {
    const clients = Object.values((data.requests || []).reduce((acc, item) => {
      const key = item.client_name || 'Cliente';
      acc[key] = acc[key] || { name: key, requests: 0, completed: 0, pending: 0, revenue: 0, lastDate: item.scheduled_at || item.created_at, services: new Set() };
      acc[key].requests += 1;
      acc[key].completed += item.status === 'CONCLUIDO' ? 1 : 0;
      acc[key].pending += ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status) ? 1 : 0;
      acc[key].revenue += Number(item.provider_amount || 0);
      acc[key].services.add(item.service_title);
      if (new Date(item.scheduled_at || item.created_at || 0) > new Date(acc[key].lastDate || 0)) acc[key].lastDate = item.scheduled_at || item.created_at;
      return acc;
    }, {})).map((item) => ({ ...item, services: Array.from(item.services) })).sort((a, b) => b.revenue - a.revenue);
    const visible = clients.filter((item) => filter === 'RECORRENTES' ? item.requests > 1 : filter === 'PENDENTES' ? item.pending > 0 : true);
    return <View style={s.stack}><Title title="Clientes" subtitle="Carteira, recorrência e valor por cliente." /><View style={s.chips}>{['TODOS', 'RECORRENTES', 'PENDENTES'].map((item) => <Chip key={item} active={filter === item} onPress={() => setFilter(item)}>{item === 'TODOS' ? 'Todos' : item === 'RECORRENTES' ? 'Recorrentes' : 'Pendentes'}</Chip>)}</View>{visible.length ? visible.map((item) => <Card key={item.name}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.services.slice(0, 3).join(', ') || 'Sem serviço informado'}</Text><View style={s.metricGrid}><Stat label="Pedidos" value={String(item.requests)} /><Stat label="Concluídos" value={String(item.completed)} /><Stat label="Pendentes" value={String(item.pending)} tone={item.pending ? 'warning' : 'success'} /><Stat label="Receita" value={brl(item.revenue)} tone="success" /></View><Info label="Último atendimento" value={when(item.lastDate)} /></Card>) : <Empty text="Nenhum cliente neste filtro." />}</View>;
  }

export function ProviderFinanceScreen({ data, styles: s }) {
    const rows = data.requests || [];
    const balance = data.payouts?.balance || {};
    const gross = rows.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    const fees = rows.reduce((sum, item) => sum + Number(item.platform_fee || 0), 0);
    const net = rows.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
    return <View style={s.stack}><Title title="Financeiro" subtitle="Saldo disponível, taxas e repasses do prestador." /><View style={s.metricGrid}><Metric label="Disponível" value={brl(balance.available_amount)} tone="success" /><Metric label="Taxa pendente" value={brl(balance.pending_fee_amount)} tone="warning" /><Metric label="Líquido" value={brl(net)} /><Metric label="Taxas" value={brl(fees)} /></View><Card><Text style={s.cardTitle}>Resumo</Text><Info label="Volume bruto" value={brl(gross)} /><Info label="Repasse" value={brl(net)} /><Info label="Taxa plataforma" value={brl(fees)} /></Card>{rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.service_title}</Text><Info label="Cliente" value={item.client_name} /><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /><Info label="Taxa" value={brl(item.platform_fee)} /><Info label="Você recebe" value={brl(item.provider_amount)} /></Card>)}</View>;
  }
