import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, rm } from "node:fs/promises";
import { startWorkspace } from "./server.mjs";
import { workspaceOperations } from "./operations.mjs";
import { agentFiles } from "./agent-files.mjs";

const list = "/api/agent-files", read = list+"/file", save = list+"/save", del = list+"/delete";
const value = {kind:"delegation",agent:"reviewer",name:"Reviewer",instructions:"Review"};
const draft = {path:"notes/brief.md",revision:0,text:"Review notes"};

test("agent files require an explicit current agent and revision even across renames or path reuse",t=>{
  const db = new DatabaseSync(":memory:");
  t.after(()=>db.close());
  const ops=workspaceOperations(db), library=agentFiles(db);
  const agent=randomUUID(), other=randomUUID(), task=randomUUID();
  ops.save(agent,0,value);
  ops.save(other,0,value);
  ops.save(task,0,{kind:"task",name:"Test",body:"",status:"open"});
  const query=id=>new URLSearchParams({agent:id,path:draft.path});
  for(const id of [task,randomUUID(),"","reviewer"]){
    assert.ok(library.write(save,{...draft,agent:id})[0]>=400);
    assert.ok(library.read(list,query(id))[0]>=400);
  }
  assert.equal(library.read(list,new URLSearchParams("agent=main&agent="+agent))[0],400);
  for(const path of ["../test","memory.md","folder/MEMORY.md"]){
    assert.equal(library.write(save,{...draft,path,agent})[0],400);
  }
  const a=library.write(save,{...draft,agent})[1];
  const b=library.write(save,{...draft,agent:other,text:"Other"})[1];
  assert.notEqual(a.revision,b.revision);
  ops.save(agent,1,{...value,agent:"editor"});
  assert.equal(library.read(read,query(agent))[1].file.text,draft.text);
  assert.equal(library.write(del,{...draft,...a,agent:other})[0],409);
  assert.equal(library.write(save,{...draft,...b,agent})[0],409);
  const changed=library.write(save,{...draft,...a,text:"Edited"})[1];
  assert.equal(library.write(del,{...draft,...a})[0],409);
  assert.equal(library.write(del,{...draft,...changed})[1].deleted,true);
  assert.equal(library.write(del,{...draft,agent})[0],409);
  const again=library.write(save,{...draft,agent})[1];
  assert.equal(library.write(save,{...draft,...changed})[0],409);
  assert.ok(again.revision>changed.revision);
  assert.equal(library.read(read,query(other))[1].file.text,"Other");
  assert.equal(db.isTransaction,false);
});

test("owner file routes separate shared, main and agent files across restart and protect nonempty agents",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"sat-files-")), password=randomUUID(), agent=randomUUID();
  let server;
  const start=async()=>{server=startWorkspace({PORT:"0",SAT_DATA_DIR:dir,SAT_OWNER_TOKEN:password});await once(server,"listening")};
  const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r))};
  t.after(async()=>{await close();await rm(dir,{recursive:true,force:true})});
  async function request(path,body,status=200,auth=true){
    const response=await fetch("http://127.0.0.1:"+server.address().port+path,{
      method:body?"POST":"GET",headers:{"content-type":"application/json",
        ...(auth?{authorization:"Basic "+Buffer.from("owner:"+password).toString("base64")}:{})},
      body:body&&JSON.stringify(body)
    });
    assert.equal(response.status,status,path);
    return response.json();
  }
  await start();
  await request("/api/operations/save",{id:agent,revision:0,value});
  await request("/api/project/save",{...draft,text:"Shared"});
  await request(save,{...draft,agent:"main",text:"Main"});
  const receipt=await request(save,{...draft,agent});
  await close();await start();
  const path="?path="+encodeURIComponent(draft.path);
  await request(read+path+"&agent="+agent,null,401,false);
  await request(del,{...draft,...receipt},401,false);
  await request(list,null,400);
  await request(save,draft,400);
  assert.equal((await request("/api/project/file"+path)).text,"Shared");
  assert.equal((await request(read+path+"&agent=main")).file.text,"Main");
  assert.equal((await request(read+path+"&agent="+agent)).file.text,draft.text);
  const remove={id:agent,revision:1};
  assert.equal((await request("/api/operations/delete",remove,409)).error,"REMOVE_AGENT_FILES_FIRST");
  assert.equal((await request(del,{...draft,...receipt})).deleted,true);
  await request("/api/operations/delete",remove);
  await request(save,{...draft,agent},404);
  assert.equal((await request("/api/project/file"+path)).text,"Shared");
  assert.equal((await request(read+path+"&agent=main")).file.text,"Main");
});
