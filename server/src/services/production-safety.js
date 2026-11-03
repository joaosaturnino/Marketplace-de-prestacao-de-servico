import { config } from '../config.js';
import { query } from '../db.js';

export function assertProductionDatabaseSummary({ activeDemoAccounts, activeAdmins }) {
  if (Number(activeDemoAccounts) > 0) {
    throw new Error('Produção bloqueada: existem contas demonstrativas ativas com credenciais conhecidas.');
  }
  if (Number(activeAdmins) < 1) {
    throw new Error('Produção bloqueada: não existe administrador ativo.');
  }
}

export async function validateProductionDatabaseSafety() {
  if (!config.isProduction) return;

  const [summary] = await query(
    `SELECT
      SUM(email IN ('admin@servicos.local', 'cliente@servicos.local', 'prestador@servicos.local') AND status = 'ATIVO') AS active_demo_accounts,
      SUM(role = 'ADMIN' AND status = 'ATIVO') AS active_admins
    FROM users`
  );

  assertProductionDatabaseSummary({
    activeDemoAccounts: summary?.active_demo_accounts || 0,
    activeAdmins: summary?.active_admins || 0
  });
}
