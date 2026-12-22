import { expect, test, type Page } from "@playwright/test";
import { applyTextSpacing, auditedViewports } from "./viewports";

async function openCommandPaletteWithShortcut(page: Page) {
  await expect(page.getByRole("button", { name: /commands/i })).toBeVisible();
  await page.keyboard.down("Control");
  await page.keyboard.press("KeyK");
  await page.keyboard.up("Control");

  const dialog = page.getByRole("dialog", { name: /command palette/i });
  await expect(dialog).toBeVisible();

  return dialog;
}

test.describe("risk operations dashboard", () => {
  test("loads the operational surface", async ({ page }) => {
    await page.goto("./");

    await expect(page.getByRole("heading", { name: "Operational risk queue" })).toBeVisible();
    await expect(page.locator(".kpi-card")).toHaveCount(4);
    await expect(page.getByRole("table", { name: /dense anomaly and risk signal table/i })).toBeVisible();
    await expect(page.getByText("Payments Gateway")).toBeVisible();
  });

  test("opens, searches, executes, and closes the command palette from the keyboard", async ({ page }) => {
    await page.goto("./");

    const dialog = await openCommandPaletteWithShortcut(page);

    const search = page.getByLabel("Command search");
    await expect(search).toBeFocused();
    await search.fill("critical");
    await expect(page.getByRole("button", { name: /show critical risks/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await openCommandPaletteWithShortcut(page);
    await page.getByLabel("Command search").fill("density");
    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Comfortable" })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: /commands/i }).click();
    await page.getByLabel("Command search").fill("focus risk");
    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect(page.getByLabel("Search risks")).toBeFocused();
  });

  test("persists theme and density state", async ({ page }) => {
    await page.goto("./");

    await page.getByRole("button", { name: "Dark" }).click();
    await page.getByRole("button", { name: "Comfortable" }).click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-density", "comfortable");

    await page.reload();

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-density", "comfortable");
    await expect(page.getByRole("heading", { name: "Operational risk queue" })).toBeVisible();
  });

  test("filters records and discloses detail context", async ({ page }) => {
    await page.goto("./");

    await page.getByLabel("Search risks").fill("identity");
    await expect(page.getByText("Identity Provisioning")).toBeVisible();
    await expect(page.getByText("Payments Gateway")).toBeHidden();

    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText("Payments Gateway")).toBeVisible();

    const identityRow = page.getByRole("row", { name: /RISK-1038 Identity Provisioning/i });
    await identityRow.getByRole("button", { name: /view details for identity provisioning/i }).click();

    const identityDetail = page.locator("#RISK-1038-detail");
    await expect(identityDetail.getByText("Root cause")).toBeVisible();
    await expect(identityDetail.getByText(/partner import job is retrying stale entitlement bundles/i)).toBeVisible();
    await expect(identityDetail.getByText("Recommended action")).toBeVisible();
    await expect(identityDetail.getByText("Audit context")).toBeVisible();
  });

  test("keeps loading, empty, and degraded states usable", async ({ page }) => {
    await page.goto("./");

    await page.getByRole("button", { name: "Loading" }).click();
    await expect(page.getByRole("status")).toHaveText("Refreshing verified signals.");

    await page.getByRole("button", { name: "Empty" }).click();
    await expect(page.getByText("No verified risk signals")).toBeVisible();
    await expect(page.getByLabel("Search risks")).toBeVisible();

    await page.getByRole("button", { name: "Degraded" }).click();
    await expect(page.getByText("Telemetry delay detected", { exact: true })).toBeVisible();
    await expect(page.getByText("Payments Gateway")).toBeVisible();
  });

  test("isolates the modal and recovers focus when a command removes the opener", async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 320 });
    await page.goto("./");

    const launcher = page.getByRole("button", { name: /commands/i });
    const opener = page.getByRole("button", { name: /hide details for payments gateway/i });
    await opener.focus();
    const dialog = await openCommandPaletteWithShortcut(page);
    const search = dialog.getByLabel("Command search");
    const close = dialog.getByRole("button", { name: "Close command palette" });

    await expect(search).toBeFocused();
    await expect(page.locator(".app-shell")).toHaveAttribute("inert", "");
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
    await page.locator(".app-shell input").evaluate((input) => (input as HTMLInputElement).focus());
    await expect(search).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    const last = dialog.getByRole("button", { name: /expand top risk/i });
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
    await page.keyboard.press("Control+k");
    await expect(search).toBeFocused();
    await search.fill("cycle");
    await page.keyboard.press("Enter");
    await expect(launcher).toBeFocused();
    await expect(page.getByRole("main").getByRole("status")).toHaveText("Refreshing verified signals.");

    await launcher.click();
    await expect(search).toHaveValue("");
    await page.mouse.click(2, 2);
    await expect(launcher).toBeFocused();
    await expect(dialog).toHaveCount(0);
  });

  test("bypasses navigation, announces results, and supports keyboard table scrolling at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("./");

    await expect(page.getByRole("heading", { name: "Operational risk queue", level: 1 })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();

    const search = page.getByRole("searchbox", { name: "Search risks" });
    const status = page.getByRole("status");
    await search.fill("no matching service");
    await expect(status).toHaveText("0 visible signals.");
    await page.getByRole("button", { name: "Clear filters" }).last().click();
    await expect(search).toBeFocused();
    await expect(status).not.toHaveText("0 visible signals.");

    const table = page.getByRole("region", { name: "Dense anomaly and risk signal table" });
    await table.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);

    const disclosure = page.getByRole("button", { name: /view details for identity provisioning/i });
    await disclosure.focus();
    await page.keyboard.press("Enter");
    const detail = page.locator("#RISK-1038-detail");
    await expect(detail).toBeVisible();
    const { left, right, scrollLeft } = await detail.evaluate((element) => {
      const { left, right } = element.getBoundingClientRect();
      return { left, right, scrollLeft: element.closest(".risk-table-shell")?.scrollLeft ?? 0 };
    });
    expect(scrollLeft).toBeGreaterThan(0);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(320);

    await applyTextSpacing(page);
    expect(await page.locator("html").evaluate((element) => element.scrollWidth)).toBe(320);
  });

  test("keeps responsive layouts readable without page-level horizontal overflow", async ({ page }) => {
    for (const { width, height } of auditedViewports) {
      await page.setViewportSize({ width, height });
      await page.goto("./");

      await expect(page.getByRole("heading", { name: "Operational risk queue" })).toBeVisible();

      const layout = await page.evaluate(() => {
        const tableShell = document.querySelector<HTMLElement>(".risk-table-shell");
        const filters = document.querySelector<HTMLElement>(".filters");
        const summary = document.querySelector<HTMLElement>(".dashboard__summary");
        const documentWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);

        return {
          documentOverflowX: documentWidth - window.innerWidth,
          filterRight: filters?.getBoundingClientRect().right ?? 0,
          summaryRight: summary?.getBoundingClientRect().right ?? 0,
          tableShellScrolls: tableShell ? tableShell.scrollWidth > tableShell.clientWidth : false
        };
      });

      expect(layout.documentOverflowX, `${width}px viewport should not overflow the page`).toBeLessThanOrEqual(1);
      expect(layout.filterRight, `${width}px filters should fit viewport`).toBeLessThanOrEqual(width + 1);
      expect(layout.summaryRight, `${width}px KPI summary should fit viewport`).toBeLessThanOrEqual(width + 1);

      if (width <= 1024) {
        expect(layout.tableShellScrolls, `${width}px table should scroll inside its shell`).toBe(true);

        const detailLayout = await page.locator(".risk-detail").evaluate((element) => {
          const detail = element as HTMLElement;
          const rect = detail.getBoundingClientRect();

          return {
            right: rect.right,
            clientWidth: detail.clientWidth,
            scrollWidth: detail.scrollWidth
          };
        });

        expect(detailLayout.right, `${width}px detail panel should fit the visible table shell`).toBeLessThanOrEqual(
          width + 1
        );
        expect(
          detailLayout.scrollWidth - detailLayout.clientWidth,
          `${width}px detail panel text should wrap instead of clipping`
        ).toBeLessThanOrEqual(1);
      }

      if (width === 1440 || width === 1024 || width === 390) {
        const dialog = await openCommandPaletteWithShortcut(page);
        await expect(page.locator(".command-palette__dialog")).toHaveCSS("opacity", "1");
        await page.locator(".command-palette__results").evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        });
        const dialogBox = await page.locator(".command-palette__dialog").boundingBox();
        const lastActionBox = await page.getByRole("button", { name: /expand top risk/i }).boundingBox();

        expect(dialogBox?.x ?? -1, `${width}px dialog should start inside viewport`).toBeGreaterThanOrEqual(0);
        expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0), `${width}px dialog should end inside viewport`).toBeLessThanOrEqual(
          width
        );
        expect(
          (lastActionBox?.y ?? 0) + (lastActionBox?.height ?? 0),
          `${width}px final command should be fully reachable by scrolling`
        ).toBeLessThanOrEqual((dialogBox?.y ?? 0) + (dialogBox?.height ?? 0));

        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    }
  });
});
