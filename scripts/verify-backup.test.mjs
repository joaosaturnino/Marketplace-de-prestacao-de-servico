import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { sha256 } from './backup-verification-core.mjs';
import { verifyBackup } from './verify-backup.mjs';

test('verifica backup completo e detecta adulteração', async () => {
  const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), 'praja-backup-'));
  const directory = path.join(temporaryRoot, 'backups');
  const backupFile = path.join(directory, 'teste.sql');
  const content = Buffer.from('-- MySQL dump\nCREATE TABLE users (id INT);\n'.repeat(6));
  await mkdir(directory);
  await writeFile(backupFile, content);
  await writeFile(`${backupFile}.manifest.json`, JSON.stringify({
    version: 1,
    database: 'teste',
    createdAt: '2026-10-28T00:00:00.000Z',
    bytes: content.length,
    sha256: sha256(content)
  }));

  try {
    const result = await verifyBackup(backupFile, directory);
    assert.equal(result.bytes, content.length);
    await writeFile(backupFile, Buffer.concat([content, Buffer.from('-- alterado')]));
    await assert.rejects(() => verifyBackup(backupFile, directory), /tamanho|checksum/);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});
