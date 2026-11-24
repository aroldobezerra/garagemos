import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoErrors,
  login,
  reload,
  signupOwner,
  visit,
  waitForHydration,
  watchErrors,
} from "./helpers";

test.describe("F12 — admin, identidade da oficina e catálogo", () => {
  test("F12-H1 o dona abre o painel e convida um membro", async ({ page }) => {
    const errors = watchErrors(page);
    await signupOwner(page);

    await visit(page, "/admin");
    await expectAccessible(page);
    await expect(page.getByRole("heading", { name: "Painel da oficina" })).toBeVisible();
    await expect(page.getByText("Oficina Admin E2E").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Admin" })).toBeVisible();

    await page.getByLabel("Nome").fill("Maria Oficina");
    await page.getByLabel("E-mail").fill("maria@example.com");
    await page.getByLabel("Perfil").last().selectOption("technician");
    await page.getByRole("button", { name: "Enviar convite" }).click();

    await expect(page.getByText("Maria Oficina")).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Convite registrado");
    await expectNoErrors(errors);
  });

  test("F12-H2 quem não é dono vê acesso restrito", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/admin");
    await expectAccessible(page);
    await expect(page.getByRole("heading", { name: "Acesso restrito" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Voltar ao painel" })).toBeVisible();
    await expectNoErrors(errors);
  });

  test("F12-H3 endereço e logotipo persistem em configurações", async ({ page }) => {
    const errors = watchErrors(page);
    await signupOwner(page, "config-e2e@example.com");

    await visit(page, "/configuracoes");
    await expectAccessible(page);
    await page.getByLabel("CEP").fill("01310-100");
    await page.getByLabel("Rua / avenida").fill("Avenida Paulista");
    await page.getByLabel("Número").fill("1000");
    await page.getByLabel("Cidade").fill("São Paulo");
    await page.getByLabel("UF").fill("SP");
    await page.getByRole("button", { name: "Salvar dados da oficina" }).click();

    await expect(page.getByRole("status")).toContainText("Dados da oficina salvos.");
    await reload(page);
    await expect(page.getByLabel("CEP")).toHaveValue("01310-100");
    await expect(page.getByLabel("Rua / avenida")).toHaveValue("Avenida Paulista");
    await expectNoErrors(errors);
  });

  test("F12-H4 marca sugere modelos e mantém digitação livre", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/veiculos/novo");
    await expectAccessible(page);
    const clients = page.getByLabel("Cliente", { exact: true });
    await clients.fill("Marina Costa");

    await page.getByLabel("Marca").fill("Toyota");
    await expect(page.locator("#modelos-marca option").first()).toHaveAttribute("value", "Corolla");
    await page.getByLabel("Modelo", { exact: true }).fill("Corolla");
    await page.getByLabel("Placa").fill("XYZ9K88");
    await page.getByLabel("Ano de fabricação").fill("2022");
    await page.getByLabel("Ano do modelo").fill("2023");
    await page.getByRole("button", { name: "Salvar veículo" }).click();

    await page.waitForURL(/\/ordens-de-servico\/novo\?/);
    await waitForHydration(page);
    await expect(page.getByLabel("Veículo", { exact: true })).toBeVisible();
    await expectNoErrors(errors);
  });
});
