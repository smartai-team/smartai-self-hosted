import {AgentAvatar} from "../agents/AgentAvatar";
import { mountChat } from "./ChatControls";
import { mountHistory } from "./History";
import { BuildPicker } from "./BuildPicker";
import { createRoot } from "react-dom/client";
import { BuildNavIcon, ImagineNavIcon } from "../components/navigation";
import {
  BuildInfo, ImagineInfo, BuildIntro,
  CHAT_COMPOSER_SHELL, IMAGINE_COMPOSER_SHELL, IMAGINE_INPUT, IMAGINE_TABS,
} from "./CloudComposer";

import { ImaginePanel } from "../imagine";
import type { EditorProps } from "../imagine/library";
import { mountGallery } from "./imageGallery";
import { messageClass, chatInputClass } from "./messagePresentation";

const composer = document.getElementById("composer");
const route = location.pathname;
if (composer && ["/", "/chat", "/build", "/imagine"].includes(route)) {
  const build = route === "/build";
  const imagine = route === "/imagine";
  composer.className = imagine ? IMAGINE_COMPOSER_SHELL : CHAT_COMPOSER_SHELL;
  if (build || imagine) {
    createRoot(document.getElementById("mode-info")!).render(build ? <BuildInfo /> : <ImagineInfo />);
  }
  if (build) {
    createRoot(document.getElementById("build-intro")!).render(<BuildIntro />);
    const picker = document.createElement("div");
    composer.before(picker);
    createRoot(picker).render(<BuildPicker />);
  }
  if (imagine) {
    const panel = createRoot(document.getElementById("imagine-library")!);
    Object.assign(window,{satImaginePanel:(props:EditorProps)=>panel.render(<ImaginePanel {...props}/>)});
    document.getElementById("imagine-tabs")!.className = IMAGINE_TABS;
    document.getElementById("prompt")!.className = IMAGINE_INPUT;
  }
  if (imagine || build) {
    createRoot(document.getElementById("composer-icon")!).render(build ? <BuildNavIcon /> : <ImagineNavIcon />);
  } else {
    const prompt = document.getElementById("prompt") as HTMLTextAreaElement;
    if(route==="/chat" || route==="/"){
      const frame=document.createElement("div");
      frame.id="chat-frame";
      const history=document.createElement("aside");
      history.id="chat-history";
      history.className="atelier-theme";
      history.hidden=true;
      const workspace=document.getElementById("workspace")!;
      workspace.before(frame);
      frame.append(history,workspace);
      Object.assign(window,{satHistory:mountHistory(),satChat:mountChat(composer,prompt)});
    }
    prompt.rows = 1;
    prompt.className = chatInputClass;
    composer.classList.add("atelier-theme");
  }
  Object.assign(window, {
    satMessageClass: messageClass,
    satSpeaker:(el:HTMLElement,agent:string,name:string)=>{
      const root=createRoot(el);
      root.render(<><AgentAvatar agentId={agent} size="sm"/><strong>{name}</strong></>);
      return ()=>root.unmount();
    },
    satImages: imagine ? mountGallery() : undefined,
  });
}
