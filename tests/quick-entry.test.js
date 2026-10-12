const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../catalog');
function setup(persistResult=true){
 const source=fs.readFileSync('admin.js','utf8');
 const elements={quickRows:{querySelectorAll:()=>[]},quickCategory:{value:'all'},quickSearch:{value:''},quickSave:{}};
 const ctx=vm.createContext({C,document:{getElementById:id=>elements[id]},crypto,collections:[{id:'test',title:'Test',productIds:[]}],rows:[{id:1,name:'Phone',price:'100',variants:[{id:'orange',color:'Orange',price:'110',inStock:false}]}],clone:structuredClone,publishing:false,escHtml:C.escape,openModal(){},persist:()=>persistResult,renderTable(){},toast(){},alert:m=>{ctx.error=m;}});
 vm.runInContext(source.slice(source.indexOf('  const quickEdits='),source.indexOf('  function renderCollections()')),ctx);
 return {ctx,elements,run:s=>vm.runInContext(s,ctx)};
}
test('Quick edits survive filter rendering and save the correct color only',()=>{
 const {ctx,elements,run}=setup();run(`quickEdits.set(JSON.stringify(['1','0','price','orange']),'١٢٠');quickEdits.set(JSON.stringify(['1','0','inStock','orange']),'1');renderQuickEntry();`);
 elements.quickSave.onclick();assert.equal(ctx.rows[0].price,'100');assert.equal(ctx.rows[0].variants[0].price,'١٢٠');assert.equal(ctx.rows[0].variants[0].inStock,true);assert.equal(run('quickEdits.size'),0);
});
test('Invalid price never mutates saved rows; failed persistence preserves pending edits',()=>{
 const a=setup();a.run(`quickEdits.set(JSON.stringify(['1','-1','price','']),'bad')`);a.elements.quickSave.onclick();assert.equal(a.ctx.rows[0].price,'100');assert.match(a.ctx.error,/price/);
 const b=setup(false);b.run(`quickEdits.set(JSON.stringify(['1','-1','price','']),'150')`);b.elements.quickSave.onclick();assert.equal(b.ctx.rows[0].price,'100');assert.equal(b.run('quickEdits.size'),1);
});
test('Deleted color cannot redirect pending edits to a sibling',()=>{
 const a=setup();a.run(`quickEdits.set(JSON.stringify(['1','0','price','orange']),'150');rows[0].variants=[{id:'blue',color:'Blue',price:'110'}];`);a.elements.quickSave.onclick();assert.equal(a.ctx.rows[0].variants[0].price,'110');assert.ok(a.ctx.error);
});

test('Quick collection assignment preserves product prices and rolls back with failed persistence',()=>{const a=setup();a.run(`quickEdits.set(JSON.stringify(['1','-1','collection','']),'test')`);a.elements.quickSave.onclick();assert.deepEqual(a.ctx.collections[0].productIds,[1]);assert.equal(a.ctx.rows[0].price,'100');const b=setup(false);b.run(`quickEdits.set(JSON.stringify(['1','-1','collection','']),'test')`);b.elements.quickSave.onclick();assert.equal(b.ctx.collections[0].productIds.length,0);});
