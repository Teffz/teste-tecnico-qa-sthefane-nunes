# Relatório de Bugs — Módulo de Avaliação de Desempenho

**QA:** Sthefane Nunes

**Ambiente**
- Local
- Node 20
- API: http://localhost:3001
- Frontend: http://localhost:5173
- Massa padrão Acme Corp

---

# BUG-001 - Gestor também é gerado como avaliador par

**Tipo:** Bug

## Passos para reproduzir

1. Executar `POST /api/cycles/1/start`
2. Consultar as avaliações geradas para Bruno
3. Consultar as avaliações geradas para Carlos e Eduardo

## Resultado atual

Foram geradas 16 avaliações.

Para Bruno, Ana aparece como avaliadora do tipo gestor e também do tipo par.

O mesmo comportamento ocorre para Carlos e Eduardo.

## Resultado esperado

O gestor direto não deve ser gerado como avaliador par.

Para Bruno, apenas Carlos deveria ser gerado como par.

## Impacto

O gestor passa a influenciar a nota final duas vezes, afetando diretamente o cálculo do resultado do colaborador.

## Evidências

- Resposta do endpoint de início do ciclo retornando `evaluations_generated: 16`
- Consulta das avaliações contendo registros duplicados para o mesmo avaliador

---

# BUG-002 - Ciclo permite salvar pesos com soma diferente de 100

**Tipo:** Bug

## Passos para reproduzir

1. Criar ou editar um ciclo
2. Habilitar pesos por competência
3. Informar os valores 33, 33 e 33
4. Salvar o ciclo

## Resultado atual

O ciclo é salvo normalmente mesmo com soma total igual a 99.

## Resultado esperado

O sistema deve impedir o salvamento e exibir uma mensagem informando que a soma dos pesos deve ser exatamente 100.

## Impacto

O usuário consegue salvar uma configuração inválida e só descobre o problema ao tentar iniciar o ciclo.

## Evidências

- Ciclo salvo com pesos 33/33/33
- Bloqueio ocorre apenas na tentativa de iniciar o ciclo

---

# BUG-003 - Mensagens técnicas da API são exibidas diretamente na interface

**Tipo:** Bug

## Passos para reproduzir

1. Tentar excluir uma competência utilizada por um ciclo
2. Salvar um ciclo inválido
3. Executar outras ações que retornem erro da API

## Resultado atual

A interface exibe mensagens como:

- `competency_in_use`
- `invalid_cycle`
- `no_composition_active`

## Resultado esperado

As mensagens devem ser traduzidas para textos compreensíveis para o usuário final.

## Impacto

O usuário recebe informações técnicas sem contexto, dificultando o entendimento do problema.

## Evidências

- Mensagem `competency_in_use` exibida diretamente na tela

---

# BUG-004 - Data dos ciclos exibida em formato americano

**Tipo:** Bug

## Passos para reproduzir

1. Acessar a tela de ciclos
2. Observar as datas exibidas na listagem

## Resultado atual

As datas são apresentadas no formato MM/DD/YYYY.

## Resultado esperado

As datas devem seguir o padrão brasileiro DD/MM/YYYY.

## Impacto

Pode gerar interpretação incorreta de datas e prazos do ciclo.

## Evidências

- Listagem de ciclos exibindo datas em formato americano

---

# BUG-005 - Desmarcar competência remove peso preenchido sem aviso

**Tipo:** Bug

## Passos para reproduzir

1. Habilitar pesos por competência
2. Selecionar competências e preencher os pesos
3. Clicar próximo à área da seleção da competência

## Resultado atual

A competência é desmarcada e o peso informado é removido sem confirmação.

## Resultado esperado

A remoção da competência não deve apagar dados preenchidos sem aviso ao usuário.

## Impacto

Perda de dados já digitados e necessidade de preenchimento manual novamente.

## Evidências

- Pesos removidos após desmarcação acidental

---

# BUG-006 - Encerramento de ciclo ocorre sem confirmação

**Tipo:** Bug

## Passos para reproduzir

1. Localizar um ciclo ativo
2. Clicar em "Encerrar"

## Resultado atual

O ciclo é encerrado imediatamente.

## Resultado esperado

O sistema deve solicitar confirmação antes de executar a ação.

## Impacto

Um clique acidental pode encerrar um ciclo ativo sem possibilidade de reversão.

## Evidências

- Encerramento executado diretamente após o clique

---

# BUG-007 - Edição de colaborador abre formulário fora da área visível

**Tipo:** Bug

## Passos para reproduzir

1. Navegar até o final da lista de colaboradores
2. Selecionar a opção de edição

## Resultado atual

O formulário é carregado no topo da página, mas a tela permanece posicionada no final da listagem.

## Resultado esperado

A tela deve navegar automaticamente até o formulário ou exibi-lo em modal.

## Impacto

O usuário pode acreditar que a ação não foi executada e repetir a operação.

## Evidências

- Formulário aberto fora da área visível da tela