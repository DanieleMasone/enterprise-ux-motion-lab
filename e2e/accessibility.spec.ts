import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function scan(page: Page, state: string) {
  await test.step(state, async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    expect(
      violations.map(({ id, helpUrl, nodes }) => ({
        id,
        helpUrl,
        targets: nodes.map(({ target, failureSummary }) => ({ target, failureSummary }))
      }))
    ).toEqual([]);
  });
}

test.use({ reducedMotion: "reduce" });

test("scans the dashboard, expanded details, and focused palette in both themes", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Operational risk queue" })).toBeVisible();
  await scan(page, "Light dashboard");

  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const row = page.getByRole("row", { name: /RISK-1038 Identity Provisioning/i });
  await row.getByRole("button", { name: /view details for identity provisioning/i }).click();
  await expect(page.locator("#RISK-1038-detail").getByText("Root cause")).toBeVisible();
  await scan(page, "Dark dashboard with expanded details");

  await page.getByRole("button", { name: /commands/i }).click();
  await expect(page.getByLabel("Command search")).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await scan(page, "Dark dashboard with focused command palette");

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Light" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: /commands/i }).click();
  await expect(page.getByLabel("Command search")).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await scan(page, "Light dashboard with focused command palette");
  await page.getByRole("searchbox", { name: "Command search" }).fill("no matching command");
  await expect(page.getByRole("dialog").getByRole("status")).toHaveText("No matching commands.");
  await scan(page, "Light command palette with no matches");
});

test("scans dashboard data states at a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");

  await page.getByRole("button", { name: "Loading" }).click();
  await expect(page.getByRole("status")).toHaveText("Refreshing verified signals.");
  await scan(page, "Mobile loading dashboard");

  await page.getByRole("button", { name: "Empty" }).click();
  await expect(page.getByText("No verified risk signals")).toBeVisible();
  await scan(page, "Mobile empty dashboard");

  await page.getByRole("button", { name: "Degraded" }).click();
  await expect(page.getByText("Telemetry delay detected", { exact: true })).toBeVisible();
  await scan(page, "Light mobile degraded dashboard");

  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await scan(page, "Dark mobile degraded dashboard");
});

test("scans the authored guides at desktop and mobile widths", async ({ page }) => {
  await page.goto("./user-guide/");
  await expect(page.getByRole("heading", { name: "User Guide", level: 1 })).toBeVisible();
  await scan(page, "Light desktop User Guide");

  await page.setViewportSize({ width: 320, height: 640 });
  await scan(page, "Light mobile User Guide with scrollable shortcuts");
  await page.goto("./engineering/");
  await expect(page.getByRole("heading", { name: "Engineering Guide", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await scan(page, "Dark mobile Engineering Guide");

  const sourceTree = page.getByLabel("Source directory structure");
  await sourceTree.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => sourceTree.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});
