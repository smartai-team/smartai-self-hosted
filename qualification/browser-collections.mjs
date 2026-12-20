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
  await button("Create your first project").click();
  await page.getByLabel("Project name").fill("Launch");
  await page.getByLabel("Project color").fill("#229955");
  await button("Create project").click();
  await button("Edit project Launch").waitFor();
  await page.reload();
  await button("Edit project Launch").click();
  assert.equal(await page.getByLabel("Project color").inputValue(),"#229955");
  await page.keyboard.press("Escape");
  await button("Add task").click();
  const taskModal = page.locator('[role="dialog"].mc-task-create-modal-overlay');
  const projectField = taskModal.getByRole("button", { name: "Project", exact: true });
  await projectField.getByText("Launch", { exact: true }).waitFor();
  assert.equal(await taskModal.getByText("Ping Assignee").count(), 0);
  await button("Assignees: Unassigned").click();
  const picker = page.locator(".mc-assignees-select-menu");
  await picker.getByRole("checkbox", { name: "Main" }).check();
  await picker.getByRole("checkbox", { name: /Owner/ }).check();
  await page.keyboard.press("Escape");
  await button("Assignees: Main, Owner").waitFor();
  await page.locator("#name").fill("Check calendar");
  for (const label of ["The basics", "Details", "Timing"])
    await page.getByText(label, { exact: true }).waitFor();
  await shot("task-create");
  await button("Continue").click();
  await button("Story points").click();
  await page.getByRole("option", { name: "5", exact: true }).click();
  await button("Priority").click();
  await page.getByRole("option", { name: "P1 — High", exact: true }).click();
  await button("Continue").click();
  await button("Due date: No deadline").click();
  await page
    .getByRole("dialog", { name: "Choose due date" })
    .getByRole("button", { name: "Today", exact: true })
    .click();
  await page.getByLabel("Needs your OK before done").check();
  let releaseSave;
  const gate = new Promise((r) => (releaseSave = r));
  await page.route(
    "**/api/operations/save",
    async (request) => {
      await gate;
      await request.continue();
    },
    { times: 1 },
  );
  await button("Create task").click();
  assert.equal(await page.locator("#editor").evaluate((f) => f.inert), true);
  releaseSave();

  await page.getByText("0 of 1 tasks done").waitFor();
  await page.reload();
  await page.getByText("0 of 1 tasks done").click();
  await page.getByText("Check calendar").waitFor();
  const project = new URL(page.url()).searchParams.get("project");
  assert(project);
  await go("/tasks?new=1&project=" + project);
  await page.locator("#name").waitFor();
  await projectField.getByText("Launch", { exact: true }).waitFor();
  await taskModal.getByRole("button", { name: "Close" }).click();
  await go("/tasks/calendar?project=" + project);
  await page
    .locator(".sat-month section")
    .first()
    .locator("button")
    .first()
    .click();
  await projectField.getByText("Launch", { exact: true }).waitFor();
  await taskModal.getByRole("button", { name: "Close" }).click();

  await button("Check calendar").click();
  const detail = page.getByRole("dialog",{name:"Task details"});
  await detail.getByRole("button",{name:"Assignees: Main, Owner"}).waitFor();
  await detail.getByRole("button",{name:"Story points: 5"}).waitFor();
  await detail.getByRole("button",{name:"Priority: P1 · High"}).waitFor();
  assert(await detail.getByLabel("Requires approval before Done").isChecked());
  await detail.getByRole("textbox",{name:"Description"}).fill("Revised task details");
  await detail.getByRole("button",{name:"Save",exact:true}).click();
  await detail.waitFor({state:"detached"});
  await page.reload();
  await button("Check calendar").click();
  assert.equal(await detail.getByRole("textbox",{name:"Description"}).inputValue(),"Revised task details");
  await detail.getByRole("button", { name: "Close" }).click();
  await detail.waitFor({ state: "detached" });
  await go("/artifacts");
  await button("Try artifacts demo").waitFor();
  await shot("artifacts-empty");
  await button("Try artifacts demo").click();
  await page.locator("#prompt").waitFor();
  assert.match(await page.inputValue("#prompt"), /^\/artifact /);
  assert(!(await page.isChecked("#allow-actions")));
  await page.click("#submit");
  await page.getByText(/Check Allow edits to run this command/).waitFor();
  assert.match(await page.inputValue("#prompt"), /^\/artifact /);
  assert(!(await page.isChecked("#allow-actions")));

  await go("/artifacts");
  await button("＋ New artifact").click();
  await page.getByLabel("Name", { exact: true }).fill("Sprint report");
  const large = "<b>Private</b>" + "山".repeat(12000);
  await page.getByLabel("Text", { exact: true }).fill(large);
  await button("Save").click();
  await button("Favorite Sprint report").click();
  await button("Favorites (1)").click();
  const documentCard = page.locator(".artifacts-gallery article");
  assert.equal(await documentCard.locator("pre").innerText(), large.slice(0, 1600));
  assert.equal(await documentCard.locator("pre b").count(), 0);
  await button("Open preview: Sprint report").press("Enter");
  assert.equal(await page.locator("dialog pre").innerText(), large);
  assert.equal(await page.locator("dialog pre b").count(), 0);
  await shot("artifacts-document");
  await button("Close").click();
  await page.getByText("Sprint report").click();
  await page.locator("dialog").getByRole("button", { name: "Edit" }).click();
  assert.equal(await page.locator("dialog textarea").inputValue(), large);
  assert.equal(await page.getByLabel("Publish this text at a public link").isChecked(), false);
  await button("Close").click();
  await button("Artifact actions").click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await page.getByText("No favorite artifacts yet").waitFor();
  await page.reload();
  await page.getByLabel("Show archived").check();
  await button("Artifact actions").click();
  await page.getByRole("menuitem", { name: "Restore" }).click();
  await documentCard.getByText("Archived", { exact: true }).waitFor({ state: "hidden" });
  await documentCard.getByText("Private", { exact: true }).waitFor();
  await documentCard.getByText("Document", { exact: true }).waitFor();
  assert.equal(await button("Favorite Sprint report").getAttribute("aria-pressed"), "true");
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
  await button("Create factory").click();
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
  await go("/imagine");
  await page.setViewportSize({ width: 375, height: 810 });
  await page.locator("#runs.gallery").waitFor({ state: "attached" });
  assert.equal(
    await page
      .locator("#runs")
      .evaluate(
        (node) => getComputedStyle(node).gridTemplateColumns.split(" ").length,
      ),
    2,
  );
  const target = randomUUID();
  for (const state of ["removed", "disabled", "failed", "available"]) {
    let release;
    const waiting = new Promise((r) => (release = r));
    await page.route(
      "**/api/operations",
      async (r) => {
        await waiting;
        const entries =
          state === "removed"
            ? []
            : [
                {
                  kind: "delegation",
                  name: "Editor",
                  id: target,
                  revision: 1,
                  agentModel: state === "disabled" ? "missing" : undefined,
                },
              ];
        if (state === "failed") return r.fulfill({ json: {} });
        await r.fulfill({ json: { entries, agentModels: [] } });
      },
      { times: 1 },
    );
    await go("/chat?agent=" + target);
    await page.locator("#agent-notice").waitFor();
    assert.equal(
      await page.locator("#run-form").evaluate((f) => f.inert),
      true,
    );
    await page.locator("#run-form").evaluate((f) => {
      f.querySelector("#prompt").value = "Test";
      f.requestSubmit();
    });
    release();
    if (state === "available") {
      await page.locator("#agent-notice").waitFor({ state: "hidden" });
      assert.equal(await page.inputValue("#agent-picker"), target);
      assert.equal(
        await page.locator("#run-form").evaluate((f) => f.inert),
        false,
      );
    } else {
      await page
        .locator("#agent-notice")
        .filter({ hasText: /unavailable|Could not load/ })
        .waitFor();
      assert.equal(
        await page.locator("#run-form").evaluate((f) => f.inert),
        true,
      );
      await page.locator("#run-form").evaluate((f) => f.requestSubmit());
    }
  }

  assert(
    requests.length >= 6 && requests.every((v) => v === "/api/operations/save"),
    JSON.stringify(requests),
  );
  // Model selection can interrupt the first agent deep link. Simulate only the
  // provider handoff, and require a fresh recipient lookup on return.
  const setupId = randomUUID();
  await page.route(
    "**/api/workspace",
    async (route) => {
      const result = await route.fetch();
      const json = await result.json();
      await route.fulfill({
        json: {
          ...json,
          runtime: null,
          modelId: null,
          plan: { connected: false },
        },
      });
    },
    { times: 1 },
  );
  await page.route(
    "**/api/plan/begin",
    (route) =>
      route.fulfill({ json: { url: origin + "/settings?plan=connected" } }),
    { times: 1 },
  );
  await go("/chat?agent=" + setupId);
  await page.route(
    "**/api/workspace?directory=1",
    async (route) => {
      const result = await route.fetch();
      await route.fulfill({
        json: { ...(await result.json()), plan: { connected: true } },
      });
    },
    { times: 1 },
  );
  await page.locator("#connect-plan").click();
  await page.waitForURL(origin + "/settings");
  await page.route(
    "**/api/operations",
    (route) =>
      route.fulfill({
        json: {
          entries: [
            { id: setupId, name: "Editor", kind: "delegation", revision: 1 },
          ],
          agentModels: [],
        },
      }),
    { times: 1 },
  );
  await page.locator("#save").click();
  await page.waitForURL(origin + "/chat");
  await page.locator("#agent-target").waitFor();
  assert.equal(await page.inputValue("#agent-picker"), setupId);
  assert.deepEqual(requests.slice(-2), ["/api/plan/begin", "/api/runtime"]);
  assert.deepEqual(errors, []);
  console.log(
    "Passed local projects, date picker, task persistence, factory assignment, artifacts and no side effects on navigation.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
}
