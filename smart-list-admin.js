(async function(){
 const S=KingSmartList,C=KingCatalog,e=C.escape,$=id=>document.getElementById(id),host=$('smartAdmin');
 if(!host)return;
 let data=S.empty(),base=null,revision=null,dirty=false,busy=false,blocked=false;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const status=message=>{$('smartAdminStatus').textContent=message;};
 const settings=()=>{const saved=JSON.parse(localStorage.getItem('elking_publish_settings')||'{}');return {...saved,token:sessionStorage.getItem('elking_publish_settings_token')||saved.token};};
 async function readPublished(){const r=await fetch(S.FILE+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('تعذّر تحميل القائمة المنشورة: '+r.status);const value=await r.json();if(S.validate(value).length)throw Error('القائمة المنشورة غير صالحة');return value;}
 function save(){
  if(blocked){status('تعذّر قراءة المسودة القديمة. نزّل نسخة من عملك قبل استعادتها.');return false;}
  try{const disk=JSON.parse(localStorage.getItem(S.DRAFT_KEY)||'null');if((disk?.revision||null)!==revision)throw Error('المسودة تغيرت في تبويب آخر. نزّل عملك قبل إعادة التحميل.');const next=crypto.randomUUID();localStorage.setItem(S.DRAFT_KEY,JSON.stringify({data,base,revision:next,dirty:true}));revision=next;dirty=false;status('تم حفظ مسودة قائمة الأسعار محلياً — لم تُنشر');return true;}catch(error){status('لم يتم الحفظ: '+error.message);return false;}
 }
 function render(){
  const q=$('smartAdminSearch').value.trim().toLowerCase(),kind=$('smartAdminKind').value;
  $('smartEditors').innerHTML=data.items.filter(p=>(!q||[p.name,p.brand,p.section,p.storage,p.color].join(' ').toLowerCase().includes(q))&&(!kind||(kind==='archived'?p.archived:p.kind===kind&&!p.archived))).map(p=>`<details class="smart-editor" data-id="${e(p.id)}"><summary>${e(p.name||'منتج جديد')} · ${e(p.brand||'')} ${p.archived?'(مؤرشف)':''} <b>${C.format(C.number(p.price))} ج.م</b></summary><div class="smart-fields">${[['name','اسم المنتج'],['brand','الماركة'],['section','القسم / المجموعة'],['storage','السعة'],['color','اللون'],['price','السعر'],['condition','وصف الحالة'],['notes','ملاحظات']].map(([key,label])=>`<label>${label}<input data-field="${key}" ${key==='brand'?'list="smartBrands"':''} ${key==='price'?'inputmode="decimal"':''} value="${e(p[key]??'')}"/></label>`).join('')}<label>النوع<select data-field="kind"><option value="new" ${p.kind==='new'?'selected':''}>جديد</option><option value="used" ${p.kind==='used'?'selected':''}>مستعمل</option></select></label><label>التوفر<select data-field="availability">${[['unknown','غير محدد'],['available','متوفر'],['unavailable','غير متوفر']].map(([v,t])=>`<option value="${v}" ${p.availability===v?'selected':''}>${t}</option>`).join('')}</select></label></div><div class="smart-toolbar"><button data-move="-1" ${data.items.indexOf(p)===0?'disabled':''}>تحريك لأعلى <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up"></use></svg></button><button data-move="1" ${data.items.indexOf(p)===data.items.length-1?'disabled':''}>تحريك لأسفل <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-down"></use></svg></button><button data-archive>${p.archived?'استعادة':'أرشفة'}</button><button data-save>حفظ المسودة</button></div></details>`).join('')||'<p class="muted">لا توجد عناصر. أضف منتجاً مستقلاً لقائمة الأسعار.</p>';
  host.querySelectorAll('[data-id]').forEach(box=>{const p=data.items.find(p=>p.id===box.dataset.id);box.querySelectorAll('[data-field]').forEach(input=>input.oninput=()=>{p[input.dataset.field]=input.value;dirty=true;status('تغييرات غير محفوظة في قائمة الأسعار');});box.querySelector('[data-save]').onclick=()=>{if(save())render();};box.querySelector('[data-archive]').onclick=()=>{p.archived=!p.archived;dirty=true;render();status('تم تغيير الأرشفة — احفظ المسودة');};box.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const i=data.items.indexOf(p),j=i+Number(b.dataset.move);if(j>=0&&j<data.items.length){[data.items[i],data.items[j]]=[data.items[j],data.items[i]];dirty=true;render();status('تغيّر الترتيب — احفظ المسودة');}});});
  $('smartBrands').innerHTML=[...new Set(data.items.map(p=>p.brand).filter(Boolean))].map(b=>`<option value="${e(b)}"></option>`).join('');
 }
 try{const saved=JSON.parse(localStorage.getItem(S.DRAFT_KEY)||'null');revision=saved?.revision||null;if(saved?.data){if(saved.data.version!==1||!Array.isArray(saved.data.items)||saved.data.items.some(p=>!p||typeof p.id!=='string'))throw Error('صيغة المسودة المحفوظة غير صالحة؛ لم يتم استبدالها');data=saved.data;base=saved.base;status('تمت استعادة مسودة قائمة الأسعار');}else{data=await readPublished();base=clone(data);status('تم تحميل قائمة الأسعار المنشورة');}}catch(error){blocked=true;status(error.message+' — تعذّر تحميل البيانات بأمان');}
 render();
 $('smartAdd').onclick=()=>{if(busy||blocked)return;data.items.push({id:crypto.randomUUID(),name:'',brand:'',kind:'new',storage:'',color:'',price:'',condition:'',notes:'',section:'',availability:'unknown',archived:false});dirty=true;$('smartAdminSearch').value='';$('smartAdminKind').value='';render();const box=host.querySelector('[data-id]:last-child');box.open=true;box.querySelector('input').focus();};
 $('smartSave').onclick=save;
 ['smartAdminSearch','smartAdminKind'].forEach(id=>$(id).oninput=render);
 $('smartPreview').onclick=event=>{if(!save())event.preventDefault();};
 $('smartLink').onclick=async()=>{try{await navigator.clipboard.writeText(new URL('smart-list/',location.href).href);status('تم نسخ الرابط');}catch{status('تعذّر النسخ. الرابط: '+new URL('smart-list/',location.href).href);}};
 $('smartAdminShare').href='https://wa.me/?text='+encodeURIComponent('KING SMART LIST\n'+new URL('smart-list/',location.href).href);
 $('smartDownload').onclick=()=>{const blob=new Blob([JSON.stringify({data,base},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='king-smart-list-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 $('smartReload').onclick=async()=>{if(!confirm('هل تريد تحميل المنشور واستبدال مسودة قائمة الأسعار؟ نزّل نسخة من مسودتك أولاً.'))return;try{const fresh=await readPublished();const old={data,base};data=fresh;base=clone(fresh);if(!save()){data=old.data;base=old.base;return;}render();}catch(error){status(error.message);}};
 const review=document.createElement('div');review.className='smart-publish-review';review.hidden=true;review.innerHTML='<p id=smartPublishTarget></p><button id=smartConfirmPublish type=button>تأكيد نشر القائمة</button> <button id=smartCancelPublish type=button>إلغاء</button>'; $('smartAdminStatus').after(review);
 let reviewed=false;
 $('smartCancelPublish').onclick=()=>{review.hidden=true;reviewed=false;};
 $('smartConfirmPublish').onclick=()=>{reviewed=true;$('smartPublish').onclick();};
 $('smartPublish').onclick=async()=>{
  if(busy||blocked)return;const errors=S.validate(data);if(errors.length){status(errors.join('؛ '));return;}if(!save())return;
  let s;try{s=settings();}catch{status('راجع إعدادات GitHub');return;}if(!s.token){status('افتح إعدادات النشر وأضف رمزاً بصلاحية Contents: Read and write.');return;}
  if(!reviewed){$('smartPublishTarget').textContent=`نشر قائمة الأسعار المستقلة فقط إلى ${s.repo} / ${s.branch}؟`;review.hidden=false;$('smartConfirmPublish').focus();return;}
  reviewed=false;review.hidden=true;
  busy=true;const controls=[...host.querySelectorAll('button,input,select')].map(el=>[el,el.disabled]);controls.forEach(([el])=>el.disabled=true);status('جارٍ التحقق والنشر…');
  try{const next=await S.publish({settings:s,base,data});base=clone(next);data=next;if(save())status('تم التحقق من الحفظ في GitHub. ظهور القائمة ينتظر نشر الموقع.');else status('تم التحقق من GitHub، لكن لم يتم تحديث المسودة المحلية. نزّل نسخة من العمل قبل إعادة التحميل.');}catch(error){status(error.message+' — المسودة محفوظة؛ لم تتغير بيانات المتجر.');}finally{busy=false;controls.forEach(([el,disabled])=>el.disabled=disabled);}
 };
 window.addEventListener('beforeunload',event=>{if(dirty||busy){event.preventDefault();event.returnValue='';}});
})();
