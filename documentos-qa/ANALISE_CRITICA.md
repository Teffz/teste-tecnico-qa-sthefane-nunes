**Análise crítica**

O sistema não tem como marcar um colaborador como desligado. Ele é só uma linha na tabela, ligada a um time, a um gestor e às avaliações que já foram geradas. O ciclo está rodando, as avaliações já foram criadas, e no meio do caminho alguém (vamos dizer o Carlos, do Back-end) sai da empresa. E agora, o que o RH faz?
No teste foi observado que não tem uma saída boa. Tentar apagar o Carlos dá erro 409 employee_in_use, porque ele já tem avaliações ligadas ao ciclo. Dá pra editar (mudar ele de time, por exemplo), mas isso não tira ele das avaliações que já existem. Elas são geradas uma vez só, quando o ciclo começa, então o que já foi criado continua lá do mesmo jeito. No fim, ou o dado fica travado, ou você edita e cria uma inconsistência entre o que o Carlos é hoje e as avaliações que ainda apontam pro jeito antigo.



**Isso gera três problemas na prática**

O primeiro é que as avaliações dele ficam paradas como pendentes pra sempre. O Carlos avaliava o Bruno e a Ana e também seria avaliado por eles; se ele não responde mais, essas avaliações nunca saem de pending e o ciclo nunca chega nos 100%.
O segundo é que a média fica errada ou incompleta sem ninguém perceber. O relatório só soma o que está respondido. Se as pendências dele somem, a nota dos colegas que ele avaliaria muda sem aviso; se ficam, o relatório fica furado e também sem aviso.
O terceiro é que não dá pra encerrar a situação. Sem um jeito de marcar desligamento e com a exclusão bloqueada, o RH simplesmente não tem uma ação certa pra tomar. Sobra mexer direto no banco, que é coisa que ninguém deveria precisar fazer.



**O que eu sugeriria pro produto**

A causa de tudo é não existir um estado de desligamento. Então:
Criar um status no colaborador (ativo / inativo) em vez de depender da exclusão. Desligar vira "marcar como inativo", e o histórico continua salvo.
Recalcular a média só com o que sobrou de válido e deixar isso visível no relatório, avisando que a nota dos colegas de fulano foi calculada com um avaliador a menos por causa de um desligamento, em vez de só mudar o número.
No fim das contas, avaliação de desempenho é um dado sensível e que pode ser auditado. Quando alguém entra ou sai no meio de um ciclo, o sistema precisa ter uma resposta clara e que deixe rastro. Não dá pra depender de o usuário "não mexer em nada" ou de alguém corrigir na mão no banco.



**Um ponto extra que notei no front**

Fora esse cenário, reparei numa coisa na interface que vale comentar: em algumas situações aparece uma mensagem de erro crua na tela que é o código de erro que vem da API, não uma mensagem pensada pro usuário. Pra quem tá usando o sistema isso é ruim: a pessoa não faz ideia do que significa e parece que o sistema quebrou. O ideal seria a interface traduzir esses códigos pra um texto que faça sentido ("não há ciclo ativo no momento", por exemplo) e tratar o erro com mais cuidado visual, em vez de jogar o código técnico na cara.
Por causa disso, acho que valeria a pena ter também uma frente de testes focada no front, cobrindo como a tela reage aos erros da API, os estados de carregamento e de lista vazia, e justamente essas mensagens. Foquei a automação na API porque é onde está o risco de regra de negócio, mas esses detalhes de interface afetam direto a experiência de quem usa e mereciam atenção numa próxima rodada.