import React from 'react';
import { View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Info, Metric, Title } from '../../components/ui';
import { buildMobileAlerts } from '../../alert-rules.mjs';

export function AlertsScreen({ data, role, onNavigate, styles: s }) {
  const rows = buildMobileAlerts(data, role);
  const critical = rows.filter(([, count]) => count > 0).length;
  return <View style={s.stack}><Title title="Alertas" subtitle="Prioridades calculadas automaticamente pelo sistema." /><View style={s.metricGrid}><Metric label="Áreas OK" value={String(rows.length - critical)} tone="success" /><Metric label="Pendências" value={String(critical)} tone={critical ? 'warning' : 'success'} /></View>{rows.map(([area, count, title, detail, target]) => <Card key={area}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{detail}</Text></View><Badge tone={count ? 'danger' : 'success'}>{count ? String(count) : 'OK'}</Badge></View><Info label="Área" value={area} /><Button variant="soft" onPress={() => onNavigate(target)}>Abrir</Button></Card>)}</View>;
}
