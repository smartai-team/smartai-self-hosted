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
