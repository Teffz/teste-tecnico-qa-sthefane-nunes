import { APIRequestContext } from '@playwright/test';
import type { Answer, Evaluation } from './types';

/** Caminho base da API (uma única fonte de verdade). */
export const API = '/api';

/**
 * IDs do seed (Acme Corp) — confirmados em backend/src/db.js.
 * Colaboradores: Ana=1, Bruno=2, Carlos=3, Diana=4, Eduardo=5
 * Times: Tecnologia=1, Back-end=2, Front-end=3
 * Competências: Comunicação=1, Entrega=2, Colaboração=3
 */
export const SEED = {
  employees: { ana: 1, bruno: 2, carlos: 3, diana: 4, eduardo: 5 },
  teams: { tecnologia: 1, backend: 2, frontend: 3 },
  competencies: { comunicacao: 1, entrega: 2, colaboracao: 3 },
  /** Ciclo do seed (draft). Usado SOMENTE pelo fluxo E2E (UI). Os testes de
   *  API NÃO tocam neste ciclo — cada um cria o seu. */
  seedCycleId: 1,
} as const;

/** Data ISO (YYYY-MM-DD) deslocada em `days` a partir de hoje. */
export function isoOffset(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Contrato REAL de criação de ciclo (ver backend/src/routes/cycles.js). */
export interface CreateCycleInput {
  name: string;
  start_date: string;
  end_date: string;
  team_ids: number[];
  /** A API espera competências como objetos {competency_id, weight?}. */
  competencies: { competency_id: number; weight?: number }[];
  use_weights?: boolean;
}

export function createCycle(request: APIRequestContext, input: CreateCycleInput) {
  return request.post(`${API}/cycles`, { data: input });
}

export function startCycle(request: APIRequestContext, cycleId: number) {
  return request.post(`${API}/cycles/${cycleId}/start`);
}

export function answerEvaluation(
  request: APIRequestContext,
  evaluationId: number,
  evaluatorId: number,
  answers: Answer[],
) {
  return request.post(`${API}/evaluations/${evaluationId}/answer`, {
    data: { evaluator_id: evaluatorId, answers },
  });
}

export function getEvaluations(
  request: APIRequestContext,
  params: Record<string, string | number>,
) {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  return request.get(`${API}/evaluations?${query}`);
}

/** Médias POR COMPETÊNCIA (todos os tipos combinados). */
export function getSyntheticReport(request: APIRequestContext, cycleId: number) {
  return request.get(`${API}/reports/evaluations/synthetic?cycle_id=${cycleId}`);
}

/** Médias POR TIPO de avaliador (self/manager/team), por colaborador. */
export function getResultsReport(request: APIRequestContext, cycleId: number) {
  return request.get(`${API}/reports/evaluations/results?cycle_id=${cycleId}`);
}

/** Acha a avaliação de um colaborador por tipo (a primeira, se houver mais de uma). */
export function evalOf(evals: Evaluation[], evaluatedId: number, type: Evaluation['type']) {
  return evals.find((e) => e.evaluated_id === evaluatedId && e.type === type);
}

/** Conjunto de respostas para as 3 competências do seed. */
export function scores(a: number, b: number, c: number): Answer[] {
  return [
    { competency_id: SEED.competencies.comunicacao, score: a },
    { competency_id: SEED.competencies.entrega, score: b },
    { competency_id: SEED.competencies.colaboracao, score: c },
  ];
}

/** Lista de competências do ciclo no formato da API (sem pesos). */
export const ALL_COMPETENCIES = [
  { competency_id: SEED.competencies.comunicacao },
  { competency_id: SEED.competencies.entrega },
  { competency_id: SEED.competencies.colaboracao },
];

// --- Helpers de cadastro (usados nos testes de hierarquia e de massa) ---

export function createTeam(
  request: APIRequestContext,
  data: { name: string; parent_team_id?: number | null },
) {
  return request.post(`${API}/teams`, { data });
}

export function updateTeam(
  request: APIRequestContext,
  id: number,
  data: { name?: string; parent_team_id?: number | null },
) {
  return request.put(`${API}/teams/${id}`, { data });
}

export function deleteTeam(request: APIRequestContext, id: number) {
  return request.delete(`${API}/teams/${id}`);
}

export function createEmployee(
  request: APIRequestContext,
  data: { name: string; team_id: number; manager_id?: number | null },
) {
  return request.post(`${API}/employees`, { data });
}

export function updateEmployee(
  request: APIRequestContext,
  id: number,
  data: { name?: string; team_id?: number; manager_id?: number | null },
) {
  return request.put(`${API}/employees/${id}`, { data });
}

export function deleteEmployee(request: APIRequestContext, id: number) {
  return request.delete(`${API}/employees/${id}`);
}
