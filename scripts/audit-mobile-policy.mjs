import { execFileSync } from 'node:child_process';
import { evaluateAuditPolicy } from './audit-policy-core.mjs';

const exceptions = {
  1243066: {
    expires: '2027-01-31',
    reason: 'Zod é usado pelo CLI do Expo durante desenvolvimento/build e não integra o bundle do aplicativo.'
  },
  1243505: {
    expires: '2027-01-31',
    reason: 'Deepmerge é transitivo do @expo/config; não há versão corrigida compatível publicada.'
  }
};

function runAudit() {
  const npmCli = process.env.npm_execpath;
  if (!npmCli) throw new Error('npm_execpath não foi informado pelo npm.');
  try {
    return execFileSync(process.execPath, [npmCli, 'audit', '--workspace', 'mobile', '--omit=dev', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    if (error.stdout) return String(error.stdout);
    throw error;
  }
}

let report;
try {
  report = JSON.parse(runAudit());
} catch (error) {
  console.error(`Auditoria mobile indisponível: ${error.message}`);
  process.exit(1);
}

const failures = evaluateAuditPolicy(report, exceptions);
const summary = report.metadata?.vulnerabilities || {};
console.log(`Auditoria mobile: ${summary.critical || 0} crítica(s), ${summary.high || 0} alta(s), ${summary.moderate || 0} moderada(s), ${summary.low || 0} baixa(s).`);

if (failures.length) {
  for (const failure of failures) console.error(`${failure.package}: ${failure.reason}${failure.source ? ` Advisory ${failure.source}.` : ''}`);
  process.exit(1);
}

for (const [source, exception] of Object.entries(exceptions)) {
  console.log(`Exceção temporária ${source} até ${exception.expires}: ${exception.reason}`);
}
