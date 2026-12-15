// Run locally: node tests/regression.cjs (no external dependencies).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(const x of scripts)new Function(x);
const pre=scripts[0].slice(0,scripts[0].indexOf('collectStatic();applyLanguage();'));
const api=new Function("\nconst nodes=new Map(),listeners=new Map(),storage=new Map();\nclass E{constructor(tag='div'){this.tagName=tag;this.children=[];this.attrs={};this.style={};this.value='';this._text='';this.checked=false;this.hidden=false;this.isConnected=true;this.disabled=false;this.dataset={};}\nsetAttribute(k,v){this.attrs[k]=String(v);if(k==='id')nodes.set(String(v),this);}getAttribute(k){return this.attrs[k]??null;}\nappend(...a){this.children.push(...a);for(const c of a)if(c&&typeof c==='object')c.parentElement=this;}\nreplaceChildren(...a){for(const c of this.children)if(c&&typeof c==='object')c.isConnected=false;this.children=[];this._text='';this.append(...a);}\nset textContent(s){this.children=[];this._text=String(s);}get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('');}\naddEventListener(k,f){this['on'+k]=f;}}\nconst document={documentElement:new E('html'),getElementById(id){if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);},createElement:t=>new E(t),addEventListener(k,f){let a=listeners.get(k)||[];a.push(f);listeners.set(k,a);},dispatchEvent(e){for(const f of listeners.get(e.type)||[])f(e);}};\nconst localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};\nconst Event=class{constructor(type){this.type=type;}};\nconst URL={createObjectURL:()=> 'blob:local',revokeObjectURL:()=>{}};\nconst navigator={userAgent:'iPhone',share:async()=>{}};\nconst confirm=()=>true;\nfor(const [id,value] of Object.entries({tax:'0.00',tip:'0.00',taxInputMode:'fixed',tipInputMode:'fixed',tipMode:'equal',hasFees:'no',printedSub:'',printedTotal:''}))document.getElementById(id).value=value;\n"+pre+'\n'+scripts[1]+"\nreturn {compute,chooseReceiptFormat,fairItemShares,normalizeFeeDecision,accessiblePersonName,extractAmount,financialKind,financialOCRLabel,oneDigitOCRChange,suggestChargeCorrection,chargeValidationData,acceptChargeSuggestion,renderChargeOCRValidation,importText,cleanReceiptLabel,suggestSubtotalCorrection,currentOCRSuggestion,acceptOCRSuggestion,renderOCRValidation,balancedCharges,buildDetailedShare,allocate,parseReceipt,mergeReceiptPages,recoverNoisyPrice,clampCrop,rotateCrop,cropGeometry,cropIsFull,convertFeeValue,liveConsumption,validNames,nameIssues,nameKey,nextAutoName,validDraft,draftSnapshot,phoneShareAvailable,matchesNetDiscountSubtotal,chooseLanguage,render,drawPeople,drawItems,drawFees,drawPhotos,addPerson,invalidate,storage,$,get state(){return {people,items,fees,photos}},setup(p,i,f=[]){pendingFormat=null;ocrQuantityReview=false;$('verifiedUnitCount').value='';ocrReviewNotes=[];ocrReviewRequired=false;$('amountAmbiguityAck').checked=false;people=p;items=i;fees=f;nextId=1000;$('hasFees').value=f.length?'yes':'no';setChargeMode('tax','fixed');setChargeMode('tip','fixed');$('tax').value='0.00';$('tip').value='0.00';$('printedSub').value='';$('printedTotal').value='';$('reviewed').checked=false;drawPeople();drawItems();drawFees();render();}};\n")();
function suite(a,check){
 const p=[{id:1,name:'Juan',autoName:0},{id:2,name:'Juan M',autoName:0}],it=[{id:10,name:'Item A',price:'10.00',qty:1,assigned:[1,2]},{id:11,name:'Item B',price:'5.01',qty:1,assigned:[2]},{id:12,name:'Item C',price:'3.00',qty:1,assigned:[]}];
 a.setup(p,it);let l=a.liveConsumption();check(l.values.join(',')==='500,1001'&&l.pending===300&&l.assigned===2,'live partial allocation');
 check(a.$('unassignedRow').getAttribute('data-state')==='pending'&&a.$('unassignedAmount').textContent==='$3.00','pending visual state');
 a.state.items[2].assigned=[1];a.render();check(a.$('unassignedRow').getAttribute('data-state')==='complete'&&a.$('unassignedAmount').textContent==='$0.00'&&a.$('assignmentCount').getAttribute('data-complete')==='true'&&a.$('assignmentProgress').style.width==='100%','complete visual state');
 a.state.items[2].price='invalid';a.render();check(a.$('unassignedRow').getAttribute('data-state')==='unknown'&&a.$('assignmentCount').getAttribute('data-complete')==='false','invalid visual state');a.state.items[2].price='3.00';a.state.items[2].assigned=[];a.render();
 a.state.people[1].name=' JUAN ';a.render();check(!a.validNames()&&a.$('personName1').getAttribute('aria-invalid')==='true'&&a.$('personName2').getAttribute('aria-invalid')==='true'&&a.$('copy').disabled&&a.$('reviewed').disabled,'duplicate name blocked');
 a.state.people[1].name='Juan M';a.render();check(a.validNames()&&!a.$('reviewed').disabled,'unique names');
 a.state.people[1].name='   ';a.render();check(!a.validNames(),'empty name');a.state.people[1].name='Juan M';a.render();
 check(a.nameKey('  Juan   M ')==='juan m','name normalization');
 a.setup([{id:1,name:'',autoName:1},{id:3,name:'',autoName:3}],[]);check(a.nextAutoName()===2,'auto names gap');a.addPerson();check(a.validNames()&&a.state.people[2].autoName===2,'no generated duplicate');
 const q=a.parseReceipt('Burger\\n$12.00\\nSoda\\n$3.00\\nSubtotal\\n$15.00\\nTax\\n$1.20\\nTotal\\n$16.20'.replaceAll('\\n','\n'));check(q.items.length===2&&q.sub===1500&&q.tax===120&&q.total===1620,'standalone prices');
 const normal=a.parseReceipt('Burger 12.00\nSoda 3.00\nSubtotal 15.00\nTax 1.20\nTotal 16.20');check(normal.items.length===2&&normal.total===1620,'normal parser regression');
 const suggest=a.parseReceipt('Burger 12.00\nSubtotal 12.00\nTotal 12.00\nSuggested tip\n18%\n$2.16');check(suggest.tip===0&&suggest.total===1200,'suggestions ignored');
 const reverse=a.parseReceipt(a.mergeReceiptPages(['Subtotal 15.00\nTax 1.20\nTotal 16.20','Burger 12.00\nSoda 3.00']).text);check(reverse.items.length===2&&reverse.total===1620,'reversed photos');
 check(a.convertFeeValue({type:'percent',value:'1.75'},'fixed',10299)==='1.80','fee conversion');check(a.convertFeeValue({type:'fixed',value:'1.80'},'percent',10299)==='1.75','fee reverse');
 check(a.convertFeeValue({type:'percent',value:'-10'},'fixed',10299)==='-10.30','negative fee conversion');
 let rejected=false;try{a.convertFeeValue({type:'fixed',value:'1.00'},'percent',0)}catch{rejected=true}check(rejected,'zero subtotal conversion blocked');
 rejected=false;try{a.convertFeeValue({type:'fixed',value:'0.01'},'percent',100000000)}catch{rejected=true}check(rejected,'inexact conversion blocked');
 check(a.phoneShareAvailable('iPhone',()=>{})&&!a.phoneShareAvailable('Windows NT',()=>{})&&!a.phoneShareAvailable('iPad',()=>{})&&!a.phoneShareAvailable('iPhone',undefined),'mobile only share');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();let c=a.compute();check(c.total===1080&&a.matchesNetDiscountSubtotal(c,1000,'10.80')&&!a.$('copy').disabled,'net discount subtotal');check(!a.matchesNetDiscountSubtotal(c,1000,'10.81'),'wrong total rejected');
 a.invalidate();check(a.$('copy').disabled&&!a.$('reviewed').checked,'confirmation invalidation');
 const d=a.draftSnapshot();check(a.validDraft(d)&&!('photos' in d)&&!('raw' in d),'draft safe data shape');
 check(!a.validDraft({...d,people:[...d.people,d.people[0]]}),'malformed draft rejected');
 a.$('draftOptIn').checked=true;a.$('draftOptIn').onchange();check(a.storage.has('cuenta-justa-draft-v1'),'opt in saves');a.$('draftOptIn').checked=false;a.$('draftOptIn').onchange();check(!a.storage.has('cuenta-justa-draft-v1'),'opt out deletes');

 const noisy=a.parseReceipt(' :    1 Burger    $12.00    ia\n=    ;    Fries    $4.00    E\na    a    2x Soda    $4.00    7    i\nSubtotal    $20.00    ah\nA    Delivery Fee    $3.00    ;    Az\n;    Tax    $1.60    de\nTip    $2.00    5\nTotal    $26.60    7    a\nSuggested Additional Tip:\n18% $3.60');
 check(noisy.items.length===3&&noisy.items.reduce((v,x)=>v+x.qty,0)===4&&noisy.items.reduce((v,x)=>v+x.price,0)===2000,'noisy OCR items and units');
 check(noisy.sub===2000&&noisy.total===2660&&noisy.tax===160&&noisy.tip===200&&noisy.fees[0].value===300,'noisy OCR totals');
 check(noisy.notes.some(n=>n.startsWith('Posible ruido OCR:')),'noisy OCR review');
 for(const line of ['Pizza $10.00 $12.00 xx','Tip $4.10 20%','Pizza $10.00 extra sauce','Card $12.00 ab','Total $10.00 12.50','$12.00 ab','Tip $4.10 123456789'])check(a.recoverNoisyPrice(line)===null,'ambiguous OCR rejected '+line);
 const qcrop={x:.2,y:.1,w:.5,h:.7},turn=a.rotateCrop(qcrop);
 check(Math.abs(turn.x-.2)<1e-9&&Math.abs(turn.y-.2)<1e-9&&Math.abs(turn.w-.7)<1e-9&&Math.abs(turn.h-.5)<1e-9,'crop follows rotation');
 let fullturn=qcrop;for(let k=0;k<4;k++)fullturn=a.rotateCrop(fullturn);
 check(Object.keys(qcrop).every(k=>Math.abs(fullturn[k]-qcrop[k])<1e-9),'four rotations preserve crop');
 check(a.cropIsFull(null)&&a.cropIsFull({x:0,y:0,w:1,h:1})&&!a.cropIsFull(qcrop),'optional original');
 const cg=a.cropGeometry(1000,2000,0,qcrop,2200);
 check(cg.width===500&&cg.height===1400,'crop geometry');
 const rg=a.cropGeometry(1000,2000,90,null,2200);
 check(rg.width===2000&&rg.height===1000,'rotation dimensions');
 const lg=a.cropGeometry(4000,8000,0,{x:.2,y:.2,w:.3,h:.5},2200);
 check(lg.width===660&&lg.height===2200,'scale after crop');
 const cl=a.clampCrop({x:.99,y:-.1,w:2,h:.001});check(cl.x>=0&&cl.y>=0&&cl.w>=.05&&cl.h>=.05&&cl.x+cl.w<=1.00000001&&cl.y+cl.h<=1.00000001,'crop bounds');


 const repeated=a.parseReceipt('1 Burger          $12.00          pe\nCombo fries+soda          $4.99          Eo\nZero\n1 Crispy chicken          $12.00          LN\nCombo fries+soda          $4.99         7         ¥\nZero\n2x Side          $2.00          x\nSubtotal          $35.98          ah\nDelivery Fee          $3.00          EA\nTax $1.80\nTip $2.00\nTotal          $42.78          É');
 check(repeated.items.length===5,'repeated noisy product recovered');
 check(repeated.items.filter(x=>x.name==='Combo fries+soda').length===2,'legitimate duplicates preserved');
 check(repeated.items.reduce((v,x)=>v+x.qty,0)===6,'unit counts preserved');
 check(repeated.items.reduce((v,x)=>v+x.price,0)===3598&&repeated.sub===3598,'subtotal matches');
 check(repeated.total===4278&&repeated.tax===180&&repeated.tip===200&&repeated.fees[0].value===300,'charges preserved');
 for(const g of ['¥','￥','€','£','¢'])check(a.recoverNoisyPrice('Combo $4.99         7         '+g)==='Combo $4.99','isolated glyph '+g);
 for(const line of ['Pizza $10.00 7 ¥','Pizza $10.00    ¥7','Pizza $10.00    7¥','Pizza $10.00    ¥    €','Pizza $10.00 $12.00 xx','Tip $4.10 20%','Pizza $10.00 extra sauce','Card $12.00 ab','Total $10.00 12.50','$12.00 ab'])check(a.recoverNoisyPrice(line)===null,'ambiguous glyph rejected '+line);


 for(const g of ['#','~','/','\\','<','>','*','•','¥','￥','€','£','¢','✓','©','¿','—','☐','°','※','🞄'])check(a.recoverNoisyPrice('Combo $4.99         '+g+'         A')==='Combo $4.99','wide symbol '+g);
 for(const x of ['Pizza $10.00 7 ¥','Pizza $10.00    ¥7','Pizza $10.00    7¥','Pizza $10.00    ¥    €','Pizza $10.00 $12.00 xx','Tip $4.10 20%','Pizza $10.00 extra sauce','Card $12.00 ab','Total $10.00 12.50','$12.00 ab','Pizza $10.00    12.50','Pizza $10.00    x2','Pizza $10.00    each','Pizza $10.00    /2','Pizza $10.00    EXTRA SAUCE','Pizza $10.00    7    $','Pizza $10.00    12,50','Pizza $10.00    7    @','Pizza $10.00    7    %'])check(a.recoverNoisyPrice(x)===null,'ambiguous '+x);
 for(const [prefix,tail1,tail2] of [['<','#         A','7        y'],['a','LN','7         ¥'],[';','Y','7       i']]){
 const p=a.parseReceipt('1 Burger     $12.00     pe\nCombo fries+soda     $4.99     Eo\n'+prefix+'        1 Crispy chicken     $12.00      '+tail1+'\nCombo fries+soda      $4.99      '+tail2+'\n2x Side     $2.00     x\nSubtotal     $35.98     E\nDelivery Fee     $3.00     a\nTax $1.80\nTip $2.00\nTotal     $42.78     É');
 check(p.items.length===5&&p.items.reduce((v,x)=>v+x.qty,0)===6,'units with varied noise');
 check(p.items.reduce((v,x)=>v+x.price,0)===3598&&p.sub===3598,'subtotal with varied noise');
 check(p.total===4278&&p.tax===180&&p.tip===200&&p.fees[0].value===300,'charges with varied noise');
 check(p.items.filter(x=>x.name==='Combo fries+soda').length===2&&p.items.some(x=>x.name==='Crispy chicken'),'both repeated combos and crispy');
 }


 const w=[1998,1998,1864],charges=[{amount:381,mode:'proportional'},{amount:410,mode:'equal'},{amount:352,mode:'equal'}];
 const rows=a.balancedCharges(w,charges),total=w.map((v,i)=>v+rows.reduce((s,r)=>s+r[i],0));
 check(total.join(',')==='2382,2382,2239','same consumption balanced receipt');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0},{id:3,name:'C',autoName:0}],[{id:1,name:'Meal A',price:'19.98',qty:1,assigned:[1]},{id:2,name:'Meal B',price:'19.98',qty:1,assigned:[2]},{id:3,name:'Meal C',price:'18.64',qty:1,assigned:[3]}],[{name:'Fee',type:'fixed',value:'3.52',mode:'equal'}]);
 a.$('tax').value='3.81';a.$('tip').value='4.10';a.$('tipMode').value='equal';let bc=a.compute();
 check(bc.vals.join(',')==='2382,2382,2239'&&bc.total===7003,'screen matches fair totals');
 const shared=a.buildDetailedShare(bc,['A','B','C']);check((shared.match(/\$23\.82/g)||[]).length===2&&shared.includes('$22.39')&&shared.includes('$70.03'),'share matches fair totals');
 check(a.balancedCharges([100,100],[{amount:1,mode:'equal'}])[0].join(',')==='1,0','unavoidable odd cent deterministic');
 let seed=12345;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
 for(let t=0;t<400;t++){
  const n=2+rand(6),ws=Array.from({length:n},()=>100+rand(5)*100),cs=Array.from({length:1+rand(6)},()=>({amount:rand(201)-50,mode:rand(2)?'equal':'proportional'}));
  const old=cs.map(c=>a.allocate(c.amount,c.mode==='equal'?ws.map(()=>1):ws)),now=a.balancedCharges(ws,cs);
  const vals=rr=>ws.map((v,i)=>v+rr.reduce((s,r)=>s+r[i],0));
  const disparity=vv=>vv.reduce((z,v,i)=>z+vv.slice(i+1).reduce((s,u,k)=>s+(ws[i]===ws[i+k+1]?(v-u)**2:0),0),0);
  check(now.every((r,k)=>r.reduce((s,v)=>s+v,0)===cs[k].amount&&r.every((v,i)=>{let c=cs[k],q=c.mode==='equal'?c.amount/n:c.amount*ws[i]/ws.reduce((s,w)=>s+w,0);return v>=Math.floor(q+1e-9)&&v<=Math.ceil(q-1e-9)})),'each charge and quota '+t);
  check(disparity(vals(now))<=disparity(vals(old)),'equal-consumption gap not worsened '+t);
 }
 // Restore state for existing language-preservation check.
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 const receipt=a.parseReceipt('—             2 LAGER               $13.98\n2 DRAFT ALE                 $13.98\n) Bread and Wine                  $4.99\nRed\n(split by 3)\nA    1 Beef Starter               $16.00\n| Risotto            822.00\nZa      STEAK 8 OZ                 $12.00\nE         Med Well\nE         | Caesar Panini               $16.00\n—  Dre    1 Cola                   $5.00\nSubtotal                     $103.95\nLarge Party 6+ (18.00%)          $18.71\nTax                           $8.37\nTip                           $1.28\nTota)                        $138.26');
 check(receipt.items.length===8&&receipt.items.reduce((v,x)=>v+x.qty,0)===10,'clean receipt quantities');
 check(receipt.items.map(x=>x.name).join('|')==='LAGER|DRAFT ALE|Bread and Wine Red|Beef Starter|Risotto|STEAK 8 OZ|Caesar Panini|Cola','clean OCR names');
 check(receipt.fees.length===1&&receipt.fees[0].value===1871&&receipt.total===13826,'party charge and total');
 check(receipt.tax===837&&receipt.tip===128&&receipt.items[4].price===82200,'no automatic money correction');
 const proposal=a.suggestSubtotalCorrection(receipt.items,receipt.sub);
 check(proposal?.index===4&&proposal.from===82200&&proposal.to===2200,'unique subtotal correction');
 check(a.suggestSubtotalCorrection(receipt.items,10000)===null,'no guessing mismatched subtotal');
 check(a.suggestSubtotalCorrection([{price:82200,qty:2}],2200)===null,'multiunit correction not guessed');
 check(a.suggestSubtotalCorrection([{price:82000,qty:1},{price:82000,qty:1}],84000)===null,'ambiguous correction rejected');
 check(a.suggestSubtotalCorrection([{price:82200,qty:1}],82200)===null,'valid high price preserved');
 check(a.cleanReceiptLabel('2    Burger')==='2 Burger'&&a.cleanReceiptLabel('A1 Steak')==='A1 Steak'&&a.cleanReceiptLabel('C. ASADA')==='C. ASADA','quantity and meaningful label preserved');
 for(const label of ['Large Party 6+ (18%)','Group Charge','Automatic Gratuity','Mandatory Tip']){
  const f=a.parseReceipt('Meal $10.00\nSubtotal $10.00\n'+label+' $2.00\nTotal $12.00');check(f.fees.length===1&&f.fees[0].value===200&&f.tip===0,'fee type '+label);
 }
 a.setup([{id:1,name:'A',autoName:0}],[{id:50,name:'Meal',price:'822.00',qty:1,assigned:[1]},{id:51,name:'Other',price:'81.95',qty:1,assigned:[1]}],[{name:'Large Party',type:'fixed',value:'18.71',mode:'proportional'}]);
 a.$('printedSub').value='103.95';a.$('printedTotal').value='138.26';a.$('tax').value='8.37';a.$('tip').value='1.28';a.render();
 const suggestion=a.currentOCRSuggestion();check(suggestion?.to===2200&&!a.$('ocrValidation').hidden&&a.state.items[0].price==='822.00','suggestion visible without change');
 a.state.items[0].price='823.00';check(!a.acceptOCRSuggestion(suggestion),'stale suggestion blocked');
 a.state.items[0].price='822.00';check(a.acceptOCRSuggestion(suggestion)&&a.state.items[0].price==='22.00'&&a.state.items[0].assigned[0]===1,'explicit accept preserves assignment');
 check(a.compute().sub===10395&&a.compute().total===13231&&a.$('copy').disabled,'remaining charges mismatch blocks share');
 a.$('tax').value='8.32';a.$('tip').value='7.28';a.$('reviewed').checked=true;a.render();check(a.compute().total===13826&&!a.$('copy').disabled,'verified correction reconciles receipt');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 const cropReceipt=a.parseReceipt('2 LAGER $13.98\n2 DRAFT ALE $13.98\n| Bread and Wine $4,99\nRed\n(Split by 3)\nha    1 Beef Starter $16.00\n| Risotto $22.00\naE       STEAK 8-07 $12,00\n-              Med Well\n2    | Caesar Panini $16.00\na €     1 Cola $5.00\nSubtota) $103.95\nLarge Party 6+ (18.00%) $18.71\nTax 98.92\nTip $1.28\nTota) $138.26');
 check(cropReceipt.items.length===8&&cropReceipt.items.reduce((v,x)=>v+x.qty,0)===10,'cropped receipt exact count');
 check(cropReceipt.items.reduce((v,x)=>v+x.price,0)===10395&&cropReceipt.sub===10395&&cropReceipt.total===13826,'cropped receipt subtotal and total');
 check(cropReceipt.items.find(x=>x.name==='Caesar Panini')?.qty===1&&cropReceipt.notes.some(n=>n.startsWith('Cantidad dudosa OCR:')),'isolated false quantity flagged');
 check(cropReceipt.tax===9892&&cropReceipt.tip===128&&cropReceipt.fees[0].value===1871,'money not silently adjusted');
 for(const bad of ['Subtota)','Subtota1','Subtotai','Subtota|','Subtota!'])check(a.financialOCRLabel(bad)==='subtotal','subtotal label '+bad);
 for(const bad of ['Tota)','Tota1','Totai','Tota|','Tota!'])check(a.financialOCRLabel(bad)==='total','total label '+bad);
 check(a.financialOCRLabel('Total cereal')==='total cereal'&&a.financialOCRLabel('Subtotal sandwich')==='subtotal sandwich','no fuzzy name substitutions');
 check(a.parseReceipt('Meal $10.00\nTota) $10.00').total===1000,'total recovered without subtotal');
 check(a.cleanReceiptLabel('2    Burger')==='2 Burger'&&a.cleanReceiptLabel('2 Burger')==='2 Burger'&&a.cleanReceiptLabel('2    | Caesar Panini')==='Caesar Panini','real quantities preserved');
 check(a.suggestChargeCorrection(10395,13826,9892,128,1871)===null,'two ambiguous charges not guessed');
 check(a.suggestChargeCorrection(10395,13826,837,128,1871)===null,'two smaller errors not guessed');
 check(a.suggestChargeCorrection(10395,13826,832,128,1871)?.to===728,'tip correction with plausible tax');
 check(a.suggestChargeCorrection(10395,13826,837,728,1871)===null,'five cent difference remains ambiguous');
 check(a.suggestChargeCorrection(10000,12000,1000,1000,0)===null,'matching charges no suggestion');
 check(a.oneDigitOCRChange(892,92)&&a.oneDigitOCRChange(128,728)&&!a.oneDigitOCRChange(9892,832),'digit edit conservatism');
 a.setup([{id:1,name:'A',autoName:0}],[{id:50,name:'Meal',price:'103.95',qty:1,assigned:[1]}],[{name:'Large Party',type:'fixed',value:'18.71',mode:'proportional'}]);a.$('printedSub').value='103.95';a.$('printedTotal').value='138.26';a.$('tax').value='98.92';a.$('tip').value='1.28';a.$('reviewed').checked=true;a.render();
 check(a.chargeValidationData().proposal===null&&!a.$('chargeOCRValidation').hidden&&a.$('chargeOCRValidation').textContent.includes('$15.60')&&a.$('copy').disabled,'charge mismatch and high tax warning');
 a.$('tax').value='8.32';a.render();const cp=a.chargeValidationData().proposal;check(cp?.to===728&&a.$('tip').value==='1.28','charge suggestion not automatic');
 a.$('tip').value='1.29';check(!a.acceptChargeSuggestion(cp),'stale charge suggestion rejected');a.$('tip').value='1.28';check(a.acceptChargeSuggestion(cp)&&a.$('tip').value==='7.28'&&!a.$('reviewed').checked,'explicit charge correction');
 a.$('reviewed').checked=true;a.render();check(a.compute().total===13826&&!a.$('copy').disabled,'verified charges match');
 a.$('raw').value='Meal $10.00\nTax $1.00';a.importText();a.state.items[0].assigned=[1];a.$('reviewed').checked=true;a.render();
 check(!a.$('ocrMissingTotals').hidden&&!a.$('missingTotalsReview').hidden&&a.$('copy').disabled&&a.draftSnapshot().ocrImported===true,'missing imported totals block share');
 a.$('missingTotalsAck').checked=true;a.$('missingTotalsAck').onchange();a.$('reviewed').checked=true;a.render();check(a.$('copy').disabled,'R01 generic exception cannot replace missing paid total');
 a.$('raw').value='Meal 10.00\nService Charge 2.00\nSubtotal 12.00\nTax 1.20\nTotal 13.20';a.importText();check(a.compute().total===1320&&a.$('checks').textContent.includes('Subtotal con cargos coincide'),'R04 service included in printed subtotal');
 a.$('raw').value='Meal $10.00\nTax $1.00';a.importText();a.state.items[0].assigned=[1];a.$('missingTotalsAck').checked=true;a.$('reviewed').checked=true;a.render();check(a.$('copy').disabled,'R01 missing total after repeated import');
 a.$('raw').value='5 Beer Bucket 25.00\nFries 10.00\nNS Subtotal 35.00\nE Sales Tax 2.45\nTotal 37.45';a.importText();a.state.items.forEach(i=>i.assigned=[1]);a.$('missingTotalsAck').checked=true;a.$('amountAmbiguityAck').checked=true;a.$('reviewed').checked=true;a.render();
 check(a.compute().total===3745&&a.$('copy').disabled&&!a.$('quantityReview').hidden&&a.draftSnapshot().ocrQuantityReview,'R05 noisy reference plus uncertain quantity requires explicit count');
 a.$('verifiedUnitCount').value='3';a.$('reviewed').checked=true;a.render();check(a.$('copy').disabled,'R05 independently counted units differ');
 a.$('raw').value='1 5 Beer Bucket 25.00\n2 Fries 10.00\nNS Subtotal 35.00\nE Sales Tax 2.45\nTotal 37.45';a.importText();a.state.items.forEach(i=>i.assigned=[1]);a.$('verifiedUnitCount').value='3';a.$('reviewed').checked=true;a.render();check(!a.$('copy').disabled,'R05 corrected quantity matches explicit count');
 a.$('raw').value='Meal $10.00\nTax $1.00';a.importText();a.state.items[0].assigned=[1];a.$('reviewed').checked=true;a.render();
 a.$('printedSub').value='10.00';a.$('printedSub').oninput();a.$('reviewed').checked=true;a.render();check(a.$('copy').disabled,'edited total resets manual exception');
 a.$('printedTotal').value='11.00';a.$('printedTotal').oninput();a.$('reviewed').checked=true;a.render();check(a.$('ocrMissingTotals').hidden&&a.$('missingTotalsReview').hidden&&!a.$('copy').disabled,'both printed totals restore verification');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 const guideA=a.parseReceipt('Chef recommended pasta 18.00\nSoda 3.00\nSubtotal 21.00\nTotal 21.00');
 check(guideA.items.length===2&&guideA.sub===2100&&guideA.total===2100,'H01 recommended product retained');
 const guideB=a.parseReceipt('Burger 30.00\nSubtotal 30.00\nTax 2.40\nSuggested Tip: 18% 5.40\nTip 6.00\nTotal 38.40');
 check(guideB.tip===600&&guideB.total===3840&&guideB.tax===240,'H01 real tip and total after guide');
 const guideC=a.parseReceipt('Plato sugerido 10.00\nSubtotal 10.00\nPropina sugerida: 18% 1.80\n20% 2.00\nPropina 1.50\nTotal 11.50');
 check(guideC.items.length===1&&guideC.tip===150&&guideC.total===1150,'H01 Spanish product and guide');
 for(const amount of ['1.234,56','1,234.56','1234.56','1234,56']){
  const p=a.parseReceipt('Meal '+amount+'\nSubtotal '+amount+'\nTotal '+amount);check(p.items[0].price===123456&&p.items[0].name==='Meal'&&p.sub===123456&&p.total===123456,'H02 full token '+amount);
 }
 for(const amount of ['1.23.45','12,34.56','1,23,45','1.234.56'])check(a.extractAmount('Meal '+amount)===null,'H02 malformed grouping rejected '+amount);
 const qnames=['7 Up','3 Leches','4 Quesos','1/2 Pollo','100% juice'];
 for(const n of qnames){const p=a.parseReceipt(n+' 3.00');check(p.items.length===1&&p.items[0].name===n&&p.items[0].qty===1,'H05 numeric name '+n);}
 const u=a.parseReceipt('2 Tacos 8.00 16.00\nBurger 1 12.00 12.00\nSubtotal 28.00\nTotal 28.00');
 check(u.items.length===2&&u.items[0].name==='Tacos'&&u.items[0].qty===2&&u.items[1].name==='Burger'&&u.items[1].qty===1,'H05 unit price columns');
 check(a.parseReceipt('2 Tacos 8.00 15.00').items[0]?.price===1500,'H05 inconsistent unit price retained');
 check(a.parseReceipt('2 Corona 13.98').items[0].qty===2,'H05 prior receipt convention preserved');
 const labels=['Cashew chicken','Pagoda rolls','Balance bowl','Cambio de guarnición','100% juice','Coffee service','Cargo pants','Promo burger','Check-in drink','Side order fries','Table bread','Total cereal','Subtotal sandwich'];
 for(const n of labels){const p=a.parseReceipt(n+' 8.00\nSubtotal 8.00\nTotal 8.00');check(p.items.length===1&&p.items[0].name===n&&p.fees.length===0&&p.total===800,'H06 keyword product '+n);}
 for(const n of ['Cash','Mastercard','Payment','Card ending 1234']){const p=a.parseReceipt(n+' 8.00');check(!p.items.length&&p.notes.some(x=>x.startsWith('Línea de pago')),'H06 payment label '+n);}
 for(const n of ['HST','GST','PST','QST','NY State Tax','Impoconsumo 8%','Total Tax','Sales Tax','IVA']){
  const p=a.parseReceipt('Meal 100.00\nSubtotal 100.00\n'+n+' 8.00\nTotal 108.00');check(p.tax===800&&p.items.length===1&&p.total===10800,'H07 tax label '+n);
 }
 for(const n of ['IVA incluido','tax included','impuestos incluidos']){
  const p=a.parseReceipt('Meal 100.00\nSubtotal 100.00\n'+n+' 16.00\nTotal 100.00');check(p.tax===0&&p.notes.some(x=>x.startsWith('Impuesto incluido')),'H07 included tax '+n);
 }
 for(const n of ['Balance Due','Net Total','Total USD','Total EUR'])check(a.parseReceipt('Meal 10.00\nSubtotal 10.00\n'+n+' 10.00').total===1000,'H07 total label '+n);
 for(const n of ['Bag charge','Delivery','Round up donation','Service charge 1.75%','Large Party 6+ (18.00%)','SR (1.75%)']){
  const p=a.parseReceipt('Meal 10.00\nSubtotal 10.00\n'+n+' 3.00\nTotal 13.00');check(p.fees.length===1&&p.fees[0].value===300&&p.total===1300,'H07 charge '+n);
 }
 const sep=a.parseReceipt('Burger - 12.00\nVoid Burger -10.00\nComp 2.00-\nSubtotal 12.00\nTotal 0.00');
 check(sep.items[0].price===1200&&sep.fees.reduce((s,x)=>s+x.value,0)===-1200,'H16 separators and explicit discounts');


 const vv=a.parseReceipt('Burger 10.00\nSalad 8.00\nSubtotal 18.00\nVoid Burger -10.00\nTotal 8.00');
 check(vv.fees[0]?.mode==='pending'&&vv.fees[0].individual===true,'N01 void pending explicit decision');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:10,name:'Burger',price:'10.00',qty:1,assigned:[1]},{id:11,name:'Salad',price:'8.00',qty:1,assigned:[2]}],vv.fees.map(f=>({...f,value:'-10.00'})));a.$('printedSub').value='18.00';a.$('printedTotal').value='8.00';a.$('reviewed').checked=true;a.render();
 check(a.$('copy').disabled,'N01 pending blocks share');
 a.state.fees[0].mode='person';a.state.fees[0].personId=1;a.render();let vc=a.compute();
 check(vc.vals.join(',')==='0,800'&&vc.total===800,'N01 exact individual allocation');
 check(a.buildDetailedShare(vc,['A','B']).includes('$8.00')&&!a.$('copy').disabled,'N01 shared breakdown consistent');
 check(a.validDraft(a.draftSnapshot()),'N01 targeted discount persisted');
 a.state.fees[0].personId=99;a.render();check(a.$('copy').disabled,'N01 deleted recipient blocks share');
 a.state.fees[0].mode='proportional';a.state.fees[0].personId=null;a.render();check(a.$('copy').disabled,'P03 shared choice requires explicit confirmation');a.state.fees[0].globalConfirmed=true;check(a.compute().vals.join(',')==='444,356','N01 explicit shared choice honored');
 for(const text of ['Void Burger -10.00','Comp 2.00-','Happy hour -2.00','No cheese - 1.00'])check(a.parseReceipt('Meal 12.00\n'+text).fees[0]?.mode==='pending','N01/N08 '+text);
 for(const p of ['Burger..........30.00','Burger$30.00','Burger:30.00','Burger=30.00','Burger*30.00']){let r=a.parseReceipt(p+'\nSubtotal:30.00\nTax:2.40\nTotal:32.40');check(r.items[0]?.name==='Burger'&&r.items[0]?.price===3000&&r.sub===3000&&r.tax===240&&r.total===3240,'N02 '+p);}
 for(const guide of ['Tip 18% 7.56\nTip 20% 8.40','Good (15%) 6.30\n18% Tip 7.56']){let r=a.parseReceipt('Meal 42.00\nSubtotal 42.00\nSuggested Tip\n'+guide+'\nTotal 42.00');check(r.tip===0&&r.total===4200,'N03 guide rows not charged');}
 check(a.parseReceipt('Meal 42.00\nSubtotal 42.00\nSuggested Tip\nTip 18% 7.56\nTip 5.00\nTotal 47.00').tip===500,'N03 real tip retained');
 for(const n of ['Tax @ 8.25%','Tax 1','Impuestos (IVA 19%)','I.V.A. 16%']){const r=a.parseReceipt('Meal 10.00\nSubtotal USD 10.00\n'+n+' 1.00\nTotal (USD) 11.00');check(r.items.length===1&&r.tax===100&&r.sub===1000&&r.total===1100,'N04 '+n);}
 for(const n of ['Large Party Gratuity 18%','Service Charge 20% (Large Party)','Kitchen appreciation fee','Taxes & Fees','Credit card surcharge 3%','SF Health Mandate 4%'])check(a.parseReceipt('Meal 10.00\nSubtotal 10.00\n'+n+' 2.00\nTotal 12.00').fees[0]?.value===200,'N04 fee '+n);
 for(const n of ['Employee discount','Senior discount','10% off'])check(a.parseReceipt('Meal 10.00\nSubtotal 10.00\n'+n+' -3.00\nTotal 7.00').fees[0]?.value===-300,'N04 discount '+n);
 for(const n of ['Tip included','Service included']){const r=a.parseReceipt('Meal 10.00\nSubtotal 10.00\n'+n+' 2.00\nTotal 10.00');check(r.tip===0&&!r.fees.length,'N04 included '+n);}
 check(a.parseReceipt('Meal 10.00\nSubtotal 10.00\nPropina voluntaria 1.00\nTotal 11.00').tip===100,'N04 voluntary tip');
 for(const n of ['Tacos 2 @ 8.00 16.00','2 Pizza 12.00 20.00','Wine 0.75 12.00']){const r=a.parseReceipt(n);check(r.items.length===1&&[1600,2000,1200].includes(r.items[0].price),'N05 retains '+n);}
 check(a.parseReceipt('Tacos 2 @ 8.00 16.00').items[0]?.qty===2,'N05 @ quantity');
 for(const v of ['1 234,56','1\u00a0234,56','1\u202f234,56','1 234.56']){const r=a.parseReceipt('Banquet '+v+'\nSubtotal '+v+'\nTotal '+v);check(r.items.length===1&&r.items[0].price===123456&&r.sub===123456&&r.total===123456,'N06 grouped '+v);}
 const begin=Date.now();for(let i=0;i<20;i++)a.parseReceipt('Item'+' '.repeat(10000)+'x');check(Date.now()-begin<1500,'N07 whitespace performance');
 const pay=a.parseReceipt('Meal 12.00\nSubtotal 12.00\nTotal 12.00\nCash Tendered 20.00\nChange Due 8.00');check(pay.notes.filter(x=>x.startsWith('Línea de pago')).length===2,'N09 payment classified');
 for(const n of ['4 Seasons pizza','4  Seasons pizza','5 Guys burger'])check(a.parseReceipt(n+' 18.00').items[0]?.qty===1,'N10 protected '+n);
 check(a.parseReceipt('6  Mystery dish 18.00').notes.some(x=>x.startsWith('Cantidad dudosa OCR')),'N10 double spacing still warned');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 for(const [line,amount] of [['Cerveza 3 180,00',18000],['Wine bottle 2 180.00',18000],['Steak 1 120.00',12000],['Party platter 12 150.00',15000]]){
  const p=a.parseReceipt(line);check(p.items.length===1&&p.items[0].price===amount&&p.reviewRequired,'P01 smaller provisional amount '+line);
 }
 check(a.parseReceipt('Mesa 4 120.00').items.length===0,'P01 table metadata');
 for(const [sub,expected] of [['180.00',18000],['3180.00',318000]]){let p=a.parseReceipt('Cerveza 3 180,00\nSubtotal '+sub+'\nTotal '+sub);check(p.items[0].price===expected&&p.reviewRequired,'P01 subtotal resolves '+sub);}
 check(a.parseReceipt('Banquet $1 234,56').items[0].price===123456,'P01 dollar anchored group');
 check(a.parseReceipt('Banquet  1 234,56').items[0].price===123456,'P01 separate amount column');
 for(const n of ['Happy hour wings 8.00','Comp salad 8.00','Comp dessert 0.00','Void burger 8.00']){let p=a.parseReceipt(n);check(p.items.length===1&&!p.fees.length,'P02 positive product '+n);}
 const vp=a.parseReceipt('Burger 10.00\nSalad 8.00\nVoid Burger -10.00\nSubtotal 8.00\nTotal 8.00');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0},{id:3,name:'C',autoName:0}],[{id:10,name:'Burger',price:'10.00',qty:1,assigned:[1,2]},{id:11,name:'Salad',price:'8.00',qty:1,assigned:[3]}],vp.fees.map(f=>({...f,value:'-10.00'})));a.$('printedSub').value='8.00';a.$('printedTotal').value='8.00';
 a.state.fees[0].mode='group';a.state.fees[0].personIds=[1,2];a.$('reviewed').checked=true;a.render();const g=a.compute();
 check(g.vals.join(',')==='0,0,800'&&g.total===800&&!a.$('copy').disabled,'P03/P05 shared void net subtotal');
 check(g.allocations[2].join(',')==='-500,-500,0','P03 exact allocation row');
 check(a.buildDetailedShare(g,['A','B','C']).includes('Void Burger: -$5.00'),'P03 detailed share');
 check(a.validDraft(a.draftSnapshot())&&a.draftSnapshot().fees[0].personIds.join(',')==='1,2','P03 draft group');
 a.state.fees[0].personIds=[];a.render();check(a.$('copy').disabled,'P03 empty selection blocked');
 a.state.fees[0].personIds=[1,99];a.render();check(a.$('copy').disabled,'P03 invalid selection blocked');
 const manual={name:'Comp dessert',value:'-5.00',type:'fixed',mode:'proportional'};a.normalizeFeeDecision(manual);check(manual.individual&&manual.mode==='pending','P04 manual discount decision');
 for(const n of ['Senior discount','Employee discount','Military discount','Student discount','Birthday discount','Coupon','10% off']){let p=a.parseReceipt('Meal 10.00\n'+n+' -3.00\nSubtotal 10.00\nTotal 7.00');check(p.fees[0]?.mode==='pending','P06 personal '+n);}
 check(a.parseReceipt('Combo 2..........12.00').items[0]?.price===1200,'P08 leader after number');
 const inc=a.parseReceipt('Meal 100.00\nSubtotal 100.00\nTip included 18.00\nTotal 118.00');
 check(inc.tip===1800&&inc.reviewRequired,'P09 included tip supported by total');
 const inc2=a.parseReceipt('Meal 100.00\nSubtotal 100.00\nService included 1.00\nTotal 101.00');
 check(inc2.fees[0]?.value===100&&inc2.reviewRequired,'P09 service supported by total');
 check(a.parseReceipt('Meal 100.00\nSubtotal 100.00\nTip included 18.00\nTotal 110.00').tip===0,'P09 ambiguous included not guessed');
 a.setup([{id:1,name:'A',autoName:0}],[{id:9,name:'Old',price:'1.00',qty:1,assigned:[1]}]);a.$('raw').value='Banquet 1 234,56\nSubtotal 1 234,56\nTotal 1 234,56';a.importText();check(a.chooseReceiptFormat('grouped'),'T01 single thousands explicit choice');a.state.items[0].assigned=[1];a.$('reviewed').checked=true;a.render();
 check(a.$('copy').disabled&&a.draftSnapshot().ocrReviewRequired&&!a.$('amountAmbiguityReview').hidden,'P01 separate acknowledgement gate');
 a.$('amountAmbiguityAck').checked=true;a.$('amountAmbiguityAck').onchange();a.$('reviewed').checked=true;a.render();check(!a.$('copy').disabled,'P01 explicit verification allowed');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 const qmix=a.parseReceipt('Banquet 1 234,56\nCerveza 3 180,00\nSubtotal 1 414,56\nTotal 1 414,56');
 check(qmix.items.map(x=>x.price).join(',')==='123456,18000'&&qmix.reviewRequired,'Q02 mixed formats independently reconciled');
 const qtotal=a.parseReceipt('Banquet 1 234,56\nTotal 1 234,56');check(qtotal.items[0].price===123456&&qtotal.reviewRequired,'Q02 total only');
 const qcharge=a.parseReceipt('Meal 180.00\nSubtotal 3 180,00\nLarge Party 8 120.00\nTip 1 120.00\nTotal 420.00');
 check(qcharge.sub===18000&&qcharge.fees[0].value===12000&&qcharge.tip===12000&&qcharge.reviewRequired,'Q01 subtotal charges and tip reconciled');
 const qtax=a.parseReceipt('Banquet 1 234,56\nSubtotal 1 234,56\nIVA 1 234,56\nTotal 2 469,12');check(qtax.tax===123456&&qtax.reviewRequired,'Q01 grouped tax retained');
 const qnr=a.parseReceipt('Meal 180.00\nLarge Party 8 120.00\nTip 1 120.00');check(qnr.fees[0].value===12000&&qnr.tip===12000&&qnr.reviewRequired,'Q01 without references conservative and flagged');
 const qinc=a.parseReceipt('Meal 180.00\nSubtotal 180.00\nTip included 1 120.00\nTotal 300.00');check(qinc.tip===12000&&qinc.reviewRequired,'Q01 ambiguous included tip reconciled');
 const over=a.parseReceipt(Array.from({length:12},(_,i)=>'Meal '+(i+1)+' 180.00').join('\n'));check(over.reviewRequired&&over.items.every(x=>x.price===18000),'Q02 bounded fallback');
 for(const name of ['Descuento jubilado','Discount','Promo 2x1','Descuento estudiante','Employee discount','Coupon','10% off']){const q=a.parseReceipt('Meal 30.00\n'+name+' -3.00\nSubtotal 30.00\nTotal 27.00');check(q.fees[0]?.mode==='pending','P06 explicit decision '+name);}
 const man={name:'Discount',value:'-3.00',type:'fixed',mode:'proportional'};a.normalizeFeeDecision(man,true);check(man.mode==='pending','P06 manual generic decision');
 const qty=a.parseReceipt('Item QTY Amount\nCerveza club 3 180.00\nSubtotal 180.00\nTotal 180.00');check(qty.items[0].qty===3&&qty.items[0].name==='Cerveza club'&&qty.items[0].price===18000,'Q04 quantity header');
 const qty2=a.parseReceipt('Item QTY Amount\nCerveza club 3 18.00\nSubtotal 18.00\nTotal 18.00');check(qty2.items[0].qty===3&&qty2.items[0].name==='Cerveza club','Q04 normal trailing quantity');
 const qp=[{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0},{id:3,name:'C',autoName:0}],qi=[{id:10,name:'Meal A',price:'30.00',qty:1,assigned:[1]},{id:11,name:'Meal B',price:'10.00',qty:1,assigned:[2]},{id:12,name:'Meal C',price:'20.00',qty:1,assigned:[3]}];
 a.setup(qp,qi,[{name:'Coupon',value:'-8.00',type:'fixed',mode:'group-proportional',individual:true,personIds:[1,2]}]);a.$('printedSub').value='60.00';a.$('printedTotal').value='52.00';a.$('reviewed').checked=true;a.render();
 let qc=a.compute();check(qc.vals.join(',')==='2400,800,2000'&&qc.allocations[2].join(',')==='-600,-200,0'&&!a.$('copy').disabled,'Q03 proportional group');
 check(a.buildDetailedShare(qc,['A','B','C']).includes('Coupon: -$6.00'),'Q03 exact breakdown');
 check(a.validDraft(a.draftSnapshot())&&a.draftSnapshot().fees[0].mode==='group-proportional','Q03 draft');
 a.state.fees[0].personIds=[];a.render();check(a.$('copy').disabled,'Q03 empty group blocks');
 a.state.fees[0].personIds=[1,999];a.render();check(a.$('copy').disabled,'Q03 removed group member blocks');
 a.state.fees[0].personIds=[1,2];a.state.fees[0].mode='equal';a.render();check(a.$('copy').disabled,'P03 global discount unconfirmed');
 a.state.fees[0].globalConfirmed=true;a.render();check(!a.$('copy').disabled,'P03 confirmed table-wide discount');
 check(!('globalConfirmed' in a.draftSnapshot().fees[0]),'P03 confirmation not persisted');
 a.setup(qp,qi,[{name:'Corkage',value:'6.00',type:'fixed',mode:'person',personId:2}]);check(a.compute().vals.join(',')==='3000,1600,2000','Q05 individual positive fee');check(a.draftSnapshot().fees[0].personId===2&&a.validDraft(a.draftSnapshot()),'Q05 individual charge draft');
 a.state.fees[0].mode='group-proportional';a.state.fees[0].personIds=[1,2];check(a.compute().allocations[2].join(',')==='450,150,0','Q05 proportional positive group');
 check(a.draftSnapshot().fees[0].personIds.join(',')==='1,2','Q05 positive group draft');
 check(a.accessiblePersonName({name:'',autoName:0},0)==='Persona 1','Q06 empty accessible name');
 a.state.fees[0].mode='person';a.state.fees[0].personId=99;a.drawFees();check(a.$('fees').textContent.includes('eliminada'),'Q06 removed person message');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 const s01=a.parseReceipt('Menu 2 000,00\nVino 45,00\nSubtotal 2 045,00\nTotal 2 046,00');
 check(s01.items[0].price===200000&&s01.sub===204500&&s01.total===204600&&s01.reviewRequired,'S01 fallback to subtotal');
 const s01b=a.parseReceipt('A 1 100,00\nSubtotal 1 100,00\nPropina 1 000,00\nTotal 2 150,00');check(s01b.items[0].price===110000&&s01b.tip===100000&&s01b.reviewRequired,'S01 unresolved tip not zero');
 const s01c=a.parseReceipt('Burger 1 000,00\nSubtotal 1 000,00\nIVA incluido 1 190,00\nTotal 1 000,00');check(s01c.items[0].price===100000&&s01c.tax===0&&s01c.reviewRequired,'S01 irrelevant included ambiguity does not erase consensus');
 check(a.parseReceipt('Menu 2 000,00').items[0].price===200000,'S01 no zero fallback without reference');
 const s02=a.parseReceipt('Cerveza 3 180,00\nAguardiente 2 150,00\nSubtotal 5 330,00\nTotal 5 330,00');
 check(s02.items.map(x=>x.price).join(',')==='18000,15000'&&s02.sub===33000&&s02.total===33000&&s02.reviewRequired&&s02.notes.some(x=>x.startsWith('Posible cantidad')),'S02 count collision flagged and smaller provisional');
 const s02b=a.parseReceipt('Cerveza 3 180,00\nSubtotal 3 180,00\nTotal 3 180,00');check(s02b.items[0].price===18000&&s02b.reviewRequired,'S02 single count collision');
 const s03=a.parseReceipt('DESCRIPCION CANT VALOR\nCerveza 3 180,00\nAguardiente 2 150,00\nSubtotal 5 330,00\nTotal 330,00');
 check(s03.items.length===2&&s03.items.map(x=>x.qty).join(',')==='3,2'&&s03.sub===33000,'S03 CANT VALOR header');
 const s03b=a.parseReceipt('DESCRIPCION CANT VALOR\nCerveza 3 30,00\nSubtotal 3 30,00\nTotal 30,00');check(s03b.items.length===1&&s03b.items[0].qty===3&&s03b.sub===3000,'S03 subtotal small integer column');
 for(const label of ['Dto.','Dcto empleado','Desc. jubilado','Cortesía postre','Anulado postre','Oferta','Ahorro','Bono','Gift card','Loyalty reward','Refund burger','Military 10% off','Ajuste desconocido']){
  const p=a.parseReceipt('Meal 30.00\n'+label+' -3,00\nTotal 27.00');
  check(p.fees[0]?.value===-300&&p.fees[0]?.mode==='pending','S04 negative adjustment '+label);
 }
 const s04={name:'Ajuste desconocido',value:'-2.00',type:'fixed',mode:'proportional'};a.normalizeFeeDecision(s04,true);check(s04.mode==='pending','S04 manual unknown negative pending');
 const s05=a.parseReceipt(Array.from({length:9},(_,i)=>'Meal '+String.fromCharCode(65+i)+' 1 100,00').join('\n')+'\nSubtotal 9 900,00\nTotal 9 900,00');check(s05.items.every(x=>x.price===110000)&&s05.sub===990000&&s05.reviewRequired,'S05 homogeneous grouping above search limit');
 a.setup([{id:1,name:'A',autoName:0}],[{id:9,name:'Old',price:'1.00',qty:1,assigned:[1]}]);a.$('raw').value='Cerveza 3 180,00\nSubtotal 3 180,00\nTotal 3 180,00';a.importText();a.$('reviewed').checked=true;a.render();
 check(a.$('copy').disabled&&a.$('checks').textContent.includes('Elige la interpretación')&&!a.$('checks').textContent.includes('coincide'),'T01 no reconciliation before explicit choice');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();
 check(a.buildDetailedShare(a.compute(),['A','B']).includes('Propina:')&&a.buildDetailedShare(a.compute(),['A','B']).includes('Impuestos:'),'H12 Spanish share labels');


 const fairP=[{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0},{id:3,name:'C',autoName:0}];
 const fairI=Array.from({length:10},(_,i)=>({id:i+10,name:'Shared '+i,price:'1.00',qty:1,assigned:[1,2,3]}));
 a.setup(fairP,fairI);let fc=a.compute();check(fc.weights.slice().sort((a,b)=>a-b).join(',')==='333,333,334','H08 ten shared dollars');check(a.liveConsumption().values.join(',')===fc.weights.join(','),'H08 live matches final');check(fc.itemShares.every(r=>r.reduce((s,v)=>s+v,0)===100),'H08 exact rows');check(a.buildDetailedShare(fc,['A','B','C']).includes('TOTAL DE LA FACTURA: $10.00'),'H08 detailed breakdown');
 let fairSeed=1729;const fairRand=n=>{fairSeed=(Math.imul(fairSeed,1664525)+1013904223)>>>0;return fairSeed%n;};
 for(let k=0;k<3000;k++){
  const n=2+fairRand(14),m=1+fairRand(40),prices=Array.from({length:m},()=>fairRand(30000)),members=prices.map(()=>Array.from({length:n},(_,j)=>j).filter(()=>fairRand(5)<3)),rows=a.fairItemShares(prices,members,n),ideal=Array(n).fill(0),sums=Array(n).fill(0);let ok=true;
  for(let i=0;i<m;i++){const ids=members[i];if(rows[i].reduce((x,y)=>x+y,0)!==(ids.length?prices[i]:0))ok=false;for(let j=0;j<n;j++){const want=ids.includes(j)?prices[i]/ids.length:0;ideal[j]+=want;sums[j]+=rows[i][j];if(rows[i][j]<Math.floor(want)||rows[i][j]>Math.ceil(want))ok=false;}}
  check(ok&&sums.every((v,j)=>Math.abs(v-ideal[j])<1.00000001),'H08 seeded random joint rounding '+k);
 }
 const t01='Banquete 2 150,00\nVino 1 180,00\nPostres 1 090,00\nSubtotal 4 420,00\nTotal 4 420,00';
 a.setup([{id:1,name:'A',autoName:0}],[{id:9,name:'Old',price:'1.00',qty:1,assigned:[1]}]);a.$('raw').value=t01;a.importText();check(a.state.items[0].name==='Old'&&a.$('copy').disabled&&a.$('shareBill').disabled&&!a.$('formatDecision').hidden,'T01 no implicit import');
 a.$('reviewed').checked=true;a.$('amountAmbiguityAck').checked=true;a.render();check(a.$('copy').disabled&&!a.$('checks').textContent.includes('coincide'),'T01 acknowledgement cannot bypass choice');
 a.$('raw').value='changed';check(!a.chooseReceiptFormat('grouped')&&a.state.items[0].name==='Old','T01 stale raw choice blocked');
 a.$('raw').value=t01;check(a.chooseReceiptFormat('grouped'),'T01 grouped choice');check(a.state.items.map(x=>x.price).join(',')==='2150.00,1180.00,1090.00'&&a.$('printedSub').value==='4420.00','T01 grouped exact');
 a.$('raw').value=t01;a.importText();check(a.chooseReceiptFormat('quantity'),'T01 quantity choice');check(a.state.items.map(x=>x.price).join(',')==='75.00,75.00,180.00,90.00'&&a.$('printedSub').value==='420.00','T01 quantity exact units');
 const tq=a.parseReceipt('DESCRIPCION CANT VALOR\nCerveza 3 180,00\nAguardiente 2 150,00\nSubtotal 5 330,00\nTotal 5 330,00');check(!tq.formatChoices&&tq.items.map(x=>x.qty).join(',')==='3,2'&&tq.sub===33000,'T01 explicit column resolves quantity');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();


 const alignedCases=[['Banquete      2 150,00\nVino          1 180,00\nPostres       1 090,00\nSubtotal      4 420,00\nTotal         4 420,00',442000,42000],['Cerveza      3 180,00\nAguardiente  2 150,00\nSubtotal     5 330,00\nTotal        5 330,00',533000,33000],['Banquete     3 180,00\nSubtotal     3 180,00\nTotal        3 180,00',318000,18000]];
 for(const [raw,g,q] of alignedCases){const p=a.parseReceipt(raw);check(!!p.formatChoices,'U01 aligned ambiguity');check(a.parseReceipt(raw,p.formatChoices.grouped).sub===g,'U01 grouped exact');check(a.parseReceipt(raw,p.formatChoices.quantity).sub===q,'U01 quantity exact');a.setup([{id:1,name:'A',autoName:0}],[{id:9,name:'Old',price:'1.00',qty:1,assigned:[1]}]);a.$('raw').value=raw;a.importText();check(a.state.items[0].name==='Old'&&a.$('copy').disabled&&!a.$('checks').textContent.includes('coincide'),'U01 block before choice');}
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();

 
 for(const label of ['Balance Due','Amount Due']){
 const p=a.parseReceipt('Meal 30.00\nSubtotal 30.00\nTax 2.10\nTotal 32.10\nTip 6.00\n'+label+' 38.10');check(p.total===3810&&p.tip===600,'Q01 exact post-total tip '+label);
 for(const v of ['0.00','20.00','39.10'])check(a.parseReceipt('Meal 30.00\nSubtotal 30.00\nTax 2.10\nTotal 32.10\nTip 6.00\n'+label+' '+v).total===3210,'Q01 unrelated balance '+label+' '+v);}
 check(a.parseReceipt('Meal 30.00\nTip 6.00\nTotal 36.00\nBalance Due 42.00').total===3600,'Q01 no double counted prior tip');
 check(a.parseReceipt('Meal 30.00\nGrand Total 30.00\nTip 6.00\nBalance Due 36.00').total===3000,'Q01 explicit grand total wins');
 a.setup([{id:1,name:'A',autoName:0}],[]);a.$('raw').value='5 Beer Bucket 25.00\nFries 10.00\nNS Subtotal 35.00\nE Sales Tax 2.45\nTotal 37.45';a.importText();a.state.items.forEach(i=>i.assigned=[1]);a.$('reviewed').checked=true;a.render();
 check(a.$('copy').disabled&&a.$('detectedUnitCount').textContent==='','Q02 no answer displayed');
 a.$('verifiedUnitCount').value='3';a.render();check(a.$('copy').disabled&&a.$('detectedUnitCount').textContent==='','Q02 wrong count blocked without revealing answer');
 a.setup([{id:1,name:'A',autoName:0},{id:2,name:'B',autoName:0}],[{id:9,name:'Meal',price:'12.00',qty:1,assigned:[1,2]}],[{name:'Discount',type:'fixed',value:'-2.00',mode:'proportional'}]);a.$('tax').value='0.80';a.$('printedSub').value='10.00';a.$('printedTotal').value='10.80';a.$('reviewed').checked=true;a.render();
 const old=JSON.stringify(a.state);a.chooseLanguage('en');check(JSON.stringify(a.state)===old&&a.compute().total===1080,'language preserves state');a.chooseLanguage('es');
}
let count=0;suite(api,(ok,name)=>{assert.ok(ok,name);count++;});console.log(count+' regression checks passed (mock DOM).');
