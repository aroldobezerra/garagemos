import { expect, test } from "@playwright/test";
import { addItem, createOrder, expectAccessible, expectNoErrors, login, reload, visit, watchErrors } from "./helpers";

test.describe("F15 — ajustes do feedback: empresa, CEP, PF/PJ, edição e impressão", () => {
  test("F15-H1 o botão de salvar da empresa fica no cabeçalho e persiste", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/configuracoes");
    await expectAccessible(page);
    await page.getByLabel("Nome da oficina").fill("Oficina Horizonte Ajustada");
    await page.getByRole("button", { name: "Salvar dados da oficina" }).click();
    await expect(page.getByRole("status")).toContainText("Dados da oficina salvos.");

    await reload(page);
    await expect(page.getByLabel("Nome da oficina")).toHaveValue("Oficina Horizonte Ajustada");
    await expectNoErrors(errors);
  });

  test("F15-H2 o CEP preenche o endereço do cliente com máscara", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/clientes/novo");
    await expectAccessible(page);
    await page.getByRole("tab", { name: "Endereço" }).click();
    await page.getByLabel("CEP").fill("01310100");

    await expect(page.getByLabel("CEP")).toHaveValue("01310-100");
    await expect(page.getByLabel("Rua / avenida")).toHaveValue("Avenida Paulista");
    await expect(page.getByLabel("Bairro")).toHaveValue("Bela Vista");
    await expect(page.getByLabel("Cidade")).toHaveValue("São Paulo");
    await expect(page.getByLabel("UF")).toHaveValue("SP");
    await expect(page.getByText("Endereço preenchido pelo CEP.")).toBeVisible();
    await expectNoErrors(errors);
  });

  test("F15-H3 PF e PJ trocam campos e as abas navegam de verdade", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/clientes/novo");
    await expectAccessible(page);
    await expect(page.getByLabel("CPF")).toBeVisible();
    await expect(page.getByLabel("RG")).toBeVisible();
    await expect(page.getByLabel("Inscrição estadual")).toBeHidden();

    await page.getByLabel("Tipo de pessoa").selectOption("pj");
    await expect(page.getByLabel("Razão social")).toBeVisible();
    await expect(page.getByLabel("CNPJ")).toBeVisible();
    await expect(page.getByLabel("Inscrição estadual")).toBeVisible();
    await expect(page.getByLabel("Inscrição municipal")).toBeVisible();
    await expect(page.getByLabel("ICMS")).toBeVisible();
    await expect(page.getByLabel("RG")).toBeHidden();

    await page.getByLabel("CNPJ").fill("12345678900");
    await page.getByRole("button", { name: "Salvar cliente" }).click();
    await expect(page.getByText("Informe um CNPJ com 14 dígitos.")).toBeVisible();

    await page.getByRole("tab", { name: "Contatos" }).click();
    await expect(page.getByRole("tab", { name: "Contatos" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("E-mail")).toBeVisible();
    await page.getByRole("tab", { name: "Contatos" }).press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Endereço" })).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/#endereco$/);
    await expectNoErrors(errors);
  });

  test("F15-H4 a lista de clientes abre a edição e salva sem duplicar", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/clientes");
    await expectAccessible(page);
    await page.getByRole("link", { name: "Editar Marina Costa" }).click();
    await expect(page).toHaveURL(/\/clientes\/novo\?cliente=cli_1/);
    await expect(page.getByRole("heading", { name: "Editar cliente" })).toBeVisible();
    await expect(page.getByLabel("Nome completo")).toHaveValue("Marina Costa");

    await page.getByLabel("Nome completo").fill("Marina Costa Atualizada");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.waitForURL("**/clientes");
    await expect(page.getByRole("row", { name: /Marina Costa Atualizada/ })).toBeVisible();
    await expect(page.getByRole("row", { name: /Marina Costa Atualizada/ })).toHaveCount(1);
    await expectNoErrors(errors);
  });

  test("F15-H5 a ordem abre a edição e persiste os dados básicos", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    const id = await createOrder(page);

    await visit(page, `/ordens-de-servico/${id}`);
    await expectAccessible(page);
    await page.getByRole("link", { name: "Editar", exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`/ordens-de-servico/${id}/editar`));
    await expect(page.getByRole("heading", { name: "Editar ordem de serviço" })).toBeVisible();
    await expect(page.getByLabel("Descrição para o cliente")).toHaveValue(
      "Revisão e troca de óleo com atenção aos freios.",
    );

    await page.getByLabel("Descrição para o cliente").fill("Descrição revisada da ordem.");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.waitForURL(new RegExp(`/ordens-de-servico/${id}$`));
    await expect(page.getByText("Descrição revisada da ordem.")).toBeVisible();
    await expectNoErrors(errors);
  });

  test("F15-H6 a impressão gera uma OS padrão com logo e somente o documento", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);

    await visit(page, "/configuracoes");
    await page.getByLabel("Logotipo").setInputFiles({
      name: "logotipo.png",
      mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/AL+q2MAAAAASUVORK5CYII=", "base64"),
    });
    await page.getByRole("button", { name: "Salvar dados da oficina" }).click();
    await expect(page.getByRole("status")).toContainText("Dados da oficina salvos.");

    const id = await createOrder(page);
    await addItem(page);

    await visit(page, `/ordens-de-servico/${id}/impressao`);
    await expectAccessible(page);
    await expect(page.getByRole("heading", { name: "Ordem de serviço" })).toBeVisible();
    await expect(page.getByText("Oficina Horizonte")).toBeVisible();
    await expect(page.getByRole("img", { name: /Logotipo de Oficina Horizonte/ })).toBeVisible();
    await expect(page.getByText("Marina Costa")).toBeVisible();
    await expect(page.getByText(/ABC1D23/)).toBeVisible();
    await expect(page.getByText("Troca de óleo e filtro — revisão completa")).toBeVisible();
    await expect(page.getByText("Total: R$ 240,00")).toBeVisible();
    await expect(page.getByText("Assinatura da oficina")).toBeVisible();
    await expect(page.getByText("Assinatura do cliente")).toBeVisible();

    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("button", { name: "Imprimir ordem" })).toBeHidden();
    await expect(page.getByRole("heading", { name: "Ordem de serviço" })).toBeVisible();
    await expectNoErrors(errors);
  });
});
