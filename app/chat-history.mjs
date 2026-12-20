// Personal workspace UI metadata only. Pinning cannot change the order of
// the transcript supplied to a provider, replay a run, or start a new one.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const invalid=[400,{error:"INVALID_CHAT_SELECTION"}];
export function chatHistory(db){
  db.exec("CREATE TABLE IF NOT EXISTS chat_pins(run TEXT PRIMARY KEY, pinned INTEGER NOT NULL, revision INTEGER NOT NULL)");
  const rows=db.prepare(`
    SELECT r.id, r.rowid AS cursor, r.status, r.feature, root.id AS rootId,
      CASE WHEN r.feature='meeting' THEN substr(json_extract(root.operation,'$.name'),1,150)
           ELSE substr(root.prompt,1,150) END AS title,
      CASE WHEN r.feature='delegation' THEN json_extract(r.operation,'$.id') END AS operationId,
      CASE WHEN r.feature='delegation' THEN json_extract(r.operation,'$.agent') ELSE 'main' END AS agent,
      coalesce(p.pinned,0) AS pinned, coalesce(p.revision,0) AS revision
    FROM runs r JOIN runs root ON root.id=coalesce(r.threadId,r.id) LEFT JOIN chat_pins p ON p.run=root.id
    WHERE r.feature IN ('chat','delegation','meeting')
      AND NOT EXISTS (SELECT 1 FROM runs later WHERE later.threadId=root.id AND later.rowid>r.rowid)
      AND (coalesce(p.pinned,0)<? OR (coalesce(p.pinned,0)=? AND r.rowid<?))
    ORDER BY coalesce(p.pinned,0) DESC, r.rowid DESC LIMIT 31`);
  const save=db.prepare(`INSERT INTO chat_pins(run,pinned,revision)
    SELECT coalesce(r.threadId,r.id),?,?+1 FROM runs r LEFT JOIN chat_pins p ON p.run=coalesce(r.threadId,r.id)
    WHERE r.id=? AND r.feature IN ('chat','delegation','meeting') AND coalesce(p.revision,0)=?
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
  // The owner chooses a prior turn. Resolve the root locally and never
  // continue a thread under another agent or another agent revision.
  function thread(id,parent,operation=null){
    if(parent===undefined)return null;
    if(parent===null)return id;
    if(typeof parent!=="string"||!uuid.test(parent))return false;
    const row=db.prepare("SELECT id,threadId,feature,operation FROM runs WHERE id=?").get(parent);
    if(!row)return false;
    if(operation){
      const previous=JSON.parse(row.operation||"null");
      if(row.feature!=="delegation"||operation.kind!=="delegation"||operation.id!==previous?.id||
         operation.revision!==previous?.revision)return false;
    }else if(row.feature!=="chat")return false;
    return row.threadId??row.id;
  }
  function earlier(run){
    if(!run.threadId)return [];
    return db.prepare(`SELECT id,prompt,result,status,json_extract(operation,'$.replySizes') AS sizes,
        (SELECT json_group_array(json_object('name',json_extract(f.value,'$.name'))) FROM json_each(runs.chatFiles) f) AS filenames
       FROM runs
      WHERE (threadId=? OR id=?) AND rowid<(SELECT rowid FROM runs WHERE id=?)
      AND feature=? ORDER BY rowid DESC LIMIT 40`).all(run.threadId,run.threadId,run.id,run.feature).reverse().map(({sizes,filenames,...turn})=>({
        ...turn,files:JSON.parse(filenames),...(sizes?{replySizes:JSON.parse(sizes)}:{})
      }));
  }
  function running(root){
    return !!db.prepare("SELECT 1 FROM runs WHERE (id=? OR threadId=?) AND status='running' LIMIT 1").get(root,root);
  }
  return {page,pin,thread,earlier,running};
}
