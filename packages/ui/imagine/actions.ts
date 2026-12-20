import { createContext, useContext } from "react";
import type {Asset} from "./library";

export const GraphActions=createContext<{
  assets:(Asset&{stillIds:string[]})[];
  deleteNode:(id:string)=>void;
  deleteEdge:(id:string)=>void;
  updateNodeData:(id:string,patch:Record<string,string>)=>void;
  review:(id:string)=>void;
}|null>(null);

export function useGraphActions(){return useContext(GraphActions)!}
