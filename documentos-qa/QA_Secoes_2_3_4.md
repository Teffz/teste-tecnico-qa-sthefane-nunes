# Teste técnico: Módulo de Avaliação de Desempenho
**Sthefane Nunes**

Antes de escrever qualquer coisa, subi a aplicação e fiquei um tempo explorando ela como usuária, a API e o código do backend pra entender as regras de verdade. Boa parte das decisões abaixo (e o bug que reportei) saiu dessa exploração, então a ordem aqui reflete como eu pensei, não só o resultado.

---

# Seção 2: Estratégia, estimativa e priorização

## Estratégia e escopo

Minha aposta principal foi concentrar esforço na **API**. É onde moram as regras de negócio (geração, período, validação de nota, pesos, médias) e os contratos, e é o nível que me dá teste rápido, determinístico e fácil de automatizar. A **interface** entra de forma complementar, pra cobrir o fluxo crítico de ponta a ponta do ponto de vista de quem usa (iniciar o ciclo, responder e ver o relatório) e os estados de tela (carregando, erro, lista vazia).

Em tipos de teste, trabalhei com os quatro: positivo pro caminho feliz de cada regra, negativo pras violações (nota fora da faixa, avaliador errado, peso somando errado), borda pros limites que costumam quebrar (nota 1 e 5, datas iguais, último dia do período, colaborador sem gestor, colaborador sozinho no time) e o fluxo completo pra amarrar o ciclo de vida draft, active, closed.

Sobre escopo, o que eu deixei **de fora** foi intencional. Autenticação não entra porque o produto não tem login, é impersonação, uma simplificação assumida. Performance com massa grande de dados eu tratei só de leve (um cenário de carga simples), porque não há requisito de carga no enunciado. E formatação visual/CSS dos relatórios e do datepicker eu não testo, porque o valor está no número que sai, não na cor da tabela. O que ficou **dentro**: geração de avaliações, resposta e período, configuração de ciclo e pesos, relatórios e médias, e as validações de CRUD com as regras de hierarquia.

A parte que eu acho mais importante dessa seção são as dúvidas que eu levaria pro time de produto antes de fechar qualquer coisa, porque algumas mudam o resultado da avaliação inteira:

| # | Risco / ambiguidade | Pergunta que eu faria |
|---|---|---|
| 1 | O gestor que está no mesmo time aparece **também** como par (achei isso, virou o BUG-001) | O gestor deve ser excluído da lista de pares? A regra diz "exceto o gestor", mas o sistema não faz isso. |
| 2 | Numa avaliação já respondida com nota inválida, não sei qual erro vence | A validação deveria priorizar `409 already_answered` ou `400 invalid_score`? |
| 3 | O contrato fala "inteiros de 1 a 5" | `3.5` é pra recusar como `invalid_score`? (Hoje o backend exige inteiro.) |
| 4 | Dá pra iniciar um ciclo com período já no passado | Isso é intencional? Gera avaliações que ninguém vai conseguir responder (`410`). |
| 5 | Média de ciclo parcialmente respondido conta só o que foi respondido | É o esperado, ou avaliação pendente deveria sinalizar/segurar o relatório? |
| 6 | Não existe status de colaborador (ativo/desligado) | Como tratar quem sai da empresa no meio de um ciclo ativo? (desenvolvi isso na análise crítica) |

## Estimativa de esforço

Estimei por área funcional, usando juízo de especialista e comparação com módulos parecidos que já testei. Premissas: ambiente local já de pé, sem necessidade de massa externa, uma pessoa de QA, e a documentação de API que veio no enunciado.

| Área | Horas | Por quê |
|---|---|---|
| Cadastros (competências, times, colaboradores) | 5 | CRUD + regras de hierarquia e exclusão em uso |
| Configuração de ciclos e pesos | 5 | Datas, multiseleção, soma 100, edição só em draft |
| Geração de avaliações | 6 | Maior risco e mais bordas de hierarquia |
| Resposta e controle de período | 6 | Matriz de período + validações de nota/avaliador/reenvio |
| Relatórios e médias | 6 | Conferência manual dos números, pesos, casos sem gestor/par |
| Automação (API + E2E) | 10 | Setup, suíte de API, fluxo E2E, relatório |
| Bugs e documentação | 2 | Registro, evidência, fechamento |

Dá **40 horas** no total. Uma sprint de 10 dias úteis com metade do meu tempo é mais ou menos isso, então cabe, mas cabe justo, sem folga pra imprevisto. Se aparecer atraso, a priorização abaixo é o que eu sacrificaria por último.

## Priorização

Se o tempo apertasse, eu iria nessa ordem, pensando em risco e impacto pro negócio:

**Alta**: geração de avaliações, resposta/período e relatórios/médias. É o núcleo do produto; errar aqui invalida a avaliação inteira e atinge todo mundo. Não à toa, foi onde apareceu o bug.

**Média**: configuração de ciclo e pesos. Controla as regras de cima, então erro propaga, mas quem mexe é o admin, são poucos, e dá pra corrigir antes de iniciar o ciclo.

**Baixa**: cadastros. Funções de apoio, baixa complexidade, e quando quebram a percepção é rápida.

---

# Seção 3: Casos de teste

Usei o seed da Acme Corp como base (Ana sem gestor; Bruno e Carlos com gestora Ana; Diana sem gestor; Eduardo com gestora Diana). Onde tabela ajuda a comparar, usei tabela; o resto deixei no texto.

## Geração de avaliações

Aqui a profundidade está nas bordas: quem não tem gestor, quem está sozinho, e a relação gestor x par, que foi justamente onde o sistema escorregou.

| ID | Caso | Esperado | Tipo |
|---|---|---|---|
| CT-G01 | Total ao iniciar o ciclo do seed | 13 avaliações | Positivo |
| CT-G02 | Bruno | 1 self + 1 gestor (Ana) + 1 par (Carlos) | Positivo |
| CT-G03 | Ana (sem gestor) | 1 self + 0 gestor + 2 pares (Bruno, Carlos) | Borda |
| CT-G04 | Carlos | 1 self + 1 gestor (Ana) + 1 par (Bruno) | Positivo |
| CT-G05 | Diana (sem gestor) | 1 self + 0 gestor + 1 par (Eduardo) | Borda |
| CT-G06 | Eduardo (sozinho com gestor) | 1 self + 1 gestor (Diana) + 0 pares | Borda |
| CT-G07 | Ninguém é par de si mesmo | nenhum par com avaliador = avaliado | Negativo |
| CT-G08 | Gestor não vira par | Bruno não tem Ana como par | Negativo |
| CT-G09 | Reiniciar ciclo já ativo | 409 cycle_already_started | Negativo |

Vale anotar: CT-G02 e CT-G08 **falham** no sistema hoje, porque a Ana, gestora do Bruno, é gerada também como par dele. O que está na tabela é o comportamento correto pela regra; a falha é o BUG-001.

## Resposta e controle de período

As validações de resposta:

| ID | Caso | Esperado | Tipo |
|---|---|---|---|
| CT-R01 | Resposta válida, todas as competências | 200, completed | Positivo |
| CT-R02 / R03 | Nota 1 / nota 5 (limites) | 200 | Borda |
| CT-R04 / R05 | Nota 0 / nota 6 | 400 invalid_score | Negativo |
| CT-R06 | Falta uma competência | 422 missing_competencies | Negativo |
| CT-R07 | Avaliador que não é o da avaliação | 403 forbidden | Negativo |
| CT-R08 | Reenvio | 409 already_answered | Negativo |

E a matriz de período, que é o coração dessa parte. A regra é simples (só responde se hoje estiver dentro de [início, fim], incluindo os dois extremos), mas é onde o "ciclo de data única" pega:

| Estado | Quando | Esperado |
|---|---|---|
| Antes do início | hoje < início | 410 cycle_expired |
| Durante | início < hoje < fim | 200 |
| Primeiro dia | hoje = início | 200 |
| Último dia | hoje = fim | 200 |
| Depois do fim | hoje > fim | 410 cycle_expired |
| Data única, hoje | início = fim = hoje | 200 |
| Data única, outro dia | início = fim ≠ hoje | 410 cycle_expired |

## Configuração de ciclo e pesos

| ID | Caso | Esperado | Tipo |
|---|---|---|---|
| CT-C01 | Início < fim | 201 criado | Positivo |
| CT-C02 | Início = fim (datas iguais) | 201 (válido) | Borda |
| CT-C03 | Início > fim | 422 invalid_cycle | Negativo |
| CT-C04 / C05 | Iniciar sem time / sem competência | 422 invalid_cycle_config | Negativo |
| CT-C06 | Pesos 40/35/25 (= 100) | 200, ativo | Positivo |
| CT-C07 | Pesos 40/40/40 (= 120) | 422 invalid_cycle_config | Negativo |
| CT-C08 | use_weights ligado sem informar peso | 422 | Negativo |
| CT-C09 | Editar ciclo em draft | 200, persistido | Positivo |
| CT-C10 | Editar ciclo já ativo | 409 cycle_not_draft | Negativo |

## Relatórios e médias

Pra esses, montei um cenário fechado pra conseguir conferir os números na mão, que é o que o enunciado pede. Respondi as três avaliações do Bruno assim: autoavaliação 4-3-5, gestora (Ana) 4-3-5, par (Carlos) 1-1-1.

| ID | Caso | Esperado (conta na mão) |
|---|---|---|
| CT-M01 | Média por competência (sintético) | Comunicação (4+4+1)/3 = **3,00**, Entrega (3+3+1)/3 = **2,33**, Colaboração (5+5+1)/3 = **3,67** |
| CT-M02 | Média por tipo (resultado) | self **4,00**, gestor **4,00**, equipe **1,00** |
| CT-M03 | Média final sem pesos | média simples das competências = **3,00** |
| CT-M04 | Média final com pesos | Com 50 / Ent 30 / Col 20 dá 3,00x0,5 + 2,33x0,3 + 3,67x0,2 = **2,93** |
| CT-M05 | Ana (sem gestor) | componente de gestor = nulo no relatório de resultado |
| CT-M06 | Eduardo (sem par) | componente de equipe = nulo |
| CT-M07 | Ciclo parcialmente respondido | a média entra só com o que foi respondido (completed); pendente não conta |

---

# Seção 4: Plano de testes de API

## A coleção

A coleção (`elofy_postman_collection.json`) percorre o fluxo inteiro encadeando os IDs por variáveis de ambiente: cria o ciclo, configura times e competências, inicia, lista as avaliações, responde, consulta os relatórios e encerra. Cada passo guarda o ID que recebeu (o `cycle_id`, o `evaluation_id`) pra próxima requisição usar, então dá pra rodar de ponta a ponta sem editar nada à mão.

## POST /cycles/:id/start

O que eu quero garantir aqui é que o início funciona, gera a quantidade certa de avaliações e barra as configurações inválidas com o código certo. O ponto que não pode faltar é a **consistência**: não basta vir 200, o `evaluations_generated` tem que bater com a regra (13 no seed), e foi exatamente checando isso que o bug apareceu.

| Cenário | Entrada | O que valido |
|---|---|---|
| Sucesso | ciclo draft válido | 200; corpo com cycle_id, status active, evaluations_generated, started_at; contagem bate com a regra; status muda pra active (confirmo no GET) |
| Já iniciado | ciclo active | 409 cycle_already_started |
| Inexistente | id que não existe | 404 cycle_not_found |
| Sem time / sem competência | configuração incompleta | 422 invalid_cycle_config |
| Pesos ≠ 100 | soma diferente de 100 | 422 invalid_cycle_config |

## POST /evaluations/:id/answer

Aqui o foco é o registro da resposta e todos os erros de validação. Depois de um sucesso, eu confirmo que a avaliação virou `completed` no GET e que isso reflete no relatório, senão o 200 não significa muita coisa.

| Cenário | Entrada | O que valido |
|---|---|---|
| Sucesso | avaliador certo, notas 1 a 5, todas as competências, no período | 200; evaluation_id + status completed |
| Nota inválida | 0 ou 6 | 400 invalid_score |
| Avaliador errado | evaluator_id diferente do da avaliação | 403 forbidden |
| Já respondida | reenvio | 409 already_answered |
| Fora do período | hoje fora de [início, fim] | 410 cycle_expired |
| Competência faltando | omitir uma competência do ciclo | 422 missing_competencies |

Uma observação que vale registrar: testando, percebi que o backend valida nessa ordem: 404, depois 403, 409, 410, 422 e por último 400. Isso importa porque define qual erro aparece quando duas condições falham ao mesmo tempo, e foi o que levantei como a ambiguidade nº 2 lá na estratégia.

## Bug report

O detalhe completo está no `BUG_REPORTS.md`; em resumo:

**BUG-001, o gestor do mesmo time também é gerado como par.** Severidade e prioridade altas. Reproduz iniciando o ciclo do seed e listando as avaliações do Bruno: vêm 16 avaliações no total e o Bruno aparece com dois pares (Carlos e Ana), quando o esperado é 13 e um par só (Carlos), porque a regra diz "exceto o gestor". Olhando o `generation.js`, a busca de pares filtra só a própria pessoa e esquece de tirar o gestor. Além de inflar a contagem, isso faz o gestor pesar duas vezes na média final.