import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoErrors,
  login,
  loginTechnician,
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
    await loginTechnician(page);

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

  test("F12-H5 a conta demo entra no painel de administração", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/admin");
    await expectAccessible(page);
    await expect(page.getByRole("heading", { name: "Painel da oficina" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Admin" })).toBeVisible();
    await expectNoErrors(errors);
  });

  test("F12-H6 o CEP preenche o endereço da oficina", async ({ page }) => {
    const errors = watchErrors(page);
    await signupOwner(page, "cep-e2e@example.com");

    await visit(page, "/configuracoes");
    await expectAccessible(page);
    await page.getByLabel("CEP").fill("01310-100");
    await expect(page.getByLabel("Rua / avenida")).toHaveValue("Avenida Paulista");
    await expect(page.getByLabel("Bairro")).toHaveValue("Bela Vista");
    await expect(page.getByLabel("Cidade")).toHaveValue("São Paulo");
    await expect(page.getByLabel("UF")).toHaveValue("SP");
    await expect(page.getByLabel("Código IBGE")).toHaveValue("3550308");
    await expectNoErrors(errors);
  });

  test("F12-H7 a placa preenche os dados locais do veículo", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/veiculos/novo");
    await expectAccessible(page);
    await page.getByLabel("Placa").fill("ABC1D23");
    await expect(page.getByLabel("Marca")).toHaveValue("Toyota");
    await expect(page.getByLabel("Modelo", { exact: true })).toHaveValue("Corolla XEi");
    await expect(page.getByLabel("Ano de fabricação")).toHaveValue("2021");
    await expect(page.getByLabel("Ano do modelo")).toHaveValue("2022");
    await expect(page.getByLabel("Combustível")).toHaveValue("Flex");
    await expect(page.getByText(/Dados locais de demonstração preenchidos/)).toBeVisible();
    await expectNoErrors(errors);
  });

  test("F12-H8 o produto registra aquisição, venda e estoque mínimo", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/catalogo/produtos");
    await expectAccessible(page);
    await page.getByLabel("Código").fill("PROD-E2E");
    await page.getByLabel("Nome").fill("Sensor de temperatura");
    await page.getByLabel("Preço de aquisição").fill("20,00");
    await page.getByLabel("Preço de venda").fill("60,00");
    await page.getByLabel("Estoque atual").fill("8");
    await page.getByLabel("Estoque mínimo").fill("2");
    await page.getByRole("button", { name: "Adicionar produto" }).click();

    const row = page.getByRole("row", { name: /PROD-E2E/ });
    await expect(row).toContainText("R$ 20,00");
    await expect(row).toContainText("R$ 60,00");
    await expect(row).toContainText("2 un.");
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
