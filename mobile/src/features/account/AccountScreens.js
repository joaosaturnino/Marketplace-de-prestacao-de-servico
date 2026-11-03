import React from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, Chip, Empty, Field, Info, Metric, Title } from '../../components/ui';
import { labelStatus, securityEventLabel, valueOr, when } from '../../formatters.mjs';

export function SecurityScreen({ security, passwordForm, setPasswordForm, twoFactorSetup, twoFactorForm, setTwoFactorForm, onStartTwoFactor, onEnableTwoFactor, onDisableTwoFactor, onRevokeOtherSessions, onChangePassword, user, styles: s }) {
    const me = security.me || {};
    const account = me.user || {};
    const admin = security.admin || {};
    const stats = admin.stats || {};
    const events = me.events || [];
    const sessions = me.sessions || [];
    const recentEvents = admin.recentEvents || [];
    const setPass = (field, value) => setPasswordForm((current) => ({ ...current, [field]: value }));

    return (
      <View style={s.stack}>
        <Title title="Segurança" subtitle="Senha, últimos acessos e verificações da conta." />
        <View style={s.metricGrid}>
          <Metric label="Tentativas" value={String(account.failed_login_attempts || 0)} tone={account.failed_login_attempts ? 'warning' : 'success'} />
          <Metric label="Status" value={labelStatus(account.status)} tone={account.status === 'ATIVO' ? 'success' : 'warning'} />
        </View>
        <Card>
          <Text style={s.cardTitle}>Minha conta</Text>
          <Info label="Último login" value={when(account.last_login_at)} />
          <Info label="Senha alterada" value={when(account.password_changed_at)} />
          {(me.recommendations || []).map((item) => <Text key={item} style={s.body}>{item}</Text>)}
        </Card>
        <Card>
          <View style={s.cardHead}><Text style={s.cardTitle}>Autenticação em duas etapas</Text><Badge tone={account.two_factor_enabled ? 'success' : 'warning'}>{account.two_factor_enabled ? 'Ativa' : 'Desativada'}</Badge></View>
          <Text style={s.muted}>Proteja novos acessos usando um aplicativo autenticador compatível com TOTP.</Text>
          {!account.two_factor_enabled && !twoFactorSetup ? <Button variant="primary" onPress={onStartTwoFactor}>Configurar autenticador</Button> : null}
          {!account.two_factor_enabled && twoFactorSetup ? <View style={s.formBlock}><Text style={s.label}>Chave manual</Text><Text selectable style={s.secretText}>{twoFactorSetup.secret}</Text><Field label="Código de confirmação" value={twoFactorForm.code} onChangeText={(value) => setTwoFactorForm((current) => ({ ...current, code: value.replace(/\D/g, '').slice(0, 6) }))} keyboardType="number-pad" /><Button variant="primary" onPress={onEnableTwoFactor}>Ativar proteção</Button></View> : null}
          {account.two_factor_enabled ? <View style={s.formBlock}><Field label="Senha atual" value={twoFactorForm.password} onChangeText={(value) => setTwoFactorForm((current) => ({ ...current, password: value }))} secureTextEntry /><Field label="Código atual" value={twoFactorForm.code} onChangeText={(value) => setTwoFactorForm((current) => ({ ...current, code: value.replace(/\D/g, '').slice(0, 6) }))} keyboardType="number-pad" /><Button variant="danger" onPress={onDisableTwoFactor}>Desativar 2FA</Button></View> : null}
        </Card>
        <Card>
          <View style={s.cardHead}>
            <Text style={s.cardTitle}>Sessões e dispositivos</Text>
            <Badge tone="primary">{`${sessions.filter((item) => !item.revoked_at).length} ativa(s)`}</Badge>
          </View>
          {sessions.slice(0, 4).map((item) => (
            <View key={item.id} style={s.sessionRow}>
              <View style={s.fill}>
                <Text style={s.body}>{item.current ? 'Dispositivo atual' : 'Outro acesso'}</Text>
                <Text style={s.small}>{valueOr(item.ip_address)} - {when(item.last_seen_at)}</Text>
              </View>
              <Badge tone={item.revoked_at ? 'warning' : 'success'}>{item.revoked_at ? 'Encerrada' : 'Ativa'}</Badge>
            </View>
          ))}
          {!sessions.length ? <Text style={s.small}>Nenhuma sessão registrada.</Text> : null}
          <Button variant="soft" onPress={onRevokeOtherSessions}>Encerrar outras sessões</Button>
        </Card>
        <Card>
          <Text style={s.cardTitle}>Alterar senha</Text>
          <Field label="Senha atual" value={passwordForm.currentPassword} onChangeText={(v) => setPass('currentPassword', v)} secureTextEntry />
          <Field label="Nova senha" value={passwordForm.newPassword} onChangeText={(v) => setPass('newPassword', v)} secureTextEntry />
          <Field label="Confirmar nova senha" value={passwordForm.confirmPassword} onChangeText={(v) => setPass('confirmPassword', v)} secureTextEntry />
          <Text style={s.small}>Use 8 caracteres com maiúscula, minúscula e número.</Text>
          <Button variant="primary" onPress={onChangePassword}>Alterar senha</Button>
        </Card>
        <Text style={s.sectionTitle}>Eventos recentes</Text>
        {events.length ? events.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{securityEventLabel(item.event_type)}</Text><Info label="Risco" value={item.severity} /><Info label="IP" value={valueOr(item.ip_address)} /><Info label="Quando" value={when(item.created_at)} /></Card>) : <Empty text="Nenhum evento registrado." />}
        {user.role === 'ADMIN' ? (
          <>
            <Text style={s.sectionTitle}>Plataforma</Text>
            <View style={s.metricGrid}>
              <Metric label="Bloqueados" value={String(stats.blocked_users || 0)} />
              <Metric label="Bloqueio temp." value={String(stats.locked_users || 0)} />
              <Metric label="Falhas" value={String(stats.users_with_failed_attempts || 0)} tone="warning" />
              <Metric label="Senhas antigas" value={String(stats.stale_passwords || 0)} tone="warning" />
              <Metric label="Contas com 2FA" value={`${String(stats.two_factor_users || 0)}/${String(stats.total_users || 0)}`} tone="success" />
            </View>
            {recentEvents.slice(0, 10).map((item) => <Card key={item.id}><Text style={s.cardTitle}>{securityEventLabel(item.event_type)}</Text><Text style={s.muted}>{item.user_name || item.user_email || item.ip_address || 'Sistema'}</Text><Info label="Risco" value={item.severity} /><Info label="Quando" value={when(item.created_at)} /></Card>)}
          </>
        ) : null}
      </View>
    );
  }

export function VerificationScreen({ data, verificationForm, setVerificationForm, user, onSubmit, onReview, styles: s }) {
    const rows = data.verifications || [];
    const set = (field, value) => setVerificationForm((current) => ({ ...current, [field]: value }));

    if (user.role === 'CLIENTE') {
      return <View style={s.stack}><Title title="Verificação" subtitle="Disponível para prestadores." /><Empty text="Clientes não precisam de verificação documental." /></View>;
    }

    return (
      <View style={s.stack}>
        <Title title={user.role === 'ADMIN' ? 'Verificações' : 'Minha verificação'} subtitle={user.role === 'ADMIN' ? 'Aprove ou recuse documentos de prestadores.' : 'Envie seus dados para análise da administração.'} />
        {user.role === 'PRESTADOR' ? (
          <Card>
            <Text style={s.cardTitle}>Enviar documentação</Text>
            <Text style={s.label}>Tipo</Text>
            <View style={s.chips}>{['CPF', 'CNPJ', 'MEI', 'OUTRO'].map((item) => <Chip key={item} active={verificationForm.documentType === item} onPress={() => set('documentType', item)}>{item}</Chip>)}</View>
            <Field label="Número" value={verificationForm.documentNumber} onChangeText={(v) => set('documentNumber', v)} />
            <Field label="Link do documento" value={verificationForm.documentUrl} onChangeText={(v) => set('documentUrl', v)} placeholder="https://..." />
            <Field label="Observações" value={verificationForm.notes} onChangeText={(v) => set('notes', v)} multiline />
            <Button variant="primary" onPress={onSubmit}>Enviar para análise</Button>
          </Card>
        ) : (
          <Card>
            <Text style={s.cardTitle}>Observação da análise</Text>
            <Field label="Mensagem" value={verificationForm.reviewNote} onChangeText={(v) => set('reviewNote', v)} multiline />
          </Card>
        )}
        {rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{user.role === 'ADMIN' ? item.provider_name : `${item.document_type} ${item.document_number}`}</Text><Text style={s.muted}>{item.notes || item.review_note || item.provider_email || 'Sem observações'}</Text></View><Badge tone={item.status === 'APROVADO' ? 'success' : item.status === 'RECUSADO' ? 'danger' : 'warning'}>{labelStatus(item.status)}</Badge></View><Info label="Criado" value={when(item.created_at)} />{user.role === 'ADMIN' && item.status === 'PENDENTE' ? <View style={s.actions}><Button variant="primary" onPress={() => onReview(item, 'APROVADO')}>Aprovar</Button><Button variant="danger" onPress={() => onReview(item, 'RECUSADO')}>Recusar</Button></View> : null}</Card>) : <Empty text="Nenhuma verificação encontrada." />}
      </View>
    );
  }

export function ProfileScreen({ profile, setProfile, user, onSave, onExport, deletePassword, setDeletePassword, onDelete, styles: s, colors: c }) {
    const set = (field, value) => setProfile((cur) => ({ ...cur, [field]: value }));
    return <View style={s.stack}><Title title="Meu perfil" subtitle="Edite seus dados pelo app." /><Card><Field label="Nome" value={profile.name} onChangeText={(v) => set('name', v)} /><Field label="Email" value={profile.email} onChangeText={(v) => set('email', v)} keyboardType="email-address" /><Field label="Telefone" value={profile.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" /><View style={s.twoCols}><Field label="Cidade" value={profile.city} onChangeText={(v) => set('city', v)} /><Field label="UF" value={profile.state} onChangeText={(v) => set('state', v)} /></View>{user.role === 'CLIENTE' ? <Field label="Endereço" value={profile.address} onChangeText={(v) => set('address', v)} /> : null}{user.role === 'PRESTADOR' ? <Field label="Documento" value={profile.document} onChangeText={(v) => set('document', v)} /> : null}{user.role === 'PRESTADOR' ? <Field label="Bio" value={profile.bio} onChangeText={(v) => set('bio', v)} multiline /> : null}<Button variant="primary" onPress={onSave}>Salvar perfil</Button></Card><Card><Text style={s.cardTitle}>Privacidade e dados</Text><Text style={s.muted}>Baixe uma cópia das informações vinculadas à sua conta.</Text><Button variant="soft" onPress={onExport}>Exportar meus dados</Button>{user.role !== 'ADMIN' ? <View style={s.formBlock}><Text style={[s.cardTitle, { color: c.danger }]}>Excluir minha conta</Text><Text style={s.small}>Os dados pessoais serão anonimizados e todas as sessões encerradas.</Text><Field label="Senha atual" value={deletePassword} onChangeText={setDeletePassword} secureTextEntry /><Button variant="danger" onPress={onDelete}>Excluir conta definitivamente</Button></View> : null}</Card></View>;
  }
