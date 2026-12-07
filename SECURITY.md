# Segurança do É pra já

## Versões cobertas

A versão mantida é a presente na branch principal. Correções de segurança devem ser aplicadas nessa versão e validadas em API, web e mobile.

## Como reportar

Não publique credenciais, tokens, dados pessoais ou detalhes exploráveis em issues públicas. Envie o relato ao canal privado definido pela empresa, informando:

- componente e versão afetados;
- impacto observado;
- passos mínimos para reprodução;
- evidências sem dados pessoais reais;
- sugestão de mitigação, quando houver.

## Controles obrigatórios de publicação

- executar `npm ci` e `npm run verify`;
- executar `npx expo-doctor` dentro de `mobile/`;
- auditar API e web com nível `high`;
- bloquear vulnerabilidades críticas e qualquer advisory alto não aprovado no toolchain mobile;
- usar `JWT_SECRET` e `METRICS_TOKEN` aleatórios com no mínimo 32 bytes;
- manter apenas URLs HTTPS na configuração de produção;
- exigir TLS e verificação de certificado na conexão MySQL de produção;
- deixar os atalhos demonstrativos desativados;
- não versionar `.env`, backups, dumps ou chaves privadas;
- aplicar migrações antes de liberar tráfego para uma nova versão.

O pipeline de integração contínua executa esses controles automaticamente. Alertas do toolchain mobile devem ser reavaliados a cada atualização do Expo; ferramentas de build não devem ser instaladas nos servidores que executam somente a API.

## Resposta a incidentes

1. Revogar sessões e credenciais potencialmente expostas.
2. Preservar logs e eventos de auditoria sem alterar as evidências.
3. Isolar a integração ou funcionalidade afetada.
4. Corrigir, adicionar teste de regressão e executar a validação completa.
5. Rotacionar segredos, revisar acessos e registrar a linha do tempo do incidente.
## Segurança de dependências

Execute `npm run audit:security` para auditar API, web e mobile. Vulnerabilidades altas ou críticas bloqueiam o processo, exceto advisories explicitamente documentados e com prazo de expiração em `scripts/audit-mobile-policy.mjs`.

Os advisories `1243066` (Zod) e `1243505` (deepmerge) são transitivos do CLI/configuração do Expo e não são incorporados ao bundle do aplicativo. Em 28/10/2026, até o Expo 58 ainda depende das versões afetadas, enquanto a correção automática proposta pelo npm exige downgrade incompatível para o Expo 51. As exceções expiram em 31/01/2027 e devem ser removidas assim que houver uma versão compatível corrigida.

