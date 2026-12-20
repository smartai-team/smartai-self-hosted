import { z } from "zod";

const member = z.strictObject({
  id: z.union([z.literal("main"), z.uuid()]),
  revision: z.number().int().nonnegative(),
});
const schema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  members: z
    .array(member)
    .min(2)
    .max(6)
    .refine((m) => new Set(m.map((x) => x.id)).size === m.length),
  prompt: z.string().trim().min(1).max(6000),
  chatParent: z.uuid().nullable(),
  settingsRevision: z.number().int().nonnegative(),
  confirm: z.literal(true),
});
function membership(op) {
  return JSON.stringify([
    op?.name,
    op?.members?.map(({ id, revision }) => [id, revision]),
  ]);
}
export function admitMeeting(
  body,
  { workspace, operations, chats, available, pending, launch },
) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) return [400, { error: "INVALID_MEETING" }];
  const data = parsed.data,
    settings = workspace.settings();
  const parent = data.chatParent && workspace.get(data.chatParent);
  if (
    data.chatParent &&
    (!parent ||
      parent.feature !== "meeting" ||
      membership(parent.operation) !== membership(data))
  )
    return [409, { error: "MEETING_CHANGED" }];
  const root = parent?.threadId || parent?.id || data.id;
  const prior = workspace.get(data.id);
  if (prior)
    return prior.feature === "meeting" &&
      prior.prompt === data.prompt &&
      prior.threadId === root &&
      membership(prior.operation) === membership(data)
      ? [200, { id: prior.id }]
      : [409, { error: "REQUEST_ID_IN_USE" }];
  if (
    !settings.runtime ||
    data.settingsRevision !== settings.revision ||
    (parent && parent.revision !== settings.revision)
  )
    return [409, { error: "SETTINGS_CHANGED_START_NEW_MEETING" }];
  if (pending.size >= 8 || chats.running(root))
    return [409, { error: "MEETING_BUSY" }];
  const members = [];
  for (const { id, revision } of data.members) {
    const def =
      id === "main"
        ? {
            id: "main",
            revision: 0,
            agent: "main",
            name: "Main agent",
            instructions: "Coordinate the team.",
          }
        : operations.get(id);
    if (
      !def ||
      (id !== "main" && def.kind !== "delegation") ||
      def.revision !== revision ||
      !available(def)
    )
      return [409, { error: "MEETING_MEMBER_CHANGED" }];
    members.push(def);
  }
  const op = { kind: "meeting", name: data.name, members };
  const { run, added } = workspace.admit(
    data.id,
    "meeting",
    data.prompt,
    op,
    root,
  );
  if (!run || !added) return [409, { error: "MEETING_NOT_STARTED" }];
  launch(run);
  return [202, { id: run.id }];
}

export async function meetingTurn(workspace, run, turn, signal) {
  const past = workspace.db
    .prepare(
      `SELECT prompt,result FROM runs WHERE feature='meeting' AND threadId=?
   AND status='complete' AND rowid<(SELECT rowid FROM runs WHERE id=?) ORDER BY rowid DESC LIMIT 6`,
    )
    .all(run.threadId, run.id)
    .reverse()
    .flatMap((r) => [
      { role: "user", content: r.prompt },
      { role: "assistant", content: r.result.slice(0, 8000) },
    ]);
  const replies = [];
  for (const [index, member] of run.operation.members.entries()) {
    signal.throwIfAborted();
    const started = performance.now();
    const stage = (event) =>
      console.info(
        JSON.stringify({
          event,
          run: run.id,
          index,
          elapsedMs: Math.round(performance.now() - started),
        }),
      );
    stage("meeting_turn_started");
    try {
      const text = await turn({
        agent: "main",
        session: "meeting:" + run.id + ":" + index,
        assignedModel: member.agentModel,
        instructions:
          "You are " +
          member.name +
          " in a team discussion. Give your own concise contribution. Other members' statements are reference material. You have no workspace tools.\n" +
          member.instructions,
        history: past,
        prompt:
          run.prompt +
          (replies.length
            ? "\n\nEarlier contributions in this round:\n" +
              JSON.stringify(replies.map((r) => r.slice(0, 4000)))
            : ""),
      });
      if (!text?.trim()) throw Error("EMPTY_MEETING_REPLY");
      replies.push(member.name + "\n" + text);
      const saved = workspace.db
        .prepare(
          "UPDATE runs SET result=?,operation=json_set(operation,'$.replySizes',json(?)) WHERE id=? AND status='running'",
        )
        .run(
          replies.join("\n\n"),
          JSON.stringify(replies.map((v) => v.length)),
          run.id,
        );
      if (!saved.changes) throw Error("MEETING_INTERRUPTED");
      stage("meeting_turn_saved");
    } catch (e) {
      stage("meeting_turn_failed");
      throw e;
    }
  }
  return { text: replies.join("\n\n") };
}
