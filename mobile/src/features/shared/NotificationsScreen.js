import React from 'react';
import { Switch, View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Empty, Info, Metric, Title } from '../../components/ui';
import { when } from '../../formatters.mjs';

export function NotificationsScreen({ data, onPreferenceChange, onMarkAll, onOpen, styles: s, colors: c }) {
  const rows = data.notifications || [];
  const unread = rows.filter((item) => !item.read_at).length;
  const preferences = data.notificationPreferences || { email_enabled: true, push_enabled: true, service_updates: true, billing_updates: true, marketing_enabled: false };
  const preferenceRows = [
    ['email_enabled', 'Receber por email', 'Avisos importantes também no seu email.'],
    ['push_enabled', 'Notificações no celular', 'Atualizações mesmo quando o aplicativo estiver fechado.'],
    ['service_updates', 'Atualizações de serviços', 'Agenda, propostas e mudanças de status.'],
    ['billing_updates', 'Financeiro e cobranças', 'Pagamentos, boletos, taxas e repasses.'],
    ['marketing_enabled', 'Novidades e benefícios', 'Campanhas, cupons e recursos do É pra já.']
  ];
  return <View style={s.stack}><Title title="Notificações" subtitle="Avisos da sua conta e da plataforma." /><View style={s.metricGrid}><Metric label="Não lidas" value={String(unread)} tone={unread ? 'warning' : 'success'} /><Metric label="Total" value={String(rows.length)} /></View><Card><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>Como você quer ser avisado</Text><Text style={s.muted}>Suas preferências ficam sincronizadas com sua conta.</Text></View></View>{preferenceRows.map(([field, title, detail]) => <View style={s.preferenceRow} key={field}><View style={s.fill}><Text style={s.body}>{title}</Text><Text style={s.small}>{detail}</Text></View><Switch value={Boolean(preferences[field])} onValueChange={(value) => onPreferenceChange(field, value)} trackColor={{ false: c.border, true: c.primarySoft }} thumbColor={preferences[field] ? c.primary : c.muted} /></View>)}</Card>{unread ? <Button variant="soft" onPress={onMarkAll}>Marcar todas como lidas</Button> : null}{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.message}</Text></View><Badge tone={item.read_at ? 'neutral' : 'primary'}>{item.type}</Badge></View><Info label="Quando" value={when(item.created_at)} /><Button variant="soft" onPress={() => onOpen(item)}>{item.action_view ? 'Abrir' : 'Marcar lida'}</Button></Card>) : <Empty text="Nenhuma notificação." />}</View>;
}
