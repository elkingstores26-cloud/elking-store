/* Shared local suggestion library and accessible editable combobox. */
(function(){
 const A=KingAdminCore,e=KingCatalog.escape,KEY='king_admin_library_v4';
 let library={brands:[],models:[],recent:[]},libraryError=false;
 try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){if(!Array.isArray(saved.brands)||!Array.isArray(saved.models)||!Array.isArray(saved.recent))throw Error();library=saved;}}catch{libraryError=true;}
 function save(value){if(libraryError)throw Error('تعذّر قراءة المكتبة القديمة؛ لم يتم استبدالها');localStorage.setItem(KEY,JSON.stringify(value));library=value;}
 function remember(brand){try{save({...library,recent:A.unique([brand,...library.recent]).slice(0,8)});}catch{}}
 let seq=0;
 function combo(input,source,onChoose=()=>{}){
  if(input.dataset.combo)return;input.dataset.combo='true';input.autocomplete='off';const wrap=document.createElement('div');wrap.className='v4-combo';input.before(wrap);wrap.append(input);const list=document.createElement('div');list.className='v4-options';list.id='v4-options-'+(++seq);list.role='listbox';list.hidden=true;wrap.append(list);input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','false');let index=-1,values=[],initialValue=input.value;
  function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
  function choose(value){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));onChoose(value);close();}
  function show(){values=A.unique(source()).filter(v=>A.norm(v).includes(A.norm(input.value))).slice(0,20);index=-1;list.innerHTML=values.map((v,i)=>`<div role="option" id="${list.id}-${i}" aria-selected="false" data-option="${i}">${e(v)}</div>`).join('')+(input.value&&!values.some(v=>A.norm(v)===A.norm(input.value))?'<small>اسم مخصص — سيُحفظ مع العنصر</small>':'');list.hidden=!list.innerHTML;input.setAttribute('aria-expanded',String(!list.hidden));list.querySelectorAll('[data-option]').forEach(el=>el.onmousedown=ev=>{ev.preventDefault();choose(values[Number(el.dataset.option)]);});}
  input.addEventListener('focus',()=>{initialValue=input.value;show();});input.addEventListener('input',show);input.addEventListener('blur',()=>{const canonical=A.unique(source()).find(v=>A.norm(v)===A.norm(input.value));if(input.value!==initialValue&&canonical&&canonical!==input.value){input.value=canonical;input.dispatchEvent(new Event('input',{bubbles:true}));}close();});input.addEventListener('keydown',ev=>{if(ev.key==='Escape'){close();ev.stopPropagation();return;}if(['ArrowDown','ArrowUp'].includes(ev.key)){ev.preventDefault();if(list.hidden)show();index=Math.max(0,Math.min(values.length-1,index+(ev.key==='ArrowDown'?1:-1)));list.querySelectorAll('[role=option]').forEach((el,i)=>el.setAttribute('aria-selected',String(i===index)));if(values[index])input.setAttribute('aria-activedescendant',list.id+'-'+index);}if(ev.key==='Enter'&&!list.hidden&&index>=0){ev.preventDefault();choose(values[index]);}});
 }
 const icon=name=>`<svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="/icons.svg?v=4#${name}"></use></svg>`;
 window.KingAdminUI={combo,icon,getLibrary:()=>A.clone(library),saveLibrary:save,remember};
})();
