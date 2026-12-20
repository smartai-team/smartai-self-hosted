import test from "node:test";
import assert from "node:assert/strict";
import {claudeSession,desktopClaude} from "./claude-desktop.mjs";

test("desktop sign-in is unavailable by default and for network listeners",()=>{
  assert.equal(desktopClaude({}),null);
  assert.equal(desktopClaude({SAT_LOCAL_PORT:"1234",SAT_BIND:"0.0.0.0",SAT_CLAUDE_DESKTOP:"1"}),null);
});
test("Connect keeps a working CLI login, asks Claude to sign in only when needed and verifies status",async()=>{
  const calls=[],results=["signed-in","signed-out","done","signed-in","unknown","other"];
  const cli=claudeSession(async args=>{calls.push(args.join(" "));return results.shift()});
  for(const status of ["signed-in","signed-in","unknown","other"])
    assert.deepEqual(await cli.handle({action:"connect"}),[200,{status}]);
  assert.deepEqual(calls,["auth status --json","auth status --json","auth login --claudeai","auth status --json","auth status --json","auth status --json"]);
});
test("only CLI-owned methods can run and failed sign-ins never report a connection",async()=>{
  const calls=[];
  const cli=claudeSession(async args=>{calls.push(args.join(" "));return "failed"});
  for(const input of [{},null,{action:"other"},{action:"login"},{action:"sso",arg:"unknown"}])
    assert.equal((await cli.handle(input))[0],400);
  for(const action of ["console","sso","subscription"])
    assert.deepEqual(await cli.handle({action}),[200,{status:"incomplete"}]);
  assert.deepEqual(calls,["auth login --console","auth login --sso","auth login --claudeai"]);
});
test("CLI requests are serialized and raw process errors are never returned",async()=>{
  const cli=claudeSession((args,signal)=>new Promise((_,reject)=>signal.addEventListener("abort",()=>reject(Error("private process details")))));
  const starting=cli.handle({action:"status"});
  assert.equal((await cli.handle({action:"subscription"}))[0],409);
  cli.close();
  assert.deepEqual(await starting,[200,{status:"unknown"}]);
});
