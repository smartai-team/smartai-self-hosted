// Optional local UI smoke. No provider calls, network credentials or customer data.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { startWorkspace } from "../app/server.mjs";
const { chromium } = await import(
  process.env.SAT_PLAYWRIGHT_MODULE || "playwright"
);
const dir = await mkdtemp(join(tmpdir(), "sat-ui-")),
  password = randomUUID();
import { openWorkspace } from "../app/store.mjs";
import { workspaceOperations } from "../app/operations.mjs";

const workspace = openWorkspace(dir,"openai/gpt-4.1-mini");
const ops = workspaceOperations(workspace.db);
const job = ops.save(randomUUID(),0,{kind:"pulse", name:"Daily check", instructions:"Review tasks."});
ops.schedule(randomUUID(),job.id,"Status",60,Date.now()-3600010);
const run = ops.tick(workspace.admit, Date.now());
workspace.db.prepare("UPDATE runs SET status='complete',result=? WHERE id=?").run("Saved note",run.id);
workspace.close();
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => { throw Error("No provider calls expected"); };
const server = startWorkspace({
  PORT: "0",
  SAT_OWNER_TOKEN: password,
  SAT_DATA_DIR: dir,
  OPENAI_API_KEY: "fixture",
});
let browser;
try {
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    executablePath: process.env.SAT_CHROME_PATH || undefined,
    headless: true,
  });
  const page = await browser.newPage({
    httpCredentials: { username: "owner", password },
  });
  page.setDefaultTimeout(5000);
  await page.route("**/*", route => new URL(route.request().url()).origin===base ? route.continue() : route.abort());
  await page.goto(base+"/automations?tab=scheduled-jobs");
  await page.locator(".automation-history-card").waitFor();
  if(process.env.SAT_SCREENSHOTS)await page.screenshot({path:join(process.env.SAT_SCREENSHOTS,"scheduled.png"),fullPage:true});
  await page.getByRole("tab",{name:"List",exact:true}).click();
  await page.locator(".automation-history-card tbody tr").filter({hasText:"Daily check"}).click();
  await page.getByText("Saved note",{exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.getByText("Saved note",{exact:true}).isVisible());
  console.log("Passed scheduled history chart, list and saved result in Chromium.");
} finally {
  globalThis.fetch = originalFetch;
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
}
