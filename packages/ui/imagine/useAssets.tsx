import { useEffect, useRef, useState, type ReactNode } from "react";
import {createPortal} from "react-dom";
import {IMAGINE_ASSET_MAX_STILLS,IMAGINE_ASSET_KIND_META,slugifyImagineAssetHandle,type ImagineAssetKind} from "./assetKinds";
import {library, confirmEdit, problem, type PanelProps, type Asset} from "./library";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";

type Still={id:string;name:string;url:string};
function readImage(file:File):Promise<Still>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(Error("Unable to read "+file.name));
    reader.onload=()=>resolve({id:crypto.randomUUID(),name:file.name,url:String(reader.result)});
    reader.readAsDataURL(file);
  });
}
function fromRun(id:string){return {id,name:"Generated image",url:"/api/runs/"+id+"/image"}}

export function useAssets(props:PanelProps){
  const [filter,setFilter]=useState<ImagineAssetKind|"all">("all");
  const [mode,open]=useState<"library"|"asset">("library");
  const [editingAsset,edit]=useState<Asset>();
  const [kind,setKind]=useState<ImagineAssetKind>("cast");
  const [kindChosen,setKindChosen]=useState(false);
  const [notesOpen,setNotesOpen]=useState(false);
  const [notes,setNotes]=useState("");
  const [name,setName]=useState("");
  const [saveBusy,saving]=useState(false);
  const [importBusy,reading]=useState(false);
  const [stills,setStills]=useState<Still[]>([]);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [error,fail]=useState("");
  const nameRef=useRef<HTMLInputElement>(null);
  const draftId=useRef("");
  const lastRun=useRef<string|undefined>(undefined);
  const dirty=editingAsset ? (editingAsset.name!==name || (editingAsset.notes||"")!==notes || kind!==editingAsset.kind ||
    stills.length!==editingAsset.urls.length || stills.some((s,i)=>s.url!==editingAsset.urls[i])) : !!(stills.length||name||notes);
  const remaining=IMAGINE_ASSET_MAX_STILLS-stills.length;
  const editingId=editingAsset?.id;
  const canSave=name.trim().length>0&&stills.length>0&&!importBusy&&!saveBusy&&kindChosen;
  async function goLibrary(){
    if(saveBusy||importBusy)return;
    if(dirty&&!await confirmEdit("Discard unsaved changes to this asset?"))return;
    open("library");setStills([]);
  }
  function openBuilder(asset?:Asset,nextKind?:ImagineAssetKind,run?:string){
    draftId.current=asset?.id||crypto.randomUUID();
    setKind(asset?.kind||nextKind||"cast");setKindChosen(!!(asset||nextKind));
    setName(asset?.name||"");setNotes(asset?.notes||"");setNotesOpen(false);
    setStills(asset ? asset.urls.map((url,i)=>({id:url,name:"Still "+(i+1),url})):run ? [fromRun(run)] : []);
    edit(asset);setConfirmDelete(false);fail("");open("asset");
  }
  useEffect(()=>{
    if(props.initialRunId!==lastRun.current&&props.tab==="assets"){
      lastRun.current=props.initialRunId;
      if(props.initialRunId)openBuilder(undefined,undefined,props.initialRunId);
    }
  },[props.initialRunId,props.tab]);
  useEffect(()=>{
    if(mode==="asset" && kindChosen)nameRef.current?.focus();
  },[mode,kindChosen]);
  useEffect(()=>{
    if(mode==="library"||!dirty)return;
    const protect=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true};
    window.addEventListener("beforeunload",protect);
    return ()=>window.removeEventListener("beforeunload",protect);
  },[dirty,mode]);
  function pickKind(selected:ImagineAssetKind){setKind(selected);setKindChosen(true)}
  async function upload(files:File[]){
    if(importBusy||saveBusy||!files.length)return;
    if(files.length>remaining)return fail("Select up to "+remaining+" more stills.");
    if(files.some(f=>!/^image\/(png|jpe?g|gif|webp)$/.test(f.type)||!f.size||f.size>5*1024*1024))
      return fail("Use PNG, JPG, GIF or WebP files up to 5 MB each.");
    if(files.reduce((n,f)=>n+f.size,0)>12*1024*1024)return fail("Upload up to 12 MB per sheet.");
    fail("");reading(true);
    try{const added=await Promise.all(files.map(readImage));setStills(old=>[...old,...added])}
    catch(e){fail(problem(e))}
    finally{reading(false)}
  }
  function addRun(id:string){
    if(!remaining||saveBusy||importBusy)return;
    const still=fromRun(id);
    if(stills.some(row=>row.url===still.url))return fail("Already on this sheet.");
    fail("");setStills([...stills,still]);
  }
  async function saveAsset(){
    if(!canSave||!dirty)return;
    saving(true);fail("");
    try{
      const {asset}=await library<{asset:Asset}>("assets/save",{
        id:draftId.current,revision:editingAsset?.revision??0,name:name.trim(),kind,notes:notes.trim(),images:stills.map(s=>s.url),
      });
      if(!asset?.id) throw Error("Reload to check this asset.");
      props.setAssets([asset,...props.assets.filter(a=>a.id!==asset.id)]);
      if(filter!=="all")setFilter(kind);
      setStills([]);open("library");
    }catch(e){fail(problem(e))}
    finally{saving(false)}
  }
  async function deleteAsset(){
    if(!editingAsset||!confirmDelete||saveBusy||importBusy)return;
    saving(true);fail("");
    try{
      const result=await library<{ok:boolean}>("assets/delete",{id:editingId,revision:editingAsset.revision});
      if(!result.ok)throw Error("Reload to confirm removal.");
      props.setAssets(props.assets.filter(a=>a.id!==editingId));
      setStills([]);open("library");
    }catch(e){fail(problem(e))}
    finally{saving(false)}
  }
  return {mode,filter,setFilter,editingId,name,kind,notes,stills,importBusy,saveBusy,confirmDelete,error,
      kindChosen,notesOpen,nameRef,editingAsset,remaining,canSave,dirty,
      goLibrary,openBuilder,pickKind,saveAsset,deleteAsset,setConfirmDelete,setKindChosen,setName,setNotes,setNotesOpen,
      removeStill:(id:string)=>setStills(stills.filter(s=>s.id!==id)),upload,addRun,
      entries:props.assets.filter(a=>filter==="all"||a.kind===filter).map(asset=>({key:asset.id,asset})),
      handlePreview:editingAsset?.handle||slugifyImagineAssetHandle(name),stillIds:stills.map(s=>s.id),meta:IMAGINE_ASSET_KIND_META[kind]};
}

export function AssetDialog({children,close,busy}:{children:ReactNode;close:()=>void;busy:boolean}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
  return createPortal(<dialog ref={ref} className="imagine-asset-dialog" aria-labelledby="imagine-asset-creator-title"
    onClick={event=>{if(event.target===event.currentTarget)close()}}
    onCancel={event=>{event.preventDefault();close()}}>
    <div inert={busy}>{children}</div>
  </dialog>,document.body);
}

export function StillPicker({remaining,jobs,busy,upload,addRun}:{
  remaining:number;jobs:PanelProps["jobs"];busy:boolean;upload:(files:File[])=>void;addRun:(id:string)=>void;
}){
  const picker=useRef<HTMLInputElement>(null);
  const images=jobs?.filter(job=>job.status==="complete")||[];
  if(!remaining)return null;
  return <>
    <input ref={picker} type="file" aria-label="Upload stills" hidden multiple accept="image/png,image/jpeg,image/webp,image/gif"
      onChange={e=>{upload(Array.from(e.target.files||[]));e.target.value=""}}/>
    <button type="button" className={MC_CTA_PRIMARY_PILL} onClick={()=>picker.current?.click()} disabled={busy}>{busy?"Reading…":"Upload stills"}</button>
    {images.length>0&&<details className="mt-4"><summary className="cursor-pointer text-sm">Choose from Generations</summary>
      <div className="grid grid-cols-3 gap-2 mt-2">{images.map(image=>
        <button type="button" key={image.id} onClick={()=>addRun(image.id)} className="rounded-lg overflow-hidden">
          <img loading="lazy" alt={image.prompt||"Generation"} src={"/api/runs/"+image.id+"/image"} className="aspect-square object-cover"/>
        </button>)}</div>
    </details>}
  </>
}
