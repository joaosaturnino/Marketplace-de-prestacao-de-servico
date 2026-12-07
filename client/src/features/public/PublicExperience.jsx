import {
  ArrowLeft,
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserRoundPlus,
  UsersRound,
  WalletCards,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { roles } from '../../config/navigation.jsx';
import { demoFeaturesEnabled } from '../../config/features.js';
import authTeam from '../../auth-team.jpg';
import landingHero from '../../landing-hero.jpg';

const demoAccounts = {
  client: { email: import.meta.env.VITE_DEMO_CLIENT_EMAIL || '', password: import.meta.env.VITE_DEMO_CLIENT_PASSWORD || '' },
  provider: { email: import.meta.env.VITE_DEMO_PROVIDER_EMAIL || '', password: import.meta.env.VITE_DEMO_PROVIDER_PASSWORD || '' },
  admin: { email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || '', password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '' }
};
const demoAccessEnabled = demoFeaturesEnabled
  && Object.values(demoAccounts).every((account) => account.email && account.password);

function getHashView() {
  return window.location.hash.replace(/^#\/?/, '');
}

export function BrandLockup({ role, userName, variant = 'sidebar' }) {
  const roleClass = role ? `role-${String(role).toLowerCase()}` : '';
  const displayName = String(userName || '').trim();
  const roleName = String(roles[role] || '').trim();
  const showUserName = displayName && displayName.toLocaleLowerCase('pt-BR') !== roleName.toLocaleLowerCase('pt-BR');

  return (
    <div className={`brand brand-${variant}`} aria-label="É pra já">
      <span className="brand-mark" aria-hidden="true">
        <img src="/brand-icon.png" alt="" />
      </span>
      <div className="brand-copy">
        <strong className="brand-name">É pra <span className="brand-name-accent">já</span></strong>
        <span className="brand-tagline">Precisou? Encontrou.</span>
        {role && (
          <div className="brand-account">
            <strong className={`role-indicator brand-role ${roleClass}`}>{roles[role]}</strong>
            {showUserName && <small className="brand-user">{displayName}</small>}
          </div>
        )}
      </div>
    </div>
  );
}

export const PLATFORM_FOOTER_DESCRIPTION = 'Serviços, agenda e financeiro em um só lugar.';

export function PlatformFooterBottom({ className = '' }) {
  return (
    <div className={`platform-footer-bottom ${className}`.trim()}>
      <small>É pra já © 2026. Todos os direitos reservados.</small>
      <span><ShieldCheck size={14} /> Ambiente protegido e acesso por perfil</span>
    </div>
  );
}

export function PublicHeader({ screen, onHome, onSection, onAccess, onLegal }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [screen]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  function run(action) {
    setMenuOpen(false);
    action();
  }

  return (
    <header className={`landing-nav public-header public-header-${screen}`}>
      <button type="button" className="public-brand-button" onClick={() => run(onHome)} aria-label="Ir para a página inicial">
        <BrandLockup variant="landing" />
      </button>

      <nav className="public-desktop-nav" aria-label="Navegação pública">
        <button type="button" onClick={() => run(() => onSection('como-funciona'))}>Como funciona</button>
        <button type="button" onClick={() => run(() => onSection('para-quem'))}>Soluções</button>
        <button type="button" onClick={() => run(() => onSection('seguranca'))}>Segurança</button>
      </nav>

      <div className="landing-nav-actions">
        <button type="button" className="primary public-login-button" onClick={() => run(() => onAccess('login'))}>Entrar</button>
        <button
          type="button"
          className="public-menu-toggle"
          onClick={() => setMenuOpen((current) => !current)}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-menu"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && (
        <div className="public-mobile-menu" id="public-mobile-menu">
          <button type="button" onClick={() => run(() => onSection('como-funciona'))}>Como funciona</button>
          <button type="button" onClick={() => run(() => onSection('para-quem'))}>Soluções para usuários</button>
          <button type="button" onClick={() => run(() => onSection('seguranca'))}>Segurança da plataforma</button>
          <span />
          <button type="button" onClick={() => run(() => onLegal('terms'))}>Termos de Uso</button>
          <button type="button" onClick={() => run(() => onLegal('privacy'))}>Política de Privacidade</button>
          <button type="button" className="primary" onClick={() => run(() => onAccess('register'))}>Criar conta</button>
        </div>
      )}
    </header>
  );
}

export function PublicFooter({ onHome, onSection, onAccess, onLegal }) {
  return (
    <footer className="landing-footer public-footer site-footer">
      <div className="public-footer-brand">
        <button type="button" className="public-brand-button" onClick={onHome}><BrandLockup variant="footer" /></button>
        <p>{PLATFORM_FOOTER_DESCRIPTION}</p>
      </div>
      <nav className="public-footer-column" aria-label="Conheça o É pra já">
        <strong>Plataforma</strong>
        <button type="button" onClick={() => onSection('como-funciona')}>Como funciona</button>
        <button type="button" onClick={() => onSection('para-quem')}>Para quem é</button>
        <button type="button" onClick={() => onSection('seguranca')}>Segurança</button>
      </nav>
      <nav className="public-footer-column" aria-label="Acesse sua conta">
        <strong>Conta</strong>
        <button type="button" onClick={() => onAccess('login')}>Entrar</button>
        <button type="button" onClick={() => onAccess('register')}>Criar conta</button>
      </nav>
      <nav className="public-footer-column" aria-label="Documentos legais">
        <strong>Legal</strong>
        <button type="button" onClick={() => onLegal('terms')}>Termos de Uso</button>
        <button type="button" onClick={() => onLegal('privacy')}>Política de Privacidade</button>
      </nav>
      <PlatformFooterBottom className="public-footer-bottom" />
    </footer>
  );
}

export function LegalDocument({ type, onBack, onNavigate }) {
  const isTerms = type === 'terms';
  const sections = isTerms
    ? [
        ['aceite', 'Aceite e abrangência'],
        ['conta', 'Cadastro e conta'],
        ['funcionamento', 'Funcionamento da plataforma'],
        ['responsabilidades', 'Responsabilidades dos usuários'],
        ['pagamentos', 'Planos e pagamentos'],
        ['conduta', 'Condutas proibidas'],
        ['avaliacoes', 'Avaliações e moderação'],
        ['limites', 'Disponibilidade e responsabilidades'],
        ['encerramento', 'Suspensão e encerramento'],
        ['alteracoes', 'Alterações e contato']
      ]
    : [
        ['escopo', 'Escopo e controlador'],
        ['dados', 'Dados tratados'],
        ['finalidades', 'Como utilizamos os dados'],
        ['bases', 'Bases legais'],
        ['compartilhamento', 'Compartilhamento'],
        ['cookies', 'Cookies e registros'],
        ['retencao', 'Retenção e descarte'],
        ['seguranca', 'Segurança'],
        ['direitos', 'Direitos do titular'],
        ['alteracoes', 'Alterações e contato']
      ];

  return (
    <section className="legal-document">
      <header className="legal-hero">
        <button type="button" className="legal-back" onClick={onBack}><ArrowLeft size={17} /> Voltar</button>
        <span className="form-kicker">Documentos legais do É pra já</span>
        <h1>{isTerms ? 'Termos de Uso' : 'Política de Privacidade'}</h1>
        <p>{isTerms
          ? 'Regras para utilizar a plataforma, contratar serviços e atuar como prestador.'
          : 'Como coletamos, utilizamos e protegemos os dados pessoais dos usuários.'}</p>
        <small>Versão 1.0 · Vigência em 30 de setembro de 2026</small>
      </header>

      <div className="legal-layout">
        <aside className="legal-index" aria-label="Índice do documento">
          <strong>Neste documento</strong>
          {sections.map(([id, label], index) => <a key={id} href={`#legal-${id}`}>{index + 1}. {label}</a>)}
        </aside>

        <article className="legal-content">
          {isTerms ? (
            <>
              <p className="legal-lead">Estes Termos regulam o acesso e o uso do É pra já por clientes, prestadores de serviços e administradores autorizados. Ao criar uma conta ou utilizar a plataforma, o usuário declara que leu e concorda com estas condições.</p>

              <section id="legal-aceite"><h2>1. Aceite e abrangência</h2><p>O É pra já disponibiliza recursos para localizar profissionais, publicar e acompanhar solicitações, organizar agendas, registrar avaliações e administrar informações financeiras relacionadas aos serviços. O uso da plataforma pressupõe capacidade civil e concordância com estes Termos e com a Política de Privacidade.</p></section>
              <section id="legal-conta"><h2>2. Cadastro e conta</h2><p>O usuário deve fornecer informações verdadeiras, completas e atualizadas. As credenciais são pessoais e não podem ser compartilhadas. O titular da conta é responsável pelas atividades realizadas em seu acesso e deve comunicar imediatamente qualquer suspeita de uso indevido.</p><p>Perfis podem passar por validações de identidade, documentos, contato ou atividade profissional. A aprovação de um cadastro não representa garantia permanente de qualidade, regularidade ou disponibilidade do usuário.</p></section>
              <section id="legal-funcionamento"><h2>3. Funcionamento da plataforma</h2><p>O É pra já funciona como ambiente de apoio à conexão e à gestão entre clientes e prestadores. Salvo quando indicado expressamente, a execução do serviço é de responsabilidade do prestador contratado, e a decisão de contratação pertence ao cliente.</p><p>Disponibilidade, preço, prazo, escopo, materiais, endereço e demais condições devem ser confirmados antes da execução. Registros feitos na plataforma podem ser utilizados para apoiar atendimento, auditoria e resolução de divergências.</p></section>
              <section id="legal-responsabilidades"><h2>4. Responsabilidades dos usuários</h2><p><strong>Clientes</strong> devem descrever a necessidade com clareza, fornecer condições adequadas para o atendimento, respeitar horários e efetuar os pagamentos acordados.</p><p><strong>Prestadores</strong> devem manter dados profissionais corretos, informar preços e condições, cumprir normas aplicáveis, atuar com segurança e executar apenas atividades para as quais possuam capacidade técnica ou autorização necessária.</p></section>
              <section id="legal-pagamentos"><h2>5. Planos, taxas e pagamentos</h2><p>Planos, mensalidades, taxas administrativas, multas por vencimento, datas de cobrança e condições de repasse serão apresentados antes da confirmação. O usuário é responsável por conferir os dados da cobrança e manter meios de pagamento e informações cadastrais atualizados.</p><p>Atrasos podem gerar multa, juros, restrição temporária de funcionalidades ou outras medidas previamente informadas. Processamentos financeiros podem depender de instituições de pagamento parceiras e de seus próprios prazos e verificações.</p></section>
              <section id="legal-conduta"><h2>6. Condutas proibidas</h2><p>Não é permitido utilizar o É pra já para fraude, assédio, discriminação, atividades ilegais, falsidade documental, manipulação de avaliações, invasão de contas, coleta indevida de dados, envio de conteúdo malicioso ou tentativa de contornar taxas e mecanismos de segurança da plataforma.</p></section>
              <section id="legal-avaliacoes"><h2>7. Avaliações, verificação e moderação</h2><p>Avaliações devem refletir experiências reais e ser redigidas com respeito. Conteúdos fraudulentos, ofensivos ou que exponham dados pessoais podem ser removidos. O É pra já pode solicitar esclarecimentos, documentos ou evidências e aplicar medidas de moderação para proteger usuários e a integridade da operação.</p></section>
              <section id="legal-limites"><h2>8. Disponibilidade e responsabilidades</h2><p>Buscamos manter o sistema disponível e seguro, mas podem ocorrer manutenções, indisponibilidades técnicas ou falhas de terceiros. O É pra já não garante contratação, renda, volume de solicitações ou resultado específico. Cada usuário permanece responsável por suas decisões, obrigações legais, tributárias e profissionais.</p></section>
              <section id="legal-encerramento"><h2>9. Suspensão e encerramento</h2><p>Contas podem ser limitadas ou suspensas em caso de risco à segurança, fraude, inadimplência, violação destes Termos ou determinação legal. Sempre que possível, o usuário será informado e poderá apresentar esclarecimentos pelos canais de suporte. O próprio usuário pode solicitar o encerramento da conta, observadas obrigações pendentes e prazos legais de retenção.</p></section>
              <section id="legal-alteracoes"><h2>10. Alterações, legislação e contato</h2><p>Estes Termos podem ser atualizados para refletir mudanças no serviço ou na legislação. Alterações relevantes serão comunicadas pela plataforma. Aplica-se a legislação brasileira, especialmente o Código Civil, o Código de Defesa do Consumidor quando cabível e a Lei Geral de Proteção de Dados.</p><p>Dúvidas podem ser encaminhadas pelo canal de suporte disponível no sistema.</p></section>
            </>
          ) : (
            <>
              <p className="legal-lead">Esta Política explica o tratamento de dados pessoais realizado pelo É pra já, em conformidade com a Lei Geral de Proteção de Dados Pessoais, a LGPD. Ela se aplica aos visitantes, clientes, prestadores e usuários administrativos da plataforma.</p>

              <section id="legal-escopo"><h2>1. Escopo e controlador</h2><p>O É pra já é responsável pelas decisões sobre o tratamento dos dados necessários à operação da plataforma. Em integrações financeiras ou serviços externos, outros fornecedores também podem atuar como controladores ou operadores, conforme suas responsabilidades.</p></section>
              <section id="legal-dados"><h2>2. Dados pessoais tratados</h2><p>Podemos tratar dados cadastrais e de contato, como nome, email, telefone, cidade e endereço; dados profissionais e documentos de verificação; informações sobre solicitações, agenda, mensagens, avaliações e suporte; registros de planos, cobranças, taxas e repasses; além de dados técnicos, como endereço IP, dispositivo, data, horário e eventos de segurança.</p><p>Dados financeiros completos, quando processados por instituição parceira, não precisam ser armazenados diretamente pelo É pra já.</p></section>
              <section id="legal-finalidades"><h2>3. Como utilizamos os dados</h2><p>Utilizamos os dados para criar e proteger contas, conectar clientes e prestadores, viabilizar solicitações e atendimentos, organizar agenda e financeiro, processar verificações, prestar suporte, prevenir fraude, cumprir obrigações legais, gerar registros de auditoria e aprimorar a experiência do sistema.</p></section>
              <section id="legal-bases"><h2>4. Bases legais</h2><p>O tratamento pode se apoiar na execução de contrato e de procedimentos preliminares, no cumprimento de obrigação legal ou regulatória, no exercício regular de direitos, na proteção da vida e da segurança, no legítimo interesse avaliado de forma responsável e, quando necessário, no consentimento do titular.</p></section>
              <section id="legal-compartilhamento"><h2>5. Compartilhamento de dados</h2><p>Dados podem ser compartilhados, no limite necessário, entre cliente e prestador após uma solicitação; com fornecedores de hospedagem, comunicação, análise, segurança, verificação e pagamentos; com autoridades públicas quando houver obrigação; ou em operações societárias, preservadas as garantias previstas em lei.</p><p>Não comercializamos dados pessoais.</p></section>
              <section id="legal-cookies"><h2>6. Cookies e registros técnicos</h2><p>Podemos utilizar armazenamento local, cookies e tecnologias semelhantes para manter a sessão, lembrar preferências, medir desempenho e proteger o acesso. Registros técnicos ajudam a investigar falhas, prevenir abusos e manter a rastreabilidade das ações relevantes.</p></section>
              <section id="legal-retencao"><h2>7. Retenção e descarte</h2><p>Os dados são mantidos pelo período necessário às finalidades informadas, à execução dos serviços e ao cumprimento de obrigações legais, regulatórias e de defesa de direitos. Após esse período, são eliminados ou anonimizados, salvo quando a conservação for permitida ou exigida por lei.</p></section>
              <section id="legal-seguranca"><h2>8. Segurança da informação</h2><p>Adotamos controles de acesso por perfil, proteção de sessão, registros de atividade, validações e outras medidas técnicas e administrativas compatíveis com os riscos. Nenhum ambiente é totalmente imune a incidentes; por isso, usuários também devem proteger suas senhas e dispositivos.</p></section>
              <section id="legal-direitos"><h2>9. Direitos do titular</h2><p>Nos termos da LGPD, o titular pode solicitar confirmação de tratamento, acesso, correção, anonimização, bloqueio ou eliminação quando aplicável, portabilidade, informação sobre compartilhamentos, revisão de decisões automatizadas e revogação do consentimento.</p><p>Solicitações podem exigir confirmação de identidade e serão atendidas pelos canais de suporte da plataforma dentro dos prazos aplicáveis.</p></section>
              <section id="legal-alteracoes"><h2>10. Alterações, menores e contato</h2><p>A plataforma não é destinada ao cadastro autônomo de menores de 18 anos. Esta Política pode ser atualizada para acompanhar mudanças legais e operacionais, com comunicação das alterações relevantes.</p><p>Para exercer direitos ou esclarecer dúvidas sobre privacidade, utilize o canal de suporte disponível no sistema.</p></section>
            </>
          )}

          <div className="legal-related">
            <strong>Documento relacionado</strong>
            <button type="button" onClick={() => onNavigate(isTerms ? 'privacy' : 'terms')}>
              {isTerms ? 'Consultar Política de Privacidade' : 'Consultar Termos de Uso'}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}

export function LoginScreen({ onLogin }) {
  const resetTokenFromUrl = new URLSearchParams(window.location.search).get('reset') || '';
  const initialLegalType = getHashView() === 'politica-de-privacidade' ? 'privacy' : 'terms';
  const [screen, setScreen] = useState(() => resetTokenFromUrl ? 'auth' : ['termos-de-uso', 'politica-de-privacidade'].includes(getHashView()) ? 'legal' : 'landing');
  const [legalType, setLegalType] = useState(initialLegalType);
  const [legalReturn, setLegalReturn] = useState('landing');
  const [mode, setMode] = useState('login');
  const [resetMode, setResetMode] = useState(Boolean(resetTokenFromUrl));
  const [resetInstructionsSent, setResetInstructionsSent] = useState(false);
  const [role, setRole] = useState('CLIENTE');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    twoFactorCode: '',
    acceptedLegalTerms: false,
    resetToken: resetTokenFromUrl,
    newPassword: '',
    phone: '',
    city: '',
    state: '',
    address: '',
    document: '',
    bio: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);

  useEffect(() => {
    if (resetTokenFromUrl) {
      const safeUrl = new URL(window.location.href);
      safeUrl.searchParams.delete('reset');
      window.history.replaceState(null, '', `${safeUrl.pathname}${safeUrl.search}${safeUrl.hash}`);
    }
    if (screen === 'legal') {
      document.title = `${legalType === 'terms' ? 'Termos de Uso' : 'Política de Privacidade'} | É pra já`;
      return;
    }
    if (screen === 'auth') {
      document.title = `${mode === 'login' ? 'Entrar' : 'Criar conta'} | É pra já`;
      return;
    }
    document.title = 'É pra já';
  }, [legalType, mode, screen]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (resetMode) {
      await resetPassword();
      return;
    }
    if (mode === 'register' && !form.acceptedLegalTerms) {
      setError('Para criar sua conta, aceite os Termos de Uso e a Política de Privacidade.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password, twoFactorCode: form.twoFactorCode }
          : { ...form, role };
      const session = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      onLogin(session);
    } catch (err) {
      if (err.status === 428 || err.details?.requiresTwoFactor) setTwoFactorRequired(true);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function requestPasswordReset() {
    setError('');
    setResetInstructionsSent(false);
    setLoading(true);
    try {
      const result = await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: form.email })
      });
      setResetInstructionsSent(true);
      if (result.resetToken && demoAccessEnabled) {
        update('resetToken', result.resetToken);
        setResetMode(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword() {
    setError('');
    setLoading(true);
    try {
      const session = await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: form.resetToken, password: form.newPassword })
      });
      onLogin(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function useDemo(email, password) {
    setMode('login');
    setTwoFactorRequired(false);
    setForm((current) => ({ ...current, email, password, twoFactorCode: '' }));
  }

  function showLanding(sectionId) {
    setScreen('landing');
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    window.requestAnimationFrame(() => {
      if (sectionId) document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function showAccess(nextMode = 'login') {
    setMode(nextMode);
    setResetMode(false);
    setScreen('auth');
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function switchAuthMode(nextMode) {
    setError('');
    setResetMode(false);
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showLegal(nextType) {
    setLegalReturn(screen === 'legal' ? legalReturn : screen);
    setLegalType(nextType);
    setScreen('legal');
    const slug = nextType === 'terms' ? 'termos-de-uso' : 'politica-de-privacidade';
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${slug}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function leaveLegal() {
    setScreen(legalReturn);
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  const authHighlights = mode === 'login'
    ? [
        { icon: CalendarDays, title: 'Sua rotina continua organizada', text: 'Retome a agenda e acompanhe os próximos atendimentos.' },
        { icon: WalletCards, title: 'Financeiro sempre visível', text: 'Consulte pagamentos, taxas, repasses e movimentações.' },
        { icon: ShieldCheck, title: 'Acesso conforme o seu perfil', text: 'Cada usuário visualiza apenas as ferramentas da sua operação.' }
      ]
    : [
        { icon: Search, title: 'Para quem precisa contratar', text: 'Encontre profissionais, agende e acompanhe cada solicitação.' },
        { icon: BriefcaseBusiness, title: 'Para quem presta serviços', text: 'Organize clientes, agenda, preços, recebimentos e reputação.' },
        { icon: CheckCircle2, title: 'Cadastro rápido e orientado', text: 'Escolha o perfil e comece com os recursos certos para você.' }
      ];

  return (
    <div className={`landing-page ${screen === 'auth' ? `auth-only-page auth-${mode}` : ''} ${screen === 'legal' ? 'legal-page' : ''}`}>
      <a className="skip-link" href="#public-content">Pular para o conteúdo</a>
      <PublicHeader
        screen={screen}
        onHome={() => showLanding()}
        onSection={showLanding}
        onAccess={showAccess}
        onLegal={showLegal}
      />
      <main id="public-content" tabIndex="-1">

      <section className="landing-hero" style={{ backgroundImage: `url(${landingHero})` }}>
        <div className="landing-hero-overlay" />
        <div className="landing-hero-content">
          <span className="landing-kicker"><Sparkles size={16} /> Serviços sem complicação</span>
          <h1>É pra já</h1>
          <p className="landing-headline">Serviços certos, sem espera.</p>
          <p className="landing-lead">Encontre profissionais, organize atendimentos e acompanhe pagamentos em uma plataforma feita para clientes, prestadores e gestores.</p>
          <div className="landing-hero-actions">
            <button type="button" className="primary" onClick={() => showAccess('register')}><UserRoundPlus size={18} /> Criar minha conta</button>
            <button type="button" className="landing-secondary" onClick={() => showAccess('login')}>Já tenho uma conta</button>
          </div>
          <div className="landing-trust-line">
            <span><ShieldCheck size={16} /> Acesso protegido</span>
            <span><CheckCircle2 size={16} /> Profissionais verificados</span>
            <span><WalletCards size={16} /> Pagamentos organizados</span>
          </div>
        </div>
      </section>

      <section className="landing-section landing-how" id="como-funciona">
        <div className="landing-section-head">
          <span className="form-kicker">Simples do início ao fim</span>
          <h2>Do pedido ao serviço concluído</h2>
          <p>Uma jornada clara para contratar, atender e acompanhar cada etapa.</p>
        </div>
        <div className="landing-steps">
          <article><span>01</span><Search size={24} /><h3>Encontre</h3><p>Busque serviços e escolha o profissional certo para sua necessidade.</p></article>
          <article><span>02</span><CalendarDays size={24} /><h3>Agende</h3><p>Defina data, endereço e forma de pagamento em poucos passos.</p></article>
          <article><span>03</span><CheckCircle2 size={24} /><h3>Acompanhe</h3><p>Veja o andamento, converse e mantenha o financeiro organizado.</p></article>
        </div>
      </section>

      <section className="landing-audiences" id="para-quem">
        <article className="landing-audience landing-client">
          <span className="landing-audience-icon"><UsersRound size={24} /></span>
          <span className="form-kicker">Para clientes</span>
          <h2>Contrate com mais confiança</h2>
          <p>Compare serviços, organize sua agenda, acompanhe solicitações e centralize pagamentos.</p>
          <ul><li>Busca por categoria e localização</li><li>Agenda e histórico de contratações</li><li>Planos para diferentes rotinas</li></ul>
          <button type="button" onClick={() => showAccess('register')}>Quero contratar</button>
        </article>
        <article className="landing-audience landing-provider">
          <span className="landing-audience-icon"><BriefcaseBusiness size={24} /></span>
          <span className="form-kicker">Para prestadores</span>
          <h2>Profissionalize sua operação</h2>
          <p>Divulgue seus serviços, organize clientes, metas, agenda, recebimentos e reputação.</p>
          <ul><li>Gestão de serviços e preços</li><li>Financeiro, taxas e saques</li><li>Verificação e avaliações</li></ul>
          <button type="button" onClick={() => showAccess('register')}>Quero prestar serviços</button>
        </article>
      </section>

      <section className="landing-security" id="seguranca">
        <div>
          <span className="form-kicker"><ShieldCheck size={16} /> Confiança em cada etapa</span>
          <h2>Controle e segurança para toda a operação</h2>
          <p>Sessões protegidas, perfis verificados, histórico de atividades e acesso separado por nível de usuário.</p>
        </div>
        <div className="landing-security-points">
          <span><ShieldCheck size={20} /><strong>Acesso por perfil</strong><small>Cliente, prestador e administrador.</small></span>
          <span><Star size={20} /><strong>Reputação transparente</strong><small>Avaliações após os atendimentos.</small></span>
          <span><Banknote size={20} /><strong>Financeiro centralizado</strong><small>Pagamentos, taxas e repasses.</small></span>
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <span className="form-kicker">Pronto para começar?</span>
          <h2>Organize seus serviços em um só lugar.</h2>
          <p>Crie sua conta gratuitamente ou acesse o painel para continuar.</p>
        </div>
        <div className="landing-cta-actions">
          <button type="button" className="primary" onClick={() => showAccess('register')}><UserRoundPlus size={17} /> Criar conta</button>
          <button type="button" onClick={() => showAccess('login')}>Entrar</button>
        </div>
      </section>

      <section className="landing-auth-band" id="acesso">
        <div className="landing-auth-copy" style={{ backgroundImage: `url(${mode === 'login' ? authTeam : landingHero})` }}>
          <div className="auth-copy-content">
            <button type="button" className="auth-back" onClick={() => setScreen('landing')}><ArrowLeft size={17} /> Voltar para o início</button>
            <span className="form-kicker">{mode === 'login' ? 'Seu espaço de trabalho' : 'Faça parte do É pra já'}</span>
            <h2>{mode === 'login' ? 'Tudo pronto para você continuar.' : 'Mais organização desde o primeiro serviço.'}</h2>
            <p>{mode === 'login'
              ? 'Entre para retomar seus atendimentos, compromissos e movimentações exatamente de onde parou.'
              : 'Uma conta reúne as ferramentas essenciais para contratar com confiança ou profissionalizar sua prestação de serviços.'}</p>
            <div className="auth-story-points">
              {authHighlights.map((item) => {
                const Icon = item.icon;
                return <span key={item.title}><Icon size={19} /><strong>{item.title}</strong><small>{item.text}</small></span>;
              })}
            </div>
            <small className="auth-support-note">É pra já conecta pessoas, serviços e gestão em uma experiência simples e segura.</small>
          </div>
        </div>

        <form className="auth-card landing-auth-card" onSubmit={submit}>
          <div>
            <span className="form-kicker">{mode === 'login' ? 'Acesso ao painel' : 'Novo cadastro'}</span>
            <h2>{mode === 'login' ? 'Entrar na conta' : 'Criar conta'}</h2>
            <p className="auth-form-intro">{mode === 'login'
              ? 'Informe suas credenciais para acessar seu ambiente.'
              : 'Escolha seu tipo de perfil e complete os dados abaixo.'}</p>
          </div>

          <div className="auth-mode-switch">
            <span>{mode === 'login' ? 'Ainda não possui uma conta?' : 'Já possui uma conta?'}</span>
            <button type="button" onClick={() => switchAuthMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Criar conta gratuitamente' : 'Entrar no sistema'}
            </button>
          </div>

          {mode === 'register' && (
            <>
              <div className="auth-section-label"><span>1</span><strong>Escolha como deseja usar o É pra já</strong></div>
              <div className="auth-role-options" role="group" aria-label="Tipo de cadastro">
                <button type="button" className={role === 'CLIENTE' ? 'active' : ''} onClick={() => setRole('CLIENTE')}>
                  <UsersRound size={20} /><strong>Cliente</strong><small>Quero encontrar e contratar serviços.</small>
                </button>
                <button type="button" className={role === 'PRESTADOR' ? 'active' : ''} onClick={() => setRole('PRESTADOR')}>
                  <BriefcaseBusiness size={20} /><strong>Prestador</strong><small>Quero divulgar e organizar meu trabalho.</small>
                </button>
              </div>
              <div className="auth-section-label"><span>2</span><strong>Dados da conta</strong></div>
              <label>Nome<input value={form.name} onChange={(event) => update('name', event.target.value)} /></label>
            </>
          )}

          {!resetMode && <label>Email<input type="email" autoComplete="email" value={form.email} onChange={(event) => update('email', event.target.value)} /></label>}
          {!resetMode && <label>Senha<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(event) => update('password', event.target.value)} /></label>}
          {mode === 'login' && !resetMode && twoFactorRequired && <label>Código do autenticador<input inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={form.twoFactorCode} onChange={(event) => update('twoFactorCode', event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" /></label>}
          {resetMode && <><label>Token de recuperação<input autoComplete="one-time-code" value={form.resetToken} onChange={(event) => update('resetToken', event.target.value)} /></label><label>Nova senha<input type="password" autoComplete="new-password" value={form.newPassword} onChange={(event) => update('newPassword', event.target.value)} /></label><button type="button" className="auth-inline-link" onClick={() => { setResetMode(false); update('resetToken', ''); window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`); }}>Voltar para entrar</button></>}
          {mode === 'register' && <p className="hint">Use pelo menos 8 caracteres com maiúscula, minúscula e número.</p>}

          {mode === 'register' && (
            <>
              <div className="auth-section-label"><span>3</span><strong>Contato e localização</strong></div>
              <div className="form-grid">
                <label>Telefone<input value={form.phone} onChange={(event) => update('phone', event.target.value)} /></label>
                <label>UF<input maxLength="2" value={form.state} onChange={(event) => update('state', event.target.value.toUpperCase())} /></label>
              </div>
              <label>Cidade<input value={form.city} onChange={(event) => update('city', event.target.value)} /></label>
              {role === 'CLIENTE' ? (
                <label>Endereço<input value={form.address} onChange={(event) => update('address', event.target.value)} /></label>
              ) : (
                <><label>CPF/CNPJ<input value={form.document} onChange={(event) => update('document', event.target.value)} /></label><label>Apresentação<textarea value={form.bio} onChange={(event) => update('bio', event.target.value)} /></label></>
              )}
            </>
          )}

          {mode === 'register' && (
            <div className="auth-legal-consent">
              <label>
                <input
                  type="checkbox"
                  checked={form.acceptedLegalTerms}
                  onChange={(event) => update('acceptedLegalTerms', event.target.checked)}
                  required
                />
                <span>Li e aceito os Termos de Uso e a Política de Privacidade.</span>
              </label>
              <div>
                <button type="button" onClick={() => showLegal('terms')}>Ler Termos de Uso</button>
                <span> · </span>
                <button type="button" onClick={() => showLegal('privacy')}>Ler Política de Privacidade</button>
              </div>
            </div>
          )}

          {mode === 'login' && !resetMode && (
            <details className="password-reset-box">
              <summary>Esqueci minha senha</summary>
              <p className="hint">Informe seu email acima. Se a conta estiver cadastrada, enviaremos um link para criar uma nova senha.</p>
              {resetInstructionsSent && <p className="reset-success" role="status">Se o email estiver cadastrado, as instruções foram enviadas.</p>}
              <button type="button" onClick={requestPasswordReset} disabled={loading || !form.email.trim()}>Enviar instruções</button>
            </details>
          )}

          {error && <div className="error">{error}</div>}
          <button className="primary" type="submit" disabled={loading}>{loading ? 'Enviando...' : resetMode ? 'Redefinir senha' : mode === 'login' ? 'Entrar no sistema' : 'Criar cadastro'}</button>

          {mode === 'login' && !resetMode && demoAccessEnabled && (
            <div className="demo-block">
              <span>Acesso rápido para demonstração</span>
              <div className="demo-row">
                <button type="button" onClick={() => useDemo(demoAccounts.client.email, demoAccounts.client.password)}>Cliente</button>
                <button type="button" onClick={() => useDemo(demoAccounts.provider.email, demoAccounts.provider.password)}>Prestador</button>
                <button type="button" onClick={() => useDemo(demoAccounts.admin.email, demoAccounts.admin.password)}>Admin</button>
              </div>
            </div>
          )}
          <div className="auth-privacy">
            <ShieldCheck size={15} />
            <span>Seus dados são tratados conforme nossa <button type="button" onClick={() => showLegal('privacy')}>Política de Privacidade</button>.</span>
          </div>
        </form>
      </section>

      <LegalDocument type={legalType} onBack={leaveLegal} onNavigate={showLegal} />
      </main>

      <PublicFooter onHome={() => showLanding()} onSection={showLanding} onAccess={showAccess} onLegal={showLegal} />
    </div>
  );
}
