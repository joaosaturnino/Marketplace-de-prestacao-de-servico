import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { api } from './src/api';
import { bottomNav, menuGroups, nav, roles, routeDetails, routeIcons, startView } from './src/navigation';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const themeMap = {
  light: {
    bg: '#f3f6f8', surface: '#ffffff', raised: '#ffffff', mutedSurface: '#eef3f6', border: '#d9e1e8', text: '#18212f', muted: '#667587', primary: '#0f766e', primarySoft: '#d8f3ee', danger: '#b42318', success: '#10743f', warning: '#a16207'
  },
  dark: {
    bg: '#0e1117', surface: '#151a23', raised: '#1b2230', mutedSurface: '#202938', border: '#2c3747', text: '#e8edf3', muted: '#a7b2c1', primary: '#2dd4bf', primarySoft: '#143b3a', danger: '#f97066', success: '#4ade80', warning: '#f7c948'
  }
};

function brl(value) {
  return money.format(Number(value || 0));
}

function when(value) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function labelStatus(value) {
  return {
    SOLICITADO: 'Solicitado', ACEITO: 'Aceito', EM_ANDAMENTO: 'Em andamento', CONCLUIDO: 'Concluído', CANCELADO: 'Cancelado',
    PENDENTE: 'Pendente', PAGO: 'Pago', ESTORNADO: 'Estornado', ATIVO: 'Ativo', PAUSADO: 'Pausado', PROCESSANDO: 'Processando', APROVADO: 'Aprovado', RECUSADO: 'Recusado',
    ABERTO: 'Aberto', EM_ANALISE: 'Em análise', RESPONDIDO: 'Respondido', FECHADO: 'Fechado'
  }[value] || value || 'Não informado';
}

function securityEventLabel(value) {
  return {
    AUTH_REGISTER: 'Cadastro realizado',
    AUTH_REGISTER_DUPLICATE_EMAIL: 'Cadastro duplicado',
    AUTH_LOGIN_SUCCESS: 'Login realizado',
    AUTH_LOGIN_FAILED: 'Login inválido',
    AUTH_LOGIN_UNKNOWN_EMAIL: 'Email desconhecido',
    AUTH_LOGIN_LOCKED: 'Conta bloqueada',
    AUTH_LOGIN_LOCKED_BY_FAILURES: 'Bloqueio por tentativas',
    AUTH_LOGIN_BLOCKED_USER: 'Usuário bloqueado',
    PROFILE_UPDATED: 'Perfil atualizado',
    SECURITY_PASSWORD_CHANGE_FAILED: 'Falha ao trocar senha',
    SECURITY_PASSWORD_CHANGED: 'Senha alterada',
    SECURITY_SESSION_REVOKED: 'Sessão encerrada',
    SECURITY_OTHER_SESSIONS_REVOKED: 'Outras sessões encerradas',
    ADMIN_USER_STATUS_CHANGED: 'Status de usuário alterado',
    ADMIN_PROVIDER_VERIFICATION_CHANGED: 'Verificação alterada',
    ADMIN_WITHDRAWAL_STATUS_CHANGED: 'Saque alterado',
    ADMIN_PLAN_BILLING_STATUS_CHANGED: 'Boleto alterado',
    ADMIN_PLAN_BILLING_RULES_CHANGED: 'Regra de boleto alterada'
  }[value] || value || 'Evento';
}

function payLabel(value) {
  return { PIX: 'PIX', BOLETO: 'Boleto', CARTAO_CREDITO: 'Crédito', CARTAO_DEBITO: 'Débito', DINHEIRO: 'Dinheiro' }[value] || value || 'Não informado';
}

function valueOr(value, fallback = 'Não informado') {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

export default function App() {
  const [theme, setTheme] = useState('light');
  const c = themeMap[theme];
  const s = useMemo(() => makeStyles(c), [c]);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [view, setView] = useState('services');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [data, setData] = useState({});
  const [authMode, setAuthMode] = useState('login');
  const [authRole, setAuthRole] = useState('CLIENTE');
  const [auth, setAuth] = useState({ name: '', email: 'cliente@servicos.local', password: 'cliente123', phone: '', city: '', state: '', address: '', document: '', bio: '' });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [clientAgendaFilter, setClientAgendaFilter] = useState('PROXIMOS');
  const [providerClientFilter, setProviderClientFilter] = useState('TODOS');
  const [selected, setSelected] = useState(null);
  const [requestForm, setRequestForm] = useState({ scheduledAt: '', address: '', notes: '', paymentMethod: 'PIX', cardNumber: '', cardHolderName: '', cardExpiry: '', cardCvv: '' });
  const [serviceForm, setServiceForm] = useState({ categoryId: '', title: '', description: '', price: '', durationMinutes: '60' });
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', city: '', state: '', address: '', document: '', bio: '' });
  const [security, setSecurity] = useState({ me: null, admin: null });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [verificationForm, setVerificationForm] = useState({ documentType: 'CPF', documentNumber: '', documentUrl: '', notes: '', reviewNote: '' });
  const [payout, setPayout] = useState({ payoutMethod: 'PIX', pixKey: '', bankName: '', agency: '', accountNumber: '', accountType: 'CORRENTE', holderName: '', document: '' });
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [supportSelected, setSupportSelected] = useState(null);
  const [supportMessages, setSupportMessages] = useState([]);
  const [supportForm, setSupportForm] = useState({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
  const [supportReply, setSupportReply] = useState('');

  useEffect(() => {
    if (!user || !token) return;
    setView(startView[user.role]);
  }, [user, token]);

  useEffect(() => {
    if (user && token) loadData();
  }, [user, token, view]);

  function logout() {
    setUser(null);
    setToken(null);
    setData({});
  }

  const signed = (path, options = {}) => api(path, token, { ...options, onUnauthorized: logout });
  const notice = (text) => {
    setMessage(text || '');
    if (text) setTimeout(() => setMessage(''), 3500);
  };

  async function loadData() {
    setLoading(true);
    try {
      if (user.role === 'CLIENTE') {
        const [categories, services, requests, plans, supportTickets, notifications] = await Promise.all([signed('/categories'), signed('/services'), signed('/requests/mine'), signed('/plans/mine'), signed('/support/tickets'), signed('/notifications')]);
        setData({ categories, services, requests, plans, supportTickets, notifications });
      } else if (user.role === 'PRESTADOR') {
        const [categories, services, requests, reviews, plans, payouts, supportTickets, notifications, verifications] = await Promise.all([signed('/categories'), signed('/services/mine'), signed('/requests/mine'), signed('/reviews/mine'), signed('/plans/mine'), signed('/payouts/account'), signed('/support/tickets'), signed('/notifications'), signed('/verification/mine')]);
        setData({ categories, services, requests, reviews, plans, payouts, supportTickets, notifications, verifications });
        const account = payouts.account || {};
        setPayout({ payoutMethod: account.payout_method || 'PIX', pixKey: account.pix_key || '', bankName: account.bank_name || '', agency: account.agency || '', accountNumber: account.account_number || '', accountType: account.account_type || 'CORRENTE', holderName: account.holder_name || '', document: account.document || '' });
      } else {
        const [overview, requests, transactions, withdrawals, planSummary, planBilling, users, categories, supportTickets, notifications, verifications] = await Promise.all([signed('/admin/overview'), signed('/admin/requests'), signed('/admin/transactions'), signed('/admin/withdrawals'), signed('/plans/admin/summary'), signed('/admin/plan-billing'), signed('/admin/users'), signed('/categories'), signed('/support/tickets'), signed('/notifications'), signed('/verification/admin')]);
        setData({ overview, requests, transactions, withdrawals, planSummary, planBilling, users, categories, supportTickets, notifications, verifications });
      }
      if (view === 'profile') await loadProfile();
      if (view === 'security') await loadSecurity();
    } catch (error) {
      notice(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadProfile() {
    const row = await signed('/profile');
    setProfile({ name: row.name || '', email: row.email || '', phone: row.profile?.phone || '', city: row.profile?.city || '', state: row.profile?.state || '', address: row.profile?.address || '', document: row.profile?.document || '', bio: row.profile?.bio || '' });
  }

  async function loadSecurity() {
    const [me, sessions] = await Promise.all([signed('/security/me'), signed('/security/sessions')]);
    const admin = user.role === 'ADMIN' ? await signed('/security/admin/summary') : null;
    setSecurity({ me: { ...me, sessions }, admin });
  }

  async function login() {
    setLoading(true);
    setMessage('');
    try {
      const body = authMode === 'login' ? { email: auth.email, password: auth.password } : { ...auth, role: authRole };
      const session = await api(`/auth/${authMode === 'login' ? 'login' : 'register'}`, null, { method: 'POST', body });
      setToken(session.token);
      setUser(session.user);
      setData({});
    } catch (error) {
      notice(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function createRequest() {
    if (!selected) return;
    try {
      const result = await signed('/requests', { method: 'POST', body: { serviceId: selected.id, scheduledAt: requestForm.scheduledAt, address: requestForm.address, notes: requestForm.notes, paymentMethod: requestForm.paymentMethod, card: { number: requestForm.cardNumber, holderName: requestForm.cardHolderName, expiry: requestForm.cardExpiry, cvv: requestForm.cardCvv } } });
      setSelected(null);
      setRequestForm({ scheduledAt: '', address: '', notes: '', paymentMethod: 'PIX', cardNumber: '', cardHolderName: '', cardExpiry: '', cardCvv: '' });
      notice(result.message);
      await loadData();
      if (result.payment?.method === 'PIX') Alert.alert('PIX gerado', result.payment.pix_qr_payload || result.payment.pix_code || 'Pagamento PIX pendente.');
      if (result.payment?.method === 'BOLETO') Alert.alert('Boleto gerado', result.payment.digitable_line || result.payment.boleto_code || 'Boleto pendente.');
    } catch (error) {
      notice(error.message);
    }
  }

  async function patchRequest(id, status) {
    try {
      const result = await signed(`/requests/${id}/status`, { method: 'PATCH', body: { status } });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function confirmPix(id) {
    try {
      const result = await signed(`/requests/${id}/confirm-payment`, { method: 'PATCH' });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function subscribe(planId) {
    try {
      const result = await signed('/plans/subscribe', { method: 'POST', body: { planId } });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function updatePlanBillingStatus(id, status) {
    try {
      const result = await signed(`/admin/plan-billing/${id}/status`, { method: 'PATCH', body: { status } });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function saveService() {
    try {
      const result = await signed('/services', { method: 'POST', body: serviceForm });
      notice(result.message);
      setServiceForm({ categoryId: '', title: '', description: '', price: '', durationMinutes: '60' });
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }


  async function toggleService(item) {
    try {
      const status = item.status === 'ATIVO' ? 'PAUSADO' : 'ATIVO';
      const result = await signed(`/services/${item.id}/status`, { method: 'PATCH', body: { status } });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function saveProfile() {
    try {
      const result = await signed('/profile', { method: 'PATCH', body: profile });
      setToken(result.token);
      setUser(result.user);
      notice(result.message);
    } catch (error) {
      notice(error.message);
    }
  }

  async function changePassword() {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      notice('A confirmação da senha não confere.');
      return;
    }

    try {
      const result = await signed('/security/password', {
        method: 'PATCH',
        body: {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        }
      });
      setToken(result.token);
      setUser(result.user);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notice(result.message);
      await loadSecurity();
    } catch (error) {
      notice(error.message);
    }
  }

  async function revokeOtherSessions() {
    try {
      const result = await signed('/security/sessions/revoke-others', { method: 'PATCH' });
      notice(result.message);
      await loadSecurity();
    } catch (error) {
      notice(error.message);
    }
  }

  async function markNotification(item) {
    try {
      await signed(`/notifications/${item.id}/read`, { method: 'PATCH' });
      if (item.action_view) setView(item.action_view);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function submitVerification() {
    try {
      const result = await signed('/verification/mine', {
        method: 'POST',
        body: {
          documentType: verificationForm.documentType,
          documentNumber: verificationForm.documentNumber,
          documentUrl: verificationForm.documentUrl,
          notes: verificationForm.notes
        }
      });
      setVerificationForm((current) => ({ ...current, documentNumber: '', documentUrl: '', notes: '' }));
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function reviewVerification(item, status) {
    try {
      const result = await signed(`/verification/admin/${item.id}`, {
        method: 'PATCH',
        body: { status, reviewNote: verificationForm.reviewNote }
      });
      setVerificationForm((current) => ({ ...current, reviewNote: '' }));
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function savePayout() {
    try {
      const result = await signed('/payouts/account', { method: 'PATCH', body: payout });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function withdraw() {
    try {
      const result = await signed('/payouts/withdraw', { method: 'POST', body: { amount: withdrawAmount, method: payout.payoutMethod } });
      notice(result.message);
      setWithdrawAmount('');
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function createSupportTicket() {
    try {
      const form = supportForm;
      const result = await signed('/support/tickets', { method: 'POST', body: form });
      notice(result.message);
      setSupportForm({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
      await loadData();
      await selectSupportTicket({ id: result.ticketId, subject: form.subject, category: form.category, priority: form.priority, status: 'ABERTO' });
    } catch (error) {
      notice(error.message);
    }
  }

  async function selectSupportTicket(ticket) {
    try {
      setSupportSelected(ticket);
      const rows = await signed(`/support/tickets/${ticket.id}/messages`);
      setSupportMessages(rows || []);
    } catch (error) {
      notice(error.message);
    }
  }

  async function replySupportTicket() {
    if (!supportSelected) return;
    try {
      const result = await signed(`/support/tickets/${supportSelected.id}/messages`, { method: 'POST', body: { message: supportReply } });
      notice(result.message);
      setSupportReply('');
      await selectSupportTicket(supportSelected);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function updateSupportTicketStatus(status) {
    if (!supportSelected) return;
    try {
      const result = await signed(`/support/tickets/${supportSelected.id}/status`, { method: 'PATCH', body: { status } });
      notice(result.message);
      await loadData();
      await selectSupportTicket({ ...supportSelected, status });
    } catch (error) {
      notice(error.message);
    }
  }

  function Button({ children, onPress, variant = 'default', disabled, style }) {
    return (
      <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, s[`button_${variant}`], disabled && s.disabled, pressed && !disabled && s.pressed, style]}>
        <Text style={[s.buttonText, s[`buttonText_${variant}`], disabled && s.disabledText]}>{children}</Text>
      </Pressable>
    );
  }

  function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, secureTextEntry, autoCapitalize, autoCorrect, action }) {
    return (
      <View style={s.field}>
        <View style={s.labelRow}>
          <Text style={s.label}>{label}</Text>
          {action && action}
        </View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          multiline={multiline}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          style={[s.input, multiline && s.textarea]}
        />
      </View>
    );
  }

  function Card({ children, style }) {
    return <View style={[s.card, style]}>{children}</View>;
  }

  function Badge({ children, tone = 'neutral' }) {
    return <View style={[s.badge, s[`badge_${tone}`]]}><Text style={[s.badgeText, s[`badgeText_${tone}`]]}>{children}</Text></View>;
  }

  function Info({ label, value }) {
    return <View style={s.info}><Text style={s.infoLabel}>{label}</Text><Text style={s.infoValue}>{value}</Text></View>;
  }

  function Title({ title, subtitle }) {
    return <View style={s.titleBox}><Text style={s.title}>{title}</Text>{subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}</View>;
  }

  function Empty({ text }) {
    return <Card><Text style={s.muted}>{text}</Text></Card>;
  }

  function Metric({ label, value, tone }) {
    return <Card style={s.metric}><Text style={s.small}>{label}</Text><Text style={[s.metricValue, tone && s[`tone_${tone}`]]}>{value}</Text></Card>;
  }

  function Stat({ label, value, tone }) {
    return <View style={s.stat}><Text style={s.small}>{label}</Text><Text style={[s.statValue, tone && s[`tone_${tone}`]]}>{value}</Text></View>;
  }

  function Message() {
    if (!message) return null;
    const isError = message.toLowerCase().includes('erro') || message.toLowerCase().includes('nao') || message.toLowerCase().includes('inv');
    return <View style={[s.message, isError ? s.messageError : s.messageOk]}><Text style={[s.messageText, isError ? s.messageTextError : s.messageTextOk]}>{message}</Text></View>;
  }

  function Chip({ active, children, onPress }) {
    return <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]}><Text style={[s.chipText, active && s.chipTextActive]}>{children}</Text></Pressable>;
  }

  function RouteIcon({ route, active, large }) {
    const type = routeIcons[route] || 'dashboard';
    const color = active ? c.primary : c.muted;
    const boxStyle = [large ? s.iconBoxLarge : s.iconBox, active && s.iconBoxActive];
    const line = [s.iconLine, { backgroundColor: color }];
    const outline = [s.iconOutline, { borderColor: color }];
    const dot = [s.iconDot, { backgroundColor: color }];

    if (type === 'dashboard') {
      return <View style={boxStyle}><View style={s.iconGrid}>{[0, 1, 2, 3].map((item) => <View key={item} style={dot} />)}</View></View>;
    }
    if (type === 'search') {
      return <View style={boxStyle}><View style={outline} /><View style={[s.iconHandle, { backgroundColor: color }]} /></View>;
    }
    if (type === 'list' || type === 'checklist' || type === 'report') {
      return <View style={boxStyle}><View style={s.iconList}>{[0, 1, 2].map((item) => <View key={item} style={line} />)}</View></View>;
    }
    if (type === 'calendar') {
      return <View style={boxStyle}><View style={[s.iconCalendar, { borderColor: color }]}><View style={[s.iconCalendarTop, { backgroundColor: color }]} /><View style={line} /><View style={line} /></View></View>;
    }
    if (type === 'receipt') {
      return <View style={boxStyle}><View style={[s.iconReceipt, { borderColor: color }]}><View style={line} /><View style={line} /><View style={line} /></View></View>;
    }
    if (type === 'wallet' || type === 'cash' || type === 'card') {
      return <View style={boxStyle}><View style={[s.iconWallet, { borderColor: color }]}><View style={[s.iconWalletDot, { backgroundColor: color }]} /></View></View>;
    }
    if (type === 'menu') {
      return <View style={boxStyle}><View style={s.iconList}>{[0, 1, 2].map((item) => <View key={item} style={line} />)}</View></View>;
    }
    if (type === 'alert') {
      return <View style={boxStyle}><View style={[s.iconAlert, { borderColor: color }]}><View style={[s.iconAlertDot, { backgroundColor: color }]} /></View></View>;
    }
    if (type === 'chat') {
      return <View style={boxStyle}><View style={[s.iconChat, { borderColor: color }]}><View style={[s.iconChatLine, { backgroundColor: color }]} /><View style={[s.iconChatLine, { backgroundColor: color, width: 9 }]} /></View></View>;
    }
    return (
      <View style={boxStyle}>
        <View style={[s.iconSymbol, { borderColor: color }]}>
          <Text style={[s.iconSymbolText, { color }]}>
            {type === 'shield' ? 'V' : type === 'star' ? '*' : type === 'target' ? '+' : type === 'users' ? '2' : type === 'tag' ? '$' : type === 'spark' ? '+' : '.'}
          </Text>
        </View>
      </View>
    );
  }

  function Login() {
    const [showPassword, setShowPassword] = useState(false);

    const update = (field, value) => setAuth((current) => ({ ...current, [field]: value }));
    const demo = (email, password) => {
      setAuthMode('login');
      setAuth((current) => ({ ...current, email, password }));
    };

    const isEmailValid = auth.email.includes('@') && auth.email.includes('.');
    const isStrongPassword = auth.password.length >= 8 && /[a-z]/.test(auth.password) && /[A-Z]/.test(auth.password) && /[0-9]/.test(auth.password);
    const isPasswordValid = authMode === 'login' ? auth.password.length >= 8 : isStrongPassword;
    const canSubmit = isEmailValid && isPasswordValid && !loading;

    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.flex}>
        <ScrollView contentContainerStyle={s.authScroll} keyboardShouldPersistTaps="handled">
          <Card style={s.hero}>
            <View style={s.rowBetween}>
              <Badge tone="primary">Marketplace</Badge>
              <Button variant="ghost" onPress={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? '☀️ Claro' : '🌙 Escuro'}
              </Button>
            </View>
            <Text style={s.heroTitle}>Pra Já</Text>
            <Text style={s.muted}>Acesse sua conta ou cadastre-se para começar.</Text>
          </Card>

          <Card>
            <View style={s.segmented}>
              <Button variant={authMode === 'login' ? 'primary' : 'ghost'} style={s.segmentButton} onPress={() => setAuthMode('login')}>Entrar</Button>
              <Button variant={authMode === 'register' ? 'primary' : 'ghost'} style={s.segmentButton} onPress={() => setAuthMode('register')}>Cadastrar</Button>
            </View>

            {authMode === 'register' ? (
              <View style={s.chips}>
                <Chip active={authRole === 'CLIENTE'} onPress={() => setAuthRole('CLIENTE')}>Cliente</Chip>
                <Chip active={authRole === 'PRESTADOR'} onPress={() => setAuthRole('PRESTADOR')}>Prestador</Chip>
              </View>
            ) : null}

            {authMode === 'register' ? (
              <Field label="Nome" value={auth.name} onChangeText={(v) => update('name', v)} placeholder="Ex: Joao da Silva" autoCapitalize="words" />
            ) : null}

            <Field
              label="Email"
              value={auth.email}
              onChangeText={(v) => update('email', v)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="seu@email.com"
            />

            <Field
              label="Senha"
              value={auth.password}
              onChangeText={(v) => update('password', v)}
              secureTextEntry={!showPassword}
              placeholder="Mínimo de 8 caracteres"
              action={
                <Pressable onPress={() => setShowPassword(!showPassword)}>
                  <Text style={s.linkText}>{showPassword ? 'Ocultar' : 'Mostrar'}</Text>
                </Pressable>
              }
            />
            {authMode === 'register' ? <Text style={s.small}>Use 8 caracteres com maiúscula, minúscula e número.</Text> : null}

            {authMode === 'register' ? (
              <>
                <Field label="Telefone" value={auth.phone} onChangeText={(v) => update('phone', v)} keyboardType="phone-pad" placeholder="(00) 00000-0000" />
                <View style={s.twoCols}>
                  <Field label="Cidade" value={auth.city} onChangeText={(v) => update('city', v)} placeholder="Sua cidade" />
                  <Field label="UF" value={auth.state} onChangeText={(v) => update('state', v)} placeholder="SP" autoCapitalize="characters" />
                </View>
                {authRole === 'CLIENTE' ? <Field label="Endereço" value={auth.address} onChangeText={(v) => update('address', v)} placeholder="Rua, Número, Bairro" /> : null}
                {authRole === 'PRESTADOR' ? <Field label="Documento" value={auth.document} onChangeText={(v) => update('document', v)} keyboardType="number-pad" /> : null}
                {authRole === 'PRESTADOR' ? <Field label="Bio" value={auth.bio} onChangeText={(v) => update('bio', v)} multiline placeholder="Fale um pouco sobre seus serviços..." /> : null}
              </>
            ) : null}

            <Button
              variant="primary"
              disabled={!canSubmit}
              onPress={login}
              style={{ marginTop: 8 }}
            >
              {loading ? 'Aguarde...' : authMode === 'login' ? 'Entrar' : 'Criar conta'}
            </Button>
          </Card>

          <Card>
            <Text style={s.cardTitle}>Contas de teste</Text>
            <View style={s.chips}>
              <Button variant="soft" onPress={() => demo('cliente@servicos.local', 'cliente123')}>Cliente</Button>
              <Button variant="soft" onPress={() => demo('prestador@servicos.local', 'prestador123')}>Prestador</Button>
              <Button variant="soft" onPress={() => demo('admin@servicos.local', 'admin123')}>Admin</Button>
            </View>
          </Card>
          <Message />
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  function BottomNav({ items }) {
    return (
      <View style={s.bottomNavWrap}>
        <View style={s.bottomNav}>
          {items.map(([id, title], index) => {
            const active = id === 'menu'
              ? !items.some(([itemId]) => itemId !== 'menu' && itemId === view)
              : view === id;
            const prominent = index === Math.floor(items.length / 2);
            return (
              <Pressable
                key={id}
                onPress={() => setView(id)}
                style={[
                  s.bottomItem,
                  prominent && s.bottomItemProminent,
                  active && s.bottomItemActive,
                  active && prominent && s.bottomItemProminentActive
                ]}
              >
                <RouteIcon route={id} active={active || prominent} large={prominent} />
                <Text numberOfLines={1} style={[s.bottomText, active && s.bottomTextActive, prominent && s.bottomTextProminent]}>{title}</Text>
                {active && !prominent ? <View style={s.bottomIndicator} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  function Shell() {
    const items = nav[user.role] || [];
    const activeLabel = view === 'menu' ? 'Menu' : items.find(([id]) => id === view)?.[1] || 'Painel';
    const rolePillStyle = user.role === 'ADMIN' ? s.roleAdmin : user.role === 'PRESTADOR' ? s.roleProvider : s.roleClient;
    const rolePillTextStyle = user.role === 'ADMIN' ? s.roleTextAdmin : user.role === 'PRESTADOR' ? s.roleTextProvider : s.roleTextClient;
    return (
      <View style={s.screen}>
        <View style={s.header}>
          <View style={s.headerBrand}>
            <View style={s.brandMark}><Text style={s.brandMarkText}>P</Text></View>
            <View style={s.fill}>
              <Text style={s.appName}>Pra Já</Text>
              <View style={s.roleLine}>
                <View style={[s.rolePill, rolePillStyle]}><Text style={[s.rolePillText, rolePillTextStyle]}>{roles[user.role]}</Text></View>
                <Text style={s.small}>{activeLabel}</Text>
              </View>
            </View>
          </View>
          <View style={s.headerButtons}>
            <Pressable onPress={() => setTheme(theme === 'dark' ? 'light' : 'dark')} style={({ pressed }) => [s.headerAction, pressed && s.pressed]}>
              <Text style={s.headerActionText}>{theme === 'dark' ? 'Claro' : 'Escuro'}</Text>
            </Pressable>
            <Pressable onPress={logout} style={({ pressed }) => [s.headerAction, s.headerActionDanger, pressed && s.pressed]}>
              <Text style={[s.headerActionText, s.headerActionTextDanger]}>Sair</Text>
            </Pressable>
          </View>
        </View>
        <Message />
        {loading ? <View style={s.loading}><ActivityIndicator color={c.primary} size="large" /><Text style={s.muted}>Carregando dados...</Text></View> : <ScrollView style={s.main} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>{content()}</ScrollView>}
        <BottomNav items={bottomNav[user.role] || items.slice(0, 5)} />
        <RequestModal />
      </View>
    );
  }

  function content() {
    if (view === 'menu') return Menu();
    if (view === 'alerts') return Alerts();
    if (view === 'notifications') return Notifications();
    if (view === 'support') return Support();
    if (view === 'security') return Security();
    if (view === 'verification' || view === 'verifications') return Verification();
    if (user.role === 'CLIENTE') {
      if (view === 'overview') return ClientOverview();
      if (view === 'routine') return ClientRoutine();
      if (view === 'budget') return ClientBudget();
      if (view === 'agenda') return ClientAgenda();
      if (view === 'services') return ClientServices();
      if (view === 'requests') return Requests('CLIENTE');
      if (view === 'payments') return Payments();
      if (view === 'boletos') return Boletos();
      if (view === 'plans') return Plans();
      return Profile();
    }
    if (user.role === 'PRESTADOR') {
      if (view === 'overview') return ProviderOverview();
      if (view === 'goals') return ProviderGoals();
      if (view === 'pricing') return ProviderPricing();
      if (view === 'clients') return ProviderClients();
      if (view === 'services') return ProviderServices();
      if (view === 'requests') return Requests('PRESTADOR');
      if (view === 'finance') return ProviderFinance();
      if (view === 'boletos') return Boletos();
      if (view === 'payouts') return Payouts();
      if (view === 'plans') return Plans();
      if (view === 'reviews') return Reviews();
      if (view === 'agenda') return Agenda();
      return Profile();
    }
    if (view === 'overview') return AdminOverview();
    if (view === 'simulator') return AdminSimulator();
    if (view === 'reports') return AdminReports();
    if (view === 'audit') return AdminAudit();
    if (view === 'finance') return AdminFinance();
    if (view === 'boletos') return Boletos();
    if (view === 'withdrawals') return AdminWithdrawals();
    if (view === 'plans') return AdminPlans();
    if (view === 'users') return AdminUsers();
    if (view === 'categories') return AdminCategories();
    if (view === 'operations') return AdminOperations();
    return Profile();
  }

  function Menu() {
    const labels = Object.fromEntries((nav[user.role] || []).map(([id, title]) => [id, title]));
    const groups = menuGroups[user.role] || [];
    const rolePillStyle = user.role === 'ADMIN' ? s.roleAdmin : user.role === 'PRESTADOR' ? s.roleProvider : s.roleClient;
    const rolePillTextStyle = user.role === 'ADMIN' ? s.roleTextAdmin : user.role === 'PRESTADOR' ? s.roleTextProvider : s.roleTextClient;
    return (
      <View style={s.menuScreen}>
        <Title title="Menu" subtitle="Todas as areas do aplicativo organizadas por categoria." />
        <View style={s.menuProfile}>
          <View style={s.brandMark}><Text style={s.brandMarkText}>{user.name?.slice(0, 1).toUpperCase() || 'P'}</Text></View>
          <View style={s.fill}>
            <Text style={s.cardTitle}>{user.name}</Text>
            <View style={s.roleLine}>
              <View style={[s.rolePill, rolePillStyle]}><Text style={[s.rolePillText, rolePillTextStyle]}>{roles[user.role]}</Text></View>
              <Text style={s.muted}>{user.email}</Text>
            </View>
          </View>
          <Button variant="soft" onPress={() => setView('profile')}>Perfil</Button>
        </View>
        {groups.map(([groupTitle, ids]) => (
          <View key={groupTitle} style={s.menuSection}>
            <View style={s.menuGroupHead}>
              <Text style={s.menuSectionTitle}>{groupTitle}</Text>
              <Text style={s.menuGroupCount}>{ids.length} areas</Text>
            </View>
            <View style={s.menuList}>
              {ids.map((id, index) => {
                const active = view === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setView(id)}
                    style={({ pressed }) => [
                      s.menuRow,
                      active && s.menuRowActive,
                      index < ids.length - 1 && s.menuRowDivider,
                      pressed && s.pressed
                    ]}
                  >
                    <RouteIcon route={id} active={active} large />
                    <View style={s.fill}>
                      <Text style={[s.menuText, active && s.menuTextActive]}>{labels[id] || id}</Text>
                      <Text style={s.menuDescription}>{routeDetails[id]?.[1] || 'Abrir area do aplicativo'}</Text>
                    </View>
                    {active ? <Badge tone="primary">Atual</Badge> : <Text style={s.menuChevron}>{'>'}</Text>}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </View>
    );
  }

  function Alerts() {
    const requests = data.requests || [];
    const services = data.services || [];
    const users = data.users || [];
    const withdrawals = data.withdrawals || [];
    const billings = user.role === 'ADMIN' ? (data.planBilling || []) : (data.plans?.billings || []);
    const openStatuses = ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'];
    const overdueRequests = requests.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() < Date.now() && openStatuses.includes(item.status));
    const pendingPayments = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');
    const overdueBillings = billings.filter((item) => item.due_date && new Date(item.due_date).getTime() < Date.now() && (item.status || item.payment_status) === 'PENDENTE');
    const pendingWithdrawals = withdrawals.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status));
    const missingProfiles = users.filter((item) => !item.phone || !item.city || !item.state);
    const waitingRequests = requests.filter((item) => item.status === 'SOLICITADO');
    const pausedServices = services.filter((item) => item.status === 'PAUSADO');
    const pendingFee = Number(data.payouts?.balance?.pending_fee_amount || 0);
    const rows = user.role === 'CLIENTE'
      ? [
        ['Agenda', overdueRequests.length, 'Atendimentos atrasados', 'Revise solicitações abertas que passaram da data agendada.', 'agenda'],
        ['Financeiro', pendingPayments.length + overdueBillings.length, 'Pagamentos pendentes', 'Confira boletos e pagamentos de serviços.', 'boletos'],
        ['Pedidos', requests.filter((item) => openStatuses.includes(item.status)).length, 'Solicitações em andamento', 'Acompanhe status e próximos passos.', 'requests']
      ]
      : user.role === 'PRESTADOR'
        ? [
          ['Pedidos', waitingRequests.length, 'Pedidos aguardando resposta', 'Aceite ou acompanhe novas solicitações.', 'requests'],
          ['Serviços', pausedServices.length, 'Serviços pausados', 'Ative ofertas importantes para aparecer no catálogo.', 'services'],
          ['Financeiro', pendingFee ? 1 : 0, 'Taxas pendentes', pendingFee ? `${brl(pendingFee)} em taxas aguardam compensação.` : 'Nenhuma taxa pendente.', 'finance']
        ]
        : [
          ['Operação', overdueRequests.length, 'Atendimentos atrasados', 'Solicitações abertas que passaram da data agendada.', 'operations'],
          ['Boletos', overdueBillings.length, 'Boletos vencidos', 'Cobranças de planos precisam de regularização.', 'boletos'],
          ['Usuários', missingProfiles.length, 'Perfis incompletos', 'Contas sem telefone, cidade ou estádo.', 'users'],
          ['Saques', pendingWithdrawals.length, 'Saques em fila', 'Solicitações aguardando processamento.', 'withdrawals']
        ];
    const critical = rows.filter(([, count]) => count > 0).length;
    return <View style={s.stack}><Title title="Alertas" subtitle="Prioridades calculadas automaticamente pelo sistema." /><View style={s.metricGrid}><Metric label="Áreas OK" value={String(rows.length - critical)} tone="success" /><Metric label="Pendências" value={String(critical)} tone={critical ? 'warning' : 'success'} /></View>{rows.map(([area, count, title, detail, target]) => <Card key={area}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{detail}</Text></View><Badge tone={count ? 'danger' : 'success'}>{count ? String(count) : 'OK'}</Badge></View><Info label="Área" value={area} /><Button variant="soft" onPress={() => setView(target)}>Abrir</Button></Card>)}</View>;
  }

  function Notifications() {
    const rows = data.notifications || [];
    const unread = rows.filter((item) => !item.read_at).length;
    return <View style={s.stack}><Title title="Notificações" subtitle="Avisos da sua conta e da plataforma." /><View style={s.metricGrid}><Metric label="Não lidas" value={String(unread)} tone={unread ? 'warning' : 'success'} /><Metric label="Total" value={String(rows.length)} /></View>{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.message}</Text></View><Badge tone={item.read_at ? 'neutral' : 'primary'}>{item.type}</Badge></View><Info label="Quando" value={when(item.created_at)} /><Button variant="soft" onPress={() => markNotification(item)}>{item.action_view ? 'Abrir' : 'Marcar lida'}</Button></Card>) : <Empty text="Nenhuma notificação." />}</View>;
  }

  function Support() {
    const tickets = data.supportTickets || [];
    const open = tickets.filter((item) => item.status !== 'FECHADO');
    const high = tickets.filter((item) => item.priority === 'ALTA' && item.status !== 'FECHADO');
    const setForm = (field, value) => setSupportForm((current) => ({ ...current, [field]: value }));
    const selected = supportSelected && tickets.find((item) => item.id === supportSelected.id)
      ? tickets.find((item) => item.id === supportSelected.id)
      : supportSelected;

    return (
      <View style={s.stack}>
        <Title title={user.role === 'ADMIN' ? 'Chamados' : 'Suporte'} subtitle={user.role === 'ADMIN' ? 'Atendimento centralizado de clientes e prestadores.' : 'Abra chamados e acompanhe respostas da plataforma.'} />
        <View style={s.metricGrid}>
          <Metric label="Abertos" value={String(open.length)} tone={open.length ? 'warning' : 'success'} />
          <Metric label="Alta prioridade" value={String(high.length)} tone={high.length ? 'warning' : 'success'} />
        </View>

        {user.role !== 'ADMIN' ? (
          <Card>
            <Text style={s.cardTitle}>Novo chamado</Text>
            <Field label="Assunto" value={supportForm.subject} onChangeText={(v) => setForm('subject', v)} placeholder="Ex: Duvida sobre pagamento" />
            <Text style={s.label}>Categoria</Text>
            <View style={s.chips}>{['PAGAMENTO', 'ATENDIMENTO', 'PLANO', 'CONTA', 'TECNICO', 'OUTRO'].map((item) => <Chip key={item} active={supportForm.category === item} onPress={() => setForm('category', item)}>{item}</Chip>)}</View>
            <Text style={s.label}>Prioridade</Text>
            <View style={s.chips}>{['BAIXA', 'MEDIA', 'ALTA'].map((item) => <Chip key={item} active={supportForm.priority === item} onPress={() => setForm('priority', item)}>{item}</Chip>)}</View>
            <Field label="Mensagem" value={supportForm.message} onChangeText={(v) => setForm('message', v)} multiline placeholder="Descreva o que precisa resolver..." />
            <Button variant="primary" onPress={createSupportTicket}>Abrir chamado</Button>
          </Card>
        ) : null}

        <Text style={s.sectionTitle}>Fila de atendimento</Text>
        {tickets.length ? tickets.map((item) => (
          <Pressable key={item.id} onPress={() => selectSupportTicket(item)} style={({ pressed }) => [s.ticketItem, selected?.id === item.id && s.ticketItemActive, pressed && s.pressed]}>
            <View style={s.cardHead}>
              <View style={s.fill}>
                <Text style={s.cardTitle}>{item.subject}</Text>
                <Text style={s.muted}>{user.role === 'ADMIN' ? `${item.user_name} - ${roles[item.user_role] || item.user_role}` : `${item.category} - ${item.priority}`}</Text>
              </View>
              <Badge tone={item.status === 'FECHADO' ? 'success' : item.priority === 'ALTA' ? 'danger' : 'primary'}>{labelStatus(item.status)}</Badge>
            </View>
            <Info label="Mensagens" value={String(item.messages_count || 0)} />
            <Info label="Atualizado" value={when(item.last_message_at)} />
          </Pressable>
        )) : <Empty text="Nenhum chamado encontrado." />}

        {selected ? (
          <Card>
            <View style={s.cardHead}>
              <View style={s.fill}>
                <Text style={s.cardTitle}>{selected.subject}</Text>
                <Text style={s.muted}>{selected.category} - {selected.priority}</Text>
              </View>
              <Badge>{labelStatus(selected.status)}</Badge>
            </View>
            <View style={s.threadBox}>
              {supportMessages.map((item) => (
                <View key={item.id} style={s.threadMessage}>
                  <Text style={s.small}>{item.sender_name} - {roles[item.sender_role] || item.sender_role} - {when(item.created_at)}</Text>
                  <Text style={s.body}>{item.message}</Text>
                </View>
              ))}
              {!supportMessages.length ? <Text style={s.muted}>Selecione um chamado para carregar as mensagens.</Text> : null}
            </View>
            {selected.status !== 'FECHADO' ? <Field label="Resposta" value={supportReply} onChangeText={setSupportReply} multiline placeholder="Digite uma resposta..." /> : null}
            <View style={s.actions}>
              {selected.status !== 'FECHADO' ? <Button variant="primary" onPress={replySupportTicket}>Enviar</Button> : null}
              {user.role === 'ADMIN' && selected.status !== 'FECHADO' ? <Button variant="soft" onPress={() => updateSupportTicketStatus('EM_ANALISE')}>Em análise</Button> : null}
              {selected.status !== 'FECHADO' ? <Button variant="danger" onPress={() => updateSupportTicketStatus('FECHADO')}>Fechar</Button> : null}
            </View>
          </Card>
        ) : null}
      </View>
    );
  }

  function ClientServices() {
    const services = data.services || [];
    const categories = data.categories || [];
    const filtered = services.filter((item) => {
      const haystack = `${item.title} ${item.description} ${item.provider_name} ${item.category_name}`.toLowerCase();
      const favoriteMatch = !favoritesOnly || favoriteIds.includes(item.id);
      const priceMatch = !maxPrice || Number(item.price || 0) <= Number(maxPrice || 0);
      const verifiedMatch = !verifiedOnly || Boolean(item.is_verified);
      return haystack.includes(search.toLowerCase()) && (!category || item.category_name === category) && favoriteMatch && priceMatch && verifiedMatch;
    });
    const sorted = [...filtered].sort((a, b) => Number(b.is_verified || 0) - Number(a.is_verified || 0) || Number(b.rating || 0) - Number(a.rating || 0));
    const toggleFavorite = (id) => setFavoriteIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    return <View style={s.stack}><Title title="Buscar serviços" subtitle="Filtros rápidos, favoritos e profissionais verificados." /><Field label="Pesquisar" value={search} onChangeText={setSearch} placeholder="Limpeza, elétrica, pintura..." /><View style={s.twoCols}><Field label="Preço max." value={maxPrice} onChangeText={setMaxPrice} keyboardType="decimal-pad" /><View style={s.field}><Text style={s.label}>Preferencias</Text><View style={s.chips}><Chip active={verifiedOnly} onPress={() => setVerifiedOnly(!verifiedOnly)}>Verificados</Chip><Chip active={favoritesOnly} onPress={() => setFavoritesOnly(!favoritesOnly)}>Favoritos</Chip></View></View></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}><Chip active={!category} onPress={() => setCategory('')}>Todas</Chip>{categories.map((item) => <Chip key={item.id} active={category === item.name} onPress={() => setCategory(item.name)}>{item.name}</Chip>)}</ScrollView>{sorted.length ? sorted.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.provider_name} - {item.category_name}</Text></View><Badge tone="primary">{brl(item.price)}</Badge></View><Text style={s.body}>{item.description}</Text><View style={s.chips}>{item.is_verified ? <Badge tone="success">Verificado</Badge> : null}{Number(item.rating || 0) > 0 ? <Badge>{`${Number(item.rating).toFixed(1)}/5`}</Badge> : null}</View><Info label="Local" value={`${valueOr(item.city)} / ${valueOr(item.state)}`} /><Info label="Duração" value={`${item.duration_minutes || 60} min`} /><View style={s.actions}><Button variant="soft" onPress={() => toggleFavorite(item.id)}>{favoriteIds.includes(item.id) ? 'Remover favorito' : 'Favoritar'}</Button><Button variant="primary" onPress={() => setSelected(item)}>Solicitar</Button></View></Card>) : <Empty text="Nenhum serviço encontrado." />}</View>;
  }

  function ClientOverview() {
    const requests = data.requests || [];
    const services = data.services || [];
    const planInfo = data.plans || {};
    const active = requests.filter((item) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status));
    const pending = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');
    const next = active.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() >= Date.now()).sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
    const recommended = [...services].sort((a, b) => Number(b.is_verified || 0) - Number(a.is_verified || 0) || Number(b.rating || 0) - Number(a.rating || 0)).slice(0, 3);
    return <View style={s.stack}><Title title="Resumo do cliente" subtitle="Atalhos, pendências e proximas contratações." /><View style={s.metricGrid}><Metric label="Em andamento" value={String(active.length)} /><Metric label="Pendências" value={String(pending.length)} tone={pending.length ? 'warning' : 'success'} /><Metric label="Favoritos" value={String(favoriteIds.length)} /><Metric label="Plano" value={planInfo.subscription?.name || 'Gratuito'} /></View><Card><Text style={s.cardTitle}>{next ? 'Próximo atendimento' : 'Próximo passo'}</Text><Text style={s.body}>{next ? `${next.service_title} com ${next.provider_name}` : 'Busque um serviço, salve favoritos e acompanhe tudo pelo celular.'}</Text>{next ? <Info label="Quando" value={when(next.scheduled_at)} /> : null}<View style={s.actions}><Button variant="primary" onPress={() => setView('services')}>Buscar</Button><Button variant="soft" onPress={() => setView(active.length ? 'requests' : 'plans')}>{active.length ? 'Solicitações' : 'Planos'}</Button></View></Card><Text style={s.sectionTitle}>Recomendados</Text>{recommended.length ? recommended.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.provider_name} - {brl(item.price)}</Text>{item.is_verified ? <Badge tone="success">Verificado</Badge> : null}</Card>) : <Empty text="Nenhuma recomendação disponível." />}</View>;
  }

  function ClientRoutine() {
    const requests = data.requests || [];
    const plans = data.plans || {};
    const pendingPayments = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE').length;
    const billings = (plans.billings || []).filter((item) => item.status === 'PENDENTE').length;
    const reviews = requests.filter((item) => item.status === 'CONCLUIDO' && !item.review_rating).length;
    const tasks = [
      ['Perfil atualizado', 'Mantenha telefone e endereço revisados.', 'profile'],
      ['Pagamentos e boletos', `${pendingPayments + billings} pendência(s) financeira(s).`, 'boletos'],
      ['Avaliações', `${reviews} atendimento(s) podem receber avaliação.`, 'requests'],
      ['Favoritos', `${favoriteIds.length} serviço(s) salvo(s).`, 'services']
    ];
    return <View style={s.stack}><Title title="Minha rotina" subtitle="Checklist rapido para manter sua conta organizada." />{tasks.map(([title, detail, target]) => <Card key={title}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{detail}</Text></View><Button variant="soft" onPress={() => setView(target)}>Abrir</Button></View></Card>)}</View>;
  }

  function ClientBudget() {
    const paid = (data.requests || []).filter((item) => item.payment_status === 'PAGO');
    const total = paid.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    const byService = Object.values(paid.reduce((acc, item) => {
      const key = item.service_title || 'Serviço';
      acc[key] = acc[key] || { title: key, count: 0, amount: 0 };
      acc[key].count += 1;
      acc[key].amount += Number(item.total_amount || 0);
      return acc;
    }, {})).sort((a, b) => b.amount - a.amount);
    return <View style={s.stack}><Title title="Gastos" subtitle="Controle quanto você já contratou em serviços." /><View style={s.metricGrid}><Metric label="Total pago" value={brl(total)} tone="success" /><Metric label="Contratações" value={String(paid.length)} /></View>{byService.length ? byService.map((item) => <Card key={item.title}><Text style={s.cardTitle}>{item.title}</Text><Info label="Contratações" value={String(item.count)} /><Info label="Total" value={brl(item.amount)} /></Card>) : <Empty text="Nenhum gasto pago encontrado." />}</View>;
  }

  function ClientAgenda() {
    const scheduled = (data.requests || []).filter((item) => item.scheduled_at);
    const buckets = {
      PROXIMOS: scheduled.filter((item) => new Date(item.scheduled_at).getTime() >= Date.now() && item.status !== 'CANCELADO').sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)),
      ATRASADOS: scheduled.filter((item) => new Date(item.scheduled_at).getTime() < Date.now() && ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status)),
      CONCLUIDOS: scheduled.filter((item) => item.status === 'CONCLUIDO'),
      TODOS: scheduled
    };
    const rows = buckets[clientAgendaFilter] || buckets.PROXIMOS;
    return <View style={s.stack}><Title title="Agenda" subtitle="Linha do tempo dos seus atendimentos." /><View style={s.chips}>{['PROXIMOS', 'ATRASADOS', 'CONCLUIDOS', 'TODOS'].map((item) => <Chip key={item} active={clientAgendaFilter === item} onPress={() => setClientAgendaFilter(item)}>{item === 'PROXIMOS' ? 'Próximos' : item === 'ATRASADOS' ? 'Atrasados' : item === 'CONCLUIDOS' ? 'Concluídos' : 'Todos'}</Chip>)}</View>{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{item.provider_name}</Text></View><Badge>{labelStatus(item.status)}</Badge></View><Info label="Quando" value={when(item.scheduled_at)} /><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /></Card>) : <Empty text="Nenhum atendimento neste filtro." />}</View>;
  }

  function Requests(role) {
    const rows = data.requests || [];
    return <View style={s.stack}><Title title="Solicitações" subtitle={role === 'PRESTADOR' ? 'Nome do cliente, data, horário, endereço e valores.' : 'Acompanhe pagamento e execucao do serviço.'} />{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{role === 'PRESTADOR' ? `Cliente: ${item.client_name}` : `Prestador: ${item.provider_name}`}</Text></View><Badge tone={item.status === 'CONCLUIDO' ? 'success' : item.status === 'CANCELADO' ? 'danger' : 'neutral'}>{labelStatus(item.status)}</Badge></View><Info label="Data e horário" value={when(item.scheduled_at)} /><Info label="Endereço" value={valueOr(item.address)} /><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /><Info label="Valor" value={brl(item.total_amount)} />{role === 'PRESTADOR' ? <><Info label="Taxa" value={brl(item.platform_fee)} /><Info label="Recebe" value={brl(item.provider_amount)} /></> : null}{item.notes ? <Text style={s.body}>Obs.: {item.notes}</Text> : null}<View style={s.actions}>{role === 'CLIENTE' && item.payment_method === 'PIX' && item.payment_status !== 'PAGO' ? <Button variant="primary" onPress={() => confirmPix(item.id)}>Confirmar PIX teste</Button> : null}{role === 'CLIENTE' && !['CONCLUIDO', 'CANCELADO'].includes(item.status) ? <Button variant="danger" onPress={() => patchRequest(item.id, 'CANCELADO')}>Cancelar</Button> : null}{role === 'PRESTADOR' && item.status === 'SOLICITADO' ? <Button variant="primary" onPress={() => patchRequest(item.id, 'ACEITO')}>Aceitar</Button> : null}{role === 'PRESTADOR' && item.status === 'ACEITO' ? <Button variant="primary" onPress={() => patchRequest(item.id, 'EM_ANDAMENTO')}>Iniciar</Button> : null}{role === 'PRESTADOR' && item.status === 'EM_ANDAMENTO' ? <Button variant="primary" onPress={() => patchRequest(item.id, 'CONCLUIDO')}>Finalizar</Button> : null}</View></Card>) : <Empty text="Nenhuma solicitação encontrada." />}</View>;
  }

  function Payments() {
    const rows = data.requests || [];
    return <View style={s.stack}><Title title="Pagamentos" subtitle="PIX, boleto, cartão e dinheiro direto com o prestador." />{rows.map((item) => <Card key={item.id}><View style={s.cardHead}><Text style={s.cardTitle}>{item.service_title}</Text><Badge tone={item.payment_status === 'PAGO' ? 'success' : 'neutral'}>{labelStatus(item.payment_status)}</Badge></View><Info label="Forma" value={payLabel(item.payment_method)} /><Info label="Valor" value={brl(item.total_amount)} />{item.pix_qr_payload && item.payment_status !== 'PAGO' ? <View style={s.pixBox}><View style={s.qr}><Text style={s.qrText}>PIX</Text><Text style={s.qrText}>####</Text><Text style={s.qrText}>####</Text></View><Text style={s.small}>PIX copia e cola</Text><Text style={s.body}>{item.pix_qr_payload}</Text></View> : null}{item.boleto_digitable_line && item.payment_status !== 'PAGO' ? <View style={s.pixBox}><Text style={s.small}>Linha digitavel do boleto</Text><Text style={s.body}>{item.boleto_digitable_line}</Text><Info label="Vencimento" value={when(item.boleto_due_date)} /></View> : null}</Card>)}{!rows.length ? <Empty text="Nenhum pagamento encontrado." /> : null}</View>;
  }

  function Plans() {
    const info = data.plans || { plans: [], subscription: null, usage: {} };
    const active = info.subscription?.id;
    const used = user.role === 'CLIENTE' ? info.usage?.requests_count : info.usage?.services_count;
    const billings = info.billings || [];
    return <View style={s.stack}><Title title="Planos" subtitle="Inclui plano gratuito e planos pagos para cliente ou prestador." />{info.subscription ? <Card><Text style={s.cardTitle}>Atual: {info.subscription.name}</Text><Text style={s.body}>{info.subscription.description}</Text><Text style={s.small}>Uso atual: {Number(used || 0)}</Text></Card> : null}{(info.plans || []).map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.description}</Text></View><Badge tone={Number(item.monthly_price || 0) === 0 ? 'success' : 'primary'}>{Number(item.monthly_price || 0) === 0 ? 'Grátis' : brl(item.monthly_price)}</Badge></View><Info label="Comissão" value={`${Number(item.commission_rate || 0).toFixed(1)}%`} />{item.max_services !== null ? <Info label="Limite serviços" value={String(item.max_services)} /> : null}{item.max_requests_per_month !== null ? <Info label="Solicitações/mês" value={String(item.max_requests_per_month)} /> : null}<Button variant={active === item.id ? 'soft' : 'primary'} disabled={active === item.id} onPress={() => subscribe(item.id)}>{active === item.id ? 'Plano ativo' : 'Assinar'}</Button></Card>)}</View>;
  }

  function Boletos() {
    const serviceRows = (data.requests || []).filter((item) => item.payment_method === 'BOLETO' && item.boleto_digitable_line);
    const planRows = user.role === 'ADMIN' ? (data.planBilling || []) : (data.plans?.billings || []);
    const total = [...serviceRows, ...planRows].reduce((sum, item) => sum + Number(item.amount || item.total_amount || 0), 0);
    return <View style={s.stack}><Title title="Boletos" subtitle="Todas as cobranças de serviços e planos em um so lugar." /><Card><Text style={s.cardTitle}>Resumo</Text><Info label="Total" value={brl(total)} /><Info label="Pendentes" value={String([...serviceRows, ...planRows].filter((item) => (item.payment_status || item.status) === 'PENDENTE').length)} /></Card>{serviceRows.length ? <Text style={s.sectionTitle}>Boletos de serviços</Text> : null}{serviceRows.map((item) => <Card key={`service-${item.id}`}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>Boleto do serviço</Text></View><Badge>{labelStatus(item.payment_status)}</Badge></View><Info label="Valor" value={brl(item.total_amount)} /><Info label="Vencimento" value={valueOr(item.boleto_due_date)} /><Text style={s.small}>Linha digitavel: {valueOr(item.boleto_digitable_line)}</Text>{item.payment_status !== 'PAGO' && user.role === 'CLIENTE' ? <Button variant="primary" onPress={() => confirmPix(item.id)}>Confirmar boleto</Button> : null}</Card>)}{planRows.length ? <Text style={s.sectionTitle}>Boletos de planos</Text> : null}{planRows.map((item) => <Card key={`plan-${item.id}`}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.plan_name}</Text><Text style={s.muted}>{user.role === 'ADMIN' ? item.user_name : 'Assinatura do plano'}</Text></View><Badge>{labelStatus(item.status)}</Badge></View><Info label="Valor" value={brl(item.amount)} /><Info label="Vencimento" value={valueOr(item.due_date)} /><Text style={s.small}>Linha digitavel: {valueOr(item.digitable_line)}</Text><Text style={s.small}>Código de barras: {valueOr(item.boleto_code)}</Text></Card>)}{!serviceRows.length && !planRows.length ? <Empty text="Nenhum boleto encontrado." /> : null}</View>;
  }

  function ProviderServices() {
    const rows = data.services || [];
    const cats = data.categories || [];
    const set = (field, value) => setServiceForm((cur) => ({ ...cur, [field]: value }));
    return <View style={s.stack}><Title title="Meus serviços" subtitle="Cadastre, pause e acompanhe seus serviços." /><Card><Text style={s.cardTitle}>Novo serviço</Text><Field label="Categoria ID" value={serviceForm.categoryId} onChangeText={(v) => set('categoryId', v)} placeholder={cats[0] ? `${cats[0].id} - ${cats[0].name}` : 'ID'} keyboardType="numeric" /><Field label="Titulo" value={serviceForm.title} onChangeText={(v) => set('title', v)} /><Field label="Descrição" value={serviceForm.description} onChangeText={(v) => set('description', v)} multiline /><View style={s.twoCols}><Field label="Preço" value={serviceForm.price} onChangeText={(v) => set('price', v)} keyboardType="decimal-pad" /><Field label="Minutos" value={serviceForm.durationMinutes} onChangeText={(v) => set('durationMinutes', v)} keyboardType="numeric" /></View><Text style={s.small}>Categorias: {cats.map((item) => `${item.id}-${item.name}`).join(', ')}</Text><Button variant="primary" onPress={saveService}>Cadastrar</Button></Card>{rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.category_name}</Text></View><Badge tone={item.status === 'ATIVO' ? 'success' : 'neutral'}>{labelStatus(item.status)}</Badge></View><Text style={s.body}>{item.description}</Text><Info label="Preço" value={brl(item.price)} /><Button variant="soft" onPress={() => toggleService(item)}>{item.status === 'ATIVO' ? 'Pausar' : 'Ativar'}</Button></Card>)}</View>;
  }

  function ProviderOverview() {
    const requests = data.requests || [];
    const services = data.services || [];
    const balance = data.payouts?.balance || {};
    const active = requests.filter((item) => ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status));
    const done = requests.filter((item) => item.status === 'CONCLUIDO');
    const net = requests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
    const next = active.filter((item) => item.scheduled_at).sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
    return <View style={s.stack}><Title title="Resumo do prestador" subtitle="Atendimentos, receita e próximos passos." /><View style={s.metricGrid}><Metric label="Serviços ativos" value={String(services.filter((item) => item.status === 'ATIVO').length)} /><Metric label="Em andamento" value={String(active.length)} /><Metric label="Receita líquida" value={brl(net)} tone="success" /><Metric label="Saldo" value={brl(balance.available_amount)} tone="success" /></View><Card><Text style={s.cardTitle}>{next ? 'Próximo cliente' : 'Pronto para receber pedidos'}</Text><Text style={s.body}>{next ? `${next.client_name} - ${next.service_title}` : 'Mantenha seus serviços ativos e acompanhe oportunidades pelo painel.'}</Text>{next ? <Info label="Quando" value={when(next.scheduled_at)} /> : null}<View style={s.actions}><Button variant="primary" onPress={() => setView('requests')}>Solicitações</Button><Button variant="soft" onPress={() => setView(done.length ? 'finance' : 'services')}>{done.length ? 'Financeiro' : 'Serviços'}</Button></View></Card></View>;
  }

  function ProviderGoals() {
    const requests = data.requests || [];
    const services = data.services || [];
    const completed = requests.filter((item) => item.status === 'CONCLUIDO').length;
    const revenue = requests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
    const activeServices = services.filter((item) => item.status === 'ATIVO').length;
    const cards = [
      ['Concluir 10 atendimentos', completed, 10, 'requests'],
      ['Alcancar R$ 2.000 líquidos', revenue, 2000, 'finance'],
      ['Manter 3 serviços ativos', activeServices, 3, 'services']
    ];
    return <View style={s.stack}><Title title="Metas" subtitle="Acompanhe progresso comercial no celular." />{cards.map(([title, current, target, nextView]) => <Card key={title}><Text style={s.cardTitle}>{title}</Text><Info label="Progresso" value={`${Number(current).toFixed(current > 20 ? 2 : 0)} de ${target}`} /><View style={s.progress}><View style={[s.progressFill, { width: `${Math.min(100, (Number(current || 0) / Number(target || 1)) * 100)}%` }]} /></View><Button variant="soft" onPress={() => setView(nextView)}>Abrir</Button></Card>)}</View>;
  }

  function ProviderPricing() {
    const services = data.services || [];
    const requests = data.requests || [];
    return <View style={s.stack}><Title title="Precificação" subtitle="Compare demanda, receita e sugestão de preço." />{services.length ? services.map((service) => {
      const serviceRequests = requests.filter((item) => item.service_id === service.id || item.service_title === service.title);
      const revenue = serviceRequests.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
      const demand = serviceRequests.length;
      const suggested = Number(service.price || 0) * (demand >= 5 ? 1.12 : demand <= 1 ? 0.95 : 1);
      return <Card key={service.id}><Text style={s.cardTitle}>{service.title}</Text><Text style={s.muted}>{service.category_name}</Text><View style={s.metricGrid}><Stat label="Atual" value={brl(service.price)} /><Stat label="Sugerido" value={brl(suggested)} tone="success" /><Stat label="Pedidos" value={String(demand)} /><Stat label="Receita" value={brl(revenue)} /></View><Text style={s.small}>{demand >= 5 ? 'Boa demanda: pode testár reajuste.' : demand <= 1 ? 'Baixa demanda: revise descrição ou oferta.' : 'Preço em faixa saudavel.'}</Text></Card>;
    }) : <Empty text="Cadastre serviços para analisar precificação." />}</View>;
  }

  function ProviderClients() {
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
    const visible = clients.filter((item) => providerClientFilter === 'RECORRENTES' ? item.requests > 1 : providerClientFilter === 'PENDENTES' ? item.pending > 0 : true);
    return <View style={s.stack}><Title title="Clientes" subtitle="Carteira, recorrência e valor por cliente." /><View style={s.chips}>{['TODOS', 'RECORRENTES', 'PENDENTES'].map((item) => <Chip key={item} active={providerClientFilter === item} onPress={() => setProviderClientFilter(item)}>{item === 'TODOS' ? 'Todos' : item === 'RECORRENTES' ? 'Recorrentes' : 'Pendentes'}</Chip>)}</View>{visible.length ? visible.map((item) => <Card key={item.name}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.services.slice(0, 3).join(', ') || 'Sem serviço informado'}</Text><View style={s.metricGrid}><Stat label="Pedidos" value={String(item.requests)} /><Stat label="Concluídos" value={String(item.completed)} /><Stat label="Pendentes" value={String(item.pending)} tone={item.pending ? 'warning' : 'success'} /><Stat label="Receita" value={brl(item.revenue)} tone="success" /></View><Info label="Último atendimento" value={when(item.lastDate)} /></Card>) : <Empty text="Nenhum cliente neste filtro." />}</View>;
  }

  function ProviderFinance() {
    const rows = data.requests || [];
    const balance = data.payouts?.balance || {};
    const gross = rows.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    const fees = rows.reduce((sum, item) => sum + Number(item.platform_fee || 0), 0);
    const net = rows.reduce((sum, item) => sum + Number(item.provider_amount || 0), 0);
    return <View style={s.stack}><Title title="Financeiro" subtitle="Saldo disponível, taxas e repasses do prestador." /><View style={s.metricGrid}><Metric label="Disponível" value={brl(balance.available_amount)} tone="success" /><Metric label="Taxa pendente" value={brl(balance.pending_fee_amount)} tone="warning" /><Metric label="Líquido" value={brl(net)} /><Metric label="Taxas" value={brl(fees)} /></View><Card><Text style={s.cardTitle}>Resumo</Text><Info label="Volume bruto" value={brl(gross)} /><Info label="Repasse" value={brl(net)} /><Info label="Taxa plataforma" value={brl(fees)} /></Card>{rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.service_title}</Text><Info label="Cliente" value={item.client_name} /><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /><Info label="Taxa" value={brl(item.platform_fee)} /><Info label="Você recebe" value={brl(item.provider_amount)} /></Card>)}</View>;
  }

  function Payouts() {
    const rows = data.payouts?.withdrawals || [];
    const set = (field, value) => setPayout((cur) => ({ ...cur, [field]: value }));
    return <View style={s.stack}><Title title="Saques" subtitle="Cadastre PIX ou conta bancária e solicite retirada." /><Card><Text style={s.cardTitle}>Conta de saque</Text><View style={s.chips}><Chip active={payout.payoutMethod === 'PIX'} onPress={() => set('payoutMethod', 'PIX')}>PIX</Chip><Chip active={payout.payoutMethod === 'CONTA_BANCARIA'} onPress={() => set('payoutMethod', 'CONTA_BANCARIA')}>Conta</Chip></View>{payout.payoutMethod === 'PIX' ? <Field label="Chave PIX" value={payout.pixKey} onChangeText={(v) => set('pixKey', v)} /> : <><Field label="Banco" value={payout.bankName} onChangeText={(v) => set('bankName', v)} /><View style={s.twoCols}><Field label="Agencia" value={payout.agency} onChangeText={(v) => set('agency', v)} /><Field label="Conta" value={payout.accountNumber} onChangeText={(v) => set('accountNumber', v)} /></View></>}<Field label="Titular" value={payout.holderName} onChangeText={(v) => set('holderName', v)} /><Field label="Documento" value={payout.document} onChangeText={(v) => set('document', v)} /><Button variant="primary" onPress={savePayout}>Salvar conta</Button></Card><Card><Text style={s.cardTitle}>Solicitar saque</Text><Field label="Valor" value={withdrawAmount} onChangeText={setWithdrawAmount} keyboardType="decimal-pad" /><Button variant="primary" onPress={withdraw}>Sacar</Button></Card>{rows.map((item) => <Card key={item.id}><View style={s.cardHead}><Text style={s.cardTitle}>{brl(item.amount)}</Text><Badge>{labelStatus(item.status)}</Badge></View><Info label="Método" value={item.method === 'PIX' ? 'PIX' : 'Conta bancária'} /><Info label="Solicitado" value={when(item.created_at)} /></Card>)}</View>;
  }

  function Reviews() {
    const rows = data.reviews || [];
    return <View style={s.stack}><Title title="Avaliações" subtitle="Feedbacks recebidos dos clientes." />{rows.length ? rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{`Nota ${Number(item.rating || 0).toFixed(1)}/5`}</Text><Text style={s.body}>{valueOr(item.comment, 'Sem comentario')}</Text><Text style={s.small}>{item.client_name} - {item.service_title}</Text></Card>) : <Empty text="Ainda não há avaliações." />}</View>;
  }

  function Agenda() {
    const rows = (data.requests || []).filter((item) => item.status !== 'CANCELADO');
    return <View style={s.stack}><Title title="Agenda" subtitle="Serviços programados por data e endereço." />{rows.length ? rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.service_title}</Text><Info label="Cliente" value={item.client_name} /><Info label="Quando" value={when(item.scheduled_at)} /><Info label="Endereço" value={valueOr(item.address)} /><Badge>{labelStatus(item.status)}</Badge></Card>) : <Empty text="Agenda vazia." />}</View>;
  }

  function Security() {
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
          <Button variant="soft" onPress={revokeOtherSessions}>Encerrar outras sessões</Button>
        </Card>
        <Card>
          <Text style={s.cardTitle}>Alterar senha</Text>
          <Field label="Senha atual" value={passwordForm.currentPassword} onChangeText={(v) => setPass('currentPassword', v)} secureTextEntry />
          <Field label="Nova senha" value={passwordForm.newPassword} onChangeText={(v) => setPass('newPassword', v)} secureTextEntry />
          <Field label="Confirmar nova senha" value={passwordForm.confirmPassword} onChangeText={(v) => setPass('confirmPassword', v)} secureTextEntry />
          <Text style={s.small}>Use 8 caracteres com maiúscula, minúscula e número.</Text>
          <Button variant="primary" onPress={changePassword}>Alterar senha</Button>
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
            </View>
            {recentEvents.slice(0, 10).map((item) => <Card key={item.id}><Text style={s.cardTitle}>{securityEventLabel(item.event_type)}</Text><Text style={s.muted}>{item.user_name || item.user_email || item.ip_address || 'Sistema'}</Text><Info label="Risco" value={item.severity} /><Info label="Quando" value={when(item.created_at)} /></Card>)}
          </>
        ) : null}
      </View>
    );
  }

  function Verification() {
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
            <Button variant="primary" onPress={submitVerification}>Enviar para análise</Button>
          </Card>
        ) : (
          <Card>
            <Text style={s.cardTitle}>Observação da análise</Text>
            <Field label="Mensagem" value={verificationForm.reviewNote} onChangeText={(v) => set('reviewNote', v)} multiline />
          </Card>
        )}
        {rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{user.role === 'ADMIN' ? item.provider_name : `${item.document_type} ${item.document_number}`}</Text><Text style={s.muted}>{item.notes || item.review_note || item.provider_email || 'Sem observações'}</Text></View><Badge tone={item.status === 'APROVADO' ? 'success' : item.status === 'RECUSADO' ? 'danger' : 'warning'}>{labelStatus(item.status)}</Badge></View><Info label="Criado" value={when(item.created_at)} />{user.role === 'ADMIN' && item.status === 'PENDENTE' ? <View style={s.actions}><Button variant="primary" onPress={() => reviewVerification(item, 'APROVADO')}>Aprovar</Button><Button variant="danger" onPress={() => reviewVerification(item, 'RECUSADO')}>Recusar</Button></View> : null}</Card>) : <Empty text="Nenhuma verificação encontrada." />}
      </View>
    );
  }

  function Profile() {
    const set = (field, value) => setProfile((cur) => ({ ...cur, [field]: value }));
    return <View style={s.stack}><Title title="Meu perfil" subtitle="Edite seus dados pelo app." /><Card><Field label="Nome" value={profile.name} onChangeText={(v) => set('name', v)} /><Field label="Email" value={profile.email} onChangeText={(v) => set('email', v)} keyboardType="email-address" /><Field label="Telefone" value={profile.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" /><View style={s.twoCols}><Field label="Cidade" value={profile.city} onChangeText={(v) => set('city', v)} /><Field label="UF" value={profile.state} onChangeText={(v) => set('state', v)} /></View>{user.role === 'CLIENTE' ? <Field label="Endereço" value={profile.address} onChangeText={(v) => set('address', v)} /> : null}{user.role === 'PRESTADOR' ? <Field label="Documento" value={profile.document} onChangeText={(v) => set('document', v)} /> : null}{user.role === 'PRESTADOR' ? <Field label="Bio" value={profile.bio} onChangeText={(v) => set('bio', v)} multiline /> : null}<Button variant="primary" onPress={saveProfile}>Salvar perfil</Button></Card></View>;
  }

  function AdminOverview() {
    const o = data.overview || {};
    const users = o.users || {};
    const requests = o.requests || {};
    const payments = o.payments || {};
    const quality = o.quality || {};
    const totalUsers = Number(users.clients || 0) + Number(users.providers || 0) + Number(users.admins || 0);
    const completionRate = Number(requests.total_requests || 0) > 0
      ? `${((Number(requests.completed_requests || 0) / Number(requests.total_requests || 1)) * 100).toFixed(0)}%`
      : '0%';

    return (
      <View style={s.stack}>
        <Title title="Visão geral" subtitle="Painel executivo com usuários, operação, pagamentos e qualidade." />
        <View style={s.metricGrid}>
          <Metric label="Usuários" value={String(totalUsers)} />
          <Metric label="Clientes" value={String(users.clients || 0)} />
          <Metric label="Prestadores" value={String(users.providers || 0)} />
          <Metric label="Admins" value={String(users.admins || 0)} />
        </View>
        <Card>
          <Text style={s.cardTitle}>Operação</Text>
          <Info label="Solicitações" value={String(requests.total_requests || 0)} />
          <Info label="Concluidas" value={String(requests.completed_requests || 0)} />
          <Info label="Taxa conclusao" value={completionRate} />
          <Info label="Avaliação média" value={`${Number(quality.average_rating || 0).toFixed(1)}/5`} />
        </Card>
        <Card>
          <Text style={s.cardTitle}>Financeiro</Text>
          <Info label="Volume bruto" value={brl(requests.gross_volume)} />
          <Info label="Receita plataforma" value={brl(requests.platform_revenue)} />
          <Info label="Repasse prestadores" value={brl(requests.provider_payable)} />
          <Info label="Pago" value={`${String(payments.paid || 0)} pedidos - ${brl(payments.paid_amount)}`} />
          <Info label="Pendente" value={`${String(payments.pending || 0)} pedidos - ${brl(payments.pending_amount)}`} />
        </Card>
      </View>
    );
  }

  function AdminSimulator() {
    const summary = data.planSummary || {};
    const overview = data.overview || {};
    const currentMrr = Number(summary.totals?.monthly_recurring_revenue || 0);
    const gross = Number(overview.requests?.gross_volume || 0);
    const projectedProviders = 5;
    const projectedClients = 20;
    const extraMrr = projectedProviders * 79.9 + projectedClients * 19.9;
    return <View style={s.stack}><Title title="Simulador" subtitle="Projecao rapida de crescimento comercial." /><View style={s.metricGrid}><Metric label="MRR atual" value={brl(currentMrr)} /><Metric label="MRR projetado" value={brl(currentMrr + extraMrr)} tone="success" /><Metric label="Volume atual" value={brl(gross)} /><Metric label="Novos assinantes" value={String(projectedProviders + projectedClients)} /></View><Card><Text style={s.cardTitle}>Cenario padrao</Text><Text style={s.body}>Considera 5 novos prestadores no plano médio de R$ 79,90 e 20 clientes pagos no plano médio de R$ 19,90.</Text><Info label="Incremento mensal" value={brl(extraMrr)} /></Card></View>;
  }

  function AdminReports() {
    const cards = [
      ['Usuários', data.users || [], 'Contas cadastradas'],
      ['Operação', data.requests || [], 'Solicitações registradas'],
      ['Transações', data.transactions || [], 'Lancamentos financeiros'],
      ['Boletos', data.planBilling || [], 'Cobranças de planos'],
      ['Saques', data.withdrawals || [], 'Retiradas solicitadas'],
      ['Planos', data.planSummary?.plans || [], 'Planos comerciais']
    ];
    const totalRows = cards.reduce((sum, [, rows]) => sum + rows.length, 0);
    return <View style={s.stack}><Title title="Relatórios" subtitle="Resumo das bases gerenciais disponíveis no app." /><View style={s.metricGrid}><Metric label="Bases" value={String(cards.length)} /><Metric label="Registros" value={String(totalRows)} tone="success" /></View>{cards.map(([title, rows, detail]) => <Card key={title}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{detail}</Text></View><Badge tone={rows.length ? 'primary' : 'neutral'}>{String(rows.length)}</Badge></View></Card>)}</View>;
  }

  function AdminAudit() {
    const users = data.users || [];
    const requests = data.requests || [];
    const withdrawals = data.withdrawals || [];
    const billings = data.planBilling || [];
    const lateRequests = requests.filter((item) => item.scheduled_at && new Date(item.scheduled_at).getTime() < Date.now() && ['SOLICITADO', 'ACEITO', 'EM_ANDAMENTO'].includes(item.status));
    const pendingPayments = requests.filter((item) => (item.payment_status || 'PENDENTE') === 'PENDENTE');
    const overdueBillings = billings.filter((item) => item.due_date && new Date(item.due_date).getTime() < Date.now() && item.status === 'PENDENTE');
    const missingProfiles = users.filter((item) => !item.phone || !item.city || !item.state);
    const unverified = users.filter((item) => item.role === 'PRESTADOR' && !item.is_verified);
    const pendingWithdrawals = withdrawals.filter((item) => ['SOLICITADO', 'PROCESSANDO'].includes(item.status));
    const checks = [
      ['Atendimentos atrasados', lateRequests.length, 'operations'],
      ['Pagamentos pendentes', pendingPayments.length, 'finance'],
      ['Boletos vencidos', overdueBillings.length, 'boletos'],
      ['Perfis incompletos', missingProfiles.length, 'users'],
      ['Prestadores sem verificação', unverified.length, 'users'],
      ['Saques em fila', pendingWithdrawals.length, 'withdrawals']
    ];
    const score = Math.max(0, 100 - checks.reduce((sum, [, count]) => sum + Math.min(18, Number(count) * 3), 0));
    return <View style={s.stack}><Title title="Auditoria" subtitle="Riscos operacionais, financeiros e cadastrais." /><Card><Text style={s.cardTitle}>Pontuação de controle</Text><Text style={s.heroTitle}>{score}%</Text><View style={s.progress}><View style={[s.progressFill, { width: `${score}%` }]} /></View><Text style={s.small}>{checks.filter(([, count]) => count > 0).length} area(s) exigem atenção.</Text></Card>{checks.map(([title, count, target]) => <Card key={title}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{title}</Text><Text style={s.muted}>{count ? 'Precisa de revisao' : 'Sem pendências'}</Text></View><Badge tone={count ? 'danger' : 'success'}>{String(count)}</Badge></View><Button variant="soft" onPress={() => setView(target)}>Abrir tela</Button></Card>)}<Text style={s.sectionTitle}>Atendimentos para revisar</Text>{lateRequests.slice(0, 5).map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.service_title}</Text><Info label="Cliente" value={valueOr(item.client_name)} /><Info label="Prestador" value={valueOr(item.provider_name)} /><Info label="Agendado" value={when(item.scheduled_at)} /></Card>)}{!lateRequests.length ? <Empty text="Nenhum atendimento atrasado." /> : null}</View>;
  }

  function AdminFinance() {
    const rows = data.transactions || [];
    const requests = data.requests || [];
    const gross = requests.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    const fees = requests.reduce((sum, item) => sum + Number(item.platform_fee || 0), 0);
    return <View style={s.stack}><Title title="Financeiro" subtitle="Pagamentos, taxas, repasses e transações." /><View style={s.metricGrid}><Metric label="Volume" value={brl(gross)} /><Metric label="Taxas" value={brl(fees)} tone="success" /></View>{rows.length ? rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.type}</Text><Info label="Valor" value={brl(item.amount)} /><Info label="Descrição" value={valueOr(item.description)} /><Info label="Data" value={when(item.created_at)} /></Card>) : <Empty text="Nenhuma transação financeira." />}</View>;
  }

  function AdminWithdrawals() {
    const rows = data.withdrawals || [];
    return <View style={s.stack}><Title title="Saques" subtitle="Retiradas solicitadas pelos prestadores." />{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.provider_name}</Text><Text style={s.muted}>{item.method}</Text></View><Badge>{labelStatus(item.status)}</Badge></View><Info label="Valor" value={brl(item.amount)} /><Info label="Solicitado" value={when(item.created_at)} /></Card>) : <Empty text="Nenhum saque solicitado." />}</View>;
  }

  function AdminPlans() {
    const summary = data.planSummary || { plans: [], totals: {} };
    return <View style={s.stack}><Title title="Planos" subtitle="Planos comerciais, assinaturas e regras de cobrança." /><View style={s.metricGrid}><Metric label="Assinaturas" value={String(summary.totals?.active_subscriptions || 0)} /><Metric label="Receita mensal" value={brl(summary.totals?.monthly_recurring_revenue)} tone="success" /></View>{(summary.plans || []).map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{valueOr(item.description, 'Sem descrição')}</Text><Info label="Público" value={roles[item.target_role] || item.target_role} /><Info label="Mensalidade" value={brl(item.monthly_price)} /><Info label="Comissão" value={`${Number(item.commission_rate || 0).toFixed(1)}%`} /><Info label="Multa por atraso" value={`${Number(item.late_fee_rate || 0).toFixed(1)}%`} /><Info label="Vencimento boleto" value={`${Number(item.billing_due_days || 0)} dia(s)`} /><Info label="Assinantes" value={String(item.active_subscriptions || 0)} /></Card>)}</View>;
  }

  function AdminUsers() {
    const rows = data.users || [];
    return <View style={s.stack}><Title title="Usuários" subtitle="Clientes, prestadores e administradores." />{rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.email}</Text></View><Badge>{roles[item.role] || item.role}</Badge></View><Info label="Cidade" value={`${valueOr(item.city)} / ${valueOr(item.state)}`} /><Info label="Plano" value={valueOr(item.plan_name)} /><Info label="Status" value={labelStatus(item.status)} /></Card>)}</View>;
  }

  function AdminCategories() {
    const rows = data.categories || [];
    return <View style={s.stack}><Title title="Categorias" subtitle="Áreas disponíveis para os serviços." />{rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.body}>{valueOr(item.description, 'Sem descrição')}</Text></Card>)}</View>;
  }

  function AdminOperations() {
    const rows = data.requests || [];
    return <View style={s.stack}><Title title="Operação" subtitle="Solicitações, pagamentos e status dos atendimentos." />{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{valueOr(item.client_name)} para {valueOr(item.provider_name)}</Text></View><Badge tone={item.status === 'CONCLUIDO' ? 'success' : item.status === 'CANCELADO' ? 'danger' : 'neutral'}>{labelStatus(item.status)}</Badge></View><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /><Info label="Agendado" value={when(item.scheduled_at)} /><Info label="Valor" value={brl(item.total_amount)} /><Info label="Taxa" value={brl(item.platform_fee)} /></Card>) : <Empty text="Nenhuma solicitação encontrada." />}</View>;
  }

  function RequestModal() {
    if (!selected) return null;
    const set = (field, value) => setRequestForm((cur) => ({ ...cur, [field]: value }));
    return <Modal visible transparent animationType="slide" onRequestClose={() => setSelected(null)}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalBack}><View style={s.modal}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><Text style={s.title}>Solicitar serviço</Text><Text style={s.subtitle}>{selected.title} - {brl(selected.price)}</Text><Field label="Data e horário" value={requestForm.scheduledAt} onChangeText={(v) => set('scheduledAt', v)} placeholder="2026-09-10 14:00" /><Field label="Endereço" value={requestForm.address} onChangeText={(v) => set('address', v)} /><Field label="Observações" value={requestForm.notes} onChangeText={(v) => set('notes', v)} multiline /><Text style={s.label}>Forma de pagamento</Text><View style={s.chips}>{['PIX', 'BOLETO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO'].map((method) => <Chip key={method} active={requestForm.paymentMethod === method} onPress={() => set('paymentMethod', method)}>{payLabel(method)}</Chip>)}</View>{requestForm.paymentMethod.startsWith('CARTAO') ? <><Field label="Nome no cartão" value={requestForm.cardHolderName} onChangeText={(v) => set('cardHolderName', v)} /><Field label="Número" value={requestForm.cardNumber} onChangeText={(v) => set('cardNumber', v)} keyboardType="number-pad" /><View style={s.twoCols}><Field label="Validade" value={requestForm.cardExpiry} onChangeText={(v) => set('cardExpiry', v)} placeholder="12/30" /><Field label="CVV" value={requestForm.cardCvv} onChangeText={(v) => set('cardCvv', v)} keyboardType="number-pad" /></View></> : null}{requestForm.paymentMethod === 'PIX' ? <Text style={s.small}>Em testes, o pagamento PIX é confirmado manualmente na lista de solicitações.</Text> : null}{requestForm.paymentMethod === 'BOLETO' ? <Text style={s.small}>O boleto fica disponível na aba Boletos e pode ser confirmado no ambiente de teste.</Text> : null}{requestForm.paymentMethod === 'DINHEIRO' ? <Text style={s.small}>O cliente paga direto ao prestador e a taxa entra no financeiro do prestador.</Text> : null}<View style={s.actions}><Button variant="ghost" onPress={() => setSelected(null)}>Fechar</Button><Button variant="primary" onPress={createRequest}>Confirmar</Button></View></ScrollView></View></KeyboardAvoidingView></Modal>;
  }

  return <SafeAreaProvider><SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={[s.safe, { backgroundColor: c.bg }]}><StatusBar translucent={false} backgroundColor={c.bg} barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />{user && token ? <Shell /> : <Login />}</SafeAreaView></SafeAreaProvider>;
}

function makeStyles(c) {
  return StyleSheet.create({
    flex: { flex: 1 },
    safe: { flex: 1, backgroundColor: c.bg },
    screen: { flex: 1, backgroundColor: c.bg },
    main: { flex: 1, backgroundColor: c.bg },
    authScroll: { padding: 16, gap: 14, paddingBottom: 30, backgroundColor: c.bg },
    content: { padding: 16, paddingBottom: 28, backgroundColor: c.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.bg },
    headerBrand: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
    brandMark: { width: 38, height: 38, borderRadius: 8, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center', shadowColor: c.primary, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
    brandMarkText: { color: '#ffffff', fontSize: 18, lineHeight: 22, fontWeight: '900' },
    headerButtons: { flexDirection: 'row', gap: 6 },
    headerAction: { minHeight: 32, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: 'transparent', backgroundColor: c.mutedSurface, alignItems: 'center', justifyContent: 'center' },
    headerActionDanger: { backgroundColor: 'transparent' },
    headerActionText: { color: c.muted, fontSize: 12, fontWeight: '800' },
    headerActionTextDanger: { color: c.danger },
    appName: { color: c.text, fontSize: 18, fontWeight: '900' },
    roleLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 },
    rolePill: { minHeight: 24, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    rolePillText: { fontSize: 10.5, lineHeight: 13, fontWeight: '900', textTransform: 'uppercase' },
    roleClient: { backgroundColor: '#e0f2fe', borderColor: '#bae6fd' },
    roleProvider: { backgroundColor: '#dcfce7', borderColor: '#bbf7d0' },
    roleAdmin: { backgroundColor: '#ffedd5', borderColor: '#fed7aa' },
    roleTextClient: { color: '#075985' },
    roleTextProvider: { color: '#166534' },
    roleTextAdmin: { color: '#7c2d12' },
    bottomNavWrap: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 12 : 10, backgroundColor: c.bg },
    bottomNav: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 8, paddingTop: 12, paddingBottom: 8, gap: 6, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, shadowColor: '#111827', shadowOpacity: 0.16, shadowRadius: 22, shadowOffset: { width: 0, height: -7 }, elevation: 14 },
    bottomItem: { flex: 1, minHeight: 56, borderRadius: 8, borderWidth: 1, borderColor: 'transparent', backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4, position: 'relative' },
    bottomItemActive: { borderColor: c.primary, backgroundColor: c.primarySoft },
    bottomItemProminent: { minHeight: 76, marginTop: -24, marginBottom: 2, borderColor: c.primary, backgroundColor: c.primary, shadowColor: c.primary, shadowOpacity: 0.36, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 16 },
    bottomItemProminentActive: { backgroundColor: c.primary, borderColor: c.primary },
    bottomText: { color: c.muted, fontSize: 10.5, fontWeight: '800', maxWidth: 70 },
    bottomTextProminent: { color: '#ffffff', fontSize: 11.5 },
    bottomTextActive: { color: c.primary },
    bottomIndicator: { position: 'absolute', bottom: 4, width: 18, height: 3, borderRadius: 999, backgroundColor: c.primary },
    menuScreen: { gap: 16 },
    menuProfile: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: 14, shadowColor: '#162233', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
    menuSection: { gap: 8 },
    menuGroupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 4 },
    menuSectionTitle: { color: c.muted, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' },
    menuGroupCount: { color: c.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' },
    menuList: { overflow: 'hidden', borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, shadowColor: '#162233', shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
    menuRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 11, backgroundColor: c.surface },
    menuRowActive: { backgroundColor: c.primarySoft },
    menuRowDivider: { borderBottomWidth: 1, borderBottomColor: c.border },
    menuText: { color: c.text, fontSize: 14, fontWeight: '900' },
    menuTextActive: { color: c.primary },
    menuDescription: { color: c.muted, fontSize: 12, lineHeight: 16, fontWeight: '700' },
    menuChevron: { color: c.muted, fontSize: 18, fontWeight: '900' },
    iconBox: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.mutedSurface, alignItems: 'center', justifyContent: 'center' },
    iconBoxLarge: { width: 40, height: 40, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.mutedSurface, alignItems: 'center', justifyContent: 'center' },
    iconBoxActive: { borderColor: c.primary, backgroundColor: c.surface },
    iconGrid: { width: 15, flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
    iconDot: { width: 6, height: 6, borderRadius: 2 },
    iconLine: { width: 16, height: 2, borderRadius: 999 },
    iconList: { gap: 4 },
    iconOutline: { width: 13, height: 13, borderRadius: 999, borderWidth: 2 },
    iconHandle: { width: 8, height: 2, borderRadius: 999, transform: [{ rotate: '45deg' }], marginTop: -1, marginLeft: 10 },
    iconCalendar: { width: 18, height: 18, borderRadius: 4, borderWidth: 2, padding: 3, gap: 3, overflow: 'hidden' },
    iconCalendarTop: { height: 3, marginHorizontal: -3, marginTop: -3, marginBottom: 1 },
    iconReceipt: { width: 17, height: 19, borderRadius: 4, borderWidth: 2, padding: 3, gap: 3 },
    iconWallet: { width: 19, height: 15, borderRadius: 5, borderWidth: 2, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 3 },
    iconWalletDot: { width: 4, height: 4, borderRadius: 999 },
    iconAlert: { width: 18, height: 18, borderRadius: 999, borderWidth: 2, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3 },
    iconAlertDot: { width: 4, height: 4, borderRadius: 999 },
    iconChat: { width: 18, height: 15, borderRadius: 5, borderWidth: 2, padding: 3, gap: 3, justifyContent: 'center' },
    iconChatLine: { width: 11, height: 2, borderRadius: 999 },
    iconSymbol: { width: 18, height: 18, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
    iconSymbolText: { fontSize: 11, lineHeight: 13, fontWeight: '900' },
    stack: { gap: 14 },
    sectionTitle: { color: c.text, fontSize: 16, fontWeight: '900', marginTop: 2 },
    hero: { gap: 12, borderColor: 'transparent', backgroundColor: c.surface },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    fill: { flex: 1, minWidth: 0 },
    heroTitle: { color: c.text, fontSize: 30, lineHeight: 34, fontWeight: '900' },
    titleBox: { gap: 4 },
    title: { color: c.text, fontSize: 25, lineHeight: 30, fontWeight: '900' },
    subtitle: { color: c.muted, fontSize: 14, lineHeight: 20 },
    card: { backgroundColor: c.surface, borderRadius: 8, borderWidth: 1, borderColor: c.border, padding: 15, gap: 12, shadowColor: '#162233', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 7 }, elevation: 2 },
    cardHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
    sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.border },
    cardTitle: { color: c.text, fontSize: 16, lineHeight: 21, fontWeight: '900' },
    body: { color: c.text, fontSize: 14, lineHeight: 20 },
    muted: { color: c.muted, fontSize: 14, lineHeight: 20 },
    small: { color: c.muted, fontSize: 12, lineHeight: 17 },
    field: { flex: 1, gap: 6 },
    labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    linkText: { color: c.primary, fontSize: 12, fontWeight: '800' },
    label: { color: c.text, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' },
    input: { minHeight: 46, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, color: c.text, paddingHorizontal: 13, paddingVertical: 10, fontSize: 15 },
    textarea: { minHeight: 92, textAlignVertical: 'top' },
    twoCols: { flexDirection: 'row', gap: 10 },
    segmented: { flexDirection: 'row', padding: 4, borderRadius: 8, backgroundColor: c.mutedSurface, gap: 4 },
    segmentButton: { flex: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { minHeight: 36, paddingHorizontal: 13, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    chipActive: { borderColor: c.primary, backgroundColor: c.primarySoft },
    chipText: { color: c.muted, fontWeight: '800', fontSize: 13 },
    chipTextActive: { color: c.primary },
    button: { minHeight: 43, paddingHorizontal: 15, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    button_default: {},
    button_primary: { backgroundColor: c.primary, borderColor: c.primary },
    button_soft: { backgroundColor: c.primarySoft, borderColor: c.primarySoft },
    button_ghost: { backgroundColor: 'transparent' },
    button_danger: { backgroundColor: themeMap.light.bg, borderColor: c.border },
    buttonText: { color: c.text, fontSize: 13, fontWeight: '900' },
    buttonText_default: { color: c.text },
    buttonText_primary: { color: themeMap.light.surface },
    buttonText_soft: { color: c.primary },
    buttonText_ghost: { color: c.text },
    buttonText_danger: { color: c.danger },
    pressed: { opacity: 0.82 },
    disabled: { opacity: 0.55 },
    disabledText: { color: c.muted },
    badge: { alignSelf: 'flex-start', minHeight: 28, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, justifyContent: 'center', backgroundColor: c.mutedSurface, borderColor: c.border },
    badge_primary: { backgroundColor: c.primarySoft, borderColor: c.primarySoft },
    badge_success: { backgroundColor: c.primarySoft, borderColor: c.primarySoft },
    badge_danger: { backgroundColor: themeMap.light.bg, borderColor: c.border },
    badge_neutral: {},
    badgeText: { color: c.text, fontWeight: '900', fontSize: 12 },
    badgeText_primary: { color: c.primary },
    badgeText_success: { color: c.success },
    badgeText_danger: { color: c.danger },
    badgeText_neutral: { color: c.muted },
    metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    metric: { width: '48%', minWidth: 145 },
    metricValue: { color: c.text, fontSize: 21, fontWeight: '900', marginTop: 4 },
    stat: { width: '48%', minWidth: 130, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.mutedSurface, padding: 10, gap: 4 },
    statValue: { color: c.text, fontSize: 16, fontWeight: '900' },
    tone_success: { color: c.success },
    tone_warning: { color: c.warning },
    ticketItem: { borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: 15, gap: 12, shadowColor: '#162233', shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
    ticketItemActive: { borderColor: c.primary, backgroundColor: c.primarySoft },
    threadBox: { borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.mutedSurface, padding: 10, gap: 8 },
    threadMessage: { borderRadius: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: 10, gap: 4 },
    progress: { height: 9, overflow: 'hidden', borderRadius: 999, backgroundColor: c.mutedSurface },
    progressFill: { height: '100%', borderRadius: 999, backgroundColor: c.primary },
    info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 },
    infoLabel: { color: c.muted, fontSize: 12, fontWeight: '800', flex: 0.42 },
    infoValue: { color: c.text, fontSize: 13, fontWeight: '800', flex: 0.58, textAlign: 'right' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    message: { marginHorizontal: 14, marginTop: 10, borderRadius: 8, borderWidth: 1, padding: 10 },
    messageOk: { backgroundColor: c.primarySoft, borderColor: c.primarySoft },
    messageError: { backgroundColor: themeMap.light.bg, borderColor: c.border },
    messageText: { fontSize: 13, fontWeight: '800' },
    messageTextOk: { color: c.success },
    messageTextError: { color: c.danger },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: c.bg },
    modalBack: { flex: 1, backgroundColor: 'rgba(10, 15, 25, 0.48)', justifyContent: 'flex-end', padding: 12 },
    modal: { maxHeight: '90%', borderRadius: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: 14 },
    pixBox: { padding: 12, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.mutedSurface, gap: 8 },
    qr: { alignSelf: 'center', width: 104, height: 104, backgroundColor: '#fff', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
    qrText: { color: '#18212f', fontSize: 14, fontWeight: '900', letterSpacing: 1 }
  });
}
