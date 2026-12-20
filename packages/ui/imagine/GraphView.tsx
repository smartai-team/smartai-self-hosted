import { useEffect, useRef, useState } from "react";
import ReactFlow, { Background, Controls, ReactFlowProvider, useReactFlow, useNodesState, useEdgesState, type NodeProps, type Connection } from "reactflow";
import { MC_CTA_PRIMARY_PILL_SM } from "../lib/mcCtaClasses";
import { ImagineGraphSessions } from "./ImagineGraphSessions";
import { CastNode, GraphNodeFrame, ImagineEdge, InSocket, OutSocket, PromptNode } from "./Nodes";
import { GraphActions, useGraphActions } from "./actions";
import { confirmEdit, library, problem, type PanelProps, type Graph } from "./library";
import { shotDraft, inputs, outputs, readDoc, valid, type Kind, type Doc } from "./graphDoc";
import { createDefaultImagineGraph } from "./defaultDoc";

const modelId="gpt-image-2";
const blank=()=>createDefaultImagineGraph({modelId});
const titles={shot:"Shot",prompt:"Prompt",model:"Model",camera:"Camera",moodboard:"Look",mix:"Mix",cast:"Assets"};
const edgeStyle={stroke:"var(--atelier-primary)",strokeWidth:2};
const edgeTypes={imagine:ImagineEdge};
function ImageNode({id,type,selected,data}:NodeProps){
  const {updateNodeData,review}=useGraphActions();
  const kind=type as Kind;
  const field=kind==="camera"?"cameraPrompt":kind==="moodboard"?"look":"prompt";
  return <GraphNodeFrame id={id} selected={selected}>
    <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[color:var(--atelier-text-muted)]">{titles[kind]}</p>
    {kind==="model"?<strong className="block text-sm">{data.modelId===modelId?"GPT Image 2":"Unavailable model"}</strong>:null}
    {kind==="shot"||kind==="mix"?inputs[kind].map(key=><InSocket key={key} id={key} label={key[0].toUpperCase()+key.slice(1)}/>):null}
    {kind!=="model"&&kind!=="mix"&&<textarea className="nodrag nowheel nopan w-full resize-none rounded-xl bg-[color:var(--atelier-field-bg)] p-3 text-sm" rows={3}
      aria-label={titles[kind]+" instructions"} placeholder={kind==="shot"?"Additional direction":kind==="camera"?"Camera and framing":"Describe the look"}
      value={data[field]||""} maxLength={2000} onChange={e=>updateNodeData(id,{[field]:e.target.value})}/>}
    {kind==="shot"&&<button type="button" className={"nodrag "+MC_CTA_PRIMARY_PILL_SM} onClick={()=>review(id)}>Review in Composer</button>}
    <OutSocket id={outputs[kind]} label={kind==="mix"||kind==="shot"?"Prompt":titles[kind]}/>
  </GraphNodeFrame>
}
const nodeTypes={prompt:PromptNode,cast:CastNode,model:ImageNode,shot:ImageNode,mix:ImageNode,camera:ImageNode,moodboard:ImageNode};
const asText=({nodes,edges}:Doc)=>JSON.stringify({nodes:nodes.map(({type,id,position,data})=>({type,id,position,data})),edges:edges.map(({id,source,target,sourceHandle,targetHandle})=>({id,source,target,sourceHandle,targetHandle}))});

function Canvas({assets,graphs,setGraphs,onDraft,tab}:PanelProps){
  const flow=useReactFlow();
  const [initial]=useState(()=>blank());
  const [nodes,setNodes,changeNodes]=useNodesState(initial.nodes);
  const [edges,setEdges,changeEdges]=useEdgesState(initial.edges);
  const [active,setActive]=useState<Graph>();
  const [baseline,mark]=useState(()=>asText(initial));
  const [name,rename]=useState("");
  const [menu,setMenu]=useState<"sessions"|"add"|"assets"|null>(null);
  const [copy,setCopy]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState("");
  const [fit,setFit]=useState(0);
  const actions=useRef<HTMLDivElement>(null);
  const history=useRef<{past:Doc[];future:Doc[]}>({past:[],future:[]});
  const current={nodes,edges};
  const dirty=baseline!==asText(current);
  const saving=useRef(false);
  const starters=graphs.map(g=>({id:g.id,name:g.name,nodeCount:(g.data as Doc)?.nodes?.length??0,updatedAt:g.updatedAt}));
  const graphName=active?.name||"Untitled graph";
  const [newId,renew]=useState(()=>crypto.randomUUID());

  useEffect(()=>{
    if(tab!=="graph")return;
    const canvas=actions.current?.parentElement;
    if(!canvas)return;
    let frame=0;
    const observer=new ResizeObserver(()=>{
      cancelAnimationFrame(frame);
      if(!canvas.clientWidth||!canvas.clientHeight)return;
      frame=requestAnimationFrame(()=>{
        frame=requestAnimationFrame(()=>{flow.fitView({padding:.22,maxZoom:1})});
      });
    });
    observer.observe(canvas);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect()};
  },[tab,fit,flow]);
  useEffect(()=>{
    if(!dirty&&!busy)return;
    const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true};
    window.addEventListener("beforeunload",guard);
    return ()=>window.removeEventListener("beforeunload",guard);
  },[dirty,busy]);
  useEffect(()=>{
    if(menu!=="assets"&&menu!=="add")return;
    const close=(e:PointerEvent)=>{if(!actions.current?.contains(e.target as Node))setMenu(null)};
    window.addEventListener("pointerdown",close);
    return ()=>window.removeEventListener("pointerdown",close);
  },[menu]);
  function remember(){
    history.current.past=[...history.current.past.slice(-29),current];
    history.current.future=[];
    fail("");
  }
  function undo(forward:boolean){
    const {past,future}=history.current;
    const previous=(forward?future:past).pop();
    if(!previous)return;
    (forward?past:future).push(current);
    setNodes(previous.nodes);setEdges(previous.edges);
  }
  function remove(ids:string[],wires:string[]=[]){
    remember();
    setNodes(nodes.filter(n=>!ids.includes(n.id)));
    setEdges(edges.filter(e=>!wires.includes(e.id)&&!ids.includes(e.source)&&!ids.includes(e.target)));
  }
  function connect(c:Connection){
    if(!valid(current,c))return;
    remember();
    const retained=edges.filter(e=>e.target!==c.target||e.targetHandle!==c.targetHandle);
    setEdges([...retained,{id:crypto.randomUUID(),source:c.source!,target:c.target!,sourceHandle:c.sourceHandle,targetHandle:c.targetHandle}]);
  }
  function add(type:Kind,assetId?:string){
    if(nodes.length>=100){fail("This graph already has 100 nodes.");return}
    const area=actions.current!.parentElement!.getBoundingClientRect();
    const p=flow.screenToFlowPosition({x:area.left+area.width*.5,y:area.top+area.height*.5});
    // Find a free cell near the current viewport before fitting newly added nodes.
    const candidates=nodes.flatMap(n=>[
      {x:n.position.x,y:n.position.y+(n.height||240)+32},
      {x:n.position.x+(n.width||280)+64,y:n.position.y},
    ]);
    const score=(a:{x:number;y:number})=>Math.hypot(a.x+140-p.x,a.y+120-p.y);
    const position=candidates.sort((a,b)=>score(a)-score(b)).find(a=>!nodes.some(n=>
      a.x<n.position.x+(n.width||280)+20 && n.position.x<a.x+300 &&
      a.y<n.position.y+(n.height||240)+20 && n.position.y<a.y+400
    ))||{x:p.x-140,y:p.y-120};
    remember();setMenu(null);
    setNodes([...nodes.map(n=>({...n,selected:false})),{id:crypto.randomUUID(),type,selected:true,
      position,
      data:assetId?{assetId}:type==="model"?{modelId}:{} }]);
    setFit(n=>n+1);
  }
  function review(id:string){
    fail("");
    try{
      const draft=shotDraft(current,id,assets);
      void onDraft(draft.text,draft.references);
    }
    catch(e){fail(problem(e))}
  }
  async function load(g?:Graph,imported?:Doc){
    if(saving.current)return;
    try{
      const doc=readDoc(imported||g?.data||blank());
      if(dirty&&!await confirmEdit("Discard changes to the current graph?"))return;
      setNodes(doc.nodes);setEdges(doc.edges);history.current={past:[],future:[]};
      setActive(g);mark(imported?"":asText(doc));setMenu(null);fail("");setCopy(false);rename("");renew(crypto.randomUUID());setFit(n=>n+1);
    }catch(e){fail(problem(e))}
  }
  async function save(title:string,asCopy=false){
    if(saving.current)return;
    if(!title.trim()){fail("Enter a graph name.");return}
    saving.current=true;setBusy(true);fail("");
    try{
      const {graph}=await library<{graph:Graph}>("graphs/save",{
        id:!asCopy&&active?active.id:newId,revision:!asCopy&&active?active.revision:0,
        name:title.trim(),data:readDoc(current),
      });
      if(!graph?.id)throw Error("Reload to check the saved graph.");
      setGraphs([graph,...graphs.filter(g=>g.id!==graph.id)]);setActive(graph);mark(asText(current));
      setMenu(null);setCopy(false);rename("");renew(crypto.randomUUID());
    }catch(e){fail(problem(e))}
    finally{setBusy(false);saving.current=false}
  }
  async function destroy(id:string){
    const target=graphs.find(g=>g.id===id);
    if(!target||saving.current||!await confirmEdit("Delete "+target.name+"? This also removes unsaved changes to that graph."))return;
    saving.current=true;setBusy(true);
    try{
      const result=await library<{ok:boolean}>("graphs/delete",{id,revision:target.revision});
      if(!result.ok)throw Error("Reload to check the graph.");
      setGraphs(graphs.filter(g=>g.id!==id));fail("");
      if(id===active?.id){
        const doc=blank();
        setNodes(doc.nodes);setEdges(doc.edges);mark(asText(doc));setActive(undefined);rename("");setCopy(false);
        history.current={past:[],future:[]};setFit(n=>n+1);
      }
    }catch(e){fail(problem(e))}
    finally{setBusy(false);saving.current=false}
  }
  function download(){
    const file=new Blob([JSON.stringify({kind:"imagine-graph",version:1,...readDoc(current)},null,2)],{type:"application/json"});
    const link=document.createElement("a");
    link.href=URL.createObjectURL(file);link.download=graphName+".json";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  function upload(text:string){
    try{
      if(!text||text.length>300000)throw Error();
      void load(undefined,readDoc(JSON.parse(text)));
    }catch{fail("Import a valid Imagine graph JSON file under 256 KB.")}
  }
  return <GraphActions.Provider value={{
      assets:assets.map(a=>({...a,stillIds:a.urls})),deleteNode:id=>remove([id]),deleteEdge:id=>remove([],[id]),review,
      updateNodeData(id,patch){remember();setNodes(nodes.map(n=>n.id===id?{...n,data:{...n.data,...patch}}:n))}}}>
    <div className="imagine-graph-canvas relative overflow-hidden rounded-[1.15rem] bg-[color:var(--atelier-surface-muted)]" inert={busy}
      onKeyDown={e=>{
        if(e.key==="Escape")setMenu(null);
        if((e.target as Element).closest("input,select,textarea,[contenteditable]"))return;
        if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="z"){e.preventDefault();undo(e.shiftKey)}
        if(e.key==="Delete"||e.key==="Backspace"){
          const selected=nodes.filter(n=>n.selected).map(n=>n.id), wires=edges.filter(e=>e.selected).map(e=>e.id);
          if(selected.length||wires.length){e.preventDefault();remove(selected,wires)}
        }
      }}>
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        onNodesChange={changeNodes} onEdgesChange={changeEdges} onConnect={connect} onNodeDragStart={remember}
        isValidConnection={c=>valid(current,c)} snapToGrid snapGrid={[16,16]} minZoom={.35} maxZoom={1.6} deleteKeyCode={null}
        multiSelectionKeyCode={["Meta","Control","Shift"]} connectionRadius={28}
        defaultEdgeOptions={{type:"imagine",style:edgeStyle}} connectionLineStyle={edgeStyle}>
        <Background color="color-mix(in srgb, var(--atelier-text-soft) 28%, transparent)" gap={22}/>
        <Controls showInteractive={false} position="bottom-left" className="imagine-graph-controls"/>
      </ReactFlow>
      <ImagineGraphSessions open={menu==="sessions"} busy={busy} activeId={active?.id??null} activeName={graphName}
        sessions={starters} saveName={name} copyOpen={copy} onOpenChange={open=>setMenu(open?"sessions":null)}
        onSaveNameChange={rename} onCopyOpenChange={show=>{setCopy(show);rename(show?(graphName+" copy").slice(0,48):"")}}
        onSave={()=>void save(name,copy)} onRename={next=>{if(active&&next.trim()!==active.name)void save(next)}}
        onOpenSession={id=>void load(graphs.find(g=>g.id===id))} onNew={()=>void load()} onDelete={id=>void destroy(id)}
        onExportJson={download} onImportJson={upload}/>
      <div ref={actions} className="absolute bottom-4 left-24 z-10 flex items-end gap-3">
        {(menu==="add"||menu==="assets")&&<div className="sat-node-choices absolute bottom-16 left-0 w-56 overflow-y-auto rounded-2xl bg-[color:var(--atelier-surface)] p-1.5 shadow-lg">
          {menu==="add"?(Object.keys(titles) as Kind[]).map(type=>
            <button key={type} type="button" onClick={()=>type==="cast"?setMenu("assets"):add(type)}>{titles[type]}</button>)
            :assets.length?assets.map(a=><button key={a.id} type="button" onClick={()=>add("cast",a.id)}>
              <img src={a.urls[0]} alt="" className="h-8 w-8 rounded-lg object-cover"/>{a.name}</button>)
              :<p className="p-3 text-sm">Save a sheet in Assets first.</p>}
        </div>}
        <button type="button" className="h-14 w-14 rounded-full border bg-[color:var(--atelier-surface)] text-2xl shadow-sm"
          aria-label="Add node" aria-expanded={!!menu&&menu!=="sessions"} onClick={()=>setMenu(menu==="add"?null:"add")}>+</button>
        <button type="button" aria-label="Review selected shot in Composer" title="Review in Composer" className="h-14 w-14 rounded-full bg-[color:var(--atelier-primary)] text-white shadow-sm"
          onClick={()=>{
            const shots=nodes.filter(n=>n.type==="shot");
            const shot=shots.length===1?shots[0]:shots.filter(n=>n.selected).length===1?shots.find(n=>n.selected):undefined;
            if(!shot)return fail("Select one shot to review in Composer.");
            review(shot.id);
          }}>▶</button>
      </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      <button className={MC_CTA_PRIMARY_PILL_SM} type="button" disabled={busy} onClick={()=>active?void save(active.name):setMenu("sessions")}>{busy?"Saving…":"Save graph"}</button>
      <button type="button" disabled={!history.current.past.length} onClick={()=>undo(false)}>Undo</button>
      <button type="button" disabled={!history.current.future.length} onClick={()=>undo(true)}>Redo</button>
      <span role="status">{dirty?"Unsaved changes":active?"Saved":""}</span>
      <span>Review one shot in Composer and choose an optional reference image.</span>
    </div>
    {error&&<p role="alert">{error}</p>}
  </GraphActions.Provider>
}
export function GraphView(props:PanelProps){
  return <ReactFlowProvider><Canvas {...props}/></ReactFlowProvider>
}
