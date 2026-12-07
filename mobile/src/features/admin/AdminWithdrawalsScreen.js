import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Chip, Empty, Info, Metric, Title } from '../../components/ui';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = (value) => money.format(Number(value || 0));

function when(value) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function statusLabel(value) {
  return { SOLICITADO: 'Solicitado', PROCESSANDO: 'Processando', PAGO: 'Pago', RECUSADO: 'Recusado' }[value] || value || 'Não informado';
}

export function AdminWithdrawalsScreen({ data, styles: s, signed, notice, loadData }) {
  const rows = data.withdrawals || [];
  const [processingId, setProcessingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');
  const processing = rows.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status)).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const paid = rows.filter((item) => item.status === 'PAGO').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const paidCount = rows.filter((item) => item.status === 'PAGO').length;
  const refused = rows.filter((item) => item.status === 'RECUSADO').length;
  const pendingCount = rows.filter((item) => item.status === 'SOLICITADO').length;
  const inProgressCount = rows.filter((item) => item.status === 'PROCESSANDO').length;
  const visibleRows = rows.filter((item) => {
    const matchesStatus = statusFilter === 'TODOS' || item.status === statusFilter;
    const searchable = `${item.provider_name || ''} ${item.provider_email || ''} ${item.pix_key || ''} ${item.bank_name || ''}`.toLocaleLowerCase('pt-BR');
    return matchesStatus && searchable.includes(search.trim().toLocaleLowerCase('pt-BR'));
  });

  const updateStatus = async (item, status) => {
    setProcessingId(item.id);
    try {
      const result = await signed(`/admin/withdrawals/${item.id}/status`, { method: 'PATCH', body: { status } });
      notice(result.message || 'Saque atualizado.');
      await loadData();
    } catch (error) {
      notice(error.message);
    } finally {
      setProcessingId(null);
    }
  };

  const askToUpdateStatus = (item, status) => {
    if (status === 'PROCESSANDO') return updateStatus(item, status);
    const action = status === 'PAGO' ? 'marcar como pago' : 'recusar';
    return Alert.alert(
      status === 'PAGO' ? 'Confirmar pagamento do saque' : 'Recusar saque',
      `Deseja ${action} o saque de ${brl(item.amount)} solicitado por ${item.provider_name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: status === 'PAGO' ? 'Confirmar' : 'Recusar', style: status === 'RECUSADO' ? 'destructive' : 'default', onPress: () => updateStatus(item, status) }
      ]
    );
  };

  return (
    <View style={s.stack}>
      <Title title="Saques" subtitle="Análise e processamento dos repasses solicitados." />
      <View style={s.metricGrid}>
        <Metric label="Aguardando análise" value={String(pendingCount)} tone={pendingCount ? 'warning' : 'success'} />
        <Metric label="Valor em aberto" value={brl(processing)} tone={processing ? 'warning' : 'success'} />
        <Metric label="Pagos" value={brl(paid)} tone="success" />
        <Metric label="Recusados" value={String(refused)} />
      </View>
      <Card>
        <Text style={s.cardTitle}>Localizar solicitação</Text>
        <Field label="Prestador, e-mail, PIX ou banco" value={search} onChangeText={setSearch} placeholder="Digite para buscar" />
        <View style={s.chips}>
          {[
            ['TODOS', `Todos (${rows.length})`],
            ['SOLICITADO', `Novos (${pendingCount})`],
            ['PROCESSANDO', `Em análise (${inProgressCount})`],
            ['PAGO', `Pagos (${paidCount})`],
            ['RECUSADO', `Recusados (${refused})`]
          ].map(([value, label]) => (
            <Chip key={value} active={statusFilter === value} onPress={() => setStatusFilter(value)}>{label}</Chip>
          ))}
        </View>
      </Card>
      {visibleRows.length ? visibleRows.map((item) => {
        const busy = processingId === item.id;
        return (
          <Card key={item.id} style={s.withdrawalCard}>
            <View style={s.cardHead}>
              <View style={s.fill}>
                <Text style={s.cardTitle}>{item.provider_name || 'Prestador'}</Text>
                <Text style={s.muted}>{item.provider_email || 'E-mail não informado'}</Text>
              </View>
              <Badge tone={item.status === 'PAGO' ? 'success' : item.status === 'RECUSADO' ? 'danger' : 'warning'}>{statusLabel(item.status)}</Badge>
            </View>
            <Text style={s.withdrawalAmount}>{brl(item.amount)}</Text>
            <Info label="Método" value={item.method === 'CONTA_BANCARIA' ? 'Conta bancária' : item.method || 'Não informado'} />
            <Info label="Solicitado" value={when(item.created_at)} />
            {item.method === 'PIX' ? <Info label="Chave PIX" value={item.pix_key || 'Não informada'} /> : (
              <>
                <Info label="Banco" value={item.bank_name || 'Não informado'} />
                <Info label="Agência e conta" value={`${item.agency || '-'} · ${item.account_number || '-'}`} />
              </>
            )}
            <Info label="Titular" value={item.holder_name || 'Não informado'} />
            <Info label="Documento" value={item.document || 'Não informado'} />
            <View style={s.actions}>
              {item.status === 'SOLICITADO' ? <Button variant="soft" disabled={busy} onPress={() => askToUpdateStatus(item, 'PROCESSANDO')}>Iniciar análise</Button> : null}
              {['SOLICITADO', 'PROCESSANDO'].includes(item.status) ? (
                <>
                  <Button variant="primary" disabled={busy} onPress={() => askToUpdateStatus(item, 'PAGO')}>Marcar como pago</Button>
                  <Button variant="danger" disabled={busy} onPress={() => askToUpdateStatus(item, 'RECUSADO')}>Recusar</Button>
                </>
              ) : <Text style={s.small}>Solicitação finalizada</Text>}
            </View>
          </Card>
        );
      }) : <Empty text={rows.length ? 'Nenhuma solicitação encontrada para esse filtro.' : 'Nenhum saque solicitado.'} />}
    </View>
  );
}
