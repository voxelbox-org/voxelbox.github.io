import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const routes = ["about", "business-launch", "contact", "privacy", "services"];
const preview = "http://127.0.0.1:4173";
const publicSite = "https://voxelbox.org";

function mainTag(html) {
  const matches = html.match(/<main\b[^>]*>/gi) ?? [];
  assert.equal(matches.length, 1, "Expected one main landmark");
  return matches[0];
}

async function focusCheck(browser, origin, route, expectedFocus, original) {
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1000, height: 800 } });
  try {
    const url = origin + "/" + route;
    if (original) {
      await page.route(url, handler => handler.fulfill({ contentType: "text/html", body: original }));
    }
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });
    assert.equal(response.status(), 200);
    assert.equal(new URL(page.url()).pathname, "/" + route);
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus").getAttribute("href"), "#main", route + " first keyboard stop");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash === "#main", undefined, { timeout: 5000 });
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("main#main")), expectedFocus,
                 route + " main landmark receives focus");
    if (expectedFocus) {
      assert.equal(await page.locator("main#main").getAttribute("tabindex"), "-1", route + " stays outside the Tab order");
    }
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {});
try {
  for (let attempt = 0; attempt < 30; attempt++) {
    try { if ((await fetch(preview + "/home")).ok) break; } catch {}
    await delay(250);
  }
  await focusCheck(browser, preview, "home", true);
  const changed = [];
  for (const route of routes) {
    const filename = route + ".html";
    const original = execFileSync("git", ["show", process.env.BASE + ":" + filename], { encoding: "utf8" });
    const before = mainTag(original);
    const after = mainTag(readFileSync(filename, "utf8"));
    if (before === after || !/\btabindex\s*=/.test(before + after)) continue;
    if (!/\btabindex\s*=/.test(before)) await focusCheck(browser, preview, route, false, original);
    await focusCheck(browser, preview, route, true);
    changed.push(route);
    console.log("Preview keyboard navigation passed for /" + route);
  }
  if (process.env.PUBLIC_CHECK === "true" && changed.length) {
    const deadline = Date.now() + 8 * 60 * 1000;
    while (true) {
      try {
        for (const route of changed) await focusCheck(browser, publicSite, route, true);
        console.log("Public keyboard navigation passed for " + changed.join(", "));
        break;
      } catch (error) {
        if (Date.now() >= deadline) throw error;
        await delay(15000);
      }
    }
  }
} finally {
  await browser.close();
}
