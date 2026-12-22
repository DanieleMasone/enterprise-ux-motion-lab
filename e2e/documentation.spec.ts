import { expect, test } from "@playwright/test";
import { applyTextSpacing, auditedViewports } from "./viewports";

const guidePaths = ["user-guide", "engineering"];

test.describe("published documentation", () => {
  test("links dashboard, guides, TypeDoc, and coverage with persisted theme", async ({ page }) => {
    await page.goto("./user-guide/");

    await expect(page.getByRole("heading", { name: "User Guide", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "User guide" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: "Dashboard", exact: true })).toHaveAttribute(
      "href",
      "/enterprise-ux-motion-lab/"
    );
    await expect(page.getByRole("link", { name: "API" })).toHaveAttribute(
      "href",
      "/enterprise-ux-motion-lab/docs/"
    );
    await expect(page.getByRole("link", { name: "Coverage" })).toHaveAttribute(
      "href",
      "/enterprise-ux-motion-lab/coverage/"
    );

    await page.getByRole("button", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByRole("link", { name: "Engineering" }).click();

    await expect(page).toHaveURL(/\/engineering\/$/);
    await expect(page.getByRole("heading", { name: "Engineering Guide", level: 1 })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("link", { name: "Engineering" })).toHaveAttribute("aria-current", "page");
  });

  test("keeps both guides readable on desktop and mobile", async ({ page }) => {
    for (const path of guidePaths) {
      for (const viewport of auditedViewports) {
        const { width } = viewport;
        await page.setViewportSize(viewport);
        await page.goto(`./${path}/`);

        await expect(page.getByRole("main")).toBeVisible();
        await expect(page.getByRole("navigation", { name: /sections/i })).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Project resources" })).toBeVisible();

        const overflow = await page.evaluate(() => {
          const documentWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
          const main = document.querySelector<HTMLElement>(".documentation-main");

          return {
            documentOverflowX: documentWidth - window.innerWidth,
            mainRight: main?.getBoundingClientRect().right ?? 0
          };
        });

        expect(overflow.documentOverflowX, `${path} should not overflow at ${width}px`).toBeLessThanOrEqual(1);
        expect(overflow.mainRight, `${path} content should fit at ${width}px`).toBeLessThanOrEqual(width + 1);
      }
    }
  });

  test("bypasses guide navigation and scrolls the shortcuts table by keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("./user-guide/");

    await expect(page.getByRole("heading", { name: "User Guide", level: 1 })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();

    const table = page.getByRole("region", { name: "Dashboard keyboard shortcuts" });
    await table.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  });

  test("reflows both guides with custom text spacing at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of guidePaths) {
      await page.goto(`./${path}/`);
      await expect(page.getByRole("main")).toBeVisible();
      await applyTextSpacing(page);
      expect(await page.locator("html").evaluate((element) => element.scrollWidth)).toBe(320);
    }
  });
});
