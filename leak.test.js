const test=require('node:test'),assert=require('node:assert/strict');
const {markers,destination,records}=require('./markers');
const scan=require('./scan');
const {measure,cases}=require('./benchmark');
const id='abcdef123456',m=markers(id);
test('100 regression fixtures',()=>{
 assert.equal(cases.length,100);
 assert.deepEqual(measure(scan),{hits:64,exact:64,falseAlerts:0});
});
test('scope exact hits to a run',()=>{
 const input=records('ok\nTRACE '+m.bank_account_number,'text');
 assert.equal(scan(input,{id}).findings[0].event,2);
 assert.equal(scan(input,{id:'deadbeef0000'}).flagged,0);
});
test('classify by exact host without hiding findings',()=>{
 assert.equal(destination('https://example.org.evil.invalid','example.org'),'Other host');
 assert.equal(destination('https://horizon.stellar.org'),'Stellar endpoint');
 const f=scan({url:'https://example.org',data:m.memo},{id,own:'example.org'}).findings[0];
 assert.equal(f.destination,'Own host');
});
test('no user keys, URL, or raw values in exported findings',()=>{
 const r=scan({[id]:m.given_name,url:'https://'+id+'.invalid?memo='+m.memo},{id});
 assert.ok(r.flagged);assert.ok(!JSON.stringify(r).includes(id));
});
test('valid checksum distinguished from a lookalike',()=>{
 const k='GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
 assert.match(scan({data:k}).findings[0].kind,/valid checksum/);
 assert.equal(scan({data:k.slice(0,-1)+'A'}).findings[0].kind,'Pattern');
});
test('selected SEP-9 field',()=>assert.equal(scan({bank_account_number:'fake'}).findings[0].name,'SEP customer field'));
test('bad input never returns a clean scan',()=>{
 assert.throws(()=>records('oops'));assert.throws(()=>markers('invalid'));
});
const {minimal,sarif,priority}=require('./reports');
const {flows,example}=require('./scenarios');
for(const flow of Object.keys(flows))test('minimal '+flow,()=>{
 const rows=example(flow,id);
 const before=scan(rows,{id});
 assert.equal(before.flagged,2);
 assert.equal(before.findings.filter(f=>f.kind==='Exact match').length,2);
 assert.equal(scan(minimal(rows),{id}).flagged,0);
 assert.deepEqual(minimal(rows).map(x=>x.event),rows.map(x=>x.event));
});
test('minimal output allows no arbitrary event names or keys',()=>{
 assert.deepEqual(minimal({event:m.memo,[id]:m.given_name}),[{event:'activity'}]);
});
test('SARIF does not echo markers or hostnames',()=>{
 const out=sarif(scan(example('withdrawal',id),{id}));
 assert.equal(out.runs[0].results.length,2);
 assert.ok(!JSON.stringify(out).includes(id));
 assert.ok(!JSON.stringify(out).includes('example.org'));
});
test('priority separates potential credentials and heuristics',()=>{
 assert.equal(priority({name:'Possible secret'}),'Critical');
 assert.equal(priority({name:'Payment amount'}),'Review');
});
const sdk=require('.');
test('SDK checks JSONL without a file',()=>{
 const r=sdk.checkPrivacy('{"event":"a"}\n{"memo":"demo"}');
 assert.equal(r.findings[0].event,2);
 assert.throws(()=>sdk.checkPrivacy('{"memo":"demo"}\n{bad}'),/record 2/);
});
test('SDK raises an error without echoing values',()=>{
 assert.throws(()=>sdk.assertPrivate({memo:m.memo}),err=>err.report.flagged===1&&!JSON.stringify(err).includes(id));
 assert.equal(sdk.assertPrivate({event:'done'}).flagged,0);
});
test('minimal copy keeps approved fields only',()=>{
 const row={event:'invoice_paid',status:'confirmed',currency:'USDC',network:m.memo,payload:{secret:'demo'}};
 const r=sdk.reducedCopy(row);
 assert.deepEqual(r.data,[{event:'invoice_paid',status:'confirmed',currency:'USDC'}]);
 assert.equal(r.dropped,2);assert.equal(r.report.flagged,0);assert.ok(row.payload);
});
test('automatic log detection with embedded field names',()=>{
 assert.equal(sdk.checkPrivacy('INFO request memo=example amount=120').findings.length,2);
});
test('malformed JSON does not silently become text',()=>{
 assert.throws(()=>sdk.checkPrivacy('{"amount":'));
 assert.throws(()=>sdk.parseInput(' '));
});
test('plan puts a possible secret ahead of other findings and omits raw input',()=>{
 const r=scan([{amount:17},{private_key:'fake-private-token'}]);
 assert.match(r.nextSteps[0],/record 2/);
 assert.match(r.findings[1].guidance.verify,/cannot revoke/);
 assert.ok(!JSON.stringify(r).includes('fake-private-token'));
});
test('clean plans check coverage and encourage automated tests',()=>{
 const r=scan({event:'done'});
 assert.match(r.nextSteps[0],/captured/);
 assert.match(r.nextSteps[2],/automated/);
});
test('synthetic markers get field-level fixes in SARIF and JSON',()=>{
 const r=scan(example('withdrawal',id),{id});
 assert.match(r.findings[0].guidance.change,/bank details/);
 assert.match(sarif(r).runs[0].results[1].message.text,/routing memo/);
});
