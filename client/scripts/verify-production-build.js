import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const buildDirectory = path.resolve(scriptDirectory, '..', 'build');
const forbiddenValues = [
  'cliente@servicos.local',
  'prestador@servicos.local',
  'admin@servicos.local',
  'cliente123',
  'prestador123',
  'admin123'
];

async function listFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(target) : [target];
  }));
  return nested.flat();
}

for (const file of await listFiles(buildDirectory)) {
  if (!/\.(?:html|js|css|json)$/i.test(file)) continue;
  const content = await fs.readFile(file, 'utf8');
  const leakedValue = forbiddenValues.find((value) => content.includes(value));
  if (leakedValue) {
    throw new Error(`O build de produção contém uma credencial demonstrativa em ${path.relative(buildDirectory, file)}.`);
  }
}

console.log('Build web verificado: nenhuma credencial demonstrativa foi incorporada.');
