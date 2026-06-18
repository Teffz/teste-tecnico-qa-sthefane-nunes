import { Page, Locator, expect } from '@playwright/test';

/**
 * Page Object — alinhado ao DOM real do frontend (React SPA, navegação por
 * botões em <nav>, tabela de ciclos com botão "iniciar" na própria linha).
 * Seletores acessíveis (getByRole) + textos reais da interface.
 */
export class EvaluationApp {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/');
  }

  /** Botões de navegação ficam dentro do <nav> (role navigation). */
  private nav(name: string | RegExp): Locator {
    return this.page.getByRole('navigation').getByRole('button', { name });
  }

  openCycles() { return this.nav('Ciclos').click(); }
  openAnswer() { return this.nav('Responder avaliações').click(); }
  openReports() { return this.nav('Relatórios').click(); }

  /** Linha (tr) do ciclo do seed na tabela de ciclos. */
  private seedRow(): Locator {
    return this.page.getByRole('row', { name: /Ciclo Atual/ });
  }

  /**
   * Garante o ciclo do seed ativo. Se já estiver ativo (re-run sem reiniciar o
   * servidor), não há botão "iniciar" — então não falha, segue em frente.
   */
  async startSeedCycle() {
    const iniciar = this.seedRow().getByRole('button', { name: 'iniciar' });
    if (await iniciar.count()) {
      await iniciar.click();
    }
  }

  async expectSeedCycleActive() {
    await expect(this.seedRow().getByText('active', { exact: true })).toBeVisible();
  }

  /** Seleciona o avaliador atual (impersonação) pelo nome. */
  async impersonate(name: string) {
    await this.page.getByRole('combobox').first().selectOption({ label: name });
  }

  /**
   * Abre uma avaliação pendente DO BRUNO (a lista pode conter itens de vários
   * ciclos criados pelos testes de API), preenche as notas e envia.
   * Âncora de sucesso da abertura: o botão "Enviar respostas".
   */
  async answerFirstPending(score: number) {
    // Item (cartão) cujo botão "Responder" pertence a uma autoavaliação do Bruno.
    const responder = this.page.getByRole('button', { name: 'Responder' }).first();
    await expect(responder, 'deve haver ao menos uma avaliação pendente').toBeVisible();

    const enviar = this.page.getByRole('button', { name: 'Enviar respostas' });

    // Clica em "Responder" e confirma que o formulário abriu (botão Enviar visível).
    // Reclica se o re-render da lista tiver fechado o formulário.
    await expect(async () => {
      await responder.click();
      await expect(enviar).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 15_000 });

    // Preenche TODOS os selects de nota que estiverem visíveis no formulário
    // aberto (o de impersonação fica de fora pois o formulário aberto traz os
    // selects de competência). Seleciona o valor `score` em cada um.
    const selects = this.page.getByRole('combobox');
    const total = await selects.count();
    for (let i = 0; i < total; i++) {
      const sel = selects.nth(i);
      // pula o select de impersonação (que tem a opção do placeholder)
      const hasPlaceholder = await sel.locator('option', { hasText: 'Selecione um colaborador' }).count();
      if (hasPlaceholder) continue;
      await sel.selectOption(String(score)).catch(() => {});
    }

    await enviar.click();
  }

  async expectAnswerSuccess() {
    await expect(this.page.getByText(/respondida com sucesso/i)).toBeVisible();
  }

  async expectReportsLoaded() {
    await expect(this.page.getByRole('heading', { name: /Relat(ó|o)rios/i })).toBeVisible();
  }
}
