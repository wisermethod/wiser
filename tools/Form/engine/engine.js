// Shared classic-script renderer, adapted from the working in-chat form test.
(() => {
const WORDS = Object.freeze({
  buttonSends: "Send my answers", buttonDrafts: "Add my answers to the chat", buttonAgain: "Send again",
  sent: "Sent to the chat.", drafted: "Your answers are in the message box. Press Send when you're ready.",
  notSent: "Not sent. Press the button again, or copy the answers below into the chat.",
  unconfirmed: "The chat didn't confirm it got your answers. If they aren't there, copy them below into the chat.",
  sentHere: "Sent. You can close this window.",
  alreadySent: "These answers were already sent.",
  closed: "This form has closed. Go back to the chat to answer there.",
  noFormTitle: "No form arrived", noFormBody: "This page didn't receive a form. Ask in the chat to show it again.",
  refusedTitle: "This form couldn't be shown", refusedBody: "Something in it was set up wrong. Ask in the chat to try again.",
  answersHeading: "Here are my answers:", none: "(none)", sliderValue: "Value:",
  next: "Next", back: "Back", progress: " · {n} of {m}",
  sampleDefault: "Aa", sampleSecond: "Abc 123",
  seeBoard:"See it full size", backToBoards:"Close this board", pickBoard:"Pick this one", boardModes:"Light or dark",
  tooManyBoards:"You picked {n} boards. Pick up to {pick} to go on.", tooManyLooks:"You picked {n} looks. Pick up to {pick} to go on.",
  pickOne:"one", pickTwo:"two", pickThree:"three", recommended:"Recommended",
  look:"Look {n}", pickAtLeastOne:"Pick at least one.", pickAtLeastTwo:"Pick at least two.", pickAtLeastThree:"Pick at least three.",
  whatNext:"What next", moreMuted:"More muted", moreBold:"More bold", boardStrength:"More muted or more bold",
  boardNot:"not {word}", light:"Light", dark:"Dark", licence:"Licence"
});
const boardLib=globalThis.WiserBoards;
const state = { form: null, host: "unknown", sends: false, submitted: false };
function textColour(fg,bg) {
  const luminance = hex => {
    let s = hex.slice(1); if (s.length === 3) s = [...s].map(c => c+c).join("");
    const c = [0,2,4].map(i => parseInt(s.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return c[0]*.2126+c[1]*.7152+c[2]*.0722;
  };
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05) >= 4.5 ? fg : b > .179 ? "#000" : "#fff";
}
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  for (const child of children) if (child) node.append(child);
  return node;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
function colours(list, fallback) {
  const out = (list || "").split(",", 64).map((s) => s.trim()).filter((s) => HEX.test(s)).slice(0, 8);
  return out.length ? out : fallback;
}

// A picture is a short description, drawn here in code: "palette:#hex,#hex,..." or "motif:name[:#fg,#bg]".
function picture(desc, sample) {
  const box = svg("svg", { viewBox: "0 0 120 80", role: "img", "aria-hidden": "true", class: "pic" });
  const [kind, name, cols] = String(desc || "").split(":");
  if (kind === "palette") {
    const c = colours(name, ["#f5f5f4", "#807870", "#1c1917"]);
    const w = 120 / c.length;
    c.forEach((hex, i) => box.append(svg("rect", { x: i * w, y: 0, width: w + 0.5, height: 80, fill: hex })));
    return box;
  }
  const [fg, bg] = colours(cols, ["#2b2b2b", "#f4f1ea"]);
  box.append(svg("rect", { x: 0, y: 0, width: 120, height: 80, fill: bg }));
  if (kind === "type") {
    // A declared face loads in the background; the generic after it shows until it arrives, or if it never does.
    const family = f => ["serif", "sans-serif", "monospace", "system-ui"].includes(f) ? f : `"${f}", sans-serif`;
    const faces = name.split("+");
    const text = svg("text", { x: 60, y: faces.length > 1 ? 38 : 53, "text-anchor": "middle", "font-size": 36,
      "font-family": family(faces[0]), fill: textColour(fg, bg), "data-family": faces[0], "data-size": 36 });
    text.textContent = sample ?? WORDS.sampleDefault;
    box.append(text);
    if (faces[1]) {
      const second = svg("text", { x: 60, y: 65, "text-anchor": "middle", "font-size": 18,
        "font-family": family(faces[1]), fill: textColour(fg, bg), "data-family": faces[1], "data-size": 18 });
      second.textContent = sample ?? WORDS.sampleSecond;
      box.append(second);
    }
    return box;
  }
  const stroke = { fill: "none", stroke: fg, "stroke-width": 3, "stroke-linecap": "round" };
  if (name === "dots") {
    for (let x = 12; x < 120; x += 20) for (let y = 12; y < 80; y += 20) box.append(svg("circle", { cx: x, cy: y, r: 4, fill: fg }));
  } else if (name === "grid") {
    for (let x = 0; x <= 120; x += 16) box.append(svg("line", { x1: x, y1: 0, x2: x, y2: 80, ...stroke, "stroke-width": 1.5 }));
    for (let y = 0; y <= 80; y += 16) box.append(svg("line", { x1: 0, y1: y, x2: 120, y2: y, ...stroke, "stroke-width": 1.5 }));
  } else if (name === "waves") {
    for (let y = 16; y < 80; y += 18) box.append(svg("path", { d: `M0 ${y} Q15 ${y - 10} 30 ${y} T60 ${y} T90 ${y} T120 ${y}`, ...stroke }));
  } else if (name === "arcs") {
    for (let r = 14; r < 90; r += 14) box.append(svg("circle", { cx: 0, cy: 80, r, ...stroke }));
  } else if (name === "stripes") {
    for (let x = -80; x < 120; x += 16) box.append(svg("line", { x1: x, y1: 80, x2: x + 80, y2: 0, ...stroke }));
  } else if (name === "rings") {
    for (const [cx, cy] of [[30, 28], [72, 50], [100, 22]]) for (const r of [6, 12]) box.append(svg("circle", { cx, cy, r, ...stroke, "stroke-width": 2 }));
  } else if (name === "triangles") {
    for (let x = 0; x < 120; x += 24) box.append(svg("path", { d: `M${x} 70 L${x + 12} 46 L${x + 24} 70 Z`, fill: fg }));
  } else {
    box.append(svg("path", { d: "M20 60 C 20 20, 60 10, 80 30 S 110 70, 70 70 S 20 80, 20 60 Z", fill: fg }));
  }
  return box;
}

// Measuring SVG that is not drawn, such as a paged form's hidden question, can throw in some browsers,
// so only drawn samples are fitted; a page fits its own when it is shown.
const drawn = node => node.getClientRects().length > 0;
// A sample wider than its card is set smaller until it fits, again whenever a face arrives.
function fitSamples() {
  for (const text of document.querySelectorAll("svg text[data-size]")) {
    if (!drawn(text)) continue;
    const size = Number(text.dataset.size);
    let fitted = size;
    text.setAttribute("font-size", fitted);
    for (let pass = 0, width = text.getComputedTextLength(); width > 108 && pass < 4; pass++, width = text.getComputedTextLength()) {
      fitted = fitted * 108 / width * 0.99;
      text.setAttribute("font-size", fitted);
    }
  }
  // Fit paired faces at one scale, so the second stays half the first, with room between them.
  for (const box of document.querySelectorAll("svg.pic")) {
    const texts = [...box.querySelectorAll("text[data-size]")];
    if (texts.length !== 2 || !texts.every(drawn)) continue;
    let scale = Math.min(...texts.map(t => Number(t.getAttribute("font-size")) / Number(t.dataset.size)));
    texts.forEach((t,i) => {
      const bounds = t.getBBox(), size = Number(t.getAttribute("font-size"));
      if (bounds.height) scale = Math.min(scale, (i === 0 ? 38 : 24) / bounds.height * size / Number(t.dataset.size));
    });
    texts.forEach((t,i) => {
      t.setAttribute("font-size", Number(t.dataset.size) * scale);
      const bounds = t.getBBox();
      t.setAttribute("y", Number(t.getAttribute("y")) + (i === 0 ? 25 : 62) - bounds.y - bounds.height / 2);
    });
  }
}
document.fonts.addEventListener("loadingdone", fitSamples);

function choice(o, type, id, index) {
  const input = el("input", { type, name: id, value: o.value, id: `${id}-${index}` });
  return el("label", { class: "choice", for: input.id }, input,
    el("span", {}, el("span", { text: o.label }), o.note ? el("small", { text: o.note }) : null));
}

// Whether the card passes the height the host says it can hold, where it says one.
const overCap=()=>state.maxHeight>0&&Math.ceil(document.getElementById("root").getBoundingClientRect().bottom+window.scrollY)>state.maxHeight;
// One mode at a time, primary first, for full views and whole boards that pass a host's cap.
function modeSwitch(art,initial=art?.firstElementChild?.dataset.mode||"light",onChange) {
  const show=mode=>{for(const part of art?.children??[])part.hidden=part.dataset.mode!==mode;buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));};
  const buttons=["light","dark"].map(mode=>{const b=el("button",{type:"button",class:"board-mode-switch","data-mode":mode,"aria-pressed":"false",text:WORDS[mode]});b.addEventListener("click",()=>{show(mode);onChange?.(mode);});return b;});
  show(initial);
  return el("div",{class:"board-mode-switches",role:"group","aria-label":WORDS.boardModes},...buttons);
}

function boardQuestion(fieldset,q,id) {
  const look=q.view==="look",single=!look&&q.pick===1&&q.options.length===1;
  const model=boardLib.resolveBoards(state.form.brand,q.options,state.form.boardDefaults,q.view??"board");
  globalThis.WiserBoardView.loadFonts(model,boardLib.FONT_HOSTS);
  const grid=el("div",{class:`boards-tiles${look?' looks-tiles':''}`});
  const picks=new Map();
  function sync(){
    const count=[...picks.values()].filter(n=>n.checked).length;
    fieldset.dataset.picks=count;
    fieldset.dispatchEvent(new Event("boardpicks",{bubbles:true}));
    return count;
  }
  function pick(input,wanted){
    if(input.disabled||fieldset.disabled)return;
    input.checked=wanted;
    sync();
  }
  let pageMode=q.controls?.mode;
  if(pageMode)fieldset.dataset.mode=pageMode;
  const rows=q.options.map((o,i)=>({option:o,steps:model.steps?.[i]??[{value:o.value,boards:{light:model.boards[i],dark:model.boards[i]}}],index:o.steps?.findIndex(s=>s.value===o.value)??0}));
  // resolveBoards has merged each optional step overlay onto its option depth.
  const showing=row=>row.steps[row.index].boards[pageMode??row.option.board.primaryMode];
  // An own-value step may omit its palette and take the option's board palette whole.
  const position=(row,index)=>['muted','balanced','bold'].indexOf((row.option.steps?.[index]?.palette??row.option.board.palette)?.id?.match(/-(muted|balanced|bold)$/)?.[1]);
  const nextStep=(row,delta)=>{
    const next=row.index+delta;
    return next>=0&&next<row.steps.length&&position(row,next)===position(row,row.index)+delta?next:row.index;
  };
  let returnFocus,activeInput,activeRow,viewerArt;
  const strengthButtons=[];
  function syncStrength(){strengthButtons.forEach((b,i)=>b.disabled=!rows.some(row=>nextStep(row,i?1:-1)!==row.index));}
  function redrawViewer(){
    if(!activeRow||!viewerArt)return;
    const oldMode=[...viewerArt.children].find(n=>!n.hidden)?.dataset.mode;
    const art=globalThis.WiserBoardView.draw(model,showing(activeRow),{logo:state.form.brand.logo,...(pageMode?{mode:pageMode}:{})});
    viewerArt.replaceWith(art);viewerArt=art;
    scroll.querySelector(".locked-name").textContent=showing(activeRow).name;
    if(!pageMode)viewerBar.querySelector('.board-mode-switches').replaceWith(modeSwitch(art,oldMode));
  }
  function redraw(){
    for(const row of rows){
      const b=showing(row);
      if(row.input)row.input.value=row.steps[row.index].value;
      if(row.caption)row.caption.textContent=b.name;
      if(row.thumbnail){row.thumbnail.setAttribute("aria-label",`${WORDS.seeBoard}: ${b.name}`);row.input.setAttribute("aria-label",`${row.badge?WORDS.recommended+": ":""}${b.name}`);}
      if(row.preview){
        if(row.badge)row.recommendation.prepend(row.badge);
        const art=look?globalThis.WiserBoardView.look(model,b,{logo:state.form.brand.logo}):globalThis.WiserBoardView.draw(model,b,{compact:!single,logo:state.form.brand.logo,...(pageMode?{mode:pageMode}:{})});
        if(row.thumbnail)art.setAttribute("aria-hidden","true");
        const capSwitch=row.preview.parentElement===fieldset&&row.preview.previousElementSibling?.classList.contains("board-mode-switches")?row.preview.previousElementSibling:null;
        const capMode=capSwitch?.querySelector('[aria-pressed="true"]')?.dataset.mode;
        row.preview.replaceWith(art);row.preview=art;
        if(capSwitch)capSwitch.replaceWith(modeSwitch(art,capMode));
      }
    }
    redrawViewer();syncStrength();globalThis.WiserBoardView.fitLooks();
  }
  if(q.controls){
    const bar=el("div",{class:"board-controls"});
    if(pageMode)bar.append(modeSwitch(null,pageMode,mode=>{pageMode=mode;fieldset.dataset.mode=mode;redraw();}));
    if(q.controls.strength){
      for(const [i,word]of ['moreMuted','moreBold'].entries()){
        const button=el("button",{type:"button",text:WORDS[word]});
        button.addEventListener("click",()=>{rows.forEach(row=>row.index=nextStep(row,i?1:-1));redraw();});strengthButtons.push(button);
      }
      bar.append(el("div",{class:"board-strength",role:"group","aria-label":WORDS.boardStrength},...strengthButtons));
    }
    fieldset.append(bar);syncStrength();
  }
  let viewerInputs=[];
  const syncViewer=()=>viewerInputs.forEach(n=>n.checked=activeInput.checked);
  // The whole board always replaces every tile, at the start of the grid.
  const viewer=el("section",{class:"board-viewer",hidden:true});
  const back=el("button",{type:"button",text:WORDS.backToBoards});
  const backBottom=el("button",{type:"button",text:WORDS.backToBoards});
  const viewerBar=el("div",{class:"board-viewer-bar"},back);
  const viewerEnd=el("div",{class:"board-viewer-bar board-viewer-end"},backBottom);
  const scroll=el("div",{class:"board-viewer-scroll"});
  let cancelScroll=()=>{};
  function bringIntoView(node,block){
    cancelScroll();
    const height=document.documentElement.clientHeight;
    const cancel=()=>{window.removeEventListener("resize",repeat);clearTimeout(timer);cancelScroll=()=>{};};
    const repeat=()=>{
      if(document.documentElement.clientHeight===height)return;
      cancel();
      if(node.isConnected)node.scrollIntoView({block});
    };
    // The host applies a size report later. Repeat once against that new viewport.
    window.addEventListener("resize",repeat);
    const timer=setTimeout(cancel,1500);cancelScroll=cancel;
    node.scrollIntoView({block});
  }
  const close=(restore=true)=>{
    cancelScroll();
    if(viewer.hidden)return;
    for(const tile of grid.querySelectorAll(":scope>.board-option"))tile.hidden=false;
    viewer.hidden=true;viewer.remove();returnFocus?.setAttribute("aria-expanded","false");
    scroll.replaceChildren();activeInput=undefined;activeRow=undefined;viewerArt=undefined;viewerInputs=[];
    globalThis.WiserBoardView.fitLooks();
    if(restore){returnFocus.focus({preventScroll:true});bringIntoView(returnFocus.closest(".board-option"),"nearest");}
  };
  back.addEventListener("click",()=>close());backBottom.addEventListener("click",()=>close());
  viewer.append(viewerBar,scroll,viewerEnd);
  for(const [i,o]of q.options.entries()){
    const row=rows[i],b=showing(row),label=b.name;
    const note=Object.hasOwn(o,"note")?o.note:look?"":state.form.brand.words.map(w=>`${w.word}, not ${w.not}`).join("; ");
    if(!look&&(q.pick===0||single)){
      if(single){const input=el("input",{type:"checkbox",name:id,value:o.value,hidden:true});input.checked=true;fieldset.append(input);picks.set(o.value,input);row.input=input;}
      row.preview=globalThis.WiserBoardView.draw(model,b,{logo:state.form.brand.logo,...(pageMode?{mode:pageMode}:{})});
      row.caption=el("h2",{class:"locked-name",text:label});
      fieldset.append(row.caption,row.preview);
      continue;
    }
    if(look&&q.pick===0){grid.append(el("div",{class:"tile looks-tile"},globalThis.WiserBoardView.look(model,b,{logo:state.form.brand.logo}),el("span",{class:"tile-label",text:label})));continue;}
    const input=el("input",{type:"checkbox",class:"tile-input",id:`${id}-${i}`,name:id,value:o.value,"aria-describedby":note?`${id}-${i}-note`:undefined});
    if(q.pick===1&&q.options.length===1)input.checked=true;
    picks.set(o.value,input);row.input=input;
    input.addEventListener("change",()=>{pick(input,input.checked);if(activeInput===input)syncViewer();});
    input.addEventListener("keydown",event=>{if(event.key==='Enter'){event.preventDefault();if(!event.repeat){pick(input,!input.checked);if(activeInput===input)syncViewer();}}});
    const caption=el("span",{class:"tile-label"},el("span",{text:label}),el("span",{class:"mark check","aria-hidden":true}),note?el("small",{id:`${id}-${i}-note`,text:note}):null,
      !look&&o.recommendation?el("small",{class:"board-recommendation"},el("b",{class:"thumbnail-badge",text:WORDS.recommended}),el("span",{class:"visually-hidden",text:WORDS.recommended}),el("span",{class:"recommendation-reason",text:o.recommendation})):null);
    row.caption=caption.firstElementChild;
    row.recommendation=caption.querySelector('.board-recommendation');row.badge=row.recommendation?.querySelector('b');
    const preview=look?globalThis.WiserBoardView.look(model,b,{logo:state.form.brand.logo}):globalThis.WiserBoardView.draw(model,b,{compact:true,logo:state.form.brand.logo,...(pageMode?{mode:pageMode}:{})});
    if(!look)preview.setAttribute("aria-hidden","true");
    row.preview=preview;
    if(look){grid.append(el("label",{class:"tile boards-tile looks-tile",for:input.id},input,preview,caption));continue;}
    input.setAttribute("aria-label",`${o.recommendation?WORDS.recommended+": ":""}${label}`);
    const full=el("button",{class:"board-thumbnail",type:"button","aria-label":`${WORDS.seeBoard}: ${label}`,"aria-expanded":"false"},preview);
    row.thumbnail=full;
    caption.append(input);
    const tile=el("div",{class:"tile boards-tile"},full,caption);
    full.addEventListener("click",()=>{
      if(!viewer.hidden&&returnFocus===full){close();return;}
      close(false);returnFocus=full;activeInput=input;activeRow=row;
      // Neither mirror carries a name or value; only named tile inputs supply answers.
      const mirrors=[viewerBar,viewerEnd].map(()=>{
        const mirror=el("input",{type:"checkbox","aria-label":WORDS.pickBoard});
        mirror.disabled=input.disabled||fieldset.disabled;
        mirror.addEventListener("change",()=>{pick(input,mirror.checked);syncViewer();});
        viewerInputs.push(mirror);
        return el("label",{class:"choice"},mirror,el("span",{text:WORDS.pickBoard}));
      });
      syncViewer();
      const art=globalThis.WiserBoardView.draw(model,showing(row),{logo:state.form.brand.logo,...(pageMode?{mode:pageMode}:{})});viewerArt=art;
      viewerBar.replaceChildren(back,...(pageMode?[]:[modeSwitch(art)]),mirrors[0]);
      viewerEnd.replaceChildren(backBottom,mirrors[1]);
      scroll.replaceChildren(el("h2",{class:"locked-name",text:showing(row).name}),art);
      for(const tile of grid.querySelectorAll(":scope>.board-option"))tile.hidden=true;
      grid.prepend(viewer);viewer.hidden=false;full.setAttribute("aria-expanded","true");
      back.focus({preventScroll:true});
      bringIntoView(viewerBar,"start");
    });
    grid.append(el("div",{class:"board-option"},tile));
  }
  if(look||q.pick!==0&&!single)fieldset.append(grid);
  if(q.min)fieldset.append(el("p",{class:"board-minimum help",role:"status",text:WORDS[['','pickAtLeastOne','pickAtLeastTwo','pickAtLeastThree'][q.min]]}));
  fieldset.dataset.picks=[...picks.values()].filter(n=>n.checked).length;
}

function questionBlock(q, index) {
  const id = `q-${index}`;
  const fieldset = el("fieldset", { class: `q q-${q.type}`, "data-id": q.id, "data-type": q.type });
  fieldset.append(el("legend", { id: `${id}-legend`, text: q.label }));
  if (q.help) fieldset.append(el("p", { class: "help", text: q.help }));
  const opts = Array.isArray(q.options) ? q.options : [];
  if(q.type === "boards") {
    if(q.pick===0||(q.view!=="look"&&q.pick===1&&q.options.length===1))fieldset.querySelector("legend").hidden=true;
    boardQuestion(fieldset,q,id);
  } else if (q.type === "radio" || q.type === "checkbox") {
    const list = el("div", { class: "choices" });
    opts.forEach((o, i) => list.append(choice(o, q.type, id, i)));
    fieldset.append(list);
  } else if (q.type === "image-radio" || q.type === "image-checkbox") {
    const multi = q.type === "image-checkbox";
    const grid = el("div", { class: "tiles", "data-count": opts.filter(o => o.picture).length });
    const words = el("div", { class: "choices" });
    opts.forEach((o, i) => {
      if (!o.picture) { words.append(choice(o, multi ? "checkbox" : "radio", id, i)); return; }
      const input = el("input", { type: multi ? "checkbox" : "radio", name: id, value: o.value, id: `${id}-${i}`, class: "tile-input" });
      const mark = el("span", { class: multi ? "mark check" : "mark dot", "aria-hidden": "true" });
      const caption = el("span", { class: "tile-label" }, el("span", { text: o.label }), mark, o.note ? el("small", { text: o.note }) : null);
      grid.append(el("label", { class: "tile", for: `${id}-${i}` }, input, picture(o.picture, o.sample), caption));
    });
    fieldset.append(grid);
    if (words.children.length) fieldset.append(words);
  } else if (q.type === "slider") {
    const min = Number.isFinite(q.min) ? q.min : 0;
    const max = Number.isFinite(q.max) ? q.max : 10;
    const step = q.step ?? 1;
    // The step nearest the middle, a tie going up, counted in whole steps so rounding cannot leave it off a step.
    const value = q.value ?? min + Math.round(Math.round((max - min) / step) / 2) * step;
    const out = el("output", { for: id, text: String(value) });
    const input = el("input", { type: "range", id, min, max, step, value, "aria-labelledby": `${id}-legend` });
    out.textContent = input.value;
    input.addEventListener("input", () => { out.textContent = input.value; });
    fieldset.append(
      el("div", { class: "slider" }, el("span", { class: "end", text: q.minLabel || String(min) }), input, el("span", { class: "end", text: q.maxLabel || String(max) })),
      el("p", { class: "help" }, document.createTextNode(`${WORDS.sliderValue} `), out),
    );
  } else {
    const input = el("textarea", { id, rows: 2, "aria-labelledby": `${id}-legend`, placeholder: q.placeholder || "" });
    input.addEventListener("input", (event) => {
      if (event.isComposing || [...input.value].length <= 1000) return;
      const caret = input.selectionStart;
      input.value = [...input.value].slice(0, 1000).join("");
      input.setSelectionRange(Math.min(caret, input.value.length), Math.min(caret, input.value.length));
    });
    fieldset.append(input);
  }
  return fieldset;
}

function readAnswers() {
  const answers = [];
  for (const [i, q] of state.form.questions.entries()) {
    const box = document.querySelectorAll("#form fieldset")[i];
    const opts = Array.isArray(q.options) ? q.options : [];
    const label = (v) => {const i=opts.findIndex(o=>o.value===v||q.type==="boards"&&o.steps?.some(s=>s.value===v));return (q.type==="boards"?opts[i]?.steps?.find(s=>s.value===v)?.label:undefined)??opts[i]?.label??(q.type==="boards"&&q.view==="look"?WORDS.look.replace("{n}",i+1):v);};
    let value;
    if (q.type === "slider") value = Number(box.querySelector("input[type=range]").value);
    else if (q.type === "text") value = [...box.querySelector("textarea").value].slice(0, 1000).join("").trim();
    else {
      const checked = new Set([...box.querySelectorAll("input[name]:checked")].map(n => n.value));
      // Drawing puts words after pictures; answers keep the format's original option order.
      const picked = q.type==="boards"?[...box.querySelectorAll("input[name]:checked")].map(n=>n.value):opts.filter(o => checked.has(o.value)).map(o => o.value);
      value = q.type === "radio" || q.type === "image-radio" ? (picked[0] ?? null) : picked;
    }
    const shown = Array.isArray(value) ? value.map(label).join(", ") || WORDS.none : value === null || value === "" ? WORDS.none : q.type === "slider" || q.type === "text" ? String(value) : label(value);
    answers.push({ id: q.id, question: q.short || q.label, type: q.type, value, shown, index: i });
  }
  return answers;
}

function setStatus(lines, kind = "") {
  const box = document.getElementById("status");
  box.className = `status ${kind}`;
  box.textContent = lines.join("\n");
}


function metadata({host,source,delivery} = {}) {
  const root = document.getElementById("root"), status = document.getElementById("status");
  for (const node of [root,status]) if (node) {
    if (host !== undefined) node.dataset.host = host;
    if (source !== undefined) node.dataset.source = source;
    if (delivery !== undefined) node.dataset.delivery = delivery;
  }
}
function setHost({host,sends,maxHeight}) {
  state.sends = sends; state.host = host; state.maxHeight = maxHeight > 0 ? maxHeight : undefined;
  metadata({host});
  const button = document.getElementById("submit");
  if (button && !state.submitted) button.textContent = sends ? WORDS.buttonSends : WORDS.buttonDrafts;
}
function setTheme(theme) {
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}
function showEmpty(refused = false) {
  const root = document.getElementById("root"); root.textContent = "";
  root.append(el("h1",{text: refused ? WORDS.refusedTitle : WORDS.noFormTitle}),
    el("p",{class:"intro",text: refused ? WORDS.refusedBody : WORDS.noFormBody}));
}
function render(form,{onSubmit,host = "unknown",source = "",sends = false} = {}) {
  state.form = form; state.host = host; state.sends = sends; state.submitted = false;state.sending=false;
  for (const font of form.fonts || []) {
    try {
      const face = new FontFace(font.family, `url(${JSON.stringify(new URL(font.src).href)})`);
      document.fonts.add(face);
      face.load().catch(() => { /* The sample keeps its generic face. */ });
    } catch { /* A face this browser refuses leaves its sample in the generic face. */ }
  }
  const root = document.getElementById("root"); root.textContent = "";
  const hasBoards=form.questions.some(q=>q.type==="boards"), onlyDisplay=boardLib.displayOnly(form);
  root.classList.toggle("board-card",hasBoards);
  if(hasBoards){
    if(!document.getElementById("boards-style")){const style=el("style",{id:"boards-style",text:boardLib.BOARD_CSS});document.head.append(style);}
  }
  const gridView=el("div",{id:"board-grid-view"});
  const destination=hasBoards?gridView:root;
  // Board rounds and paged forms both carry their title as a quiet progress line.
  const heading = el("h1",{text:form.title,...(form.paged||hasBoards ? {class:"progress"} : {}),...(form.paged?{"aria-live":"polite","aria-atomic":"true"}:{})});
  destination.append(heading);
  const intro = form.intro ? el("p",{class:"intro",text:form.intro}) : null;
  if (intro) destination.append(intro);
  const f = el("form",{id:"form"});
  const questions = form.questions.map(questionBlock);
  questions.forEach(q => f.append(q));
  const actionButtons=(form.actions||[]).map(a=>el("button",{type:"submit","data-action":a.value},el("span",{text:a.label}),el("small",{text:a.note||""})));
  const actionRow=el("div",{class:"board-actions","aria-label":WORDS.whatNext},...actionButtons);
  function pickedCount(){return readAnswers().filter(a=>a.type==="boards").reduce((n,a)=>n+a.value.length,0);}
  const boardQuestion=form.questions.find(q=>q.type==="boards");
  const overLimit=()=>boardQuestion&&pickedCount()>boardQuestion.pick;
  const canSend=()=>!boardQuestion||!overLimit()&&pickedCount()>=boardLib.minimumPicks(boardQuestion);
  function syncActions(){
    const count=pickedCount();
    const over=overLimit(),warning=over?WORDS[boardQuestion.view==="look"?"tooManyLooks":"tooManyBoards"].replace("{n}",count).replace("{pick}",WORDS[['','pickOne','pickTwo','pickThree'][boardQuestion.pick]]):"";
    actionButtons.forEach((button,i)=>{
      const a=form.actions[i];button.hidden=!boardLib.actionAllowed(a.needs,count,boardQuestion?.min);button.disabled=state.sending||over&&!button.hidden;
      button.classList.toggle("over-limit",over&&!button.hidden);
      const note=over&&!button.hidden?warning:a.notes?.[count===0?"none":count===1?"one":"several"]??a.note??"";
      button.querySelector("small").textContent=note;button.querySelector("small").hidden=!note;
    });
    if(!form.actions){
      button.disabled=state.sending||!canSend();button.classList.toggle("over-limit",Boolean(over));
    }
    const warningOnButton=form.actions&&!actionRow.hidden&&actionButtons.some(button=>!button.hidden);
    // Keep the action live region present before its first warning, with only one visible copy.
    sendLimit.classList.toggle("visually-hidden",Boolean(form.actions)&&(!over||warningOnButton||actionRow.hidden));
    sendLimit.hidden=form.actions?false:!over||button.hidden;
    if(sendLimit.textContent!==warning)sendLimit.textContent=warning;
    const oneAllowed=!actionRow.hidden&&form.actions?.some(a=>a.needs==="one"&&boardLib.actionAllowed(a.needs,count,boardQuestion?.min)&&!over);
    const minimum=f.querySelector('.board-minimum');if(minimum)minimum.hidden=count>=boardQuestion.min||oneAllowed;
  }
  const button = el("button",{id:"submit",type:"submit",text: state.sends ? WORDS.buttonSends : WORDS.buttonDrafts,...(hasBoards?{"aria-describedby":"send-limit"}:{})});
  const sendLimit=el("small",{id:"send-limit",class:"send-limit help",hidden:!form.actions,role:"status"});
  let page = 0, advanceTimer;
  const back = el("button",{id:"back",type:"button",text:WORDS.back});
  const next = el("button",{id:"next",type:"button",text:WORDS.next});
  function move(index, {focus = true} = {}) {
    clearTimeout(advanceTimer);
    page = index;
    questions.forEach((q,i) => { q.hidden = i !== page; });
    heading.textContent = form.title + WORDS.progress.replace("{n}",page + 1).replace("{m}",questions.length);
    if (intro) intro.hidden = page !== 0;
    back.hidden = page === 0;
    next.hidden = page === questions.length - 1;
    button.hidden = !next.hidden||Boolean(form.actions)||onlyDisplay;
    actionRow.hidden=!next.hidden;
    if(hasBoards)syncActions();
    fitSamples();
    if(hasBoards)globalThis.WiserBoardView.fitLooks();
    // Focus follows the member from one question to the next; on opening, nothing looks picked.
    if (focus) questions[page].querySelector("input,textarea,select,button")?.focus({preventScroll:true});
  }
  function advance(input,index) {
    clearTimeout(advanceTimer);
    if (index === questions.length - 1) return;
    advanceTimer = setTimeout(() => {
      if (page === index && input.isConnected && !input.disabled && !input.closest("fieldset").disabled) move(index + 1);
    },250);
  }
  if (form.paged) {
    f.append(el("div",{class:"page-actions"},back,next,button,...(hasBoards&&!form.actions?[sendLimit]:[])));
    back.addEventListener("click",() => move(page - 1));
    next.addEventListener("click",() => move(page + 1));
    questions.forEach((q,index) => {
      let arrow = false;
      q.addEventListener("keydown",event => {
        arrow = event.key.startsWith("Arrow");
        if (arrow) clearTimeout(advanceTimer);
      });
      q.addEventListener("keyup",() => { arrow = false; });
      q.addEventListener("pointerdown",() => { arrow = false; });
      for (const input of q.querySelectorAll('input[type="radio"]')) {
        // A click includes a pointer tap, label activation and Space's native click.
        // Native radio arrow changes also emit clicks, so handle those keys separately.
        input.addEventListener("keydown",event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (event.repeat) return;
            input.checked = true;
            advance(input,index);
          }
        });
        input.addEventListener("click",() => { if (!arrow) advance(input,index); });
      }
    });
  } else if(!form.actions&&!onlyDisplay)f.append(button,...(hasBoards?[sendLimit]:[]));
  if(form.actions)f.append(actionRow,...(hasBoards?[sendLimit]:[]));
  const handleSubmit=async event => {
    event.preventDefault();
    if(onlyDisplay||state.sending||overLimit())return;
    const action=form.actions?.find(a=>a.value===event.submitter?.dataset.action);
    if(form.actions?(!action||!boardLib.actionAllowed(action.needs,pickedCount(),boardQuestion?.min)):button.disabled||!canSend())return;
    state.sending=true;actionButtons.forEach(b=>b.disabled=true);
    // Implicit submission from an earlier question must never send a partial form.
    if (form.paged && page !== questions.length - 1) {state.sending=false;return;}
    clearTimeout(advanceTimer);
    button.disabled = true;
    if (form.paged) { back.disabled = true; next.disabled = true; }
    const answers = readAnswers();
    // One line per question: a line break typed into an answer becomes a space here, and stays in the data.
    const oneLine = text => String(text).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ");
    const mode=boardQuestion?.controls?.mode?f.querySelector('fieldset[data-type="boards"]').dataset.mode:undefined;
    const summary = [WORDS.answersHeading,...(mode?[`- ${WORDS.boardModes}: ${WORDS[mode]}`]:[]),...answers.map(a => `- ${oneLine(a.question)}: ${oneLine(a.shown)}`),...(action?[`- ${WORDS.whatNext}: ${action.label}`]:[])].join("\n");
    const payload = { form: form.title, ...(form.id === undefined ? {} : {id:form.id}), answers:Object.fromEntries(answers.map(a => [a.id,a.value])),...(hasBoards?{shown:answers.map(({id,question,shown})=>({id,question,shown}))}:{}),...(mode?{mode}:{}),...(action?{action:action.value}:{}) };
    let sent = false, delivery = "failed", status, disabled = false;
    // A transport can supply its final status and lock the controls; chat keeps its retry behavior.
    try { const result = await onSubmit({payload,summary}); ({sent,delivery,status,disabled = false} = result); } catch { /* Keep a copy for retry. */ }
    setStatus([status ?? (!sent ? WORDS.notSent : state.sends ? WORDS.sent : WORDS.drafted)], sent ? "ok" : "bad");
    metadata({delivery});
    document.getElementById("copy").textContent = sent && !form.paged ? "" : summary;
    state.submitted = true; state.sending=false;button.disabled = false;syncActions();button.textContent = WORDS.buttonAgain;
    if (form.paged) { back.disabled = false; next.disabled = false; }
    if (disabled) for (const control of f.querySelectorAll("input,textarea,select,button,fieldset")) control.disabled = true;
  };
  // A host may frame the card without allow-forms, which blocks a native submission before its submit event fires,
  // so a send button's click runs the handler itself; cancelling that click stops the native submission, so it runs once.
  // Enter on a choice reaches here too, as the click the browser fires on the first send button.
  for (const b of [button,...actionButtons]) b.addEventListener("click",event => { event.preventDefault(); handleSubmit({preventDefault(){},submitter:b}); });
  f.addEventListener("submit",handleSubmit);
  destination.append(f,el("p",{id:"status",class:"status",role:"status","aria-live":"polite"}),el("pre",{id:"copy",class:"copy"}));
  if(hasBoards)root.prepend(gridView);
  f.addEventListener("boardpicks",syncActions);
  if(hasBoards)syncActions();
  if (form.paged) move(0,{focus:false});
  fitSamples();
  if(hasBoards)globalThis.WiserBoardView.fitLooks();
  if(hasBoards&&overCap())for(const art of root.querySelectorAll("fieldset>.board-art"))if(!boardQuestion.controls?.mode)art.before(modeSwitch(art));
  metadata({host:state.host,source,delivery:"idle"});
}
globalThis.WiserForm = Object.freeze({WORDS,render,readAnswers,setStatus,setHost,setTheme,showEmpty,metadata});
})();
