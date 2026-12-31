const $=q=>document.querySelector(q);
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
function choices(id,run){
 const nodes=[...$(id).querySelectorAll("button")];
 nodes.forEach((btn,i)=>btn.onclick=()=>{
   nodes.forEach(b=>b.setAttribute("aria-pressed",b===btn));
   run(btn.dataset,i);
 });
 nodes[0].click();
}
function render(){
 const target=$(".mountain"),s=getComputedStyle(target),mode=$(".stage").dataset.view;
 const px=v=>Math.round(v)+"px";
 const groups={
 type:["Typography",["Family",s.fontFamily.split(",")[0].replaceAll('"',"")],["Size",px(parseFloat(s.fontSize))],["Weight",s.fontWeight],["Line height",px(parseFloat(s.lineHeight))]],
 color:["Color palette",["Title","#FFFFFF"],["Outline","#AE91FF"],["Label","#6339F7"],["Cursor","#6538FF"]],
 grid:["Layout",["Display",s.display],["Width",px(target.offsetWidth)],["Height",px(target.offsetHeight)],["Left inset",px($(".specimen").offsetLeft)]]};
 const [title,...rows]=groups[mode];
 $(".gridlines").textContent=px(target.offsetWidth);
 if(mode==="color"){
 const colors=[s.color,getComputedStyle($(".bounds")).borderTopColor,getComputedStyle($(".bounds b")).backgroundColor,getComputedStyle($(".cursor path")).fill];
 colors.forEach((c,i)=>{const m=c.match(/\d+/g);if(m)rows[i][1]="#"+m.slice(0,3).map(v=>Number(v).toString(16).padStart(2,"0")).join("").toUpperCase()});
 }
 $(".panel").innerHTML="<strong>"+icon(mode)+title+"</strong>"+rows.map(([k,v])=>"<div>"+k+"<b>"+(mode==="color"?'<i class="swatch" style="background:'+v+'"></i>':"")+v+"</b></div>").join("");
}
const questions={type:"What font is<br>“Dolomites” set in?",color:"What color is<br>that outline?",grid:"How wide is<br>that heading?"};
choices("#modes",({mode})=>{$("h1").innerHTML=questions[mode];$(".stage").dataset.view=mode;render()});
new ResizeObserver(render).observe($(".mountain"));
document.fonts.ready.then(render);
const film=$("#how video"),modal=$("dialog"),walk=$("dialog video");
$(".watch").onclick=()=>{film.pause();modal.showModal();walk.currentTime=0;walk.play().catch(()=>{})};
$("#close").onclick=()=>modal.close();
modal.onclose=()=>walk.pause();
modal.onclick=e=>{if(e.target===modal)modal.close()};
let initialized=false;
choices("#clips",({clip})=>{
 film.pause();film.poster="media/"+clip+".jpg";film.src="media/"+clip+".mp4";
 film.setAttribute("aria-label",clip==="pick"?"Inspecting a heading in the WebBuddy picker":"Changing type and playing the title animation");
 $("#explain").textContent=clip==="pick"?"Shift-click to include a screenshot. This recording simulates the save step.":"Switch from serif text to individual SVG letters, then replay the rise animation. The title changes position and opacity.";
 if(initialized)film.play().catch(()=>{}); initialized=true;
});
const tools=[
 ["Inspect a component","inspect_page","Inspect the tagline at 1440px and 390px. How does the font size change?","WebBuddy opens a fresh Chrome session at each width. Your agent receives visible crops and a list of changed styles."],
 ["Extract design DNA","design_dna","Which assets and text styles appear in the main section?","WebBuddy counts values from up to 1,500 elements. It groups recurring styles and reports CSS variables separately."],
 ["Trace motion","motion_trace","Capture five frames of the title over 1.5 seconds. How does it fade in?","Each viewport image comes with timing and scroll position. Short tracks show changes in position, opacity and animation progress."],
 ["Compare pages","compare_pages","Compare the #motion and #replay buttons. How many pixels differ?","WebBuddy aligns the two visible crops, marks changed pixels in pink and reports which CSS values differ."],
 ["Read a selection","get_selection","Explain the typography and animation of my last WebBuddy pick.","The browser extension saves the latest selection locally. Your agent can read the measured styles and optional screenshot even on a local development site."]
];
$("#choices").innerHTML=tools.map(([title],i)=>'<button>'+title+icon("arrow")+'</button>').join("");
const examples=[
 ["Tagline · 1440px → 390px","Font size   32px → 24px"],
 ["Main section · 1440px","12 SVGs · Inter 300 · 40px line height"],
 ["5 frames · 1.5 seconds","Opacity   0.675 ▁▂▄▆█ 0.862"],
 ["Play control vs. Replay","400 of 2,754 pixels changed · 14.524%"],
 ["Manual selection","Pick a heading to get styles and motion. Shift-click for a crop."]
];
choices("#choices",(_,i)=>{
 const [,name,prompt,info]=tools[i];
 $(".sample").innerHTML='<code>'+name+'</code><h3 id="prompt">'+prompt+'</h3><p>'+info+'</p><div class="example">'+(i===4?"Picker":"Demo result")+" / "+examples[i][0]+"<br>"+examples[i][1]+'</div><button data-copy="prompt">'+icon("copy")+" Copy prompt</button>";
});
const slider=$(".reveal input");
slider.oninput=()=>$(".reveal").style.setProperty("--x",slider.value+"%");
$("#difference").onclick=e=>{
 let show=!slider.disabled;
 slider.disabled=show;slider.hidden=show;$("#line").hidden=show;$("#after").hidden=show;
 const img=$(".reveal img");
 img.src="media/"+(show?"difference":"serif")+".png";
 img.alt=show?"Changed pixels highlighted in pink":"Autumn Winter in serif lettering";
 e.currentTarget.textContent=show?"Return to slider":"Highlight changed pixels";
};
const repo="dfwJANI21/WebBuddy-MCP";
const commandBase="npm.cmd exec --yes --package=https://codeload.github.com/"+repo+"/tar.gz/refs/heads/main -- webbuddy ";
const names={codex:"Codex",cursor:"Cursor",claude:"Claude Code"};
let client="codex",method="agent";
function snippet(parent,id,value,label){
 const block=document.createElement("div");
 block.className="command";
 block.innerHTML='<code></code><button>'+icon("copy")+'</button>';
 const code=block.querySelector("code"), button=block.querySelector("button");
 code.id=id;code.textContent=value;
 button.dataset.copy=id;button.setAttribute("aria-label","Copy "+label);button.title="Copy "+label;
 parent.append(block);
}
function instructions(){
 const plugin=method==="plugin", cli=method==="cli", name=names[client];
 const command=verb=>commandBase+verb+" "+client;
 const commands=$("#commands"),manage=$("#maintenance"),check=$("#check-command");
 for(const node of [commands,manage,check])node.replaceChildren();
 const requirement=client==="cursor"?"This adds WebBuddy to your global Cursor MCP settings and keeps other servers.":"Install the "+name+" CLI first.";
 $("#setup-note").textContent=plugin?"Run these two commands separately in Claude Code. Use the plugin instead of a second CLI registration.":(cli?"Run in PowerShell. ":"Paste this request into "+name+". ")+requirement;
 if(plugin){
  snippet(commands,"cmd","/plugin marketplace add "+repo,"marketplace command");
  snippet(commands,"plug","/plugin install webbuddy@webbuddy-tools","plugin command");
  manage.textContent="Manage updates and uninstall WebBuddy from the /plugin menu. The first launch installs locked dependencies in Claude’s plugin cache.";
 }else{
  snippet(commands,"cmd",cli?command("install"):"Set up WebBuddy MCP and its skill for "+name+" on Windows. Check Node.js 22+, Chrome and existing registrations first. If WebBuddy is already configured, leave it unchanged. Otherwise run this command in PowerShell and report the result.\n\n"+command("install"),cli?"installation command":"setup prompt");
  manage.textContent="Run in PowerShell for CLI-managed installations. Update keeps a backup. Uninstall disconnects WebBuddy and retains the previous files locally.";
  for(const verb of ["update","uninstall"])snippet(manage,verb,command(verb),"the "+verb+" command");
 }
 $("#restart").textContent=plugin?"Restart Claude Code and open the MCP menu in chat.":client==="cursor"?"Restart Cursor. In Settings → Tools & MCP, enable WebBuddy. Run this check in PowerShell.":"Restart "+name+" and run this check in PowerShell.";
 snippet(check,"diagnose",plugin?"/mcp":command("doctor"),"verification command");
 $("#check-result").textContent=plugin?"Look for WebBuddy and its five tools. The first launch needs network access for dependencies.":"Check that registered, skill and managedServer are true. This checks the configuration. The next step tests the browser.";
 $("#picker-tip").hidden=plugin;
}
choices("#methods",({method:value})=>{method=value;instructions()});
choices("#clients",({client:value})=>{
 client=value;
 const plugin=$('[data-method="plugin"]');
 plugin.hidden=client!=="claude";
 if(plugin.hidden&&method==="plugin")$('[data-method="cli"]').click();
 else instructions();
});
snippet($("#first-prompt"),"first","Use WebBuddy inspect_page on https://impeccable.style/ with selector #downloads-title at 1280px. Show the computed font family, size, line height and screenshot.","first prompt");
for(const btn of document.querySelectorAll("[data-next]"))btn.onclick=()=>{
 const step=document.querySelectorAll(".setup > details")[Number(btn.dataset.next)];
 step.open=true;step.querySelector("summary").focus({preventScroll:true});step.scrollIntoView({block:"start"});
};

let tid;
document.addEventListener("click",async e=>{
 const btn=e.target.closest("[data-copy]");if(!btn)return;
 const target=$("#"+btn.dataset.copy); const content=btn.dataset.copy==="prompt"?"Use WebBuddy "+$(".sample code").textContent+($(".sample code").textContent==="get_selection"?" on my latest selection. ":" on http://127.0.0.1:47831/. ")+target.textContent:target.textContent;
 try{await navigator.clipboard.writeText(content);$("#toast").textContent="Copied to clipboard"}
 catch{const r=document.createRange();r.selectNodeContents(target);getSelection().removeAllRanges();getSelection().addRange(r);$("#toast").textContent="Text selected. Press Ctrl+C to copy."}
 clearTimeout(tid);tid=setTimeout(()=>$("#toast").textContent="",2600);
});
function menu(open){$("nav").classList.toggle("open",open);$("#menu").setAttribute("aria-expanded",open);$("#menu").textContent=open?"×":"☰"}
$("#menu").onclick=()=>menu(!$("nav").classList.contains("open"));
$("nav").onclick=()=>menu(false);
document.addEventListener("keydown",e=>{if(e.key==="Escape")menu(false)});
