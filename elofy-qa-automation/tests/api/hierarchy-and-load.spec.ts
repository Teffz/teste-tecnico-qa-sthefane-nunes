import { test, expect } from '@playwright/test';
import {
  SEED,
  createTeam,
  updateTeam,
  deleteTeam,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  createCycle,
  startCycle,
  getEvaluations,
  isoOffset,
} from '../support/api';
import type { ApiError, CreateCycleResponse, Evaluation, StartCycleResponse } from '../support/types';

/**
 * BÔNUS — Cobertura adicional:
 * 1) Regressão da hierarquia de times e da cadeia de gestão.
 * 2) Geração de massa (carga simples) e verificação de escala.
 *
 * Estes testes criam seus próprios recursos; não dependem de ordem.
 */

test.describe('Regressão — hierarquia de times', () => {
  test('CT-H01: excluir time em uso retorna 409 team_in_use', async ({ request }) => {
    // Time raiz (Tecnologia) tem filhos -> não pode ser excluído.
    const resp = await deleteTeam(request, SEED.teams.tecnologia);
    expect(resp.status()).toBe(409);
    expect(((await resp.json()) as ApiError).error).toBe('team_in_use');
  });

  test('CT-H02: tornar um time ancestral de si mesmo retorna 422 team_hierarchy_cycle', async ({ request }) => {
    // Tentar definir o pai de Tecnologia como Back-end (que é descendente dela).
    const resp = await updateTeam(request, SEED.teams.tecnologia, {
      parent_team_id: SEED.teams.backend,
    });
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('team_hierarchy_cycle');
  });

  test('CT-H03: criar subtime com pai válido funciona', async ({ request }) => {
    const resp = await createTeam(request, { name: `sub-${Date.now()}`, parent_team_id: SEED.teams.tecnologia });
    expect(resp.status()).toBe(201);
    const team = await resp.json();
    expect(team.parent_team_id).toBe(SEED.teams.tecnologia);
  });
});

test.describe('Regressão — cadeia de gestão', () => {
  test('CT-H04: colaborador como gestor de si mesmo retorna 422 manager_cycle', async ({ request }) => {
    const resp = await updateEmployee(request, SEED.employees.bruno, { manager_id: SEED.employees.bruno });
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('manager_cycle');
  });

  test('CT-H05: ciclo de gestão (A gere B e B gere A) retorna 422 manager_cycle', async ({ request }) => {
    // Bruno tem gestora Ana. Tornar Ana subordinada de Bruno fecharia um ciclo.
    const resp = await updateEmployee(request, SEED.employees.ana, { manager_id: SEED.employees.bruno });
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('manager_cycle');
  });

  test('CT-H06: excluir colaborador com subordinados retorna 409 employee_in_use', async ({ request }) => {
    // Ana é gestora de Bruno e Carlos.
    const resp = await deleteEmployee(request, SEED.employees.ana);
    expect(resp.status()).toBe(409);
    expect(((await resp.json()) as ApiError).error).toBe('employee_in_use');
  });
});

test.describe('Massa de dados / carga simples', () => {
  test('CT-LOAD-01: time com N colaboradores gera N×N avaliações (self + pares)', async ({ request }) => {
    const N = 8;
    // Cria um time isolado e N colaboradores sem gestor nesse time.
    const team = await (await createTeam(request, { name: `carga-${Date.now()}` })).json();
    for (let i = 0; i < N; i++) {
      const r = await createEmployee(request, { name: `Colab ${i}-${Date.now()}`, team_id: team.id });
      expect(r.status()).toBe(201);
    }

    const created = (await (
      await createCycle(request, {
        name: `carga-cycle-${Date.now()}`,
        start_date: isoOffset(-1),
        end_date: isoOffset(30),
        team_ids: [team.id],
        competencies: [{ competency_id: SEED.competencies.comunicacao }],
      })
    ).json()) as CreateCycleResponse;

    const t0 = Date.now();
    const startResp = await startCycle(request, created.id);
    const elapsed = Date.now() - t0;
    expect(startResp.status()).toBe(200);

    // Sem gestores: cada um recebe 1 self + (N-1) pares = N avaliações. Total = N*N.
    const body = (await startResp.json()) as StartCycleResponse;
    expect(body.evaluations_generated).toBe(N * N);

    // Carga simples: a geração deve responder em tempo razoável.
    expect(elapsed).toBeLessThan(5000);

    // Consistência: a listagem deve trazer a mesma quantidade.
    const evals = (await (await getEvaluations(request, { cycle_id: created.id })).json()) as Evaluation[];
    expect(evals).toHaveLength(N * N);
  });

  test('CT-LOAD-02: colaborador de time fora do ciclo NÃO recebe avaliações', async ({ request }) => {
    // Cria dois times; só um participa do ciclo.
    const teamIn = await (await createTeam(request, { name: `in-${Date.now()}` })).json();
    const teamOut = await (await createTeam(request, { name: `out-${Date.now()}` })).json();
    const inEmp = await (await createEmployee(request, { name: `In-${Date.now()}`, team_id: teamIn.id })).json();
    const outEmp = await (await createEmployee(request, { name: `Out-${Date.now()}`, team_id: teamOut.id })).json();

    const created = (await (
      await createCycle(request, {
        name: `escopo-${Date.now()}`,
        start_date: isoOffset(-1),
        end_date: isoOffset(30),
        team_ids: [teamIn.id], // só o teamIn participa
        competencies: [{ competency_id: SEED.competencies.comunicacao }],
      })
    ).json()) as CreateCycleResponse;
    expect((await startCycle(request, created.id)).status()).toBe(200);

    const evals = (await (await getEvaluations(request, { cycle_id: created.id })).json()) as Evaluation[];
    const idsAvaliados = new Set(evals.map((e) => e.evaluated_id));
    expect(idsAvaliados.has(inEmp.id)).toBe(true);
    expect(idsAvaliados.has(outEmp.id)).toBe(false);
  });
});
