const $=id=>document.getElementById(id), box=document.querySelector('textarea');
let report;
function reset(msg){
 report=null;$('save').disabled=true;$('rows').replaceChildren();$('stats').textContent=msg;$('stats').className='';
}
function run(){
 reset('Check format, run ID (12 lowercase hex digits or blank) and input (1–5000 records).');
 if(box.value.length>2000000)return reset('Input too large. Split into smaller batches.');
 try{report=scan(records(box.value,$('format').value),{id:$('rid').value.trim(),own:$('own').value})}catch{return}
 $('save').disabled=false;
 $('stats').className=report.flagged?'warn':'';
 $('stats').textContent=report.flagged+' of '+report.events+' flagged · '+report.findings.length+' findings';
 for(const f of report.findings.slice(0,100)){
  const item=document.createElement('article');
  item.innerHTML='<small>EVENT '+f.event+'</small><b>'+f.name+'</b><p>'+f.fix+'</p>';
  const detail=document.createElement('small');
  detail.textContent=[f.kind,f.encoding,f.path,f.destination].filter(Boolean).join(' · ');
  item.append(detail);
  $('rows').append(item)
 }
 if(report.findings.length>100)$('rows').append('Showing 100 findings. Export JSON for all results.');
 if(!report.flagged)$('rows').textContent='No matching patterns found. Review custom fields manually.';
}
function fill(data,label){$('format').value="json";box.value=JSON.stringify(data,null,2);$('source').textContent=label;run()}
$('demo').onclick=()=>sample();
$('clean').onclick=()=>fill([{event:'withdraw_started'},{event:'invoice_paid'},{event:'checkout_opened'}],'Cleaned example');
box.oninput=()=>{$('source').textContent='Custom input';reset('Run a scan to refresh results.')};
$('clear').onclick=()=>{box.value='';box.oninput()};
$('run').onclick=run;$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 $('clear').click();$('format').value=/\.(log|txt)$/i.test(f.name)?'text':'json';
 if(f.size>2000000)return reset('Select a file under 2 MB.');
 try{box.value=await f.text();$('source').textContent='Imported file';run()}catch{reset('Could not read file.')}
};
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 a.download='stellar-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
function update(){
 try{$('fields').textContent=JSON.stringify(markers($('rid').value.trim()),null,2)}
 catch{$('fields').textContent='Use a 12-character lowercase hex run ID.'}
 reset('Run a scan to refresh results.');
}
for(const id of ['rid','own','format'])$(id).oninput=update;
function generate(){
 $('rid').value=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
 update();
}
$('plant').onclick=()=>{generate();$('fixture').open=true};
function sample(){
 generate();
 const fields=markers($('rid').value);
 $('own').value='checkout.example.org';
 fill([{event:'withdraw_started',url:'https://analytics.example.org/track',properties:{details:fields.bank_account_number}},
 {event:'invoice_paid',url:'https://checkout.example.org/log',payload:btoa(fields.memo)},
 {event:'checkout_opened'}],'Synthetic payment flow');
}
sample();
