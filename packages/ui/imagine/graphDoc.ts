import type {Connection, Edge, Node} from "reactflow";
import { describeAsset, type Asset } from "./library";
import { parseImagineAssetMentions } from "./assetKinds";

export type Doc={nodes:Node[]; edges:Edge[]}
export const outputs={prompt:"prompt",cast:"image",model:"model",camera:"camera",moodboard:"look",mix:"prompt",shot:"prompt"};
export type Kind=keyof typeof outputs;
export const sockets:Record<string,string>={prompt:"prompt",reference:"image",model:"model",camera:"camera",look:"look",a:"prompt",b:"prompt"};
export const inputs={shot:["prompt","model","reference","camera","look"],mix:["a","b"]};

export function valid({nodes,edges}:Doc,c:Connection){
  const source=nodes.find(n=>n.id===c.source)?.type;
  const target=nodes.find(n=>n.id===c.target)?.type;
  if(!source||!target||!c.sourceHandle||!c.targetHandle||!Object.hasOwn(outputs,source)||!Object.hasOwn(inputs,target))return false;
  if(outputs[source as Kind]!==c.sourceHandle||sockets[c.targetHandle]!==c.sourceHandle||
     !inputs[target as keyof typeof inputs].includes(c.targetHandle))return false;
  const reached=new Set([c.target]);
  for(const id of reached)for(const edge of edges)if(edge.source===id)reached.add(edge.target);
  return !reached.has(c.source);
}
export function readDoc(raw:unknown):Doc{
  const data=raw as Doc;
  const error=Error("Choose a supported Imagine graph with valid nodes and connections.");
  if(!Array.isArray(data?.nodes)||!Array.isArray(data.edges)||data.nodes.length>100||data.edges.length>500)throw error;
  const ids=new Set<string>();
  const result:Doc={nodes:[],edges:[]};
  for(const n of data.nodes){
    if(!n||typeof n.id!=="string"||!/^[-_a-zA-Z0-9]{1,100}$/.test(n.id)||ids.has(n.id)||
      !n.type||!Object.hasOwn(outputs,n.type)||!Number.isFinite(n.position?.x)||!Number.isFinite(n.position?.y))throw error;
    ids.add(n.id);
    const fields:Record<string,string>={};
    for(const key of ["prompt","cameraPrompt","assetId","modelId","look","name"]){
      const value=n.data?.[key];
      if(typeof value==="string")fields[key]=value;
    }
    result.nodes.push({id:n.id,type:n.type,position:{x:n.position.x,y:n.position.y},data:fields});
  }
  for(const e of data.edges){
    if(!e||typeof e.id!=="string"||!/^[-_a-zA-Z0-9]{1,180}$/.test(e.id)||ids.has(e.id))throw error;
    const {id,source,target,sourceHandle,targetHandle}=e;
    if(!sourceHandle||!targetHandle||!valid(result,{source,target,sourceHandle,targetHandle})||
      result.edges.some(x=>x.target===target&&x.targetHandle===targetHandle))throw error;
    ids.add(id);
    result.edges.push({id,source,target,sourceHandle,targetHandle});
  }
  return result;
}

export function shotDraft(doc:Doc,id:string,assets:Asset[]){
  const visited=new Set<string>(),refs=new Set<string>(),parts:string[]=[];
  function visit(key:string){
    if(visited.has(key))return;
    visited.add(key);
    const n=doc.nodes.find(n=>n.id===key);
    if(!n)return;
    for(const e of doc.edges)if(e.target===key)visit(e.source);
    if(n.type==="cast")refs.add(n.data.assetId);
    if(n.type==="model"&&n.data.modelId!=="gpt-image-2")throw Error("Reconnect the shot to a local image model.");
    for(const value of [n.data.prompt,n.data.cameraPrompt,n.data.look]){
      if(!value?.trim())continue;
      parts.push(value.trim());
      for(const mention of parseImagineAssetMentions(value)){
        const a=assets.find(row=>row.handle===mention.handle);
        if(a)refs.add(a.id);
      }
    }
  }
  visit(id);
  const references:Asset[]=[];
  for(const assetId of refs){
    const asset=assets.find(a=>a.id===assetId);
    if(!asset)throw Error("A reference is missing. Connect a saved asset before continuing.");
    parts.push(describeAsset(asset));
    references.push(asset);
  }
  if(!parts.length)throw Error("Enter a prompt for this shot or connect a prompt node.");
  return {text:parts.join("\n\n"),references};
}
