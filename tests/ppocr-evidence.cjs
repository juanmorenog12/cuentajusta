// Source-level geometry and merge checks with synthetic receipts, no private inputs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),src=fs.readFileSync(path.join(root,'vendor/ppocr/evidence.js'),'utf8');
const main=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const parseCode=main.slice(main.indexOf('function cents('),main.indexOf('let nextId='));
const mergeCode=main.slice(main.indexOf('function orderReceiptPages('),main.indexOf('async function decodePhoto('));
const api=new Function(parseCode+'\n'+mergeCode+'\n'+src+'\nreturn {BillocateEvidence,mergeReceiptPages,orderReceiptPages};')();
const E=api.BillocateEvidence;
function page(text,photoIndex,g=E.geometry(1000,1000,0,null)){
 return {text,g,file:{synthetic:photoIndex},map:Array.from(text,ch=>/\s/.test(ch)?null:{x0:10,y0:10,x1:20,y1:30,conf:.95,minConf:photoIndex===0?.7:.99})};
}
function merge(pages){const text=pages.map(p=>p.text),c=api.mergeReceiptPages(text);const bundle=E.merge(pages,c.text,api.orderReceiptPages(text).pages);assert.ok(bundle);assert.equal(bundle.text,c.text);assert.equal(bundle.map.length,bundle.text.length);return bundle;}
const a=page('  A 3.49 \r\n B 2.00\n C 1.00\n',0),b=page(' B 2.00\n C 1.00\n D 3.49\nSubtotal 9.98\nTotal 9.98\n',1);
const m=merge([a,b]);assert.equal(m.text,'A 3.49\nB 2.00\nC 1.00\nD 3.49\nSubtotal 9.98\nTotal 9.98');
const occurrences=[...m.text.matchAll(/3\.49/g)];assert.equal(E.span(m,occurrences[0].index,occurrences[0].index+4).photoIndex,0);assert.equal(E.span(m,occurrences[1].index,occurrences[1].index+4).photoIndex,1);
assert.equal(E.span(m,occurrences[0].index,occurrences[0].index+4).minConf,.7);
assert.equal(E.span(m,occurrences[1].index,occurrences[1].index+4).minConf,.99);
assert.equal(E.span(m,0,m.text.length),null);
const short=merge([page('A 1.00\nB 2.00',0),page('B 2.00\nC 3.00',1)]);assert.equal(short.text,'A 1.00\nB 2.00\nB 2.00\nC 3.00');
const reorder=merge([page('Subtotal 3.00\nTotal 3.00',0),page('A 1.00\nB 2.00',1)]);assert.equal(reorder.text,'A 1.00\nB 2.00\nSubtotal 3.00\nTotal 3.00');assert.equal(E.span(reorder,2,6).photoIndex,1);
for(const rot of [0,90,180,270]){
 const g=E.geometry(4000,3000,rot,{x:.1,y:.2,w:.6,h:.6});
 const x=2000,y=1500,a=rot*Math.PI/180,dx=x-2000,dy=y-1500;
 const u=(Math.cos(a)*dx-Math.sin(a)*dy+g.ow/2-g.c.x*g.ow)*g.scale,v=(Math.sin(a)*dx+Math.cos(a)*dy+g.oh/2-g.c.y*g.oh)*g.scale;
 const inv=E.inversePoint(u,v,g);assert.ok(Math.abs(inv.x-x)<1e-8&&Math.abs(inv.y-y)<1e-8,'inverse rotation '+rot);
}
const invalid={...a,map:[]};assert.equal(E.merge([invalid],'wrong',[invalid.text]),null);
assert.equal(E.merge([a],'mismatch',[a.text]),null);
E.save(m);assert.equal(E.get(m.text),m);assert.equal(E.get(m.text+'!'),null);E.clear();assert.equal(E.get(m.text),null);
console.log('Evidence merge, duplicate amounts, overlaps, summary reorder, inverse geometry and stale-text checks passed.');
