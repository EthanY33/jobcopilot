// node open.mjs <path> [google|github]: signs in through the login page, opens the
// path, prints what's on it with any browser error, and saves a screenshot.
import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../../../apps/web/package.json", import.meta.url))("@playwright/test");

const [path = "/dashboard", provider = "google"] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.setDefaultTimeout(120_000); // the dev server compiles a page the first time it's opened
page.on("pageerror", (error) => console.log("page error:", error.message));
page.on("console", (message) => message.type() === "error" && console.log("console error:", message.text().split("\n")[0]));

await page.goto("http://localhost:3000/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: new RegExp(provider, "i") }).click();
await page.waitForURL(/\/(dashboard|login\?error=.*)$/);
if (provider === "google") await page.goto(`http://localhost:3000${path}`);
await page.waitForLoadState("networkidle");
await page.waitForTimeout(1000); // the count-up and fade-in animations
await page.screenshot({ path: "/tmp/jobcopilot.png" });
console.log(`${page.url()}\n\n${await page.locator("body").innerText()}\n\nScreenshot: /tmp/jobcopilot.png`);
await browser.close();
