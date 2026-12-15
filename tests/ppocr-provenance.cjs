// Optional parser provenance must never change financial interpretation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const main=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const parse=new Function(main.slice(main.indexOf('function cents('),main.indexOf('let nextId='))+'\nreturn parseReceipt;')();
const cases=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/audit-v016.json'),'utf8')).cases;
for(const c of cases){
 const p=parse(c.text),t=parse(c.text,null,true);
 assert.equal(JSON.stringify(t),JSON.stringify(p),c.id);
 assert.equal(t.sourceTrace.items.length,t.items.length);assert.equal(t.sourceTrace.fees.length,t.fees.length);
 if(p.formatChoices)for(const k of ['grouped','quantity'])assert.equal(JSON.stringify(parse(c.text,p.formatChoices[k],true)),JSON.stringify(parse(c.text,p.formatChoices[k])),c.id+' '+k);
}
const raw="  1 Soda 3.49\r\n2 Juice 3.49\nBread\n2.00\nTax 0.50\nSales Tax 0.25\nSubtotal 8.98\nTotal 9.73",p=parse(raw,null,true),t=p.sourceTrace,token=x=>raw.slice(x.start,x.end);
assert.equal(t.items.length,3);assert.notEqual(t.items[0].price.records[0].token.start,t.items[1].price.records[0].token.start);
assert.equal(token(t.items[0].price.records[0].token),'3.49');assert.equal(token(t.items[1].quantity.tokens[0]),'2');
assert.equal(token(t.items[2].price.records[0].token),'2.00');assert.equal(t.tax.records.length,2);assert.equal(t.tax.direct,true);
assert.equal(t.tip.direct,false);assert.equal(t.total.direct,true);assert.equal(token(t.total.records[0].token),'9.73');
console.log('Parser provenance: 251 corpus cases unchanged; duplicate amounts, quantity, joined price and multiple tax evidence passed.');
