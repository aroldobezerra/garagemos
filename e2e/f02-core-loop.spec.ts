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

test.describe("F02 — ciclo central da ordem de serviço", () => {
  test("F02-H1 abre, orça, aprova, envia e persiste a ordem", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    const orderId = await createOrder(page);
    await addItem(page);

    await expect(page.getByText("R$ 240,00").first()).toBeVisible();
    await expectAccessible(page);

    const approval = page.getByRole("button", { name: /Alterar aprovação do item 1/ });
    await approval.click();
    await expect(approval).toContainText("Aprovado");

    await visit(page, `/ordens-de-servico/${orderId}/envio`);
    await page.getByLabel("Destinatário").fill("cliente@example.com");
    await page.getByRole("button", { name: "Registrar envio" }).click();
    await expect(page.getByRole("list").getByText("cliente@example.com")).toBeVisible();

    await reload(page);
    await expect(page.getByRole("list").getByText("cliente@example.com")).toBeVisible();

    await visit(page, `/ordens-de-servico/${orderId}/itens`);
    await expect(page.getByText("R$ 240,00").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Alterar aprovação do item 1/ })).toContainText(
      "Aprovado",
    );
    await expectNoErrors(errors);
  });

  test("F02-E1 o subtotal acompanha quantidade e valor unitário", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    await createOrder(page);
    await addItem(page);
    await expect(page.getByText("R$ 240,00").first()).toBeVisible();
    await expectNoErrors(errors);
  });
});
