const CLASSES=[4,5,6,7].flatMap(g=>Array.from({length:g===6?4:5},(_,i)=>`${g}${String.fromCharCode(65+i)}`));
const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday"];
const TIMES=[
["P1","08:00","08:30"],["P2","08:30","09:00"],["P3","09:00","09:30"],["P4","09:30","10:00"],
["P5","10:20","10:50"],["P6","10:50","11:20"],["P7","11:20","11:50"],["P8","11:50","12:20"],
["P9","12:45","13:10"],["P10","13:10","13:35"],["P11","13:35","14:00"]];
const blank=()=>({teachers:[],subjects:[],allocations:[],schedule:null,unplaced:[]});
let data;try{data=JSON.parse(localStorage.getItem("classess-v1"))||blank()}catch{data=blank()}
// Keep older saved data compatible with newer app versions.
data={...blank(),...data};
const $=id=>document.getElementById(id);
function save(){localStorage.setItem("classess-v1",JSON.stringify(data));render()}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function options(el,items,placeholder){el.innerHTML=`<option value="">${placeholder}</option>`+items.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}
function render(){
 $("teacherCount").textContent=data.teachers.length;$("subjectCount").textContent=data.subjects.length;
 $("bellRows").innerHTML=TIMES.map(t=>`<tr><td>${t[0]}</td><td>${t[1]}–${t[2]}</td><td>${t[0].match(/[0-9]+/)[0]<=8?30:25} min</td></tr>`).join("");
 $("teacherList").innerHTML=data.teachers.length?data.teachers.map(t=>`<div class="item"><div><strong>${esc(t.name)}</strong><span>${esc(t.code||"")}</span></div><button class="danger" onclick="removeItem('teachers','${t.id}')">Remove</button></div>`).join(""):"No teachers added yet.";
 $("subjectList").innerHTML=data.subjects.length?data.subjects.map(s=>`<div class="item"><div><strong>${esc(s.name)}</strong><span>Grade ${esc(s.grades.join(", "))}</span></div><button class="danger" onclick="removeItem('subjects','${s.id}')">Remove</button></div>`).join(""):"No subjects added yet.";
 options($("allocTeacher"),data.teachers,"Choose teacher");options($("allocSubject"),data.subjects,"Choose subject");options($("allocClass"),CLASSES.map(c=>({id:c,name:"Grade "+c})).map(x=>({id:x.id,name:x.name})).map(x=>({id:x.id,name:x.name})).map(x=>({id:x.id,name:x.name})).map(x=>({id:x.id,name:x.name})), "Choose class");
 // Set class labels explicitly
 $("allocClass").innerHTML='<option value="">Choose class</option>'+CLASSES.map(c=>`<option value="${c}">Grade ${c}</option>`).join("");
 $("allocationList").innerHTML=data.allocations.length?data.allocations.map(a=>{let t=data.teachers.find(x=>x.id===a.teacher),s=data.subjects.find(x=>x.id===a.subject);return `<div class="item"><div><strong>${esc(t?.name||"Unknown")} · ${esc(s?.name||"Unknown")}</strong><span>Grade ${esc(a.cls)} · ${a.periods} periods/week</span></div><button class="danger" onclick="removeItem('allocations','${a.id}')">Remove</button></div>`}).join(""):"No allocations yet.";
 $("viewType").value=$("viewType").value||"teacher";updateViewTargets();
 if(data.schedule)showSchedule();else $("scheduleOutput").innerHTML='<p class="small">Generate a timetable to see it here.</p>';
}
window.removeItem=(kind,id)=>{if(!confirm("Remove this item?"))return;data[kind]=data[kind].filter(x=>x.id!==id);if(kind!=="allocations")data.allocations=data.allocations.filter(a=>kind==="teachers"?a.teacher!==id:a.subject!==id);data.schedule=null;save()};
function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
$("addTeacher").onclick=()=>{let name=$("teacherName").value.trim();if(!name)return alert("Enter a teacher name.");data.teachers.push({id:id(),name,code:$("teacherCode").value.trim()});$("teacherName").value="";$("teacherCode").value="";save()};
$("addSubject").onclick=()=>{let name=$("subjectName").value.trim();if(!name)return alert("Enter a subject name.");data.subjects.push({id:id(),name,grades:$("subjectGrade").value.split(",")});$("subjectName").value="";save()};
$("addAllocation").onclick=()=>{
 let teacher=$("allocTeacher").value,subject=$("allocSubject").value,cls=$("allocClass").value,periods=Number($("allocPeriods").value);
 if(!teacher||!subject||!cls||!Number.isInteger(periods)||periods<1||periods>55)return alert("Choose a teacher, subject, class and valid weekly period count.");
 const selectedSubject=data.subjects.find(x=>x.id===subject);
 if(!selectedSubject||!selectedSubject.grades.includes(cls[0]))return alert("That subject is not configured for this grade. Edit the subject's grade selection first.");
 const already=data.allocations.filter(a=>a.cls===cls).reduce((sum,a)=>sum+a.periods,0);
 if(already+periods>55)return alert(`This class would have ${already+periods} allocated periods. A class has only 55 periods per week.`);
 data.allocations.push({id:id(),teacher,subject,cls,periods});data.schedule=null;save();
};
function updateViewTargets(){let type=$("viewType").value;let list=type==="teacher"?data.teachers.map(t=>({id:t.id,name:t.name})):CLASSES.map(c=>({id:c,name:"Grade "+c}));let old=$("viewTarget").value;options($("viewTarget"),list,"Choose "+type);if(list.some(x=>x.id===old))$("viewTarget").value=old}
$("viewType").onchange=updateViewTargets;$("viewTarget").onchange=showSchedule;
function generate(){
 const slots=Array.from({length:55},(_,i)=>i);
 const grid={};CLASSES.forEach(c=>grid[c]=Array(55).fill(null));
 const teacherBusy={};data.teachers.forEach(t=>teacherBusy[t.id]=Array(55).fill(false));
 const unplaced=[];
 const coreName=name=>/^(mathematics?|maths?|english|afrikaans)$/i.test(String(name||"").trim());
 const pairStarts=[0,2,4,6]; // two consecutive 30-minute periods, never across a break
 const pairTasks=[],singleTasks=[];
 for(const a of data.allocations){
  const subject=data.subjects.find(s=>s.id===a.subject);
  let remaining=a.periods;
  // Core subjects with ten weekly periods must be five one-hour sessions.
  // Other even allocations are also grouped into consecutive pairs where possible.
  if(coreName(subject?.name)&&a.periods===10){
   for(let n=0;n<5;n++)pairTasks.push({...a,subjectName:subject?.name,core:true,unit:n});
   remaining=0;
  }else{
   while(remaining>=2){pairTasks.push({...a,subjectName:subject?.name,core:coreName(subject?.name),unit:pairTasks.length});remaining-=2;}
   for(let n=0;n<remaining;n++)singleTasks.push({...a,subjectName:subject?.name});
  }
 }
 const teacherLoad={};data.allocations.forEach(a=>teacherLoad[a.teacher]=(teacherLoad[a.teacher]||0)+a.periods);
 pairTasks.sort((a,b)=>(b.core-a.core)||(teacherLoad[b.teacher]-teacherLoad[a.teacher])||(Math.random()-.5));
 function pairCandidates(task){
  const result=[];
  for(let day=0;day<5;day++)for(const p of pairStarts){
   const i=day*11+p;
   if(grid[task.cls][i]||grid[task.cls][i+1])continue;
   if(teacherBusy[task.teacher][i]||teacherBusy[task.teacher][i+1])continue;
   // Do not let two adjacent hour-blocks of the same subject create a run longer than 60 minutes.
   if(p>=2&&grid[task.cls][i-1]?.subject===task.subject&&grid[task.cls][i-2]?.subject===task.subject)continue;
   if(p<=4&&grid[task.cls][i+2]?.subject===task.subject&&grid[task.cls][i+3]?.subject===task.subject)continue;
   const sameDay=grid[task.cls].some((v,j)=>Math.floor(j/11)===day&&v?.subject===task.subject);
   if(task.core&&sameDay)continue;
   result.push({i,day,p,sameDay});
  }
  return result;
 }
 for(const task of pairTasks){
  const candidates=pairCandidates(task);
  candidates.sort((a,b)=>{
   const countDay=x=>grid[task.cls].filter((v,j)=>Math.floor(j/11)===x.day&&v?.subject===task.subject).length;
   const score=x=>countDay(x)*100 + (task.core?0:0) + x.p*.01 + Math.random()*.001;
   return score(a)-score(b);
  });
  const chosen=candidates[0];
  if(!chosen){unplaced.push({...task,periods:2});continue}
  for(let k=0;k<2;k++){const i=chosen.i+k;grid[task.cls][i]=task;teacherBusy[task.teacher][i]=true;}
 }
 // Place remaining single periods only after all one-hour blocks have been protected.
 singleTasks.sort((a,b)=>(teacherLoad[b.teacher]-teacherLoad[a.teacher])||(Math.random()-.5));
 function withinHour(cls,slot,subject){
  const dayStart=Math.floor(slot/11)*11;let run=0;
  for(let p=0;p<11;p++){
   if(p>0&&TIMES[p-1][2]!==TIMES[p][1])run=0;
   const current=p===slot%11?subject:grid[cls][dayStart+p]?.subject;
   if(current===subject){
    const [sh,sm]=TIMES[p][1].split(":").map(Number),[eh,em]=TIMES[p][2].split(":").map(Number);
    run+=(eh*60+em)-(sh*60+sm);if(run>60)return false;
   }else run=0;
  }
  return true;
 }
 for(const task of singleTasks){
  const candidates=slots.filter(i=>!grid[task.cls][i]&&!teacherBusy[task.teacher][i]&&withinHour(task.cls,i,task.subject));
  candidates.sort((a,b)=>{
   const score=i=>{const p=i%11,d=Math.floor(i/11),base=d*11;let s=0;
    if(p>0&&TIMES[p-1][2]===TIMES[p][1]&&grid[task.cls][base+p-1]?.subject===task.subject)s+=20;
    if(p<10&&TIMES[p][2]===TIMES[p+1][1]&&grid[task.cls][base+p+1]?.subject===task.subject)s+=20;
    return s+Math.random()*.01;
   };return score(b)-score(a);
  });
  if(!candidates.length){unplaced.push(task);continue}
  const i=candidates[0];grid[task.cls][i]=task;teacherBusy[task.teacher][i]=true;
 }
 data.schedule=grid;data.unplaced=unplaced;save();
 const grouped=pairTasks.length-unplaced.filter(x=>x.periods===2).length;
 $("scheduleStatus").innerHTML=`<p class="${unplaced.length?'bad':'good'}"><strong>${55*CLASSES.length-data.allocations.reduce((n,a)=>n+a.periods,0)+data.allocations.reduce((n,a)=>n+a.periods,0)-unplaced.reduce((n,a)=>n+(a.periods||1),0)} lessons placed.</strong> ${unplaced.reduce((n,a)=>n+(a.periods||1),0)} could not be scheduled.</p><p class="small">Protected consecutive two-period blocks: ${grouped}. Ten-period Mathematics, English and Afrikaans allocations are scheduled as five one-hour sessions whenever teacher and class availability permits.</p>`+(unplaced.length?`<p class="small">Some lessons could not fit without a teacher clash or breaking a protected block. Review teacher availability and allocations.</p>`:"<p class='small good'>No teacher clashes were created by the generator.</p>")+unplaced.map(a=>{let t=data.teachers.find(x=>x.id===a.teacher),s=data.subjects.find(x=>x.id===a.subject);return `<div>${esc(t?.name)} · ${esc(s?.name)} · Grade ${a.cls} · ${a.periods||1} period(s)</div>`}).join("");
}
$("generate").onclick=()=>{if(!data.allocations.length)return alert("Add teachers, subjects and allocations first.");if(!confirm("Generate a new timetable? This replaces the current generated timetable."))return;generate()};
$("clearSchedule").onclick=()=>{data.schedule=null;data.unplaced=[];save();$("scheduleStatus").textContent="Timetable cleared."};
function showSchedule(){
 if(!data.schedule){$("scheduleOutput").innerHTML='<p class="small">Generate a timetable to see it here.</p>';return}
 let type=$("viewType").value,target=$("viewTarget").value;if(!target){$("scheduleOutput").innerHTML='<p class="small">Choose a '+type+'.</p>';return}
 let rows="";
 for(let p=0;p<11;p++){let cells=DAYS.map((d,day)=>{let slot=day*11+p,entry=null;if(type==="class")entry=data.schedule[target]?.[slot];else{for(const cls of CLASSES){let x=data.schedule[cls]?.[slot];if(x?.teacher===target){entry={...x,cls};break}}}let s=data.subjects.find(x=>x.id===entry?.subject);return `<td>${entry?`${esc(s?.name||"Subject")}<br><span class="small">Grade ${esc(entry.cls||target)}</span>`:"—"}</td>`}).join("");rows+=`<tr><th>${TIMES[p][0]}<br>${TIMES[p][1]}–${TIMES[p][2]}</th>${cells}</tr>`}
 $("scheduleOutput").innerHTML=`<div class="tablewrap"><table><thead><tr><th>Period</th>${DAYS.map(d=>`<th>${d}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
$("exportData").onclick=()=>{let blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="classess-backup.json";a.click();URL.revokeObjectURL(url)};
$("importFile").onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let d=JSON.parse(await f.text());if(!Array.isArray(d.teachers)||!Array.isArray(d.subjects)||!Array.isArray(d.allocations))throw Error();data={...blank(),...d};save();alert("Backup imported.")}catch{alert("That backup file is not valid.")}e.target.value=""};
$("resetData").onclick=()=>{if(confirm("Permanently delete all classess data on this device?")){data=blank();save();$("scheduleStatus").textContent=""}};
document.querySelectorAll("nav button[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("nav button[data-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".panel").forEach(x=>x.classList.toggle("active",x.id===b.dataset.tab));if(b.dataset.tab==="timetable")showSchedule()});
render();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

let installPrompt=null;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;const btn=$("installApp");if(btn)btn.hidden=false;});
$("installApp")?.addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installApp").hidden=true;});
window.addEventListener("appinstalled",()=>{const btn=$("installApp");if(btn)btn.hidden=true;});
