import { defineConfig, devices } from '@playwright/test';
import os from 'os';
import path from 'path';

const FRONT_URL   = 'http://localhost:5173';
const BACKEND_DIR = '../Backend';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  globalSetup: './e2e/global-setup.js',
  use: {
    baseURL: FRONT_URL,
    storageState: './e2e/.auth/admin.json',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      command: 'node scripts/e2e-seed.js && npm run start',
      cwd: BACKEND_DIR,
      url: 'http://localhost:3000/api',
      reuseExistingServer: !process.env.CI,
      // Correos y campañas: se arman pero NO se mandan, y sin esperas largas entre uno y otro.
      // La sesión de WhatsApp va a una carpeta aparte y vacía: las pruebas nunca usan un número real.
      env: {
        MAIL_TRANSPORT: 'json', MAIL_SEND_INTERVAL_MS: '20', WHATSAPP_CAMPANA_MODO: 'simulado',
        WHATSAPP_SESSION_PATH: path.join(os.tmpdir(), 'sofi-e2e-wa'), MAIL_PUBLIC_API_URL: 'http://localhost:3000/api',
      },
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: 'npm run dev',
      cwd: '.',
      url: FRONT_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
