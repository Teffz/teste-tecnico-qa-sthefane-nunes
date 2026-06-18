/**
 * Contratos tipados da API — derivados do código real do backend.
 */

export type EvaluationType = 'self' | 'manager' | 'peer';
export type EvaluationStatus = 'pending' | 'completed';

export interface Evaluation {
  id: number;
  cycle_id: number;
  evaluated_id: number;
  evaluator_id: number;
  type: EvaluationType;
  status: EvaluationStatus;
}

export interface StartCycleResponse {
  cycle_id: number;
  status: 'active';
  evaluations_generated: number;
  started_at: string;
}

export interface AnswerResponse {
  evaluation_id: number;
  status: 'completed';
}

/** POST /cycles devolve o ciclo completo (loadCycle). */
export interface CreateCycleResponse {
  id: number;
  status: 'draft';
}

export interface ApiError {
  error: string;
  details?: unknown[];
}

export interface Answer {
  competency_id: number;
  score: number;
}

/** /reports/evaluations/synthetic — média por competência. */
export interface SyntheticRow {
  evaluated_id: number;
  evaluated_name: string;
  competencies: { competency_id: number; competency_name: string; average: number | null }[];
}

/** /reports/evaluations/results — média por tipo de avaliador. */
export interface ResultRow {
  evaluated_id: number;
  evaluated_name: string;
  self_average: number | null;
  manager_average: number | null;
  team_average: number | null;
}
