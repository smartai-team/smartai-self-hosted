// Local interactive sign-in only. The CLI owns the browser flow, keychain and
// callback. Never return its stdout, error text, auth URL or account identity.
import {execFile} from "node:child_process";
import {accessSync,constants} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";

const methods=new Map([["subscription",["--claudeai"]],["console",["--console"]],["sso",["--sso"]]]);
export function desktopClaude(env) {
  if(process.platform!=="darwin" || env.SAT_BIND!=="127.0.0.1" ||
    env.SAT_CLAUDE_DESKTOP!=="1" || !env.SAT_LOCAL_PORT || process.getuid()===0) return null;
  const home=homedir();
  const cli=join(home,".local/bin/claude");
  try{accessSync(cli,constants.X_OK)}catch{return null}
  // Run outside any project, without the workspace server's provider keys.
  const childEnv={HOME:home,PATH:"/usr/bin:/bin:/usr/sbin:/sbin",LANG:"en_US.UTF-8"};
  return claudeSession((args,signal,timeout)=>new Promise(resolve=>{
    const child=execFile(cli,args,{cwd:home,env:childEnv,signal,timeout,maxBuffer:32768},
      (error,out)=>{
        if(error && error.code!==1)return resolve("unknown");
        if(args[1]==="login")return resolve(error?"failed":"done");
        try{
          const data=JSON.parse(out);
          if(error && data.loggedIn===false)return resolve("signed-out");
          if(!error && data.loggedIn===true)return resolve(data.authMethod==="claude.ai"?"signed-in":"other");
        }catch{}
        resolve("unknown");
      });
    child.stdin?.end();
  }));
}
export function claudeSession(invoke){
  let pending=false,closed=false;
  const controller=new AbortController();
  const call=(args,timeout)=>invoke(args,controller.signal,timeout);
  async function handle(input){
    if(!input||Object.keys(input).length!==1||!(input.action==="status"||input.action==="connect"||methods.has(input.action)))
      return [400,{status:"invalid"}];
    if(pending || closed)return [409,{status:"busy"}];
    pending=true;
    try{
      if(input.action==="connect"){
        const current=await call(["auth","status","--json"],10000);
        if(current!=="signed-out")return [200,{status:["signed-in","other"].includes(current)?current:"unknown"}];
      }
      if(input.action!=="status"){
        const result=await call(["auth","login",...methods.get(input.action==="connect"?"subscription":input.action)],120000);
        if(result!=="done")return [200,{status:"incomplete"}];
      }
      const value=await call(["auth","status","--json"],10000);
      return [200,{status:["signed-in","signed-out","other"].includes(value)?value:"unknown"}];
    }catch{return [200,{status:"unknown"}]}
    finally{pending=false}
  }
  return {handle,close(){closed=true;controller.abort()}};
}
