import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import {openWorkspace} from "./store.mjs";
import {chatHistory} from "./chat-history.mjs";

function sample(t){
  const dir=mkdtempSync(join(tmpdir(),"sat-history-"));
  let store=openWorkspace(dir,"local");
  t.after(()=>{store.close();rmSync(dir,{force:true,recursive:true})});
  const add=(feature,operation=null)=>store.admit(randomUUID(),feature,"A message",operation).run;
  return {add,history:chatHistory(store.db),restart(){store.close();store=openWorkspace(dir,"local");return chatHistory(store.db)}};
}
test("pin state persists independently of generated content, roles are projected safely",t=>{
  const {add,history,restart}=sample(t);
  const {id}=add("delegation",{agent:"editor",instructions:"private"});
  const later=add("chat");
  const ignored=add("factory");
  const page=store=>store.page(new URLSearchParams())[1].items;
  assert.equal(history.pin({id:ignored.id,pinned:true,revision:0})[0],409);
  assert.equal(history.pin({id,pinned:"true",revision:0})[0],400);
  assert.deepEqual(page(history).map(x=>x.id),[later.id,id]);
  assert.deepEqual(history.pin({id,pinned:true,revision:0}),[200,{id,pinned:true,revision:1}]);
  const reopened=restart();
  const list=page(reopened);
  assert.equal(list[0].agent,"editor");
  assert.equal(list[0].id,id);
  assert.equal(list[0].pinned,true);
  assert.equal(list[1].agent,"main");
  assert.ok(!JSON.stringify(list).includes("private"));
  assert.equal(reopened.pin({id,pinned:false,revision:0})[0],409);
  assert.equal(reopened.pin({id,pinned:false,revision:1})[0],200);
  assert.deepEqual(page(reopened).map(x=>x.id),[later.id,id]);
});
test("older chats remain accessible across the default recent run cap",t=>{
  const {add,history}=sample(t);
  const ids=Array.from({length:71},()=>add("chat").id);
  ids.slice(0,34).forEach(id=>history.pin({id,pinned:true,revision:0}));
  let cursor=null;
  const seen=[];
  do{
    const [status,page]=history.page(new URLSearchParams(cursor?{cursor}:{}));
    assert.equal(status,200);
    seen.push(...page.items.map(row=>row.id));
    cursor=page.next;
  }while(cursor);
  assert.deepEqual(seen,[...ids.slice(0,34).reverse(),...ids.slice(34).reverse()]);
  for(const bad of ["cursor=x","cursor=0:-1","cursor=1:123&cursor=0:33","cursor=1:9999999999999999"])
    assert.equal(history.page(new URLSearchParams(bad))[0],400);
});
test("a continued session keeps its original title and pin, and isolates agent revisions", t=>{
 const dir=mkdtempSync(join(tmpdir(),"sat-continued-"));
 const ws=openWorkspace(dir,"local"),history=chatHistory(ws.db);
 t.after(()=>{ws.close();rmSync(dir,{force:true,recursive:true})});
 const first=randomUUID(),next=randomUUID();
 ws.admit(first,"chat","First",null,history.thread(first,null));
 history.pin({id:first,pinned:true,revision:0});
 const run=ws.admit(next,"chat","Second",null,history.thread(next,first)).run;
 assert.equal(history.earlier(run)[0].prompt,"First");
 const list=history.page(new URLSearchParams())[1].items;
 assert.equal(list.length,1);
 assert.equal(list[0].pinned,true);
 assert.equal(list[0].title,"First");
 assert.equal(list[0].id,next);
 assert.equal(history.pin({id:next,pinned:false,revision:1})[0],200);
 const agent={id:randomUUID(),kind:"delegation",revision:1};
 assert.equal(history.thread(randomUUID(),first,agent),false);
 const child=randomUUID();
 ws.admit(child,"delegation","Editor",agent,child);
 assert.equal(history.thread(randomUUID(),child),false);
 assert.equal(history.thread(randomUUID(),child,{...agent,revision:2}),false);
 assert.equal(history.thread(randomUUID(),child,agent),child);
 assert.ok(history.running(child));
 ws.db.prepare("UPDATE runs SET status='complete' WHERE id=?").run(child);
 assert.ok(!history.running(child));
});

test("history projects meeting names and agent IDs without exposing prompts or member definitions",t=>{
  const {add,history}=sample(t);
  const agent={kind:"delegation",id:randomUUID(),agent:"editor",name:"Editor",instructions:"private"};
  const one=add("delegation",agent),two=add("delegation",agent);
  const meeting=add("meeting",{kind:"meeting",name:"Design review",members:[agent]});
  const items=()=>history.page(new URLSearchParams())[1].items;
  assert.deepEqual(items().map(r=>[r.feature,r.operationId,r.rootId]),[
    ["meeting",null,meeting.id],["delegation",agent.id,two.id],["delegation",agent.id,one.id],
  ]);
  assert.equal(items()[0].title,"Design review");
  assert.doesNotMatch(JSON.stringify(items()[0]),/A message|private|members|editor/);
  assert.equal(history.pin({id:meeting.id,pinned:true,revision:0})[0],200);
  assert.equal(items()[0].pinned,true);
});

test("meeting continuation retains one pinned root and only the meeting transcript",t=>{
  const dir=mkdtempSync(join(tmpdir(),"sat-meeting-history-"));
  const ws=openWorkspace(dir,"local"),history=chatHistory(ws.db);
  t.after(()=>{ws.close();rmSync(dir,{force:true,recursive:true})});
  const id=randomUUID(),op={kind:"meeting",name:"Review",members:[]};
  ws.admit(id,"meeting","Original",op,id);
  history.pin({id,pinned:true,revision:0});
  ws.admit(randomUUID(),"chat","Unrelated");
  const next=ws.admit(randomUUID(),"meeting","Next",op,id).run;
  assert.deepEqual(history.earlier(next).map(r=>r.prompt),["Original"]);
  const rows=history.page(new URLSearchParams())[1].items;
  assert.equal(rows.length,2);
  assert.equal(rows[0].id,next.id);
  assert.equal(rows[0].rootId,id);
  assert.equal(rows[0].pinned,true);
  assert.equal(history.pin({id:next.id,pinned:false,revision:1})[0],200);
});
