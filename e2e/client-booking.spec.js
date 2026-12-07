import { expect, test } from '@playwright/test';

const user = {
  id: 41,
  name: 'Cliente de teste',
  email: 'cliente@teste.local',
  role: 'CLIENTE',
  status: 'ATIVO'
};

const services = [
  {
    id: 501,
    title: 'Limpeza residencial',
    description: 'Limpeza completa para residências.',
    price: 150,
    duration_minutes: 120,
    category_name: 'Limpeza',
    provider_name: 'Ana Lima',
    city: 'Recife',
    state: 'PE',
    rating: 4.8,
    is_verified: true
  },
  {
    id: 502,
    title: 'Manutenção de ar-condicionado',
    description: 'Revisão e manutenção preventiva.',
    price: 220,
    duration_minutes: 90,
    category_name: 'Manutenção',
    provider_name: 'João Alves',
    city: 'Maceió',
    state: 'AL',
    rating: 4.5,
    is_verified: false
  }
];

test('cliente filtra serviços e conclui uma solicitação no mobile', async ({ page }) => {
  let booking = null;
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Idempotency-Key, X-Request-Id',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('http://127.0.0.1:3333/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (path === '/live-updates') return route.abort();
    if (path === '/security/me') return route.fulfill({ json: { user }, headers: corsHeaders });
    if (path === '/notifications' || path === '/requests/mine') return route.fulfill({ json: [], headers: corsHeaders });
    if (path === '/categories') return route.fulfill({ json: [{ id: 1, name: 'Limpeza' }, { id: 2, name: 'Manutenção' }], headers: corsHeaders });
    if (path === '/services') return route.fulfill({ json: services, headers: corsHeaders });
    if (path === '/requests' && request.method() === 'POST') {
      booking = {
        body: request.postDataJSON(),
        idempotencyKey: request.headers()['idempotency-key']
      };
      return route.fulfill({
        json: { id: 9001, message: 'Solicitação enviada ao prestador.', payment: { method: 'PIX', amount: 0 } },
        headers: corsHeaders
      });
    }
    return route.fulfill({ json: [], headers: corsHeaders });
  });
  await page.addInitScript((savedUser) => {
    sessionStorage.setItem('token', 'playwright-session-token');
    sessionStorage.setItem('user', JSON.stringify(savedUser));
    localStorage.setItem('activeView:CLIENTE', 'services');
  }, user);

  await page.goto('/');
  await expect(page.locator('.app-footer')).toBeVisible();
  await expect(page.locator('.app-footer')).toContainText('Serviços, agenda e financeiro em um só lugar');
  await expect(page.locator('.app-footer-status')).toContainText('Protegido');
  const footerBox = await page.locator('.app-footer').boundingBox();
  expect(footerBox?.height).toBeLessThan(160);
  const cityFilter = page.getByLabel('Filtrar por cidade ou estado');
  await expect(cityFilter).toBeVisible();
  await cityFilter.fill('Recife');
  await expect(page.getByText('Limpeza residencial', { exact: true })).toBeVisible();
  await expect(page.getByText('Manutenção de ar-condicionado', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Solicitar', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Solicitar Limpeza residencial' })).toBeVisible();
  await page.getByLabel('Endereço').fill('Rua de teste, 100');
  await page.getByRole('button', { name: 'Confirmar solicitação' }).click();

  await expect.poll(() => booking).toMatchObject({
    body: { serviceId: 501, address: 'Rua de teste, 100' }
  });
  expect(booking.idempotencyKey).toMatch(/^[A-Za-z0-9._:-]{8,80}$/);
  await expect(page.getByText('Solicitação enviada ao prestador.')).toBeVisible();
});

test('atualiza o painel quando recebe um evento de alteração', async ({ page }) => {
  let serviceLoads = 0;
  let liveConnections = 0;
  let releaseLiveEvent;
  const liveEventReady = new Promise((resolve) => { releaseLiveEvent = resolve; });
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Idempotency-Key, X-Request-Id',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };
  await page.route('http://127.0.0.1:3333/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (path === '/live-updates') {
      liveConnections += 1;
      if (liveConnections > 1) return route.abort();
      await liveEventReady;
      return route.fulfill({
        status: 200,
        contentType: 'text/event-stream',
        headers: corsHeaders,
        body: 'event: changed\ndata: {}\n\n'
      });
    }
    if (path === '/security/me') return route.fulfill({ json: { user }, headers: corsHeaders });
    if (path === '/notifications' || path === '/requests/mine') return route.fulfill({ json: [], headers: corsHeaders });
    if (path === '/categories') return route.fulfill({ json: [], headers: corsHeaders });
    if (path === '/services') {
      serviceLoads += 1;
      return route.fulfill({ json: services, headers: corsHeaders });
    }
    return route.fulfill({ json: [], headers: corsHeaders });
  });
  await page.addInitScript((savedUser) => {
    sessionStorage.setItem('token', 'playwright-session-token');
    sessionStorage.setItem('user', JSON.stringify(savedUser));
    localStorage.setItem('activeView:CLIENTE', 'services');
  }, user);

  await page.goto('/');
  await expect(page.getByLabel('Filtrar por cidade ou estado')).toBeVisible();
  await expect.poll(() => serviceLoads).toBeGreaterThan(0);
  const loadsBeforeEvent = serviceLoads;
  releaseLiveEvent();
  await expect.poll(() => serviceLoads).toBeGreaterThan(loadsBeforeEvent);
});

test('mantém textos longos dentro dos cartões em telas estreitas', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');

  const layout = await page.evaluate(() => {
    const metrics = document.createElement('section');
    metrics.className = 'metrics';
    metrics.innerHTML = `
      <article class="metric">
        <span class="metric-icon"></span>
        <span>Solicitações aguardando confirmação do prestador</span>
        <strong>R$ 123456789012345678901234567890</strong>
        <small class="metric-detail">Valor total acumulado para conferência da operação</small>
      </article>
      <article class="metric">
        <span class="metric-icon"></span>
        <span>Pagamentos pendentes</span>
        <strong>12</strong>
        <small class="metric-detail">Aguardando confirmação</small>
      </article>
    `;
    const services = document.createElement('section');
    services.className = 'grid cards';
    services.innerHTML = `
      <article class="card">
        <h3>SUPERCALIFRAGILISTICEXPIALIDOCIOUSSUPERCALIFRAGILISTICEXPIALIDOCIOUS</h3>
        <p>Descrição longa para confirmar que as palavras permanecem dentro dos limites do cartão em telas pequenas.</p>
      </article>
    `;
    document.querySelector('.content, #root').append(metrics, services);

    const card = services.querySelector('.card');
    return {
      metricColumns: getComputedStyle(metrics).gridTemplateColumns.split(/\\s+/).length,
      serviceCardFits: card.scrollWidth <= card.clientWidth
    };
  });

  expect(layout.metricColumns).toBe(1);
  expect(layout.serviceCardFits).toBe(true);
});

test('exibe as informações do desenvolvedor após cinco cliques na marca', async ({ page }) => {
  await page.route('http://127.0.0.1:3333/api/**', (route) => route.fulfill({ json: [] }));
  await page.goto('/');

  const brand = page.locator('.public-header .brand-mark');
  await expect(brand).toBeVisible();
  for (let tap = 0; tap < 5; tap += 1) await brand.click();

  await expect(page.getByRole('dialog', { name: 'Conheça o desenvolvedor' })).toBeVisible();
  await expect(page.getByText('João Henrique')).toBeVisible();
  await expect(page.getByText('Técnico em Redes de Computadores')).toBeVisible();
});

test('divide tabelas extensas em páginas e mantém a busca sobre todos os registros', async ({ page }) => {
  const adminUser = {
    id: 7,
    name: 'Admin de teste',
    email: 'admin@teste.local',
    role: 'ADMIN',
    status: 'ATIVO'
  };
  const requests = Array.from({ length: 23 }, (_, index) => ({
    id: index + 1,
    service_title: `Serviço ${String(index + 1).padStart(2, '0')}`,
    client_name: `Cliente ${index + 1}`,
    provider_name: `Prestador ${index + 1}`,
    status: 'SOLICITADO',
    payment_status: 'PENDENTE',
    total_amount: 100
  }));
  const overview = {
    users: { clients: 0, providers: 0 },
    requests: { gross_volume: 0, promotional_discounts: 0, platform_revenue: 0 },
    quality: { average_rating: 0 },
    payments: { pending: 0 }
  };
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Idempotency-Key, X-Request-Id',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };

  await page.route('http://127.0.0.1:3333/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (path === '/live-updates') return route.abort();
    if (path === '/security/me') return route.fulfill({ json: { user: adminUser }, headers: corsHeaders });
    if (path === '/notifications') return route.fulfill({ json: [], headers: corsHeaders });
    if (path === '/admin/overview') return route.fulfill({ json: overview, headers: corsHeaders });
    if (path === '/admin/requests') return route.fulfill({ json: requests, headers: corsHeaders });
    return route.fulfill({ json: [], headers: corsHeaders });
  });
  await page.addInitScript((savedUser) => {
    sessionStorage.setItem('token', 'playwright-admin-token');
    sessionStorage.setItem('user', JSON.stringify(savedUser));
    localStorage.setItem('activeView:ADMIN', 'operations');
  }, adminUser);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Solicitações da plataforma' })).toBeVisible();
  await expect(page.getByText('Serviço 01', { exact: true })).toBeVisible();
  await expect(page.getByText('Serviço 11', { exact: true })).toHaveCount(0);
  const pagination = page.getByRole('navigation', { name: 'Paginação da tabela' });
  await expect(pagination).toContainText('Registros 1–10 de 23');
  await pagination.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByText('Serviço 11', { exact: true })).toBeVisible();
  await expect(page.getByText('Serviço 01', { exact: true })).toHaveCount(0);
  await page.getByLabel('Buscar na tabela').fill('Serviço 23');
  await expect(page.getByText('Serviço 23', { exact: true })).toBeVisible();
  await expect(pagination).toHaveCount(0);
});

test('divide listas de prestadores em páginas e filtra todos os resultados', async ({ page }) => {
  const providers = Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    name: `Prestador ${String(index + 1).padStart(2, '0')}`,
    bio: `Especialista ${index + 1}`,
    city: 'Recife',
    state: 'PE',
    rating: 5,
    reviews_count: 0,
    services_count: 0,
    categories: 'Serviços gerais',
    starting_price: 100,
    is_verified: true
  }));
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Idempotency-Key, X-Request-Id',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };

  await page.route('http://127.0.0.1:3333/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api', '');
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (path === '/live-updates') return route.abort();
    if (path === '/security/me') return route.fulfill({ json: { user }, headers: corsHeaders });
    if (path === '/notifications') return route.fulfill({ json: [], headers: corsHeaders });
    if (path === '/providers') return route.fulfill({ json: providers, headers: corsHeaders });
    if (path === '/providers/favorites/mine') return route.fulfill({ json: [], headers: corsHeaders });
    return route.fulfill({ json: [], headers: corsHeaders });
  });
  await page.addInitScript((savedUser) => {
    sessionStorage.setItem('token', 'playwright-session-token');
    sessionStorage.setItem('user', JSON.stringify(savedUser));
    localStorage.setItem('activeView:CLIENTE', 'providers');
  }, user);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Encontre seu prestador' })).toBeVisible();
  await expect(page.getByText('Prestador 01', { exact: true })).toBeVisible();
  await expect(page.getByText('Prestador 09', { exact: true })).toHaveCount(0);
  const pagination = page.getByRole('navigation', { name: 'Paginação dos profissionais' });
  await expect(pagination).toContainText('Itens 1–8 de 10');
  await pagination.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByText('Prestador 09', { exact: true })).toBeVisible();
  await expect(page.getByText('Prestador 01', { exact: true })).toHaveCount(0);
  await page.getByLabel('Buscar prestador').fill('Prestador 10');
  await expect(page.getByText('Prestador 10', { exact: true })).toBeVisible();
  await expect(pagination).toHaveCount(0);
});
