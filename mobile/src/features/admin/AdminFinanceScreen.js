import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Empty, Info, Metric, Title } from '../../components/ui';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = (value) => money.format(Number(value || 0));

function when(value) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function statusLabel(value) {
  return { PENDENTE: 'Pendente', PAGO: 'Pago', ESTORNADO: 'Estornado' }[value] || value || 'Pendente';
}

export function AdminFinanceScreen({ data, styles: s, signed, notice, loadData }) {
  const transactions = data.transactions || [];
  const requests = data.requests || [];
  const [processingId, setProcessingId] = useState(null);
  const gross = requests.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
  const fees = requests.reduce((sum, item) => sum + Number(item.platform_fee || 0), 0);
  const payable = requests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
  const pending = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');

  const confirmPayment = async (request) => {
    setProcessingId(request.id);
    try {
      const result = await signed(`/requests/${request.id}/pay`, { method: 'PATCH' });
      notice(result.message || 'Pagamento confirmado.');
      await loadData();
    } catch (error) {
      notice(error.message);
    } finally {
      setProcessingId(null);
    }
  };

  const askToConfirmPayment = (request) => Alert.alert(
    'Confirmar pagamento',
    `Confirma o pagamento de ${brl(request.total_amount)} referente a ${request.service_title}?`,
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => confirmPayment(request) }
    ]
  );

  return (
    <View style={s.stack}>
      <Title title="Financeiro" subtitle="Conciliação de pagamentos, taxas, repasses e transações." />
      <View style={s.metricGrid}>
        <Metric label="Volume bruto" value={brl(gross)} />
        <Metric label="Taxas" value={brl(fees)} tone="success" />
        <Metric label="Repasses" value={brl(payable)} />
        <Metric label="Pendentes" value={String(pending.length)} tone={pending.length ? 'warning' : 'success'} />
      </View>

      <Text style={s.sectionTitle}>Conciliação pendente</Text>
      {pending.length ? pending.map((item) => (
        <Card key={item.id}>
          <View style={s.cardHead}>
            <View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{item.client_name} para {item.provider_name}</Text></View>
            <Badge tone="warning">Pendente</Badge>
          </View>
          <Info label="Cliente" value={brl(item.total_amount)} />
          <Info label="Taxa da plataforma" value={`${brl(item.platform_fee)} · ${Number(item.service_fee_rate || 0).toFixed(2)}%`} />
          <Info label="Repasse" value={brl(item.provider_amount)} />
          <Info label="Método" value={item.payment_method || 'Não informado'} />
          <Button variant="primary" disabled={processingId === item.id} onPress={() => askToConfirmPayment(item)}>{processingId === item.id ? 'Confirmando...' : 'Confirmar pagamento'}</Button>
        </Card>
      )) : <Empty text="Nenhum pagamento pendente de conciliação." />}

      <Text style={s.sectionTitle}>Livro de transações</Text>
      {transactions.length ? transactions.map((item) => (
        <Card key={item.id}>
          <View style={s.cardHead}>
            <View style={s.fill}><Text style={s.cardTitle}>{item.type}</Text><Text style={s.muted}>{item.description || 'Sem descrição'}</Text></View>
            <Badge tone={item.type === 'TAXA_PLATAFORMA' ? 'success' : 'neutral'}>{statusLabel(item.status || 'PAGO')}</Badge>
          </View>
          <Info label="Valor" value={brl(item.amount)} />
          <Info label="Data" value={when(item.created_at)} />
        </Card>
      )) : <Empty text="Nenhuma transação financeira." />}
    </View>
  );
}
