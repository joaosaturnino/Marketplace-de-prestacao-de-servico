import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const vitePath = join(root, 'node_modules', 'vite', 'bin', 'vite.js');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: 'retain-on-failure'
  },
  projects: [{
    name: 'chromium',
    use: { ...devices['Desktop Chrome'] }
  }],
  webServer: {
    command: `"${process.execPath}" "${vitePath}" --configLoader native --host 127.0.0.1 --port 4174`,
    cwd: join(root, 'client'),
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { VITE_API_URL: 'http://127.0.0.1:3333/api' }
  }
});
