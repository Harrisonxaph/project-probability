import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { existsSync } from "node:fs";
import { chromium, webkit } from "playwright";

const directory = resolve("dist");
const worker = await readFile(resolve(directory, "sw.js"), "utf8");
const revisionPattern = /const coreVersion = "[a-f0-9]+";/;
assert.match(worker, revisionPattern);
let revision = 1;
let runtimeRequests = 0;
let signalActivation;
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
};
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  if (!pathname.startsWith("/academy/")) {
    response.writeHead(404).end();
    return;
  }
  if (pathname === "/academy/activated") {
    response.writeHead(204).end();
    signalActivation?.();
    return;
  }
  const path = resolve(
    directory,
    pathname.slice("/academy/".length) || "index.html",
  );
  if (!path.startsWith(directory + sep)) {
    response.writeHead(404).end();
    return;
  }
  try {
    let content = await readFile(path);
    if (path.endsWith("sw.js")) {
      content =
        revision === 1
          ? worker
          : worker.replace(
              revisionPattern,
              'const coreVersion = "222222222222";',
            ) +
            "\nself.addEventListener('activate', event => event.waitUntil(fetch('activated')));";
    }
    if (path.endsWith("index.html"))
      content = content
        .toString()
        .replace("<html ", `<html data-release-fixture="${revision}" `);
    if (path.includes(sep + "python" + sep)) runtimeRequests++;
    response
      .writeHead(200, {
        "Content-Type": mime[extname(path)] ?? "application/octet-stream",
        "Cache-Control": "no-cache",
      })
      .end(content);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const app = origin + "/academy/";
const runtimeFile = app + "python/pyodide-lock.json";

try {
  for (const engine of [chromium, ...(process.env.WEBKIT ? [webkit] : [])]) {
    revision = 1;
    runtimeRequests = 0;
    const browser = await engine.launch(
      engine === chromium && existsSync("/usr/bin/chromium")
        ? { executablePath: "/usr/bin/chromium" }
        : engine === webkit
          ? { executablePath: process.env.WEBKIT_PATH }
          : {},
    );
    try {
      const context = await browser.newContext({
        viewport: { width: 375, height: 812 },
      });
      let page = await context.newPage();
      await page.goto(app);
      await page.waitForFunction(
        () =>
          document.querySelector("#offline").textContent ===
          "Core available offline",
      );
      assert.equal(
        runtimeRequests,
        0,
        "The core must open without fetching Python",
      );
      await page.focus("#menu");
      await page.keyboard.press("Enter");
      await page.getByRole("dialog", { name: "Project Odds" }).waitFor();
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "heading",
      );
      await page
        .getByRole("button", { name: "Search and Rescue", exact: true })
        .click();
      await page
        .getByRole("dialog", { name: "Spacecraft Search and Rescue" })
        .waitFor();
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "heading",
      );
      await page.keyboard.press("Escape");
      assert.equal(
        await page.evaluate(() => document.activeElement.id),
        "menu",
      );

      assert.equal(
        await page.evaluate(
          async (url) => (await fetch(url)).status,
          runtimeFile,
        ),
        200,
      );
      assert.equal(runtimeRequests, 1);
      const oldKeys = await page.evaluate(() => caches.keys());
      const pythonKey = oldKeys.find((key) => key.includes(":python:"));
      assert(pythonKey);
      const neighborKey = `odds:${origin}/another-app/:core:unchanged`;
      await page.evaluate((key) => caches.open(key), neighborKey);

      await context.setOffline(true);
      await page.goto(app + "?source=bookmark");
      assert.equal(
        await page.locator("html").getAttribute("data-release-fixture"),
        "1",
      );
      await page.waitForSelector("#title:not(:empty)");
      assert.equal(
        await page.evaluate(
          async (url) => (await fetch(url)).status,
          runtimeFile,
        ),
        200,
      );
      assert.equal(runtimeRequests, 1);

      await context.setOffline(false);
      revision = 2;
      await page.evaluate(async () =>
        (await navigator.serviceWorker.ready).update(),
      );
      await page.waitForFunction(async () =>
        Boolean((await navigator.serviceWorker.getRegistration()).waiting),
      );
      const activated = new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("The new service worker did not activate.")),
          15000,
        );
        signalActivation = () => {
          clearTimeout(timeout);
          resolve();
        };
      });
      await page.close();
      await activated;
      page = await context.newPage();
      await page.goto(app);
      await page.waitForFunction(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        const keys = (await caches.keys()).filter((key) =>
          key.startsWith("odds:" + registration.scope + ":core:"),
        );
        return (
          navigator.serviceWorker.controller?.state === "activated" &&
          keys.length === 1 &&
          keys[0].endsWith(":core:222222222222")
        );
      });
      await page.reload();
      assert.equal(
        await page.locator("html").getAttribute("data-release-fixture"),
        "2",
      );
      const newKeys = await page.evaluate(() => caches.keys());
      assert(
        newKeys.includes(neighborKey),
        "Another scope's cache must survive",
      );
      assert(
        newKeys.includes(pythonKey),
        "A content-only revision should retain Python assets",
      );
      assert.equal(
        newKeys.filter((key) => key.startsWith(`odds:${app}:core:`)).length,
        1,
      );

      await context.setOffline(true);
      await page.goto(app + "index.html?source=bookmark");
      assert.equal(
        await page.locator("html").getAttribute("data-release-fixture"),
        "2",
      );
      assert.equal(
        await page.evaluate(
          async (url) => (await fetch(url)).status,
          runtimeFile,
        ),
        200,
      );
      assert.equal(runtimeRequests, 1);
      console.log(
        engine.name(),
        "release keyboard, offline navigation and cache upgrade checks passed",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
