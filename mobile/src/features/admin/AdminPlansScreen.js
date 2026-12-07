import React, { useState } from 'react';
import { View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Chip, Empty, Field, Info, Metric, Title } from '../../components/ui';
import { roles } from '../../navigation';

const emptyPlan = (targetRole = 'PRESTADOR') => ({
  name: '',
  description: '',
  targetRole,
  monthlyPrice: '',
  commissionRate: '',
  lateFeeRate: '2',
  billingDueDays: '3',
  maxServices: '',
  maxRequestsPerMonth: '',
  supportLevel: ''
});

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brl = (value) => money.format(Number(value || 0));

function planPayload(form) {
  return {
    ...form,
    name: form.name.trim(),
    description: form.description.trim(),
    supportLevel: form.supportLevel.trim(),
    commissionRate: form.targetRole === 'PRESTADOR' ? form.commissionRate : '',
    maxServices: form.targetRole === 'PRESTADOR' ? form.maxServices : '',
    maxRequestsPerMonth: form.targetRole === 'CLIENTE' ? form.maxRequestsPerMonth : ''
  };
}

function validatePlan(form) {
  if (!form.name.trim()) return 'Informe o nome do plano.';
  if (!form.description.trim()) return 'Informe a descrição do plano.';
  const monthlyPrice = Number(String(form.monthlyPrice).replace(',', '.'));
  const lateFeeRate = Number(String(form.lateFeeRate).replace(',', '.'));
  const billingDueDays = Number(form.billingDueDays);
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) return 'Informe uma mensalidade válida.';
  if (!Number.isFinite(lateFeeRate) || lateFeeRate < 0 || lateFeeRate > 100) return 'A multa deve estar entre 0% e 100%.';
  if (!Number.isInteger(billingDueDays) || billingDueDays < 1 || billingDueDays > 90) return 'O vencimento deve estar entre 1 e 90 dias.';
  if (form.targetRole === 'PRESTADOR') {
    const commissionRate = Number(String(form.commissionRate).replace(',', '.'));
    if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100) return 'A comissão deve estar entre 0% e 100%.';
  }
  return '';
}

export function AdminPlansScreen({ data, styles: s, signed, notice, loadData }) {
  const summary = data.planSummary || { plans: [], totals: {} };
  const [form, setForm] = useState(emptyPlan());
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const reset = (targetRole = form.targetRole) => {
    setEditingPlanId(null);
    setForm(emptyPlan(targetRole));
  };

  const startEdit = (plan) => {
    setEditingPlanId(plan.id);
    setForm({
      name: plan.name || '',
      description: plan.description || '',
      targetRole: plan.target_role || 'PRESTADOR',
      monthlyPrice: String(plan.monthly_price ?? ''),
      commissionRate: String(plan.commission_rate ?? ''),
      lateFeeRate: String(plan.late_fee_rate ?? 0),
      billingDueDays: String(plan.billing_due_days ?? 3),
      maxServices: String(plan.max_services ?? ''),
      maxRequestsPerMonth: String(plan.max_requests_per_month ?? ''),
      supportLevel: plan.support_level || ''
    });
  };

  const save = async () => {
    const validationMessage = validatePlan(form);
    if (validationMessage) return notice(validationMessage);
    setSaving(true);
    try {
      const result = await signed(editingPlanId ? `/plans/${editingPlanId}` : '/plans', {
        method: editingPlanId ? 'PATCH' : 'POST',
        body: planPayload(form)
      });
      notice(result.message || (editingPlanId ? 'Plano atualizado.' : 'Plano criado.'));
      reset(form.targetRole);
      await loadData();
    } catch (error) {
      notice(error.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (plan) => {
    try {
      const result = await signed(`/plans/${plan.id}`, {
        method: 'PATCH',
        body: { isActive: !plan.is_active }
      });
      notice(result.message || 'Status do plano atualizado.');
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  };

  return (
    <View style={s.stack}>
      <Title title="Planos" subtitle="Planos comerciais, assinaturas e regras de cobrança." />
      <View style={s.metricGrid}>
        <Metric label="Assinaturas" value={String(summary.totals?.active_subscriptions || 0)} />
        <Metric label="Receita mensal" value={brl(summary.totals?.monthly_recurring_revenue)} tone="success" />
      </View>

      <Card>
        <View style={s.cardHead}>
          <View style={s.fill}>
            <Text style={s.cardTitle}>{editingPlanId ? 'Editar plano' : 'Novo plano'}</Text>
            <Text style={s.muted}>Defina valores, limites, vencimento e multa.</Text>
          </View>
          {editingPlanId ? <Badge tone="primary">Edição</Badge> : null}
        </View>
        <View style={s.chips}>
          <Chip active={form.targetRole === 'PRESTADOR'} onPress={() => update('targetRole', 'PRESTADOR')}>Prestador</Chip>
          <Chip active={form.targetRole === 'CLIENTE'} onPress={() => update('targetRole', 'CLIENTE')}>Cliente</Chip>
        </View>
        <Field label="Nome" value={form.name} onChangeText={(value) => update('name', value)} placeholder="Ex.: Profissional" />
        <Field label="Descrição" value={form.description} onChangeText={(value) => update('description', value)} placeholder="Benefícios principais" multiline />
        <Field label="Mensalidade" value={form.monthlyPrice} onChangeText={(value) => update('monthlyPrice', value)} placeholder="0,00" keyboardType="decimal-pad" />
        {form.targetRole === 'PRESTADOR' ? <Field label="Comissão por serviço (%)" value={form.commissionRate} onChangeText={(value) => update('commissionRate', value)} placeholder="12,00" keyboardType="decimal-pad" /> : null}
        <Field label="Multa após vencimento (%)" value={form.lateFeeRate} onChangeText={(value) => update('lateFeeRate', value)} placeholder="2,00" keyboardType="decimal-pad" />
        <Field label="Prazo do boleto (dias)" value={form.billingDueDays} onChangeText={(value) => update('billingDueDays', value)} placeholder="3" keyboardType="number-pad" />
        {form.targetRole === 'PRESTADOR' ? <Field label="Limite de serviços" value={form.maxServices} onChangeText={(value) => update('maxServices', value)} placeholder="Vazio para ilimitado" keyboardType="number-pad" /> : null}
        {form.targetRole === 'CLIENTE' ? <Field label="Solicitações mensais" value={form.maxRequestsPerMonth} onChangeText={(value) => update('maxRequestsPerMonth', value)} placeholder="Vazio para ilimitado" keyboardType="number-pad" /> : null}
        <Field label="Nível de suporte" value={form.supportLevel} onChangeText={(value) => update('supportLevel', value)} placeholder="Ex.: Prioritário" />
        <View style={s.actions}>
          <Button variant="primary" disabled={saving} onPress={save}>{saving ? 'Salvando...' : editingPlanId ? 'Salvar alterações' : 'Criar plano'}</Button>
          {editingPlanId ? <Button variant="soft" disabled={saving} onPress={() => reset()}>Cancelar</Button> : null}
        </View>
      </Card>

      <Text style={s.sectionTitle}>Carteira de planos</Text>
      {(summary.plans || []).map((item) => (
        <Card key={item.id}>
          <View style={s.cardHead}>
            <View style={s.fill}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.description || 'Sem descrição'}</Text></View>
            <Badge tone={item.is_active ? 'success' : 'neutral'}>{item.is_active ? 'Ativo' : 'Pausado'}</Badge>
          </View>
          <Info label="Público" value={roles[item.target_role] || item.target_role} />
          <Info label="Mensalidade" value={brl(item.monthly_price)} />
          <Info label="Comissão" value={`${Number(item.commission_rate || 0).toFixed(2)}%`} />
          <Info label="Multa por atraso" value={`${Number(item.late_fee_rate || 0).toFixed(2)}%`} />
          <Info label="Vencimento do boleto" value={`${Number(item.billing_due_days || 3)} dia(s)`} />
          <Info label="Assinantes" value={String(item.active_subscriptions || 0)} />
          <View style={s.actions}>
            <Button variant="soft" onPress={() => startEdit(item)}>Editar</Button>
            <Button variant={item.is_active ? 'danger' : 'primary'} onPress={() => toggle(item)}>{item.is_active ? 'Pausar' : 'Ativar'}</Button>
          </View>
        </Card>
      ))}
      {(summary.plans || []).length === 0 ? <Empty text="Nenhum plano cadastrado." /> : null}
    </View>
  );
}
