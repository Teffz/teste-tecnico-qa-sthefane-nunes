# Entrega: Teste Técnico QA · Elofy (Avaliação de Desempenho)

**Candidata:** Sthefane Nunes

Este projeto é a aplicação fornecida, com a minha entrega de QA adicionada dentro dele.

## Estrutura da entrega

- `backend/`, `frontend/`, `scripts/`: a aplicação fornecida (sem alterações).
- `documentos-qa/`: os documentos de QA que foram solicitados.
  - `QA_Secoes_2_3_4.md`: estratégia, estimativa e priorização (Seção 2), casos de teste (Seção 3) e plano de testes de API (Seção 4).
  - `BUG_REPORTS.md`: os 7 bugs que encontrei explorando o sistema.
  - `ANALISE_CRITICA.md`: analise do cenário de colaborador desligado no meio de um ciclo (bônus).
- `elofy-qa-automation/`: a suíte de automação (Playwright + TypeScript), com README_QA próprio.
- `elofy_postman_collection.json`: a coleção de API.

## Execução da aplicação

Primeiro a aplicação, na raiz deste projeto:

```bash
npm install
npm run dev
```

Depois a automação, em outro terminal:

```bash
cd elofy-qa-automation
npm install
npx playwright install chromium
npm test
npm run test:report   # abre o relatório HTML depois que terminar a automação
```

O passo a passo completo e a explicação da automação (incluindo os testes de bug e o E2E suspenso) estão no `elofy-qa-automation/README.md`.

## Onde está cada parte do teste

| Seção | Onde |
|---|---|
| 2: Estratégia, estimativa e priorização | `documentos-qa/QA_Secoes_2_3_4.md` |
| 3: Casos de teste | `documentos-qa/QA_Secoes_2_3_4.md` |
| 4: Plano de API + bug reports | `documentos-qa/QA_Secoes_2_3_4.md`, `documentos-qa/BUG_REPORTS.md`, `elofy_postman_collection.json` |
| 5: Automação | `elofy-qa-automation/` |
| 6: Bônus (CI, relatório, cobertura extra, análise crítica) | `elofy-qa-automation/.github/workflows/`, `elofy-qa-automation/tests/api/hierarchy-and-load.spec.ts`, `documentos-qa/ANALISE_CRITICA.md` |
