import {meetingDialog,filePreviews,renderRound,clearSpeakers} from "./meeting.js";
import { setupMemory } from "./memory.js";
import { showBuild } from "./build.js";
const $ = (id) => document.getElementById(id);
const memory=setupMemory(api);
let state,meeting,meetingRequest;
const thinking=()=>window.satChat?.thinking?.();
const attachments=()=>window.satChat?.attachments?.()||[];
const hasDraft=()=>Boolean($("prompt").value.trim()||attachments().length||window.satChat?.attachmentsBusy?.());
function participants(){
 return Array.from($("agent-picker").options).filter(o=>!o.disabled).map(o=>({
    id:o.value||"main",agent:o.dataset.agent||"main",name:o.dataset.name||"Main agent",
    revision:Number(o.dataset.revision||0),model:o.dataset.model||state.modelId||state.runtime
 }));
}
async function newChat(id="",room=null){
 if(!providerReady||targetPending||$("submit").disabled||window.satChat?.attachmentsBusy?.())return;
 if(room&&attachments().length){$("status").textContent="Remove attachments before starting a meeting.";return}
 if(hasDraft()&&!await window.satConfirm("Move this draft to the new conversation?"))return;
 const picker=$("agent-picker");
 if(!Array.from(picker.options).some(o=>o.value===id&&!o.disabled))return;
 ++displayRequest;clearTimeout(monitoring);
 $("allow-project").checked=$("allow-actions").checked=false;
 picker.value=id;meeting=room;displayed=null;
 clearSpeakers();$("detail").replaceChildren();$("status").textContent="";
 history.pushState(null,"","/chat");
 $("chat-intro").hidden=true;
 updateActionControl();showHistoryPanel();$("prompt").focus();
}
const imagineTabs={composer:"composer-tab",generations:"history-tab",graph:"graph-tab",assets:"assets-tab"};
function readImagineTab(){
  const tab=new URLSearchParams(location.search).get("tab");
  return Object.hasOwn(imagineTabs,tab)?tab:"composer";
}
let surface=readImagineTab();
let initialRunId;
function selectSurface(next,runId){
  if(!state)return;
  const url=new URL(location.href);
  if(next==="composer")url.searchParams.delete("tab");
  else url.searchParams.set("tab",next);
  if(url.href!==location.href)history.pushState(null,"",url);
  surface=next;
  initialRunId=runId;
  showRuns();
}
let providerReady = false;
let previewOnly = false;
let monitoring;
let displayRequest = 0;
let restartChoice;
const names = {
  meeting:"Meeting", chat: "Chat", agent: "Subagent", sms: "SMS draft", connector: "Connector", workflow: "Workflow", skill: "Skill", delegation: "Agent handoff", pulse: "Pulse",
  build: "Build",
  imagine: "Imagine",
  factory: "Factory",
};
const descriptions = {
  openclaw: "Uses your OpenClaw gateway.",
  hermes: "Uses your Hermes Agent server.",
  lightweight: "Uses the provider you choose. No agent gateway needed.",
};
async function api(path, body) {
  // A disconnected workspace may browse its local history and start sign-in.
  if (previewOnly && body && path !== "/api/plan/begin") throw Error("Connect your plan and choose a model first.");
  const res = await fetch(
    path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!res.ok) {
    const data = await res.json();
    throw Error(
      (data.error || "REQUEST_FAILED").toLowerCase().replaceAll("_", " "),
    );
  }
  return res.json();
}
function report(err) {
  $("status").textContent = err.message;
}
function runtimeName(id) {
  return state.options.find((r) => r.id === id)?.label || id;
}
function listRestarts() {
  const list = $("restart-list");
  list.replaceChildren();
  $("restart-panel").hidden = !state.restartable.length;
  for (const run of state.restartable) {
    const row = document.createElement("div");
    const label = document.createElement("p");
    label.textContent =
      names[run.feature] +
      " on " +
      runtimeName(run.runtime) +
      " · " +
      run.prompt;
    const button = document.createElement("button");
    button.textContent = "Restart on " + runtimeName(state.runtime) + "…";
    button.onclick = () => {
      restartChoice = {
        original: run.id,
        runtime: state.runtime,
        revision: state.revision,
      };
      $("restart-heading").textContent =
        "Restart this " +
        names[run.feature] +
        " on " +
        runtimeName(state.runtime) +
        "?";
      $("restart-brief").textContent = run.prompt;
      $("restart-impact").textContent =
        "The workspace will stop waiting for " +
        runtimeName(run.runtime) +
        " and send the original brief to " +
        runtimeName(state.runtime) +
        ". " +
        (run.feature === "factory"
          ? "The Factory starts again at its first step. Completed steps may repeat. "
          : "The new attempt starts from the beginning. ") +
        (run.feature === "chat"
          ? "Any SAT runs already started by this chat continue independently. "
          : "") +
        "The original attempt stays in your history.";
      $("restart-dialog").showModal();
      $("keep-running").focus();
    };
    row.append(label, button);
    list.append(row);
  }
}
$("keep-running").onclick = () => $("restart-dialog").close();
$("confirm-restart").onclick = async () => {
  if (!providerReady || !restartChoice) return;
  const choice = restartChoice;
  restartChoice = null;
  $("restart-dialog").close();
  try {
    const run = await api("/api/runs/restart", choice);
    if (location.pathname === "/settings") {
      location.assign("/?run=" + run.id);
      return;
    }
    await load();
    history.pushState(null,"",location.pathname+"?run="+run.id);
    await show(run.id);
  } catch (err) {
    report(err);
    await load();
  }
};
// Carry only a local recipient or the fixed demo through setup in this tab.
const resumeKey="sat.setup.chat.v1";
function chatDestination(query){
  if(query.has("agent")){
    const id=query.get("agent");
    return "/chat?agent="+(/^[0-9a-f-]{36}$/i.test(id)?id:"unavailable");
  }
  return query.get("demo")==="artifact"?"/chat?demo=artifact":"";
}
const query=new URLSearchParams(location.search);
let nextChat=location.pathname==="/chat"?chatDestination(query):"";
if(location.pathname==="/settings" && query.has("plan")){
  nextChat=chatDestination(new URLSearchParams(sessionStorage.getItem(resumeKey)||""));
  sessionStorage.removeItem(resumeKey);
}
$("connect-plan").onclick=async event=>{
  event.target.disabled=true;
  try {
    sessionStorage.removeItem(resumeKey);
    if(nextChat)sessionStorage.setItem(resumeKey,nextChat.split("?")[1]);
    location.assign((await api("/api/plan/begin",{})).url);
  }
  catch(error){ report(error); event.target.disabled=false; }
};
$("disconnect-plan").onclick=async event=>{
  event.target.disabled=true;
  try {
    const result=await api("/api/plan/disconnect",{});
    await load();
    $("status").textContent=result.revoked ? "Disconnected." :
      "Disconnected locally. Revocation was not confirmed. Check connected apps in ChatGPT settings.";
  }catch(error){report(error)}
  finally{event.target.disabled=false}
};
$("plan-ok").onclick=()=>$("plan-welcome").close();
async function load() {
  state = await api(["build","imagine"].includes(route) ? "/api/workspace?feature="+route :
    route==="settings"?"/api/workspace?directory=1":"/api/workspace");
  providerReady = Boolean(state.runtime) && (!state.plan || state.plan.connected === true) &&
    ((!state.plan && state.runtime!=="lightweight") || state.direct.models.some(m=>m.id===state.modelId && m.configured));
  previewOnly = Boolean(state.plan && !state.plan.connected && ["","chat","build","imagine"].includes(route));
  if (location.pathname === "/settings") {
    const directory = $("provider-directory");
    directory.providers = {
      claudeDesktop: state.claudeDesktop===true,
      subscription: state.plan ? { connected: !!state.plan.connected } : null,
      planModels: state.plan ? state.direct.models.map(({id})=>id) : [],
      models: state.providerDirectory ?? state.direct.models,
    };
    directory.dispatchEvent(new Event("providers"));
  }
  const setup = !providerReady || location.pathname === "/settings";
  if (providerReady) listRestarts();
  else {
    $("restart-panel").hidden=true;
    restartChoice=undefined;
    $("restart-dialog").close();
  }
  $("model-panel").classList.toggle("sat-connect-banner",previewOnly);
  $("workspace").classList.toggle("sat-preview-only",previewOnly);
  const missingImageKey=route==="imagine"&&!state.imageProviderReady;
  $("run-button").disabled=!providerReady||missingImageKey;
  $("image-setup").hidden=!missingImageKey;
  $("image-cost").hidden=route!=="imagine"||missingImageKey;
  $("prompt").readOnly=previewOnly;
  $("detail").inert=previewOnly && route!=="imagine";
  $("setup").hidden = !setup || route==="dashboard";
  $("workspace").hidden = (setup && !previewOnly) || route === "dashboard";
  $("plan-badge").hidden=!state.plan?.connected;
  if (route === "dashboard") return;
  if(state.plan && setup) {
    const connected=state.plan.connected;
    const outcome=new URLSearchParams(location.search).get("plan");
    if(outcome)history.replaceState(null,"",location.pathname);
    $("setup-title").textContent="Connect your ChatGPT plan";
    $("plan").hidden=false;
    $("disconnect-plan").hidden=!connected;
    $("connect-plan").textContent=connected?"Reconnect ChatGPT":"Continue with ChatGPT";
    $("runtime-form").hidden=!connected;
    $("plan-notice").textContent=connected?
      "Using ChatGPT plan. Eligible requests, including scheduled runs, use your plan or credits.":
      "Sign in to use your ChatGPT plan or credits. Then choose a runtime and model.";
    if(outcome==="failed") $("status").textContent="Connection failed. Check plan access and sign in again with the original account.";
    if(!connected){
      if(previewOnly){
        $("setup-title").textContent="Connect your ChatGPT plan";
        $("plan-notice").textContent="Sign in and choose a model to start. You can preview this page now.";
        for(const id of ["active","agent-target","agent-notice","memory-panel","project-browser","action-permission","project-permission","demo-guidance"]) $(id).hidden=true;
        $("allow-actions").checked=$("allow-project").checked=false;
        showRuns();
      }
      return;
    }
    if(outcome==="welcome") $("plan-welcome").showModal();
  }
  if (setup) {
    if(route==="imagine"&&!state.plan){
      $("workspace").hidden=false;
      $("prompt").readOnly=true;
      showRuns();
    }
    $("setup-title").textContent = state.plan ? "ChatGPT plan" : state.runtime
      ? "Runtime settings"
      : "Choose your runtime";
    const choices = $("choices");
    choices.querySelectorAll("label").forEach((e) => e.remove());
    for (const option of state.options) {
      if(state.plan && !option.configured)continue;
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "runtime";
      input.value = option.id;
      input.required = true;
      input.disabled = !option.configured;
      input.checked = option.id === state.runtime || Boolean(!state.runtime && state.plan && option.id==="lightweight");
      label.append(input, option.label);
      const info = document.createElement("small");
      info.textContent =
        " " +
        descriptions[option.id] +
        (option.configured
          ? ""
          : " Configure its server credentials to enable it.");
      label.append(info);
      choices.append(label);
    }
    const picker=$("direct-model");
    picker.replaceChildren(...state.direct.models.map(({id,configured,label})=>{
      const option=new Option((label||id)+(configured?"":" · key required"),id);
      option.disabled=!configured;
      return option;
    }));
    if(state.plan)$("direct-label").querySelector("small").textContent="Your selected runtime sends workspace context to OpenAI. Eligible requests use your ChatGPT plan or credits.";
    picker.value=state.direct.models.some(m=>m.id===state.modelId&&m.configured)?state.modelId:state.direct.initial||"";
    choices.onchange=()=>{$("direct-label").hidden=!state.plan && choices.querySelector("input:checked")?.value!=="lightweight"};
    choices.onchange();
    return;
  }
  if(state.runtime==="lightweight"&&state.modelId)await memory.refresh();
  updateActionControl();
  $("active").textContent = state.plan ? runtimeName(state.runtime)+" · "+state.modelId : state.runtime==="lightweight" ? state.modelId||state.direct.initial : runtimeName(state.runtime);
  showRuns();
}
function showHistoryPanel(){
  if(route!=="chat"||!window.satHistory)return;
  $("chat-history").hidden=$("workspace").hidden;
  if($("chat-history").hidden)return;
  window.satHistory({
    newChat,newMeeting:()=>meetingDialog(participants(),room=>newChat("",room)),
    agents:participants().filter(a=>a.id!=="main"),
    api,open:openSavedRun,active:new URLSearchParams(location.search).get("run"),
    readOnly:previewOnly, version:JSON.stringify(state.runs.map(r=>[r.id,r.status])),
  });
}
function openSavedRun(id) {
  history.pushState(null, "", location.pathname+"?run="+id);
  show(id).catch(report);
}
let selectedReference;
function offerImageReferences(assets=[]){
  selectedReference=undefined;
  const choices=$("reference-choices");
  choices.replaceChildren();
  $("image-references").hidden=!assets.length;
  if(!assets.length)return;
  function option(title,reference,url){
    const button=document.createElement("button");
    button.type="button";
    button.title=title;
    button.setAttribute("aria-label",title);
    button.setAttribute("aria-pressed",String(!reference));
    if(url){
      const image=document.createElement("img");
      image.alt="";
      image.loading="lazy";
      image.src=url;
      button.append(image);
      button.disabled=true;
      image.onload=()=>{button.disabled=false};
    }else button.textContent=title;
    button.onclick=()=>{
      selectedReference=reference&&{title,reference};
      for(const item of choices.children)item.setAttribute("aria-pressed",String(item===button));
      $("reference-status").textContent=reference
        ? title+" · Generate will ask before sending this still and your prompt to OpenAI."
        : "Text only. Choose one PNG, JPEG or WebP still to use as a reference.";
    };
    choices.append(button);
  }
  option("Text only");
  for(const asset of assets)asset.urls.forEach((url,index)=>{
    const title=asset.name+" · "+(index+1);
    option(title,{asset:asset.id,id:url.split("/").pop(),revision:asset.revision},url);
  });
  choices.firstElementChild.click();
}
async function reviewImagePrompt(prompt,assets=[]){
  const field=$("prompt");
  const before=field.value;
  if((before||selectedReference) && !await window.satConfirm("Replace the current draft with this prompt?"))return;
  if (before!==field.value) return;
  offerImageReferences(assets);
  field.value=prompt;
  selectSurface("composer");
  field.focus();
  field.scrollIntoView({block:"center"});
}
function showRuns() {
  $("chat-intro").hidden=!!$("agent-picker").value||route!=="chat"||state.runs.some(r=>r.feature==="chat")||!!$("prompt").value||!!location.search;
  $("build-intro").hidden=route!=="build"||state.runs.some(r=>r.feature==="build")||!!$("prompt").value||!!location.search;
  if(previewOnly && !location.search && !$("prompt").value) {
    $("chat-intro").hidden=!["","chat"].includes(route);
    $("build-intro").hidden=route!=="build";
  }
  $("runs").dataset.page=route;
  if (route === "imagine") {
    $("imagine-tabs").hidden = false;
    const editing=surface==="graph"||surface==="assets";
    for(const [key,id] of Object.entries(imagineTabs))$(id).setAttribute("aria-pressed",String(surface===key));
    $("imagine-library").hidden=!editing;
    $("workspace").classList.toggle("sat-library-open",editing);
    $("workspace").closest("main").classList.toggle("collection",editing);
    if(editing){
      window.satImaginePanel({tab:surface,initialRunId,jobs:state.runs,onDraft:reviewImagePrompt});
      return;
    }
    const showHistory=surface==="generations";
    $("run-form").hidden = $("creation-title").hidden = showHistory;
    $("recent-title").textContent = "Recent Generations";
    $("project-browser").hidden=showHistory||previewOnly;
    $("runs").classList.add("gallery");
    window.satImages({runs:state.runs,history:showHistory,select:openSavedRun,suggest:reviewImagePrompt});
    return;
  }
  window.satChat?.sync();
  showHistoryPanel();
  $("runs").replaceChildren();

  for (const run of state.runs) {
    if(route==="chat"&&window.satHistory)continue;
    if (["build","imagine","factory"].includes(route) && route === $("feature").value && run.feature !== route) continue;
    const button = document.createElement("button");
    const summary = document.createElement("strong");
    summary.textContent = run.prompt;
    const meta = document.createElement("small");
    meta.textContent =
      names[run.feature] +
      " · " +
      (run.feature === "imagine"
        ? "Image provider"
        : billingLabel(run.agentModel)||runtimeName(run.runtime)) +
      " · " +
      run.status;
    button.append(summary,meta);
    button.onclick = () => openSavedRun(run.id);
    $("runs").append(button);
  }
}
function billingLabel(id){
  if(!id||!id.includes("/"))return id;
  if(id.startsWith("extra/"))return id.slice(6)+" · Additional API key";
  if(id.startsWith("chatgpt/"))return id.slice(8)+" · ChatGPT plan";
  return id+" · Workspace API key";
}
function showAction(box, run, action) {
  const p = action.payload;
  const label = document.createElement("p");
  box.append(label);
  if (action.status === "saved") {
    label.textContent = (p.created ? "Created " : "Updated ") + action.kind + " · " + p.value.name;
    return;
  }
  const publish = action.kind === "publish";
  const title = publish ? "Publish " : p.previous ? "Change schedule for " : "Schedule ";
  label.textContent = title + p.name + " · " + action.status;
  if (action.status === "approved" && publish) {
    const link = document.createElement("a");
    link.href = "/published/" + p.operation;
    link.textContent = "Open public link";
    box.append(link);
  }
  if (action.status !== "pending" || run.status !== "complete") return;
  const preview = document.createElement("pre");
  preview.textContent = publish
    ? "Anyone with the link can read this text without signing in.\n\n" + p.body
    : (p.previous ? "Previously every " + p.previous.minutes + " minutes. " : "") +
      "Run every " + p.minutes + " minutes, starting one interval after approval. " +
      (p.models?.length?"Models used for this run include "+p.models.map(billingLabel).join(", ")+". ":"")+
      "Each run may incur AI charges. Stop it in Work and automations.\n\n" + p.brief;
  box.append(preview);
  for (const approve of [true, false]) {
    const button = document.createElement("button");
    button.textContent = approve ? (publish ? "Publish publicly" : "Approve schedule") : "Decline";
    button.onclick = async () => {
      button.disabled = true;
      try {
        await api("/api/chat/review", { id: action.id, approve });
        if (box.contains(button)) await show(run.id);
      } catch (err) { report(err); button.disabled = false; }
    };
    box.append(button);
  }
}
let displayed;
function chatParent(){
  if(!displayed||displayed.id!==new URLSearchParams(location.search).get("run"))return null;
  if(meeting)return displayed.feature==="meeting"?displayed.id:null;
  const agent=$("agent-picker").selectedOptions[0];
  if(!agent?.value)return displayed.feature==="chat"?displayed.id:null;
  return displayed.feature==="delegation"&&displayed.operation?.id===agent.value&&
    displayed.operation?.revision===Number(agent.dataset.revision)?displayed.id:null;
}
function canSendHere(){
  if(route!=="chat")return true;
  const requested=new URLSearchParams(location.search).get("run");
  if(requested!==(displayed?.id??null))return false;
  return !displayed||!!chatParent();
}
function voiceDestination(){
  return canSendHere()&&!meeting ? JSON.stringify([chatParent(),$("agent-picker").selectedOptions[0]?.dataset.revision,$("read-project").checked]) : null;
}
async function show(id) {
  const version = ++displayRequest;
  if (route === "chat") window.satChat?.sync();
  showHistoryPanel();
  clearTimeout(monitoring);
  const run = await api("/api/runs/" + id+(route==="chat"?"?thread=1":""));
  if (version !== displayRequest) return;
  if(route==="chat"&&displayed?.id!==id){
    if((meeting||run.feature==="meeting")&&hasDraft()){
      if(attachments().length||window.satChat?.attachmentsBusy?.()||!await window.satConfirm("Move your draft to this conversation?")){
        history.replaceState(null,"",displayed?"/chat?run="+displayed.id:"/chat");
        window.satChat?.sync();
        $("status").textContent="Finish your current draft before changing meetings.";
        showHistoryPanel();return;
      }
      if(version!==displayRequest)return;
    }
    meeting=run.feature==="meeting"?run.operation:null;
    $("allow-actions").checked=$("allow-project").checked=false;
    const picker=$("agent-picker");
    const target=run.feature==="chat"?"":run.feature==="delegation"?run.operation?.id:undefined;
    if(meeting)picker.value="";
    else if(!previewOnly&&!targetPending&&!hasDraft()&&Array.from(picker.options).some(o=>o.value===target&&!o.disabled))
      picker.value=target;
    updateActionControl();
  }
  clearSpeakers();
  displayed=run;
  if (route === "chat") window.satChat?.sync();
  const box = $("detail");
  box.replaceChildren();
  const conversation = ["chat","delegation","meeting"].includes(run.feature);
  box.classList.toggle("sat-conversation",conversation);
  if(route==="chat"&&meeting){
    $("chat-intro").hidden=true;
    const roster=document.createElement("small");
    roster.textContent=meeting.members.map(m=>m.name).join(" · ");
    box.append(roster);
  }
  if(route==="chat"&&conversation&&!meeting){
    $("chat-intro").hidden=true;
    const from=document.createElement("small");
    const handle=run.feature==="chat"?"main":run.operation?.agent||"agent";
    const id=run.feature==="chat"?"":run.operation?.id;
    const picker=$("agent-picker");
    const choice=[...picker.options].find(o=>o.value===id&&!o.disabled);
    from.textContent="Saved chat with @"+handle;
    // History never silently transfers an existing draft or its tool grants.
    if(!previewOnly && !targetPending && id!==picker.value){
      if(choice){
        const reply=document.createElement("button");
        reply.type="button";
        reply.textContent="Write to @"+handle;
        reply.onclick=()=>{
          if(picker.disabled||$("submit").disabled)return;
          if(hasDraft()){
            $("status").textContent="Save or clear your current draft before switching agents.";
            $("prompt").focus();
            return;
          }
          $("allow-project").checked=$("allow-actions").checked=false;
          picker.value=choice.value;
          updateActionControl();
          $("status").textContent="";
          $("prompt").focus();
          reply.remove();
        };
        from.append(" ",reply);
      }else from.append(" · This agent is unavailable.");
    }
    if(from.childElementCount || !choice) box.append(from);
  }
  for(const past of run.earlier||[]){
    const question=document.createElement("h2"),answer=document.createElement("pre");
    question.className=window.satMessageClass(true);
    answer.className=window.satMessageClass(false);
    question.textContent=past.prompt;
    answer.textContent=past.result||past.status;
    box.append(question);
    if(past.files?.length){
      const source=document.createElement("a");source.href="/chat?run="+past.id;
      source.textContent="Open "+past.files.map(f=>f.name).join(", ");box.append(source);
    }
    if(!renderRound(box,meeting,past))box.append(answer);
  }
  const title = document.createElement("h2");
  title.textContent = run.prompt;
  if(conversation && window.satMessageClass) title.className=window.satMessageClass(true);
  box.append(title);
  filePreviews(box,run.chatFiles);
  if(run.operation?.agentModel){
    const model=document.createElement("small");
    model.textContent=run.operation.name+" · "+billingLabel(run.operation.agentModel)+" · Lightweight";
    box.append(model);
  }
  if(route==="chat")title.scrollIntoView({block:"nearest"});
  else box.scrollIntoView({block:"nearest"});
  if (run.feature === "build") {
    showBuild(box, run, state, api, (next) => {
      history.pushState(null, "", location.pathname + "?run=" + next);
      show(next).catch(report);
    }, report);
  }
  if (run.status === "running") {
    if(meeting&&run.result&&!renderRound(box,meeting,{result:run.result,replySizes:run.operation?.replySizes})){
      const partial=document.createElement("pre");partial.textContent=run.result;box.append(partial);
    }
    $("status").textContent = conversation?"Thinking…":"Running " + names[run.feature] + "…";
    monitoring = setTimeout(() => show(id).catch(report), 1000);
    return;
  }
  if (run.status === "restarted") {
    $("status").textContent = "Restarted";
    const button = document.createElement("button");
    button.textContent = "View replacement run";
    button.onclick = () => openSavedRun(run.replacement);
    box.append(button);
    await load();
    return;
  }
  $("status").textContent = run.error==="CHATGPT_USAGE_LIMIT" ? "Usage paused. Check Manage usage, then reconnect ChatGPT in Settings to resume." :
    run.error==="CHATGPT_USAGE_UNAVAILABLE" ? "ChatGPT usage could not be checked. Try later." :
    run.error==="CHATGPT_ACCOUNT_INELIGIBLE" ? "ChatGPT plan use is unavailable for this account or workspace." :
    run.error==="CHATGPT_UNSUPPORTED_REQUEST" ? "This request uses a capability unavailable on your ChatGPT plan." :
    run.error==="CHATGPT_GRANT_EXPIRED" ? "Reconnect ChatGPT in Settings." :
    run.error==="CHATGPT_RECONNECT_REQUIRED" ? "Reconnect ChatGPT in Settings and check plan access." : run.error || "Complete";
  if (run.status === "complete" && ["imagine", "build"].includes(run.feature)) {
    if (run.feature === "imagine") {
      const el = document.createElement("img");
      el.alt = run.prompt;
      el.src = "/api/runs/" + id + "/image";
      box.append(el);
      const download=document.createElement("a");
      if(route==="imagine"){
        const save=document.createElement("button");
        save.textContent="Save to Assets";
        save.onclick=()=>selectSurface("assets",id);
        box.append(save);
      }
      download.href=el.src;download.download="imagine-"+id+".png";download.textContent="Download image";box.append(download);
    }
    const reuse=document.createElement("button");
    reuse.textContent=run.originalBrief ? "Reuse original brief" : "Reuse prompt";
    reuse.onclick=async()=>{
      if(route==="imagine" && run.feature==="imagine")return reviewImagePrompt(run.originalBrief || run.prompt);
      if($("prompt").value && !await window.satConfirm("Replace the current draft with this prompt?"))return;
      $("feature").value=run.feature;displayFeature();$("prompt").value=run.originalBrief || run.prompt;$("prompt").focus();
    };
    box.append(reuse);
  } else {
    const text = document.createElement("pre");
    if(conversation && window.satMessageClass) text.className=window.satMessageClass(false);
    text.textContent = run.result || (run.error === "RUNTIME_HTTP_404" && run.runtime === "lightweight"
      ? "The provider could not find this model or endpoint for your account. Check access or choose a different model in Settings. Review any completed tools below before starting another run."
      : run.error?.startsWith("CHATGPT_") ? $("status").textContent : run.error);
    if(!renderRound(box,meeting,{result:run.result,replySizes:run.operation?.replySizes}))box.append(text);
  }
  if (run.tools?.length) {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Tool history · " + run.tools.length;
    details.append(summary);
    for (const item of run.tools) {
      const row = document.createElement("p");
      row.textContent = item.tool.replace(/^sat_/, "").replaceAll("_", " ") + " · " + item.status;
      details.append(row);
    }
    box.append(details);
  }
  for (const action of run.actions || []) showAction(box, run, action);
  await load();
  if(conversation && run.status==="complete" && displayRequest===version){
    $("status").textContent="";
    if(run.earlier?.length) title.scrollIntoView({block:"start"});
  }
  if(run.feature==="chat" && state.runtime==="lightweight" && memory.proposed(run.id) && displayRequest===version){
    const link=document.createElement("button");
    link.textContent=memory.proposed(run.id)?"Review suggested MEMORY.md edit":"Saved to memory · Review";
    link.onclick=()=>{$("chat-preferences").showModal();$("memory-panel").open=true;$("memory-panel").scrollIntoView({block:"center"})};
    box.append(link);
  }
}
$("runtime-form").onsubmit = async (event) => {
  event.preventDefault();
  $("save").disabled = true;
  try {
    await api("/api/runtime", {
      runtime: new FormData(event.target).get("runtime"),
      modelId:$("direct-model").value,
      revision: state.revision,
    });
    if (nextChat||state.plan) {location.assign(nextChat||"/chat");return;}
    if (location.pathname === "/settings") {
      await load();
      if (state.restartable.length) {
        $("status").textContent =
          runtimeName(state.runtime) +
          " saved. Choose a run to restart, or let it finish.";
        $("restart-title").focus();
        return;
      }
    }
    location.assign(route==="settings" ? "/" : location.pathname);
  } catch (err) {
    report(err);
    await load();
  } finally {
    $("save").disabled = false;
  }
};
const route = location.pathname.slice(1) || "chat";
if (route==="chat") {
  const preferences=$("chat-preferences");
  preferences.append($("action-permission"),$("project-permission"),$("memory-panel"),$("project-browser"));
  $("close-preferences").onclick=()=>preferences.close();
  preferences.addEventListener("close",()=>window.satChat?.sync());
  $("read-project").checked=localStorage.getItem("sat.readProject")!=="off";
  $("read-project").onchange=()=>localStorage.setItem("sat.readProject",$("read-project").checked?"on":"off");
  $("workspace").insertBefore($("status"),$("run-form"));
  $("workspace").append($("workspace").querySelector(":scope > small"));
  window.satChat?.bind({
    api,settings:()=>state,meeting:()=>meeting?.name,
    context:()=>{
      const selected=$("agent-picker").selectedOptions[0];
      const assigned=selected?.dataset.model;
      return {
        agent:selected?.dataset.name || "Main agent",
        runtime:state ? runtimeName(assigned ? "lightweight" : state.runtime) : "Loading…",
        model:billingLabel(assigned || state?.modelId) || "Runtime default",
        members:meeting?.members.map(member=>member.name),
        // A preserved draft can still target a different agent. Only the
        // read-only plan follows the displayed transcript, never send grants.
        run:displayed && displayed.id===new URLSearchParams(location.search).get("run") &&
          ["chat","delegation"].includes(displayed.feature) ? displayed : undefined
      };
    },
    images:()=>!meeting&&(state?.runtime==="lightweight"||Boolean($("agent-picker").selectedOptions[0]?.dataset.model)),
    voiceDestination,
    sendVoice:async (id,text,target,revision,destination)=>{
      const agent=$("agent-picker").selectedOptions[0];
      if(!destination||destination!==voiceDestination()||!providerReady||meeting||hasDraft()||targetPending||target!==agent?.value||revision!==state.revision||
        $("prompt").value.trim()||$("submit").disabled)throw Error("VOICE_TARGET_CHANGED");
      const run=target?await api("/api/operations/run",{id,thinking:thinking(),chatParent:chatParent(),operation:target,settingsRevision:revision,revision:Number(agent.dataset.revision),brief:text}):
        await api("/api/runs",{id,thinking:thinking(),chatParent:chatParent(),feature:"chat",prompt:text,settingsRevision:revision,
          projectContext:$("read-project").checked,memory:state.runtime==="lightweight"?memory.consent():undefined});
      // Advance only the acknowledged thread. Navigation during delivery
      // must not pull the owner back or switch a subsequent recording.
      const next=JSON.parse(destination);
      next[0]=run.id;
      if(destination===voiceDestination()&&agent===$("agent-picker").selectedOptions[0])openSavedRun(run.id);
      return {id:run.id,thread:JSON.stringify(next)};
    },
    selectModel:async modelId=>{
      await api("/api/runtime",{runtime:state.runtime,revision:state.revision,modelId});
      await load();
    },
    ready:()=>providerReady&&!targetPending,
  });
}
let agentRequest;
let targetPending=route==="chat"&&new URLSearchParams(location.search).has("agent");
function targetNotice(message){
 $("agent-notice").textContent=message+" ";const link=document.createElement("a");link.href="/agents";link.textContent="Agents";$("agent-notice").append(link);
 $("agent-notice").hidden=false;
 $("run-form").inert=true;
}
if(targetPending)targetNotice("Loading the selected agent…");

async function loadAgents(){
  if(route!=="chat"||!$("setup").hidden)return;
  let data;
  try{
    data=await api("/api/operations");
    if(!Array.isArray(data.entries)||!Array.isArray(data.agentModels))throw Error("AGENT_LIST_UNAVAILABLE");
  }
  catch(error){
    if(targetPending)targetNotice("Could not load the selected agent. Reload or choose another agent.");
    throw error;
  }
  const picker=$("agent-picker");
  for(const row of data.entries.filter(r=>r.kind==="delegation")){
    const model=data.agentModels.find(m=>m.id===row.agentModel);
    const option=new Option(row.name+" · "+(row.agentModel?model?.label||"Model unavailable":"Workspace default"),row.id);
    option.disabled=Boolean(row.agentModel&&!model);
    option.dataset.agent=row.agent;
    option.dataset.name=row.name;
    option.dataset.revision=String(row.revision);
    option.dataset.model=row.agentModel||"";
    picker.add(option);
  }
  const target=new URLSearchParams(location.search).get("agent");
  if(targetPending){
    if(!target||![...picker.options].some(o=>o.value===target&&!o.disabled)){
      targetNotice("This agent is unavailable. Choose another agent.");
      return;
    }
    picker.value=target;
    targetPending=false;
    $("agent-notice").hidden=true;
    $("run-form").inert=false;
    history.replaceState(null,"","/chat");
  }
  showHistoryPanel();
  picker.onchange=async ()=>{
    if(hasDraft() && picker.value!==picker.dataset.last){
      const next=picker.value, label=picker.selectedOptions[0]?.dataset.name||"Main agent";
      picker.value=picker.dataset.last||"";
      if(!await window.satConfirm("Move this draft to "+label+"?"))return;
      picker.value=next;
    }
    $("allow-project").checked=$("allow-actions").checked=false;
    if(meeting||(displayed && !chatParent())){
      meeting=null;
      ++displayRequest;clearTimeout(monitoring);
      displayed=null;
      clearSpeakers();$("detail").replaceChildren();$("status").textContent="";
      history.pushState(null,"","/chat");
      showHistoryPanel();
    }
    updateActionControl();
  };
  updateActionControl();
}
function updateActionControl() {
  const chat=$("feature").value==="chat";
  const picker=$("agent-picker");
  if(picker.value||!chat)$("chat-intro").hidden=true;
  $("agent-target").hidden=!!meeting||!chat||picker.options.length===1;
  picker.dataset.last=picker.value;
  window.satChat?.sync();
  const custom=chat&&picker.value;
  const chosen=picker.selectedOptions[0]?.dataset.model;
  $("agent-hint").textContent=!custom?"":chosen?"This agent replies directly using Lightweight.":"The delegate and main agent both use your workspace selection.";
  $("plan-badge").hidden=$("feature").value==="imagine"||!state?.plan?.connected||Boolean(custom&&chosen&&!chosen.startsWith("chatgpt/"));
  $("active").hidden=Boolean(custom)||$("feature").value==="imagine";
  const eligible = chat&&!custom&&!meeting;
  $("memory-panel").hidden=!eligible||state?.runtime!=="lightweight"||!state?.modelId;
  $("action-permission").hidden = !eligible;
  $("project-permission").hidden=!eligible && $("feature").value!=="build";
  if($("project-permission").hidden)$("allow-project").checked=false;
  if (!eligible) $("allow-actions").checked = false;
}

for(const [key,id] of Object.entries(imagineTabs))$(id).onclick=()=>selectSurface(key);
const selected = ["chat","build","imagine","factory"].includes(route) ? route : "chat";
$("feature").value = selected;
const labels = {chat:["Chat","Message","Ask your team to work on a task…"],build:["Build","Brief","Describe the page you want to build…"],imagine:["Imagine","Image description","Describe your image…"],factory:["Run a Factory","Brief","What should your team produce?"]};
function displayFeature(){
  const [title,label,hint]=labels[$("feature").value];
  $("workspace-title").textContent=title;
  document.querySelector("#feature").closest("form").dataset.mode=$("feature").value;
  $("brief-label").textContent=label;
  $("prompt").placeholder=hint;
  updateActionControl();
}
$("feature").onchange=()=>{ $("allow-project").checked=false; displayFeature(); };
displayFeature();
// A fixed starter prompt only. Never send it or grant write permission on navigation.
if(route==="chat" && new URLSearchParams(location.search).get("demo")==="artifact"){
 $("demo-guidance").hidden=false;
 $("prompt").value="/artifact Weekly team brief\nDraft a short weekly progress report with highlights, next steps and open questions.";
 history.replaceState(null,"","/chat");
}
// Desktop chat mirrors Cloud's Enter-to-send gesture. Mobile and IME keep their native behavior.
$("prompt").addEventListener("keydown",event=>{
  if(event.key!=="Enter" || event.shiftKey || event.isComposing || event.keyCode===229 ||
     $("feature").value!=="chat" || !matchMedia("(min-width:768px)").matches)return;
  event.preventDefault();
  if(event.repeat || !hasDraft() || $("submit").disabled || $("run-form").inert)return;
  $("run-form").requestSubmit($("submit"));
});
let draftRequest;
$("run-form").onsubmit = async (event) => {
  event.preventDefault();
  if(!providerReady || targetPending || $("submit").disabled || $("run-button").disabled)return;
  if(window.satChat?.attachmentsBusy?.())return;
  if(!canSendHere()){
    $("status").textContent="Wait for the conversation to load or start a new chat to send this draft.";
    return;
  }
  $("submit").disabled = true;
  const parent=chatParent();
  const feature = $("feature").value,
    entered=$("prompt").value.trim(),files=attachments(),
    prompt=entered||(files.length?"Review the attached files.":"");
  const media=feature==="chat"?{thinking:thinking(),settingsRevision:state.revision,...(files.length?{attachments:files}:{})}:{};
  const unchanged=()=>!window.satChat?.attachmentsBusy?.()&&entered===$("prompt").value.trim()&&JSON.stringify(attachments())===JSON.stringify(files);
  if(!prompt){$("submit").disabled=false;return}
  if(meeting){
    try{
      if(files.length)throw Error("Remove attachments before sending to a meeting.");
      const room=meeting;
      const members=room.members.map(({id,revision})=>({id,revision}));
      const message={name:room.name,members,prompt,chatParent:parent,settingsRevision:state.revision,confirm:true};
      const key=JSON.stringify(message);
      if(!meetingRequest||meetingRequest.key!==key)meetingRequest={key,id:crypto.randomUUID()};
      if(!await window.satConfirm("Send this round to "+room.members.map(m=>m.name).join(", ")+"? All "+members.length+" participants can see the discussion. Each generates one reply and may use credits.")||
          !canSendHere()||!unchanged()||room!==meeting||parent!==chatParent())return;
      const run=await api("/api/chat/meetings",{...message,id:meetingRequest.id});
      meetingRequest=null;
      if(unchanged())$("prompt").value="";
      history.pushState(null,"","/chat?run="+run.id);await show(run.id);
    }catch(error){report(error)}
    finally{$("submit").disabled=!providerReady;window.satChat?.sync()}
    return;
  }
  const pick=feature==="imagine"&&route==="imagine"?selectedReference:undefined;
  if(pick){
    const consent=await window.satConfirm("Send “"+pick.title+"” and your prompt to OpenAI for one image generation? This uses your paid API key. Only the selected still will be sent.");
    if(!consent||pick!==selectedReference||prompt!==$("prompt").value.trim()||surface!=="composer"){
      $("submit").disabled=false;
      return;
    }
  }
  const allowActions =
    !$("action-permission").hidden && $("allow-actions").checked;
  const agent=$("agent-picker").selectedOptions[0];
  if(feature==="chat"&&!agent?.value&&/^\/(artifact|run)\s/.test(prompt)&&!allowActions){
    if(route==="chat") $("chat-preferences").showModal();
    $("allow-actions").focus();
    $("status").textContent="Check Allow edits to run this command, or change the message to a regular chat.";
    $("submit").disabled=false;
    return;
  }
  if(files.length&&($("allow-actions").checked||$("allow-project").checked)){
    $("status").textContent="Turn off edit permissions before sharing files.";
    $("submit").disabled=false;return;
  }
  if(feature==="chat"&&agent?.value){
    const revision=Number(agent.dataset.revision);
    if(!agentRequest||agentRequest.thinking!==media.thinking||agentRequest.settingsRevision!==state.revision||JSON.stringify(agentRequest.attachments||[])!==JSON.stringify(files)||agentRequest.chatParent!==parent||agentRequest.operation!==agent.value||agentRequest.brief!==prompt||agentRequest.revision!==revision)
      agentRequest={id:crypto.randomUUID(),...media,chatParent:parent,operation:agent.value,revision,brief:prompt};
    $("agent-picker").disabled=true;
    try{
      const run=await api("/api/operations/run",agentRequest);
      agentRequest=null;
      if(unchanged()){$("prompt").value="";window.satChat?.clearAttachments?.();window.satChat?.sync()}
      await load();
      history.pushState(null,"","/chat?run="+run.id);
      await show(run.id);
    }catch(error){report(error)}
    finally{$("agent-picker").disabled=$("submit").disabled=!providerReady}
    return;
  }
  const allowProject=["chat","build"].includes(feature)&&$("allow-project").checked;
  if(feature==="chat" && (allowActions||allowProject)){
    const ok=await window.satConfirm("Allow "+[allowActions?"edits, computer requests and paid runs":"",allowProject?"project changes and code execution":""].filter(Boolean).join(" and ")+" for this message?");
    if(!ok||!canSendHere()||agent!==$("agent-picker").selectedOptions[0]||prompt!==$("prompt").value.trim()||parent!==chatParent()){
      $("submit").disabled=false;return;
    }
  }
  const projectContext=feature==="chat" && route==="chat" && $("read-project").checked;
  if (
    !draftRequest || draftRequest.thinking!==media.thinking || draftRequest.settingsRevision!==media.settingsRevision || JSON.stringify(draftRequest.attachments||[])!==JSON.stringify(files)|| draftRequest.chatParent!==parent || projectContext!==draftRequest.projectContext || allowProject!==draftRequest.allowProject ||
    allowActions !== draftRequest.allowActions ||
    feature !== draftRequest.feature ||
    JSON.stringify(pick?.reference)!==JSON.stringify(draftRequest.reference) ||
    prompt !== draftRequest.prompt
  )
    draftRequest = { id: crypto.randomUUID(),...media, chatParent:parent,feature, prompt, allowActions, allowProject, projectContext,
      ...(pick?{reference:pick.reference,sendImageToOpenAI:true}:{}), memory:feature==="chat"&&state.runtime==="lightweight"?memory.consent():undefined };
  try {
    const run = await api("/api/runs", draftRequest);
    draftRequest = null;
    $("allow-project").checked=false;
    $("allow-actions").checked = false;
    $("demo-guidance").hidden=true;
    if((feature!=="imagine" || pick===selectedReference) && unchanged()){
      window.satChat?.clearAttachments?.();
      $("prompt").value = "";
      window.satChat?.sync();
      if(feature==="imagine")offerImageReferences();
    }
    await load();
    history.pushState(null,"",location.pathname+"?run="+run.id);
    await show(run.id);
  } catch (err) {
    report(err);
  } finally {
    $("submit").disabled = !providerReady;
  }
};
load()
  .then(loadAgents)
  .then(() => {
    if(route==="chat" && location.hash==="#preferences" && providerReady) $("chat-preferences").showModal();
    const id = new URLSearchParams(location.search).get("run");
    if (id && /^[a-f0-9-]{36}$/i.test(id) && !["dashboard","settings"].includes(route))
      return show(id);
  })
  .catch(report);

window.addEventListener("popstate", () => {
 if(route==="imagine" && state) { surface=readImagineTab(); initialRunId=undefined; showRuns(); }
 const id=new URLSearchParams(location.search).get("run");
 if(id && /^[a-f0-9-]{36}$/i.test(id)) show(id).catch(report);
 else if(route==="chat"&&hasDraft()&&(meeting||displayed)){
   ++displayRequest;
   history.replaceState(null,"",displayed?"/chat?run="+displayed.id:"/chat");
   $("status").textContent="Finish your draft or choose New chat before leaving this conversation.";
   if(displayed?.status==="running")show(displayed.id).catch(report);
   showHistoryPanel();
 }
 else { ++displayRequest; clearTimeout(monitoring); displayed=null;meeting=null;updateActionControl();clearSpeakers();$("detail").replaceChildren(); $("status").textContent=""; if(route==="chat"&&state)showRuns(); }
});

let opened=null,editingFile=false,fileEpoch=0;
const fileError=e=>{$("file-status").textContent=e.message};
async function browseFiles(){
 const files=await api("/api/project");
 $("file-select").replaceChildren(new Option("New file",""),...files.map(f=>new Option(f.path,f.path)));
 $("file-select").value=opened?.path||"";
}
function openFile(file){
 opened=file;editingFile=false;
 $("file-path").value=file?.path||"";
 $("file-path").disabled=!!file;
 $("file-content").value=file?.text||"";
 $("file-remove").disabled=!file;
}
openFile(null);
$("project-browser").ontoggle=()=>{if($("project-browser").open)browseFiles().catch(fileError)};
for(const id of ["file-path","file-content"])$(id).oninput=()=>{editingFile=true;fileEpoch++};
$("file-select").onchange=async()=>{
 const name=$("file-select").value;
 if(editingFile&&!await window.satConfirm("Discard local file edits?")){$("file-select").value=opened?.path||"";return}
 const epoch=++fileEpoch;
 try{
  const file=name?await api("/api/project/file?path="+encodeURIComponent(name)):null;
  if(epoch===fileEpoch){openFile(file);$("file-status").textContent=""}
 }catch(e){fileError(e)}
};
for(const op of ["save","remove"])$("file-"+op).onclick=async()=>{
 const path=$("file-path").value,text=op==="save"?$("file-content").value:"";
 if(op==="remove"&&!await window.satConfirm("Delete "+path+"?"))return;
 const epoch=++fileEpoch;
 try{
  const result=await api("/api/project/"+(op==="save"?"save":"delete"),{path,text,revision:opened?.revision||0});
  if(epoch===fileEpoch){openFile(op==="save"?{...result,text}:null);await browseFiles();$("file-status").textContent=op==="save"?"Saved":"Removed"}
 }catch(e){fileError(e)}
};
