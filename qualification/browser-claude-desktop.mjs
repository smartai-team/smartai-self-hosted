import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { startWorkspace } from "../app/server.mjs";
const {chromium}=await import(process.env.SAT_PLAYWRIGHT_MODULE||"playwright");
const dir=await mkdtemp(join(tmpdir(),"sat-claude-ui-"));
const password=randomUUID();
let server,browser;
try{
  // No desktop integration or credentials available on this server.
  server=startWorkspace({SAT_DATA_DIR:dir,PORT:"0",SAT_OWNER_TOKEN:password,ANTHROPIC_API_KEY:"fixture"});
  await once(server,"listening");
  const origin="http://127.0.0.1:"+server.address().port;
  browser=await chromium.launch({executablePath:process.env.SAT_CHROME_PATH||undefined,headless:true});
  const page=await browser.newPage({httpCredentials:{origin,username:"owner",password}});
  page.setDefaultTimeout(7000);
  const errors=[],actions=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.goto(origin+"/settings");
  const click=name=>page.getByRole("button",{name,exact:true}).click();
  await page.getByText("External only",{exact:true}).waitFor();
  assert.equal(await page.evaluate(async()=> (await fetch("/api/providers/claude-desktop",{method:"POST",headers:{"content-type":"application/json"},body:'{"action":"status"}'})).status),403);
  await page.route(origin+"/api/workspace?directory=1",async route=>{
    const response=await route.fetch();
    return route.fulfill({response,json:{...await response.json(),claudeDesktop:true}});
  });
  await page.route(origin+"/api/providers/claude-desktop",async route=>{
    const {action}=route.request().postDataJSON();actions.push(action);
    return route.fulfill({json:{status:action==="sso"?"incomplete":action==="console"?"other":"signed-in"}});
  });
  await page.reload();
  await click("Sign in with Claude Code");
  const modal=page.getByRole("dialog",{name:"Claude Code"});
  await modal.getByText(/Signed in to Claude Code on this Mac/).waitFor();
  assert.deepEqual(actions,["connect"]);
  await click("SSO");
  await modal.getByText(/Sign-in did not finish/).waitFor();
  await click("Anthropic Console");
  await modal.getByText(/another authentication method/).waitFor();
  await click("Claude subscription");
  await modal.getByText(/Signed in to Claude Code on this Mac/).waitFor();
  await page.setViewportSize({width:375,height:858});
  await modal.getByRole("button",{name:"Check status"}).click();
  await modal.getByText(/Signed in to Claude Code on this Mac/).waitFor();
  assert.deepEqual(actions,["connect","sso","console","subscription","status"]);
  assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  await click("Done");
  await page.getByText("CLI signed in",{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Passed disabled host, simulated Claude desktop login, status and method selection without a real sign-in.");
}finally{
  await browser?.close();
  if(server?.listening)await new Promise(done=>server.close(done));
  await rm(dir,{recursive:true,force:true});
}
