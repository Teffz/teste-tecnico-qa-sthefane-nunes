import { test as base, expect } from '@playwright/test';
import { SEED, createCycle, startCycle, getEvaluations, isoOffset, ALL_COMPETENCIES } from './api';
import type { CreateCycleResponse, Evaluation, StartCycleResponse } from './types';

export interface FreshCycle {
  cycleId: number;
  evaluations: Evaluation[];
  /** evaluations_generated reportado pelo endpoint de start. */
  generated: number;
}

/**
 * Provisiona um ciclo dedicado e já iniciado, com período aberto (hoje dentro
 * do intervalo). Cada teste recebe o SEU ciclo -> independência total de ordem,
 * re-execução sem reiniciar o servidor e segurança em paralelo.
 * O ciclo do seed (id=1) fica intocado para o E2E.
 */
export const test = base.extend<{ freshCycle: FreshCycle }>({
  freshCycle: async ({ request }, use) => {
    const createResp = await createCycle(request, {
      name: `ciclo-teste-${Date.now()}`,
      start_date: isoOffset(-1),
      end_date: isoOffset(30),
      team_ids: [SEED.teams.backend, SEED.teams.frontend],
      competencies: ALL_COMPETENCIES,
      use_weights: false,
    });
    expect(createResp.status(), 'criação do ciclo de teste deve ter sucesso (201)').toBe(201);
    const created = (await createResp.json()) as CreateCycleResponse;

    const startResp = await startCycle(request, created.id);
    expect(startResp.status(), 'início do ciclo de teste deve retornar 200').toBe(200);
    const start = (await startResp.json()) as StartCycleResponse;

    const evals = (await (await getEvaluations(request, { cycle_id: created.id })).json()) as Evaluation[];

    await use({ cycleId: created.id, evaluations: evals, generated: start.evaluations_generated });
  },
});

export { expect };
