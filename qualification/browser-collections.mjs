// Exercise real owner persistence in a disposable workspace. Never send a prompt.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startWorkspace } from "../app/server.mjs";
const { chromium } = await import(
  process.env.SAT_PLAYWRIGHT_MODULE || "playwright"
);
const dir = await mkdtemp(join(tmpdir(), "collections-")),
  password = randomUUID();
const server = startWorkspace({
  PORT: "0",
  SAT_OWNER_TOKEN: password,
  SAT_DATA_DIR: dir,
  OPENAI_API_KEY: "fixture",
});
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.SAT_CHROME_PATH || undefined,
    headless: true,
  });
  const page = await browser.newPage({
    httpCredentials: { username: "owner", password, origin },
    colorScheme: "dark",
    viewport: { width: 375, height: 830 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4500);
  const errors = [],
    requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 150));
  });
  page.on("request", (req) => {
    if (req.method() === "POST") requests.push(new URL(req.url()).pathname);
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const go = async (path) => {
    assert.equal((await page.goto(origin + path)).status(), 200);
  };
  const shot = async (name) => {
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.SAT_SCREENSHOTS)
      await page.screenshot({
        path: join(process.env.SAT_SCREENSHOTS, name + ".png"),
      });
  };
  await go("/tasks");
  await button("Create your first task").waitFor();
  await shot("tasks-empty");
  await go("/tasks/projects");
  await button("＋ New project").click();
  await page.getByLabel("Project name").fill("Launch");
  await button("Create project").click();
  await button("Add task").click();
  assert.equal(
    await page
      .locator("dialog select")
      .nth(1)
      .locator("option:checked")
      .innerText(),
    "Launch",
  );
  await page.locator("#name").fill("Check calendar");
  for (const label of ["The basics", "Details", "Timing"])
    await page.getByText(label, { exact: true }).waitFor();
  await shot("task-create");
  await button("Continue").click();
  await page.getByLabel("Story points").selectOption("5");
  await page.getByLabel("Priority").selectOption("p1");
  await button("Continue").click();
  await button("Due date: No deadline").click();
  await page
    .getByRole("dialog", { name: "Choose due date" })
    .getByRole("button", { name: "Today", exact: true })
    .click();
  await page.getByLabel("Needs your OK before done").check();
  await button("Create task").click();
  await page.getByText("0 of 1 tasks done").waitFor();
  await page.reload();
  await page.getByText("0 of 1 tasks done").click();
  await page.getByText("Check calendar").waitFor();
  await go("/tasks/calendar");
  await button("Check calendar").click();
  await button("Continue").click();
  assert.equal(await page.getByLabel("Story points").inputValue(), "5");
  assert.equal(await page.getByLabel("Priority").inputValue(), "p1");
  await button("Continue").click();
  assert(await page.getByLabel("Needs your OK before done").isChecked());
  await button("Cancel").click();
  await go("/artifacts");
  await button("Try artifacts demo").waitFor();
  await shot("artifacts-empty");
  await button("Try artifacts demo").click();
  await page.locator("#prompt").waitFor();
  assert.match(await page.inputValue("#prompt"), /^\/artifact /);
  assert(!(await page.isChecked("#allow-actions")));
  await go("/artifacts");
  await button("＋ New artifact").click();
  await page.getByLabel("Name", { exact: true }).fill("Sprint report");
  await page.getByLabel("Text", { exact: true }).fill("<b>Private</b>");
  await button("Save").click();
  await button("Favorite Sprint report").click();
  await button("Favorites (1)").click();
  await page.getByText("Sprint report").click();
  assert.equal(await page.locator("dialog p").innerText(), "<b>Private</b>");
  await button("Close").click();
  await button("Archive").click();
  await page.getByText("No favorite artifacts yet").waitFor();
  await page.reload();
  await page.getByLabel("Show archived").check();
  await button("Restore").click();
  await page.getByText("Private · Document", { exact: true }).waitFor();
  assert.equal(await page.locator('[href^="/published/"]').count(), 0);
  await go("/factories");
  await button("＋ New factory").waitFor();
  assert.equal(await page.locator("#editor").isVisible(), false);
  await shot("factory-empty");
  await button("＋ New factory").click();
  await page.locator("#name").fill("Editorial");
  await page.getByLabel("Step name").fill("Review");
  await page.getByLabel("Agent role", { exact: true }).fill("writer");
  await page.getByLabel("Step instructions").fill("Check facts");
  await button("Save").click();
  await page.getByRole("link", { name: /Open floor/ }).click();
  await page.getByRole("link", { name: /Add a task/ }).click();
  await page.locator("#name").fill("Edit brief");
  await button("Create now").click();
  await page.getByText("Edit brief", { exact: true }).waitFor();
  await go("/factories");
  await page.getByText("0 of 1 tickets done").waitFor();
  await page.setViewportSize({ width: 1350, height: 900 });
  await shot("factory-saved");
  await go("/tasks");
  await page.locator("#board article").first().waitFor();
  await shot("task-board");
  await go("/artifacts");
  await page.getByText("Sprint report").waitFor();
  await shot("artifacts-saved");
  assert(
    requests.length >= 6 && requests.every((v) => v === "/api/operations/save"),
    JSON.stringify(requests),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed local projects, date picker, task persistence, factory assignment, artifacts and no side effects on navigation.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
}
