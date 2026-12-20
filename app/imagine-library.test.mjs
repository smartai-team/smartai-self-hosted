import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, rm } from "node:fs/promises";
import { startWorkspace } from "./server.mjs";
import { imagineLibrary } from "./imagine-library.mjs";

const png="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
function asset(){
  return {id:randomUUID(),revision:0,kind:"cast",name:"Nina",notes:"red scarf",images:["data:image/png;base64,"+png]};
}
function store(t){
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  return imagineLibrary(db);
}
test("image revisions retain handles and reject stale edits and stale creation after delete",t=>{
  const lib=store(t), draft=asset();
  const saved=lib.write("assets","save",draft)[1].asset;
  assert.equal(saved.revision,1);
  const second=lib.write("assets","save",asset())[1].asset;
  assert.equal(second.handle,"nina-2");
  const edit={...saved,name:"New name",images:saved.urls};
  const next=lib.write("assets","save",edit)[1].asset;
  assert.equal(next.handle,saved.handle);
  assert.equal(next.revision,2);
  assert.deepEqual(next.urls,saved.urls);
  assert.equal(lib.write("assets","save",edit)[0],409);
  assert.equal(lib.write("assets","delete",saved)[0],409);
  assert.equal(lib.write("assets","delete",next)[0],200);
  assert.equal(lib.write("assets","save",draft)[0],409);
  assert.equal(lib.read().assets.length,1);
  assert.equal(lib.still(next.id,next.urls[0].split("/").pop()),undefined);
});

test("library refuses foreign URLs, mislabeled images and oversized assets without losing a prior version",t=>{
  const lib=store(t);
  const saved=lib.write("assets","save",asset())[1].asset;
  for(const images of [[],["https://example.org/still.png"],["data:image/jpeg;base64,"+png],Array(13).fill(saved.urls[0])]){
    assert.equal(lib.write("assets","save",{...saved,images})[0],400);
  }
  assert.equal(lib.write("assets","save",{...asset(),images:saved.urls})[0],400);
  const large=Buffer.alloc(5*1024*1024+1);
  assert.equal(lib.write("assets","save",{...saved,images:["data:image/png;base64,"+large.toString("base64")]})[0],413);
  assert.deepEqual(lib.read().assets,[saved]);
});

test("completed generation stills are independent copies and graph edits require the current revision",t=>{
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  db.exec("CREATE TABLE runs(id TEXT,feature TEXT,status TEXT,image BLOB)");
  const job=randomUUID();
  db.prepare("INSERT INTO runs VALUES(?,'imagine','complete',?)").run(job,Buffer.from(png,"base64"));
  const lib=imagineLibrary(db);
  const saved=lib.write("assets","save",{...asset(),images:["/api/runs/"+job+"/image"]})[1].asset;
  db.exec("DELETE FROM runs");
  assert.equal(Buffer.from(lib.still(saved.id,saved.urls[0].split("/").pop()).bytes).toString("base64"),png);
  const doc={id:randomUUID(),revision:0,name:"Test",data:{nodes:[],edges:[]}};
  for(const data of [{},{nodes:Array(101).fill({}),edges:[]},{nodes:[],edges:Array(501).fill({})}]){
    assert.equal(lib.write("graphs","save",{...doc,data})[0],400);
  }
  const g=lib.write("graphs","save",doc)[1].graph;
  assert.equal(lib.write("graphs","save",doc)[0],409);
  assert.equal(lib.write("graphs","delete",doc)[0],409);
  assert.deepEqual(lib.read().graphs,[g]);
  assert.equal(lib.write("graphs","delete",g)[0],200);
  assert.deepEqual(lib.read().graphs,[]);
});

test("owner-only library survives reopening and the provider directory distinguishes agent-only keys",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"sat-parity-")), password=randomUUID();
  const env={PORT:"0",SAT_DATA_DIR:dir,SAT_OWNER_TOKEN:password,SAT_AGENT_ANTHROPIC_API_KEY:"test-agent-only"};
  let server;
  const start=async()=>{server=startWorkspace(env);await once(server,"listening");};
  const close=async()=>{if(server?.listening)await new Promise(r=>server.close(r));};
  t.after(async()=>{await close();await rm(dir,{recursive:true,force:true});});
  function request(path,body,auth=true){
    return fetch("http://127.0.0.1:"+server.address().port+path,{
      method:body?"POST":"GET",headers:{"content-type":"application/json",
        ...(auth?{authorization:"Basic "+Buffer.from("owner:"+password).toString("base64")}:{})},
      body:body&&JSON.stringify(body),
    });
  }
  await start();
  const {asset:stored}=await (await request("/api/imagine/assets/save",asset())).json();
  const {graph}=await (await request("/api/imagine/graphs/save",{id:randomUUID(),name:"Board",revision:0,data:{nodes:[],edges:[]}})).json();
  await close();await start();
  assert.deepEqual(await (await request("/api/imagine/library")).json(),{assets:[stored],graphs:[graph]});
  assert.equal((await request(stored.urls[0],null,false)).status,401);
  const media=await request(stored.urls[0]);
  assert.equal(media.headers.get("content-type"),"image/png");
  assert.equal(Buffer.from(await media.arrayBuffer()).toString("base64"),png);
  const data=await (await request("/api/workspace?directory=1")).json();
  assert.ok(data.providerDirectory.some(m=>m.id.startsWith("anthropic/")&&m.additional&&!m.configured));
  assert.equal(data.direct.models.some(m=>m.configured),false);
  assert.equal(JSON.stringify(data).includes(env.SAT_AGENT_ANTHROPIC_API_KEY),false);
});

test("references require a single current workspace still, an API key and explicit OpenAI consent",t=>{
  const lib=store(t);
  const saved=lib.write("assets","save",asset())[1].asset;
  const ref={asset:saved.id,id:saved.urls[0].split("/").pop(),revision:saved.revision};
  const request={feature:"imagine",reference:ref,sendImageToOpenAI:true};
  const admit=(change={},ready=true)=>lib.referenceAdmission({...request,...change},null,ready);
  assert.equal(admit({sendImageToOpenAI:undefined}).status,400);
  assert.equal(admit({sendImageToOpenAI:"true"}).status,400);
  assert.equal(admit({reference:undefined}).status,400);
  assert.equal(admit({feature:"chat"}).status,400);
  assert.equal(admit({},false).status,409);
  assert.equal(store(t).referenceAdmission(request,null,true).status,409);
  assert.equal(admit({reference:{...ref,asset:randomUUID()}}).status,409);
  assert.equal(admit({reference:{...ref,id:"https://example.org/photo.png"}}).status,400);
  assert.deepEqual(admit(),{operation:{imageReference:ref}});
  const gif=lib.write("assets","save",{...asset(),images:["data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="]})[1].asset;
  assert.equal(admit({reference:{asset:gif.id,revision:1,id:gif.urls[0].split("/").pop()}}).status,400);
  const updated=lib.write("assets","save",{...saved,notes:"Blue",images:saved.urls})[1].asset;
  assert.equal(admit().status,409);
  assert.equal(admit({reference:{...ref,revision:updated.revision}}).operation.imageReference.revision,2);
});

test("a confirmed image edit cannot replay or silently turn into a text generation",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"sat-reference-")), password=randomUUID();
  const server=startWorkspace({PORT:"0",SAT_DATA_DIR:dir,SAT_OWNER_TOKEN:password,OPENAI_API_KEY:"fixture"});
  t.after(async()=>{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});});
  await once(server,"listening");
  const root="http://127.0.0.1:"+server.address().port;
  const requestFetch=globalThis.fetch;
  const calls=[];
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    calls.push({url,body:init.body});
    return Response.json({data:[{b64_json:png}]});
  });
  function request(path,body){
    return requestFetch(root+path,{method:body?"POST":"GET",headers:{
      "content-type":"application/json",authorization:"Basic "+Buffer.from("owner:"+password).toString("base64")
    },body:body&&JSON.stringify(body)});
  }
  const {asset:sheet}=await (await request("/api/imagine/assets/save",asset())).json();
  const ref={asset:sheet.id,id:sheet.urls[0].split("/").pop(),revision:sheet.revision};
  const plain={id:randomUUID(),feature:"imagine",prompt:"Test photograph"};
  const post=body=>request("/api/runs",body);
  const edit={...plain,reference:ref,sendImageToOpenAI:true};
  assert.equal((await post({...plain,reference:ref})).status,400);
  assert.equal(calls.length,0);
  assert.equal((await post(edit)).status,202);
  assert.equal((await post(edit)).status,200);
  assert.equal((await post(plain)).status,409);
  assert.equal((await post({...edit,reference:{...ref,id:randomUUID()}})).status,409);
  assert.equal((await request("/api/imagine/assets/delete",sheet)).status,200);
  assert.equal((await post(edit)).status,200);
  assert.equal((await post({...edit,id:randomUUID()})).status,409);
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,"https://api.openai.com/v1/images/edits");
  assert.equal(calls[0].body.get("image").type,"image/png");
  assert.equal(Buffer.from(await calls[0].body.get("image").arrayBuffer()).toString("base64"),png);
  const receipt=await (await request("/api/runs/"+plain.id)).json();
  assert.equal(receipt.status,"complete");
  assert.equal(JSON.stringify(receipt).includes(png),false);
  const textOnly={...plain,id:randomUUID()};
  assert.equal((await post(textOnly)).status,202);
  assert.equal((await post({...edit,id:textOnly.id})).status,409);
  assert.equal(calls.length,2);
  assert.equal(calls[1].url,"https://api.openai.com/v1/images/generations");
  assert.equal(JSON.parse(calls[1].body).prompt,plain.prompt);
});
