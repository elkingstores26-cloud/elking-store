(async function(){
 const S=KingSmartList,C=KingCatalog,e=C.escape,$=id=>document.getElementById(id);let data=S.empty(),classic=false,items=[];
 const preview=new URLSearchParams(location.search).get('preview')==='1';
 function render(){items=S.filter(data,{q:$('smartSearch').value,brand:$('smartBrand').value,kind:$('smartKind').value,available:$('smartAvailable').checked});$('smartCount').textContent=items.length+' منتج';$('smartView').setAttribute('aria-pressed',String(!classic));$('classicView').setAttribute('aria-pressed',String(classic));
 $('smartContent').className=classic?'smart-classic':'smart-cards';
 $('smartContent').innerHTML=Array.from(S.groups(items),([title,rows])=>`<section><h2>${e(title)}</h2>${rows.map(p=>classic?`<p class="classic-line"><a href="${e(S.inquiry(p,location.origin+'/smart-list/'))}">${e(S.line(p))}</a></p>`:`<article class="smart-item"><div><span class="eyebrow">${e(p.brand)} · ${p.kind==='used'?'مستعمل':'جديد'}</span><h3>${e(p.name)}</h3><p>${e([p.storage,p.color,p.condition].filter(Boolean).join(' · '))}</p>${p.notes?`<p class="muted">${e(p.notes)}</p>`:''}<small>${S.availability(p)}</small></div><div class="smart-price"><b dir="ltr">${C.format(C.number(p.price))}</b><small>ج.م</small><a class="button" href="${e(S.inquiry(p,location.origin+'/smart-list/'))}">استفسار <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up-left"></use></svg></a></div></article>`).join('')}</section>`).join('')||'<div class="empty-state"><h2>لا توجد نتائج</h2><p>جرّب كلمة أخرى أو غيّر الفلاتر.</p></div>';
 $('smartShare').href='https://wa.me/?text='+encodeURIComponent('KING SMART LIST\n'+location.origin+'/smart-list/');
 }
 try{if(preview){const draft=JSON.parse(localStorage.getItem(S.DRAFT_KEY)||'null');if(!draft?.data)throw Error('لا توجد مسودة محفوظة للمعاينة');data=draft.data;$('smartPreviewNotice').hidden=false;$('smartPreviewNotice').textContent='معاينة مسودة محلية — غير منشورة';}else{const r=await fetch('../'+S.FILE,{cache:'no-store'});if(!r.ok)throw Error('تعذّر تحميل قائمة الأسعار');data=await r.json();}const errors=S.validate(data);if(errors.length)throw Error(errors.join('؛ '));
 $('smartUpdated').textContent=data.publishedAt?'آخر نشر: '+new Date(data.publishedAt).toLocaleString('ar-EG'):'لم تُنشر أسعار بعد';
 $('smartBrand').innerHTML='<option value="">كل الماركات</option>'+[...new Set(data.items.filter(p=>!p.archived).map(p=>p.brand).filter(Boolean))].map(b=>`<option>${e(b)}</option>`).join('');render();
 }catch(error){data=S.empty();$('smartNotice').textContent=error.message;$('smartCopy').disabled=true;}
 ['smartSearch','smartBrand','smartKind','smartAvailable'].forEach(id=>$(id).addEventListener('input',render));
 $('smartView').onclick=()=>{classic=false;render();};$('classicView').onclick=()=>{classic=true;render();};
 $('smartPrint').onclick=()=>window.print();
 $('smartCopy').onclick=async()=>{try{await navigator.clipboard.writeText(S.text(items));$('smartNotice').textContent='تم نسخ النتائج';}catch{$('smartNotice').textContent='تعذّر النسخ. استخدم Classic View لتحديد النص.';}};
})();
