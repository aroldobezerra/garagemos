import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoErrors, login, visit, watchErrors } from "./helpers";

test.describe("F03 — buscar ordem rapidamente", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await visit(page, "/ordens-de-servico");
  });

  test("F03-H1 busca pelo número da ordem", async ({ page }) => {
    const errors = watchErrors(page);
    await page.getByPlaceholder("Número, placa, cliente ou situação").fill("0402");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page.getByRole("row").filter({ hasText: "OS-0402" })).toHaveCount(1);
    await expectAccessible(page);
    await expectNoErrors(errors);
  });

  test("F03-H2 busca pela placa do veículo", async ({ page }) => {
    const errors = watchErrors(page);
    await page.getByPlaceholder("Número, placa, cliente ou situação").fill("ABC1D23");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page.getByRole("row").filter({ hasText: "OS-0402" })).toHaveCount(1);
    await expectNoErrors(errors);
  });

  test("F03-N1 termo inexistente mostra estado vazio", async ({ page }) => {
    const errors = watchErrors(page);
    await page.getByPlaceholder("Número, placa, cliente ou situação").fill("NAO-EXISTE-123");
    await page.getByRole("button", { name: "Buscar" }).click();
    await expect(page.getByText("Nenhuma ordem encontrada")).toBeVisible();
    await expectNoErrors(errors);
  });
});
