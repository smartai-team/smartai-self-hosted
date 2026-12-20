import {IMAGINE_ASSET_KIND_META, type ImagineAssetKind} from "./assetKinds";

interface RecordInfo {id:string; revision:number; name:string; createdAt:string; updatedAt:string}
export interface Asset extends RecordInfo {kind:ImagineAssetKind; handle:string; urls:string[]; notes:string}
export interface Graph extends RecordInfo {data:unknown}
export interface Library {assets:Asset[];graphs:Graph[]}
export interface EditorProps {
  tab:"graph"|"assets";
  onDraft:(text:string,assets?:Asset[])=>void|Promise<void>;
  initialRunId?:string;
  jobs?:{id:string;prompt:string;status:string}[];
}
export interface PanelProps extends EditorProps, Library {
  setAssets:(assets:Asset[])=>void;
  setGraphs:(graphs:Graph[])=>void;
}
export function describeAsset(asset:Asset){
  return [IMAGINE_ASSET_KIND_META[asset.kind].label+" — "+asset.name,asset.notes].filter(Boolean).join(". ");
}

export async function library<T>(path:string,body?:unknown):Promise<T>{
  const response=await fetch("/api/imagine/"+path,body?{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
  }:{cache:"no-store"});
  if(response.status===409) throw Error("This item has changed. Reload to see the latest version before editing.");
  if(response.status===413) throw Error("These files exceed the upload limit. Use smaller images.");
  if(response.status===400) throw Error("Check the name and contents. Use PNG, JPG, GIF or WebP files under 5 MB each and 12 MB total.");
  if(!response.ok) throw Error("The library is unavailable. Reload to check what was saved.");
  return response.json();
}
export function problem(e:unknown){
  return e instanceof Error ? e.message : "Unable to update the library.";
}

export function confirmEdit(message:string):Promise<boolean>{
  const ask=(window as Window & {satConfirm?:(message:string)=>Promise<boolean>}).satConfirm;
  return ask ? ask(message) : Promise.resolve(false);
}
