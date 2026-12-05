// In-chat transport only. The renderer owns every visible word.
import { App } from '@modelcontextprotocol/ext-apps';
import { checkForm } from '../scripts/format.js';
import './engine.js';

const view = globalThis.WiserForm;
const app = new App({ name: 'wiser-form', version: '0.1.0' }, { availableDisplayModes: ['inline'] });
let received = false;
let connected = false;
let ending = false;
let host = 'unknown';
const sends = () => Boolean(window.openai) || /chatgpt|openai/i.test(host);
function syncHost() {
  host = app.getHostVersion()?.name || host;
  view.setHost({host,sends:sends(),maxHeight:app.getHostContext()?.containerDimensions?.maxHeight});
  view.setTheme(app.getHostContext()?.theme);
}
// How long a send waits for each answer. The context is posted before the message either way, so a host receives them in that order; its answer is awaited only so a host that reads the context as it arrives has it first. The context request itself keeps the SDK's sixty seconds, since the SDK cancels a request it times out and a slow host would drop the context. The message keeps the SDK's sixty seconds, and the direct bridge, which is not an SDK request, waits as long.
const WAIT = Object.freeze({handshake:3000,context:3000,message:60000,direct:60000});
const NO_ANSWER = Symbol('no answer');
// A host that never answers a request cannot hold the send: past its wait, the request counts as unanswered, whether this timer or the SDK's own request timeout ends it first.
function answer(request,ms) {
  let timer;
  const silence = new Promise(resolve => { timer = setTimeout(resolve,ms,NO_ANSWER); });
  const reply = Promise.resolve(request).catch(error => { if (error?.code === 'REQUEST_TIMEOUT') return NO_ANSWER; throw error; });
  return Promise.race([reply,silence]).finally(() => clearTimeout(timer));
}
// Set once the host leaves a message unanswered: it may have arrived, so the direct bridge never follows that silence automatically, and a Send again goes through the bridge where there is one.
let messageSilent = false;
async function deliver({payload,summary}) {
  const direct = typeof window.openai?.sendFollowUpMessage === 'function';
  // A handshake still in progress gets a few seconds. One that never finishes may mean a host that answers nothing, so where the page has a direct bridge the answers go that way alone.
  if (!connected && direct) await answer(connecting,WAIT.handshake);
  const bridged = connected || !direct;
  let context = 'skipped';
  if (bridged) {
    context = 'failed';
    try {
      const result = await answer(app.updateModelContext({ content: [{ type: 'text', text: `Form answers, structured:\n${JSON.stringify(payload)}` }], structuredContent: payload }),WAIT.context);
      if (result === NO_ANSWER) context = 'unanswered';
      else if (!result?.isError) context = 'sent';
    } catch { /* Message delivery still runs when context is unavailable. */ }
  }
  let sent = false, channel = 'failed';
  if (bridged && !(messageSilent && direct)) {
    try {
      const result = await answer(app.sendMessage({ role: 'user', content: [{ type: 'text', text: summary }] }),WAIT.message);
      if (result === NO_ANSWER) { channel = 'unanswered'; messageSilent = true; }
      else { sent = !result?.isError; if (sent) channel = 'message'; }
    } catch { /* Try the host's direct bridge only after message delivery fails. */ }
  }
  // The direct bridge follows a refusal, never silence, so the answers cannot go out twice on their own.
  if (!sent && channel !== 'unanswered' && direct) {
    try {
      const result = await answer(window.openai.sendFollowUpMessage({prompt:summary}),WAIT.direct);
      if (result === NO_ANSWER) channel = 'unanswered';
      else { sent = !result?.isError; if (sent) channel = 'openai'; }
    } catch { /* The renderer keeps a copy and offers retry. */ }
  }
  return {sent, delivery:`context:${context};message:${channel}`, ...(channel === 'unanswered' ? {status:view.WORDS.unconfirmed} : {})};
}
function accept(form,source) {
  if (received || form === undefined) return;
  received = true;
  // A host can hand over objects made in another window, which the checker reads as no plain object; a JSON copy makes the form this page's own.
  try { form = JSON.parse(JSON.stringify(form)); } catch { /* A form JSON cannot copy is checked as it came, and refused. */ }
  syncHost();
  view.metadata({host,source});
  if (!checkForm(form).ok) { view.showEmpty(true); return; }
  view.render(form,{onSubmit:deliver,host,source,sends:sends()});
}
function giveUp() { if (!received) view.showEmpty(); }
// The call ended without a form; ChatGPT's own output still has three seconds to bring one.
function noFormComing() { if (ending) return; ending = true; setTimeout(giveUp,3000); }
app.ontoolinput = params => accept(params?.arguments?.form,'tool-call');
app.ontoolresult = params => { accept(params?.structuredContent?.form,'tool-result'); noFormComing(); };
app.ontoolcancelled = noFormComing;
app.onhostcontextchanged = syncHost;
const connecting = app.connect().then(() => { connected = true; syncHost(); },() => {});
function directOutput() { accept(window.openai?.toolOutput?.form,'openai'); }
// The first available source wins; ChatGPT may supply its output at load or later.
directOutput();
window.addEventListener('openai:set_globals',directOutput);
const poll = setInterval(() => { directOutput(); if (received) clearInterval(poll); },100);
// A connected app may draw the page before the member allows the call, as Cowork does, so only a page no app answered gives up here.
setTimeout(() => { clearInterval(poll); if (!connected) giveUp(); },3000);
