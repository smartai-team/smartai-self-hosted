// Personal workspace UI metadata only. Pinning cannot change the order of
// the transcript supplied to a provider, replay a run, or start a new one.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const invalid=[400,{error:"INVALID_CHAT_SELECTION"}];
export function chatHistory(db){
  db.exec("CREATE TABLE IF NOT EXISTS chat_pins(run TEXT PRIMARY KEY, pinned INTEGER NOT NULL, revision INTEGER NOT NULL)");
  const rows=db.prepare(`
    SELECT r.id, r.rowid AS cursor, r.status,
      substr(r.prompt,1,150) AS title,
      CASE WHEN r.feature='delegation' THEN json_extract(r.operation,'$.agent') ELSE 'main' END AS agent,
      coalesce(p.pinned,0) AS pinned, coalesce(p.revision,0) AS revision
    FROM runs r LEFT JOIN chat_pins p ON p.run=r.id
    WHERE r.feature IN ('chat','delegation')
      AND (coalesce(p.pinned,0)<? OR (coalesce(p.pinned,0)=? AND r.rowid<?))
    ORDER BY coalesce(p.pinned,0) DESC, r.rowid DESC LIMIT 31`);
  const save=db.prepare(`INSERT INTO chat_pins(run,pinned,revision)
    SELECT r.id,?,?+1 FROM runs r LEFT JOIN chat_pins p ON p.run=r.id
    WHERE r.id=? AND r.feature IN ('chat','delegation') AND coalesce(p.revision,0)=?
    ON CONFLICT(run) DO UPDATE SET pinned=excluded.pinned,revision=excluded.revision`);
  function page(query){
    const cursor=query.get("cursor");
    const match=cursor===null?null:/^([01]):([1-9]\d{0,15})$/.exec(cursor);
    if(cursor!==null&&(!match||!Number.isSafeInteger(+match[2])||query.getAll("cursor").length!==1))return invalid;
    const lane=match?+match[1]:2;
    const items=rows.all(lane,lane,match?+match[2]:0);
    const next=items.length>30 ? items[29].pinned+":"+items[29].cursor : null;
    return [200,{items:items.slice(0,30).map(({cursor,pinned,...r})=>({...r,pinned:Boolean(pinned)})),next}];
  }
  function pin(input){
    const {id,pinned,revision}=input??{};
    if(typeof id!=="string"||!uuid.test(id)||typeof pinned!=="boolean"||
        !Number.isSafeInteger(revision)||revision<0||revision>=Number.MAX_SAFE_INTEGER)return invalid;
    if(!save.run(+pinned,revision,id,revision).changes)return [409,{error:"CHAT_CHANGED"}];
    return [200,{id,pinned,revision:revision+1}];
  }
  return {page,pin};
}
