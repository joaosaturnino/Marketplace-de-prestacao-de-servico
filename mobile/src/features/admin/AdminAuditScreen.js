import React from 'react';
import { View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Empty, Info, Title } from '../../components/ui';

function when(value) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

const valueOr = (value, fallback = 'Não informado') => value === null || value === undefined || value === '' ? fallback : String(value);

export function AdminAuditScreen({ data, styles: s, onNavigate }) {
  const users = data.users || [];
  const requests = data.requests || [];
  const withdrawals = data.withdrawals || [];
  const billings = data.planBilling || [];
  const lateRequests = requests.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() < Date.now() && ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status));
  const pendingPayments = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');
  const overdueBillings = billings.filter((item) => item.due_date && new Date(`${String(item.due_date).slice(0, 10)}T23:59:59`).getTime() < Date.now() && item.status === 'PENDENTE');
  const missingProfiles = users.filter((item) => !item.phone || !item.city || !item.state);
  const unverified = users.filter((item) => item.role === 'PRESTADOR' && !item.is_verified);
  const blocked = users.filter((item) => item.status === 'BLOQUEADO');
  const pendingWithdrawals = withdrawals.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status));
  const checks = [
    ['Atendimentos atrasados', lateRequests.length, 'operations'],
    ['Pagamentos pendentes', pendingPayments.length, 'finance'],
    ['Boletos vencidos', overdueBillings.length, 'boletos'],
    ['Perfis incompletos', missingProfiles.length, 'users'],
    ['Prestadores sem verificação', unverified.length, 'users'],
    ['Saques em fila', pendingWithdrawals.length, 'withdrawals']
  ];
  const penalty = checks.reduce((sum, [, count]) => sum + Math.min(18, Number(count) * 3), 0) + Math.min(12, blocked.length * 4);
  const score = Math.max(0, 100 - penalty);

  return (
    <View style={s.stack}>
      <Title title="Auditoria" subtitle="Riscos operacionais, financeiros e cadastrais." />
      <Card>
        <Text style={s.cardTitle}>Pontuação de controle</Text>
        <Text style={s.heroTitle}>{score}%</Text>
        <View style={s.progress}><View style={[s.progressFill, { width: `${score}%` }]} /></View>
        <Text style={s.small}>{checks.filter(([, count]) => count > 0).length} área(s) exigem atenção e {blocked.length} usuário(s) estão bloqueados.</Text>
      </Card>
      {checks.map(([title, count, target]) => (
        <Card key={title}>
          <View style={s.cardHead}>
            <View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{count ? 'Precisa de revisão' : 'Sem pendências'}</Text></View>
            <Badge tone={count ? 'danger' : 'success'}>{String(count)}</Badge>
          </View>
          <Button variant="soft" onPress={() => onNavigate(target)}>Abrir tela</Button>
        </Card>
      ))}
      <Text style={s.sectionTitle}>Atendimentos para revisar</Text>
      {lateRequests.slice(0, 5).map((item) => (
        <Card key={item.id}>
          <Text style={s.cardTitle}>{item.service_title}</Text>
          <Info label="Cliente" value={valueOr(item.client_name)} />
          <Info label="Prestador" value={valueOr(item.provider_name)} />
          <Info label="Agendado" value={when(item.scheduled_at)} />
        </Card>
      ))}
      {!lateRequests.length ? <Empty text="Nenhum atendimento atrasado." /> : null}
    </View>
  );
}
