import { zipSync, strToU8 } from "fflate";
// Disposable connected workspace. No external requests, actual microphone or provider secrets.
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { startWorkspace } from "../app/server.mjs";
import { workspaceOperations } from "../app/operations.mjs";
import { openWorkspace } from "../app/store.mjs";
const { chromium } = await import(
  process.env.SAT_PLAYWRIGHT_MODULE || "playwright"
);
const dir = await mkdtemp(join(tmpdir(), "sat-controls-")),
  password = randomUUID(),
  original = globalThis.fetch;
let server, browser;
try {
  const ws = openWorkspace(dir, "anthropic/claude-sonnet-5-5"),
    ops = workspaceOperations(ws.db);
  ops.save(randomUUID(), 0, {
    kind: "delegation",
    agent: "editor",
    name: "Editor",
    instructions: "Edit",
  });
  ops.save(randomUUID(), 0, {
    kind: "project",
    name: "Launch",
    body: "Review the launch",
  });
  ops.save(randomUUID(), 0, {
    kind: "task",
    name: "Check the agenda",
    body: "Review agenda",
    status: "open",
  });
  ops.save(randomUUID(), 0, { kind: "skill", name: "Review", skill: "review" });
  ws.close();
  const calls = [],
    turns = [];
  globalThis.fetch = async (url, init) => {
    url = String(url);
    calls.push(new URL(url).pathname);
    if (url === "https://api.openai.com/v1/models")
      return Response.json({ data: [] });
    if (url === "https://api.elevenlabs.io/v1/voices")
      return Response.json({ voices: [] });
    if (url === "https://api.openai.com/v1/live/sessions")
      return Response.json({ transport: { sdp: "v=0 answer" } });
    if (url === "https://api.elevenlabs.io/v1/speech-to-text")
      return Response.json({ text: "Voice note" });
    if (url.startsWith("https://api.elevenlabs.io/v1/text-to-speech/"))
      return new Response("audio", {
        headers: { "content-type": "audio/mpeg" },
      });
    assert.equal(new URL(url).hostname, "api.anthropic.com");
    turns.push(JSON.stringify(JSON.parse(init.body).messages));
    return Response.json({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "Saved reply " + turns.length }],
    });
  };
  server = startWorkspace({
    PORT: "0",
    SAT_OWNER_TOKEN: password,
    SAT_DATA_DIR: dir,
    SAT_AGENT_WORKSPACE: dir,
    ANTHROPIC_API_KEY: "fixture",
  });
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  assert.equal((await original(origin + "/api/chat/voice")).status, 401);
  browser = await chromium.launch({
    executablePath: process.env.SAT_CHROME_PATH || undefined,
    headless: true,
  });
  const page = await browser.newPage({
    httpCredentials: { origin, username: "owner", password },
    colorScheme: "dark",
  });
  await page.route("**/*", (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.mics = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.mics++;
      return {
        getTracks: () => [
          {
            stop: () => {
              window.mics--;
            },
          },
        ],
        getAudioTracks: () => [{}],
      };
    };
    window.RTCPeerConnection = class {
      createDataChannel() {
        return { readyState: "open", send() {} };
      }
      addTrack() {}
      async createOffer() {
        return { sdp: "v=0 offer" };
      }
      async setLocalDescription(d) {
        this.localDescription = d;
      }
      async setRemoteDescription() {
        this.connectionState = "connected";
        this.onconnectionstatechange();
      }
      close() {}
    };
    window.MediaRecorder = class {
      static isTypeSupported() {
        return true;
      }
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.ondataavailable({ data: new Blob(["Recording fixture"]) });
        this.onstop();
      }
    };
    HTMLMediaElement.prototype.play = async function () {
      setTimeout(() => this.onended?.(), 100);
    };
  });
  await page.goto(origin + "/chat");
  const phone = page.getByRole("button", { name: "Voice chat", exact: true });
  const menu = page.getByTestId("chat-composer-plus-menu");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const snap = async (name) => {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.SAT_SCREENSHOTS)
      await page.screenshot({
        path: join(process.env.SAT_SCREENSHOTS, name + ".png"),
      });
  };
  await phone.waitFor();
  for (const selector of [
    "#project-browser",
    "#memory-panel",
    "#project-permission",
    "#action-permission",
    "#plan-badge",
    "#active",
  ])
    assert.equal(await page.isVisible(selector), false);
  await menu.click();
  const root = page.getByRole("menu", { name: "Add to chat" });
  for (const name of [
    "Add files",
    "Skills",
    "Projects",
    "Tasks",
    "Agents",
    "Connectors",
    "Model",
  ])
    await root.getByText(name, { exact: true }).waitFor();
  await root.getByText("Tasks").click();
  await page.getByText("Check the agenda").waitFor();
  assert.equal(
    await page.locator(".plus-sub a:not([target=_blank])").count(),
    0,
  );
  await snap("chat-plus");
  await page.getByText("Check the agenda").click();
  assert.match(await page.inputValue("#prompt"), /Review agenda/);
  await menu.click();
  const picker = page.waitForEvent("filechooser");
  await root.getByText("Add files").click();
  await (
    await picker
  ).setFiles({
    name: "agenda.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Launch notes"),
  });
  await page.getByLabel("Remove agenda.txt").waitFor();
  assert.match(await page.inputValue("#prompt"), /Review agenda/);
  await snap("chat-file");
  await page.click("#submit");
  await page.getByText("Saved reply 1", { exact: true }).waitFor();
  await page.fill("#prompt", "Follow up");
  await page.press("#prompt", "Enter");
  await page.getByText("Saved reply 2", { exact: true }).waitFor();
  assert.match(turns[0], /Launch notes/);
  assert.doesNotMatch(turns[1], /Launch notes/);
  await page.reload();
  await page.getByText("Saved reply 2", { exact: true }).waitFor();
  assert.equal(await page.locator("#detail pre").count(), 2);
  assert.equal(
    await page.locator("#session-panel [data-session-menu]").count(),
    1,
  );
  await snap("chat-connected");
  await page.getByText("＋ New chat", { exact: true }).click();
  await page.fill("#prompt", "Separate request");
  await page.click("#submit");
  await page.getByText("Saved reply 3", { exact: true }).waitFor();
  assert.doesNotMatch(turns[2], /Launch notes|Follow up/);
  await phone.click();
  await page.getByText("Connect voice", { exact: true }).waitFor();
  await snap("chat-voice");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => window.mics), 0);
  assert.equal(calls.length, 3);
  await phone.click();
  await page.locator(".voice-modal input").fill("test-fixture-openai");
  await click("Connect OpenAI (GPT)");
  await click("Start voice chat");
  await page.getByText("Live", { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => window.mics), 1);
  await click("Mute");
  await click("Unmute");
  await click("End voice chat");
  assert.equal(await page.evaluate(() => window.mics), 0);
  await phone.click();
  await click("Disconnect");
  await click("ElevenLabs");
  await page.locator(".voice-modal input").fill("test-fixture-eleven");
  await click("Connect ElevenLabs");
  await click("Record message");
  await click("Stop and transcribe");
  await page.getByLabel("Transcript").waitFor();
  assert.equal(turns.length, 3);
  await page.getByLabel("Transcript").fill("Edited voice note");
  const originalChat = page.url();
  await page.goBack();
  await click("Send to Main agent and read aloud");
  await page.getByText(/The chat changed/).waitFor();
  assert.equal(turns.length, 3);
  assert.equal(
    await page.getByLabel("Transcript").inputValue(),
    "Edited voice note",
  );
  await page.goForward();
  await page.waitForURL(originalChat);
  await page
    .locator("#detail")
    .getByText("Saved reply 3", { exact: true })
    .waitFor();
  const requestIds = [];
  await page.route("**/api/runs", async (route) => {
    requestIds.push(route.request().postDataJSON().id);
    if (requestIds.length === 1) {
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await click("Send to Main agent and read aloud");
  await page.getByText(/Couldn’t confirm delivery/).waitFor();
  assert.equal(
    await page.getByLabel("Transcript").inputValue(),
    "Edited voice note",
  );
  await click("Send to Main agent and read aloud");
  await page.getByText("Saved reply 4", { exact: true }).waitFor();
  assert.equal(requestIds[0], requestIds[1]);
  assert.equal(turns.length, 4);
  await page.getByText("Saved reply 4", { exact: true }).waitFor();
  await click("Record message");
  await click("Stop and transcribe");
  await page.getByLabel("Transcript").fill("Follow-up voice note");
  await click("Send to Main agent and read aloud");
  await page.getByText("Saved reply 5", { exact: true }).waitFor();
  assert.match(turns[4], /Edited voice note/);
  assert.equal(turns.length, 5);
  await click("Disconnect");
  await click("Close voice chat");
  assert.equal(await page.evaluate(() => window.mics), 0);
  assert.equal(calls.filter((x) => x.endsWith("/live/sessions")).length, 1);
  assert.equal(calls.filter((x) => x.includes("/text-to-speech/")).length, 2);
  await click("Create meeting");
  await page.getByRole("checkbox", { name: /Editor/ }).check();
  await page.fill("#meeting-dialog [name=title]", "Editorial sync");
  await snap("chat-meeting");
  await click("Start meeting");
  await page.fill("#prompt", "Check the draft");
  await page.click("#submit");
  await click("Cancel");
  assert.equal(turns.length, 5);
  await page.click("#submit");
  await click("Confirm");
  await page
    .locator("#detail")
    .getByText(/Saved reply 7/)
    .waitFor();
  assert.match(turns[6], /Saved reply 6/);
  await page.fill("#prompt", "Add a note");
  await page.click("#submit");
  await click("Confirm");
  await page
    .locator("#detail")
    .getByText(/Saved reply 9/)
    .waitFor();
  assert.match(turns[7], /Check the draft/);
  await page.reload();
  await page
    .locator("#detail")
    .getByText(/Saved reply 9/)
    .waitFor();
  await snap("chat-meeting-saved");
  await page.getByText("＋ New chat", { exact: true }).click();
  // Actual Chrome PDF, DOCX and image parsers, workspace, SQLite and
  // model adapter. Only the external provider response is simulated.
  const documentPage = await browser.newPage();
  await documentPage.setContent("<p>Receipt sample</p>");
  const pdf = await documentPage.pdf();
  await documentPage.close();
  const xml =
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Report body</w:t></w:r></w:p></w:body></w:document>';
  await page.locator("#chat-plus input[type=file]").setInputFiles([
    {
      name: "Report.docx",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync({ "word/document.xml": strToU8(xml) })),
    },
    { name: "Receipt.pdf", mimeType: "application/pdf", buffer: pdf },
    {
      name: "Sample.png",
      mimeType: "image/png",
      buffer: await page.locator("#submit").screenshot(),
    },
  ]);
  await page.getByLabel("Remove Sample.png").waitFor();
  await page.getByLabel("Remove Receipt.pdf").waitFor();
  await page.click("#submit");
  await page.getByText("Saved reply 10", { exact: true }).waitFor();
  assert.match(turns[9], /Receipt sample/);
  assert.match(turns[9], /Report body/);
  assert.match(turns[9], /image\/jpeg/);
  await page.reload();
  await page.locator(".chat-file-preview img").waitFor();
  assert.equal(await page.locator(".chat-file-preview").count(), 3);
  await snap("chat-attachments");
  await page.setViewportSize({ width: 375, height: 812 });
  await menu.click();
  await root.getByText("Agents").click();
  await page.getByRole("menuitem", { name: /Editor/ }).click();
  await page.locator("#workspace-title").getByText("Editor").waitFor();
  await snap("chat-mobile-controls");
  await phone.click();
  await page.getByText("Connect voice", { exact: true }).waitFor();
  await snap("chat-mobile-voice");
  assert.deepEqual(errors, []);
  console.log(
    "Connected composer, files, context, session isolation, both voice paths and microphone teardown passed with simulated providers",
  );
} finally {
  globalThis.fetch = original;
  await browser?.close();
  server?.close();
  await rm(dir, { recursive: true, force: true });
}
