import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { DEMO_LOGIN_EMAIL, DEMO_TECHNICIAN_EMAIL } from "../lib/demo-account";

export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

export async function expectNoErrors(errors: string[]): Promise<void> {
  expect(errors, "erros de console, runtime ou respostas 5xx").toEqual([]);
}

export async function expectAccessible(page: Page): Promise<void> {
  const result = await new AxeBuilder({ page }).analyze();
  expect(
    result.violations.map((violation) => `${violation.id}: ${violation.help}`),
    "violações de acessibilidade",
  ).toEqual([]);
}

export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const node = document.querySelector("main *");
      return !!node && Object.keys(node).some((key) => key.startsWith("__reactProps$"));
    },
    null,
    { timeout: 30_000 },
  );
}

export async function visit(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await waitForHydration(page);
}

export async function reload(page: Page): Promise<void> {
  await page.reload();
  await waitForHydration(page);
}

export async function login(page: Page, email = DEMO_LOGIN_EMAIL): Promise<void> {
  await visit(page, "/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("123456");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL("**/dashboard");
  await waitForHydration(page);
}

/** Membro sem permissão de dono, usado para verificar a tela de acesso restrito. */
export async function loginTechnician(page: Page): Promise<void> {
  await login(page, DEMO_TECHNICIAN_EMAIL);
}

/** Cria uma conta própria de testes: o onboarding sempre gera um membro owner. */
export async function signupOwner(page: Page, email = "owner-e2e@example.com"): Promise<void> {
  await visit(page, "/comecar");
  await page.getByLabel("Nome da oficina").fill("Oficina Admin E2E");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Telefone / WhatsApp").fill("(11) 98888-4321");
  await page.getByLabel("CPF ou CNPJ").fill("12345678000195");
  await page.getByLabel("Senha").fill("Senha@123");
  await page.getByRole("button", { name: "Criar conta e começar" }).click();
  await page.waitForURL("**/dashboard");
  await waitForHydration(page);
}

export async function createOrder(page: Page): Promise<string> {
  await visit(page, "/ordens-de-servico/novo");
  const client = page.getByLabel("Cliente", { exact: true });
  const vehicle = page.getByLabel("Veículo", { exact: true });
  const responsible = page.getByLabel("Responsável", { exact: true });
  const situation = page.getByLabel("Situação", { exact: true });
  const location = page.getByLabel("Localização", { exact: true });

  await expect(client.locator("option")).toHaveCount(4);
  await client.selectOption({ label: "Marina Costa" });
  await expect(vehicle.locator('option[value="veh_1"]')).toHaveCount(1);
  await vehicle.selectOption("veh_1");
  await expect(responsible.locator("option")).toHaveCount(6);
  await responsible.selectOption({ label: "João Ribeiro" });
  await situation.selectOption({ label: "Recepção" });
  await location.selectOption({ label: "Bancada 1" });
  await page.getByLabel("Quilometragem").fill("51.300");
  await page.getByLabel("Previsão de entrega").fill("2026-11-28T17:00");
  await page
    .getByLabel("Descrição para o cliente")
    .fill("Revisão e troca de óleo com atenção aos freios.");

  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await page.waitForURL(/\/ordens-de-servico\/os_[^/]+\/itens/);
  await waitForHydration(page);
  return page.url().split("/")[4]!;
}

export async function addItem(
  page: Page,
  description = "Troca de óleo e filtro — revisão completa",
): Promise<void> {
  const responsible = page.getByLabel("Responsável", { exact: true });
  const sector = page.getByLabel("Setor", { exact: true });
  await page.getByLabel("Qtd.", { exact: true }).fill("2");
  await page.getByLabel("Descrição", { exact: true }).fill(description);
  await expect(sector.locator("option")).toHaveCount(5);
  await responsible.selectOption({ label: "João Ribeiro" });
  await sector.selectOption({ label: "Mecânica" });
  await page.getByLabel("Valor unitário", { exact: true }).fill("120,00");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await expect(
    page.getByRole("button", { name: /Alterar aprovação do item 1/ }),
  ).toBeVisible();
}
