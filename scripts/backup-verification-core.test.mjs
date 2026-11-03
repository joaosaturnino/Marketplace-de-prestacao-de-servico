import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectDumpText, isPathInside, sha256, validateManifest } from './backup-verification-core.mjs';

test('reconhece dump MySQL e rejeita saída de erro', () => {
  assert.equal(inspectDumpText('-- MySQL dump\nCREATE TABLE users (id INT);').valid, true);
  assert.match(inspectDumpText('mysqldump: Got error: access denied').reason, /erro/);
  assert.match(inspectDumpText('-- arquivo incompleto').reason, /não contém/);
});

test('valida caminho restrito à pasta de backups', () => {
  assert.equal(isPathInside('/workspace/backups', '/workspace/backups/base.sql'), true);
  assert.equal(isPathInside('/workspace/backups', '/workspace/segredo.sql'), false);
  assert.equal(isPathInside('/workspace/backups', '/workspace/backups'), false);
});

test('confere tamanho e checksum do manifesto', () => {
  const content = Buffer.from('CREATE TABLE test (id INT);');
  const manifest = { version: 1, database: 'teste', createdAt: '2026-10-28T00:00:00.000Z', bytes: content.length, sha256: sha256(content) };
  assert.equal(validateManifest(manifest, { bytes: content.length, checksum: sha256(content) }), '');
  assert.match(validateManifest(manifest, { bytes: content.length + 1, checksum: sha256(content) }), /tamanho/);
  assert.match(validateManifest(manifest, { bytes: content.length, checksum: 'alterado' }), /checksum/);
});
