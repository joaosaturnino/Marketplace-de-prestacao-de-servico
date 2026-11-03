import { createHash } from 'node:crypto';
import path from 'node:path';

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function isPathInside(parent, candidate) {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

export function inspectDumpText(value) {
  const text = String(value || '');
  if (/mysqldump:\s*(got error|error)/i.test(text)) return { valid: false, reason: 'O arquivo contém uma mensagem de erro do mysqldump.' };
  if (!/(CREATE TABLE|INSERT INTO|LOCK TABLES|DROP TABLE)/i.test(text)) return { valid: false, reason: 'O arquivo não contém estruturas ou dados reconhecíveis do MySQL.' };
  return { valid: true, reason: '' };
}

export function validateManifest(manifest, { bytes, checksum }) {
  if (manifest?.version !== 1) return 'Versão do manifesto não suportada.';
  if (!manifest.database || !manifest.createdAt) return 'Manifesto incompleto.';
  if (Number(manifest.bytes) !== Number(bytes)) return 'O tamanho do backup não corresponde ao manifesto.';
  if (String(manifest.sha256 || '').toLowerCase() !== String(checksum || '').toLowerCase()) return 'O checksum SHA-256 do backup não corresponde ao manifesto.';
  return '';
}
