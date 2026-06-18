# Automação de testes: Avaliação de Desempenho

Sthefane Nunes · Playwright + TypeScript (API + E2E)

Escolhi Playwright porque ele cobre API e interface na mesma ferramenta, com um relatório só. Como quase todo o risco do produto está nas regras de negócio (geração, período, pesos, médias), a base da suíte é de API, que é onde consigo testar de forma rápida e previsível. O E2E entra só pra cobrir o fluxo crítico pela tela. Usei TypeScript pra tipar os contratos da API (em `tests/support/types.ts`) em vez de trabalhar no escuro.

Pra rodar, você precisa de Node 20+ e da aplicação no ar. A aplicação sobe na pasta dela com `npm install` e `npm run dev` (API na 3001, interface na 5173). Com ela rodando, aqui nesta pasta é `npm install`, depois `npx playwright install chromium`, e então `npm test` pra rodar tudo. Se quiser separar, `npm run test:api` roda só a API e `npm run test:e2e` só o E2E; `npm run test:report` abre o relatório HTML depois. A config tem um `webServer` que sobe a aplicação sozinha quando ela não está rodando (útil no CI); se você já deixou o `npm run dev` ativo, ele reaproveita.

O ponto que mais me fez pensar foi o banco em memória, que reinicia a cada start do servidor enquanto os testes mexem nos dados. Em vez de fazer um teste depender do que o anterior deixou no banco, deixei os testes de API independentes da ordem: cada um que precisa de um ciclo ativo cria o seu próprio ciclo do zero (é o que faz a fixture `freshCycle`, em `tests/support/fixtures.ts`). Assim eles rodam em paralelo, em qualquer ordem, e dá pra rodar de novo sem reiniciar o servidor. O ciclo do seed fica reservado pro E2E. Mesmo assim, pra começar de um estado realmente limpo o ideal é reiniciar o servidor antes da suíte, principalmente antes do E2E.

Vale ser honesta sobre um efeito colateral disso: como cada teste cria os próprios dados e o banco só zera no restart, depois de rodar a suíte algumas vezes sem reiniciar sobra um monte de ciclo e colaborador de teste acumulado no banco (os nomes tipo "Colab 0", "In", "Out" que aparecem na tela vêm dos testes de massa, não são do produto). Reiniciar o servidor limpa tudo. Numa evolução, eu faria cada teste apagar o que criou no fim, ou pediria um endpoint de reset do seed pra suíte chamar antes de rodar. É inclusive o mesmo caminho que deixaria o E2E estável.

A organização das pastas segue a separação por assunto:

```
tests/
├── support/   tipos, cliente de API e a fixture freshCycle
├── api/       cycle-start, cycle-generation, evaluation-answer,
│              report-averages e hierarchy-and-load
└── e2e/       full-flow (carregamento + fluxo iniciar→responder→relatório)
```

São 34 testes. Rodando `npm test`, o esperado é 33 passando e 1 suspenso, mas tem dois detalhes que não são o que parecem à primeira vista, então vale explicar.

Os testes CT-GEN-01, CT-GEN-02 e CT-GEN-04 aparecem como falha, mas é de propósito: estão marcados como falha esperada (`test.fail`) porque servem pra provar o BUG-001, que encontrei explorando. A regra diz que o gestor não vira par, mas o sistema gera ele como par também, então o ciclo do seed produz 16 avaliações em vez de 13. Esses testes verificam o comportamento correto (13, um par só pro Bruno); como o bug ainda existe, eles "falham", e essa falha é justamente a evidência. No dia em que o bug for corrigido, é só tirar o `test.fail` que viram verde. O detalhe está no `BUG_REPORTS.md`.

O outro detalhe é o E2E de fluxo completo (CT-E2E-02), que está suspenso, e quero ser transparente sobre isso. Eu automatizei o fluxo pela interface, mas ele ficou instável e preferi suspender a entregar um teste que passa de forma não confiável. O motivo é o banco compartilhado: como os testes de API criam vários ciclos, a tela de responder acaba listando dezenas de avaliações pendentes de ciclos diferentes e re-renderiza o tempo todo, o que fazia o formulário abrir e fechar no meio da interação. Tentei estabilizar de algumas formas (esperar o formulário pela âncora certa, rodar o E2E depois da API), mas a raiz é de ambiente: pra um E2E confiável aqui, o caminho é dar um banco isolado só pra ele, com uma instância separada da app ou um endpoint de reset do seed. Achei mais honesto deixar como skip com essa explicação no código do que entregar algo vermelho ou intermitente. O fluxo em si já está coberto de forma determinística pelos testes de API, e o CT-E2E-01 (carregamento da interface) continua ativo e passando. É um ponto que eu retomaria com mais tempo de ambiente.

Sobre os diferenciais: o CI está em `.github/workflows/e2e.yml` (sobe a app e roda a suíte a cada push, publicando o relatório); o relatório de execução sai em HTML (`playwright-report/`) e JUnit (`results.xml`) a cada `npm test`; a cobertura adicional está em `hierarchy-and-load.spec.ts`, com regressão de hierarquia/gestão e um cenário de carga simples; e a análise crítica do colaborador desligado no meio do ciclo está no `ANALISE_CRITICA.md`.
