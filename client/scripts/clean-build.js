import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const clientDirectory = path.resolve(scriptDirectory, '..');
const buildDirectory = path.resolve(clientDirectory, 'build');

if (path.dirname(buildDirectory) !== clientDirectory || path.basename(buildDirectory) !== 'build') {
  throw new Error(`Diretório de build inseguro: ${buildDirectory}`);
}

await fs.rm(buildDirectory, { recursive: true, force: true });
