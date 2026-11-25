import { readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, login, signupOwner, visit, watchErrors } from "./helpers";

const screenDir = join(process.cwd(), "replica", "clone-screens");
const manifestPath = join(screenDir, "manifest.json");

interface ManifestEntry {
  name: string;
  route: string;
  label: string;
  width: number;
  file: string;
  bytes: number;
}

function recordShot(name: string, route: string, file: string): void {
  const current = JSON.parse(readFileSync(manifestPath, "utf8")) as ManifestEntry[];
  const entry: ManifestEntry = {
    name,
    route,
    label: "desktop",
    width: 1440,
    file,
    bytes: statSync(join(screenDir, file)).size,
  };
  const next = [...current.filter((item) => item.name !== name), entry];
  writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
}

async function shoot(page: Page, name: string, route: string): Promise<void> {
  const file = `${name}-desktop.png`;
  await page.screenshot({ path: join(screenDir, file), fullPage: true });
  recordShot(name, route, file);
}

test.describe("F13 — capturas do clone", () => {
  test("F13-H1 captura login, admin e configurações", async ({ page }) => {
    const errors = watchErrors(page);

    await visit(page, "/entrar");
    await shoot(page, "25-entrar-garagemos", "/entrar");

    await signupOwner(page);
    await shoot(page, "26-dashboard-garagemos", "/dashboard");

    await visit(page, "/admin");
    await expect(page.getByRole("heading", { name: "Painel da oficina" })).toBeVisible();
    await shoot(page, "27-admin", "/admin");

    await visit(page, "/configuracoes");
    await expect(page.getByRole("heading", { name: /Dados da oficina/ })).toBeVisible();
    await shoot(page, "28-configuracoes", "/configuracoes");

    await expectNoErrors(errors);
  });

  test("F13-H2 captura catálogo de montadoras no cadastro de veículo", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/veiculos/novo");
    await page.getByLabel("Marca", { exact: true }).fill("Toyota");
    await expect(page.locator("#modelos-marca option").first()).toHaveAttribute("value", "Corolla");
    await shoot(page, "29-veiculo-novo", "/veiculos/novo");

    await expectNoErrors(errors);
  });

  test("F13-H3 captura admin demo, CEP, placa e campos de produto", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/admin");
    await expect(page.getByRole("heading", { name: "Painel da oficina" })).toBeVisible();
    await shoot(page, "30-admin-demo", "/admin");

    await visit(page, "/configuracoes");
    await page.getByLabel("CEP").fill("01310-100");
    await expect(page.getByLabel("Rua / avenida")).toHaveValue("Avenida Paulista");
    await shoot(page, "31-configuracoes-cep", "/configuracoes");

    await visit(page, "/veiculos/novo");
    await page.getByLabel("Placa").fill("ABC1D23");
    await expect(page.getByLabel("Marca")).toHaveValue("Toyota");
    await shoot(page, "32-veiculo-placa", "/veiculos/novo");

    await visit(page, "/catalogo/produtos");
    await expect(page.getByLabel("Preço de aquisição")).toBeVisible();
    await shoot(page, "33-produtos-campos", "/catalogo/produtos");

    await expectNoErrors(errors);
  });
});
