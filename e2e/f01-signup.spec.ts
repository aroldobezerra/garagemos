import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoErrors, visit, waitForHydration, watchErrors } from "./helpers";

test.describe("F01 — criar conta e vincular oficina", () => {
  test("F01-H1 cria a conta e abre o painel", async ({ page }) => {
    const errors = watchErrors(page);
    await visit(page, "/comecar");
    await expectAccessible(page);

    await page.getByLabel("Nome da oficina").fill("Oficina E2E");
    await page.getByLabel("E-mail").fill("e2e@example.com");
    await page.getByLabel("Telefone / WhatsApp").fill("(11) 98888-1234");
    await page.getByLabel("CPF ou CNPJ").fill("12345678000195");
    await page.getByLabel("Senha").fill("Senha@123");
    await page.getByRole("button", { name: "Criar conta e começar" }).click();

    await page.waitForURL("**/dashboard");
    await waitForHydration(page);
    await expect(page.getByText("Oficina E2E").first()).toBeVisible();
    await expectNoErrors(errors);
  });

  test("F01-E1 e-mail inválido não cria a conta", async ({ page }) => {
    const errors = watchErrors(page);
    await visit(page, "/comecar");
    await page.getByLabel("Nome da oficina").fill("Oficina E2E");
    await page.getByLabel("E-mail").fill("sem-arroba");
    await page.getByLabel("Telefone / WhatsApp").fill("(11) 98888-1234");
    await page.getByLabel("CPF ou CNPJ").fill("12345678000195");
    await page.getByLabel("Senha").fill("Senha@123");
    await page.getByRole("button", { name: "Criar conta e começar" }).click();

    await expect(page.getByRole("alert").filter({ hasText: "Informe um e-mail válido." })).toBeVisible();
    expect(page.url()).toContain("/comecar");
    await expectNoErrors(errors);
  });
});
