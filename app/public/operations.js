const $ = (id) => document.getElementById(id);
const route = location.pathname === "/context" ? "connectors" : location.pathname.slice(1);
const automation = ["automations","workflows","pulses"].includes(route);
const tab = new URLSearchParams(location.search).get("tab");
const category = route==="automations" ? tab==="workflows"?"workflows":tab==="scheduled-jobs"?"automations":"pulses" : route;
if (automation) $("work-title").className = "sr-only";
const scheduledJobs = category === "automations";
const scheduleDialog = $("schedule-dialog");
const isSkills = category === "skills";
const isAgents = category === "agents";
const agentRun = $("agent-run");
const defaults = {
 agents:["delegation","Agents"],
 factories:["factory","Factories"],automations:["workflow","Automations"],workflows:["workflow","Workflows"],
 pulses:["pulse","Pulses"],skills:["skill","Skills"],connectors:["connector","Connectors"]
};
const preset=Object.hasOwn(defaults,category)?defaults[category]:undefined;
if(preset){
 $("work-title").textContent=preset[1];
 $("kind").value=preset[0];
 $("kind").closest("label").hidden=category!=="automations";
 const help={agents:"Define an agent handoff by role and give it instructions.",connectors:"Enter the name of a connector configured on your server. Secrets stay on the server.",factories:"Give each step a name, agent role, and instructions. Each agent receives the previous output.",automations:"Save a workflow or choose a pulse, then set an interval on the saved item."};
 $("work-context").textContent=help[category]||"";
  if(isAgents){
    $("overview-heading").hidden=true;
    $("entries").hidden=true;
    $("agent-view").closest("main").classList.add("collection","sat-agent-screen");
    $("slug").required=true;
    $("body").required=true;
    $("body").maxLength=2500;
    $("slug").placeholder="agent-id";
    $("body").placeholder="What should this agent do when another agent hands off a brief?";
  }
}
const modal=$("entry-modal");
const labels={agents:"agent",workflows:"workflow",automations:"automation",skills:"skill",connectors:"connector",pulses:"pulse",factories:"factory"};
const floor=new URLSearchParams(location.search).get("floor");
const isFactory=category==="factories";
let lastData;
modal.addEventListener("close",()=>{if(editing)reset()});
modal.dataset.kind=category;
$("entry-close").onclick=()=>{if(!$("editor").inert)$("cancel").click()};
function agentStep(step){
  const creating = !!step;
  modal.dataset.agentStep = String(step);
  $("name-caption").textContent=creating?"What should we call this agent?":"Name";
  $("name").placeholder=creating?"Growth Strategist":"";
  $("name-label").hidden=$("slug-label").hidden=step>1;
  $("name").disabled=$("slug").disabled=step>1;
  $("slug").pattern="[a-z0-9][a-z0-9_\\-]*";
  $("slug").title="Use lowercase letters, digits, underscores and hyphens.";
  $("slug-title").textContent="Agent handle";
  $("agent-progress").hidden=!creating;
  $("work-context").hidden=creating;
  $("body-label").hidden=$("agent-choice").hidden=step===1||step===3;
  $("body-title").textContent=creating?"Role & instructions":"Instructions";
  $("body").placeholder="Describe this agent’s responsibilities, decision style and preferred tools.";
  $("agent-choice").after($("body-label"));
  $("body").disabled=$("agent-model").disabled=step===1||step===3;
  $("agent-back").hidden=step!==2;
  $("cancel").hidden=creating;
  $("entry-save").textContent=["Save","Continue","Create agent","Done"][step];
  if(creating)modal.dispatchEvent(new Event("sat:agent-step"));
  if(modal.open){
    modal.scrollTop=0;
    $(step===3?"entry-save":step===2?"agent-model":"name").focus();
  }
}
$("agent-back").onclick=()=>agentStep(1);
function showEditor(){
 if(!preset)return;
 $("editor-heading").textContent=editing?"Edit "+labels[category]:isAgents?"Create Agent":isFactory?"Create a factory":"Create "+labels[category];
 $("entry-error").textContent="";
 $("cancel").hidden=false;
 $("cancel").textContent="Cancel";
 if(isAgents)agentStep(editing?0:1);
 else $("entry-save").textContent=isFactory&&!editing?"Create factory":"Save";
 modal.showModal();
 $("name").focus();
}
function begin(){reset();showEditor()}
if(!preset){
 // Keep the advanced all-in-one editor at its original, explicit route.
 modal.before($("editor"));
} else {
 $("saved-title").hidden=true;
 $("overview-heading").hidden=isFactory||isAgents||isSkills;
 $("new-entry").hidden=isFactory||automation;
 $("new-entry").textContent=category==="agents"?"Create agent":"＋ New "+labels[category];
 $("new-entry").onclick=begin;
 if(isFactory||category==="workflows"){
   $("step-caption").hidden=false;
   $("name").placeholder=isFactory?"Factory name":"Workflow name";
   if(isFactory){
     $("name-caption").textContent="Factory name";
     $("work-context").textContent="L1 · Human review. Steps pass their output to the next role.";
   }
   $("objective").rows=3;
 }
 if(category==="pulses"){
   $("name").placeholder="Morning check-in";
   $("body").required=true;
   $("body").maxLength=2500;
   $("body").rows=6;
   $("work-context").textContent="Save this pulse, then set a schedule when you’re ready.";
 }
 if(isFactory){
   window.addEventListener("sat:new-factory",begin);
   window.addEventListener("sat:request-factories",()=>{
     if(lastData)window.dispatchEvent(new CustomEvent("sat:factories",{detail:lastData}));
   });
 }
}
let skillCards;
function sendSkills() {
  if (skillCards) window.dispatchEvent(new CustomEvent("sat:skills", {detail: skillCards}));
}
if (isSkills) {
  $("skill-view").closest("main").classList.add("collection", "sat-skills");
  $("entries").hidden = true;
  $("slug").required = true;
  $("slug").placeholder = "review-code";
  $("work-context").textContent = "Enter a directory containing SKILL.md under workspace/skills. Saving or deleting this link leaves the file unchanged.";
  window.addEventListener("sat:request-skills", sendSkills);
  window.addEventListener("sat:new-skill", begin);
}
const visualSteps=["workflows","factories","automations","operations"].includes(category);
const modelLabel=id=>!id?"Workspace default":id.startsWith("extra/")?
  id.slice(6)+" · Additional API key":id.startsWith("chatgpt/")?
  id.slice(8)+" · ChatGPT plan":id+" · Workspace API key";
function chooseModel(id=""){
  const picker=$("agent-model");
  if(id&&![...picker.options].some(o=>o.value===id))picker.add(new Option(id+" · unavailable",id));
  picker.value=id;
}
let editing,originalDue;
let newEntryID = crypto.randomUUID();
async function api(action, payload) {
  const res = await fetch(
    "/api/operations" + (action ? "/" + action : ""),
    payload && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const body = await res.json();
  if (!res.ok) throw Error(body.error);
  return body;
}
function report(error) {
  const target=scheduleDialog.open?$("schedule-error"):modal.open?$("entry-error"):agentRun.open?$("agent-run-error"):$("status");
  if (error.message === "REMOVE_AGENT_FILES_FIRST") {
    target.textContent = "Open Agent Workspace and remove its files before deleting this agent.";
    return;
  }
  if (error.message === "UNLINK_TEAMS_FIRST") {
    target.textContent = "Remove this agent from its teams before deleting.";
    return;
  }
  target.textContent=error.message==="UNLINK_TASKS_FIRST"?"Remove this assignment from linked tasks before deleting.":error.message;
}
function configure() {
  const kind = $("kind").value;
  $("body-title").textContent = ["workflow", "factory"].includes(kind)
    ? "Steps, one per line: name | agent role | instructions"
    : kind === "task"
      ? "Description"
      : kind === "artifact"
        ? "Text"
        : "Instructions";
  $("slug-title").textContent =
    kind === "skill"
      ? "Skill directory under workspace/skills"
      : kind === "connector"
        ? "Configured connector name"
        : "Delegate role";
  $("agent-choice").hidden=kind!=="delegation";
  $("slug-label").hidden = !["skill", "delegation", "connector"].includes(kind);
  $("step-fields").disabled=$("step-fields").hidden=!visualSteps||!["workflow","factory"].includes(kind);
  $("body-label").hidden = !$("step-fields").hidden || ["skill", "connector"].includes(kind);
  $("objective-label").hidden = kind !== "factory";
  $("due-label").hidden = kind !== "task";
  $("state-label").hidden = kind !== "task";
  $("publish-label").hidden = kind !== "artifact";
  if (kind==="connector" && !$("connector-names")) {
    const options=document.createElement("datalist");options.id="connector-names";$("slug-label").append(options);
    fetch("/api/connector-names").then(async r=>{
      if(!r.ok) throw Error("Connector configuration unavailable.");
      const {names}=await r.json();
      for(const name of names) options.append(new Option(name,name));
      if(!names.length && category==="connectors")$("status").textContent="No configured connectors yet. Mount your credentials file on the server to get started.";
    }).catch(report);
  }
  if(kind==="connector") $("slug").setAttribute("list","connector-names");
  else $("slug").removeAttribute("list");
}
function reset() {
  editing = undefined;
  $("template-note").hidden = true;
  newEntryID = crypto.randomUUID();
  $("editor").reset();
  if(visualSteps){$("steps-json").value="";window.dispatchEvent(new CustomEvent("sat:steps"));}
  if(preset) $("kind").value=preset[0];
  $("kind").disabled = false;
  $("cancel").hidden = true;
  configure();
}
$("kind").onchange = configure;
$("cancel").onclick = ()=>{reset();modal.close()};
function value() {
  const kind = $("kind").value,
    name = $("name").value,
    body = $("body").value;
  if (["workflow", "factory"].includes(kind)) {
    if(visualSteps){
      const steps=JSON.parse($("steps-json").value||"[]");
      const incomplete=steps.findIndex(step=>!step.name.trim() || !step.instructions.trim() || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(step.agent));
      if(incomplete>=0 || !steps.length)throw Error("Complete step "+(Math.max(0,incomplete)+1)+" with a lowercase role, name and instructions.");
      return {kind,name,steps,...(kind==="factory"?{objective:$("objective").value}:{})};
    }
    const steps = body
      .trim()
      .split("\n")
      .map((line) => {
        const [name, agent, ...instructions] = line.split("|");
        if (!agent || !instructions.length)
          throw Error("Each step needs a name, agent role and instructions.");
        return {
          name: name.trim(),
          agent: agent.trim(),
          instructions: instructions.join("|").trim(),
        };
      });
    return { kind, name, steps };
  }
  if (kind === "connector") return { kind, name, connector: $("slug").value };
  if (kind === "skill") return { kind, name, skill: $("slug").value };
  if (kind === "delegation")
    return { kind, name, agent: $("slug").value, instructions: body, agentModel:$("agent-model").value||undefined };
  if (kind === "pulse") return { kind, name, instructions: body };
  if (kind === "artifact")
    return { kind, name, body, published: $("published").checked };
  return { kind, name, body, status: $("task-state").value, dueAt: editing?.dueAt && $("due").value===originalDue ? editing.dueAt : $("due").value ? new Date($("due").value).toISOString() : null };
}
$("editor").onsubmit = async (event) => {
  event.preventDefault();
  if($("editor").inert)return;
  const step = Number(modal.dataset.agentStep);
  if(isAgents && step===1){
    if(!$("name").value.trim()){ $("name").focus(); return; }
    agentStep(2);
    return;
  }
  if(isAgents && step===3){modal.close();return;}

  $("editor").inert=true;
  modal.oncancel=e=>e.preventDefault();
  try {
    await api("save", {
      id: editing?.id ?? newEntryID,
      revision: editing?.revision ?? 0,
      value: value(),
    });
    if(isAgents && step===2)agentStep(3);
    else { reset(); modal.close(); }
    await load();
  } catch (e) {
    report(e);
  }finally{
    $("editor").inert=false;modal.oncancel=null;
    if(modal.open&&modal.dataset.agentStep==="3")$("entry-save").focus();
  }
};
function button(text, fn) {
  const el = document.createElement("button");
  el.textContent = text;
  el.onclick = async () => {
    el.disabled = true;
    try {
      await fn();
    } catch (e) {
      report(e);
    } finally {
      el.disabled = false;
    }
  };
  return el;
}
function edit(row) {
  editing = row;
  if(visualSteps){$("steps-json").value=JSON.stringify(row.steps||[]);window.dispatchEvent(new CustomEvent("sat:steps",{detail:row.steps}));}
  $("kind").value = row.kind;
  $("kind").disabled = true;
  configure();
  $("name").value = row.name;
  $("objective").value=row.objective??"";
  $("body").value =
    row.steps
      ?.map((s) => [s.name, s.agent, s.instructions].join(" | "))
      .join("\n") ??
    row.body ??
    row.instructions ??
    "";
  chooseModel(row.agentModel);
  $("slug").value = row.skill ?? row.agent ?? row.connector ?? "";
  if (row.dueAt) {
    const date = new Date(row.dueAt);
    $("due").value = new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  } else $("due").value = "";
  originalDue=$("due").value;
  $("task-state").value = row.status ?? "open";
  $("published").checked = row.published === true;
  $("cancel").hidden = false;
  showEditor();
  $("name").focus();
}
async function deleteOperation(row) {
  if (!await window.satConfirm("Delete " + row.name + " and its schedules?")) return;
  await api("delete", { id: row.id, revision: row.revision });
  if (editing?.id === row.id) reset();
  await load();
}

function scheduleCost(row) {
  const models = row.steps?.map(step => modelLabel(step.agentModel)).join(", ") || modelLabel(row.agentModel);
  return "Each run may use plan credits or incur API charges. " + models +
    (row.kind === "factory" ? " plus workspace intake and review." : ".");
}

const runnable = (row) => !["task", "artifact", "team", "project"].includes(row.kind);
let scheduleChoices = [];
let scheduleRequest;
function openSchedule(draft) {
  const form = $("schedule-form");
  const picker = $("schedule-operation");
  form.reset();
  scheduleChoices = lastData.entries.filter(runnable);
  picker.replaceChildren(new Option("Choose saved work", ""),
    ...scheduleChoices.map(row => new Option(row.name + " · " + row.kind + " · " + row.id.slice(0, 8), row.id)));
  picker.value = "";
  $("schedule-empty").hidden = scheduleChoices.length > 0;
  form.hidden = $("schedule-review").hidden = !scheduleChoices.length;
  $("schedule-models").textContent = "";
  $("schedule-error").textContent = "";
  $("schedule-heading").textContent = draft.name || "Create scheduled job";
  $("schedule-note").textContent = [
    draft.note,
    draft.scheduleExpr && "Suggested cron pattern " + draft.scheduleExpr + ". Local schedules use a fixed interval in minutes.",
  ].filter(Boolean).join(" ");
  $("schedule-brief").value = draft.instructions || "";
  scheduleDialog.showModal();
  picker.focus();
}

if (automation) {
  window.addEventListener("sat:automation-create", ({ detail }) => {
    if (modal.open || scheduleDialog.open) return;
    if (!lastData) {
      $("status").textContent = "Wait for saved work to load, then try again.";
      return;
    }
    $("status").textContent = "";
    if (scheduledJobs) return openSchedule(detail);
    reset();
    $("name").value = detail.name || "";
    $("body").value = detail.instructions || "";
    if (detail.steps?.length) {
      $("steps-json").value = JSON.stringify(detail.steps);
      window.dispatchEvent(new CustomEvent("sat:steps", { detail: detail.steps }));
    }
    $("template-note").textContent = [
      detail.note,
      detail.scheduleExpr && "Suggested cron pattern " + detail.scheduleExpr + ".",
      "Saving does not start a schedule.",
    ].filter(Boolean).join(" ");
    $("template-note").hidden = !detail.name;
    showEditor();
  });
}

$("schedule-operation").onchange = () => {
  const row = scheduleChoices.find(entry => entry.id === $("schedule-operation").value);
  $("schedule-models").textContent = row ? scheduleCost(row) : "";
};
$("schedule-cancel").onclick = () => scheduleDialog.close();
$("schedule-form").onsubmit = async (event) => {
  event.preventDefault();
  const form = $("schedule-form");
  if (form.inert) return;
  const row = scheduleChoices.find(entry => entry.id === $("schedule-operation").value);
  const brief = $("schedule-brief").value.trim();
  const minutes = $("schedule-minutes").valueAsNumber;
  if (!row || !brief || !form.reportValidity()) {
    $("schedule-error").textContent = "Select saved work, a brief and a valid interval.";
    return;
  }
  form.inert = true;
  $("schedule-cancel").disabled = $("schedule-review").disabled = true;
  scheduleDialog.oncancel = e => e.preventDefault();
  $("schedule-error").textContent = "";
  try {
    const message = "Run " + row.name + " (" + row.kind + ") every " + minutes +
      " minutes? " + scheduleCost(row) + "\n\n" + brief;
    if (!await window.satConfirm(message)) return;
    const payload = { operation: row.id, revision: row.revision, minutes, brief };
    const key = JSON.stringify(payload);
    // Reuse the request identity if the result of submitting this draft is uncertain.
    if (scheduleRequest?.key !== key) scheduleRequest = { key, id: crypto.randomUUID() };
    await api("schedule", { id: scheduleRequest.id, ...payload });
    scheduleRequest = undefined;
    scheduleDialog.close();
    $("status").textContent = "Schedule started for " + row.name + ".";
    await load();
  } catch (error) {
    report(error);
  } finally {
    form.inert = false;
    $("schedule-cancel").disabled = $("schedule-review").disabled = false;
    scheduleDialog.oncancel = null;
  }
};

function runControls(row) {
  const brief = document.createElement("textarea");
  brief.placeholder = "Brief for this run";
  brief.setAttribute("aria-label", "Brief for " + row.name);
  const interval = document.createElement("input");
  interval.type = "number";
  interval.min = 1;
  interval.placeholder = "Interval in minutes";
  interval.setAttribute("aria-label", "Schedule interval in minutes");
  let lastRun, lastSchedule;
  const controls=document.createElement(isAgents ? "div" : "details");
  const summary=document.createElement("summary");
  summary.textContent="Run or schedule";
  if (!isAgents) controls.append(summary);
  if(!preset||isFactory)controls.open=true;

  controls.append(
    brief,
    button("Run now", async () => {
      if (!lastRun || lastRun.brief !== brief.value)
        lastRun = { id: crypto.randomUUID(), brief: brief.value };
      const run = await api("run", { ...lastRun, operation: row.id, revision:row.revision });
      location.assign("/?run=" + run.id);
    }),
    interval,
    button("Start recurring schedule", async () => {
      if (
        !await window.satConfirm(
          "Run this brief every " +
            interval.value +
            " minutes? " + scheduleCost(row),
        )
      )
        return;
      const minutes = Number(interval.value);
      if (
        !lastSchedule ||
        lastSchedule.brief !== brief.value ||
        lastSchedule.minutes !== minutes
      )
        lastSchedule = {
          id: crypto.randomUUID(),
          brief: brief.value,
          minutes,
        };
      await api("schedule", { ...lastSchedule, operation: row.id,revision:row.revision });
      if (isAgents) agentRun.close();
      await load();
    }),
  );
  return controls;
}

if (isAgents) {
  $("agent-run-close").onclick = () => agentRun.close();
  let opening = false;
  window.addEventListener("sat:agent-action", async ({detail}) => {
    if (opening || modal.open || agentRun.open) return;
    opening = true;
    $("status").textContent = "";
    try {
      const {action, id, revision} = detail;
      // Refresh the provider list and reject stale cards before showing any controls.
      await load();
      if (action === "create") return begin();
      const row = lastData.entries.find(item => item.kind === "delegation" && item.id === id);
      if (!row || row.revision !== revision) throw Error("This agent changed. Review the updated roster and try again.");
      if (action === "edit") edit(row);
      if (action === "delete") await deleteOperation(row);
      if (action === "run") {
        $("agent-run-summary").textContent = row.name + " · @" + row.agent + " · " + modelLabel(row.agentModel);
        $("agent-run-error").textContent = "";
        $("agent-run-controls").replaceChildren(runControls(row));
        agentRun.showModal();
        agentRun.querySelector("textarea").focus();
      }
    } catch (error) { report(error); }
    finally { opening = false; }
  });
}

async function load() {
  const data=await api("");
  lastData=data;
  const selected=isFactory&&data.entries.find(e=>e.kind==="factory"&&e.id===floor);
  if(isFactory) {
    window.dispatchEvent(new CustomEvent("sat:factories",{detail:data}));
    $("saved-title").hidden=!selected;
    $("saved-title").textContent="Run and schedule";
  }
  const previous=$("agent-model").value;
  $("agent-model").replaceChildren(new Option("Workspace default",""),...(data.agentModels||[]).map(m=>new Option(m.label,m.id)));
  chooseModel(previous);
  window.satAgentOptions={models:data.agentModels||[],agents:data.entries.filter(e=>e.kind==="delegation")};
  window.dispatchEvent(new Event("sat:agent-options"));
  $("entries").replaceChildren();
  $("timers").replaceChildren();
  if (isSkills) {
    skillCards = data.entries.filter(row => row.kind === "skill").map(row => {
      const controls = document.createElement("div");
      controls.append(runControls(row), button("Delete", () => deleteOperation(row)));
      return { id: row.id, name: row.name, skill: row.skill, edit: () => edit(row), controls };
    });
    sendSkills();
  }
  for (const row of data.entries) {
    if(isAgents||isSkills||row.kind==="team"||row.kind==="project"||(isFactory&&row!==selected))continue;
    if (scheduledJobs || (preset && row.kind !== preset[0])) continue;
    const block = document.createElement("article"),
      title = document.createElement("h3");
    title.textContent = row.name + " · " + (row.status ?? row.kind);
    block.append(
      title,
      button("Edit", () => edit(row)),
      button("Delete", () => deleteOperation(row)),
    );
    if(isFactory)block.querySelector("button").setAttribute("data-factory-edit","");
    if(row.kind==="delegation"){
      const role=document.createElement("p");role.textContent="@"+row.agent+" · "+modelLabel(row.agentModel)+" · "+row.instructions;title.after(role);
    }
    if(row.kind==="factory" || row.kind==="workflow"){
      const list=document.createElement("ol");
      for(const step of row.steps){
        const li=document.createElement("li");
        li.textContent=step.name+" · @"+step.agent+" · "+modelLabel(step.agentModel);
        list.append(li);
      }
      title.after(list);
    }
    if (row.published) {
      const link = document.createElement("a");
      link.href = "/published/" + row.id;
      link.textContent = "Public artifact";
      block.append(link);
    }
    if (!["task", "artifact"].includes(row.kind)) {
      block.append(runControls(row));
    }
    if(row.kind==="task" || row.kind==="artifact"){
      const detail=document.createElement("p"); detail.textContent=row.body; title.after(detail);
    }
    $("entries").append(block);
  }
  if(isAgents) window.dispatchEvent(new CustomEvent("sat:agents-updated", {detail:data}));
  $("workflow-intro").hidden = !automation ||
    (scheduledJobs ? data.schedules.length > 0 : $("entries").childElementCount > 0);
  if(preset&&!automation&&!isFactory&&!isAgents&&!isSkills&&!$("entries").childElementCount&&category!=="connectors"){
    const empty=document.createElement("p");
    empty.className="sat-empty";
    empty.textContent="No "+preset[1].toLowerCase()+" yet.";
    $("entries").append(empty);
  }
  for (const timer of data.schedules) {
    if (isFactory&&timer.operation!==selected?.id)continue;
    if (preset && category!=="automations" && !data.entries.some(e=>e.id===timer.operation && e.kind===preset[0])) continue;
    const line = document.createElement("p");
    line.textContent =
      (data.entries.find((e) => e.id === timer.operation)?.name ?? "") +
      " · every " +
      timer.minutes +
      " min · next " +
      new Date(timer.next).toLocaleString() +
      " ";
    line.append(
      button("Stop schedule", async () => {
        await api("unschedule", { id: timer.id });
        await load();
      }),
    );
    $("timers").append(line);
  }
  $("schedules-title").hidden = automation && !$("timers").childElementCount;
}
configure();
load().catch(report);
