const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../catalog'),D=require('../discovery-core');
test('Shared category cards escape used condition and product URL identifiers',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('card.js','utf8'),{window,KingCatalog:C});
 const card=window.renderProductCard({id:'1" onclick="bad',name:'<img onerror="bad">',cat:'used',price:10,condition:'<script>bad</script>'});
 assert.ok(!card.includes('<script>'));assert.ok(!card.includes('<img onerror='));assert.match(card,/id=1%22%20onclick%3D%22bad/);assert.match(card,/&lt;script&gt;bad&lt;\/script&gt;/);
 for(const file of ['new.html','used.html','accessories.html','shop.html'])assert.match(fs.readFileSync(file,'utf8'),/card.js/);
});
test('Discovery matches variant fields, and range/storage/stock must match the same option',()=>{
 const p={id:1,name:'Phone',brand:'King',cat:'new',price:100,storage:'128',inStock:false,variants:[{color:'Orange',storage:'256',price:200,inStock:true}]};
 assert.equal(D.filter([p],{q:'king orange',storage:'256',min:150,available:true}).length,1);
 assert.equal(D.filter([p],{storage:'128',available:true}).length,0);
 assert.equal(D.filter([p],{storage:'256',max:150}).length,0);
 assert.equal(D.filter([p],{category:'used'}).length,0);
 assert.equal(D.filter([{name:'Draft',status:'draft',price:1}],{}).length,0);
 assert.equal(D.filter([{name:'Unknown stock',price:1}],{available:true}).length,0);
});
test('Card starting price links directly to that variant',()=>{const window={};vm.runInNewContext(fs.readFileSync('card.js','utf8'),{window,KingCatalog:C});const html=window.renderProductCard({id:1,name:'Phone',price:100,variants:[{id:'gold',color:'Gold',price:80}]});assert.match(html,/id=1&variant=gold/);assert.match(html,/80 ج.م/);});
