// Actual application mock-DOM integration with production evidence/review modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),harness=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8').split('function suite(a,check)')[0];
const extra=['evidence.js','review.js'].map(n=>fs.readFileSync(path.join(root,'vendor/ppocr',n),'utf8')).join('\n');
const anchor='+scripts[1]+"\\nreturn {';
const instrumented=harness.replace(anchor,'+scripts[1]+"\\n"+extra+"\\nreturn {review:BillocateReview,evidence:BillocateEvidence,');
assert.notEqual(instrumented,harness);
let lastA=null;const build=()=>(lastA=new Function('require','__dirname','extra',instrumented+'\nreturn api;')(require,__dirname,extra));
const find=(root,predicate)=>{
 if(predicate(root))return root;
 for(const n of root.children||[]){if(n&&typeof n==='object'){const got=find(n,predicate);if(got)return got;}}
 return null;
};
const button=(n,t)=>find(n,x=>x.tagName==='button'&&x.textContent===t);
const fields=a=>a.$('smartReview').children.filter(x=>x.attrs?.['data-state']==='pending');
const field=(a,key)=>find(a.$('smartReview'),x=>x.attrs?.id==='smart-'+key);
// Beta 1.16: a product's amount and quantity share one card with one "Correct" and per-value "Fix" buttons.
const cardOf=n=>{const m=n?.attrs?.id?.match(/^smart-(g\d+)-(?:price|qty)$/);return m&&lastA?field(lastA,'item-'+m[1]):null;};
const btnFor=(node,t)=>{let b=button(node,t);const c=cardOf(node);
 if(!b&&c)b=button(c,t)||(/^(?:Correcto|Confirmar importe y)/.test(t)?button(c,'Correcto')||button(c,'Correcto (importe y cantidad)'):null)||(t==='Incorrecto'?button(node,'Corregir importe')||button(node,'Corregir cantidad'):null);
 return b;};
const click=(node,t)=>{const b=btnFor(node,t);assert.ok(b&&!b.disabled,'missing '+t);b.onclick();};
function verifyAll(a){
 let guard=0;
 while(fields(a).length){
  assert.ok(++guard<100,'review loop');
  const row=fields(a)[0],yes=button(row,'Correcto')||button(row,'Correcto (importe y cantidad)')||button(row,'No figura en la factura');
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
click(field(a,'g1-price'),'Marcar para revisar');correct(a,'g1-price','3.49');verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
click(field(a,'g1-price'),'Marcar para revisar');correct(a,'g1-price','-1.00');assert.equal(a.state.items[0].price,'3.49');assert.ok(a.review.pendingCount());click(field(a,'g1-price'),'Cancelar');verifyAll(a);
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
assert.equal(field(a,'g1-price').attrs['data-state'],'pending');assert.equal(field(a,'g2-price').attrs['data-state'],'clear');assert.ok(button(field(a,'item-g1'),'Ver fragmento de la factura'));
a.evidence.clear();assert.equal(field(a,'g2-price').attrs['data-state'],'pending');assert.equal(button(field(a,'item-g1'),'Ver fragmento de la factura'),null);
a=build();importScan(a,'Soda 3.49\nSubtotal 3.49');assert.equal(button(field(a,'printedTotal'),'Correcto').disabled,true);correct(a,'printedTotal','3.49');verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);

// Signed charges and explicit changes to a printed reference must remain independent.
a=build();importScan(a,'Meal 20.00\nSubtotal 20.00\nSales Tax 1.40\nService Charge 2.00\nTotal 23.40');
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
click(field(a,'tax'),'Marcar para revisar');correct(a,'tax','1.50');assert.equal(a.$('tax').value,'1.50');assert.equal(a.$('printedTotal').value,'23.40');assign(a);assert.equal(a.$('copy').disabled,true);
click(field(a,'tax'),'Marcar para revisar');correct(a,'tax','1.40');
const fee=find(a.$('smartReview'),x=>x.attrs?.id?.startsWith('smart-f')&&x.textContent.includes('Service Charge'));
assert.ok(fee);const feeKey=fee.attrs.id.slice(6);click(fee,'Marcar para revisar');correct(a,feeKey,'3.00');assert.equal(a.state.fees[0].value,'3.00');assert.equal(a.$('printedTotal').value,'23.40');assign(a);assert.equal(a.$('copy').disabled,true);
click(field(a,feeKey),'Marcar para revisar');correct(a,feeKey,'2.00');assign(a);assert.equal(a.$('copy').disabled,false);
a.$('hasFees').value='no';a.render();assert.ok(field(a,'structure'));assert.ok(a.review.pendingCount());assign(a);assert.equal(a.$('copy').disabled,true);
// A detached confirmation control cannot verify a changed value.
a=build();importScan(a,'Soda 3.49\nSubtotal 3.49\nTotal 3.49');
const stale=btnFor(field(a,'g1-price'),'Correcto');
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
assert.ok(field(a,'item-g1').textContent.includes('Cantidad que requiere verificación independiente'));
assert.equal(field(a,'g1-price').attrs['data-state'],'clear');
assign(a);assert.equal(a.$('copy').disabled,true);assert.equal(a.$('shareBill').disabled,true);
correct(a,'g1-qty','1');assert.equal(a.state.items.length,1);assert.equal(a.state.items[0].price,'5.99');assert.equal(a.$('printedTotal').value,'5.99');
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
// Beta 1.11: a clearly read small "2 Name" quantity on a reconciled bill is accepted; the user can still reopen it.
a=build();highConfidence(a,'2 Soda 6.00\nSubtotal 6.00\nTax 0.00\nTip 0.00\nTotal 6.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
click(field(a,'g1-qty'),'Marcar para revisar');assign(a);assert.equal(a.$('copy').disabled,true);
click(field(a,'g1-qty'),'Correcto');assign(a);assert.equal(a.$('copy').disabled,true);
assert.equal(field(a,'printedTotal').attrs['data-state'],'pending');
click(field(a,'printedTotal'),'Correcto');assign(a);assert.equal(a.$('copy').disabled,false);
// Explicit, evenly divisible small quantities with reliable evidence are not unnecessarily flagged.
a=build();highConfidence(a,'2 x Soda 6.00\nSubtotal 6.00\nTax 0.00\nTip 0.00\nTotal 6.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
// Beta 1.8 policy: on a reconciled bill a readable, divisible quantity cannot move money.
a=build();highConfidence(a,'5 x Soda 10.00\nSubtotal 10.00\nTax 0.00\nTip 0.00\nTotal 10.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
// Nondivisible lines still require review.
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


// Beta 1.8 (supersedes N-02): on a reconciled bill an explicit 1 is clear; the user can still
// mark it for review and correct it, and the line amount never changes.
a=build();highConfidence(a,'1 Fries 7.00\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
click(field(a,'g1-qty'),'Marcar para revisar');correct(a,'g1-qty','2');verifyAll(a);assign(a);assert.equal(a.state.items.length,2);assert.equal(a.$('copy').disabled,false);
// N-01: localize exact warnings without suppressing the independent high-qty/odd-cent rules.
a=build();highConfidence(a,'2 Fries 7.00\n2 x Soda 6.00\nSubtotal 13.00\nTax 0.00\nTip 0.00\nTotal 13.00');
// Beta 1.11: a clearly read "2 Name" prefix on a reconciled bill is accepted.
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');assert.equal(field(a,'g2-qty').attrs['data-state'],'clear');
assert.ok(!a.$('parseStatus').textContent.includes('unidades asignables'));
// ...but stays pending when that digit is not read clearly, or the bill does not reconcile.
{const raw='2 Fries 7.00\n2 x Soda 6.00\nSubtotal 13.00\nTax 0.00\nTip 0.00\nTotal 13.00';a=build();
 a.evidence.save({text:raw,photos:[],map:Array.from(raw,(ch,i)=>/\s/.test(ch)?null:{photoIndex:0,x0:10,y0:10,x1:20,y1:20,conf:i===0?.6:.999,minConf:i===0?.6:.999})});importScan(a,raw);
 assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');}
a=build();highConfidence(a,'2 Fries 7.00\n2 x Soda 6.00\nSubtotal 13.00\nTax 0.00\nTip 0.00\nTotal 14.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');
// Beta 1.2: a plain single unit (reliable amount is the only number on its row, no
// quantity or unit-price neighbour) needs no separate confirmation.
a=build();highConfidence(a,'Fries 7.00\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00');
assert.equal(field(a,'g1-qty').attrs['data-state'],'clear');
// O-01 / development misses: a printed number implying another unit count keeps it pending.
for(const text of ['Fries 7.00\n2 @ 3.50','Fries 2 7.00','Fries 3.50 7.00','Fries 7.00\n($3.50 c/u)','5\nFries 7.00','Fries 7.00\n2 x 3.50']){
 a=build();highConfidence(a,text+'\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00');
 assert.equal(field(a,'g1-qty').attrs['data-state'],'pending',text);
}
a=build();highConfidence(a,'Fries 7.00\n2 @ 3.50\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00');
assert.ok(button(field(a,'item-g1'),'Ver fragmento de la factura'));
assert.ok(field(a,'item-g1').textContent.includes('Se muestra la línea completa'));
// Without photo evidence (typed or restored text) nothing becomes clear.
a=build();a.$('raw').value='Fries 7.00\nSubtotal 7.00\nTax 0.00\nTip 0.00\nTotal 7.00';a.review.markScan();a.importText();
assert.equal(field(a,'g1-qty').attrs['data-state'],'pending');

// Alpha 10: semantic risks cannot become clear merely because digits reconcile.
a=build();highConfidence(a,'Guest 4 12.00\n1 Taco 0.00\nSubtotal 12.00\nTax 1.00\nTip 0.00\nTotal 13.00');
assert.equal(a.state.items.some(x=>x.name==='Guest 4'),false);
assert.equal(field(a,'receipt-layout').attrs['data-state'],'pending');
// Beta 1.14: the structural doubt is one whole-receipt check; readable fields are not re-flagged.
assert.equal(field(a,'g1-price').attrs['data-state'],'clear');
assign(a);assert.equal(a.$('copy').disabled,true);
assert.equal(button(field(a,'receipt-layout'),'Correcto'),null);
assert.ok(button(field(a,'receipt-layout'),'Revisé toda la factura'));
click(field(a,'receipt-layout'),'Revisé toda la factura');a.state.items[0].price='12.00';a.render();
assert.equal(field(a,'receipt-layout').attrs['data-state'],'pending','layout acknowledgement reopens after edit');
const riskDraft=a.draftSnapshot();assert.equal(riskDraft.smartStructureRequired,true);
const restored=build();restored.storage.set('cuenta-justa-draft-v1',JSON.stringify(riskDraft));restored.$('restoreDraft').onclick();
assert.equal(field(restored,'receipt-layout').attrs['data-state'],'pending');
// Explicit combined confirmation validates both values, never changes either.
a=build();importScan(a,'Tea 5.00\nSubtotal 5.00\nTax 0.50\nTotal 5.50');
const combined=btnFor(field(a,'g1-price'),'Confirmar importe y 1 unidad(es)');assert.ok(combined);
combined.onclick();assert.equal(field(a,'g1-price').attrs['data-state'],'confirmed');assert.equal(field(a,'g1-qty').attrs['data-state'],'confirmed');
assert.equal(a.state.items[0].price,'5.00');assert.equal(a.state.items[0].qty,1);
a.state.items[0].price='5.01';a.render();combined.onclick();
assert.equal(field(a,'g1-price').attrs['data-state'],'pending');
// Empty OCR account cannot be confirmed.
a=build();a.setup([{id:1,name:'A',autoName:0}],[{id:2,name:'Previous bill',qty:1,price:'3.00',assigned:[1]}]);highConfidence(a,'Guest 3 12.00\nSubtotal 12.00\nTax 0.00\nTotal 12.00');
assert.equal(a.state.items[0].name,'Previous bill');assign(a);assert.ok(a.$('copy').disabled);assert.ok(a.$('reviewed').disabled);click(a.$('parseStatus'),'Continuar con la cuenta anterior o editar manualmente');assign(a);assert.ok(!a.$('copy').disabled);
// Financial aliases, an independently printed reverse tax, and a validated tax table.
a=build();
for(const t of ['Amt Due','Total (Eat In)','06/23 18:22 TOTAL','Total S']){
 const raw='Meal 10.00\nSubtotal 10.00\nTax 0.80\n'+t+(t.endsWith(' S')?'10.80':' 10.80');assert.equal(a.parseReceipt(raw).total,1080,t);
}
const reverse=a.parseReceipt('Tea 10.00\nSubtotal 10.00\n0.80\nTax\nTotal 10.80');assert.equal(reverse.tax,80);assert.equal(reverse.reviewRequired,true);
const invalidReverse=a.parseReceipt('Tea 10.00\nSubtotal 10.00\n0.70\nTax\nTotal 10.80');assert.equal(invalidReverse.tax,0);
const table='2 Tea 4.00 8.00 T\n1 Cake 2.001\nTAX and SERVICE Detail\nSALES TAX 5% 10.00 0.50 10.50\nSERVICE10% 1.00\nTOTAL 11.50';
const good=a.parseReceipt(table);assert.deepEqual(good.items.map(x=>[x.name,x.price,x.qty]),[['Tea',800,2],['Cake',200,1]]);assert.equal(good.tax,50);assert.equal(good.fees[0].value,100);assert.equal(good.structureReview,true);
const wrong=a.parseReceipt(table.replace('TOTAL 11.50','TOTAL 15.50'));assert.ok(!wrong.items.some(x=>x.name==='Cake'));
const gratuity=a.parseReceipt('Tea 10.00\n15% Gratuity 1.50\nTotal 11.50');assert.equal(gratuity.tip,150);assert.ok(gratuity.structureReview);
assert.equal(a.parseReceipt('Tea 10.00\nTotal 10.00\n15% Gratuity 1.50').tip,0);
// S-01: an ambiguous row partner blocks only the affected rows when every flagged row is traced.
const riskScan=(raw,risky)=>{
 const a=build();let line=0;
 a.evidence.save({text:raw,associationRisk:true,photos:[],map:Array.from(raw,ch=>{if(ch==='\n'){line++;return null;}return /\s/.test(ch)?null:{photoIndex:0,x0:1,y0:1,x1:2,y1:2,conf:.999,minConf:.999,...(risky.includes(line)?{risk:true}:{})};})});
 importScan(a,raw);return a;
};
a=riskScan('2 x Tea 5.00\n2 x Cake 4.00\nSubtotal 9.00\nTax 0.50\nTotal 9.50',[0]);
assert.equal(field(a,'receipt-layout'),null);
for(const k of ['g1-price','g1-qty','printedTotal'])assert.equal(field(a,k).attrs['data-state'],'pending');
for(const k of ['g2-price','g2-qty','tax'])assert.equal(field(a,k).attrs['data-state'],'clear');
assert.ok(find(field(a,'item-g1'),x=>x.tagName==='small'&&/pertenece a este producto/.test(x.textContent)));
assign(a);assert.ok(a.$('copy').disabled);
click(field(a,'g1-price'),'Correcto');assign(a);assert.ok(a.$('copy').disabled);
verifyAll(a);assign(a);assert.equal(a.$('copy').disabled,false);
// A flagged row that no imported field explains falls back to the whole-receipt review.
a=riskScan('2 x Tea 5.00\nTHANK YOU\n2 x Cake 4.00\nSubtotal 9.00\nTax 0.50\nTotal 9.50',[1]);
assert.equal(field(a,'receipt-layout'),null);
// A flagged amount that no imported field explains falls back to the whole-receipt review.
a=riskScan('2 x Tea 5.00\nCHANGE 3.00\n2 x Cake 4.00\nSubtotal 9.00\nTax 0.50\nTotal 9.50',[1]);
for(const k of ['receipt-layout','printedTotal'])assert.equal(field(a,k).attrs['data-state'],'pending');
// Beta 1.14: one whole-receipt check instead of every field.
assert.equal(field(a,'g1-price').attrs['data-state'],'clear');
assign(a);assert.ok(a.$('copy').disabled);
// Without flagged rows the guard adds nothing.
a=riskScan('2 x Tea 5.00\n2 x Cake 4.00\nSubtotal 9.00\nTax 0.50\nTotal 9.50',[]);
assert.equal(field(a,'receipt-layout'),null);assert.equal(field(a,'g1-price').attrs['data-state'],'clear');
a=build();a.review.markScan();
const proposal=a.parseReceipt('Tea 5.00\nCake 4.00\nSubtotal 9.00\nTax 0.50\nXYZ 9.50');
assert.equal(proposal.total,950);assert.ok(proposal.reviewRequired);
assert.ok(proposal.notes.some(n=>n.startsWith('Total sugerido')));
const conflict=a.parseReceipt('Tea 5.00\nCake 4.00\nSubtotal 9.00\nTax 0.50\nXYZ 9.50\nTotal 10.00');
assert.equal(conflict.total,1000);assert.ok(conflict.structureReview);
console.log('Smart Review integration: confirmation, corrections, invalid money, quantity allocation, draft re-review, distinct evidence, row-level S-01 guard, arithmetic proposals and financial gates passed (mock DOM).');
// Beta 1.13: "It is 1 dish" merges imported units without changing the amount; it can be undone.
{a=build();highConfidence(a,'2 Tacos 12.00\nSubtotal 12.00\nTax 0.00\nTip 0.00\nTotal 12.00');
 assert.equal(a.state.items.length,2);
 const it=a.state.items[0];it.unitsBefore=2;a.setItemUnits?a.setItemUnits(it,1):a.review.setUnits(it.id,1);
 assert.equal(a.state.items.length,1);assert.equal(a.state.items[0].price,'12.00');
 assert.equal(field(a,'g1-qty').attrs['data-state'],'confirmed');
 a.review.setUnits(a.state.items[0].id,2);assert.equal(a.state.items.length,2);
 assert.equal(a.state.items.reduce((s,x)=>s+Math.round(Number(x.price)*100),0),1200);
 console.log('Beta 1.13 unit merge/split passed.');}
// Beta 1.14: "$" read as "S" in a price column, and category summaries are not items.
{a=build();highConfidence(a,'Mashed Potatoes      S12.00\n2 x Espresso      S10.00\nSize S 3.00\nFood Total  S15.00\nAlcohol Total  $10.00\nTotal bebidas  $10.00\nSub Total   $25.00\nTax   $0.00\nTotal   S25.00');
 assert.deepEqual(a.state.items.map(x=>[x.name,x.price]),[['Mashed Potatoes','12.00'],['Espresso (1/2)','5.00'],['Espresso (2/2)','5.00'],['Size S','3.00']]);
 assert.equal(field(a,'g1-price').attrs['data-state'],'clear');
 console.log('Beta 1.14 S-as-dollar and category summaries passed.');}
