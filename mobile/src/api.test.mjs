import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('corpos da API móvel são fornecidos como objetos para serialização única', async () => {
  const [appSource, adminUsersSource, adminPlansSource, adminFinanceSource, adminWithdrawalsSource, adminCategoriesSource] = await Promise.all([
    readFile(new URL('../App.js', import.meta.url), 'utf8'),
    readFile(new URL('./features/admin/AdminUsersScreen.js', import.meta.url), 'utf8'),
    readFile(new URL('./features/admin/AdminPlansScreen.js', import.meta.url), 'utf8'),
    readFile(new URL('./features/admin/AdminFinanceScreen.js', import.meta.url), 'utf8'),
    readFile(new URL('./features/admin/AdminWithdrawalsScreen.js', import.meta.url), 'utf8'),
    readFile(new URL('./features/admin/AdminCategoriesScreen.js', import.meta.url), 'utf8')
  ]);
  const source = `${appSource}\n${adminUsersSource}\n${adminPlansSource}\n${adminFinanceSource}\n${adminWithdrawalsSource}\n${adminCategoriesSource}`;

  assert.equal(/body\s*:\s*JSON\.stringify\s*\(/.test(source), false);
  assert.match(source, /body:\s*\{\s*serviceFeeRate:\s*rate\s*\}/);
});
