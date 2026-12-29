const $=id=>document.getElementById(id),box=$('box');
const options=()=>({id:$('rid').value.trim(),own:$('own').value.trim()});
const demos={
 withdrawal:['Where did the bank ID go?','A withdrawal sends bank details to analytics and a memo to a log. Try removing both.'],
 onboarding:['Who can see the customer’s name?','Sign-up tracking includes an email and an encoded name. A completion count needs neither.'],
 transfer:['What did the transfer reveal?','A transfer memo and a bank identifier appear in two separate events. Check both destinations.']
};
const names={bank_account_number:'Bank account number',given_name:'Customer name',email_address:'Email address',memo:'Payment memo'};
let demo=false,flow='withdrawal',draft=null,input,report,preview,timer,revision=0;
const node=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el};
function reset(message){
 clearTimeout(timer);revision++;report=input=preview=null;
 $('diff').hidden=$('repair').hidden=$('export').disabled=true;
 $('rows').replaceChildren();$('filters').replaceChildren();$('result').textContent='';
 $('next').hidden=true;$('followup').hidden=true;$('followup').replaceChildren();
 $('stats').className='idle';$('stats').textContent=message;
 $('notice').textContent=$('copied').textContent='';
}
function render(label='All'){
 const ranks={Critical:0,High:1,Review:2};
 const list=[...report.findings].sort((a,b)=>ranks[priority(a)]-ranks[priority(b)]);
 const selected=list.filter(f=>label==='All'||priority(f)===label);
 $('filters').replaceChildren();$('rows').replaceChildren();
 if(new Set(list.map(priority)).size>1)for(const key of ['All','Critical','High','Review']){
  const n=key==='All'?list.length:list.filter(f=>priority(f)===key).length;
  if(!n)continue;
  const button=node('button',key+' '+n);
  button.setAttribute('aria-pressed',label===key);
  button.onclick=()=>render(key);$('filters').append(button);
 }
 for(const f of selected.slice(0,100)){
  const item=node('article',''),head=node('div','','row');
  const field=f.name.split(' · ')[1];
  const title=Object.hasOwn(names,field)?names[field]:f.name;
  head.append(node('b',title),node('span',priority(f),'badge '+priority(f)));
  const loc=demo?(f.event===2?'Analytics':'Application log'):f.destination;
  const reason=f.kind==='Exact match'?'A synthetic test value was found'+(f.encoding==='base64'?' in Base64. Encoding still exposes the value.':'. Remove it from this event.'):f.fix;
  const details=node('details','','record');
  details.style.paddingTop='4px';
  details.append(node('summary','Record '+f.event+' · '+loc),node('small',[f.kind,f.encoding,f.path].filter(Boolean).join(' · ')));
  details.addEventListener('toggle',()=>{
   if(!details.isConnected||!input)return;
   if(!details.open){details.querySelector('pre')?.remove();return}
   const record=Array.isArray(input)?input[f.event-1]:input?.log?.entries?.[f.event-1]?.request??input;
   const raw=JSON.stringify(record,null,2);
   if(!details.querySelector('pre'))details.append(node('pre',raw.length>5000?raw.slice(0,5000)+'…':raw));
  });
  const help=node('details','','advice');
  help.append(node('summary','Why this matters and how to fix it'));
  for(const [label,message] of [['Why',f.guidance.why],['Change',f.guidance.change],['Verify',f.guidance.verify]]){
   const line=node('p','');line.append(node('strong',label+' · '),message);help.append(line);
  }
  item.append(head,node('p',reason),details,help);$('rows').append(item);
 }
 if(selected.length>100)$('rows').append('Showing the first 100 matches. Export JSON for the full set.');
 if(!list.length)$('rows').append(node('p','No matching fields found. Check custom fields and unexpected encodings manually.',''));
 $('rows').scrollTop=0;
}
function run(jump=false){
 reset('Ready to scan');
 const opt=options();
 if(opt.id&&!/^[a-f0-9]{12}$/.test(opt.id)){
  $('settings').open=true;return reset('Use a 12-digit lowercase hex run ID or leave it blank.');
 }
 let parsed;
 try{parsed=parseInput(box.value,$('format').value)}catch(e){return reset(e.message)}
 try{input=parsed.data;report=scan(input,opt)}catch{return reset('Use 1–5,000 nonempty event objects or a HAR with request URLs. Check the selected format.')}
 $('source').textContent=(demo?'Synthetic demo':'My data')+' · '+parsed.type+' · '+report.events+' record'+(report.events===1?'':'s');
 $('stats').className=report.flagged?'warn':'';
 const count=report.findings.length;
 const title=node('div',count?count===1?'Finding to review':'Findings to review':'No matches');
 title.append(node('small',report.flagged+' of '+report.events+' records flagged'));
 $('stats').replaceChildren(node('strong',String(count)),title);
 $('export').disabled=false;
 $('repair').hidden=!['JSON','JSONL'].includes(parsed.type)||!report.flagged;
 render();showPlan();
 if(jump&&innerWidth<=850)$('review').focus();
}
function switchMode(value){
 demo=value;
 $('demoMode').setAttribute('aria-pressed',value);
 $('myMode').setAttribute('aria-pressed',!value);
 $('flowbar').hidden=!value;
 $('editorTitle').textContent=value?'Sample events':'Your test data';
 $('source').textContent=value?'Synthetic demo':'Paste or drop a file · 2 MB maximum';
}
function saveDraft(){draft={raw:box.value,format:$('format').value,...options()}}
function fields(){
 $('fields').hidden=!options().id;
 try{$('fields').textContent=JSON.stringify(markers(options().id),null,2)}
 catch{$('fields').textContent='Enter a 12-digit lowercase hex ID.'}
}
function generate(){
 $('rid').value=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
 fields();
}
function showDemo(name){
 if(!demo)saveDraft();
 flow=name;switchMode(true);generate();
 $('format').value='auto';$('own').value='checkout.example.org';
 box.value=JSON.stringify(example(name,options().id),null,2);
 $('story').textContent=demos[name][0];$('why').textContent=demos[name][1];
 document.querySelectorAll('[data-flow]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.flow===name));
 run();
}
function custom(){
 if(!demo)return;
 switchMode(false);
 box.value=draft?.raw||'';$('format').value=draft?.format||'auto';
 $('rid').value=draft?.id||'';$('own').value=draft?.own||'';draft=null;
 fields();if(box.value)run();else reset('Paste or import test data to see results here.');
}
function edit(){
 if(demo){switchMode(false);draft=null;}
 $('source').textContent='My data · automatic scan';
 reset(box.value.trim()?'Checking…':'Paste or import test data to see results here.');
 if(box.value.trim())timer=setTimeout(run,380);
}
$('demoMode').onclick=()=>showDemo(flow);
$('myMode').onclick=()=>{custom();box.focus()};
document.querySelectorAll('[data-flow]').forEach(b=>b.onclick=()=>showDemo(b.dataset.flow));
box.oninput=edit;
box.addEventListener('paste',e=>{
 if(!demo)return;
 const raw=e.clipboardData.getData('text/plain');
 if(raw){e.preventDefault();custom();box.value=raw;edit()}
});
$('clear').onclick=()=>{
 switchMode(false);draft=null;box.value=$('own').value=$('rid').value='';
 $('format').value='auto';fields();edit();box.focus();
};
$('run').onclick=()=>run(true);
$('pretty').onclick=()=>{
 try{
  const parsed=parseInput(box.value,$('format').value);
  if(parsed.type==='Text log')throw Error();
  const pretty=JSON.stringify(parsed.data,null,2);
  if(pretty.length>2000000)throw Error();
  box.value=pretty;$('format').value='json';run();
 }catch{$('notice').textContent='Use valid JSON under 2 MB to format.'}
};
$('paste').onclick=async()=>{
 const rev=revision;
 try{
  const text=await navigator.clipboard.readText();
  if(rev!==revision||!text)return;
  custom();box.value=text;$('format').value='auto';run(true);
 }catch{custom();box.focus();$('notice').textContent='Paste in the editor using Ctrl+V, ⌘V or a long press.'}
};
async function load(file){
 if(!file)return;
 if(file.size>2000000){$('notice').textContent='Choose a file under 2 MB.';return}
 const rev=revision;
 try{
  const raw=await file.text();if(revision!==rev)return;
  custom();box.value=raw;
  $('format').value=/\.(log|txt)$/i.test(file.name)?'text':/\.(jsonl|ndjson)$/i.test(file.name)?'jsonl':/\.(har|json)$/i.test(file.name)?'json':'auto';
  run(true);
 }catch{$('notice').textContent='Could not load file.'}
}
$('load').onclick=()=>$('file').click();
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};
document.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();$('custom').classList.add('dropping')}};
document.ondragleave=e=>{if(!e.relatedTarget)$('custom').classList.remove('dropping')};
document.ondrop=e=>{
 $('custom').classList.remove('dropping');
 if(!e.dataTransfer.files.length)return;e.preventDefault();
 if(e.dataTransfer.files.length!==1){$('notice').textContent='Drop one file at a time.';return}
 load(e.dataTransfer.files[0]);
};
for(const id of ['rid','own','format'])$(id).oninput=()=>{fields();edit()};
$('plant').onclick=()=>{custom();generate();edit()};
function download(data,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$('export').onchange=e=>{
 const type=e.target.value;e.target.value='';
 if(type==='print'){render();window.print()}
 if(type==='json')download(report,'stellar-review.json');
 if(type==='sarif')download(sarif(report),'stellar-review.sarif');
};
$('clean').onclick=()=>{
 preview=reducedCopy(input,options());
 $('delta').textContent=report.findings.length+' → '+preview.report.findings.length+' findings';
 $('compareCopy').textContent='Rescanned '+preview.data.length+' records. Removed '+preview.dropped+' top-level fields and replaced '+preview.renamed+' unrecognized or missing event names with “activity”. Only approved names, currencies, networks and statuses can remain. Review before use. Update your app to prevent future disclosures.';
 $('result').textContent=JSON.stringify(preview.data,null,2);
 $('diff').hidden=false;$('diff').focus();$('diff').scrollIntoView({block:'center'});
};
$('download').onclick=()=>download(preview.data,'minimal-events.json');
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('result').textContent);$('copied').textContent='Copied.'}
 catch{const r=document.createRange();r.selectNodeContents($('result'));getSelection().removeAllRanges();getSelection().addRange(r);$('copied').textContent='Text selected. Use your device’s Copy command.'}
};
$('back').onclick=()=>{box.focus();box.scrollIntoView({block:'center'})};
showDemo(flow);

function showPlan(){
 const urgent=report.findings.some(f=>priority(f)==='Critical');
 const titles=urgent?['Contain','Respond','Verify']:report.flagged?['Inspect','Change','Retest']:['Verify coverage','Try another flow','Automate'];
 $('next').hidden=false;$('next').classList.toggle('urgent',urgent);
 $('steps').replaceChildren();
 report.nextSteps.forEach((text,i)=>{
  const item=node('li','');item.append(node('b','0'+(i+1)+'  '+titles[i]),text);$('steps').append(item);
 });
 $('fresh').textContent=demo?'Check my own data →':'Check a fresh export ↑';
 $('recheckHint').textContent=demo?'These are fictional examples. Try your own sanitized test output next.':'Compare a new file from the same flow using the current run ID and host settings. Your first scan stays in place.';
}
function recheck(){
 if(demo){$('myMode').click();return}
 $('compareFile').click();
}
$('fresh').onclick=recheck;
$('checkAnother').onclick=recheck;
$('automate').onclick=()=>{
 $('guide').open=true;
 $('guide').querySelector('summary').focus();
 $('guide').scrollIntoView({block:'start'});
};
$('compareFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file||!report)return;
 const rev=revision;
 const out=$('followup');
 out.hidden=false;out.replaceChildren(node('b','Checking the new export…'));
 try{
  if(file.size>2000000)throw Error();
  const raw=await file.text();
  if(rev!==revision)return;
  const format=/\.(log|txt)$/i.test(file.name)?'text':/\.(jsonl|ndjson)$/i.test(file.name)?'jsonl':'json';
  const fresh=scan(parseInput(raw,format).data,options());
  const oldRules=new Set(report.findings.map(f=>f.name));
  const current=new Set(fresh.findings.map(f=>f.name));
  const gone=[...oldRules].filter(n=>!current.has(n));
  const added=[...current].filter(n=>!oldRules.has(n));
  const remaining=[...current].filter(n=>oldRules.has(n));
  out.replaceChildren(node('b','Original → fresh export · '+report.findings.length+' → '+fresh.findings.length+' findings'));
  if(fresh.events!==report.events)out.append(node('p','Record counts differ ('+report.events+' → '+fresh.events+'). Check for missing events before comparing.'));
  for(const [label,items] of [['No longer detected',gone],['Still detected',remaining],['New categories',added]]){
   if(items.length)out.append(node('p',label+' · '+items.join(', ')));
  }
  out.append(node('p',fresh.flagged?'Open the new file with Import file for record-level fixes.':'No matches in this file. Confirm the same test ran and produced all expected events.'));
 }catch{
  if(rev===revision)out.replaceChildren(node('p','Could not compare. Choose a valid JSON, JSONL, HAR or text log file under 2 MB.'));
 }
};
