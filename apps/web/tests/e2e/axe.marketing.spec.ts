import { test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe-helper";

// Marketing landing renders for unauthenticated visitors at /, so
// override the default authed storageState used by the chromium project.
test.use({ storageState: { cookies: [], origins: [] } });

test("marketing landing has no axe violations", async ({ page }) => {
  // The hero and the app mock-up in it fade in. Axe measures colors as they
  // are at that moment, so mid-fade text reads fainter than it is: the hero's
  // first line failed about 1 run in 7, and the faint text in the mock-up was
  // never judged. Reduced motion shows the page in its final state.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  // Wait for networkidle (fonts, etc.) before the scan.
  await page.waitForLoadState("networkidle");
  await expectNoAxeViolations(page, "/");
});
