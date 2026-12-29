const {example}=require('./scenarios');
const {minimal,priority,sarif}=require('./reports');
const $=id=>document.getElementById(id), box=document.querySelector('textarea');
let report,input,preview;
function reset(msg){
 report=input=preview=null;
 $('save').disabled=$('sarif').disabled=$('compare').hidden=$('diff').hidden=true;
 $('rows').replaceChildren();$('filters').replaceChildren();
 $('stats').textContent=msg;$('stats').className='';
}
function opts(){return {id:$('rid').value.trim(),own:$('own').value}}
function render(filter='All'){
 const list=report.findings;
 const selected=list.filter(f=>filter==='All'||priority(f)===filter);
 $('rows').replaceChildren();$('filters').replaceChildren();
 for(const label of ['All','Critical','High','Review']){
  const count=label==='All'?list.length:list.filter(f=>priority(f)===label).length;
  if(!count)continue;
  const button=document.createElement('button');
  button.textContent=label+' '+count;
  button.setAttribute('aria-pressed',filter===label);
  button.onclick=()=>render(label);
  $('filters').append(button);
 }
 for(const f of selected.slice(0,100)){
  const item=document.createElement('article');
  for(const [tag,text] of [['small',priority(f).toUpperCase()+'   /   RECORD '+f.event+'   /   '+f.destination],
    ['b',f.name],['p',f.fix],['small',[f.kind,f.encoding,f.path].filter(Boolean).join(' · ')]]){
   const node=document.createElement(tag);node.textContent=text;item.append(node);
  }
  $('rows').append(item);
 }
 if(selected.length>100)$('rows').append('Showing 100 findings. Export JSON for the full report.');
 if(!list.length)$('rows').textContent='No matches. Check custom and encoded fields manually.';
 $('rows').scrollTop=0;
}
function run(){
 reset('Check the format, run ID and input. Use 1–5000 records and a blank or 12-digit lowercase hex ID.');
 if(box.value.length>2000000)return reset('Input too large. Split into smaller batches.');
 try{input=records(box.value,$('format').value);report=scan(input,opts())}catch{return}
 $('save').disabled=$('sarif').disabled=false;
 $('compare').hidden=$('format').value!=='json'||!!input?.log?.entries;
 $('stats').className=report.flagged?'warn':'';
 $('stats').textContent=report.flagged+' of '+report.events+' flagged · '+report.findings.length+' findings';
 render();
}
function download(data,name){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$('save').onclick=()=>download(report,'stellar-review.json');
$('sarif').onclick=()=>download(sarif(report),'stellar-review.sarif');
$('download').onclick=()=>download(preview,'minimal-events.json');
$('clean').onclick=()=>{
 preview=minimal(input);
 const after=scan(preview,opts());
 $('delta').textContent=report.findings.length+' → '+after.findings.length+' findings · '+after.events+' records retained';
 $('result').textContent=JSON.stringify(preview,null,2);
 $('diff').hidden=false;
};
function custom(){
 document.querySelectorAll('[data-flow]').forEach(b=>b.setAttribute('aria-pressed','false'));
 $('steps').hidden=true;$('steps').style.display='none';
 $('guideText').textContent='Select a demo to replace the current input with synthetic events.';
 $('source').textContent='Custom input';reset('Run a scan to refresh results.');
}
box.oninput=custom;
$('clear').onclick=()=>{box.value='';custom()};
$('run').onclick=run;$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 $('clear').click();$('format').value=/\.(log|txt)$/i.test(f.name)?'text':'json';
 if(f.size>2000000)return reset('Select a file under 2 MB.');
 try{box.value=await f.text();$('source').textContent='Imported file';run()}catch{reset('Could not read file.')}
};
function update(){
 try{$('fields').textContent=JSON.stringify(markers(opts().id),null,2)}
 catch{$('fields').textContent='Use a 12-character lowercase hex run ID.'}
 custom();
}
for(const id of ['rid','own','format'])$(id).oninput=update;
function generate(){
 $('rid').value=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
 update();
}
$('plant').onclick=()=>{generate();$('fixture').open=true};
const guides={
 withdrawal:['Start withdrawal','Bank ID in analytics','Memo in app log','The analytics event only needs the withdrawal status. The memo is still readable after Base64 encoding.'],
 onboarding:['Open onboarding','Email in analytics','Name in app log','A signup count can be collected without sending the customer’s identity.'],
 transfer:['Start transfer','Memo in analytics','Bank ID in app log','A transfer memo can identify a customer. Keep it and the bank identifier out of diagnostics.']
};
function sample(flow){
 generate();
 $('own').value='checkout.example.org';$('format').value='json';
 box.value=JSON.stringify(example(flow,opts().id),null,2);
 $('source').textContent='Synthetic JSON · '+flow;
 document.querySelectorAll('[data-flow]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.flow===flow));
 $('steps').replaceChildren();$('steps').hidden=false;$('steps').style.display='flex';
 guides[flow].slice(0,3).forEach((s,i)=>{
  const step=document.createElement('span'),num=document.createElement('b');
  num.textContent='0'+(i+1);step.append(num,s);$('steps').append(step);
 });
 $('guideText').textContent=guides[flow][3];run();
}
document.querySelectorAll('[data-flow]').forEach(b=>b.onclick=()=>sample(b.dataset.flow));
sample('withdrawal');
