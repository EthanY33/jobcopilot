import { expect, test } from "@playwright/test";
import { APPLICATION_STATUSES } from "@jobcopilot/shared";
import { expectNoAxeViolations } from "./axe-helper";

test("tracker has no axe violations", async ({ page }) => {
  await page.goto("/tracker");
  await page.waitForLoadState("networkidle");
  await expectNoAxeViolations(page, "/tracker");
});

// Dark is the default, so the test above never sees the light theme. Faint text
// that passes on the dark background can still be too faint on the light one.
test("tracker has no axe violations in the light theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("theme", "light"));
  await page.goto("/tracker");
  await page.waitForLoadState("networkidle");
  await expectNoAxeViolations(page, "/tracker (light)");
});

test("tracker columns stay side by side, and the board scrolls instead of the page", async ({ page }) => {
  // A card in every column, whatever is in the database.
  await page.route("**/api/applications", (route) =>
    route.fulfill({
      json: APPLICATION_STATUSES.map((status) => ({
        id: status,
        status,
        lastActivityAt: "2026-01-01T12:00:00Z",
        jobPosting: { title: `Engineer (${status})`, company: "Acme" },
      })),
    }),
  );
  await page.goto("/tracker");
  // From a column's label up to the column, like in google-referral.spec.ts.
  const columns = page.locator("div.uppercase").locator("xpath=ancestor::div[2]");
  await expect(columns).toHaveCount(APPLICATION_STATUSES.length);

  for (const width of [1024, 1280, 1440, 1600, 1750, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const gaps = await columns.evaluateAll((els) =>
      els.slice(1).map((el, i) => el.getBoundingClientRect().left - els[i]!.getBoundingClientRect().right),
    );
    expect(Math.min(...gaps), `smallest gap between columns at ${width}px`).toBeGreaterThan(0);
    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth, `width of the page at ${width}px`).toBeLessThanOrEqual(width);
  }

  // In a wide window all seven fit, so the last one is in view without scrolling.
  // In a narrow one it's out of view, until somebody tabs to its card.
  const inView = { ratio: 0.99, timeout: 5_000 };
  await page.setViewportSize({ width: 1750, height: 800 });
  await expect(columns.last()).toBeInViewport(inView);
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(columns.last()).not.toBeInViewport();
  await page.getByRole("button", { name: "Move Engineer (ghosted)" }).focus();
  await expect(columns.last()).toBeInViewport(inView);
});
