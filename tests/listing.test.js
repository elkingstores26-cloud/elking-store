const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../catalog');
test('Category renderers escape used condition, battery, and product URL identifiers',()=>{
 for(const [file,CATEGORY] of [['new.html','new'],['used.html','used'],['accessories.html','acc']]){
  const html=fs.readFileSync(file,'utf8'),start=html.indexOf('  function row(p)'),end=html.indexOf('  function render()',start);
  const context=vm.createContext({KingCatalog:C,CATEGORY});
  vm.runInContext(html.slice(start,end)+';this.renderRow=row;',context);
  const row=context.renderRow({id:'1" onclick="bad',name:'Phone',price:10,battery:'<img onerror="bad">',condition:'<script>bad</script>'});
  assert.ok(!row.includes('<script>'),file);assert.ok(!row.includes('<img onerror='),file);
  assert.ok(row.includes('id=1%22%20onclick%3D%22bad'),file);
  if(CATEGORY==='used')assert.ok(row.includes('&lt;script&gt;bad&lt;/script&gt;'),file);
 }
});
