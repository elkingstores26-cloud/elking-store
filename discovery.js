(function(){
 const C=KingCatalog,e=C.escape,$=id=>document.getElementById(id),products=window.ELKING_PRODUCTS||[],params=new URLSearchParams(location.search),category=document.body.dataset.category||'';
 const form=$('filterForm'),sheet=$('filterSheet');
 $('catalogSearch').value=params.get('q')||'';
 const seed=products.filter(p=>C.visible(p)&&(!category||p.cat===category));
 function select(id,values,label){$(id).innerHTML=`<option value="">${label}</option>`+[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar')).map(v=>`<option>${e(v)}</option>`).join('');}
 select('filterBrand',seed.map(p=>p.brand),'كل الماركات');select('filterStorage',seed.flatMap(p=>C.options(p).map(o=>o.view.storage)),'كل السعات');select('filterCondition',seed.flatMap(p=>C.options(p).map(o=>o.view.condition)),'كل الحالات');
 $('filterBrand').value=params.get('brand')||'';$('filterCategory').value=category;$('filterCategory').disabled=!!category;
 for(const [id,key]of [['filterStorage','storage'],['filterCondition','condition'],['filterMin','min'],['filterMax','max']])$(id).value=params.get(key)||'';if(!category)$('filterCategory').value=params.get('category')||'';$('filterAvailable').checked=params.get('available')==='1';
 let applied;const capture=()=>Array.from(form.elements).filter(el=>el.id).map(el=>[el.id,el.value,el.checked]);
 const restore=()=>{for(const [id,value,checked]of applied||[]){$(id).value=value;$(id).checked=checked;}};
 function values(){return {q:$('catalogSearch').value,category:category||$('filterCategory').value,brand:$('filterBrand').value,storage:$('filterStorage').value,condition:$('filterCondition').value,min:C.number($('filterMin').value),max:C.number($('filterMax').value),available:$('filterAvailable').checked};}
 function render(){const f=values();applied=capture();let items=KingDiscovery.filter(products,f);const sort=$('catalogSort').value;if(sort==='low'||sort==='high')items.sort((a,b)=>C.comparePrice(a,b,sort));else if(sort==='az')items.sort((a,b)=>a.name.localeCompare(b.name,'ar'));
 $('catalogCount').textContent=items.length+' منتج';$('catalogGrid').innerHTML=items.map(window.renderProductCard).join('');$('catalogEmpty').hidden=!!items.length;
 const n=[f.brand,f.storage,f.condition,f.min!==null,f.max!==null,f.available,(!category&&f.category)].filter(Boolean).length;$('filterOpen').innerHTML='تصفية'+(n?' ('+n+')':'')+' <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#sliders-horizontal"></use></svg>';
 $('activeFilters').textContent=[f.brand,f.storage,f.condition,f.available?'متوفر فقط':'',f.min!==null?'من '+C.format(f.min):'',f.max!==null?'حتى '+C.format(f.max):''].filter(Boolean).join(' · ');
 const u=new URL(location.href);for(const [key,value]of Object.entries({q:f.q,brand:f.brand,storage:f.storage,condition:f.condition,min:f.min,max:f.max,category:category?'':f.category,available:f.available?'1':''})){if(value!==null&&value!=='')u.searchParams.set(key,value);else u.searchParams.delete(key);}history.replaceState(null,'',u);
 }
 $('filterOpen').onclick=()=>{sheet.showModal();document.body.style.overflow='hidden';};$('filterClose').onclick=()=>sheet.close();sheet.addEventListener('close',()=>{document.body.style.overflow='';restore();});sheet.onclick=ev=>{if(ev.target===sheet)sheet.close();};
 form.onsubmit=ev=>{ev.preventDefault();const f=values();if(['filterMin','filterMax'].some(id=>$(id).value.trim()&&C.number($(id).value)===null)){$('filterError').textContent='أدخل سعراً صالحاً';return;}if(f.min!==null&&f.max!==null&&f.min>f.max){$('filterError').textContent='الحد الأدنى يجب ألا يزيد عن الحد الأقصى';return;}$('filterError').textContent='';render();sheet.close();};
 function reset(){form.reset();$('filterCategory').value=category;$('catalogSearch').value='';$('filterError').textContent='';render();}
 $('filterReset').onclick=reset;$('emptyReset').onclick=reset;$('catalogSearch').oninput=render;$('catalogSort').onchange=render;render();
})();
