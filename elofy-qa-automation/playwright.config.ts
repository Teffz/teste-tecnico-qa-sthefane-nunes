import { defineConfig } from '@playwright/test';

/**
 * Config única para API e E2E.
 *
 * Decisões:
 * - `webServer`: sobe a app LIMPA antes da suíte (resolve o estado do banco em
 *   memória de forma automática). Em CI nunca reaproveita servidor existente.
 * - `fullyParallel: true`: os testes de API são independentes (cada um cria o
 *   próprio ciclo via fixture), então podem rodar em paralelo com segurança.
 * - `retries` só em CI: absorve instabilidade de rede sem mascarar bug local.
 * - `trace`/`screenshot` em falha: facilita o debug no relatório.
 */
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
    ['junit', { outputFile: 'results.xml' }],
  ],
  use: {
    baseURL: 'http://localhost:3001',
    extraHTTPHeaders: { 'Content-Type': 'application/json' },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // Sobe API (3001) + interface (5173) com o comando único do projeto.
  // AJUSTE `command`/`cwd` ao caminho real da aplicação no seu repositório.
  webServer: {
    command: 'npm run dev',
    cwd: '..', // a pasta qa-automation fica DENTRO do projeto da aplicação
    url: 'http://localhost:3001/api/health', // rota real de health da API
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'api',
      testMatch: /api\/.*\.spec\.ts$/,
    },
    {
      name: 'e2e',
      testMatch: /e2e\/.*\.spec\.ts$/,
      use: { baseURL: 'http://localhost:5173' },
      // Roda DEPOIS dos testes de API, para não disputar o banco em memória
      // (a app é única; rodar em paralelo polui a lista da tela de respostas).
      dependencies: ['api'],
    },
  ],
});
