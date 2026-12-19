import { useEffect, useState } from "react";
import { Assets } from "./Assets";
import { GraphView } from "./GraphView";
import {library, type Library, type EditorProps, type PanelProps} from "./library";

export function ImaginePanel(props:EditorProps){
  const [data,update]=useState<Library>();
  const [failed,fail]=useState(false);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    let active=true;
    library<Library>("library").then(result=>{if(active)update(result)}).catch(()=>{if(active)fail(true)});
    return ()=>{active=false};
  },[attempt]);
  if(failed)return <p role="alert">Unable to load the library. <button onClick={()=>{fail(false);retry(attempt+1)}}>Retry</button></p>;
  if(!data)return <p role="status">Loading library…</p>;
  const state:PanelProps={...props,...data,setAssets:assets=>update(prev=>prev&&{...prev,assets}),setGraphs:graphs=>update(prev=>prev&&{...prev,graphs})};
  return <div className="sat-imagine-panel atelier-theme">
    <div hidden={props.tab!=="assets"}><Assets {...state}/></div>
    <div hidden={props.tab!=="graph"}><GraphView {...state}/></div>
  </div>;
}
