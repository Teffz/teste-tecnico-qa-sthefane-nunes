import { test, expect } from '../support/fixtures';
import { SEED } from '../support/api';
import type { Evaluation } from '../support/types';

/**
 * Geração de avaliações ao iniciar o ciclo.
 * Cada teste recebe um ciclo próprio via `freshCycle` (independente da ordem).
 */
const byType = (evals: Evaluation[], evaluatedId: number, type: Evaluation['type']) =>
  evals.filter((e) => e.evaluated_id === evaluatedId && e.type === type);

test.describe('Geração — regras que o sistema cumpre', () => {
  test('CT-GEN-03: Ana (sem gestor) recebe 1 self + 0 manager + 2 peers', async ({ freshCycle }) => {
    const e = freshCycle.evaluations;
    const a = SEED.employees.ana;
    expect(byType(e, a, 'self')).toHaveLength(1);
    expect(byType(e, a, 'manager')).toHaveLength(0);
    expect(byType(e, a, 'peer')).toHaveLength(2); // Bruno e Carlos
  });

  test('CT-GEN-05: ninguém é par de si mesmo (self ≠ peer do próprio)', async ({ freshCycle }) => {
    const selfAsPeer = freshCycle.evaluations.filter(
      (e) => e.type === 'peer' && e.evaluator_id === e.evaluated_id,
    );
    expect(selfAsPeer).toHaveLength(0);
  });
});

/**
 * ⚠ BUG-001 — O gestor é contado também como PAR.
 *
 * Regra (README do sistema, seção 5): "1 avaliação de par para cada colega do
 * mesmo time direto, exceto ele mesmo E EXCETO O GESTOR."
 * O backend (generation.js) só exclui a própria pessoa, então o gestor que
 * está no mesmo time vira par também. Resultado: 16 avaliações em vez de 13.
 *
 * Estes testes asserem a regra CORRETA (documentada) e estão marcados com
 * test.fail() — ou seja, falham de propósito enquanto o bug existir. Quando o
 * sistema for corrigido, remova o test.fail() (eles passarão a verde).
 */
test.describe('Geração — discrepâncias encontradas (BUG-001)', () => {
  test('CT-GEN-01: total de avaliações deveria ser 13 (gera 16)', async ({ freshCycle }) => {
    test.fail(); // BUG-001
    expect(freshCycle.generated).toBe(13);
    expect(freshCycle.evaluations).toHaveLength(13);
  });

  test('CT-GEN-02: Bruno deveria ter exatamente 1 par (Carlos), não 2', async ({ freshCycle }) => {
    test.fail(); // BUG-001: Ana (gestora) também vira par de Bruno
    const e = freshCycle.evaluations;
    const b = SEED.employees.bruno;
    expect(byType(e, b, 'self')).toHaveLength(1);
    expect(byType(e, b, 'manager')).toHaveLength(1);
    expect(byType(e, b, 'peer')).toHaveLength(1); // só Carlos
  });

  test('CT-GEN-04: Eduardo (sozinho com gestor) deveria ter 0 pares', async ({ freshCycle }) => {
    test.fail(); // BUG-001: Diana (gestora) também vira par de Eduardo
    const e = freshCycle.evaluations;
    const ed = SEED.employees.eduardo;
    expect(byType(e, ed, 'self')).toHaveLength(1);
    expect(byType(e, ed, 'manager')).toHaveLength(1);
    expect(byType(e, ed, 'peer')).toHaveLength(0);
  });
});
