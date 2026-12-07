/* SQuEACs Anatomy Lab. Shared by index.html (public) and classroom.html, which sets window.AL_CLASSROOM = true first.
   Needs ../inside-the-tadpole-data.js, ../inside-the-tadpole-art.js and ../skull-3d.js loaded before it. */
var AL_CL=!!window.AL_CLASSROOM;
// Visit counter: the same Google Sheet as the rest of the site (see ../script.js and ../counter/Code.gs). Fire-and-forget; never blocks the lab.
// If the web app address changes, update it here and in ../script.js. The classroom edition sends nothing, like the other classroom editions.
var lastRoute=null;
function SQ_track(event,model,label){ if(AL_CL) return; try{ fetch("https://script.google.com/macros/s/AKfycbybl5j0Enfl24GbCFk3mVf8UmFWRjdEhG6B50KgolfjlESclQjVY8bOR9OVtSkkSECw/exec",{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain"},body:JSON.stringify({event:event,model:model||"",label:label||""})}).catch(function(){}); }catch(e){} }
SQ_track("page","anatomy-lab","anatomy-lab");
(function(){
const $=s=>document.querySelector(s), view=$("#view");
const HC={hum:"#e07a2e",rad:"#2f7fd1",uln:"#2e9a5b",carp:"#8a5cc8",meta:"#d3488e",phal:"#c79a12",grey:"#b9b1a3"};

/* ---------- state ---------- */
let S={lvl:"45",earned:{},cer:{},done:{},plates:{}};
const KEY=AL_CL?"anatomyLabClassroom":"anatomyLab";
try{const s=JSON.parse(localStorage.getItem(KEY)||"null"); if(s) S=Object.assign(S,s); delete S.sci;}catch(e){}
// Classroom edition: ?level=4-5 or ?level=6-8 locks the level for the whole class and hides the switch.
const LOCK=AL_CL&&(/[?&]level=(4-5|45|6-8|68)\b/.exec(location.search)||[])[1];
if(LOCK){ S.lvl=LOCK.startsWith("6")?"68":"45"; document.querySelector(".controls .seg").outerHTML=`<span class="pill lvl-locked">${S.lvl==="68"?"Grades 6-8":"Grades 4-5"}</span>`; }
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} paintNb();};
const hi=()=>S.lvl==="68";

/* ---------- glossary ---------- */
const TERMS=Object.assign({},window.TP_DATA.TERMS,{
  sagittal:{t:"sagittal crest",say:"SAJ-ih-tul",def:"A bony ridge along the top of the skull. The temporalis, a big chewing muscle, attaches to it. A taller crest leaves room for a bigger muscle and a stronger bite."},
  temporalis:{t:"temporalis muscle",say:"tem-por-AL-is",def:"A big chewing muscle on the side of the head. It runs from the sagittal crest and braincase, under the cheekbone, to the lower jaw."},
  braincase:{t:"braincase",def:"The part of the skull that surrounds and protects the brain."},
  orbit:{t:"orbit",def:"The bony eye socket in the skull."},
  ctscan:{t:"CT scan",def:"Computed tomography. A scanner takes hundreds of X-ray pictures from all around a specimen, and a computer turns them into slices and a 3D model."},
  slice:{t:"slice",def:"One thin layer of a CT scan, like one slice of a loaf of bread."},
  tissue:{t:"tissue",def:"A group of similar cells that work together, like muscle tissue or nerve tissue. Tissues make up organs."},
  system:{t:"body system",def:"A group of organs that work together to do a big job, like the digestive system breaking down food."},
  homologous:{t:"homologous structures",say:"ho-MOL-uh-gus",def:"Body parts in different animals that share the same bones in the same order because the animals inherited them from a common ancestor, even if they now do different jobs (a bat's wing and your arm)."},
  analogous:{t:"analogous structures",say:"uh-NAL-uh-gus",def:"Body parts that do the same job but evolved separately, so they are built differently (an insect's wing and a bird's wing)."},
  vestigial:{t:"vestigial structure",say:"ves-TIJ-ee-ul",def:"A body part that is much smaller or does less than it did in an animal's ancestors, like the human tailbone (coccyx)."},
  humerus:{t:"humerus",say:"HYOO-mer-us",def:"The one bone of the upper arm (or the top bone inside a lobe fin)."},
  radius:{t:"radius",def:"One of the two bones of the forearm. It sits on the thumb side."},
  ulna:{t:"ulna",say:"UL-nuh",def:"The other forearm bone, on the pinky side."},
  carpals:{t:"carpals",def:"The small wrist bones."},
  digits:{t:"digits",def:"Fingers and toes. Each is made of small bones called phalanges."},
  phalanges:{t:"phalanges",say:"fuh-LAN-jeez",def:"The small bones that make up fingers and toes."},
  femur:{t:"femur",say:"FEE-mur",def:"The thigh bone, the one bone of the upper leg."},
  fossil:{t:"fossil",def:"The preserved remains or traces of a living thing from long ago, usually found in rock."},
  layer:{t:"rock layers",def:"Sediment settles in layers over time, so in undisturbed rock the deeper layers are older. Scientists call this superposition."},
  tetrapod:{t:"tetrapod",say:"TET-ruh-pod",def:"An animal with four limbs, or descended from one: amphibians, reptiles, birds and mammals (snakes and whales too)."},
  lobefin:{t:"lobe-finned fish",def:"Fish whose fins have a fleshy base with bones inside, like a humerus. Tetrapods evolved from lobe-finned fish."},
  coccyx:{t:"coccyx",say:"KOK-siks",def:"The human tailbone: a few small, fused vertebrae at the bottom of the spine. It is a vestigial tail."},
  claim:{t:"claim",def:"Your answer to the question, in one sentence."},
  evidence:{t:"evidence",def:"The observations or data that support your claim."},
  reasoning:{t:"reasoning",def:"The science idea that explains why your evidence supports your claim."},
  caliper:{t:"caliper",say:"KAL-ih-per",def:"A measuring tool with two jaws that close on an object to measure its length or width."},
  cladogram:{t:"evolutionary tree",def:"A branching diagram showing how groups of living things are related. Animals that branch apart more recently are more closely related."}
});
// "{key|label}" or "{key}" -> tappable term
const plain=s=>s.replace(/\{(\w+)(?:\|([^}]+))?\}/g,(m,k,l)=>l||(TERMS[k]?TERMS[k].t:k));
const T=s=>s.replace(/\{(\w+)(?:\|([^}]+))?\}/g,(m,k,l)=>TERMS[k]?`<button class="term" data-term="${k}">${l||TERMS[k].t}</button>`:(l||k));
document.addEventListener("click",e=>{const b=e.target.closest(".term"); if(!b) return; const d=TERMS[b.dataset.term];
  $("#popT").textContent=d.t; $("#popS").textContent=d.say?"Say it: "+d.say:""; $("#popS").hidden=!d.say; $("#popD").textContent=d.def; $("#pop").showModal();});
$("#popX").onclick=()=>$("#pop").close();

/* ---------- notebook ---------- */
const PARTNAMES={"leg-frog":"River frog leg","skull-fisher":"Fisher skull","fin-tik":"Tiktaalik fin"};
function paintNb(){
  const n=Object.keys(S.earned).length+Object.keys(S.cer).length; $("#nbCount").textContent=n;
  const li=[...Object.keys(S.earned).map(k=>`<li><b>Part earned:</b> ${PARTNAMES[k]} <span class="note">(from ${S.earned[k]})</span></li>`),
    ...Object.entries(S.cer).map(([k,v])=>`<li><b>${k}</b><br>${v.replace(/</g,"&lt;")}</li>`)];
  $("#nbList").innerHTML=li.join("")||`<li>Nothing yet. Finish a station to earn a part for your chimera.</li>`;
  $("#nbPlates").innerHTML=Object.keys(PLATES).map(k=>{const p=PLATES[k], st=plateState(k), want=plateParts(k);
    return `${p.fig}, ${p.title.toLowerCase()}: ${want.filter(x=>st.l[x]).length} of ${want.length} labeled, ${want.filter(x=>st.c[x]).length} of ${want.length} colored`;}).join("<br>");
}
$("#nbPlate").onclick=()=>{$("#nb").close();location.hash="plate";};
$("#nbBtn").onclick=()=>{paintNb();$("#nb").showModal();};
$("#nbX").onclick=()=>$("#nb").close();
$("#nbReset").onclick=()=>{$("#nb").close();newExplorer();};
function earn(id,from){S.earned[id]=from;save();}

/* ---------- level ---------- */
function setLvl(l){S.lvl=l;save();$("#lv45").setAttribute("aria-pressed",l==="45");$("#lv68").setAttribute("aria-pressed",l==="68");route();}
if(!LOCK){ $("#lv45").onclick=()=>setLvl("45"); $("#lv68").onclick=()=>setLvl("68"); }
$("#home").onclick=()=>{location.hash="";route();};

/* ---------- hub ---------- */
const STATIONS=[
 {id:"observe",move:"Observe",game:"Inside the Tadpole",color:"#7fd1ff",does:["Stain a tadpole with iodine and watch its organs appear","Hunt down all nine organs with a CT scanner","Grow it into a frog: legs appear and the tail disappears"],std:["4-LS1-1","MS-LS1-3"],earns:"River frog leg",
  icon:()=>window.TP_ART.tadpole(1,{})},
 {id:"infer",move:"Infer",game:"Skull Detective",color:"#ffb36b",does:["Something is hunting porcupines. Read the suspect files","Search real CT-scanned skulls for clues","Name the culprit and back it with evidence"],std:["4-LS1-1"],earns:"Fisher skull",
  icon:()=>`<img src="art/ct-fisher.webp" alt="">`},
 {id:"explain",move:"Explain",game:"Shared Bones",color:"#c99aff",does:["Light up the same bones in a hand, a paw and two wings","Sort homologous from analogous","Watch a fin become an arm, then dig up the fossils"],std:["MS-LS4-1","MS-LS4-2"],earns:"Tiktaalik fin",
  icon:()=>`<img src="art/fin-tik.svg" alt="">`},
 {id:"test",move:"Test",game:"Build-a-Chimera",color:"#8fd694",does:["Build a chimera from the parts you earned","Three races against a real animal: an American mink","Predict, race, earn stars, swap a part"],std:["4-LS1-1","MS-LS4-2"],earns:"",
  icon:()=>`<img src="art/arm-bat.svg" alt="">`}
];
function hub(){
  view.innerHTML=`
  <section class="hero">
    <div style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between"><span class="mock">Hands-on anatomy lab · grades 4-8${AL_CL?" · classroom edition":""}</span>${AL_CL?`<button class="btn sun" id="newExp">Next student</button>`:""}</div>
    <h1>How does a body show how an animal lives, and where its parts came from?</h1>
    <p class="q">Work through four stations like an anatomist: look inside, read the bones, follow them through deep time, then build and test a body of your own.</p>
  </section>
  <div class="stations">${STATIONS.map(s=>`
    <button class="st" data-go="${s.id}" aria-label="${s.move}: ${s.game}">
      <span class="move" style="color:${s.color}">${s.move}</span>
      <h3>${s.game}</h3>
      <span class="icon tray">${s.icon()}</span>
      <ul>${s.does.map(d=>`<li>${d}</li>`).join("")}</ul>
      <span class="foot">${s.std.map(c=>`<span class="std">${c}</span>`).join("")}
        ${S.done[s.id]?`<span class="done-badge">✓ Done</span>`:""}
        ${s.earns?`<span class="pill">Earns: ${s.earns}</span>`:`<span class="pill">Uses your earned parts</span>`}</span>
    </button>`).join("")}
  </div>
  <p class="flow" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><span><b>Field notebook, final page:</b> color and label a tadpole and a frog like a figure in a science journal.</span><button class="btn primary" data-go="plate">Color and label</button></p>
  <p class="flow"><span><b>Observe</b> → <b>Infer</b> → <b>Explain</b> → <b>Test</b> · Each station adds a part to your chimera garage. Level: <b>${hi()?"Grades 6-8":"Grades 4-5"}</b> ${LOCK?"(set by your teacher)":"(switch at the top)"}.</span></p>
  <p class="note">More to explore: <a href="https://squeacs.github.io/inside-the-tadpole.html" target="_blank" rel="noopener">Inside the Tadpole</a>. The tadpole CT views here are simulated drawings. The two skull views are rendered from the lab's own micro-CT models, and you can turn each one in 3D.</p>`;
  view.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{location.hash=b.dataset.go;});
  view.insertAdjacentHTML("beforeend",AL_CL
    ?`<footer class="lab-foot"><span class="teach">Teachers: <a href="teachers.html">lesson guide</a> · <a href="teachers.html#sheet">record sheet</a> · tap <b>Next student</b> twice to clear this device's notebook.</span></footer>`
    :`<footer class="lab-foot"><span class="teach">Teachers: <a href="teachers.html">lesson guide and classroom edition</a></span>
      <span class="credit-lab">Made by the SQuEACs Lab · <a href="../index.html">Lab website</a></span></footer>`);
  const nx=$("#newExp"); if(!nx) return;
  const any=Object.keys(S.earned).length||Object.keys(S.cer).length||Object.keys(S.done).length||Object.values(S.plates||{}).some(p=>Object.keys(p.c||{}).length||Object.keys(p.l||{}).length);
  if(!any){ nx.disabled=true; nx.title="The notebook is already empty"; }
  let armed=false, tm=null;
  nx.onclick=()=>{ if(!armed){ armed=true; nx.textContent="Tap again to clear the notebook"; tm=setTimeout(()=>{armed=false; nx.textContent="Next student";},4000); return; }
    clearTimeout(tm); newExplorer(); };
}
function newExplorer(){ SQ_track("play","anatomy-lab","new explorer"); S.earned={};S.cer={};S.done={};S.plates={}; plateKey="tadpole"; pickWord=pickSlot=null; save(); location.hash=""; route(); }
const bar=(s,sub)=>`<div class="bar"><div class="t"><span class="move" style="font-family:var(--display);font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${s.color}">${s.move} · ${hi()?"Grades 6-8":"Grades 4-5"}</span><h2>${s.game}: ${sub}</h2>
  <span>${s.std.map(c=>`<span class="std">${c}</span>`).join(" ")}</span></div><button class="btn" data-home>Back to the lab</button></div>`;
const wireHome=()=>view.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>{location.hash="";});

/* ---------- shared bits ---------- */
const steps=(names,cur)=>`<ol class="steps" aria-label="Steps">${names.map((n,i)=>`<li class="${i<cur?"done":i===cur?"now":""}"><span>${i<cur?"✓":i+1}</span>${n}</li>`).join("")}</ol>`;
const choiceList=(id,opts)=>`<div class="choices" id="${id}">${opts.map(([v,l])=>`<button class="choice" data-v="${v}">${l}</button>`).join("")}</div>`;
const svgCache={};
async function inlineSVG(src){ if(!svgCache[src]){ try{ svgCache[src]=await (await fetch(src)).text(); }catch(e){ svgCache[src]=`<img src="${src}" alt="">`; } } return svgCache[src]; }

/* ---------- OBSERVE ---------- */
function observe(){
  const st=STATIONS[0], TARGETS=["brain","eye","gills","heart","gut","noto","cord","muscle","legs"];
  let phase=0, drops=0, x=60, found=new Set(), stage=1, pending=null;
  const P=window.TP_DATA.PARTS, SY=window.TP_DATA.SYSTEMS;
  const draw=()=>{
    view.innerHTML=bar(st,["Stain the specimen","Organ hunt","Grow a frog"][phase])+steps(["Stain","Hunt","Grow"],phase)+`<div id="ob"></div>`;
    wireHome(); [stain,hunt,grow][phase]();
  };
  function stain(){
    const LV=[
      {o:.93,f:"none",msg:"Scan 1 shows almost nothing: just a faint outline. Soft tissue barely blocks X-rays, so organs stay invisible.",tag:"Too dark"},
      {o:.66,f:"none",msg:"A little better. The outline and some tail muscle show, but the organs are still hidden.",tag:"Too dark"},
      {o:.34,f:"none",msg:"Getting there. The gut and muscles show, but the brain and heart are still dim.",tag:"Dim"},
      {o:0,f:"none",msg:"Just right! Every organ shows up in the {grayscale} scan. Brighter means that tissue soaked up more iodine.",tag:"Just right",ok:true},
      {o:0,f:"brightness(1.15)",msg:"Still good, a little bright. Every organ is easy to see.",tag:"Good",ok:true},
      {o:0,f:"brightness(1.7) contrast(.55) blur(1.2px)",sc:.97,msg:"Too much iodine! Everything glows the same bright gray, so the organs blur together. Strong iodine can also shrink soft tissue. Rinse it in water to draw some back out.",tag:"Too bright",over:true},
      {o:0,f:"brightness(2.1) contrast(.4) blur(2px)",sc:.92,msg:"Way too much! The scan is washed out, and the tadpole has shrunk. Rinse it a few times.",tag:"Washed out",over:true}
    ];
    const JAR=["rgba(205,230,238,.55)","rgba(236,214,150,.6)","rgba(222,170,90,.65)","rgba(196,122,48,.7)","rgba(168,92,30,.75)","rgba(128,60,18,.82)","rgba(90,38,10,.9)"];
    let n=0, scans=[], scanned=-1, busy=false;
    $("#ob").innerHTML=`<div class="cols">
      <div class="stack">
        <div class="jarrow">
          <div class="tray jarbox"><svg viewBox="0 0 200 230" role="img" aria-label="Glass jar holding the tadpole in liquid"><rect x="62" y="8" width="76" height="20" rx="4" fill="#8a8f98" stroke="#2a2233" stroke-width="3"/>
            <path d="M50 34 Q50 28 58 28 H142 Q150 28 150 34 V206 Q150 222 134 222 H66 Q50 222 50 206 Z" fill="rgba(255,255,255,.35)" stroke="#2a2233" stroke-width="3"/>
            <path id="jar-liq" d="M54 70 H146 V204 Q146 218 132 218 H68 Q54 218 54 204 Z" fill="${JAR[0]}" style="transition:fill 1s"/>
            <g id="jar-tp" style="transition:transform 1s;transform-origin:100px 150px">${window.TP_ART.realTadpole(100).replace(/<svg viewBox="0 0 420 200" width="100"/,'<svg x="58" y="118" width="84" height="40" viewBox="0 0 420 200"')}</g>
            <path d="M60 40 V200" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/></svg>
            <div class="drop" id="ob-drop" aria-hidden="true"></div>
            <span class="daytag" id="ob-day">Day 0</span></div>
          <div class="stack" style="align-content:start">
            <button class="btn sun" id="ob-add">Add iodine</button>
            <button class="btn" id="ob-rinse" disabled>Rinse in water</button>
            <button class="btn primary" id="ob-scan">Scan it</button>
            <p class="note" id="ob-jar">Clear water, no iodine yet.</p>
          </div>
        </div>
        <div class="tray ctwrap" id="ob-ct"><div id="ob-img">${window.TP_ART.ctSide(1)}</div><div class="unstained" id="ob-dark" style="opacity:1"></div><div class="sweep" id="ob-sweep"></div><span class="daytag" id="ob-scanlab">No scan yet</span></div>
        <p class="note">Simulated CT until the lab's real scans are in.</p>
      </div>
      <div class="stack"><div class="panel task">
        <p class="num">Your specimen</p>
        <p>${T("A {ctscan} sees bone easily, but soft organs like the brain and gut barely show up. Scientists soak specimens in {iodine} so the organs show. Too little and you can't see them. Too much and everything glows.")}</p>
        <p><b>Scan your tadpole first. Then add iodine to the jar and rescan until the organs are clear.</b></p>
        <div id="ob-f"></div>
        <div class="scanlog" id="ob-log"></div>
      </div></div></div>`;
    const jarNote=()=>["Clear water, no iodine yet.","A little iodine: pale yellow.","More iodine: golden.","Amber. This much soaks in well.","Dark amber.","Very dark brown. That's a lot of iodine.","Almost black. Way too much."][Math.min(n,6)];
    const paintJar=()=>{ $("#jar-liq").setAttribute("fill",JAR[Math.min(n,6)]); $("#ob-jar").textContent=jarNote(); $("#ob-day").textContent=`Day ${n*2}`; $("#ob-rinse").disabled=n===0;
      const sc=n>=6?.92:n===5?.97:1; $("#jar-tp").style.transform=`scale(${sc})`; };
    $("#ob-add").onclick=()=>{ if(n>=6) return; n++; const d=$("#ob-drop"); d.classList.remove("go"); void d.offsetWidth; d.classList.add("go"); paintJar();
      $("#ob-f").innerHTML=`<p class="note">Iodine added. It soaks in over two days. Scan again to see what changed.</p>`; };
    $("#ob-rinse").onclick=()=>{ if(n===0) return; n--; paintJar(); $("#ob-f").innerHTML=`<p class="note">Rinsed for a day. Some iodine soaked back out. Scan again to check.</p>`; };
    $("#ob-scan").onclick=()=>{ if(busy) return; busy=true; const sw=$("#ob-sweep"); sw.classList.remove("go"); void sw.offsetWidth; sw.classList.add("go");
      setTimeout(()=>{ busy=false; const L=LV[Math.min(n,6)]; scanned=n; scans.push(L.tag);
        $("#ob-dark").style.opacity=L.o; const img=$("#ob-img"); img.style.filter=L.f; img.style.transform=`scale(${L.sc||1})`;
        $("#ob-scanlab").textContent=`Scan ${scans.length} · ${L.tag}`;
        $("#ob-log").innerHTML=scans.map((t,i)=>`<span class="logchip got" style="--c:${t==="Just right"||t==="Good"?"#c9efd6":t.startsWith("Too b")||t==="Washed out"?"#ffd9de":"#e6e0d4"}">Scan ${i+1}: ${t}</span>`).join("");
        $("#ob-f").innerHTML=`<div class="fb ${L.ok?"ok":"no"}">${T(L.msg)}</div>`+(L.ok?`<p style="margin-top:8px"><button class="btn primary" id="ob-next">Start the organ hunt</button></p>`:"");
        const nb=$("#ob-next"); if(nb) nb.onclick=()=>{drops=3; phase=1; draw();};
      }, matchMedia("(prefers-reduced-motion: reduce)").matches?50:1300); };
  }
  function hunt(){
    $("#ob").innerHTML=`<div class="panel" style="margin-bottom:14px"><div class="huntbar"><b>Organs found: <span id="ob-n">${found.size}</span> of ${TARGETS.length}</b>
      <div class="log">${TARGETS.map(t=>`<span class="logchip ${found.has(t)?"got":""}" id="lg-${t}" ${found.has(t)?`style="--c:${SY[P[t].sys]?.color||"#ddd"}"`:""}>${found.has(t)?P[t].name:"?"}</span>`).join("")}</div></div></div>
      <div class="cols"><div class="stack">
        <div class="tray ctwrap" id="ob-ct">${window.TP_ART.ctSide(1)}<div class="slicebar" id="ob-line"></div></div>
        <label class="note" for="ob-x"><b>Slide the scanner</b> from head to tail. Then tap the organs in the slice.</label>
        <input type="range" id="ob-x" min="40" max="420" value="${x}">
      </div>
      <div class="stack"><div class="tray"><div id="ob-slice" class="tapslice"></div><p class="note" style="color:#2a2233;text-align:center" id="ob-cap">Slice ${x}</p></div>
        <div id="ob-card"></div><div id="ob-done"></div></div></div>`;
    const paint=()=>{ $("#ob-line").style.left=(x/420*100)+"%"; const s=window.TP_ART.slice("tadpole",x,1,{parts:true}); $("#ob-slice").innerHTML=s.svg;
      const left=s.parts.filter(p=>TARGETS.includes(p)&&!found.has(p)).length; $("#ob-cap").textContent=s.parts.length?(left?`${left} new organ${left>1?"s":""} hiding in this slice`:"Nothing new here. Keep scanning."):"Outside the body"; };
    $("#ob-x").oninput=e=>{x=+e.target.value;paint();};
    $("#ob-slice").onclick=e=>{const el=e.target.closest("[data-part]"); if(!el) return; const id=el.dataset.part; if(!TARGETS.includes(id)) return;
      if(found.has(id)){ $("#ob-card").innerHTML=`<div class="panel"><p>${T(`You already logged the ${P[id].name}.`)}</p></div>`; return; }
      pending=id; const p=P[id], sys=SY[p.sys];
      if(hi()&&sys){ const opts=Object.keys(SY).sort(()=>0).filter(k=>k!==p.sys).slice(0,3).concat(p.sys).sort();
        $("#ob-card").innerHTML=`<div class="panel task"><h3>${T(`You found the ${p.name}!`)}</h3><p>${T(p.says||p.k||"")}</p><p><b>Log it: which body system is it part of?</b></p>${choiceList("ob-sys",opts.map(k=>[k,SY[k].name]))}<div id="ob-sf"></div></div>`;
        $("#ob-sys").onclick=ev=>{const b=ev.target.closest(".choice"); if(!b) return; if(b.dataset.v===p.sys){ b.classList.add("right"); log(id); } else { b.classList.add("wrong"); $("#ob-sf").innerHTML=`<p class="note">Think about its job: ${p.job?p.job.toLowerCase():"what does it do?"}.</p>`; } };
      } else { log(id); $("#ob-card").innerHTML=`<div class="panel task"><h3>${T(`+1 · ${p.name}`)}</h3><p>${T(p.says||p.k||"")}</p>${sys?`<p><span class="pill" style="background:${sys.color};color:#2a2233">${sys.name} system</span> ${sys.job}</p>`:""}</div>`; }
    };
    function log(id){ found.add(id); const c=$("#lg-"+id); c.classList.add("got","pop"); c.textContent=P[id].name; c.style.setProperty("--c",SY[P[id].sys]?.color||"#ddd"); $("#ob-n").textContent=found.size; paint();
      if(id==="legs"&&!S.earned["leg-frog"]){ earn("leg-frog","Observe"); $("#ob-card").insertAdjacentHTML("beforeend",`<div class="earn"><img src="art/leg-frog.svg" alt=""><div><b>New part: River frog leg</b><br><span class="note">${T("These buds will grow a {femur}, the same thigh bone you have.")}</span></div></div>`); }
      showDone(); }
    // Lives outside #ob-card, so later card updates (like the grades 4-5 organ card) can't wipe the button
    function showDone(){ if(found.size<TARGETS.length||$("#ob-next")) return;
      $("#ob-done").innerHTML=`<div class="fb ok" style="margin-top:10px">All ${TARGETS.length} organs found and logged!</div><p style="margin-top:8px"><button class="btn primary" id="ob-next">Now grow your tadpole</button></p>`; $("#ob-next").onclick=()=>{phase=2;draw();}; }
    paint(); showDone();
  }
  function grow(){
    $("#ob").innerHTML=`<div class="cols"><div class="stack">
        <div class="tray" id="ob-g"></div>
        <label class="note" for="ob-s"><b>Grow it:</b> drag all the way to the adult frog.</label><input type="range" id="ob-s" min="0" max="4" step="1" value="${stage}">
        <div class="pair"><figure class="tray"><div id="ob-gs"></div><figcaption>Slice through the back of the body</figcaption></figure><figure class="tray"><div id="ob-gct"></div><figcaption>Side view CT (simulated)</figcaption></figure></div>
      </div><div class="stack"><div class="panel task"><h3 id="ob-sn"></h3><p id="ob-ss"></p></div>
        <div class="panel task"><p class="num">Explain it</p>
        ${hi()?`<p>${T("A froglet's {intestine} becomes much shorter. Why does that make sense?")}</p>${choiceList("ob-q",[["a","It switches from eating tough algae to eating insects, which are easier to digest"],["b","It stops eating until it is an adult"],["c","A shorter gut makes it lighter for jumping, and that's all"]])}`
        :`<p>${T("Which legs grow first?")}</p>${choiceList("ob-q",[["a","The back legs (hind limbs)"],["b","The front legs (forelimbs)"],["c","They grow at the same time"]])}`}
        <div id="ob-qf"></div></div></div></div>`;
    const paint=()=>{ $("#ob-g").innerHTML=window.TP_ART.tadpole(stage,{sliceX:185}); $("#ob-gs").innerHTML=window.TP_ART.slice("tadpole",185,stage,{}).svg; $("#ob-gct").innerHTML=window.TP_ART.ctSide(stage);
      $("#ob-sn").textContent=window.TP_DATA.STAGES[stage].name; $("#ob-ss").textContent=window.TP_DATA.STAGES[stage].say; };
    $("#ob-s").oninput=e=>{stage=+e.target.value;paint();};
    $("#ob-q").onclick=e=>{const b=e.target.closest(".choice"); if(!b) return; const ok=b.dataset.v==="a"; b.classList.add(ok?"right":"wrong");
      $("#ob-qf").innerHTML=ok?`<div class="fb ok">${hi()?T("Right. Tadpoles need a long {intestine} to break down plant food. Frogs eat insects, so they need a shorter one. The body's systems change together as the frog's diet and habitat change."):T("Yes! The back legs grow first. The front legs grow hidden under the skin and pop out last.")}</div>`:`<div class="fb no">Drag the slider and watch again.</div>`;
      if(ok){S.done.observe=true;save(); if(!$("#ob-plate")){ $("#ob-qf").insertAdjacentHTML("beforeend",`<p style="margin-top:8px"><button class="btn primary" id="ob-plate">Draw it in your field notebook</button></p>`); $("#ob-plate").onclick=()=>{location.hash="plate";}; }}};
    paint();
  }
  draw();
}

/* ---------- INFER ---------- */
const SK={A:{id:"marten",len:84.6,w:82.6,spots:[["canine",.09,.5],["orbit",.36,.3],["crest",.72,.14]]},B:{id:"fisher",len:102.4,w:100,spots:[["canine",.06,.55],["orbit",.37,.3],["crest",.72,.13]]}};
const CLUES={
  "A-canine":{t:"Skull A: thin, sharp canines",good:false},
  "A-orbit":{t:"Skull A: big orbits (eye sockets)",good:false,herring:true},
  "A-crest":{t:"Skull A: a low {sagittal}, so a smaller {temporalis}",good:false},
  "B-canine":{t:"Skull B: thick, strong canines for gripping big prey",good:true},
  "B-orbit":{t:"Skull B: orbits about the same as Skull A",good:false,herring:true},
  "B-crest":{t:"Skull B: a bigger {sagittal}, with room for a bigger {temporalis} (the main biting muscle)",good:true}
};
function infer(){
  const st=STATIONS[1]; let phase=0, flipped=new Set(), board=new Set(), meas={}, pickS=null, pickE=new Set();
  const draw=()=>{ view.innerHTML=bar(st,"The case of the missing porcupine")+steps(["Suspects","Evidence","Accuse"],phase)+`<div id="in"></div>`; wireHome(); [suspects,evidence,accuse][phase](); };
  function suspects(){
    $("#in").innerHTML=`<div class="panel casefile"><p class="num">Case file 27</p><p>Rangers in a northern forest keep finding porcupine quills scattered on the snow. Something is hunting porcupines, one of the best-defended animals in the woods. Two suspects live here, and the lab has a CT scan of each one's skull.</p><p><b>Tap each suspect card to read their file.</b></p></div>
    <div class="meet" style="margin-top:14px">${[["marten","American marten","Martes americana","art/marten.jpg","Photo: USFWS Midwest Region, public domain, via Wikimedia Commons",["About 0.5 to 1.3 kg","Lives high in tree tops","Eats red squirrels, voles, birds and berries","Can turn its back feet around to climb down head first"]],
      ["fisher","Fisher","Pekania pennanti","art/fisher.jpg","Photo: Jeff Lewis, Olympic National Park, public domain, via Wikimedia Commons",["About 2 to 6 kg","Hunts on the forest floor and in trees","Eats snowshoe hares, squirrels, and more","Despite its name, it almost never eats fish"]]].map(([id,n,sci,src,cr,facts])=>`
      <button class="flip ${flipped.has(id)?"seen":""}" data-id="${id}" aria-label="${n} suspect card"><span class="face front"><img src="${src}" alt="${n}" style="object-position:${id==="fisher"?"15% 10%":"50% 40%"}"><b>${n}</b><i>${sci}</i><span class="tag">${flipped.has(id)?"File read":"Tap to open the file"}</span><span class="credit">${cr}</span></span>
      <span class="face back"><span class="lbl">Suspect file</span><b>${n}</b><ul>${facts.map(f=>`<li>${f}</li>`).join("")}</ul><span class="tag">Tap to close</span></span></button>`).join("")}</div>
    <p style="margin-top:14px"><button class="btn primary" id="in-next" ${flipped.size<2?"disabled":""}>Examine the skulls</button></p>`;
    view.querySelectorAll(".flip").forEach(b=>b.onclick=()=>{b.classList.toggle("on"); flipped.add(b.dataset.id); b.classList.add("seen"); b.querySelector(".front .tag").textContent="File read"; $("#in-next").disabled=flipped.size<2;});
    $("#in-next").onclick=()=>{phase=1;draw();};
  }
  function evidence(){
    $("#in").innerHTML=`<div class="cols"><div class="stack">
      <div class="panel stack"><p>${T("Move the magnifier over each skull and tap the glowing spots to collect clues. Skull A and Skull B are shown to scale. Tap \"Turn it in 3D\" to spin the real scan.")}${hi()?" Then drag the caliper jaws to measure each skull.":""}</p>
      ${["A","B"].map(k=>`<div class="skull"><span class="lab">Skull ${k} ${window.Skull3D?Skull3D.button("Turn it in 3D",` data-s3d="${k}"`):""}</span><div class="tray skullbox" id="sb-${k}"><div class="skin" style="width:${SK[k].w}%"><img src="art/ct-${SK[k].id}.webp" alt="Side view of skull ${k}, snout to the left" draggable="false">
        ${SK[k].spots.map(([s,x,y])=>`<button class="spot ${board.has(k+"-"+s)?"got":""}" data-c="${k}-${s}" style="left:${x*100}%;top:${y*100}%" aria-label="Examine skull ${k} ${s==="crest"?"top of the skull":s}"></button>`).join("")}
        ${hi()?`<div class="cal" data-k="${k}"><div class="jaw" data-j="0" style="left:20%"></div><div class="jaw" data-j="1" style="left:80%"></div><span class="read"></span></div>`:""}
        <div class="lens" aria-hidden="true"></div></div></div>
        ${hi()?`<button class="btn" data-rec="${k}">Record length</button> <span class="note" id="rec-${k}">${meas[k]?`Recorded: ${meas[k]} mm`:""}</span>`:""}</div>`).join("")}
      </div></div>
      <div class="stack"><div class="panel stack board"><h3>Evidence board</h3><div id="in-board"></div><p class="note">${T("Tap a highlighted word to learn it. The {orbit} is the eye socket.")}</p>
      <button class="btn primary" id="in-next">Make the accusation</button><div id="in-nf"></div></div></div></div>`;
    const paintBoard=()=>{$("#in-board").innerHTML=board.size||Object.keys(meas).length?[...board].map(c=>`<div class="clue">${T(CLUES[c].t)}</div>`).join("")+Object.entries(meas).map(([k,v])=>`<div class="clue">Skull ${k}: ${v} mm long</div>`).join(""):`<p class="note">No clues yet.</p>`;};
    paintBoard();
    view.querySelectorAll(".skullbox").forEach(box=>{const lens=box.querySelector(".lens"), img=box.querySelector("img");
      box.addEventListener("pointermove",e=>{ if(e.target.closest(".jaw")) return; const r=img.getBoundingClientRect(); const x=e.clientX-r.left, y=e.clientY-r.top; if(x<0||y<0||x>r.width||y>r.height){lens.style.opacity=0;return;}
        lens.style.opacity=1; const br=box.getBoundingClientRect(); lens.style.left=(e.clientX-br.left)+"px"; lens.style.top=(e.clientY-br.top)+"px";
        lens.style.backgroundImage=`url(${img.getAttribute("src")})`; lens.style.backgroundSize=`${r.width*2.2}px ${r.height*2.2}px`; lens.style.backgroundPosition=`${-(x*2.2-55)}px ${-(y*2.2-55)}px`;});
      box.addEventListener("pointerleave",()=>lens.style.opacity=0);});
    view.querySelectorAll("[data-s3d]").forEach(b=>b.onclick=()=>{const k=b.dataset.s3d; Skull3D.open({src:`../assets/skull-3d/${SK[k].id}-skull.glb`,img:`art/ct-${SK[k].id}.webp`,title:`Skull ${k}`,alt:`3D model of skull ${k} from the lab's micro-CT scan`});});
    view.querySelectorAll(".spot").forEach(s=>s.onclick=()=>{board.add(s.dataset.c); s.classList.add("got"); paintBoard(); const c=CLUES[s.dataset.c];
      $("#in-nf").innerHTML=`<p class="note">${c.herring?"Clue logged. Does eye-socket size tell you about biting, though?":"Clue logged."}</p>`;});
    // calipers
    view.querySelectorAll(".cal").forEach(cal=>{const k=cal.dataset.k, img=cal.parentElement.querySelector("img"), read=cal.querySelector(".read");
      const upd=()=>{const j=[...cal.querySelectorAll(".jaw")].map(e=>parseFloat(e.style.left)); const frac=Math.abs(j[1]-j[0])/100; const mm=frac*SK[k].len/0.92; read.textContent=mm.toFixed(1)+" mm"; read.style.left=((j[0]+j[1])/2)+"%"; cal.dataset.mm=mm.toFixed(1);};
      cal.querySelectorAll(".jaw").forEach(jw=>{jw.addEventListener("pointerdown",e=>{e.preventDefault(); jw.setPointerCapture(e.pointerId);
        const mv=ev=>{const r=img.getBoundingClientRect(); let p=(ev.clientX-r.left)/r.width*100; p=Math.max(0,Math.min(100,p)); jw.style.left=p+"%"; upd();};
        jw.addEventListener("pointermove",mv); jw.addEventListener("pointerup",()=>jw.removeEventListener("pointermove",mv),{once:true});});});
      upd();});
    view.querySelectorAll("[data-rec]").forEach(b=>b.onclick=()=>{const k=b.dataset.rec, mm=+view.querySelector(`.cal[data-k="${k}"]`).dataset.mm;
      if(Math.abs(mm-SK[k].len)/SK[k].len<0.05){meas[k]=SK[k].len; $("#rec-"+k).textContent=`Recorded: ${SK[k].len} mm (scan value)`; paintBoard();}
      else $("#rec-"+k).textContent=`Reads ${mm} mm. Line the jaws up with the tip of the snout and the very back of the skull.`;});
    $("#in-next").onclick=()=>{ const need=hi()?(board.size>=3&&meas.A&&meas.B):board.size>=3; if(need){phase=2;draw();}
      else $("#in-nf").innerHTML=`<p class="note">Collect at least 3 clues${hi()?" and measure both skulls":""} first.</p>`; };
  }
  function accuse(){
    const ev=[...board].map(c=>[c,CLUES[c].t]).concat(Object.entries(meas).map(([k,v])=>["len-"+k,`Skull ${k}: ${v} mm long`]));
    $("#in").innerHTML=`<div class="panel task"><p class="num">Who has been hunting porcupines?</p>
      ${choiceList("ac-s",[["marten","The marten (Skull A)"],["fisher","The fisher (Skull B)"]])}
      <p class="num">Pick your two strongest clues</p><div class="choices" id="ac-e">${ev.map(([c,t])=>`<button class="choice" data-v="${c}">${plain(t)}</button>`).join("")}</div>
      ${hi()?`<label for="ac-r">${T("Your {reasoning}: why do these clues point to a porcupine hunter?")}</label><textarea id="ac-r" placeholder="A porcupine is big and hard to bring down, so the hunter needs..."></textarea>`:""}
      <p><button class="btn primary" id="ac-go">Close the case</button></p><div id="ac-f"></div></div>`;
    $("#ac-s").onclick=e=>{const b=e.target.closest(".choice"); if(!b) return; pickS=b.dataset.v; $("#ac-s").querySelectorAll(".choice").forEach(c=>c.setAttribute("aria-pressed",c===b));};
    $("#ac-e").onclick=e=>{const b=e.target.closest(".choice"); if(!b||e.target.closest(".term")) return; const v=b.dataset.v; if(pickE.has(v)) pickE.delete(v); else if(pickE.size<2) pickE.add(v); b.setAttribute("aria-pressed",pickE.has(v));};
    $("#ac-go").onclick=()=>{ const good=[...pickE].filter(c=>c==="len-B"||(CLUES[c]&&CLUES[c].good)).length;
      if(pickS!=="fisher"){$("#ac-f").innerHTML=`<div class="fb no">Check the suspect files again. Which one is big enough to take on a porcupine, and which skull has the bigger crest for biting muscles?</div>`;return;}
      if(pickE.size<2||good<2){$("#ac-f").innerHTML=`<div class="fb no">Right suspect! But ${good} of your clues ${good===1?"is":"are"} about biting power. Pick clues about Skull B's bite, not eye sockets or Skull A.</div>`;return;}
      const r=hi()?$("#ac-r").value.trim():""; if(hi()&&r.length<15){$("#ac-f").innerHTML=`<div class="fb no">Strong case. Add a sentence of reasoning to close it.</div>`;return;}
      if(hi()) S.cer["Skull Detective: who hunts porcupines?"]=`Claim: the fisher. Evidence: ${[...pickE].map(c=>c==="len-B"?"Skull B is 102.4 mm long":plain(CLUES[c].t)).join("; ")}. Reasoning: ${r}`;
      earn("skull-fisher","Infer"); S.done.infer=true; save();
      $("#ac-f").innerHTML=`<div class="stamp">Case closed</div><div class="fb ok">${T("It's the fisher! Fishers are among the few predators that can kill porcupines: they attack the face again and again. The fisher's bigger {sagittal} anchors a bigger {temporalis}, and a bigger muscle means a stronger bite.")}</div>
        <div class="earn"><img src="art/ct-fisher.webp" alt=""><div><b>New part: Fisher skull</b><br><span class="note">Strongest bite in your garage.</span></div></div>`; };
  }
  draw();
}

/* ---------- EXPLAIN ---------- */
const FOSSILS=[
 {id:"haiko",name:"Haikouichthys",age:518,per:"Cambrian",where:"Chengjiang, China",clue:"A small, soft body with a stiff rod down the back. No jaws, no paired fins.",shows:"A {notochord}, a backbone-to-be, and a muscular tail behind the body. No jaws and no limbs yet.",art:null,cmp:null,cmpCap:"Look for the notochord in the Observe station's tadpole."},
 {id:"guiyu",name:"Guiyu oneiros",age:425,per:"Silurian",where:"Yunnan, China",clue:"Bony jaws and a bony skull. Fins, but nothing like an arm inside.",shows:"Bony jaws and skull. It lived near the split between ray-finned fish (the mosquitofish line) and {lobefin|lobe-finned fish} (the line to frogs, otters and us).",art:null,cmp:"art/skull-fish.svg",cmpCap:"Mosquitofish skull today"},
 {id:"eustheno",name:"Eusthenopteron",age:385,per:"Devonian",where:"Miguasha, Quebec, Canada",clue:"Inside the fin: one bone, then two bones, then fin rays.",shows:"One bone, then two: a {humerus}, then a {radius} and {ulna}, inside a fin with fin rays.",draw:{H:40,F:30,carp:0,rad:4,rays:true},cmp:"art/arm-human.svg",cmpCap:"Human arm today: the same first three bones"},
 {id:"tik",name:"Tiktaalik roseae",age:375,per:"Devonian",where:"Ellesmere Island, Arctic Canada",clue:"Fin with a humerus, radius, ulna and wrist bones. It has a neck.",shows:"{carpals|Wrist bones} and a neck. Its fin could prop its body up in shallow water.",art:"art/fin-tik.svg",cmp:"art/arm-frog.svg",cmpCap:"River frog arm today"},
 {id:"acan",name:"Acanthostega",age:365,per:"Devonian",where:"East Greenland",clue:"Real fingers, but eight of them on each hand.",shows:"Real {digits}, but 8 on each hand, not 5. It still lived mostly in water.",draw:{H:38,F:28,carp:4,dig:[[10,7,5],[11,7,5],[12,8,5],[12,8,6],[12,8,6],[11,8,5],[10,7,5],[9,6]]},cmp:"art/arm-frog.svg",cmpCap:"River frog arm today"},
 {id:"hylo",name:"Hylonomus",age:312,per:"Carboniferous",where:"Joggins, Nova Scotia, Canada",clue:"Five clawed fingers on a small, lizard-like body.",shows:"Five clawed fingers on land, and eggs that don't need water. One of the earliest reptiles.",draw:{H:36,F:28,carp:5,claws:true,dig:[[8,5,4],[9,6,5,4],[10,6,5,5,4],[11,7,6,5,4,4],[9,6,5,4]]},cmp:"art/arm-lizard.svg",cmpCap:"Green anole arm today"},
 {id:"frogs",name:"Triadobatrachus, then Prosalirus",age:250,ageLabel:"250, then 190",per:"Triassic to Jurassic",where:"Madagascar, then Arizona, USA",clue:"A frog-like body with a short tail, then long hips and legs for jumping.",shows:"The frog body plan. The tail is lost after the tadpole stage, then a long jumping hip and legs appear. Prosalirus was found in Arizona.",art:null,cmp:"art/leg-frog.svg",cmpCap:"River frog leg today"},
 {id:"archae",name:"Archaeopteryx",age:150,per:"Jurassic",where:"Bavaria, Germany",clue:"Feathered wings with three clawed fingers and a long bony tail.",shows:"Arm bones that became a wing, but still with claws on three fingers and a long bony tail.",draw:{H:46,F:52,carp:2,claws:true,dig:[[10,8,6],[18,12,10,6],[16,10,8,6,5]]},cmp:"art/arm-bird.svg",cmpCap:"Rock pigeon wing today"},
 {id:"onycho",name:"Onychonycteris",age:52,per:"Eocene",where:"Green River Formation, Wyoming, USA",clue:"Very long fingers for a wing, with claws on all five.",shows:"An early bat that could fly, but still had claws on all five fingers.",draw:{H:44,F:66,carp:3,claws:true,thin:true,dig:[[8,6,5],[34,14,10],[38,16,12],[34,14,10],[30,12,9]]},cmp:"art/arm-bat.svg",cmpCap:"Big brown bat wing today"},
 {id:"siamo",name:"Siamogale melilutra",age:6,per:"Miocene",where:"Yunnan, China",clue:"A wolf-sized otter, known from its skull.",shows:"An otter skull: the same shape you read in Skull Detective, on an animal the size of a wolf.",art:null,cmp:"art/skull-otter.svg",cmpCap:"River otter skull today"},
 {id:"lucy",name:"Australopithecus afarensis (\"Lucy\")",age:3.2,per:"Pliocene",where:"Hadar, Ethiopia",clue:"Hip and leg bones built for walking upright.",shows:"Hip and leg bones for walking upright. Like us, no outside tail: just a {coccyx}, a {vestigial|vestigial} tail.",art:null,cmp:"art/leg-human.svg",cmpCap:"Human leg today"}
];
const SIX=["eustheno","tik","acan","hylo","archae","onycho"];
function limbSVG(d){
  // schematic forelimb from parameters, coloured by homology
  const parts=[], cap=(x1,y1,x2,y2,w,c)=>parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2a2233" stroke-width="${w+3}" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`);
  const k=2, sx=24, sy=44, hx=sx+d.H*k, hy=sy+d.H*k*.22;
  if(d.rays){ for(let i=-5;i<=5;i++){const a=i*.16; parts.push(`<line x1="${hx+d.F*k-10}" y1="${hy+10}" x2="${hx+d.F*k-10+Math.cos(a)*120}" y2="${hy+10+Math.sin(a)*120}" stroke="${HC.grey}" stroke-width="2.2"/>`);}
    parts.push(`<path d="M${sx} ${sy} Q ${hx} ${sy-30} ${hx+d.F*k+110} ${hy+10} Q ${hx} ${hy+50} ${sx} ${sy+16} Z" fill="rgba(185,177,163,.25)" stroke="#2a2233" stroke-width="1.5"/>`);}
  cap(sx,sy,hx,hy,11,HC.hum);
  const fx=hx+d.F*k, fy=hy+d.F*k*.12;
  cap(hx+4,hy-6,fx,fy-6,d.thin?8:7,HC.rad); cap(hx+4,hy+6,d.thin?hx+d.F*k*.45:fx,d.thin?hy+8:fy+6,d.thin?4:7,HC.uln);
  let ex=fx+8, ey=fy;
  if(d.rad){for(let i=0;i<d.rad;i++) cap(fx+6,fy-12+i*8,fx+20,fy-14+i*9,5,HC.grey); ex=fx+20;}
  if(d.carp){const n=d.carp; for(let i=0;i<n;i++) parts.push(`<circle cx="${fx+10+(i%2)*8}" cy="${fy-((n-1)*5)/2+i*5+(i%2?2:0)}" r="5" fill="${HC.carp}" stroke="#2a2233" stroke-width="1.5"/>`); ex=fx+20;}
  if(d.dig){const n=d.dig.length, spread=d.thin?1.3:1.05;
    d.dig.forEach((seg,i)=>{const a=(n===1?0:(i/(n-1)-.5)*spread); let x=ex, y=ey;
      seg.forEach((L,j)=>{const nx=x+Math.cos(a)*L*k, ny=y+Math.sin(a)*L*k; cap(x,y,nx,ny,j===0?5:4,j===0?HC.meta:HC.phal); x=nx+Math.cos(a)*2; y=ny+Math.sin(a)*2;});
      if(d.claws) parts.push(`<path d="M${x} ${y-3} L${x+Math.cos(a)*9} ${y+Math.sin(a)*9+2} L${x} ${y+3} Z" fill="#3b3140"/>`);});}
  return `<svg viewBox="0 0 330 150" role="img" aria-label="Schematic forelimb, bones colored by homology">${parts.join("")}</svg>`;
}
function explain(){
  const st=STATIONS[2]; let phase=0;
  const draw=()=>{ view.innerHTML=bar(st,["Same bones, different jobs","Homologous or analogous?","How bodies change over time","Dig for the evidence"][phase])+steps(["Same bones","Sort","Evolution","Dig"],phase)+`<div id="ex"></div>`; wireHome(); [same,sort,evo,dig][phase](); };
  const next=(label,to)=>`<p style="margin-top:12px"><button class="btn primary" id="ex-next">${label}</button></p>`;
  const wireNext=to=>{const b=$("#ex-next"); if(b) b.onclick=()=>{phase=to;draw();};};
  /* 1. same bones */
  async function same(){
    const ARMS=[["human","Human arm","grabs and throws"],["bat","Bat wing","flies"],["bird","Pigeon wing","flies"],["otter","Otter paw","swims and grips"]];
    const BONES=[["hum","humerus"],["rad","radius"],["uln","ulna"],["carp","carpals"],["meta","metacarpals"],["phal","phalanges"]];
    $("#ex").innerHTML=`<div class="panel stack"><p>${T("Four animals, four very different jobs. Now look inside. Tap a bone name to light it up in all four limbs at once.")}</p>
      <div class="bonebtns">${BONES.map(([c,n])=>`<button class="bb" data-b="${c}" style="--c:${HC[c]}">${n}</button>`).join("")}<button class="bb" data-b="all">Show all</button></div>
      <div class="armgrid">${ARMS.map(([a,n,j])=>`<figure class="tray"><div class="armsvg" id="arm-${a}"></div><figcaption><b>${n}</b> · ${j}</figcaption></figure>`).join("")}</div>
      <div id="ex-found" class="note">Tap all six bones to finish.</div></div>
      <div class="panel task" id="ex-why" hidden><p class="num">Think like a scientist</p><p>A wing, a flipper-like paw and a hand do totally different jobs. So why would they be built from the same bones, in the same order?</p>
      ${choiceList("ex-w",[["a","They inherited the bones from a shared ancestor, and the bones changed shape over time"],["b","Each animal needed the same bones, so they appeared separately in each one"],["c","It's a coincidence"]])}<div id="ex-wf"></div></div>`;
    for(const [a] of ARMS){ const box=$("#arm-"+a); box.innerHTML=await inlineSVG(`art/arm-${a}.svg`); const s=box.querySelector("svg"); if(!s) continue; s.removeAttribute("width"); s.removeAttribute("height");
      ["skin","muscles-and-vessels"].forEach(id=>{const g=s.querySelector("#"+id); if(g) g.style.display="none";}); }
    const seen=new Set();
    view.querySelector(".bonebtns").onclick=e=>{const b=e.target.closest(".bb"); if(!b) return; const k=b.dataset.b; view.querySelectorAll(".bb").forEach(x=>x.setAttribute("aria-pressed",x===b));
      view.querySelectorAll(".armsvg svg #bones *").forEach(el=>{const f=(el.getAttribute("fill")||"").toLowerCase(); if(!f||f==="none") return; el.style.opacity=(k==="all"||f===HC[k])?1:.12;});
      if(k!=="all"){seen.add(k); $("#ex-found").textContent=seen.size<6?`${seen.size} of 6 bones found in every limb.`:"Every bone is in every limb: same bones, same order, different shapes."; if(seen.size===6) $("#ex-why").hidden=false;}};
    $("#ex-w").onclick=e=>{const b=e.target.closest(".choice"); if(!b) return; const ok=b.dataset.v==="a"; b.classList.add(ok?"right":"wrong");
      $("#ex-wf").innerHTML=ok?`<div class="fb ok">${T("That's the big idea. Parts built from the same bones because they were inherited from a common ancestor are {homologous}. Over many generations, the bones were reshaped for new jobs. Scientists call this descent with modification: it's how evolution works.")}</div>${next("Next: homologous or analogous?")}`:`<div class="fb no">If each animal invented its own limb, would the bones line up this perfectly, one bone, then two, then wrist, then fingers?</div>`; wireNext(1);};
  }
  /* 2. sort */
  function sort(){
    const CARDS=[
      ["Bat wing bones and human arm bones","h","Same humerus, radius, ulna, carpals and phalanges. Both came from the same ancestor."],
      ["Bird wing and house fly wing","a","Both fly, but a fly's wing has no bones at all. It is made of a thin sheet of chitin. Same job, built separately."],
      ["River frog leg and human leg","h","Femur, tibia, fibula, ankle bones and toes, inherited from the first tetrapods."],
      ["Octopus eye and human eye","a","Both are camera-like eyes with a lens, but they evolved separately. The octopus is not a vertebrate, and its eye is wired differently."],
      ...(hi()?[["Otter tail and mosquitofish tail","h","Both are tails built on vertebrae, inherited from early vertebrates. The fish's tail ends in a fin; the otter's is a furry rudder."],
      ["A bird's wing and a bat's wing, as wings","a","Tricky! Their arm bones are homologous, but wings evolved separately in each line: feathers on a bird, skin stretched over long fingers on a bat. As wings, they're analogous."]]:[])];
    let done=0;
    $("#ex").innerHTML=`<div class="panel task"><p>${T("{homologous|Homologous} parts share bones from a common ancestor. {analogous|Analogous} parts do the same job but evolved separately. Sort each pair.")}</p>
      <div class="sortgrid">${CARDS.map((c,i)=>`<div class="sortcard" id="sc-${i}"><b>${c[0]}</b><div class="seg" role="group" aria-label="Sort ${c[0]}"><button data-i="${i}" data-v="h">Homologous</button><button data-i="${i}" data-v="a">Analogous</button></div><p class="note sx"></p></div>`).join("")}</div><div id="ex-sf"></div></div>`;
    $("#ex").onclick=e=>{const b=e.target.closest("[data-i]"); if(!b) return; const i=+b.dataset.i, c=CARDS[i], card=$("#sc-"+i); if(card.classList.contains("ok")) return;
      const ok=b.dataset.v===c[1]; b.setAttribute("aria-pressed","true"); card.classList.add(ok?"ok":"bad"); card.querySelector(".sx").textContent=(ok?"Yes. ":"Not quite. ")+c[2];
      if(!ok) setTimeout(()=>{card.classList.remove("bad"); b.setAttribute("aria-pressed","false");},900); else done++;
      if(done===CARDS.length){$("#ex-sf").innerHTML=`<div class="fb ok">All sorted! Homologies are clues to who is related. Analogies show that similar problems can have similar solutions.</div>${next("Next: watch a fin become an arm")}`; wireNext(2);} };
  }
  /* 3. evolution */
  function evo(){
    const K=[["eustheno","A lobe-finned fish swims in shallow Devonian streams. Inside its fin: one bone, then two."],["tik","Wrist bones appear. Its fin can prop the body up in shallow water."],["acan","Real fingers! But eight of them. It still lives mostly in water."],["hylo","Five clawed fingers, and a body that lives fully on land."]];
    const TIPS=[["human","Hand","grasping"],["otter","Webbed paw","swimming"],["bird","Wing","flying with feathers"],["bat","Wing","flying with skin between long fingers"]];
    let i=0;
    $("#ex").innerHTML=`<div class="cols"><div class="stack"><div class="tray morph"><div id="ev-pic"></div></div>
      <label class="note" for="ev-s"><b>Drag through time</b> from 385 million years ago to today.</label><input type="range" id="ev-s" min="0" max="${K.length+TIPS.length-1}" value="0">
      <div class="legend">${[["humerus","hum"],["radius","rad"],["ulna","uln"],["carpals","carp"],["metacarpals","meta"],["phalanges","phal"]].map(([n,c])=>`<span><i style="background:${HC[c]}"></i>${n}</span>`).join("")}</div></div>
      <div class="stack"><div class="panel task"><h3 id="ev-n"></h3><p id="ev-t"></p><p class="note" id="ev-same"></p></div>
      <div class="panel task"><p class="num">How does it happen?</p><p>${T("In every generation, animals vary a little, and they pass their bones to their offspring. When a slightly different limb helped an animal survive and have young in its {habitat|environment}, more of the next generation had that shape. Repeat for millions of years, and a fin becomes a wing, a paw or a hand. The bones stay; their shapes change.")}</p>
      <p>${T("Sometimes a part loses its job and shrinks instead. Your tailbone, the {coccyx}, is a {vestigial|vestigial} tail.")}</p><figure class="tray" style="margin:0"><img src="art/tail-human.svg" alt="Human coccyx" style="max-height:120px;margin:auto"><figcaption style="text-align:center;font-size:.8rem">Human coccyx: a few small, fused tail vertebrae</figcaption></figure>
      ${hi()?`<p class="num">Check</p><p>Which statement is true?</p>${choiceList("ev-q",[["a","An individual animal changes its bones during its life because it needs them"],["b","Populations change over many generations as helpful inherited traits become more common"],["c","Evolution has a goal, like making the perfect wing"]])}`:`<p class="num">Check</p><p>What stayed the same from the fish fin to your hand?</p>${choiceList("ev-q",[["b","The humerus, radius and ulna"],["a","The fin rays"],["c","The number of fingers"]])}`}<div id="ev-qf"></div></div></div></div>`;
    const paint=()=>{ let pic,name,text; if(i<K.length){const f=FOSSILS.find(z=>z.id===K[i][0]); pic=f.draw?limbSVG(f.draw):`<img src="${f.art}" alt="">`; name=`${f.name} · ${f.age} million years ago`; text=K[i][1];}
      else {const [a,n,j]=TIPS[i-K.length]; pic=`<img src="art/arm-${a}.svg" alt="">`; name=`Today: ${n}`; text=`The same bones, reshaped for ${j}.`;}
      const box=$("#ev-pic"); box.classList.remove("fade"); void box.offsetWidth; box.innerHTML=pic; box.classList.add("fade"); $("#ev-n").textContent=name; $("#ev-t").textContent=text;
      $("#ev-same").textContent=i===0?"New: humerus, radius, ulna.":"Still there: humerus, radius, ulna"+(i>=1?", wrist bones":"")+(i>=2?", digits":"")+"."; };
    $("#ev-s").oninput=e=>{i=+e.target.value;paint();}; paint();
    $("#ev-q").onclick=e=>{const b=e.target.closest(".choice"); if(!b) return; const ok=b.dataset.v==="b"; b.classList.add(ok?"right":"wrong");
      $("#ev-qf").innerHTML=ok?`<div class="fb ok">${hi()?"Right. Individuals don't evolve; populations do, over many generations, through natural selection.":"Yes! Those three bones have been passed down for 385 million years."}</div>${next("Next: dig for the fossil evidence")}`:`<div class="fb no">${b.dataset.v==="a"&&hi()?"An animal can't change the bones it inherited. What changes over generations?":"Drag through time again and watch which colors stay."}</div>`; wireNext(3);};
  }
  /* 4. dig */
  function dig(){
    const set=FOSSILS.filter(f=>hi()||SIX.includes(f.id)).sort((a,b)=>a.age-b.age); // youngest first (top)
    const found=new Set(); const LH=hi()?64:84;
    const ROCK=["#c9b28f","#b89a74","#a88b69","#9b7e5f","#8d7257","#7f6750","#735c48","#6a5442","#614c3c","#584536","#4f3e31"];
    $("#ex").innerHTML=`<div class="cols"><div class="stack"><div class="panel stack"><p>${T("Brush away the rock to find a fossil in every layer. Deeper {layer} are older, so the bottom holds the oldest fossil.")}</p>
      <div class="dig" id="dg" style="height:${set.length*LH}px">${set.map((f,i)=>`<div class="band" style="top:${i*LH}px;height:${LH}px;background:${ROCK[i%ROCK.length]}33"><span class="bandlab" id="bl-${f.id}">?</span>
        <div class="fos" id="fo-${f.id}" style="left:${18+((i*37)%55)}%;height:${LH-14}px">${f.draw?limbSVG(f.draw):f.art?`<img src="${f.art}" alt="">`:f.cmp?`<img src="${f.cmp}" alt="">`:`<svg viewBox="0 0 120 50"><path d="M5 25 C30 5 80 5 110 25 C80 45 30 45 5 25 Z" fill="#d8c6a6" stroke="#2a2233" stroke-width="2"/><line x1="15" y1="22" x2="105" y2="24" stroke="#2a2233" stroke-width="2"/></svg>`}</div></div>`).join("")}
        <canvas id="dg-c"></canvas></div><p class="note">Drag to brush. <button class="btn" id="dg-drill" style="padding:2px 10px">Use the rock drill</button> clears the next layer if you get tired.</p></div></div>
      <div class="stack"><div class="panel stack"><h3>Timeline <span class="note" id="dg-n">0 of ${set.length} found</span></h3><div id="dg-tl" class="tl"></div><div id="dg-card"></div></div></div></div>
      <div class="panel stack" style="margin-top:16px" id="dg-after" hidden><h3>Where the shared bones show up</h3><div id="ex-tree"></div><div id="ex-detail"></div><div id="ex-cer"></div></div>`;
    const cv=$("#dg-c"), box=$("#dg"), ctx=cv.getContext("2d"); const W=box.clientWidth, H=box.clientHeight, dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=W*dpr; cv.height=H*dpr; ctx.scale(dpr,dpr);
    set.forEach((f,i)=>{ctx.fillStyle=ROCK[i%ROCK.length]; ctx.fillRect(0,i*LH,W,LH); for(let n=0;n<70;n++){ctx.fillStyle=`rgba(${n%2?255:40},${n%2?240:30},${n%2?220:20},${.08+Math.random()*.1})`; ctx.beginPath(); ctx.arc(Math.random()*W,i*LH+Math.random()*LH,1+Math.random()*3,0,7); ctx.fill();}
      ctx.fillStyle="rgba(0,0,0,.18)"; ctx.fillRect(0,i*LH+LH-2,W,2);});
    ctx.globalCompositeOperation="destination-out";
    const check=()=>{ set.forEach(f=>{ if(found.has(f.id)) return; const el=$("#fo-"+f.id), br=box.getBoundingClientRect(), r=el.getBoundingClientRect();
      const x=Math.max(0,r.left-br.left), y=r.top-br.top, w=Math.min(r.width,W-x), h=r.height; if(w<4) return; const d=ctx.getImageData(x*dpr,y*dpr,w*dpr,h*dpr).data; let clear=0,n=0; for(let k=3;k<d.length;k+=4*16){n++; if(d[k]<40) clear++;} if(clear/n>0.5) reveal(f); }); };
    const reveal=f=>{ found.add(f.id); const i=set.indexOf(f); ctx.clearRect(0,i*LH,W,LH); $("#fo-"+f.id).classList.add("found"); $("#bl-"+f.id).textContent=`${f.ageLabel||f.age} mya · ${f.per}`;
      $("#dg-n").textContent=`${found.size} of ${set.length} found`;
      $("#dg-tl").innerHTML=set.filter(z=>found.has(z.id)).map(z=>`<button class="tlrow" data-fz="${z.id}"><span class="age">${z.ageLabel||z.age} mya</span><b>${z.name}</b></button>`).join("");
      showCard(f); if(found.size===set.length) finish(); };
    const showCard=f=>{ $("#dg-card").innerHTML=`<div class="tray stack"><h3 style="color:#2a2233">${f.name}</h3><p style="color:#2a2233">${T(f.shows)}</p><p class="note" style="color:#5b5266">${f.where}</p></div>`; };
    $("#dg-tl").onclick=e=>{const b=e.target.closest("[data-fz]"); if(b) showCard(FOSSILS.find(z=>z.id===b.dataset.fz));};
    let down=false, last=0;
    const brush=e=>{const r=cv.getBoundingClientRect(); ctx.beginPath(); ctx.arc(e.clientX-r.left,e.clientY-r.top,hi()?20:26,0,7); ctx.fill(); const now=performance.now(); if(now-last>120){last=now; check();}};
    cv.addEventListener("pointerdown",e=>{down=true; cv.setPointerCapture(e.pointerId); brush(e);}); cv.addEventListener("pointermove",e=>{if(down) brush(e);}); cv.addEventListener("pointerup",()=>{down=false; check();});
    $("#dg-drill").onclick=()=>{const f=set.find(z=>!found.has(z.id)); if(f) reveal(f);};
    function finish(){ $("#dg-after").hidden=false; tree(set); if(!S.earned["fin-tik"]){ earn("fin-tik","Explain"); $("#dg-card").insertAdjacentHTML("beforeend",`<div class="earn" style="margin-top:10px"><img src="art/fin-tik.svg" alt=""><div><b>New part: Tiktaalik fin</b><br><span class="note">A fin that can prop you up on the bank.</span></div></div>`);} S.done.explain=true; save(); }
  }
  /* dated tree */
  function tree(set){
    const W=900,H=340,X=t=>40+(W-150)*(1-Math.sqrt(t/540));
    const tips=[["Mosquitofish",0],["River frog",1],["Green anole",2],["Rock pigeon",3],["Big brown bat",4],["River otter",5],["Human",6]], Y=i=>30+i*44;
    let g=`<g font-family="Nunito,system-ui,sans-serif" font-size="12" fill="#2a2233">`;
    [500,400,300,200,100,50,10].forEach(t=>{g+=`<line x1="${X(t)}" y1="12" x2="${X(t)}" y2="${H-24}" stroke="#2a2233" stroke-opacity=".08"/><text x="${X(t)}" y="${H-8}" text-anchor="middle" font-size="11">${t}</text>`;});
    const E=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1} V${y2} H${x2}" fill="none" stroke="#2a2233" stroke-width="3"/>`;
    const n6=[80,(Y(4)+Y(5))/2], n5=[90,(n6[1]+Y(6))/2], n4=[280,(Y(2)+Y(3))/2], n3=[320,(n4[1]+n5[1])/2], n2=[350,(Y(1)+n3[1])/2], n1=[425,(Y(0)+n2[1])/2]; const P=n=>[X(n[0]),n[1]];
    g+=`<path d="M${X(540)} ${n1[1]} H${X(425)}" stroke="#2a2233" stroke-width="3"/>`+E(...P(n1),X(0),Y(0))+E(...P(n1),...P(n2))+E(...P(n2),X(0),Y(1))+E(...P(n2),...P(n3))+E(...P(n3),...P(n4))+E(...P(n3),...P(n5))+E(...P(n4),X(0),Y(2))+E(...P(n4),X(0),Y(3))+E(...P(n5),...P(n6))+E(...P(n5),X(0),Y(6))+E(...P(n6),X(0),Y(4))+E(...P(n6),X(0),Y(5));
    tips.forEach(([n,i])=>{g+=`<text x="${X(0)+8}" y="${Y(i)+4}" font-weight="800">${n}</text>`;});
    g+=`<text x="${X(0)}" y="${H-8}" font-size="11" text-anchor="middle">now</text>`;
    const onY={haiko:n1[1],guiyu:n1[1],eustheno:n2[1],tik:n2[1],acan:n2[1],hylo:n4[1],frogs:Y(1),archae:Y(3),onycho:Y(4),siamo:Y(5),lucy:Y(6)};
    const shown=[...set].sort((a,b)=>b.age-a.age);
    shown.forEach((f,i)=>{const x=X(f.age), y=onY[f.id], dy=[-18,18,-36,36][i%4];
      g+=`<g data-f="${f.id}" tabindex="0" role="button" aria-label="${f.name}" style="cursor:pointer"><line x1="${x}" y1="${y}" x2="${x}" y2="${y+dy}" stroke="#2a2233" stroke-width="2"/><circle cx="${x}" cy="${y+dy}" r="10" fill="#ffd23f" stroke="#2a2233" stroke-width="2.5"/><text x="${x}" y="${y+dy+4}" text-anchor="middle" font-weight="800" font-size="11">${i+1}</text></g>`;});
    $("#ex-tree").innerHTML=`<div class="tray treebox"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolutionary tree over time with fossils on their branches">${g}</g></svg></div>
      <p class="note">${T("An {cladogram} with time running left to right (millions of years ago, square-root scale). Each fossil sits on the branch it belongs to. Branch-split ages are approximate.")}</p>
      <ol class="fzlist">${shown.map(f=>`<li><button class="linkish" data-f="${f.id}">${f.name}</button> · ${f.ageLabel||f.age} mya</li>`).join("")}</ol>`;
    const show=id=>{const f=FOSSILS.find(z=>z.id===id); const left=f.draw?limbSVG(f.draw):f.art?`<img src="${f.art}" alt="">`:`<div style="padding:20px;text-align:center;font-weight:700">${f.id==="haiko"?"No limbs yet: a notochord and a tail.":plain(f.clue)}</div>`;
      $("#ex-detail").innerHTML=`<div class="tray stack"><h3 style="color:#2a2233">${f.name} <span style="font-weight:500;font-size:.9rem">· ${f.ageLabel||f.age} million years ago · ${f.where}</span></h3><p style="color:#2a2233">${T(f.shows)}</p>
        <div class="pair"><figure>${left}<figcaption>${f.draw?"Diagram: bones colored to match":f.art?"From the Chimera garage":"What the fossil shows"}</figcaption></figure>${f.cmp?`<figure><img src="${f.cmp}" alt="${f.cmpCap}"><figcaption>${f.cmpCap}</figcaption></figure>`:`<figure><figcaption>${f.cmpCap}</figcaption></figure>`}</div></div>`;};
    view.querySelectorAll("#ex-tree [data-f]").forEach(el=>{el.addEventListener("click",()=>show(el.dataset.f)); el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();show(el.dataset.f);}});});
    show("tik");
    $("#ex-cer").innerHTML=hi()?`<div class="task" style="margin-top:12px"><p class="num">Claim, evidence, reasoning</p><label for="ex-r">${T("Where did the bat's wing bones come from? Use two fossils and one homology as {evidence}.")}</label>
      <textarea id="ex-r" placeholder="Claim: The bat's wing bones were inherited from... Evidence: Eusthenopteron already had... Reasoning: ..."></textarea><p><button class="btn" id="ex-save">Save to notebook</button></p></div>`:
      `<div class="task" style="margin-top:12px"><p class="num">What pattern do you see?</p>${choiceList("ex-q",[["1","Going up through the rock, fins come first, then wrists, then fingers, then wings"],["0","All the animals appear in the rock at the same time"]])}<div id="ex-qf"></div></div>`;
    const sv=$("#ex-save"); if(sv) sv.onclick=()=>{const v=$("#ex-r").value.trim(); if(v.length<10) return; S.cer["Shared Bones: where did the bat's wing bones come from?"]=v; save(); sv.textContent="Saved";};
    const q=$("#ex-q"); if(q) q.onclick=e=>{const b=e.target.closest(".choice"); if(!b) return; const ok=b.dataset.v==="1"; b.classList.add(ok?"right":"wrong");
      $("#ex-qf").innerHTML=ok?`<div class="fb ok">${T("Yes. The order of fossils in the rock matches the order the bones appear. That pattern is evidence for evolution.")}</div>`:`<div class="fb no">Look at the ages on your timeline. Did they all live at once?</div>`;};
  }
  draw();
}

/* ---------- TEST ---------- */
const PARTS={
 arm:{label:"Forelimb",opts:[
  ["otter","River otter","Webbed paw; humerus, radius, ulna, five digits. Paddles and grips.",{swim:3,climb:1,run:2}],
  ["lizard","Green anole","Five clawed fingers with toe pads. Grips bark.",{climb:3,run:2}],
  ["frog","River frog","Fused radio-ulna, four fingers. Catches a landing.",{swim:1,climb:1,run:1}],
  ["bird","Rock pigeon","Wing: long ulna, fused hand bones, three digits. Made for flying, not walking.",{run:1}],
  ["bat","Big brown bat","Wing: long radius, four long fingers and a clawed thumb.",{climb:2}],
  ["human","Human","Five fingers with an opposable thumb. Grasps and climbs.",{swim:1,climb:2,run:1}],
  ["tik","Tiktaalik fin","Humerus, radius, ulna and wrist bones inside a fin. Swims and props itself up.",{swim:2,climb:2},"fin-tik"]]},
 leg:{label:"Hind limb",opts:[
  ["otter","River otter","Big webbed hind feet push through water.",{swim:3,run:2,climb:1}],
  ["lizard","Green anole","Long fourth toe, claws and pads. Climbs and sprints.",{climb:3,run:2,swim:1}],
  ["bird","Rock pigeon","Tibiotarsus and tarsometatarsus. A quick walker.",{run:3,climb:1}],
  ["bat","Big brown bat","Rotated legs with hooked claws for hanging.",{climb:2}],
  ["human","Human","Long femur, knee cap, arched foot. Built for running.",{run:3,swim:1,climb:1}],
  ["frog","River frog","Long femur, fused tibiofibula, webbed toes. Jumps and kicks.",{swim:3,climb:2,run:2},"leg-frog"]]},
 tail:{label:"Tail",opts:[
  ["fish","Mosquitofish","Tail fin on a muscular tail. Pure swimming power.",{swim:3}],
  ["otter","River otter","Thick tapering tail works like a rudder.",{swim:2}],
  ["lizard","Green anole","Long tail for balance on branches.",{climb:1,run:1}],
  ["bird","Rock pigeon","Pygostyle holding the tail feathers. Steers in the air.",{}],
  ["bat","Big brown bat","Tail inside the tail membrane.",{}],
  ["frog","River frog","No outside tail: the urostyle is inside the hips.",{}],
  ["human","Human","Coccyx: a vestigial tail. No help at all!",{}]]},
 skull:{label:"Skull",opts:[
  ["otter","River otter","Flat, wide skull with strong crushing teeth.",{swim:1,bite:2}],
  ["lizard","Green anole","Small pointed teeth for insects.",{bite:1}],
  ["bird","Rock pigeon","Toothless beak for seeds.",{bite:1}],
  ["bat","Big brown bat","Sharp teeth for crunching beetles.",{bite:1}],
  ["human","Human","Big braincase, small jaws.",{bite:1}],
  ["frog","River frog","Wide mouth; swallows prey whole.",{bite:0}],
  ["fish","Mosquitofish","Upturned mouth for snapping insects at the surface.",{bite:0}],
  ["fisher","Fisher","Big, strong skull with a sagittal crest for a huge bite muscle.",{bite:3},"skull-fisher"]]}
};
const ZT={swim:["Pond","#9fd3f2"],climb:["Tree trunk","#b48a62"],run:["Meadow","#b7e08a"],bite:["Nut pile","#e9cf9a"]};
const MISSIONS=[
 {name:"River run",say:"Swim the pond, cross the creek, climb the bank, and sprint home.",z:["swim","swim","climb","run"]},
 {name:"Treetop dash",say:"Race across the meadow and up two trees to the nest.",z:["run","climb","climb","run"]},
 {name:"Nut feast",say:"Crack the hardest nuts in the forest before the mink does.",z:["run","bite","climb","bite"]}
];
const MYST={swim:4,climb:3,run:4,bite:2};
const imgFor=(slot,id)=>id==="fisher"?"art/ct-fisher.webp":id==="tik"?"art/fin-tik.svg":`art/${slot}-${id}.svg`;
const chimeraSVG=pick=>`<div class="chim"><img class="c-tail" src="${imgFor("tail",pick.tail)}" alt=""><img class="c-leg" src="${imgFor("leg",pick.leg)}" alt="">
  <svg class="c-body" viewBox="0 0 100 60" aria-hidden="true"><ellipse cx="50" cy="30" rx="46" ry="24" fill="#8a6a52" stroke="#2a2233" stroke-width="3"/><ellipse cx="54" cy="36" rx="30" ry="12" fill="#b69277" opacity=".6"/></svg>
  <img class="c-arm" src="${imgFor("arm",pick.arm)}" alt=""><img class="c-skull" src="${imgFor("skull",pick.skull)}" alt=""></div>`;
function test(){
  const st=STATIONS[3]; const pick={arm:"otter",leg:"otter",tail:"otter",skull:"otter"}; let round=0, stars=[0,0,0], guess=null, swapLeft=Infinity, raced=false;
  const avail=o=>!o[4]||S.earned[o[4]];
  view.innerHTML=bar(st,"Three-race challenge")+`<div class="cols"><div class="stack">
      <div class="panel stack"><div class="garage tray" id="te-chim"></div>
      <div class="slots">${Object.entries(PARTS).map(([k,p])=>`<div class="slot"><label class="note" for="sl-${k}"><b>${p.label}</b></label>
        <select id="sl-${k}">${p.opts.map(o=>`<option value="${o[0]}" ${avail(o)?"":"disabled"}>${o[1]}${avail(o)?"":" (earn it)"}</option>`).join("")}</select><p class="spec" id="sp-${k}"></p></div>`).join("")}</div>
      <p class="note" id="te-lock"></p></div></div>
    <div class="stack"><div class="panel task" id="te-m"></div></div></div>
    <div class="panel task" style="margin-top:16px"><div class="race" id="te-track"></div><div id="te-res"></div></div>`;
  wireHome();
  const locked=Object.values(PARTS).flatMap(p=>p.opts).filter(o=>!avail(o)).map(o=>o[1]);
  $("#te-lock").textContent=locked.length?`Earn these at the other stations: ${locked.join(", ")}.`:"All earned parts unlocked.";
  const paintChim=()=>{$("#te-chim").innerHTML=chimeraSVG(pick); Object.keys(PARTS).forEach(k=>{const o=PARTS[k].opts.find(o=>o[0]===pick[k]); $("#sp-"+k).textContent=o[2];});};
  Object.keys(PARTS).forEach(k=>{$("#sl-"+k).value=pick[k]; $("#sl-"+k).onchange=e=>{ if(swapLeft<=0){e.target.value=pick[k];return;} pick[k]=e.target.value; if(swapLeft!==Infinity){swapLeft--; lockSelects();} paintChim();};});
  const lockSelects=()=>Object.keys(PARTS).forEach(k=>$("#sl-"+k).disabled=swapLeft<=0);
  const track=()=>{const m=MISSIONS[round]; $("#te-track").innerHTML=m.z.map(z=>`<div class="zone z-${z}" style="background:${ZT[z][1]}"><span>${ZT[z][0]}</span></div>`).join("")+`<div class="racer" id="r-you">${chimeraSVG(pick)}</div><div class="racer myst" id="r-mys"><img src="art/mink.jpg" alt="American mink"><b>Mink</b></div>`;};
  const paintMission=keep=>{const m=MISSIONS[round];
    $("#te-m").innerHTML=`<p class="num">Race ${round+1} of 3 · ${m.name}</p><p>${m.say}</p>${round===0?`<div class="rival"><img src="art/mink.jpg" alt="American mink"><p class="note" style="margin:0"><b>Your rival: the American mink</b> (<i>Neogale vison</i>), a real animal, not a chimera. Partly webbed toes for swimming, sharp claws for climbing, a long bendy spine for running, and a strong bite. Can your chimera beat it?<br><span class="credit">Photo: Jonn Leffmann, <a href="https://creativecommons.org/licenses/by/3.0" target="_blank" rel="noopener">CC BY 3.0</a>, via Wikimedia Commons</span></p></div>`:""}<p class="stars">${stars.map((s,i)=>`<span title="Race ${i+1}">${"★".repeat(s)}${"☆".repeat(3-s)}</span>`).join(" ")}</p>
      ${round>0?`<p class="note">${swapLeft>0?"Pit stop: you may swap one part before this race.":"Part swapped. Ready to race."}</p>`:`<p class="note">Pick any parts you like for the first race.</p>`}
      <p><b>${hi()?"Predict: where will your chimera lose the most time to the mink?":"Guess: where will your chimera be slowest?"}</b></p>
      <div class="seg" role="group" aria-label="Prediction">${[...new Set(m.z)].map(z=>`<button aria-pressed="${guess===z}" data-g="${z}">${ZT[z][0]}</button>`).join("")}</div>
      <p style="margin-top:10px"><button class="btn primary" id="te-go">Race!</button></p>`;
    $("#te-m").querySelector(".seg").onclick=e=>{const b=e.target.closest("[data-g]"); if(!b) return; guess=b.dataset.g; $("#te-m").querySelectorAll("[data-g]").forEach(x=>x.setAttribute("aria-pressed",x===b));};
    $("#te-go").onclick=race; if(!keep) track();};
  function race(){
    const m=MISSIONS[round]; const stat={swim:0,climb:0,run:0,bite:0}; Object.keys(PARTS).forEach(k=>{const o=PARTS[k].opts.find(o=>o[0]===pick[k]); for(const s in o[3]) stat[s]+=o[3][s];});
    const time=v=>10/(1+v*.55), you=m.z.map(z=>time(stat[z])), mys=m.z.map(z=>time(MYST[z])); const tot=a=>a.reduce((x,y)=>x+y,0), TY=tot(you), TM=tot(mys);
    track(); $("#te-go").disabled=true; Object.keys(PARTS).forEach(k=>$("#sl-"+k).disabled=true);
    const rY=$("#r-you"), rM=$("#r-mys"), tr=$("#te-track"), wpx=tr.clientWidth-rY.offsetWidth-8;
    const posAt=(arr,t)=>{let acc=0; for(let i=0;i<4;i++){if(t<acc+arr[i]) return [(i+(t-acc)/arr[i])/4,i]; acc+=arr[i];} return [1,3];};
    const dur=Math.max(TY,TM), speed=matchMedia("(prefers-reduced-motion: reduce)").matches?1e9:dur/5000; let t0=null;
    const step=ts=>{if(t0===null) t0=ts; const t=(ts-t0)*speed; const [py,zy]=posAt(you,t), [pm,zm]=posAt(mys,t);
      rY.style.transform=`translateX(${py*wpx}px)`; rY.dataset.z=m.z[zy]; rM.style.transform=`translateX(${pm*wpx}px)`; rM.dataset.z=m.z[zm]; if(t<dur) requestAnimationFrame(step); else done();};
    requestAnimationFrame(step);
    function done(){ const ratio=you.map((v,i)=>v/mys[i]); const worst=m.z[ratio.indexOf(Math.max(...ratio))]; const win=TY<TM;
      let s=(win?1:0)+(TY<TM*0.85?1:0)+(guess===worst?1:0); stars[round]=Math.max(stars[round],s); raced=true;
      const weak=Object.entries(stat).filter(([k])=>m.z.includes(k)).sort((a,b)=>a[1]-b[1])[0][0];
      const tip={swim:"webbed feet, a fish tail fin, or a flat otter head",climb:"claws and toe pads, like the anole's, or the frog's grippy legs",run:"long legs with a long femur, like the human's or pigeon's",bite:"a skull with room for a big temporalis muscle"}[weak];
      $("#te-res").innerHTML=`<div class="fb ${win?"ok":"no"}">${win?"You beat the mink!":"The mink won this time."} You: ${TY.toFixed(1)} s · Mink: ${TM.toFixed(1)} s · ${"★".repeat(s)}${"☆".repeat(3-s)}</div>
        <div style="overflow-x:auto"><table class="restable"><thead><tr><th>Stretch</th><th>Your stat</th><th>You</th><th>Mink</th></tr></thead><tbody>${m.z.map((z,i)=>`<tr${z===worst?' class="worst"':""}><td>${ZT[z][0]}</td><td class="n">${stat[z]}</td><td class="n">${you[i].toFixed(1)} s</td><td class="n">${mys[i].toFixed(1)} s</td></tr>`).join("")}</tbody></table></div>
        <p>${guess?(guess===worst?`Your prediction was right: the ${ZT[worst][0].toLowerCase()} was your slowest stretch. ★`:`You predicted the ${ZT[guess][0].toLowerCase()}, but you lost the most time at the ${ZT[worst][0].toLowerCase()}.`):""} ${T(`To get faster at the ${ZT[weak][0].toLowerCase()}, look for ${tip}.`)}</p>
        ${pick.tail==="human"?`<p class="fb no">${T("Your human tail did nothing. The {coccyx} is a {vestigial|vestigial} tail.")}</p>`:""}
        ${hi()?`<label for="te-r">${T("Explain one result with the bones: which part helped or hurt, and why? ({claim}, {evidence}, {reasoning})")}</label><textarea id="te-r" placeholder="My chimera lost time on the tree trunk because..."></textarea><p><button class="btn" id="te-save">Save to notebook</button></p>`:""}
        <p style="margin-top:8px">${round<2?`<button class="btn sun" id="te-again">Try this race again</button> <button class="btn primary" id="te-nextr">Pit stop, then race ${round+2}</button>`:`<button class="btn sun" id="te-again">Try this race again</button> <b>Total: ${stars.reduce((a,b)=>a+b,0)} of 9 stars</b>`}</p>`;
      const sv=$("#te-save"); if(sv) sv.onclick=()=>{const v=$("#te-r").value.trim(); if(v.length<10) return; S.cer[`Build-a-Chimera: ${m.name}`]=v; save(); sv.textContent="Saved";};
      $("#te-again").onclick=()=>{swapLeft=round===0?Infinity:1; lockSelects(); guess=null; paintMission(); $("#te-res").innerHTML="";};
      const nx=$("#te-nextr"); if(nx) nx.onclick=()=>{round++; swapLeft=1; lockSelects(); guess=null; paintMission(); $("#te-res").innerHTML="";};
      if(round===2){S.done.test=true; save();}
      paintMission(true); $("#te-go").disabled=true; }
  }
  paintChim(); paintMission();
}

/* ---------- router ---------- */
/* ---------- FIELD NOTEBOOK, FINAL PAGE: anatomy plates ----------
   A journal-style figure: an uncolored line drawing with numbered leader lines.
   Pick a color and tap a structure to color it; pick a term and tap a blank to label it.
   Structures marked hi:1 are added for grades 6-8. a = where the leader line touches the
   drawing (drawing coordinates, viewBox 0 0 420 220); side = which edge its label sits on. */
const PLATES={
  tadpole:{fig:"Plate 1",stage:2,title:"River frog tadpole",sci:"Lithobates heckscheri",view:"lateral view (left side), cleared to show the organs. The hind limbs are growing; the forelimbs are still under the skin.",cm:38,
    parts:[
      {id:"brain",name:"brain",a:[86,78],side:"top"},
      {id:"eye",name:"eye",a:[60,96],side:"left"},
      {id:"gills",name:"gills",a:[100,104],side:"left",def:"Feathery organs that take oxygen out of the water."},
      {id:"heart",name:"heart",a:[92,140],side:"left"},
      {id:"gut",name:"intestine",a:[172,134],side:"bottom",def:"The long, coiled tube that digests algae."},
      {id:"legs",name:"hind limb",a:[196,170],side:"bottom",def:"The back leg. It grows first, before the front legs."},
      {id:"muscle",name:"tail muscle",a:[300,113],side:"bottom",def:"Blocks of muscle that bend the tail to swim."},
      {id:"tail",name:"tail fin",a:[340,68],side:"top",def:"Thin skin above and below the tail muscle that pushes on the water."},
      {id:"cord",name:"spinal cord",a:[240,89],side:"top",hi:1,def:"A bundle of nerves that carries messages between the brain and the body."},
      {id:"noto",name:"notochord",a:[400,102],side:"right",hi:1,def:"A stiff rod that holds the tadpole's body straight. A backbone replaces it in the frog."},
      {id:"arms",name:"forelimb",a:[130,148],side:"bottom",hi:1,def:"The front leg, folded up under the skin until it pops out."}]},
  frog:{fig:"Plate 2",stage:4,title:"Adult river frog",sci:"Lithobates heckscheri",view:"lateral view (left side), cleared to show the organs, sitting with the legs folded to jump.",cm:18,z:1.45,dx:-5,dy:-87,
    parts:[
      {id:"brain",name:"brain",a:[84,84],side:"top"},
      {id:"eye",name:"eye",a:[60,74],side:"left"},
      {id:"tympanum",name:"tympanum",a:[98,104],side:"left",def:"The round eardrum behind a frog's eye. It picks up sound."},
      {id:"lungs",name:"lungs",a:[150,97],side:"top",def:"Air sacs that take in oxygen from the air. They replace the gills."},
      {id:"heart",name:"heart",a:[90,140],side:"left"},
      {id:"gut",name:"intestine",a:[168,136],side:"right",def:"Much shorter than the tadpole's, because insects are easy to digest."},
      {id:"legs",name:"hind limb",a:[196,170],side:"right"},
      {id:"arms",name:"forelimb",a:[112,166],side:"bottom"},
      {id:"noto",name:"vertebral column",a:[196,102],side:"right",hi:1,def:"The backbone: a chain of small bones called vertebrae. It ends in a rod called the urostyle."},
      {id:"cord",name:"spinal cord",a:[132,82],side:"top",hi:1,def:"A bundle of nerves that carries messages between the brain and the body."}]}
};
const PAL=[["#ffd23f","yellow"],["#ff9a52","orange"],["#ff5c7a","red"],["#f6a5b5","pink"],["#c99aff","purple"],["#7fd1ff","sky blue"],["#3f6fbf","blue"],["#8fbf3f","green"],["#6b8a3a","olive"],["#8a6a44","brown"],["#f3e7cf","bone"],["#6e6a75","gray"]];
const plateParts=k=>PLATES[k].parts.filter(p=>!p.hi||hi()).map(p=>p.id);
function plateState(k){ S.plates=S.plates||{}; return S.plates[k]=S.plates[k]||{c:{},l:{}}; }
let plateKey="tadpole", paint="#ffd23f", pickWord=null, pickSlot=null;
function plate(){
  const P=PLATES[plateKey], st=plateState(plateKey), parts=P.parts.filter(p=>!p.hi||hi()), W=760, H=372, Z=P.z||1, OX=170+(P.dx||0), OY=66+(P.dy||0), AX=p=>OX+p.a[0]*Z, AY=p=>OY+p.a[1]*Z;
  const name=id=>parts.find(p=>p.id===id).name;
  // label blanks: spread each side's blanks along that edge, in the order of their anchors
  const sides={top:[],bottom:[],left:[],right:[]}; parts.forEach(p=>sides[p.side].push(p));
  const slot={}, SW=136, SH=30;
  sides.top.sort((a,b)=>a.a[0]-b.a[0]).forEach((p,i,arr)=>{slot[p.id]=[140+(i+.5)*(480/arr.length)-SW/2,6];});
  sides.bottom.sort((a,b)=>a.a[0]-b.a[0]).forEach((p,i,arr)=>{slot[p.id]=[150+(i+.5)*(600/arr.length)-SW/2,H-SH-6];});
  sides.left.sort((a,b)=>a.a[1]-b.a[1]).forEach((p,i,arr)=>{slot[p.id]=[6,60+(i+.5)*(240/arr.length)-SH/2];});
  sides.right.sort((a,b)=>a.a[1]-b.a[1]).forEach((p,i,arr)=>{slot[p.id]=[W-SW-6,60+(i+.5)*(240/arr.length)-SH/2];});
  const num={}; [...sides.top,...sides.right,...sides.bottom.slice().reverse(),...sides.left.slice().reverse()].forEach((p,i)=>num[p.id]=i+1);
  const lines=parts.map(p=>{const [sx,sy]=slot[p.id], ax=AX(p), ay=AY(p);
    const ex=p.side==="left"?sx+SW:p.side==="right"?sx:Math.max(sx+12,Math.min(sx+SW-12,ax)), ey=p.side==="top"?sy+SH:p.side==="bottom"?sy:sy+SH/2;
    return `<path d="M ${ex} ${ey} L ${ax} ${ay}" stroke="#2a2233" stroke-width="1.4" fill="none"/>`;}).join("");
  const dots=parts.map(p=>`<circle cx="${AX(p)}" cy="${AY(p)}" r="3.2" fill="#2a2233" stroke="#fffdf6" stroke-width="1"/>`).join("");
  const slots=parts.map(p=>{const [x,y]=slot[p.id], done=st.l[p.id];
    return `<g class="slot${pickSlot===p.id?" sel":""}" data-slot="${p.id}" role="button" tabindex="0" aria-label="Label ${num[p.id]}${done?": "+p.name:", blank"}"><rect x="${x}" y="${y}" width="${SW}" height="${SH}" rx="6" fill="#fffdf6" stroke="#2a2233" stroke-width="2" ${done?"":'stroke-dasharray="5 4"'}/>
      <text x="${x+10}" y="${y+20}" font-family="Georgia,serif" font-size="14" font-weight="700" fill="#2a2233">${num[p.id]}.</text>
      <text x="${x+30}" y="${y+20}" font-family="Georgia,serif" font-size="15" font-style="${done?"italic":"normal"}" fill="${done?"#2a2233":"#9a92a6"}">${done?p.name:"tap to label"}</text></g>`;}).join("");
  const sb=`<g font-family="Georgia,serif" font-size="12" fill="#2a2233"><path d="M ${W-180} ${H-58} h ${P.cm*Z}" stroke="#2a2233" stroke-width="3"/><path d="M ${W-180} ${H-64} v 12 M ${W-180+P.cm*Z} ${H-64} v 12" stroke="#2a2233" stroke-width="2"/><text x="${W-180+P.cm*Z+8}" y="${H-53}">1 cm (approx.)</text></g>`;
  const want=parts.map(p=>p.id), nL=want.filter(x=>st.l[x]).length, nC=want.filter(x=>st.c[x]).length, complete=nL===want.length&&nC===want.length;
  const words=parts.slice().sort((a,b)=>a.name.localeCompare(b.name));
  const today=new Date().toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});
  view.innerHTML=`<div class="bar"><div class="t"><span class="move" style="font-family:var(--display);font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--teal)">Field notebook · final page · ${hi()?"Grades 6-8":"Grades 4-5"}</span><h2>Color and label the anatomy</h2></div><button class="btn" data-home>Back to the lab</button></div>
    <div class="platetabs" style="margin-bottom:12px">${Object.keys(PLATES).map(k=>`<button class="choice" data-plate="${k}" aria-pressed="${k===plateKey}">${PLATES[k].fig}: ${PLATES[k].title}</button>`).join("")}</div>
    <div class="stack">
      <figure class="plate"><div class="plate-head"><span><b>${P.fig}.</b> <i>${P.sci}</i>, ${P.title.toLowerCase()}</span><span style="color:#665d72;font-size:.85rem">SQuEACs Anatomy Lab · ${today}</span></div>
        <p class="note swipe">Swipe sideways to see the whole plate.</p><div class="platescroll"><svg viewBox="0 0 ${W} ${H}" id="pl-svg" role="group" aria-label="${P.title}: line drawing with numbered labels"><svg x="${OX}" y="${OY}" width="${420*Z}" height="${220*Z}" viewBox="0 0 420 220" id="pl-art">${window.TP_ART.tadpole(P.stage,{parts:true}).replace(/^<svg[^>]*>|<\/svg>$/g,"")}</svg><g pointer-events="none">${lines}${dots}</g>${slots}${sb}</svg></div>
        <figcaption><b>${P.fig}.</b> <i>${P.sci}</i>, ${P.view}${nC?` <b>Color key:</b> ${want.filter(x=>st.c[x]).map(x=>`<span style="display:inline-block;width:.8em;height:.8em;border-radius:50%;background:${st.c[x]};border:1px solid #2a2233;vertical-align:-1px"></span> ${st.l[x]?name(x):"?"}`).join(", ")}.`:""}</figcaption>
      </figure>
      ${complete?`<div class="fb ok">${P.fig} is complete: every structure labeled and colored, like a figure in a science journal.${plateKey==="tadpole"?` <button class="btn primary" data-plate="frog" style="margin-left:6px">Now draw the frog</button>`:""}</div>`:`<p class="note">${nL} of ${want.length} labeled · ${nC} of ${want.length} colored</p>`}
      <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="pl-png">Save picture</button><button class="btn" id="pl-clear">Clear this plate</button></p>
    <div class="pl-tools">
      <div class="panel task"><p class="num">1 · Label it</p><p>Tap a word, then tap the blank its line points to. Scientists use exact names so anyone can find the same part.</p>
        <div class="words" id="pl-words">${words.map(p=>`<button class="word${st.l[p.id]?" used":""}" data-w="${p.id}" aria-pressed="${pickWord===p.id}" ${st.l[p.id]?"disabled":""}>${p.name}</button>`).join("")}</div>
        <div id="pl-f"></div></div>
      <div class="panel task"><p class="num">2 · Color it</p><p>Pick a color, then tap a part of the drawing.${hi()?" Scientists often color by body system, so readers can see which parts work together. Tap a system to use its color.":""}</p>
        <div class="swatches" id="pl-sw">${PAL.map(([c,n])=>`<button class="sw" style="--c:${c}" data-c="${c}" aria-label="${n}" aria-pressed="${paint===c}"></button>`).join("")}<button class="sw erase" data-c="" aria-label="eraser" aria-pressed="${paint===""}"></button></div>
        ${hi()?`<div class="syskey" id="pl-sys">${Object.values(window.TP_DATA.SYSTEMS).map(v=>`<button data-c="${v.color}" style="--c:${v.color}"><i></i>${v.name}</button>`).join("")}</div>`:""}</div>
    </div></div>`;
  wireHome();
  // turn the color drawing into an uncolored line drawing, remembering which fills and strokes were "color"
  const art=$("#pl-art"), keep=new Set(["#2a2233","none","transparent","#fff","#ffffff"]), byPart={}, own=(el,id)=>{(byPart[id]=byPart[id]||[]).push(el);};
  art.querySelectorAll("*").forEach(el=>{ const f=el.getAttribute("fill"), s=el.getAttribute("stroke"), owner=el.closest("[data-part]"), id=owner&&owner.dataset.part;
    if(f&&!keep.has(f)&&!/^rgba\((255,255,255|48,40,20)/.test(f)){ el.setAttribute("fill","#fff"); el.dataset.cf=1; if(id) own(el,id); }
    if(s&&!keep.has(s)&&!/^rgba/.test(s)&&f==="none"){ const u=el.cloneNode(); u.setAttribute("stroke","#2a2233"); u.setAttribute("stroke-width",(+el.getAttribute("stroke-width")||3)+3); ["data-part","class","tabindex","role","aria-label"].forEach(a=>u.removeAttribute(a)); el.before(u); el.setAttribute("stroke","#fff"); el.dataset.cs=1; if(id) own(el,id); }
    if(f==="#1b1530"){ el.setAttribute("stroke","#2a2233"); el.setAttribute("stroke-width","3"); } });
  const ids=new Set(want);
  art.querySelectorAll("[data-part]").forEach(el=>{ el.classList.remove("tp-part","tp-hi"); if(!ids.has(el.dataset.part)){ ["tabindex","role","aria-label"].forEach(a=>el.removeAttribute(a)); return; }
    el.classList.add("pl-part"); el.setAttribute("tabindex","0"); el.setAttribute("role","button"); el.setAttribute("aria-label","Color the "+(st.l[el.dataset.part]?name(el.dataset.part):"part at label "+num[el.dataset.part])); });
  const fillPart=(id,c)=>{ (byPart[id]||[]).forEach(el=>{ if(el.dataset.cf) el.setAttribute("fill",c||"#fff"); if(el.dataset.cs) el.setAttribute("stroke",c||"#fff"); }); };
  want.forEach(id=>{ if(st.c[id]) fillPart(id,st.c[id]); });
  const colorAt=e=>{ const el=e.target.closest(".pl-part"); if(!el) return; const id=el.dataset.part; if(paint) st.c[id]=paint; else delete st.c[id]; save(); plate(); const again=$(`#pl-art [data-part="${id}"]`); if(again&&e.type==="keydown") again.focus(); };
  art.onclick=colorAt; art.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); colorAt(e); } };
  const tryLabel=()=>{ if(!pickWord||!pickSlot) return;
    if(pickWord===pickSlot){ st.l[pickSlot]=1; pickWord=pickSlot=null; save(); plate(); return; }
    const g=view.querySelector(`[data-slot="${pickSlot}"]`); g.classList.remove("bad"); void g.getBBox(); g.classList.add("bad");
    $("#pl-f").innerHTML=`<div class="fb no">Not that blank. Follow each line to the drawing: which one touches the <b>${name(pickWord)}</b>?</div>`; pickSlot=null; view.querySelectorAll(".slot.sel").forEach(x=>x.classList.remove("sel")); };
  view.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{ pickWord=b.dataset.w; view.querySelectorAll("[data-w]").forEach(x=>x.setAttribute("aria-pressed",x===b)); const p=parts.find(x=>x.id===pickWord);
    $("#pl-f").innerHTML=`<p class="note">${p.def?`<b>${p.name}:</b> ${p.def} `:""}${pickSlot?"":"Now tap its blank."}</p>`; tryLabel(); });
  view.querySelectorAll("[data-slot]").forEach(g=>{ const go=()=>{ if(st.l[g.dataset.slot]) return; pickSlot=g.dataset.slot; view.querySelectorAll(".slot").forEach(x=>x.classList.toggle("sel",x===g)); if(!pickWord) $("#pl-f").innerHTML=`<p class="note">Now tap the word that names this part.</p>`; tryLabel(); };
    g.onclick=go; g.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } }; });
  view.querySelectorAll("#pl-sw [data-c], #pl-sys [data-c]").forEach(b=>b.onclick=()=>{ paint=b.dataset.c; view.querySelectorAll("#pl-sw .sw").forEach(x=>x.setAttribute("aria-pressed",x.dataset.c===paint)); });
  view.querySelectorAll("[data-plate]").forEach(b=>b.onclick=()=>{ plateKey=b.dataset.plate; pickWord=pickSlot=null; plate(); window.scrollTo(0,0); });
  $("#pl-clear").onclick=()=>{ S.plates[plateKey]={c:{},l:{}}; save(); plate(); };
  $("#pl-png").onclick=()=>{ const svg=$("#pl-svg").cloneNode(true), HH=H+40; svg.setAttribute("xmlns","http://www.w3.org/2000/svg"); svg.setAttribute("width",W*2); svg.setAttribute("height",HH*2); svg.setAttribute("viewBox",`0 0 ${W} ${HH}`);
    svg.insertAdjacentHTML("afterbegin",`<rect width="${W}" height="${HH}" fill="#fffdf6"/>`);
    svg.insertAdjacentHTML("beforeend",`<text x="10" y="${H+26}" font-family="Georgia,serif" font-size="14" fill="#2a2233">${P.fig}. ${P.sci}, ${P.title.toLowerCase()}, lateral view. SQuEACs Anatomy Lab, ${today}.</text>`);
    const img=new Image(); img.onload=()=>{ const c=document.createElement("canvas"); c.width=W*2; c.height=HH*2; c.getContext("2d").drawImage(img,0,0); c.toBlob(b=>{ const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=`${P.title.toLowerCase().replace(/\W+/g,"-")}-plate.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }); };
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(svg)); };
  if(complete&&!S.done["plate-"+plateKey]){ S.done["plate-"+plateKey]=true; save(); }
}

function route(){const h=location.hash.slice(1); if(h!==lastRoute){ lastRoute=h; SQ_track("play","anatomy-lab",h||"hub"); } ({observe,infer,explain,test,plate}[h]||hub)(); window.scrollTo(0,0);}
window.addEventListener("hashchange",route);
if(!LOCK){ $("#lv45").setAttribute("aria-pressed",!hi()); $("#lv68").setAttribute("aria-pressed",hi()); }
paintNb(); route();
})();
