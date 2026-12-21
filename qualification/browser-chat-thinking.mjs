// Real local admission and request serialization. Never call external providers.
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { startWorkspace } from "../app/server.mjs";
import { workspaceOperations } from "../app/operations.mjs";
import { openWorkspace } from "../app/store.mjs";
const {chromium}=await import(process.env.SAT_PLAYWRIGHT_MODULE || "playwright");
const dir=await mkdtemp(join(tmpdir(),"sat-thinking-")),password=randomUUID(),original=globalThis.fetch;
let server,browser;
try {
  const ws=openWorkspace(dir,"openai/gpt-6-luna");
  workspaceOperations(ws.db).save(randomUUID(),0,{kind:"skill",name:"Local review",skill:"local-review"});
  workspaceOperations(ws.db).save(randomUUID(),0,{kind:"skill",name:"Local goal",skill:"goal"});
  const agent=randomUUID();
  workspaceOperations(ws.db).save(agent,0,{kind:"delegation",name:"Writer",agent:"writer",
    instructions:"Write a brief reply",agentModel:"openai/gpt-6-sol"});
  ws.close();
  const requests=[];
  globalThis.fetch=async (url,init)=>{
    assert.equal(new URL(url).hostname,"api.openai.com");
    requests.push(JSON.parse(init.body));
    return Response.json({status:"completed",output:[{type:"message",role:"assistant",
      content:[{type:"output_text",text:"Ready for review"}]}]});
  };
  server=startWorkspace({PORT:"0",SAT_OWNER_TOKEN:password,SAT_DATA_DIR:dir,
    SAT_AGENT_WORKSPACE:dir,OPENAI_API_KEY:"fixture",SAT_LIGHTWEIGHT_MODEL:"gpt-6-luna"});
  await once(server,"listening");
  const origin="http://127.0.0.1:"+server.address().port;
  browser=await chromium.launch({executablePath:process.env.SAT_CHROME_PATH||undefined,headless:true});
  const page=await browser.newPage({httpCredentials:{origin,username:"owner",password},colorScheme:"dark"});
  await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const snap=async name=>{
    if(process.env.SAT_SCREENSHOTS) await page.screenshot({path:join(process.env.SAT_SCREENSHOTS,name+".png")});
  };
  const open=async name=>{
    await page.getByTestId("chat-composer-plus-menu").click();
    await page.locator('[data-chat-section="'+name+'"]').click();
  };
  const sub=page.locator(".plus-sub");
  const button=name=>sub.getByRole("button",{name,exact:true});
  await page.goto(origin+"/chat");
  await open("model");
  const group=button("OpenAI");
  await group.waitFor();
  assert.equal(await group.getAttribute("aria-expanded"),"true");
  await group.click();
  assert.equal(await sub.getByRole("menuitemradio").count(),0);
  await group.click();
  await button("High").click();
  assert.equal(await button("High").getAttribute("aria-pressed"),"true");
  await snap("thinking");
  await page.reload();
  await page.setViewportSize({width:390,height:820});
  await open("model");
  assert.equal(await button("High").getAttribute("aria-pressed"),"true");
  await group.waitFor();
  await snap("thinking-mobile");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.fill("#prompt","Review my plan");
  await page.click("#submit");
  await page.getByText("Ready for review",{exact:true}).first().waitFor();
  assert.deepEqual(requests.map(x=>x.reasoning),[{effort:"high"}]);
  await page.setViewportSize({width:1280,height:800});
  await open("skills");
  await sub.getByText("Local review").waitFor();
  const commands=["goal","create-skill","create-artifact","create-task","create-agent"];
  assert.deepEqual(await sub.getByRole("menuitem").allInnerTexts(),
    [...commands.map((token,i)=>token+"\n"+(i===4?"hire":"always available")),"Local review"]);
  await snap("chat-starters");
  for(const token of commands){
    if(token!=="goal") await open("skills");
    await sub.getByText(token,{exact:true}).click();
    assert.equal(await page.inputValue("#prompt"),"/"+token+" ");
    assert.equal(await page.isChecked("#allow-actions"),false);
    assert.equal(requests.length,1);
    await page.fill("#prompt","");
  }
  await page.fill("#prompt","Existing draft");
  await open("skills");
  await sub.getByText("goal",{exact:true}).click();
  assert.equal(await page.inputValue("#prompt"),"Existing draft /goal ");
  await page.fill("#prompt","");
  await page.goto(origin+"/skills");
  await page.getByText("create-agent",{exact:true}).click();
  await snap("starter-skills");
  await page.getByRole("searchbox").first().fill("create-agent");
  await page.getByText("No custom skills match.",{exact:false}).waitFor();
  await page.getByText("create-agent",{exact:true}).waitFor();
  await page.goto(origin+"/chat?agent="+agent);
  await open("model");
  assert.equal(await button("Auto").getAttribute("aria-pressed"),"true");
  await button("Medium").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.fill("#prompt","Write a brief reply");
  await page.click("#submit");
  await page.getByText("Ready for review",{exact:true}).first().waitFor();
  assert.deepEqual(requests.map(x=>[x.model,x.reasoning.effort]),[["gpt-6-luna","high"],["gpt-6-sol","medium"]]);
  assert.deepEqual(errors,[]);
  console.log("PASS provider grouping, effort, reload, narrow screen, request delivery and five built-in commands and custom skills");
} finally {
  await browser?.close();
  server?.close();
  globalThis.fetch=original;
  await rm(dir,{recursive:true,force:true});
}
