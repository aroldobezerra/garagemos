import { expect, test } from "@playwright/test";
import { createOrder, expectAccessible, expectNoErrors, login, visit, watchErrors } from "./helpers";

test.describe("F05 — solicitar peça e avançar o status", () => {
  test("F05-H1 registra uma peça e a marca como recebida", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    const orderId = await createOrder(page);
    await visit(page, `/ordens-de-servico/${orderId}/pecas`);
    await expectAccessible(page);

    await page.getByLabel("Peça").fill("Filtro de óleo do motor");
    await page.getByLabel("Quantidade").fill("2");
    await page.getByLabel("Fornecedor").fill("Fornecedor E2E");
    await page.getByLabel("Previsão de chegada").fill("2026-11-29");
    await page.getByRole("button", { name: "Registrar pedido" }).click();

    const row = page.getByRole("row").filter({ hasText: "Filtro de óleo do motor" });
    await expect(row).toContainText("Pedida");
    await row.getByRole("button", { name: "Avançar" }).click();
    await expect(row).toContainText("Recebida");
    await expectNoErrors(errors);
  });
});
