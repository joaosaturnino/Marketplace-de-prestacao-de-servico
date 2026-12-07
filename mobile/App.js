import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  Montserrat_400Regular
} from '@expo-google-fonts/montserrat/400Regular';
import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';
import { Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat/800ExtraBold';
import { Montserrat_900Black } from '@expo-google-fonts/montserrat/900Black';
import {
  ActivityIndicator,
  AppState,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { api } from './src/api';
import { bottomNav, nav, roles, startView } from './src/navigation';
import { loadResourceGroup, partialLoadMessage } from './src/resources';
import { clearStoredSession, loadStoredSession, saveStoredSession } from './src/session';
import { listenForNotificationActions, registerForPushNotifications } from './src/push';
import { ServiceRequestModal } from './src/components/ServiceRequestModal';
import { Badge, Button, Card, Chip, Empty, Field, Info, Metric, MobileMessage, MobileUiProvider, RouteIcon, Stat, Title } from './src/components/ui';
import { AdminUsersScreen } from './src/features/admin/AdminUsersScreen';
import { AdminFinanceScreen } from './src/features/admin/AdminFinanceScreen';
import { AdminWithdrawalsScreen } from './src/features/admin/AdminWithdrawalsScreen';
import { AdminReportsScreen } from './src/features/admin/AdminReportsScreen';
import { AdminAuditScreen } from './src/features/admin/AdminAuditScreen';
import { AdminCategoriesScreen } from './src/features/admin/AdminCategoriesScreen';
import { makeStyles, themeMap } from './src/theme';
import { MontserratText as Text } from './src/components/typography';
import { brl, labelStatus, payLabel, securityEventLabel, valueOr, when } from './src/formatters.mjs';
import { parseWithdrawalAmount } from './src/payout-validation.mjs';
import { normalizeScheduledAt } from './src/scheduling-validation.mjs';
import { LoginScreen } from './src/features/public/LoginScreen';
import { BottomNavigation } from './src/components/BottomNavigation';
import { MenuScreen } from './src/features/shared/MenuScreen';
import { AlertsScreen } from './src/features/shared/AlertsScreen';
import { NotificationsScreen } from './src/features/shared/NotificationsScreen';
import { SupportScreen } from './src/features/shared/SupportScreen';
import { ProfileScreen, SecurityScreen, VerificationScreen } from './src/features/account/AccountScreens';
import { ClientAgendaScreen, ClientBudgetScreen, ClientOverviewScreen, ClientRoutineScreen } from './src/features/client/ClientInsightsScreens';
import { ProviderClientsScreen, ProviderFinanceScreen, ProviderGoalsScreen, ProviderOverviewScreen, ProviderPricingScreen } from './src/features/provider/ProviderInsightsScreens';
import { BoletosScreen, ClientServicesScreen, PaymentsScreen, PayoutsScreen, ProviderAgendaScreen, ProviderServicesScreen, RequestsScreen, ReviewsScreen } from './src/features/shared/TransactionalScreens';

const demoAccounts = {
  client: { email: process.env.EXPO_PUBLIC_DEMO_CLIENT_EMAIL || '', password: process.env.EXPO_PUBLIC_DEMO_CLIENT_PASSWORD || '' },
  provider: { email: process.env.EXPO_PUBLIC_DEMO_PROVIDER_EMAIL || '', password: process.env.EXPO_PUBLIC_DEMO_PROVIDER_PASSWORD || '' },
  admin: { email: process.env.EXPO_PUBLIC_DEMO_ADMIN_EMAIL || '', password: process.env.EXPO_PUBLIC_DEMO_ADMIN_PASSWORD || '' }
};
const demoAccessEnabled = __DEV__ && process.env.EXPO_PUBLIC_ENABLE_DEMO_ACCESS === 'true'
  && Object.values(demoAccounts).every((account) => account.email && account.password);
const newIdempotencyKey = () => `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const weekDays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const initialAvailability = weekDays.map((_, weekday) => ({ weekday, startTime: '08:00', endTime: '18:00', isActive: weekday > 0 && weekday < 6 }));


export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_400Regular,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    Montserrat_900Black
  });

  if (fontError) throw fontError;
  if (!fontsLoaded) return null;

  return <AppContent />;
}

function AppContent() {
  const c = themeMap.dark;
  const s = useMemo(() => makeStyles(c), [c]);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [view, setView] = useState('services');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [developerInfoVisible, setDeveloperInfoVisible] = useState(false);
  const developerLogoTapsRef = useRef({ count: 0, lastTapAt: 0 });
  const [data, setData] = useState({});
  const [authMode, setAuthMode] = useState('login');
  const [authRole, setAuthRole] = useState('CLIENTE');
  const [auth, setAuth] = useState({ name: '', email: '', password: '', twoFactorCode: '', phone: '', city: '', state: '', address: '', document: '', bio: '', acceptedLegalTerms: false });
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [serviceCity, setServiceCity] = useState('');
  const [minimumRating, setMinimumRating] = useState('');
  const [serviceSort, setServiceSort] = useState('RELEVANCIA');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [clientAgendaFilter, setClientAgendaFilter] = useState('PROXIMOS');
  const [providerClientFilter, setProviderClientFilter] = useState('TODOS');
  const [selected, setSelected] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [requestForm, setRequestForm] = useState({ scheduledAt: '', address: '', notes: '', couponCode: '', paymentMethod: 'PIX', idempotencyKey: newIdempotencyKey() });
  const [couponPreview, setCouponPreview] = useState(null);
  const [serviceForm, setServiceForm] = useState({ categoryId: '', title: '', description: '', price: '', durationMinutes: '60' });
  const [growthProjection, setGrowthProjection] = useState({ services: '25', serviceFeeRate: '12', averageTicket: '180' });
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', city: '', state: '', address: '', document: '', bio: '' });
  const [security, setSecurity] = useState({ me: null, admin: null });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [twoFactorSetup, setTwoFactorSetup] = useState(null);
  const [twoFactorForm, setTwoFactorForm] = useState({ code: '', password: '' });
  const [verificationForm, setVerificationForm] = useState({ documentType: 'CPF', documentNumber: '', documentUrl: '', notes: '', reviewNote: '' });
  const [payout, setPayout] = useState({ payoutMethod: 'PIX', pixKey: '', bankName: '', agency: '', accountNumber: '', accountType: 'CORRENTE', holderName: '', document: '' });
  const payoutDirtyRef = useRef(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [supportSelected, setSupportSelected] = useState(null);
  const [supportMessages, setSupportMessages] = useState([]);
  const [supportForm, setSupportForm] = useState({ subject: '', category: 'OUTRO', priority: 'MEDIA', message: '' });
  const [supportReply, setSupportReply] = useState('');
  const [addressForm, setAddressForm] = useState({ label: '', address: '', city: '', state: '', zipCode: '', isDefault: false });
  const [availability, setAvailability] = useState(initialAvailability);
  const [platformSettings, setPlatformSettings] = useState({ allow_new_registrations: 'true', maintenance_notice: '', support_email: '', service_sla_hours: '24', payment_provider: 'DEMO', email_provider: 'DISABLED', push_provider: 'DISABLED' });
  const [operationForm, setOperationForm] = useState({ requestId: null, mode: '', scheduledAt: '', reason: '', category: 'QUALIDADE', description: '', resolution: '' });
  const [providerDetail, setProviderDetail] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState({ title: '', description: '', imageUrl: '', projectUrl: '' });
  const [providerFeeDrafts, setProviderFeeDrafts] = useState({});
  const [serviceFeeDrafts, setServiceFeeDrafts] = useState({});
  const [deleteAccountPassword, setDeleteAccountPassword] = useState('');
  const [promotionForm, setPromotionForm] = useState({ code: '', description: '', discountType: 'PERCENTUAL', discountValue: '', minimumOrderValue: '0', maximumDiscount: '', usageLimit: '', perUserLimit: '1', startsAt: '', endsAt: '', isActive: true });

  useEffect(() => {
    let active = true;

    loadStoredSession()
      .then((session) => {
        if (!active || !session) return;
        setToken(session.token);
        setUser(session.user);
      })
      .finally(() => {
        if (active) setSessionReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user || !token) return;
    setView(startView[user.role]);
  }, [user, token]);

  useEffect(() => {
    if (user && token) loadData();
  }, [user, token, view]);

  useEffect(() => {
    if (!user || !token) return undefined;
    let active = true;
    let inFlight = false;
    const refreshActiveScreen = () => {
      if (!active || inFlight || AppState.currentState !== 'active') return;
      inFlight = true;
      loadData({ showLoader: false, preserveMessage: true })
        .finally(() => { inFlight = false; });
    };
    const interval = setInterval(refreshActiveScreen, 30_000);
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshActiveScreen();
    });
    return () => {
      active = false;
      clearInterval(interval);
      appStateSubscription.remove();
    };
  }, [user, token, view]);

  useEffect(() => {
    const subscription = listenForNotificationActions((targetView) => setView(targetView));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!user || !token) return undefined;
    let active = true;

    registerForPushNotifications()
      .then((device) => {
        if (!active || !device) return null;
        return api('/notifications/devices', token, { method: 'POST', body: device });
      })
      .catch(() => null);

    return () => {
      active = false;
    };
  }, [user, token]);

  function logout() {
    clearStoredSession().catch(() => {});
    payoutDirtyRef.current = false;
    setUser(null);
    setToken(null);
    setData({});
  }

  async function saveAuthenticatedSession(session) {
    await saveStoredSession(session);
    setToken(session.token);
    setUser(session.user);
  }

  const signed = (path, options = {}) => api(path, token, { ...options, onUnauthorized: logout });
  const notice = (text) => {
    setMessage(text || '');
    if (text) setTimeout(() => setMessage(''), 3500);
  };

  async function loadData({ showLoader = true, preserveMessage = false } = {}) {
    if (showLoader) setLoading(true);
    if (!preserveMessage) setMessage('');
    try {
      let resources = [];
      if (user.role === 'CLIENTE') {
        resources = [
          ['categories', 'categorias', '/categories'],
          ['services', 'serviços', '/services'],
          ['requests', 'solicitações', '/requests/mine'],
          ['supportTickets', 'suporte', '/support/tickets'],
          ['notifications', 'notificações', '/notifications'],
          ['notificationPreferences', 'preferências de notificação', '/notifications/preferences'],
          ['addresses', 'endereços', '/workspace/addresses'],
          ['providers', 'profissionais', '/providers'],
          ['favoriteProviders', 'favoritos', '/providers/favorites/mine'],
          ['operationsCenter', 'central de atendimentos', '/operations/center']
        ];
      } else if (user.role === 'PRESTADOR') {
        resources = [
          ['categories', 'categorias', '/categories'],
          ['services', 'serviços', '/services/mine'],
          ['requests', 'solicitações', '/requests/mine'],
          ['reviews', 'avaliações', '/reviews/mine'],
          ['payouts', 'saques', '/payouts/account'],
          ['supportTickets', 'suporte', '/support/tickets'],
          ['notifications', 'notificações', '/notifications'],
          ['notificationPreferences', 'preferências de notificação', '/notifications/preferences'],
          ['verifications', 'verificações', '/verification/mine'],
          ['availability', 'disponibilidade', '/workspace/availability'],
          ['portfolio', 'portfólio', '/providers/portfolio/mine'],
          ['operationsCenter', 'central de atendimentos', '/operations/center']
        ];
      } else {
        resources = [
          ['overview', 'resumo', '/admin/overview'],
          ['promotions', 'cupons', '/promotions'],
          ['requests', 'solicitações', '/admin/requests'],
          ['transactions', 'transações', '/admin/transactions'],
          ['withdrawals', 'saques', '/admin/withdrawals'],
          ['users', 'usuários', '/admin/users'],
          ['categories', 'categorias', '/categories'],
          ['supportTickets', 'suporte', '/support/tickets'],
          ['notifications', 'notificações', '/notifications'],
          ['notificationPreferences', 'preferências de notificação', '/notifications/preferences'],
          ['verifications', 'verificações', '/verification/admin'],
          ['settings', 'configurações', '/workspace/settings'],
          ['operationsCenter', 'central de atendimentos', '/operations/center']
        ];
      }

      const result = await loadResourceGroup(resources.map(([key, label, path]) => ({ key, label, request: signed(path) })));
      setData((current) => ({ ...current, ...result.data }));
      if (result.failures.length) notice(partialLoadMessage(result.failures));

      if (result.data.payouts && !payoutDirtyRef.current) {
        const account = result.data.payouts.account || {};
        setPayout({ payoutMethod: account.payout_method || 'PIX', pixKey: account.pix_key || '', bankName: account.bank_name || '', agency: account.agency || '', accountNumber: account.account_number || '', accountType: account.account_type || 'CORRENTE', holderName: account.holder_name || '', document: account.document || '' });
      }
      if (result.data.availability) {
        const byDay = new Map(result.data.availability.map((row) => [Number(row.weekday), row]));
        setAvailability(initialAvailability.map((slot) => {
          const saved = byDay.get(slot.weekday);
          return saved ? { weekday: slot.weekday, startTime: String(saved.start_time).slice(0, 5), endTime: String(saved.end_time).slice(0, 5), isActive: Boolean(saved.is_active) } : slot;
        }));
      }
      if (result.data.settings) setPlatformSettings((current) => ({ ...current, ...result.data.settings }));
      if (result.data.users) {
        setProviderFeeDrafts(Object.fromEntries(result.data.users.filter((item) => item.role === 'PRESTADOR').map((item) => [item.id, item.service_fee_rate === null || item.service_fee_rate === undefined ? '' : String(item.service_fee_rate)])));
        setServiceFeeDrafts(Object.fromEntries(result.data.users.flatMap((item) => (item.services || []).map((service) => [service.id, service.service_fee_rate === null || service.service_fee_rate === undefined ? '' : String(service.service_fee_rate)]))));
      }
      if (view === 'profile') await loadProfile();
      if (view === 'security') await loadSecurity();
    } catch (error) {
      notice(error.message);
    } finally {
      if (showLoader) setLoading(false);
    }
  }

  async function refreshData() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await loadData({ showLoader: false });
    } finally {
      setRefreshing(false);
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

  async function createAddress() {
    try {
      const result = await signed('/workspace/addresses', { method: 'POST', body: addressForm });
      setAddressForm({ label: '', address: '', city: '', state: '', zipCode: '', isDefault: false });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function changeAddress(path, method) {
    try {
      const result = await signed(path, { method });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function saveAvailability() {
    try {
      const result = await signed('/workspace/availability', { method: 'PUT', body: { slots: availability } });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function savePlatformSettings() {
    try {
      const result = await signed('/workspace/settings', { method: 'PUT', body: platformSettings });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function runOperation(path, method, body) {
    try {
      const result = await signed(path, { method, body });
      notice(result.message);
      setOperationForm({ requestId: null, mode: '', scheduledAt: '', reason: '', category: 'QUALIDADE', description: '', resolution: '' });
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function openProvider(providerId) {
    try { setProviderDetail(await signed(`/providers/${providerId}`)); }
    catch (error) { notice(error.message); }
  }

  async function toggleFavoriteProvider(providerId) {
    const favorite = (data.favoriteProviders || []).map(Number).includes(Number(providerId));
    try {
      const result = await signed(`/providers/favorites/${providerId}`, { method: favorite ? 'DELETE' : 'POST' });
      notice(result.message);
      await loadData();
    } catch (error) { notice(error.message); }
  }

  async function savePortfolioItem() {
    try {
      const result = await signed('/providers/portfolio', { method: 'POST', body: portfolioForm });
      setPortfolioForm({ title: '', description: '', imageUrl: '', projectUrl: '' });
      notice(result.message);
      await loadData();
    } catch (error) { notice(error.message); }
  }

  async function removePortfolioItem(id) {
    try {
      const result = await signed(`/providers/portfolio/${id}`, { method: 'DELETE' });
      notice(result.message);
      await loadData();
    } catch (error) { notice(error.message); }
  }

  async function login() {
    setLoading(true);
    setMessage('');
    try {
      const body = authMode === 'login' ? { email: auth.email, password: auth.password, twoFactorCode: auth.twoFactorCode } : { ...auth, role: authRole };
      const session = await api(`/auth/${authMode === 'login' ? 'login' : 'register'}`, null, { method: 'POST', body });
      await saveAuthenticatedSession(session);
      setData({});
    } catch (error) {
      if (error.status === 428 || error.details?.requiresTwoFactor) setTwoFactorRequired(true);
      notice(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function requestPasswordReset() {
    if (!auth.email.trim()) return notice('Informe seu email para receber as instruções.');
    setLoading(true);
    try {
      const result = await api('/auth/forgot-password', null, {
        method: 'POST',
        body: { email: auth.email.trim() }
      });
      notice(result.resetToken && demoAccessEnabled
        ? `Token de recuperação para desenvolvimento: ${result.resetToken}`
        : 'Se houver uma conta para esse email, enviaremos as instruções. Confira sua caixa de entrada.');
    } catch (error) {
      notice(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function createRequest() {
    if (!selected || requesting) return;
    const scheduledAt = normalizeScheduledAt(requestForm.scheduledAt);
    if (scheduledAt === null) {
      notice('Informe uma data e horário válidos ou deixe o campo em branco.');
      return;
    }
    setRequesting(true);
    try {
      const result = await signed('/requests', { method: 'POST', headers: { 'Idempotency-Key': requestForm.idempotencyKey }, body: { serviceId: selected.id, scheduledAt, address: requestForm.address, notes: requestForm.notes, couponCode: requestForm.couponCode, paymentMethod: requestForm.paymentMethod } });
      setSelected(null);
      setRequestForm({ scheduledAt: '', address: '', notes: '', couponCode: '', paymentMethod: 'PIX', idempotencyKey: newIdempotencyKey() });
      setCouponPreview(null);
      notice(result.message);
      await loadData();
      if (result.payment?.checkout_url) {
        const supported = await Linking.canOpenURL(result.payment.checkout_url);
        if (supported) await Linking.openURL(result.payment.checkout_url);
        else Alert.alert('Pagamento', 'Não foi possível abrir o checkout seguro neste dispositivo.');
      }
      if (result.payment?.method === 'PIX' && Number(result.payment?.amount || 0) > 0) Alert.alert('PIX gerado', result.payment.pix_qr_payload || result.payment.pix_code || 'Pagamento PIX pendente.');
      if (result.payment?.method === 'BOLETO' && Number(result.payment?.amount || 0) > 0) Alert.alert('Boleto gerado', result.payment.digitable_line || result.payment.boleto_code || 'Boleto pendente.');
    } catch (error) {
      notice(error.message);
    } finally {
      setRequesting(false);
    }
  }

  async function validateMobileCoupon() {
    if (!selected || !requestForm.couponCode.trim()) return notice('Informe um código de cupom.');
    if (validatingCoupon) return;
    setValidatingCoupon(true);
    try {
      const result = await signed('/promotions/validate', { method: 'POST', body: { code: requestForm.couponCode, subtotal: selected.price } });
      setCouponPreview(result);
      notice('Cupom aplicado com sucesso.');
    } catch (error) {
      setCouponPreview(null);
      notice(error.message);
    } finally {
      setValidatingCoupon(false);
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
      await saveAuthenticatedSession(result);
      notice(result.message);
    } catch (error) {
      notice(error.message);
    }
  }

  async function exportAccountData() {
    try {
      const result = await signed('/profile/export');
      await Share.share({
        title: 'Meus dados do É pra já',
        message: JSON.stringify(result, null, 2)
      });
    } catch (error) {
      notice(error.message);
    }
  }

  function confirmAccountDeletion() {
    if (!deleteAccountPassword) {
      notice('Confirme sua senha para excluir a conta.');
      return;
    }
    Alert.alert(
      'Excluir conta',
      'Seus dados pessoais serão anonimizados e todas as sessões serão encerradas. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir conta',
          style: 'destructive',
          onPress: async () => {
            try {
              await signed('/profile', { method: 'DELETE', body: { password: deleteAccountPassword } });
              setDeleteAccountPassword('');
              logout();
            } catch (error) {
              notice(error.message);
            }
          }
        }
      ]
    );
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
      await saveAuthenticatedSession(result);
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

  async function startTwoFactorSetup() {
    try {
      const result = await signed('/security/two-factor/setup', { method: 'POST' });
      setTwoFactorSetup(result);
      notice(result.message);
    } catch (error) {
      notice(error.message);
    }
  }

  async function enableTwoFactor() {
    try {
      const result = await signed('/security/two-factor/enable', { method: 'POST', body: { code: twoFactorForm.code } });
      setTwoFactorSetup(null);
      setTwoFactorForm({ code: '', password: '' });
      notice(result.message);
      await loadSecurity();
    } catch (error) {
      notice(error.message);
    }
  }

  async function disableTwoFactor() {
    try {
      const result = await signed('/security/two-factor', { method: 'DELETE', body: twoFactorForm });
      setTwoFactorForm({ code: '', password: '' });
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

  async function markAllNotifications() {
    try {
      const result = await signed('/notifications/read-all', { method: 'PATCH' });
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function updateNotificationPreference(field, value) {
    const current = data.notificationPreferences || {
      email_enabled: true,
      push_enabled: true,
      service_updates: true,
      billing_updates: true,
      marketing_enabled: false
    };
    const next = { ...current, [field]: value };
    setData((stored) => ({ ...stored, notificationPreferences: next }));
    try {
      const result = await signed('/notifications/preferences', { method: 'PUT', body: next });
      setData((stored) => ({ ...stored, notificationPreferences: result }));
      notice(result.message);
    } catch (error) {
      setData((stored) => ({ ...stored, notificationPreferences: current }));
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
      payoutDirtyRef.current = false;
      notice(result.message);
      await loadData();
    } catch (error) {
      notice(error.message);
    }
  }

  async function withdraw() {
    const amount = parseWithdrawalAmount(withdrawAmount);
    const savedAccount = data.payouts?.account;
    const balance = data.payouts?.balance || {};
    if (amount === null) {
      notice('Informe um valor de saque válido.');
      return;
    }
    if (!savedAccount || savedAccount.payout_method !== payout.payoutMethod) {
      notice('Salve a conta de recebimento antes de solicitar o saque.');
      return;
    }
    if (Number(balance.pending_fee_amount || 0) > 0) {
      notice('Há taxas pendentes que precisam ser compensadas antes de solicitar um saque.');
      return;
    }
    if (amount > Number(balance.available_amount || 0)) {
      notice('O valor informado é maior que o saldo disponível.');
      return;
    }

    try {
      const result = await signed('/payouts/withdraw', { method: 'POST', body: { amount, method: savedAccount.payout_method } });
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



  function renderShell() {
    const items = nav[user.role] || [];
    const activeLabel = view === 'menu' ? 'Menu' : items.find(([id]) => id === view)?.[1] || 'Painel';
    const rolePillStyle = user.role === 'ADMIN' ? s.roleAdmin : user.role === 'PRESTADOR' ? s.roleProvider : s.roleClient;
    const rolePillTextStyle = user.role === 'ADMIN' ? s.roleTextAdmin : user.role === 'PRESTADOR' ? s.roleTextProvider : s.roleTextClient;
    return (
      <View style={s.screen}>
        <View style={s.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Logo É pra já"
            onPress={handleDeveloperLogoPress}
            style={({ pressed }) => [s.headerBrand, pressed && s.pressed]}
          >
            <View style={s.brandMark}><Image source={require('./assets/brand-icon.png')} style={s.brandIcon} /></View>
            <View style={s.fill}>
              <Text style={s.appName}>É pra <Text style={{ color: c.accent }}>já</Text></Text>
              <View style={s.roleLine}>
                <View style={[s.rolePill, rolePillStyle]}><Text style={[s.rolePillText, rolePillTextStyle]}>{roles[user.role]}</Text></View>
                <Text style={s.small}>{activeLabel}</Text>
              </View>
            </View>
          </Pressable>
          <View style={s.headerButtons}>
            <Pressable onPress={logout} style={({ pressed }) => [s.headerAction, s.headerActionDanger, pressed && s.pressed]}>
              <Text style={[s.headerActionText, s.headerActionTextDanger]}>Sair</Text>
            </Pressable>
          </View>
        </View>
        <MobileMessage message={message} />
        {loading ? <View style={s.loading}><ActivityIndicator color={c.primary} size="large" /><Text style={s.muted}>Carregando dados...</Text></View> : <ScrollView style={s.main} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshData} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}>{content()}</ScrollView>}
        <BottomNavigation items={bottomNav[user.role] || items.slice(0, 5)} activeView={view} onNavigate={setView} styles={s} />
        <ServiceRequestModal
          visible={Boolean(selected)}
          service={selected}
          form={requestForm}
          setForm={setRequestForm}
          couponPreview={couponPreview}
          setCouponPreview={setCouponPreview}
          onValidateCoupon={validateMobileCoupon}
          validatingCoupon={validatingCoupon}
          requesting={requesting}
          onSubmit={createRequest}
          onClose={() => { setSelected(null); setCouponPreview(null); }}
          styles={s}
          colors={c}
          formatMoney={brl}
          formatPaymentLabel={payLabel}
        />
      </View>
    );
  }

  function handleDeveloperLogoPress() {
    const now = Date.now();
    const previous = developerLogoTapsRef.current;
    const count = now - previous.lastTapAt <= 1800 ? previous.count + 1 : 1;
    developerLogoTapsRef.current = { count, lastTapAt: now };

    if (count === 5) {
      developerLogoTapsRef.current.count = 0;
      setDeveloperInfoVisible(true);
    }
  }

  function content() {
    const profileScreen = <ProfileScreen profile={profile} setProfile={setProfile} user={user} onSave={saveProfile} onExport={exportAccountData} deletePassword={deleteAccountPassword} setDeletePassword={setDeleteAccountPassword} onDelete={confirmAccountDeletion} styles={s} colors={c} />;
    if (view === 'menu') return <MenuScreen user={user} activeView={view} onNavigate={setView} styles={s} />;
    if (view === 'alerts') return <AlertsScreen data={data} role={user.role} onNavigate={setView} styles={s} />;
    if (view === 'notifications') return <NotificationsScreen data={data} onPreferenceChange={updateNotificationPreference} onMarkAll={markAllNotifications} onOpen={markNotification} styles={s} colors={c} />;
    if (view === 'support') return <SupportScreen data={data} user={user} supportForm={supportForm} setSupportForm={setSupportForm} selectedTicket={supportSelected} messages={supportMessages} reply={supportReply} setReply={setSupportReply} onCreate={createSupportTicket} onSelect={selectSupportTicket} onReply={replySupportTicket} onStatusChange={updateSupportTicketStatus} styles={s} />;
    if (view === 'security') return <SecurityScreen security={security} passwordForm={passwordForm} setPasswordForm={setPasswordForm} twoFactorSetup={twoFactorSetup} twoFactorForm={twoFactorForm} setTwoFactorForm={setTwoFactorForm} onStartTwoFactor={startTwoFactorSetup} onEnableTwoFactor={enableTwoFactor} onDisableTwoFactor={disableTwoFactor} onRevokeOtherSessions={revokeOtherSessions} onChangePassword={changePassword} user={user} styles={s} />;
    if (view === 'verification' || view === 'verifications') return <VerificationScreen data={data} verificationForm={verificationForm} setVerificationForm={setVerificationForm} user={user} onSubmit={submitVerification} onReview={reviewVerification} styles={s} />;
    if (view === 'service-center') return OperationsCenter();
    if (user.role === 'CLIENTE') {
      if (view === 'overview') return <ClientOverviewScreen data={data} favoriteIds={favoriteIds} onNavigate={setView} styles={s} />;
      if (view === 'routine') return <ClientRoutineScreen data={data} favoriteIds={favoriteIds} onNavigate={setView} styles={s} />;
      if (view === 'budget') return <ClientBudgetScreen data={data} styles={s} />;
      if (view === 'agenda') return <ClientAgendaScreen data={data} filter={clientAgendaFilter} setFilter={setClientAgendaFilter} styles={s} />;
      if (view === 'addresses') return ClientAddresses();
      if (view === 'providers') return ProviderDirectoryMobile();
      if (view === 'services') return <ClientServicesScreen data={data} search={search} setSearch={setSearch} category={category} setCategory={setCategory} maxPrice={maxPrice} setMaxPrice={setMaxPrice} city={serviceCity} setCity={setServiceCity} minimumRating={minimumRating} setMinimumRating={setMinimumRating} serviceSort={serviceSort} setServiceSort={setServiceSort} verifiedOnly={verifiedOnly} setVerifiedOnly={setVerifiedOnly} favoritesOnly={favoritesOnly} setFavoritesOnly={setFavoritesOnly} favoriteIds={favoriteIds} setFavoriteIds={setFavoriteIds} onSelect={setSelected} styles={s} />;
      if (view === 'requests') return <RequestsScreen data={data} role="CLIENTE" onConfirmPayment={confirmPix} enableDemoPayments={demoAccessEnabled} onPatchRequest={patchRequest} styles={s} />;
      if (view === 'payments') return <PaymentsScreen data={data} styles={s} />;
      if (view === 'boletos') return <BoletosScreen data={data} user={user} onConfirmPayment={confirmPix} enableDemoPayments={demoAccessEnabled} styles={s} />;
      return profileScreen;
    }
    if (user.role === 'PRESTADOR') {
      if (view === 'overview') return <ProviderOverviewScreen data={data} onNavigate={setView} styles={s} />;
      if (view === 'goals') return <ProviderGoalsScreen data={data} onNavigate={setView} styles={s} />;
      if (view === 'pricing') return <ProviderPricingScreen data={data} styles={s} />;
      if (view === 'clients') return <ProviderClientsScreen data={data} filter={providerClientFilter} setFilter={setProviderClientFilter} styles={s} />;
      if (view === 'services') return <ProviderServicesScreen data={data} serviceForm={serviceForm} setServiceForm={setServiceForm} onSave={saveService} onToggle={toggleService} styles={s} />;
      if (view === 'requests') return <RequestsScreen data={data} role="PRESTADOR" onConfirmPayment={confirmPix} onPatchRequest={patchRequest} styles={s} />;
      if (view === 'finance') return <ProviderFinanceScreen data={data} styles={s} />;
      if (view === 'boletos') return <BoletosScreen data={data} user={user} onConfirmPayment={confirmPix} styles={s} />;
      if (view === 'payouts') return <PayoutsScreen data={data} payout={payout} setPayout={(update) => { payoutDirtyRef.current = true; setPayout(update); }} withdrawAmount={withdrawAmount} setWithdrawAmount={setWithdrawAmount} onSave={savePayout} onWithdraw={withdraw} styles={s} />;
      if (view === 'reviews') return <ReviewsScreen data={data} styles={s} />;
      if (view === 'agenda') return <ProviderAgendaScreen data={data} styles={s} />;
      if (view === 'availability') return ProviderAvailability();
      if (view === 'portfolio') return ProviderPortfolioMobile();
      return profileScreen;
    }
    if (view === 'overview') return AdminOverview();
    if (view === 'simulator') return AdminSimulator({ projection: growthProjection, onProjectionChange: setGrowthProjection });
    if (view === 'promotions') return AdminPromotions();
    if (view === 'reports') return <AdminReportsScreen data={data} styles={s} notice={notice} />;
    if (view === 'audit') return <AdminAuditScreen data={data} styles={s} onNavigate={setView} />;
    if (view === 'finance') return <AdminFinanceScreen data={data} styles={s} signed={signed} notice={notice} loadData={loadData} />;
    if (view === 'boletos') return <BoletosScreen data={data} user={user} onConfirmPayment={confirmPix} styles={s} />;
    if (view === 'withdrawals') return <AdminWithdrawalsScreen data={data} styles={s} signed={signed} notice={notice} loadData={loadData} />;
    if (view === 'users') return <AdminUsersScreen data={data} styles={s} providerFeeDrafts={providerFeeDrafts} setProviderFeeDrafts={setProviderFeeDrafts} serviceFeeDrafts={serviceFeeDrafts} setServiceFeeDrafts={setServiceFeeDrafts} signed={signed} notice={notice} loadData={loadData} />;
    if (view === 'categories') return <AdminCategoriesScreen data={data} styles={s} signed={signed} notice={notice} loadData={loadData} />;
    if (view === 'settings') return AdminSettings();
    if (view === 'operations') return AdminOperations();
    return profileScreen;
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
          <Info label="Descontos promocionais" value={brl(requests.promotional_discounts)} />
          <Info label="Receita plataforma" value={brl(requests.platform_revenue)} />
          <Info label="Repasse prestadores" value={brl(requests.provider_payable)} />
          <Info label="Pago" value={`${String(payments.paid || 0)} pedidos - ${brl(payments.paid_amount)}`} />
          <Info label="Pendente" value={`${String(payments.pending || 0)} pedidos - ${brl(payments.pending_amount)}`} />
        </Card>
      </View>
    );
  }

  function AdminPromotions() {
    const rows = data.promotions || [];
    const set = (field, value) => setPromotionForm((current) => ({ ...current, [field]: value }));

    const save = async () => {
      try {
        const result = await signed('/promotions', { method: 'POST', body: promotionForm });
        setPromotionForm({ code: '', description: '', discountType: 'PERCENTUAL', discountValue: '', minimumOrderValue: '0', maximumDiscount: '', usageLimit: '', perUserLimit: '1', startsAt: '', endsAt: '', isActive: true });
        notice(result.message);
        await loadData();
      } catch (error) { notice(error.message); }
    };

    const toggle = async (item) => {
      try {
        const result = await signed(`/promotions/${item.id}`, {
          method: 'PATCH',
          body: {
            code: item.code, description: item.description, discountType: item.discount_type, discountValue: item.discount_value,
            minimumOrderValue: item.minimum_order_value, maximumDiscount: item.maximum_discount, usageLimit: item.usage_limit,
            perUserLimit: item.per_user_limit, startsAt: item.starts_at, endsAt: item.ends_at, isActive: !item.is_active
          }
        });
        notice(result.message);
        await loadData();
      } catch (error) { notice(error.message); }
    };

    const uses = rows.reduce((sum, item) => sum + Number(item.redemptions_count || 0), 0);
    const granted = rows.reduce((sum, item) => sum + Number(item.granted_discount || 0), 0);
    return (
      <View style={s.stack}>
        <Title title="Cupons e campanhas" subtitle="Crie descontos com limites e períodos controlados." />
        <View style={s.metricGrid}><Metric label="Ativos" value={String(rows.filter((item) => item.is_active).length)} /><Metric label="Utilizações" value={String(uses)} /><Metric label="Concedido" value={brl(granted)} tone="success" /></View>
        <Card>
          <Text style={s.cardTitle}>Nova campanha</Text>
          <Field label="Código" value={promotionForm.code} onChangeText={(value) => set('code', value.toUpperCase())} placeholder="BEMVINDO20" autoCapitalize="characters" />
          <Field label="Descrição" value={promotionForm.description} onChangeText={(value) => set('description', value)} />
          <Text style={s.label}>Tipo de desconto</Text><View style={s.chips}><Chip active={promotionForm.discountType === 'PERCENTUAL'} onPress={() => set('discountType', 'PERCENTUAL')}>Percentual</Chip><Chip active={promotionForm.discountType === 'FIXO'} onPress={() => set('discountType', 'FIXO')}>Valor fixo</Chip></View>
          <View style={s.twoCols}><Field label="Desconto" value={promotionForm.discountValue} onChangeText={(value) => set('discountValue', value)} keyboardType="decimal-pad" /><Field label="Pedido mínimo" value={promotionForm.minimumOrderValue} onChangeText={(value) => set('minimumOrderValue', value)} keyboardType="decimal-pad" /></View>
          <View style={s.twoCols}><Field label="Teto" value={promotionForm.maximumDiscount} onChangeText={(value) => set('maximumDiscount', value)} keyboardType="decimal-pad" /><Field label="Limite total" value={promotionForm.usageLimit} onChangeText={(value) => set('usageLimit', value)} keyboardType="number-pad" /></View>
          <Field label="Limite por cliente" value={promotionForm.perUserLimit} onChangeText={(value) => set('perUserLimit', value)} keyboardType="number-pad" />
          <Chip active={promotionForm.isActive} onPress={() => set('isActive', !promotionForm.isActive)}>Campanha ativa</Chip>
          <Button variant="primary" onPress={save}>Criar campanha</Button>
        </Card>
        <Text style={s.sectionTitle}>Campanhas cadastradas</Text>
        {rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.code}</Text><Text style={s.muted}>{item.description}</Text></View><Badge tone={item.is_active ? 'success' : 'neutral'}>{item.is_active ? 'Ativo' : 'Pausado'}</Badge></View><Info label="Desconto" value={item.discount_type === 'FIXO' ? brl(item.discount_value) : `${Number(item.discount_value).toFixed(2)}%`} /><Info label="Usos" value={String(item.redemptions_count || 0)} /><Info label="Concedido" value={brl(item.granted_discount)} /><Button variant="soft" onPress={() => toggle(item)}>{item.is_active ? 'Pausar' : 'Ativar'}</Button></Card>) : <Empty text="Nenhuma campanha cadastrada." />}
      </View>
    );
  }

  function AdminSimulator({ projection, onProjectionChange }) {
    const overview = data.overview || {};
    const currentRevenue = Number(overview.requests?.platform_revenue || 0);
    const gross = Number(overview.requests?.gross_volume || 0);
    const parseAmount = (value) => {
      const parsed = Number(String(value).replace(',', '.'));
      return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
    };
    const simulatedServices = Math.floor(parseAmount(projection.services));
    const averageTicket = parseAmount(projection.averageTicket);
    const feeRate = Math.min(100, parseAmount(projection.serviceFeeRate));
    const extraRevenue = simulatedServices * averageTicket * (feeRate / 100);
    const updateProjection = (field, value) => onProjectionChange((current) => ({ ...current, [field]: value }));
    return (
      <View style={s.stack}>
        <Title title="Simulador" subtitle="Projete a receita gerada pelas taxas dos serviços." />
        <Card>
          <Text style={s.cardTitle}>Parâmetros do cenário</Text>
          <Field label="Serviços adicionais" value={projection.services} onChangeText={(value) => updateProjection('services', value)} keyboardType="number-pad" />
          <View style={s.twoCols}>
            <Field label="Ticket médio (R$)" value={projection.averageTicket} onChangeText={(value) => updateProjection('averageTicket', value)} keyboardType="decimal-pad" />
            <Field label="Taxa média (%)" value={projection.serviceFeeRate} onChangeText={(value) => updateProjection('serviceFeeRate', value)} keyboardType="decimal-pad" />
          </View>
        </Card>
        <View style={s.metricGrid}>
          <Metric label="Taxas atuais" value={brl(currentRevenue)} />
          <Metric label="Taxas projetadas" value={brl(currentRevenue + extraRevenue)} tone="success" />
          <Metric label="Volume atual" value={brl(gross)} />
          <Metric label="Serviços simulados" value={String(simulatedServices)} />
        </View>
        <Card>
          <Text style={s.cardTitle}>Resultado do cenário</Text>
          <Text style={s.body}>Com {simulatedServices} serviços adicionais, ticket médio de {brl(averageTicket)} e taxa de {feeRate}%.</Text>
          <Info label="Volume adicional" value={brl(simulatedServices * averageTicket)} />
          <Info label="Incremento estimado em taxas" value={brl(extraRevenue)} />
        </Card>
      </View>
    );
  }

  function AdminOperations() {
    const rows = data.requests || [];
    return <View style={s.stack}><Title title="Operação" subtitle="Solicitações, pagamentos e status dos atendimentos." />{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{valueOr(item.client_name)} para {valueOr(item.provider_name)}</Text></View><Badge tone={item.status === 'CONCLUIDO' ? 'success' : item.status === 'CANCELADO' ? 'danger' : 'neutral'}>{labelStatus(item.status)}</Badge></View><Info label="Pagamento" value={`${payLabel(item.payment_method)} - ${labelStatus(item.payment_status)}`} /><Info label="Agendado" value={when(item.scheduled_at)} /><Info label="Valor" value={brl(item.total_amount)} /><Info label="Taxa" value={brl(item.platform_fee)} /></Card>) : <Empty text="Nenhuma solicitação encontrada." />}</View>;
  }

  function OperationsCenter() {
    const rows = data.operationsCenter || [];
    const activeDisputes = rows.filter((item) => ['ABERTA', 'EM_ANALISE'].includes(item.dispute_status)).length;
    const pendingSchedules = rows.filter((item) => item.reschedule_status === 'PENDENTE').length;
    const set = (field, value) => setOperationForm((current) => ({ ...current, [field]: value }));
    return (
      <View style={s.stack}>
        <Title title="Central de atendimentos" subtitle="Reagendamentos e contestações com histórico compartilhado." />
        <View style={s.metricGrid}><Metric label="Atendimentos" value={String(rows.length)} /><Metric label="Reagendar" value={String(pendingSchedules)} tone={pendingSchedules ? 'warning' : 'success'} /><Metric label="Contestações" value={String(activeDisputes)} tone={activeDisputes ? 'danger' : 'success'} /></View>
        {rows.length ? rows.map((item) => {
          const pendingForMe = item.reschedule_status === 'PENDENTE' && Number(item.proposed_by) !== Number(user.id);
          const activeForm = operationForm.requestId === item.id;
          return (
            <Card key={item.id}>
              <View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.service_title}</Text><Text style={s.muted}>{user.role === 'CLIENTE' ? item.provider_name : user.role === 'PRESTADOR' ? item.client_name : `${item.client_name} e ${item.provider_name}`}</Text></View><Badge>{labelStatus(item.status)}</Badge></View>
              <Info label="Agendado" value={when(item.scheduled_at)} /><Info label="Valor" value={brl(item.total_amount)} />
              {item.reschedule_id ? <View style={s.callout}><Text style={s.calloutTitle}>Reagendamento: {labelStatus(item.reschedule_status)}</Text><Text style={s.muted}>{when(item.proposed_at)}</Text>{item.reschedule_reason ? <Text style={s.small}>{item.reschedule_reason}</Text> : null}</View> : null}
              {pendingForMe ? <View style={s.actions}><Button variant="primary" onPress={() => runOperation(`/operations/reschedules/${item.reschedule_id}`, 'PATCH', { status: 'ACEITO' })}>Aceitar horário</Button><Button variant="danger" onPress={() => runOperation(`/operations/reschedules/${item.reschedule_id}`, 'PATCH', { status: 'RECUSADO' })}>Recusar</Button></View> : null}
              {item.dispute_id ? <View style={s.callout}><Text style={s.calloutTitle}>{item.dispute_category}: {labelStatus(item.dispute_status)}</Text><Text style={s.muted}>{item.dispute_description}</Text>{item.dispute_resolution ? <Text style={s.small}>Resolução: {item.dispute_resolution}</Text> : null}</View> : null}
              {user.role !== 'ADMIN' && ['SOLICITADO', 'ACEITO'].includes(item.status) ? <View style={s.actions}><Button variant="soft" onPress={() => setOperationForm({ requestId: item.id, mode: 'schedule', scheduledAt: '', reason: '', category: 'QUALIDADE', description: '', resolution: '' })}>Reagendar</Button>{!['ABERTA', 'EM_ANALISE'].includes(item.dispute_status) ? <Button variant="soft" onPress={() => setOperationForm({ requestId: item.id, mode: 'dispute', scheduledAt: '', reason: '', category: 'QUALIDADE', description: '', resolution: '' })}>Contestar</Button> : null}</View> : null}
              {user.role === 'ADMIN' && item.dispute_id && ['ABERTA', 'EM_ANALISE'].includes(item.dispute_status) ? <Button variant="primary" onPress={() => setOperationForm({ requestId: item.id, disputeId: item.dispute_id, mode: 'resolve', scheduledAt: '', reason: '', category: 'QUALIDADE', description: '', resolution: '' })}>Analisar contestação</Button> : null}
              {activeForm && operationForm.mode === 'schedule' ? <View style={s.formBlock}><Field label="Novo horário" value={operationForm.scheduledAt} onChangeText={(value) => set('scheduledAt', value)} placeholder="2026-10-20 14:00" /><Field label="Motivo" value={operationForm.reason} onChangeText={(value) => set('reason', value)} /><Button variant="primary" onPress={() => runOperation(`/operations/requests/${item.id}/reschedules`, 'POST', { scheduledAt: operationForm.scheduledAt, reason: operationForm.reason })}>Enviar proposta</Button></View> : null}
              {activeForm && operationForm.mode === 'dispute' ? <View style={s.formBlock}><Text style={s.label}>Categoria</Text><View style={s.chips}>{['QUALIDADE', 'PAGAMENTO', 'ATRASO', 'CANCELAMENTO', 'CONDUTA', 'OUTRO'].map((value) => <Chip key={value} active={operationForm.category === value} onPress={() => set('category', value)}>{value}</Chip>)}</View><Field label="Descrição" value={operationForm.description} onChangeText={(value) => set('description', value)} multiline /><Button variant="primary" onPress={() => runOperation(`/operations/requests/${item.id}/disputes`, 'POST', { category: operationForm.category, description: operationForm.description })}>Abrir contestação</Button></View> : null}
              {activeForm && operationForm.mode === 'resolve' ? <View style={s.formBlock}><Field label="Decisão administrativa" value={operationForm.resolution} onChangeText={(value) => set('resolution', value)} multiline /><View style={s.actions}><Button variant="soft" onPress={() => runOperation(`/operations/disputes/${operationForm.disputeId}`, 'PATCH', { status: 'EM_ANALISE', resolution: '' })}>Em análise</Button><Button variant="primary" onPress={() => runOperation(`/operations/disputes/${operationForm.disputeId}`, 'PATCH', { status: 'RESOLVIDA', resolution: operationForm.resolution })}>Resolver</Button></View></View> : null}
            </Card>
          );
        }) : <Empty text="Nenhum atendimento encontrado." />}
      </View>
    );
  }

  function ProviderDirectoryMobile() {
    const favorites = (data.favoriteProviders || []).map(Number);
    if (providerDetail) {
      const detail = providerDetail;
      return <View style={s.stack}><Button variant="ghost" onPress={() => setProviderDetail(null)}>Voltar aos profissionais</Button><Title title={detail.provider.name} subtitle={`${valueOr(detail.provider.city)} - ${valueOr(detail.provider.state)}`} /><Card><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{detail.provider.is_verified ? 'Profissional verificado' : 'Perfil profissional'}</Text><Text style={s.muted}>{valueOr(detail.provider.bio, 'Sem apresentação')}</Text></View><Badge tone="primary">{`${Number(detail.provider.rating || 0).toFixed(1)}/5`}</Badge></View><Button variant="soft" onPress={() => toggleFavoriteProvider(detail.provider.id)}>{favorites.includes(Number(detail.provider.id)) ? 'Remover favorito' : 'Salvar favorito'}</Button></Card><Text style={s.sectionTitle}>Serviços</Text>{detail.services.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{item.description}</Text><Info label="Categoria" value={item.category_name} /><Info label="Valor" value={brl(item.price)} /><Info label="Duração" value={`${item.duration_minutes} min`} /></Card>)}<Text style={s.sectionTitle}>Portfólio</Text>{detail.portfolio.length ? detail.portfolio.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.body}>{item.description}</Text>{item.project_url ? <Text selectable style={s.linkText}>{item.project_url}</Text> : null}</Card>) : <Empty text="Nenhum trabalho publicado." />}<Text style={s.sectionTitle}>Avaliações</Text>{detail.reviews.length ? detail.reviews.slice(0, 6).map((item) => <Card key={item.id}><Text style={s.cardTitle}>{`${item.rating}/5 - ${item.client_name}`}</Text><Text style={s.body}>{valueOr(item.comment, 'Sem comentário')}</Text></Card>) : <Empty text="Ainda não há avaliações." />}</View>;
    }
    const rows = (data.providers || []).filter((item) => !search || [item.name, item.bio, item.categories, item.city].some((value) => String(value || '').toLowerCase().includes(search.toLowerCase())));
    return <View style={s.stack}><Title title="Profissionais" subtitle="Compare experiência, avaliações e portfólio." /><Field label="Buscar" value={search} onChangeText={setSearch} placeholder="Nome, serviço ou cidade" />{rows.length ? rows.map((item) => <Card key={item.id}><View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{valueOr(item.bio, item.categories || 'Profissional cadastrado')}</Text></View>{item.is_verified ? <Badge tone="success">Verificado</Badge> : null}</View><Info label="Local" value={`${valueOr(item.city)} - ${valueOr(item.state)}`} /><Info label="Avaliação" value={`${Number(item.rating || 0).toFixed(1)}/5 (${item.reviews_count || 0})`} /><Info label="Serviços" value={String(item.services_count || 0)} /><View style={s.actions}><Button variant="primary" onPress={() => openProvider(item.id)}>Ver perfil</Button><Button variant="soft" onPress={() => toggleFavoriteProvider(item.id)}>{favorites.includes(Number(item.id)) ? 'Favorito' : 'Salvar'}</Button></View></Card>) : <Empty text="Nenhum profissional encontrado." />}</View>;
  }

  function ProviderPortfolioMobile() {
    const rows = data.portfolio || [];
    const set = (field, value) => setPortfolioForm((current) => ({ ...current, [field]: value }));
    return <View style={s.stack}><Title title="Meu portfólio" subtitle="Apresente trabalhos no seu perfil público." /><Card><Text style={s.cardTitle}>Novo trabalho</Text><Field label="Título" value={portfolioForm.title} onChangeText={(value) => set('title', value)} /><Field label="Descrição" value={portfolioForm.description} onChangeText={(value) => set('description', value)} multiline /><Field label="URL da imagem" value={portfolioForm.imageUrl} onChangeText={(value) => set('imageUrl', value)} autoCapitalize="none" placeholder="https://..." /><Field label="URL de referência" value={portfolioForm.projectUrl} onChangeText={(value) => set('projectUrl', value)} autoCapitalize="none" placeholder="https://..." /><Button variant="primary" onPress={savePortfolioItem}>Publicar trabalho</Button></Card><Text style={s.sectionTitle}>Trabalhos publicados</Text>{rows.length ? rows.map((item) => <Card key={item.id}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.body}>{item.description}</Text>{item.project_url ? <Text selectable style={s.linkText}>{item.project_url}</Text> : null}<Button variant="danger" onPress={() => removePortfolioItem(item.id)}>Remover</Button></Card>) : <Empty text="Nenhum trabalho publicado." />}</View>;
  }

  function ClientAddresses() {
    const rows = data.addresses || [];
    const set = (field, value) => setAddressForm((current) => ({ ...current, [field]: value }));
    return (
      <View style={s.stack}>
        <Title title="Meus endereços" subtitle="Locais salvos para agilizar novas contratações." />
        {rows.map((item) => (
          <Card key={item.id}>
            <View style={s.cardHead}><View style={s.fill}><Text style={s.cardTitle}>{item.label}</Text><Text style={s.muted}>{item.address}</Text></View>{item.is_default ? <Badge tone="success">Principal</Badge> : null}</View>
            <Info label="Localidade" value={`${item.city} - ${item.state}`} />
            {item.zip_code ? <Info label="CEP" value={item.zip_code} /> : null}
            <View style={s.actions}>{!item.is_default ? <Button variant="soft" onPress={() => changeAddress(`/workspace/addresses/${item.id}/default`, 'PATCH')}>Definir principal</Button> : null}<Button variant="danger" onPress={() => changeAddress(`/workspace/addresses/${item.id}`, 'DELETE')}>Remover</Button></View>
          </Card>
        ))}
        {!rows.length ? <Empty text="Nenhum endereço salvo." /> : null}
        <Card>
          <Text style={s.cardTitle}>Adicionar endereço</Text>
          <Field label="Apelido" value={addressForm.label} onChangeText={(value) => set('label', value)} placeholder="Casa, trabalho..." />
          <Field label="Endereço completo" value={addressForm.address} onChangeText={(value) => set('address', value)} />
          <View style={s.twoCols}><Field label="Cidade" value={addressForm.city} onChangeText={(value) => set('city', value)} /><Field label="UF" value={addressForm.state} onChangeText={(value) => set('state', value.toUpperCase())} /></View>
          <Field label="CEP" value={addressForm.zipCode} onChangeText={(value) => set('zipCode', value)} keyboardType="number-pad" />
          <Chip active={addressForm.isDefault} onPress={() => set('isDefault', !addressForm.isDefault)}>Usar como principal</Chip>
          <Button variant="primary" onPress={createAddress}>Salvar endereço</Button>
        </Card>
      </View>
    );
  }

  function ProviderAvailability() {
    const update = (weekday, field, value) => setAvailability((current) => current.map((slot) => slot.weekday === weekday ? { ...slot, [field]: value } : slot));
    return (
      <View style={s.stack}>
        <Title title="Disponibilidade" subtitle="Defina os dias e horários em que pode receber atendimentos." />
        {availability.map((slot) => (
          <Card key={slot.weekday}>
            <View style={s.cardHead}><Text style={s.cardTitle}>{weekDays[slot.weekday]}</Text><Chip active={slot.isActive} onPress={() => update(slot.weekday, 'isActive', !slot.isActive)}>{slot.isActive ? 'Disponível' : 'Indisponível'}</Chip></View>
            <View style={s.twoCols}><Field label="Início" value={slot.startTime} onChangeText={(value) => update(slot.weekday, 'startTime', value)} placeholder="08:00" /><Field label="Fim" value={slot.endTime} onChangeText={(value) => update(slot.weekday, 'endTime', value)} placeholder="18:00" /></View>
          </Card>
        ))}
        <Button variant="primary" onPress={saveAvailability}>Salvar disponibilidade</Button>
      </View>
    );
  }

  function AdminSettings() {
    const set = (field, value) => setPlatformSettings((current) => ({ ...current, [field]: value }));
    return (
      <View style={s.stack}>
        <Title title="Configurações" subtitle="Parâmetros operacionais da plataforma." />
        <Card>
          <Text style={s.cardTitle}>Acesso e atendimento</Text>
          <Chip active={platformSettings.allow_new_registrations === 'true'} onPress={() => set('allow_new_registrations', platformSettings.allow_new_registrations === 'true' ? 'false' : 'true')}>Permitir novos cadastros</Chip>
          <Field label="Email de suporte" value={platformSettings.support_email} onChangeText={(value) => set('support_email', value)} keyboardType="email-address" />
          <Field label="SLA de resposta (horas)" value={platformSettings.service_sla_hours} onChangeText={(value) => set('service_sla_hours', value)} keyboardType="number-pad" />
          <Field label="Aviso de manutenção" value={platformSettings.maintenance_notice} onChangeText={(value) => set('maintenance_notice', value)} multiline />
          <Text style={s.label}>Pagamentos</Text><View style={s.chips}>{['DEMO', 'MERCADO_PAGO', 'STRIPE'].map((value) => <Chip key={value} active={platformSettings.payment_provider === value} onPress={() => set('payment_provider', value)}>{value}</Chip>)}</View>
          <Text style={s.label}>Email</Text><View style={s.chips}>{['DISABLED', 'SMTP', 'RESEND'].map((value) => <Chip key={value} active={platformSettings.email_provider === value} onPress={() => set('email_provider', value)}>{value}</Chip>)}</View>
          <Text style={s.label}>Notificações push</Text><View style={s.chips}>{['DISABLED', 'EXPO', 'FIREBASE'].map((value) => <Chip key={value} active={platformSettings.push_provider === value} onPress={() => set('push_provider', value)}>{value}</Chip>)}</View>
          <Button variant="primary" onPress={savePlatformSettings}>Salvar configurações</Button>
        </Card>
      </View>
    );
  }

  if (!sessionReady) {
    return <SafeAreaProvider><SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={[s.safe, s.sessionLoader]}><StatusBar translucent={false} backgroundColor={c.bg} barStyle="light-content" /><ActivityIndicator size="large" color={c.primary} /><Text style={s.muted}>Protegendo sua sessão...</Text></SafeAreaView></SafeAreaProvider>;
  }

  return (
    <MobileUiProvider styles={s} colors={c}>
      <SafeAreaProvider>
        <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={[s.safe, { backgroundColor: c.bg }]}>
          <StatusBar translucent={false} backgroundColor={c.bg} barStyle="light-content" />
          {user && token
            ? renderShell()
            : <LoginScreen authMode={authMode} setAuthMode={setAuthMode} authRole={authRole} setAuthRole={setAuthRole} auth={auth} setAuth={setAuth} twoFactorRequired={twoFactorRequired} login={login} requestPasswordReset={requestPasswordReset} loading={loading} message={message} styles={s} demoAccessEnabled={demoAccessEnabled} demoAccounts={demoAccounts} onDeveloperLogoPress={handleDeveloperLogoPress} />}
          <Modal
            visible={developerInfoVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setDeveloperInfoVisible(false)}
            accessibilityViewIsModal
          >
            <View style={s.developerBackdrop}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar informações do desenvolvedor"
                onPress={() => setDeveloperInfoVisible(false)}
                style={s.developerBackdropDismiss}
              />
              <View style={s.developerDialog} accessibilityLabel="Informações sobre o desenvolvedor">
                <Text style={s.developerEyebrow}>Por trás da plataforma</Text>
                <Text style={s.developerName}>João Henrique</Text>
                <Text style={s.developerDescription}>Responsável técnico pelo projeto e pelo desenvolvimento da plataforma.</Text>
                <Text style={s.developerSectionTitle}>Formação técnica</Text>
                <View style={s.developerEducationList}>
                  <Text style={s.developerEducation}>Técnico em Desenvolvimento de Sistemas</Text>
                  <Text style={s.developerEducation}>Técnico em Informática para Internet</Text>
                  <Text style={s.developerEducation}>Técnico em Redes de Computadores</Text>
                </View>
                <Button variant="primary" onPress={() => setDeveloperInfoVisible(false)}>Fechar</Button>
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      </SafeAreaProvider>
    </MobileUiProvider>
  );
}
