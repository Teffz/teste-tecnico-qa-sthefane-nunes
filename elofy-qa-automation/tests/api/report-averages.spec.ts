import { test, expect } from '../support/fixtures';
import { SEED, answerEvaluation, getSyntheticReport, getResultsReport, evalOf, scores } from '../support/api';
import type { ResultRow, SyntheticRow } from '../support/types';

/**
 * Relatórios e cálculo de médias — agora asserindo os VALORES, não só status.
 *
 * Endpoints reais:
 * - /reports/evaluations/synthetic -> média por competência (todos os tipos)
 * - /reports/evaluations/results   -> média por tipo (self/manager/team)
 * Ambos retornam um ARRAY de colaboradores; filtramos por evaluated_id.
 */

test.describe('Relatórios e médias', () => {
  test('CT-REL-01: média por competência de Bruno bate com o cálculo manual', async ({ request, freshCycle }) => {
    const { cycleId, evaluations } = freshCycle;
    const self = evalOf(evaluations, SEED.employees.bruno, 'self')!;
    const manager = evalOf(evaluations, SEED.employees.bruno, 'manager')!;
    const peer = evalOf(evaluations, SEED.employees.bruno, 'peer')!;

    // self(4,3,5) + manager(4,3,5) + 1 par(1,1,1) -> 3 avaliações respondidas
    expect((await answerEvaluation(request, self.id, self.evaluator_id, scores(4, 3, 5))).status()).toBe(200);
    expect((await answerEvaluation(request, manager.id, manager.evaluator_id, scores(4, 3, 5))).status()).toBe(200);
    expect((await answerEvaluation(request, peer.id, peer.evaluator_id, scores(1, 1, 1))).status()).toBe(200);

    const rows = (await (await getSyntheticReport(request, cycleId)).json()) as SyntheticRow[];
    const bruno = rows.find((r) => r.evaluated_id === SEED.employees.bruno)!;
    const avg = (cid: number) => bruno.competencies.find((c) => c.competency_id === cid)!.average!;

    expect(avg(SEED.competencies.comunicacao)).toBeCloseTo(3.0, 2);  // (4+4+1)/3
    expect(avg(SEED.competencies.entrega)).toBeCloseTo(2.33, 2);     // (3+3+1)/3
    expect(avg(SEED.competencies.colaboracao)).toBeCloseTo(3.67, 2); // (5+5+1)/3
  });

  test('CT-REL-02: resultado de Ana tem média de self mas NÃO de gestor', async ({ request, freshCycle }) => {
    const self = evalOf(freshCycle.evaluations, SEED.employees.ana, 'self')!;
    expect((await answerEvaluation(request, self.id, self.evaluator_id, scores(5, 5, 5))).status()).toBe(200);

    const rows = (await (await getResultsReport(request, freshCycle.cycleId)).json()) as ResultRow[];
    const ana = rows.find((r) => r.evaluated_id === SEED.employees.ana)!;
    expect(ana.self_average).toBeCloseTo(5.0, 2); // (5+5+5)/3
    expect(ana.manager_average).toBeNull();        // Ana não tem gestor
  });

  test('CT-REL-03: resultado de Eduardo tem médias de self e de gestor', async ({ request, freshCycle }) => {
    const self = evalOf(freshCycle.evaluations, SEED.employees.eduardo, 'self')!;
    const manager = evalOf(freshCycle.evaluations, SEED.employees.eduardo, 'manager')!;
    expect((await answerEvaluation(request, self.id, self.evaluator_id, scores(4, 4, 4))).status()).toBe(200);
    expect((await answerEvaluation(request, manager.id, manager.evaluator_id, scores(2, 2, 2))).status()).toBe(200);

    const rows = (await (await getResultsReport(request, freshCycle.cycleId)).json()) as ResultRow[];
    const eduardo = rows.find((r) => r.evaluated_id === SEED.employees.eduardo)!;
    expect(eduardo.self_average).toBeCloseTo(4.0, 2);
    expect(eduardo.manager_average).toBeCloseTo(2.0, 2); // gestora Diana
  });
});
