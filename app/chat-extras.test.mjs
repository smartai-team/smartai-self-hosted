import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { openWorkspace } from "./store.mjs";
import { chatHistory } from "./chat-history.mjs";
import { admitMeeting, meetingTurn } from "./meetings.mjs";
import { admission, withMedia } from "./chat-media.mjs";

function sample(t) {
  const dir = mkdtempSync(join(tmpdir(), "sat-round-"));
  const workspace = openWorkspace(dir, "local");
  t.after(() => {
    workspace.close();
    rmSync(dir, { force: true, recursive: true });
  });
  const member = {
    kind: "delegation",
    name: "Editor",
    id: randomUUID(),
    revision: 2,
    agent: "editor",
    instructions: "Edit.",
  };
  const data = {
    id: randomUUID(),
    name: "Review",
    members: [
      { id: "main", revision: 0 },
      { id: member.id, revision: 2 },
    ],
    prompt: "Check",
    chatParent: null,
    settingsRevision: workspace.settings().revision,
    confirm: true,
  };
  const launches = [];
  const deps = {
    workspace,
    chats: chatHistory(workspace.db),
    operations: { get: (id) => (id === member.id ? member : null) },
    available: () => true,
    pending: new Set(),
    launch: (run) => launches.push(run),
  };
  return { workspace, member, data, deps, launches };
}
test("meeting consent, revision and membership checks run before any model call", (t) => {
  const { data, deps, launches } = sample(t);
  for (const delta of [
    { members: data.members.slice(1) },
    { members: [data.members[0], data.members[0]] },
    { confirm: false },
    { settingsRevision: 99 },
    { members: [data.members[0], { ...data.members[1], revision: 0 }] },
  ]) {
    assert.ok(admitMeeting({ ...data, ...delta }, deps)[0] >= 400);
  }
  assert.equal(admitMeeting(data, { ...deps, available: () => false })[0], 409);
  assert.equal(launches.length, 0);
  assert.equal(admitMeeting(data, deps)[0], 202);
  assert.equal(admitMeeting(data, deps)[0], 200);
  assert.equal(admitMeeting({ ...data, name: "Changed" }, deps)[0], 409);
  assert.equal(
    admitMeeting({ ...data, id: randomUUID(), chatParent: data.id }, deps)[0],
    409,
  );
  assert.equal(launches.length, 1);
});
test("meeting partial receipt survives participant failure and cannot restart silently", async (t) => {
  const { workspace, data, deps, launches } = sample(t);
  admitMeeting(data, deps);
  let called = 0;
  await assert.rejects(
    meetingTurn(
      workspace,
      launches[0],
      async (req) => {
        if (!called++)
          return "This is a contribution.\n\nEditor\nThis is still a quote.";
        assert.match(req.prompt, /contribution/);
        throw Error("UNAVAILABLE");
      },
      new AbortController().signal,
    ),
    /UNAVAILABLE/,
  );
  const run = workspace.get(data.id);
  assert.match(run.result, /contribution/);
  assert.deepEqual(run.operation.replySizes, [run.result.length]);
  assert.equal(admitMeeting(data, deps)[0], 200);
  assert.equal(launches.length, 1);
});
test("file selection is bound to runtime and cannot enable edits", (t) => {
  const { workspace } = sample(t);
  const settings = workspace.settings();
  const jpg = Buffer.from([
    255,
    216,
    255,
    ...Array(20).fill(0),
    255,
    217,
  ]).toString("base64");
  const attachments = [
    { name: "image.jpg", jpeg: jpg },
    { name: "notes.txt", text: "Reference" },
  ];
  const body = {
    feature: "chat",
    prompt: "Explain",
    settingsRevision: settings.revision,
    attachments,
  };
  assert.deepEqual(admission(body, settings).files, attachments);
  for (const delta of [
    { attachments: [{ name: "../file", text: "Text" }] },
    { attachments: [{ name: "a", jpeg: "abcd" }] },
    { attachments: [{ name: "a", text: "x".repeat(24001) }] },
    { settingsRevision: 99 },
    { allowActions: true },
    { allowProject: true },
    { prompt: "/artifact item" },
    { feature: "imagine" },
  ])
    assert.ok(admission({ ...body, ...delta }, settings).error);
  assert.ok(admission(body, { ...settings, runtime: "hermes" }).error);
  assert.ok(admission(body, settings, { kind: "workflow" }).error);
  const req = withMedia({ prompt: "Explain" }, attachments);
  assert.deepEqual(req.images, [jpg]);
  assert.match(req.prompt, /Reference/);
  assert.ok(!req.prompt.includes(jpg));
  const id = randomUUID(),
    next = randomUUID();
  workspace.admit(id, "chat", "Explain", null, id, attachments);
  const run = workspace.admit(next, "chat", "Again", null, id).run;
  assert.deepEqual(workspace.get(id).chatFiles, attachments);
  const earlier = chatHistory(workspace.db).earlier(run);
  assert.deepEqual(earlier[0].files, [
    { name: "image.jpg" },
    { name: "notes.txt" },
  ]);
  assert.ok(!JSON.stringify(earlier).includes("Reference"));
});
