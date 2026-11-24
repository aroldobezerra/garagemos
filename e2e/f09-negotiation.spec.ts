import { expect, test } from "@playwright/test";
import {
  addItem,
  createOrder,
  expectAccessible,
  expectNoErrors,
  login,
  reload,
  visit,
  watchErrors,
} from "./helpers";

test.describe("F09 — negociar e parcelar a ordem", () => {
  test("F09-H1 aplica 10% de desconto em 2 parcelas", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    const orderId = await createOrder(page);
    await addItem(page);
    await visit(page, `/ordens-de-servico/${orderId}/pagamento`);
    await expectAccessible(page);

    await page.getByLabel("Desconto (%)").fill("10");
    await page.getByLabel("Parcelas").fill("2");
    await page.getByRole("button", { name: "Salvar negociação" }).click();

    await expect(page.getByText("R$ 216,00").first()).toBeVisible();
    await expect(page.getByText("R$ 108,00").first()).toBeVisible();
    await expect(page.getByText("Negociação salva")).toBeVisible();

    await reload(page);
    await expect(page.getByLabel("Desconto (%)")).toHaveValue("10");
    await expect(page.getByLabel("Parcelas")).toHaveValue("2");
    await expectNoErrors(errors);
  });

  test("F09-N1 desconto acima de 100 é rejeitado", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    const orderId = await createOrder(page);
    await addItem(page);
    await visit(page, `/ordens-de-servico/${orderId}/pagamento`);

    await page.getByLabel("Desconto (%)").fill("101");
    await page.getByRole("button", { name: "Salvar negociação" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Use um percentual de 0 a 100." })).toBeVisible();
    await expectNoErrors(errors);
  });
});
