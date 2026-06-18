import { test, expect } from '@playwright/test';
import { createCycle, startCycle, isoOffset, SEED, ALL_COMPETENCIES } from '../support/api';
import type { ApiError, CreateCycleResponse, StartCycleResponse } from '../support/types';

/**
 * POST /cycles/:id/start — contrato e validações.
 * Cada teste cria o próprio ciclo: independentes da ordem e re-executáveis.
 */
test.describe('POST /cycles/:id/start', () => {
  const openPeriod = { start_date: isoOffset(-1), end_date: isoOffset(30) };
  const allTeams = [SEED.teams.backend, SEED.teams.frontend];

  test('CT-START-01: ciclo válido retorna 200, status active e gera avaliações', async ({ request }) => {
    const created = (await (
      await createCycle(request, { name: 'start-ok', ...openPeriod, team_ids: allTeams, competencies: ALL_COMPETENCIES })
    ).json()) as CreateCycleResponse;

    const resp = await startCycle(request, created.id);
    expect(resp.status()).toBe(200);

    const body = (await resp.json()) as StartCycleResponse;
    expect(body.status).toBe('active');
    expect(body.cycle_id).toBe(created.id);
    expect(typeof body.evaluations_generated).toBe('number');
    expect(body.evaluations_generated).toBeGreaterThan(0);
    expect(body.started_at).toMatch(/^\d{4}-\d{2}-\d{2}/);
    // OBS: a contagem ESPERADA (13) é verificada em cycle-generation.spec.ts.
  });

  test('CT-START-02: ciclo já iniciado retorna 409 cycle_already_started', async ({ request }) => {
    const created = (await (
      await createCycle(request, { name: 'start-twice', ...openPeriod, team_ids: allTeams, competencies: ALL_COMPETENCIES })
    ).json()) as CreateCycleResponse;
    expect((await startCycle(request, created.id)).status()).toBe(200);

    const resp = await startCycle(request, created.id);
    expect(resp.status()).toBe(409);
    expect(((await resp.json()) as ApiError).error).toBe('cycle_already_started');
  });

  test('CT-START-03: ciclo inexistente retorna 404 cycle_not_found', async ({ request }) => {
    const resp = await startCycle(request, 999999);
    expect(resp.status()).toBe(404);
    expect(((await resp.json()) as ApiError).error).toBe('cycle_not_found');
  });

  test('CT-START-04: ciclo sem times retorna 422 invalid_cycle_config', async ({ request }) => {
    const created = (await (
      await createCycle(request, { name: 'sem-times', ...openPeriod, team_ids: [], competencies: ALL_COMPETENCIES })
    ).json()) as CreateCycleResponse;
    const resp = await startCycle(request, created.id);
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('invalid_cycle_config');
  });

  test('CT-START-05: ciclo sem competências retorna 422 invalid_cycle_config', async ({ request }) => {
    const created = (await (
      await createCycle(request, { name: 'sem-comp', ...openPeriod, team_ids: allTeams, competencies: [] })
    ).json()) as CreateCycleResponse;
    const resp = await startCycle(request, created.id);
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('invalid_cycle_config');
  });

  test('CT-START-06: pesos somando ≠ 100 retorna 422 invalid_cycle_config', async ({ request }) => {
    const created = (await (
      await createCycle(request, {
        name: 'pesos-errados',
        ...openPeriod,
        team_ids: [SEED.teams.backend],
        use_weights: true,
        competencies: [
          { competency_id: 1, weight: 40 },
          { competency_id: 2, weight: 40 },
          { competency_id: 3, weight: 40 }, // soma 120
        ],
      })
    ).json()) as CreateCycleResponse;
    const resp = await startCycle(request, created.id);
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('invalid_cycle_config');
  });

  test('CT-START-07: pesos somando = 100 inicia corretamente', async ({ request }) => {
    const created = (await (
      await createCycle(request, {
        name: 'pesos-ok',
        ...openPeriod,
        team_ids: [SEED.teams.backend],
        use_weights: true,
        competencies: [
          { competency_id: 1, weight: 40 },
          { competency_id: 2, weight: 35 },
          { competency_id: 3, weight: 25 }, // soma 100
        ],
      })
    ).json()) as CreateCycleResponse;
    const resp = await startCycle(request, created.id);
    expect(resp.status()).toBe(200);
    expect(((await resp.json()) as StartCycleResponse).status).toBe('active');
  });
});
