// Actual application mock-DOM integration with production evidence/review modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),harness=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8').split('function suite(a,check)')[0];
const extra=['evidence.js','review.js'].map(n=>fs.readFileSync(path.join(root,'vendor/ppocr',n),'utf8')).join('\n');
const anchor='+scripts[1]+"\\nreturn {';
const instrumented=harness.replace(anchor,'+scripts[1]+"\\n"+extra+"\\nreturn {review:BillocateReview,evidence:BillocateEvidence,');
assert.notEqual(instrumented,harness);
let lastA=null;const build=()=>(lastA=new Function('require','__dirname','extra',instrumented+'\nreturn api;')(require,__dirname,extra));
const a=build();
const text='Tea $6.00\n2 x $3.00\nSubtotal $6.00\nTax $0.42\nTotal $6.42';
const propose=t=>a.review.quantityProposal(t,a.parseReceipt(t,null,true));
const offer=propose(text);
if(!offer)console.log(JSON.stringify(a.parseReceipt(text,null,true).sourceTrace).slice(0,990));
assert(offer);
assert.deepEqual(offer.result.items.map(i=>[i.name,i.qty,i.price]),[['Tea',2,600]]);
assert(offer.result.reviewRequired&&offer.result.structureReview);
for(const t of [text.replace('2 x','3 x'),text.replace('3.00','3.01'),text.replace('6.42','6.43'),text.replace('Subtotal $6.00','Subtotal $9.00'),text.replace('2 x','\n2 x'),text.replace('2 x','extra 2 x'),text.replace('Total $6.42','')])assert(!propose(t));
console.log('Quantity proposal checks passed');
