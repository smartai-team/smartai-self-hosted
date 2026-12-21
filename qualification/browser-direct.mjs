// Simulate ONLY the model transport. Exercise owner authentication, UI, durable runs,
// real WebAssembly execution and negative access checks without keys or model spend.
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { startWorkspace } from "../app/server.mjs";
const { chromium } = await import(
  process.env.SAT_PLAYWRIGHT_MODULE || "playwright"
);
const dir = await mkdtemp(join(tmpdir(), "sat-direct-"));
const password = randomUUID();
const send = globalThis.fetch;
let browser,
  server,
  checks = 0, round = 0;
try {
  globalThis.fetch = async (url, init) => {
    assert.equal(new URL(url).hostname, "api.anthropic.com");
    if(init.method==="GET"){
      assert.equal(new URL(url).pathname,"/v1/models/claude-sonnet-5-5");
      assert.equal(init.body,undefined);
      checks++;
      return Response.json({id:"claude-sonnet-5-5"});
    }
    const body = JSON.parse(init.body);
    assert.equal(body.model, "claude-sonnet-5-5");
    const enabled = body.tools.some((tool) => tool.name === "sat_run_code");
    if (++round === 1) {
      assert.ok(enabled);
      return Response.json({
        stop_reason: "tool_use",
        usage: {input_tokens: 32, output_tokens: 8},
        content: [
          {
            type: "tool_use",
            name: "sat_run_code",
            id: "qa",
            input: {
              language: "python",
              code: "print(sum([4,8,16]))",
              files: [],
            },
          },
        ],
      });
    }
    if (round === 2)
      assert.equal(
        JSON.parse(body.messages.at(-1).content[0].content).stdout.trim(),
        "28",
      );
    if (round === 3) assert.equal(enabled, false);
    return Response.json({
      stop_reason: "end_turn",
      usage: {input_tokens: 20, output_tokens: 5},
      content: [
        {
          type: "text",
          text: round === 2 ? "Calculated 28" : "Permission cleared",
        },
      ],
    });
  };
  server = startWorkspace({
    SAT_DATA_DIR: dir,
    PORT: "0",
    SAT_OWNER_TOKEN: password,
    ANTHROPIC_API_KEY: "sk-ant-local-test-only",
  });
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    executablePath: process.env.SAT_CHROME_PATH || undefined,
    headless: true,
  });
  const page = await browser.newPage({
    httpCredentials: { username: "owner", password, origin },
  });
  page.setDefaultTimeout(9000);
  await page.goto(origin + "/settings");
  const directory = page.locator("#provider-directory");
  await directory.getByText("Anthropic API Key").waitFor();
  await directory.getByRole("button",{name:"List",exact:true}).click();
  assert.equal(await directory.locator("section").count(),0);
  await directory.getByRole("button",{name:"Grid",exact:true}).click();
  assert.equal(await directory.locator("section").count(),9);
  await directory.getByRole("button",{name:"Sign-in instructions"}).click();
  await page.getByRole("dialog",{name:"Claude Code"}).getByText("claude auth login").waitFor();
  await page.getByRole("button",{name:"Done",exact:true}).click();
  await directory.locator("section").filter({hasText:"Anthropic API Key"}).getByRole("button",{name:"Configure"}).click();
  await page.getByRole("dialog").getByText("ANTHROPIC_API_KEY",{exact:true}).waitFor();
  assert.equal(checks,0);
  await page.getByLabel("Model to check").selectOption("anthropic/claude-sonnet-5-5");
  await page.getByRole("button",{name:"Test connection"}).click();
  await page.getByText(/The provider returned this model/).waitFor();
  assert.equal(checks,1);
  assert.equal(round,0);
  if(process.env.SAT_SCREENSHOTS)await page.screenshot({path:join(process.env.SAT_SCREENSHOTS,"provider-test.png")});
  await page.getByRole("button",{name:"Done",exact:true}).click();
  await page.check('input[value="lightweight"]');
  await page.selectOption("#direct-model", "anthropic/claude-sonnet-5-5");
  await page.click("#save");
  await page.getByRole("button",{name:"Open chat context details"}).click();
  await page.click("[aria-label=\"Chat settings\"]");
  await page.check("#allow-project");
  await page.click("#close-preferences");
  await page.fill("#prompt", "Run a calculation");
  await page.click("#submit");
  await page.getByRole("button",{name:"Confirm",exact:true}).click();
  await page.getByText("Calculated 28", { exact: true }).waitFor();
  assert.equal(await page.isChecked("#allow-project"), false);
  await page.fill("#prompt", "Can you run code?");
  await page.click("#submit");
  await page.getByText("Permission cleared", { exact: true }).waitFor();
  await page.getByRole("button",{name:"Open chat context details"}).click();
  await page.click("[aria-label=\"Chat settings\"]");
  await page.click("#project-browser summary");
  await page.fill("#file-path", "memory/check.md");
  await page.fill("#file-content", "Persistent QA note");
  await page.click("#file-save");
  await page.locator("#file-status").getByText("Saved").waitFor();
  await page.reload();
  await page.getByRole("button",{name:"Open chat context details"}).click();
  await page.click("[aria-label=\"Chat settings\"]");
  await page.click("#project-browser summary");
  await page.selectOption("#file-select", "memory/check.md");
  await page.waitForFunction(
    () =>
      document.querySelector("#file-content").value === "Persistent QA note",
  );
  await page.goto(origin + "/connectors");
  await page.getByText("131 of 131 catalog entries").waitFor();
  // Decode each logo, including lazy images below the fold and CSS masks.
  const icons = await page.locator(".sat-connector-grid section").evaluateAll(async cards => Promise.all(cards.map(async card => {
    const logo = card.querySelector("img");
    const mask = card.querySelector("[style*='mask-image']");
    const url = logo?.src || (mask && getComputedStyle(mask).maskImage.slice(5,-2));
    if (!url || new URL(url,location.href).origin !== location.origin) return false;
    const image = new Image();
    image.src = url;
    await image.decode();
    return image.naturalWidth>0 && image.naturalHeight>0;
  })));
  assert.equal(icons.filter(Boolean).length,131);
  await page.getByLabel("Search connectors").fill("gmail");
  await page.getByText("1 of 131 catalog entries").waitFor();
  assert.equal(round, 3);
  await page.goto(origin + "/dashboard");
  await page.getByRole("button", {name: /UTC, 90 tokens/}).waitFor();
  const toggle=page.locator('section[aria-label="Tokens per day"] summary');
  await toggle.click();
  assert.equal(await page.getByRole("button", {name:/UTC, 90 tokens/}).count(),0);
  await toggle.click();
  await page.getByRole("button", {name:/UTC, 90 tokens/}).waitFor();
  const primary = await page.locator("#navigation a").evaluateAll(links => links.slice(0,9).map(a => a.getAttribute("aria-label")));
  assert.deepEqual(primary, ["Dashboard","Agents","Chat","Tasks","Factories","Build","Imagine","Artifacts","Automations"]);
  console.log(
    "Passed direct picker, real Python via simulated Claude, permission reset, project persistence and catalog search.",
  );
} finally {
  globalThis.fetch = send;
  await browser?.close();
  if (server) await new Promise((r) => server.close(r));
  await rm(dir, { recursive: true, force: true });
}
