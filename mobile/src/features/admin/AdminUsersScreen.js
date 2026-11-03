import React from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, Field, Info, Title } from '../../components/ui';
import { roles } from '../../navigation';

function labelStatus(value) {
  return {
    ATIVO: 'Ativo', BLOQUEADO: 'Bloqueado', PAUSADO: 'Pausado', PENDENTE: 'Pendente',
    APROVADO: 'Aprovado', RECUSADO: 'Recusado'
  }[value] || value || 'Não informado';
}

function valueOr(value, fallback = 'Não informado') {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

export function AdminUsersScreen({ data, styles: s, providerFeeDrafts, setProviderFeeDrafts, serviceFeeDrafts, setServiceFeeDrafts, signed, notice, loadData }) {
  const rows = data.users || [];
  const saveFee = async (item, usePlanRate = false) => {
    const draft = providerFeeDrafts[item.id] ?? (item.service_fee_rate === null || item.service_fee_rate === undefined ? '' : String(item.service_fee_rate));
    const rate = usePlanRate ? null : Number(String(draft).replace(',', '.'));
    if (!usePlanRate && (draft === '' || !Number.isFinite(rate) || rate < 0 || rate > 100)) {
      notice('Informe uma taxa entre 0% e 100%.');
      return;
    }
    try {
      const result = await signed(`/admin/providers/${item.id}/service-fee`, { method: 'PATCH', body: { serviceFeeRate: rate } });
      notice(result.message || 'Taxa de serviço atualizada.');
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  };

  const saveSpecificFee = async (service, useProviderRate = false) => {
    const draft = serviceFeeDrafts[service.id]
      ?? (service.service_fee_rate === null || service.service_fee_rate === undefined ? '' : String(service.service_fee_rate));
    const rate = useProviderRate ? null : Number(String(draft).replace(',', '.'));
    if (!useProviderRate && (draft === '' || !Number.isFinite(rate) || rate < 0 || rate > 100)) {
      notice('Informe uma taxa entre 0% e 100%.');
      return;
    }
    try {
      await signed(`/admin/services/${service.id}/service-fee`, {
        method: 'PATCH',
        body: { serviceFeeRate: rate }
      });
      notice(useProviderRate ? 'O serviço voltou a usar a taxa padrão do prestador.' : 'Taxa específica do serviço atualizada.');
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  };

  return (
    <View style={s.stack}>
      <Title title="Usuários" subtitle="Clientes, prestadores, taxas e acessos." />
      {rows.map((item) => (
        <Card key={item.id}>
          <View style={s.cardHead}>
            <View style={s.fill}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.email}</Text></View>
            <Badge>{roles[item.role] || item.role}</Badge>
          </View>
          <Info label="Cidade" value={`${valueOr(item.city)} / ${valueOr(item.state)}`} />
          <Info label="Plano" value={valueOr(item.plan_name)} />
          <Info label="Status" value={labelStatus(item.status)} />
          {item.role === 'PRESTADOR' ? (
            <View style={s.formBlock}>
              <View style={s.callout}>
                <Text style={s.calloutTitle}>Taxa administrativa padrão</Text>
                <Text style={s.small}>Tipos de serviço: {valueOr(item.service_types, 'Ainda não cadastrados')}</Text>
                <Text style={s.small}>Taxa do plano: {item.commission_rate === null || item.commission_rate === undefined ? '12,00% (padrão)' : `${Number(item.commission_rate).toFixed(2)}%`}</Text>
                <Text style={s.small}>Taxa aplicada: {Number(item.effective_service_fee_rate || 0).toFixed(2)}%</Text>
              </View>
              <Field label="Taxa personalizada (%)" value={providerFeeDrafts[item.id] ?? (item.service_fee_rate === null || item.service_fee_rate === undefined ? '' : String(item.service_fee_rate))} onChangeText={(value) => setProviderFeeDrafts((current) => ({ ...current, [item.id]: value }))} placeholder="Ex.: 15,00" keyboardType="decimal-pad" />
              <View style={s.actions}>
                <Button variant="primary" onPress={() => saveFee(item)}>Salvar taxa</Button>
                <Button variant="soft" disabled={item.service_fee_rate === null || item.service_fee_rate === undefined} onPress={() => saveFee(item, true)}>Usar taxa do plano</Button>
              </View>
              <Text style={s.sectionTitle}>Taxas por tipo de serviço</Text>
              {(item.services || []).length ? (item.services || []).map((service) => {
                const draft = serviceFeeDrafts[service.id] ?? (service.service_fee_rate === null || service.service_fee_rate === undefined ? '' : String(service.service_fee_rate));
                return (
                  <View key={service.id} style={s.callout}>
                    <Text style={s.calloutTitle}>{service.title}</Text>
                    <Text style={s.small}>{service.category_name} · {labelStatus(service.status)}</Text>
                    <Field label="Taxa específica (%)" value={draft} onChangeText={(value) => setServiceFeeDrafts((current) => ({ ...current, [service.id]: value }))} placeholder={`Padrão: ${Number(item.effective_service_fee_rate || 0).toFixed(2)}%`} keyboardType="decimal-pad" />
                    <View style={s.actions}>
                      <Button variant="primary" onPress={() => saveSpecificFee(service)}>Salvar</Button>
                      <Button variant="soft" disabled={draft === ''} onPress={() => saveSpecificFee(service, true)}>Usar padrão</Button>
                    </View>
                  </View>
                );
              }) : <Text style={s.muted}>O prestador ainda não cadastrou serviços.</Text>}
            </View>
          ) : null}
        </Card>
      ))}
    </View>
  );
}

