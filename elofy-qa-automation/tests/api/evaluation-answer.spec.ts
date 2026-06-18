import { test, expect } from '../support/fixtures';
import { SEED, answerEvaluation, evalOf, scores, createCycle, startCycle, getEvaluations } from '../support/api';
import type { AnswerResponse, ApiError, CreateCycleResponse, Evaluation } from '../support/types';

/**
 * POST /evaluations/:id/answer — contrato, validações e bordas.
 * Cada teste usa seu próprio ciclo (freshCycle) e resolve IDs/avaliadores das
 * avaliações reais geradas — sem hardcode e sem depender de ordem.
 *
 * Ordem de validação no backend: 404 -> 403 (avaliador) -> 409 (respondida)
 * -> 410 (período) -> 422 (competências) -> 400 (score).
 */
test.describe('POST /evaluations/:id/answer', () => {
  test('CT-RESP-01: resposta válida retorna 200 e completed', async ({ request, freshCycle }) => {
    const self = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'self')!;
    const resp = await answerEvaluation(request, self.id, self.evaluator_id, scores(4, 3, 5));
    expect(resp.status()).toBe(200);
    const body = (await resp.json()) as AnswerResponse;
    expect(body.status).toBe('completed');
    expect(typeof body.evaluation_id).toBe('number');
  });

  test('CT-RESP-02: reenvio retorna 409 already_answered', async ({ request, freshCycle }) => {
    const self = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'self')!;
    expect((await answerEvaluation(request, self.id, self.evaluator_id, scores(4, 3, 5))).status()).toBe(200);
    const resp = await answerEvaluation(request, self.id, self.evaluator_id, scores(4, 3, 5));
    expect(resp.status()).toBe(409);
    expect(((await resp.json()) as ApiError).error).toBe('already_answered');
  });

  test('CT-RESP-03: score 0 retorna 400 invalid_score', async ({ request, freshCycle }) => {
    const m = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'manager')!;
    const resp = await answerEvaluation(request, m.id, m.evaluator_id, scores(0, 3, 4));
    expect(resp.status()).toBe(400);
    expect(((await resp.json()) as ApiError).error).toBe('invalid_score');
  });

  test('CT-RESP-04: score 6 retorna 400 invalid_score', async ({ request, freshCycle }) => {
    const m = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'manager')!;
    const resp = await answerEvaluation(request, m.id, m.evaluator_id, scores(6, 3, 4));
    expect(resp.status()).toBe(400);
    expect(((await resp.json()) as ApiError).error).toBe('invalid_score');
  });

  test('CT-RESP-05: score 1 (limite mínimo) é aceito', async ({ request, freshCycle }) => {
    const peer = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'peer')!;
    const resp = await answerEvaluation(request, peer.id, peer.evaluator_id, scores(1, 1, 1));
    expect(resp.status()).toBe(200);
    expect(((await resp.json()) as AnswerResponse).status).toBe('completed');
  });

  test('CT-RESP-06: score 5 (limite máximo) é aceito', async ({ request, freshCycle }) => {
    const peer = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'peer')!;
    const resp = await answerEvaluation(request, peer.id, peer.evaluator_id, scores(5, 5, 5));
    expect(resp.status()).toBe(200);
    expect(((await resp.json()) as AnswerResponse).status).toBe('completed');
  });

  test('CT-RESP-07: avaliador errado retorna 403 forbidden', async ({ request, freshCycle }) => {
    const m = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'manager')!; // avaliador correto = Ana
    const wrong = SEED.employees.carlos;
    expect(m.evaluator_id).not.toBe(wrong);
    const resp = await answerEvaluation(request, m.id, wrong, scores(4, 3, 5));
    expect(resp.status()).toBe(403);
    expect(((await resp.json()) as ApiError).error).toBe('forbidden');
  });

  test('CT-RESP-08: competência faltando retorna 422 missing_competencies', async ({ request, freshCycle }) => {
    const m = evalOf(freshCycle.evaluations, SEED.employees.bruno, 'manager')!;
    const resp = await answerEvaluation(request, m.id, m.evaluator_id, [
      { competency_id: SEED.competencies.comunicacao, score: 4 },
      { competency_id: SEED.competencies.entrega, score: 3 },
      // falta colaboração
    ]);
    expect(resp.status()).toBe(422);
    expect(((await resp.json()) as ApiError).error).toBe('missing_competencies');
  });

  test('CT-RESP-09: responder fora do período retorna 410 cycle_expired', async ({ request }) => {
    // Ciclo com datas no passado (a API permite iniciar; só bloqueia a resposta).
    const created = (await (
      await createCycle(request, {
        name: `expirado-${Date.now()}`,
        start_date: '2020-01-01',
        end_date: '2020-01-31',
        team_ids: [SEED.teams.backend],
        competencies: [
          { competency_id: SEED.competencies.comunicacao },
          { competency_id: SEED.competencies.entrega },
          { competency_id: SEED.competencies.colaboracao },
        ],
      })
    ).json()) as CreateCycleResponse;
    expect((await startCycle(request, created.id)).status()).toBe(200);

    const evals = (await (await getEvaluations(request, { cycle_id: created.id })).json()) as Evaluation[];
    const self = evals.find((e) => e.type === 'self')!;

    const resp = await answerEvaluation(request, self.id, self.evaluator_id, scores(3, 3, 3));
    expect(resp.status()).toBe(410);
    expect(((await resp.json()) as ApiError).error).toBe('cycle_expired');
  });
});
