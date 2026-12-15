// 251 synthetic inputs supplied by the independent audit. Baseline
// is an observation of v0.16, not a certification of receipt correctness.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),data=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','audit-v016.json'),'utf8'));
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const parse=new Function(script.slice(script.indexOf('function cents('),script.indexOf('let nextId='))+'\nreturn parseReceipt;')();
const n0=n=>n===0?0:n;
const project=p=>({items:p.items.map(x=>[x.name,n0(x.price),x.qty]),fees:p.fees.map(x=>[x.name,n0(x.value),x.mode,!!x.individual]),tax:n0(p.tax),tip:n0(p.tip),sub:n0(p.sub),total:n0(p.total)});
assert.equal(data.cases.length,251);
let choices=0;
for(const c of data.cases){
 const p=parse(c.text);assert.deepEqual(project(p),c.expected,c.id);
 assert.equal(!!p.formatChoices,!!c.choice,c.id+' choice gate');
 if(c.choice){choices++;for(const key of ['grouped','quantity']){const v=parse(c.text,p.formatChoices[key]);assert.deepEqual(project(v),c.choice[key],c.id+' '+key);assert.equal(!!v.formatChoices,false,c.id+' resolved');}}
}
console.log(data.cases.length+' independent synthetic receipt snapshots passed; '+choices+' require explicit format selection.');
