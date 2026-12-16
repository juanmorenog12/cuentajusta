const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];const parse=new Function(script.slice(script.indexOf('function cents('),script.indexOf('let nextId='))+'\nreturn parseReceipt;')();
const cases=[["F01","A 39.99\nB 12.99\nC 12.99\nD 20.99\nE x 2 7.98\nF x 2 19.98\nG 39.99\nH 15.99\nSubtotal 170.90\nMetro Area Tax (1%) 1.71\nTax (7%) 11.96\nTotal 184.57",18457],["F03","Meal 161.47\nSubtotal 161.47\nGratuity 29.06\nSales Tax 11.31\nTotal 201.84\nTip 32.29\nTotal with Tip 234.13\nBalance Due 0.00",23413],["F04","Meal 172.00\nService Charge (18.00%) 30.96\nSubtotal 202.96\nTax 16.24\nTotal 219.20\nSuggested Tip:\n7%: (Tip $12.04 Total $231.24)\n5%: (Tip $8.60 Total $227.80)\n3%: (Tip $5.16 Total $224.36)",21920],["F05","Meal 110.38\nSubtotal 110.38\nTax And Federal 7% 7.31\nTax\nService Charge (18.0%) — $19.87\nTotal 137.56",13756],["F09","1 Meal 8.75\n1 Drink 5.69\n1 Side 3.50\nCharge Tip 3.52\nAmex 23.09\nFood 12.25\nNA Bev 5.69\nTax 1.63\nService Cge 3.52\nPayment 23.09\nGratuity Not Included",2309],["F10","Meal 35.97\nSubtotal 35.97\nTax 2.92\nTotal 38.89\nBalance Due 38.89\nFor Your Convenience,\n20% ( $7.19 )\n22% ( $7.91 ) 25% ( $8.99 )",3889]];
for(const [id,t,expected] of cases){const q=parse(t);assert.equal(q.items.reduce((n,i)=>n+i.price,0)+q.tax+q.tip+q.fees.reduce((n,f)=>n+f.value,0),expected,id);assert.equal(id==='F09'?q.paymentTotal:q.total,expected,id+' reference');if(id==='F09')assert.equal(q.total,null);}
console.log('Six targeted synthetic reproductions passed');
// Beta 1 field report: qualified subtotal labels (Square, Spanish) are references, never products.
{
 const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
 const t=path.join(__dirname),h=fs.readFileSync(path.join(t,'regression.cjs'),'utf8').split('function suite(a,check)')[0];
 const a=new Function('require','__dirname',h+'\nreturn api;')(require,t);
 const p=a.parseReceipt('Pan de Huevo $9.00\nPapas fritas $5.99\nSubtotal de compra $14.99\ntax (8%) $1.20\nPropina $2.00\nTotal $18.19');
 assert.deepEqual(p.items.map(i=>i.name),['Pan de Huevo','Papas fritas']);assert.equal(p.sub,1499);assert.equal(p.total,1819);
 for(const label of ['Sub-total','Subtotal de la compra','Subtotal productos','Subtotal artículos','Subtotal purchase'])assert.equal(a.parseReceipt('Tea 5.00\n'+label+' 5.00\nTotal 5.00').sub,500,label);
 assert.equal(a.parseReceipt('Subtotal Burger 5.00\nTotal 5.00').sub,null);
 console.log('Qualified subtotal labels passed.');
}
