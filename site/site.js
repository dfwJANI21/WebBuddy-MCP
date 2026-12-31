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
 if(mode==="color"){
 const colors=[s.color,getComputedStyle($(".bounds")).borderTopColor,getComputedStyle($(".bounds b")).backgroundColor,getComputedStyle($(".cursor path")).fill];
 colors.forEach((c,i)=>{const m=c.match(/\d+/g);if(m)rows[i][1]="#"+m.slice(0,3).map(v=>Number(v).toString(16).padStart(2,"0")).join("").toUpperCase()});
 }
 $(".panel").innerHTML="<strong>"+icon(mode)+title+"</strong>"+rows.map(([k,v])=>"<div>"+k+"<b>"+(mode==="color"?'<i class="swatch" style="background:'+v+'"></i>':"")+v+"</b></div>").join("");
}
choices("#modes",({mode})=>{$(".stage").dataset.view=mode;render()});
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
 $("#explain").textContent=clip==="pick"?"The recorded picker runs on our demo with a simulated save. In your browser, Shift-click includes a screenshot.":"Switch from serif text to individual SVG letters, then replay the rise animation. The title changes position and opacity.";
 if(initialized)film.play().catch(()=>{}); initialized=true;
});
const tools=[
 ["Inspect a component","inspect_page","Inspect the tagline at 1440px and 390px. How does the font size change?","WebBuddy opens a fresh Chrome session at each width. Your agent receives visible crops and a list of changed styles."],
 ["Extract design DNA","design_dna","Which assets and text styles appear in the main section?","WebBuddy counts values from up to 1,500 elements. It groups recurring styles and reports CSS variables separately."],
 ["Trace motion","motion_trace","Capture five frames of the title over 1.5 seconds. How does it fade in?","Each viewport image comes with timing and scroll position. Short tracks show changes in position, opacity and animation progress."],
 ["Compare pages","compare_pages","Compare the #motion and #replay buttons. How many pixels differ?","WebBuddy aligns the two visible crops, marks changed pixels in pink and reports which CSS values differ."],
 ["Read a selection","get_selection","Explain the typography and animation of my last WebBuddy pick.","The browser extension saves the latest selection locally. Your agent can read the measured styles and optional screenshot even on a local development site."]
];
$("#choices").innerHTML=tools.map(([title],i)=>'<button data-id="0'+(i+1)+'">'+title+icon("arrow")+'</button>').join("");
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
choices("#clients",({client})=>$("#cmd").textContent="npm.cmd exec --yes --package=https://codeload.github.com/dfwJANI21/WebBuddy-MCP/tar.gz/refs/heads/main -- webbuddy install "+client);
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
if(location.protocol!=="file:")import("./moment.js").then(({default:mount})=>mount($(".rail"),{speed:28},{fontsReady:()=>document.fonts.ready,reduced:()=>matchMedia("(prefers-reduced-motion: reduce)").matches,clamp:(v,a,b)=>Math.max(a,Math.min(v,b))}));
