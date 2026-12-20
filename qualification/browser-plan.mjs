// Local owner and browser, simulated OpenAI issuer, JWKS, list and inference.
import assert from "node:assert/strict";
import {once} from "node:events";
import {randomBytes,randomUUID} from "node:crypto";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {startWorkspace} from "../app/server.mjs";
import {fakeProvider} from "./mock-plan.mjs";
const {chromium}=await import(process.env.SAT_PLAYWRIGHT_MODULE || "playwright");
const dir=await mkdtemp(join(tmpdir(),"sat-plan-"));
const password=randomUUID();
const state={refresh:0,calls:0,sub:"test-owner"};
const original=globalThis.fetch;
const remote=fakeProvider(state);
const localKeys={openclaw:randomBytes(32).toString("hex"),hermes:randomBytes(32).toString("hex")};
const env={
  OPENCLAW_BASE_URL:"http://openclaw:18789",OPENCLAW_GATEWAY_TOKEN:randomUUID(),
  HERMES_BASE_URL:"http://hermes:8642",HERMES_API_KEY:randomUUID(),
  SAT_PLAN_CLAW:localKeys.openclaw,SAT_PLAN_HERMES:localKeys.hermes,
};
let origin;
globalThis.fetch=async (url,options)=>{
  const runtime=new URL(url).hostname;
  if(!Object.hasOwn(localKeys,runtime))return remote(url,options);
  // Simulate each gateway's model client. Use the real local HTTP endpoint.
  const turn=JSON.parse(options.body);
  const result=await original(origin+"/internal/plan/"+runtime+"/v1/chat/completions",{
    method:"POST",headers:{Authorization:"Bearer "+localKeys[runtime],"Content-Type":"application/json"},
    body:JSON.stringify({model:"owner-plan",messages:[
      {role:"system",content:turn.instructions},{role:"user",content:"Say saved"}]})
  });
  assert.equal(result.status,200);
  const text=(await result.json()).choices[0].message.content;
  return Response.json({status:"completed",output:[{type:"message",role:"assistant",content:[{type:"output_text",text}]}]});
};
let server,browser;
try{
  server=startWorkspace({...env,SAT_DATA_DIR:dir,PORT:"0",SAT_OWNER_TOKEN:password,SAT_CHATGPT_SECRET:randomBytes(32).toString("hex")});
  await once(server,"listening");
  origin="http://127.0.0.1:"+server.address().port;
  state.redirect=origin+"/auth/callback";
  browser=await chromium.launch({executablePath:process.env.SAT_CHROME_PATH||undefined,headless:true});
  const page=await browser.newPage({httpCredentials:{origin,username:"owner",password}});
  page.setDefaultTimeout(8000);
  await page.route("**/*",async route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin)return route.continue();
    if(url.origin!=="https://auth.openai.com"||url.pathname!=="/api/accounts/authorize")return route.abort();
    state.params=url.searchParams;
    const params=new URLSearchParams({client_id:"issued",state:state.params.get("state"),code:"fixture"});
    return route.fulfill({status:302,headers:{location:state.redirect+"?"+params}});
  });
  const attempts=[];
  const watch=request=>{if(request.method()==="POST")attempts.push(new URL(request.url()).pathname)};
  page.on("request",watch);
  for(const [path,selector] of [["/","chat-intro"],["/build","build-intro"],["/imagine","image-inspiration"],["/chat","chat-intro"]]){
    await page.goto(origin+path);
    await page.locator("#"+selector).waitFor();
    await page.locator("#connect-plan").waitFor();
    assert.equal(await page.locator("#runtime-form").isVisible(),false);
    assert.equal(await page.locator("#submit").isDisabled(),true);
    assert.equal(await page.locator("#prompt").isEditable(),false);
    if(path==="/build"){
      const choose=page.getByRole("button",{name:"Choose template"});
      const picker=page.getByRole("dialog",{name:"New build"});
      await choose.click();
      await picker.getByPlaceholder(/Search SaaS/).fill("portfolio");
      await picker.getByRole("button",{name:"Portfolio",exact:true}).click();
      assert.equal(await page.inputValue("#prompt"),"");
      await picker.getByRole("button",{name:"Continue with Portfolio",exact:true}).click();
      const draft=await page.inputValue("#prompt");
      assert.match(draft,/Portfolio template/);
      await choose.click();
      await picker.getByRole("button",{name:"Start from scratch",exact:true}).click();
      await picker.getByRole("button",{name:"Continue with Start from scratch"}).click();
      await page.getByRole("dialog",{name:"Confirm change"}).getByText("Cancel").click();
      await picker.getByRole("button",{name:"Close",exact:true}).click();
      assert.equal(await page.inputValue("#prompt"),draft);
    }
    if(path==="/imagine"){
      await page.getByRole("button",{name:"Use Character sheet",exact:true}).click();
      assert.match(await page.inputValue("#prompt"),/character sheet/i);
      await page.click("#history-tab");
      await page.getByLabel("Search generations").waitFor();
      await page.click("#composer-tab");
      assert.equal(await page.locator("#project-browser").isVisible(),false);
    }
    await page.evaluate(()=>{
      document.getElementById("prompt").value="A sample draft";
      document.getElementById("run-form").requestSubmit();
    });
    await page.locator("#prompt").press("Enter");
  }
  assert.deepEqual(attempts,[]);
  assert.equal(state.calls,0);
  page.off("request",watch);
  await page.locator("#connect-plan").click();
  await page.locator("#plan-ok").click();
  assert.equal(state.calls,0);
  assert.equal(await page.inputValue("#direct-model"),"chatgpt/eligible");
  for (const runtime of ["lightweight","openclaw","hermes"]) {
  await page.locator('input[name="runtime"][value="'+runtime+'"]').check();
  assert.ok(await page.locator("#direct-model").isVisible());
  await page.locator("#save").click();
  await page.locator("#prompt").fill("Say saved");
  await page.locator("#submit").click();
  await page.locator("#status").getByText("Complete",{exact:true}).waitFor();
  await page.reload();
  const data=await page.evaluate(async()=> (await fetch("/api/workspace")).json());
  assert.equal(data.runs[0].status,"complete");
  assert.equal(data.modelId,"chatgpt/eligible");
  assert.equal(data.runtime,runtime);
  assert.equal(data.runs[0].runtime,runtime);
  await page.goto(origin+"/settings");
  }
  assert.equal(state.calls,3);
  const directory=page.locator("#provider-directory");
  await directory.getByText("OpenAI plan (Codex)").waitFor();
  for (const label of ["Claude Code","Anthropic","Google Gemini","OpenAI","Kimi","Grok","Z.ai","OpenRouter"]) {
    await directory.getByText(label==="Claude Code"?label:label+" API Key",{exact:true}).waitFor();
  }
  await directory.locator("section").filter({hasText:"Anthropic API Key"}).getByRole("button",{name:"Setup instructions"}).click();
  await page.getByRole("dialog").getByText("SAT_AGENT_ANTHROPIC_API_KEY").waitFor();
  await page.getByRole("button",{name:"Done",exact:true}).click();
  for (const layout of ["List","Grid"]) {
    await directory.getByRole("button",{name:layout,exact:true}).click();
    await directory.locator("#connect-plan").waitFor();
    assert.equal(await page.locator("#connect-plan").count(),1);
    assert.equal(await directory.getByText("Connected",{exact:true}).count(),1);
    assert.equal(await directory.locator('img[src="/brand/providers/claude.svg"]').count(),2);
    await directory.getByRole("button",{name:"Sign-in instructions"}).click();
    await page.getByRole("dialog").getByText("claude auth login",{exact:true}).waitFor();
    await page.getByRole("button",{name:"Done",exact:true}).click();
  }
  await page.locator("#disconnect-plan").click();
  await page.getByText("Disconnected.",{exact:true}).waitFor();
  assert.equal(await page.locator("#runtime-form").isVisible(),false);
  await page.goto(origin+"/chat");
  await page.locator("#connect-plan").waitFor();
  await page.locator("#chat-intro").waitFor();
  assert.equal(await page.locator("#submit").isDisabled(),true);
  assert.equal(state.calls,3);
  console.log("Disconnected previews, plan browser sign-in, model selection, three simulated runtime responses, reload and disconnect passed");
}finally{
  globalThis.fetch=original;
  await browser?.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  await rm(dir,{recursive:true,force:true});
}
