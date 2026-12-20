import {useEffect,useState} from "react";
import {AutomationRunHistory} from "./RunHistoryPanel";
import type {HistoryRun} from "./automationRunHistory";
import {Dialog} from "../collections";

type Row={id:string;feature:string;status:string;name:string;at:number};
export function LocalRunHistory({tab}:{tab:string}){
  const [rows,setRows]=useState<Row[]>([]);
  const [failed,fail]=useState(false);
  const [selected,choose]=useState<HistoryRun>();
  const [result,show]=useState("");
  useEffect(()=>{
    const ctrl=new AbortController();
    async function refresh(){
      try{
        const res=await fetch("/api/operations/history",{signal:ctrl.signal});
        if(!res.ok)throw Error();
        const data=await res.json();
        if(!ctrl.signal.aborted){setRows(data.runs);fail(false)}
      }catch{if(!ctrl.signal.aborted)fail(true)}
    }
    void refresh();
    window.addEventListener("focus",refresh);
    return ()=>{ctrl.abort();window.removeEventListener("focus",refresh)}
  },[]);
  useEffect(()=>{
    if(!selected)return;
    const ctrl=new AbortController();
    void fetch("/api/runs/"+encodeURIComponent(selected.id),{signal:ctrl.signal}).then(async res=>{
      if(!res.ok)throw Error();
      const run=await res.json();
      if(!ctrl.signal.aborted)show(run.result||run.error||"No result saved.");
    }).catch(()=>{if(!ctrl.signal.aborted)show("Couldn’t load this result.")});
    return ()=>ctrl.abort();
  },[selected]);
  if(failed)return <p role="alert">Couldn't load run history. Refresh to retry.</p>;
  const runs:HistoryRun[]=rows.slice(0,500).filter(r=>tab==="scheduled-jobs"||r.feature===(tab==="pulses"?"pulse":"workflow")).map(r=>({
    id:r.id,title:r.name,automationLabel:r.name,kind:r.feature==="pulse"?"pulse":r.feature==="workflow"?"workflow":"job",
    at:new Date(r.at).toISOString(),outcome:r.status==="complete"?"ok":r.status==="running"?"running":"error"
  }));
  if(!runs.length)return null;
  return <div className="mt-6 min-w-0">
    <AutomationRunHistory runs={runs} rangeLabel={rows.length>500?"Last 30 days · latest 500 scheduled runs":"Last 30 days · scheduled runs"}
      maxRows={500} automationColumn={false} onSelectRun={run=>{show("Loading…");choose(run)}}/>
    {selected&&<Dialog title={selected.title} onClose={()=>choose(undefined)}><pre className="whitespace-pre-wrap break-words">{result}</pre></Dialog>}
  </div>;
}
