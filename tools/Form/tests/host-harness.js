// The working test's SDK AppBridge host, with controllable delivery and host context. A silent request is received and logged but never answered.
import {AppBridge,PostMessageTransport} from '@modelcontextprotocol/ext-apps/app-bridge';
window.__log=[];
// Every cancellation the page posts is recorded, since a host that honours it drops the request.
window.addEventListener('message',e=>{if(e.data?.method==='notifications/cancelled')window.__log.push({kind:'cancelled',params:e.data.params});});
window.startHost=async (html,args,result,options={})=>{
 const frame=document.createElement('iframe');// A host may frame the card without allow-forms, which blocks a native form submission before its submit event fires.
 frame.setAttribute('sandbox',options.sandbox??'allow-scripts allow-forms');frame.style.cssText='width:100%;height:4000px;border:0';document.body.append(frame);
 const bridge=new AppBridge(null,{name:options.name??'chatgpt',version:'0'},{message:{text:{}},updateModelContext:{text:{}}},{hostContext:{...(options.theme?{theme:options.theme}:{}),...(options.containerDimensions?{containerDimensions:options.containerDimensions}:{})}});
 bridge.onmessage=async params=>{window.__log.push({kind:'message',params});if(options.messageSilent)return new Promise(()=>{});if(options.messageThrows)throw Error('test message refusal');return options.messageFails?{isError:true}:{};};
 bridge.onupdatemodelcontext=async (params,extra)=>{window.__log.push({kind:'context',params});if(options.contextSilent)return new Promise(()=>{});if(options.contextDelay){await new Promise(r=>setTimeout(r,options.contextDelay));window.__log.push({kind:'context-answered',aborted:Boolean((extra?.mcpReq?.signal??extra?.signal)?.aborted)});}if(options.contextFails)throw Error('test context refusal');return {};};
 bridge.onrequestdisplaymode=async params=>{window.__log.push({kind:'display-mode',params});return {mode:'inline'};};
 bridge.onsizechange=params=>{
  window.__log.push({kind:'size',params});
  if(options.autoSize)frame.style.height=`${Math.min(params.height,options.containerDimensions?.maxHeight??Infinity)}px`;
 };
 bridge.oninitialized=()=>{
  window.__log.push({kind:'initialized'});
  if(options.hold)return;
  if(options.cancel){bridge.sendToolCancelled({reason:'test cancel'});return;}
  if(options.resultFirst){bridge.sendToolResult(result);bridge.sendToolInput({arguments:args});}
  else{bridge.sendToolInput({arguments:args});bridge.sendToolResult(result);}
 };
 window.__bridge=bridge;
 const transport=new PostMessageTransport(frame.contentWindow,frame.contentWindow);
 // A slow handshake: the answer to ui/initialize leaves the host only after initDelay.
 if(options.initDelay){const send=transport.send.bind(transport);transport.send=async(message,...rest)=>{if(message?.result?.hostCapabilities)await new Promise(r=>setTimeout(r,options.initDelay));return send(message,...rest);};}
 await bridge.connect(transport);
 frame.srcdoc=html;
 await new Promise(r=>frame.addEventListener('load',r,{once:true}));
};
