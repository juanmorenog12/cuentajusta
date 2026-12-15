// Actual application mock-DOM integration with production evidence/review modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),harness=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8').split('function suite(a,check)')[0];
const extra=['evidence.js','review.js'].map(n=>fs.readFileSync(path.join(root,'vendor/ppocr',n),'utf8')).join('\n');
const anchor='+scripts[1]+"\\nreturn {';
const instrumented=harness.replace(anchor,'+scripts[1]+"\\n"+extra+"\\nreturn {review:BillocateReview,evidence:BillocateEvidence,');
assert.notEqual(instrumented,harness);
const build=()=>new Function('require','__dirname','extra',instrumented+'\nreturn api;')(require,__dirname,extra);
const find=(root,predicate)=>{
 if(predicate(root))return root;
 for(const n of root.children||[]){if(n&&typeof n==='object'){const got=find(n,predicate);if(got)return got;}}
 return null;
};
const button=(n,t)=>find(n,x=>x.tagName==='button'&&x.textContent===t);
const fields=a=>a.$('smartReview').children.filter(x=>x.attrs?.['data-state']==='pending');
const field=(a,key)=>find(a.$('smartReview'),x=>x.attrs?.id==='smart-'+key);
const click=(node,t)=>{const b=button(node,t);assert.ok(b&&!b.disabled,'missing '+t);b.onclick();};
function verifyAll(a){
 let guard=0;
 while(fields(a).length){
  assert.ok(++guard<100,'review loop');
  const row=fields(a)[0],yes=button(row,'Correcto')||button(row,'No figura en la factura');
  assert.ok(yes&&!yes.disabled,'field cannot be confirmed');yes.onclick();
 }
 assert.equal(a.review.pendingCount(),0);
}
function correct(a,key,value){
 click(field(a,key),'Incorrecto');
 const inp=find(field(a,key),x=>x.tagName==='input');assert.ok(inp);
 inp.value=value;inp.oninput();click(field(a,key),'Confirmar cambio');
}
function importScan(a,raw){a.review.markScan();a.$('raw').value=raw;a.importText();}
function assign(a){a.state.items.forEach(it=>it.assigned=[a.state.people[0].id]);a.$('reviewed').checked=true;a.render();}
let a=build();
importScan(a,'Soda 3.49\nBread 2.00\nSubtotal 5.49\nTax 0.50\nTotal 5.99');
assert.equal(a.review.pendingCount(),8);
assign(a);assert.equal(a.$('copy').disabled,true);assert.equal(a.$('shareBill').disabled,true);
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
a.state.items[0].price='3.50';a.render();assert.equal(a.$('copy').disabled,true);assert.ok(a.review.pendingCount()>0);
correct(a,'g1-price','3.51');assert.equal(a.state.items[0].price,'3.51');assert.equal(a.$('printedSub').value,'5.49');assert.equal(a.$('printedTotal').value,'5.99');assert.equal(a.review.pendingCount(),0);
assign(a);assert.equal(a.$('copy').disabled,true,'confirmed mismatch must not export');
click(field(a,'g1-price'),'Revisar de nuevo');correct(a,'g1-price','3.49');assign(a);assert.equal(a.$('copy').disabled,false);
click(field(a,'g1-price'),'Revisar de nuevo');correct(a,'g1-price','-1.00');assert.equal(a.state.items[0].price,'3.49');assert.ok(a.review.pendingCount());click(field(a,'g1-price'),'Cancelar');verifyAll(a);
a=build();importScan(a,'2 x Soda 5.01\nBread 2.00\nSubtotal 7.01\nTotal 7.01');
assert.equal(a.state.items.length,3);a.state.items.forEach(it=>it.assigned=[a.state.people[0].id]);correct(a,'g1-qty','3');
assert.equal(a.state.items.length,4);assert.deepEqual(a.state.items.slice(0,3).map(x=>x.price),['1.67','1.67','1.67']);assert.ok(a.state.items.slice(0,3).every(x=>!x.assigned.length));assert.ok(a.state.items[3].assigned.length);assert.equal(a.$('printedTotal').value,'7.01');
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
a.state.items.splice(0,1);a.render();assert.ok(a.review.pendingCount());assert.equal(a.$('copy').disabled,true);
const draft=a.draftSnapshot();assert.equal(draft.smartReviewRequired,true);assert.equal(Object.hasOwn(draft,'sourceTrace'),false);assert.equal(Object.hasOwn(draft,'bundle'),false);
const b=build();b.storage.set('cuenta-justa-draft-v1',JSON.stringify(draft));b.$('restoreDraft').onclick();
assert.ok(b.review.pendingCount()>0);assert.equal(b.$('copy').disabled,true);
a=build();const raw='1 Soda 3.49\n1 Bread 3.49\nSubtotal 6.98\nTax 0.00\nTip 0.00\nTotal 6.98';
const low=raw.indexOf('3.49');
const map=Array.from(raw,(ch,i)=>/\s/.test(ch)?null:{photoIndex:i<=low+3?0:1,x0:10,y0:10,x1:20,y1:20,conf:.99,minConf:i>=low&&i<low+4?.6:.99});
a.evidence.save({text:raw,map,photos:[]});importScan(a,raw);
assert.equal(field(a,'g1-price').attrs['data-state'],'pending');assert.equal(field(a,'g2-price').attrs['data-state'],'clear');assert.ok(button(field(a,'g1-price'),'Ver fragmento de la factura'));
a.evidence.clear();assert.equal(field(a,'g2-price').attrs['data-state'],'pending');assert.equal(button(field(a,'g1-price'),'Ver fragmento de la factura'),null);
a=build();importScan(a,'Soda 3.49\nSubtotal 3.49');assert.equal(button(field(a,'printedTotal'),'Correcto').disabled,true);correct(a,'printedTotal','3.49');verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);

// Signed charges and explicit changes to a printed reference must remain independent.
a=build();importScan(a,'Meal 20.00\nSubtotal 20.00\nSales Tax 1.40\nService Charge 2.00\nTotal 23.40');
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
click(field(a,'tax'),'Revisar de nuevo');correct(a,'tax','1.50');assert.equal(a.$('tax').value,'1.50');assert.equal(a.$('printedTotal').value,'23.40');assign(a);assert.equal(a.$('copy').disabled,true);
click(field(a,'tax'),'Revisar de nuevo');correct(a,'tax','1.40');
const fee=find(a.$('smartReview'),x=>x.attrs?.id?.startsWith('smart-f')&&x.textContent.includes('Service Charge'));
assert.ok(fee);const feeKey=fee.attrs.id.slice(6);click(fee,'Revisar de nuevo');correct(a,feeKey,'3.00');assert.equal(a.state.fees[0].value,'3.00');assert.equal(a.$('printedTotal').value,'23.40');assign(a);assert.equal(a.$('copy').disabled,true);
click(field(a,feeKey),'Revisar de nuevo');correct(a,feeKey,'2.00');assign(a);assert.equal(a.$('copy').disabled,false);
a.$('hasFees').value='no';a.render();assert.ok(field(a,'structure'));assert.ok(a.review.pendingCount());assign(a);assert.equal(a.$('copy').disabled,true);
// A detached confirmation control cannot verify a changed value.
a=build();importScan(a,'Soda 3.49\nSubtotal 3.49\nTotal 3.49');
const stale=button(field(a,'g1-price'),'Correcto');
a.state.items[0].price='3.50';a.render();stale.onclick();
assert.equal(field(a,'g1-price').attrs['data-state'],'pending');


// B-01: a parser quantity warning must override even 0.999 character confidence.
// The total can reconcile while the number of purchased units is wrong.
function highConfidence(a,raw){
 a.evidence.save({text:raw,photos:[],map:Array.from(raw,ch=>/\s/.test(ch)?null:{photoIndex:0,x0:10,y0:10,x1:20,y1:20,conf:.999,minConf:.999})});
 importScan(a,raw);
}
a=build();
highConfidence(a,'7 Corona 5.99\nSubtotal 5.99\nTax 0.00\nTip 0.00\nTotal 5.99');
assert.equal(a.state.items.length,7);
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
assert.ok(field(a,'g1-qty').textContent.includes('Cantidad que requiere verificación independiente'));
assert.equal(field(a,'g1-price').attrs['data-state'],'clear');
assign(a);assert.equal(a.$('copy').disabled,true);assert.equal(a.$('shareBill').disabled,true);
correct(a,'g1-qty','1');assert.equal(a.state.items.length,1);assert.equal(a.state.items[0].price,'5.99');assert.equal(a.$('printedTotal').value,'5.99');
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
// Even a small ambiguous quantity triggers the warning independently of odd-cent division or large quantity.
a=build();highConfidence(a,'2 Soda 6.00\nSubtotal 6.00\nTax 0.00\nTip 0.00\nTotal 6.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
assign(a);assert.equal(a.$('copy').disabled,true);
click(field(a,'g1-qty'),'Correcto');assign(a);assert.equal(a.$('copy').disabled,false);
// Explicit, evenly divisible small quantities with reliable evidence are not unnecessarily flagged.
a=build();highConfidence(a,'2 x Soda 6.00\nSubtotal 6.00\nTax 0.00\nTip 0.00\nTotal 6.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
// Explicit large quantities and nondivisible lines still require review.
a=build();highConfidence(a,'5 x Soda 10.00\nSubtotal 10.00\nTax 0.00\nTip 0.00\nTotal 10.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
a=build();highConfidence(a,'2 x Soda 5.01\nSubtotal 5.01\nTax 0.00\nTip 0.00\nTotal 5.01');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
assert.equal(a.state.items.reduce((s,it)=>s+Math.round(Number(it.price)*100),0),501);
// A formerly clear quantity must become pending when a price edit creates an odd-cent split.
a=build();highConfidence(a,'2 x Soda 6.00\nSubtotal 6.00\nTax 0.00\nTip 0.00\nTotal 6.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
a.state.items[0].price='3.01';a.render();
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
assign(a);assert.equal(a.$('copy').disabled,true);
// I-01 source-level checks. Real mobile bounds/hit testing belongs in the browser audit.
assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('.photoCard .photoThumb{transform:none!important;'));
assert.ok(extra.includes('if(p.rotation%360!==0&&!p.crop)')&&extra.includes('if(img)drawCropThumbnail(p,img)'));


// N-02: a high-confidence explicit 1 cannot certify an originally misread 2.
a=build();highConfidence(a,'1 Fries 7.00\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');assign(a);assert.equal(a.$('copy').disabled,true);
correct(a,'g1-qty','2');verifyAll(a);assign(a);assert.equal(a.state.items.length,2);assert.equal(a.$('copy').disabled,false);
// N-01: localize exact warnings without suppressing the independent high-qty/odd-cent rules.
a=build();highConfidence(a,'2 Fries 7.00\n2 x Soda 6.00\nSubtotal 13.00\nTax 0.00\nTip 0.00\nTotal 13.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');assert.equal(field(a,'g2-qty').attrs['data-state'],'clear');
assert.ok(!a.$('parseStatus').textContent.includes('unidades asignables'));
// O-01: implicit quantities remain pending but expose the exact row for review.
a=build();highConfidence(a,'Fries 7.00\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
assert.ok(button(field(a,'g1-qty'),'Ver fragmento de la factura'));
assert.ok(field(a,'g1-qty').textContent.includes('Se muestra la línea completa'));

console.log('Smart Review integration: confirmation, corrections, invalid money, quantity allocation, draft re-review, distinct evidence and financial gates passed (mock DOM).');
