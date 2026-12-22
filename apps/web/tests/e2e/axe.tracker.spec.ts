import { test } from "@playwright/test";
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
