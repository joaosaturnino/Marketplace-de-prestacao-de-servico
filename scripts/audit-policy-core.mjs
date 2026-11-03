const severityRank = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };

export function advisorySources(report, packageName, seen = new Set()) {
  if (seen.has(packageName)) return new Set();
  seen.add(packageName);
  const vulnerability = report?.vulnerabilities?.[packageName];
  if (!vulnerability) return new Set();
  const sources = new Set();
  for (const item of vulnerability.via || []) {
    if (typeof item === 'object' && item?.source) sources.add(Number(item.source));
    if (typeof item === 'string') {
      for (const source of advisorySources(report, item, seen)) sources.add(source);
    }
  }
  return sources;
}

export function evaluateAuditPolicy(report, exceptions, now = new Date()) {
  if (!report || typeof report !== 'object' || !report.vulnerabilities) {
    return [{ package: 'audit', severity: 'critical', reason: 'Resposta de auditoria inválida ou indisponível.' }];
  }

  const failures = [];
  for (const [packageName, vulnerability] of Object.entries(report.vulnerabilities)) {
    const severity = String(vulnerability.severity || 'critical').toLowerCase();
    if ((severityRank[severity] ?? 4) < severityRank.high) continue;
    if (severity === 'critical') {
      failures.push({ package: packageName, severity, reason: 'Vulnerabilidades críticas nunca são permitidas.' });
      continue;
    }

    const sources = [...advisorySources(report, packageName)];
    if (!sources.length) {
      failures.push({ package: packageName, severity, reason: 'Vulnerabilidade alta sem advisory rastreável.' });
      continue;
    }

    for (const source of sources) {
      const exception = exceptions[source];
      if (!exception) {
        failures.push({ package: packageName, severity, source, reason: 'Advisory alto não aprovado.' });
        continue;
      }
      const expiresAt = new Date(`${exception.expires}T23:59:59.999Z`);
      if (Number.isNaN(expiresAt.getTime()) || now.getTime() > expiresAt.getTime()) {
        failures.push({ package: packageName, severity, source, reason: `Exceção expirada em ${exception.expires}.` });
      }
    }
  }
  return failures;
}
