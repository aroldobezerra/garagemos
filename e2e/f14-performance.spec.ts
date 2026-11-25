import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoErrors, login, visit, watchErrors } from "./helpers";

test.describe("F14 — navegação", () => {
  test("F14-H1 troca de menu sem espera longa", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    await expectAccessible(page);

    const menus: Array<[string, RegExp]> = [
      ["Clientes", /\/clientes$/],
      ["Veículos", /\/veiculos$/],
      ["Produtos", /\/catalogo\/produtos$/],
      ["Painel", /\/dashboard$/],
      ["Ajustes", /\/configuracoes$/],
    ];

    for (const [label, url] of menus) {
      const start = Date.now();
      await page.getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL(url);
      await expect(page.locator("main h1").first()).toBeVisible();
      const elapsed = Date.now() - start;
      expect(elapsed, `troca para ${label} levou ${elapsed}ms`).toBeLessThan(4000);
    }

    await expectNoErrors(errors);
  });

  test("F14-H2 a conta demo mantém a página de acesso rápida", async ({ page }) => {
    const errors = watchErrors(page);
    const start = Date.now();
    await visit(page, "/entrar");
    expect(Date.now() - start).toBeLessThan(4000);
    await expectNoErrors(errors);
  });
});
