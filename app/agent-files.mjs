import { z } from "zod";
import { projectPath } from "./sandbox.mjs";

const owner = z.string().uuid().or(z.literal("main"));
const filename = projectPath.refine(path => !/(^|\/)memory\.md$/i.test(path));
const update = z.strictObject({
  agent: owner,
  path: filename,
  revision: z.number().int().nonnegative(),
  text: z.string().max(64000).refine(text => text.isWellFormed() && !text.includes("\0")),
});
const invalid = [400, { error: "INVALID_FILE" }];
const missing = [404, { error: "AGENT_NOT_FOUND" }];
const conflict = [409, { error: "REVISION_CHANGED" }];

// A separate table keeps agent files out of shared project listings, search,
// tools and builds. Agent IDs remain stable across renames and duplicate roles.
export function agentFiles(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_files(
      revision INTEGER PRIMARY KEY AUTOINCREMENT,
      agent TEXT NOT NULL, path TEXT NOT NULL, text TEXT NOT NULL,
      UNIQUE(agent,path)
    );
    CREATE TRIGGER IF NOT EXISTS agent_files_protect_owner
    BEFORE DELETE ON operations
    WHEN EXISTS (SELECT 1 FROM agent_files WHERE agent=OLD.id)
    BEGIN SELECT RAISE(ABORT, 'REMOVE_AGENT_FILES_FIRST'); END;
  `);
  const exists = db.prepare("SELECT 1 FROM operations WHERE id=? AND json_extract(value,'$.kind')='delegation'");
  const known = id => id === "main" || !!exists.get(id);
  const list = db.prepare("SELECT path,revision,length(text) AS size FROM agent_files WHERE agent=? ORDER BY path");
  const get = db.prepare("SELECT path,revision,text FROM agent_files WHERE agent=? AND path=?");
  const count = db.prepare("SELECT count(*) AS total FROM agent_files WHERE agent=?");
  const remove = db.prepare("DELETE FROM agent_files WHERE agent=? AND path=? AND revision=?");
  const insert = db.prepare("INSERT INTO agent_files(agent,path,text) VALUES(?,?,?)");
  function read(route, params) {
    const agent = params.get("agent");
    if (params.getAll("agent").length !== 1 || !owner.safeParse(agent).success) return invalid;
    if (!known(agent)) return missing;
    if (route === "/api/agent-files") return [200, { agent, files:list.all(agent) }];
    const path = params.get("path");
    if (route !== "/api/agent-files/file" || params.getAll("path").length !== 1 || !filename.safeParse(path).success)
      return invalid;
    return [200, { agent, file:get.get(agent,path) ?? null }];
  }
  function write(route, input) {
    const deletion = route === "/api/agent-files/delete";
    const result = update.safeParse(input);
    if ((!deletion && route !== "/api/agent-files/save") || !result.success) return invalid;
    const { agent,path,text,revision } = result.data;
    db.exec("BEGIN IMMEDIATE");
    try {
      if (!known(agent)) return missing;
      const current = get.get(agent,path);
      if ((current?.revision ?? 0) !== revision || (deletion && !current)) return conflict;
      if (!current && count.get(agent).total >= 100) return [409, {error:"PROJECT_FULL"}];
      if (current && !remove.run(agent,path,revision).changes) return conflict;
      // Fresh revisions across all agents also reject a stale edit after delete/recreate.
      const receipt = deletion ? {deleted:true} : {revision:Number(insert.run(agent,path,text).lastInsertRowid)};
      db.exec("COMMIT");
      return [200, {agent,path,...receipt}];
    } finally {
      if (db.isTransaction) db.exec("ROLLBACK");
    }
  }
  return {read,write};
}
