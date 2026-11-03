import React, { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { Badge, Button, Card, Metric, Title } from '../../components/ui';
import { buildCsv } from '../../reporting.mjs';

const reports = [
  { key: 'users', title: 'Usuários', description: 'Contas, perfis e situação cadastral.', columns: ['name', 'email', 'role', 'status', 'city', 'state', 'services_count', 'requests_count'] },
  { key: 'requests', title: 'Operação', description: 'Solicitações, pagamentos, taxas e repasses.', columns: ['service_title', 'client_name', 'provider_name', 'status', 'payment_status', 'payment_method', 'total_amount', 'platform_fee', 'provider_amount'] },
  { key: 'transactions', title: 'Transações', description: 'Livro financeiro da plataforma.', columns: ['request_id', 'type', 'description', 'amount', 'created_at'] },
  { key: 'planBilling', title: 'Boletos de planos', description: 'Cobranças e vencimentos das assinaturas.', columns: ['plan_name', 'target_role', 'amount', 'late_fee_rate', 'status', 'due_date', 'paid_at'] },
  { key: 'withdrawals', title: 'Saques', description: 'Repasses solicitados pelos prestadores.', columns: ['provider_name', 'provider_email', 'amount', 'method', 'status', 'created_at', 'paid_at'] }
];

export function AdminReportsScreen({ data, styles: s, notice }) {
  const [sharing, setSharing] = useState('');
  const sources = { ...data, planBilling: data.planBilling || [] };
  const totalRecords = reports.reduce((sum, report) => sum + (sources[report.key] || []).length, 0);
  const pendingPayments = (data.requests || []).filter((item) => item.payment_status !== 'PAGO').length;

  const shareReport = async (report) => {
    const rows = sources[report.key] || [];
    if (!rows.length) return notice('Não há registros para exportar neste relatório.');
    setSharing(report.key);
    try {
      const csv = buildCsv(rows, report.columns);
      await Share.share({ title: `Relatório - ${report.title}`, message: csv });
    } catch (error) {
      notice(error.message || 'Não foi possível compartilhar o relatório.');
    } finally {
      setSharing('');
    }
  };

  return (
    <View style={s.stack}>
      <Title title="Relatórios" subtitle="Bases administrativas prontas para conferência e compartilhamento." />
      <View style={s.metricGrid}>
        <Metric label="Bases" value={String(reports.length)} />
        <Metric label="Registros" value={String(totalRecords)} tone="success" />
        <Metric label="Pagamentos pendentes" value={String(pendingPayments)} tone={pendingPayments ? 'warning' : 'success'} />
      </View>
      {reports.map((report) => {
        const count = (sources[report.key] || []).length;
        return (
          <Card key={report.key}>
            <View style={s.cardHead}>
              <View style={s.fill}><Text style={s.cardTitle}>{report.title}</Text><Text style={s.muted}>{report.description}</Text></View>
              <Badge tone={count ? 'primary' : 'neutral'}>{String(count)}</Badge>
            </View>
            <Text style={s.small}>{report.columns.length} campos padronizados</Text>
            <Button variant="soft" disabled={!count || sharing === report.key} onPress={() => shareReport(report)}>{sharing === report.key ? 'Preparando...' : 'Compartilhar CSV'}</Button>
          </Card>
        );
      })}
    </View>
  );
}
