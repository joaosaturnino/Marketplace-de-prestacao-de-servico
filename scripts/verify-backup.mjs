import { createReadStream } from 'node:fs';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectDumpText, isPathInside, validateManifest } from './backup-verification-core.mjs';

const scriptsDirectory = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(scriptsDirectory, '..');
const backupsDirectory = path.join(workspaceRoot, 'backups');

async function latestBackup(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.filter((entry) => entry.isFile() && entry.name.endsWith('.sql')).map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    return { fullPath, modifiedAt: (await stat(fullPath)).mtimeMs };
  }));
  files.sort((a, b) => b.modifiedAt - a.modifiedAt);
  return files[0]?.fullPath || '';
}

async function hashFile(filePath) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

async function inspectDump(filePath) {
  const stream = createReadStream(filePath, { encoding: 'utf8' });
  let sample = '';
  for await (const chunk of stream) {
    sample += chunk;
    if (sample.length >= 5_000_000) break;
  }
  return inspectDumpText(sample);
}

export async function verifyBackup(backupFile, directory = backupsDirectory) {
  if (!backupFile) throw new Error('Nenhum backup .sql foi encontrado em backups/.');
  if (!isPathInside(directory, backupFile) || path.extname(backupFile).toLowerCase() !== '.sql') {
    throw new Error('O arquivo deve ser um .sql localizado dentro de backups/.');
  }

  await access(backupFile);
  const manifestFile = `${backupFile}.manifest.json`;
  const [backupStat, manifestText, checksum, inspection] = await Promise.all([
    stat(backupFile),
    readFile(manifestFile, 'utf8'),
    hashFile(backupFile),
    inspectDump(backupFile)
  ]);
  if (backupStat.size < 128) throw new Error('O backup é muito pequeno e pode estar truncado.');
  if (!inspection.valid) throw new Error(inspection.reason);
  const manifest = JSON.parse(manifestText);
  const manifestError = validateManifest(manifest, { bytes: backupStat.size, checksum });
  if (manifestError) throw new Error(manifestError);
  return { backupFile, bytes: backupStat.size, checksum, manifest };
}

async function main() {
  const fileArgumentIndex = process.argv.indexOf('--file');
  const requestedFile = fileArgumentIndex >= 0 ? process.argv[fileArgumentIndex + 1] : '';
  try {
    const backupFile = requestedFile ? path.resolve(workspaceRoot, requestedFile) : await latestBackup(backupsDirectory);
    const result = await verifyBackup(backupFile, backupsDirectory);
    console.log(`Backup verificado: ${path.relative(workspaceRoot, result.backupFile)} (${result.bytes} bytes, SHA-256 ${result.checksum}).`);
  } catch (error) {
    console.error(`Backup inválido: ${error.message}`);
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) await main();
