import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoErrors,
  login,
  reload,
  watchErrors,
} from "./helpers";

test.describe("F11 — tema escuro", () => {
  test("F11-H1 alterna o tema e mantém a preferência", async ({ page }) => {
    const errors = watchErrors(page);
    await login(page);
    await expectAccessible(page);

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const sidebarWidth = await page
      .locator("#menu-principal")
      .evaluate((node) => node.getBoundingClientRect().width);
    expect(sidebarWidth).toBeLessThan(200);

    await page.getByRole("button", { name: "Ativar tema escuro" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "Ativar tema claro" })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);

    await reload(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "Ativar tema claro" })).toBeVisible();

    await page.getByRole("button", { name: "Ativar tema claro" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expectNoErrors(errors);
  });
});
