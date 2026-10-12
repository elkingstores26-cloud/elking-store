(function(root,factory){if(typeof module==='object')module.exports=factory(require('./catalog'));else root.KingSmartList=factory(root.KingCatalog);})(typeof window==='object'?window:this,function(C){
  'use strict';
  const FILE='smart-list-data.json',DRAFT_KEY='king_smart_list_draft_v1';
  const empty=()=>({version:1,publishedAt:null,items:[]});
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function validate(data){
    const errors=[],ids=new Set();
    if(!data||data.version!==1||!Array.isArray(data.items))return ['صيغة قائمة الأسعار غير صالحة'];
    if(data.publishedAt!==null && (typeof data.publishedAt!=='string'||!Number.isFinite(Date.parse(data.publishedAt))))errors.push('تاريخ النشر غير صالح');
    data.items.forEach((p,i)=>{
      const prefix=`السطر ${i+1}`;
      if(!p||typeof p!=='object'){errors.push(prefix+': عنصر غير صالح');return;}
      if(typeof p.id!=='string'||!p.id||ids.has(p.id))errors.push(prefix+': معرف مفقود أو مكرر');ids.add(p.id);
      for(const key of ['name','brand','storage','color','condition','notes','section'])if(p[key]!==undefined&&typeof p[key]!=='string')errors.push(prefix+': حقل نصي غير صالح '+key);
      if(typeof p.name!=='string'||!p.name.trim())errors.push(prefix+': الاسم مطلوب');
      if(!['new','used'].includes(p.kind))errors.push(prefix+': اختر جديد أو مستعمل');
      if(C.number(p.price)===null||C.number(p.price)<0)errors.push(prefix+': السعر مطلوب ويجب ألا يكون سالباً');
      if(!['unknown','available','unavailable'].includes(p.availability))errors.push(prefix+': التوفر غير صالح');
      if(p.archived!==undefined&&typeof p.archived!=='boolean')errors.push(prefix+': حالة الأرشفة غير صالحة');
    });return errors;
  }
  function filter(data,{q='',brand='',kind='',storage='',available=false}={}){const words=q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);return data.items.filter(p=>!p.archived&&(!available||p.availability==='available')&&(!brand||p.brand===brand)&&(!kind||p.kind===kind)&&(!storage||p.storage===storage)&&words.every(w=>[p.name,p.brand,p.storage,p.color,p.condition,p.notes,p.section].join(' ').toLocaleLowerCase().includes(w)));}
  const availability=p=>({available:'متوفر',unavailable:'غير متوفر',unknown:'اسأل عن التوفر'}[p.availability]);
  const line=p=>[p.name,p.storage,p.color,p.kind==='used'?'مستعمل':'جديد',p.condition,C.format(C.number(p.price))+' ج.م',availability(p),p.notes].filter(Boolean).join(' · ');
  function groups(items){const g=new Map();items.forEach(p=>{const title=p.section||p.brand||'قائمة الأسعار';if(!g.has(title))g.set(title,[]);g.get(title).push(p);});return g;}
  function text(items){return ['KING SMART LIST',...Array.from(groups(items),([title,rows])=>title+'\n'+rows.map(line).join('\n'))].join('\n\n');}
  function inquiry(p,url){return 'https://wa.me/201017955559?text='+encodeURIComponent('استفسار عن: '+line(p)+'\n'+url);}
  async function publish({settings,base,data,fetcher=fetch,now=()=>new Date().toISOString()}){
    const errors=validate(data);if(errors.length)throw Error(errors.join('\n'));
    if(!base)throw Error('حمّل النسخة المنشورة أولاً');
    if(!settings.token||!settings.branch||!/^[\w.-]+\/[\w.-]+$/.test(settings.repo||''))throw Error('راجع إعدادات GitHub والفرع ورمز الوصول');
    const url=`https://api.github.com/repos/${settings.repo}/contents/${FILE}`;
    const headers={Authorization:'Bearer '+settings.token,Accept:'application/vnd.github+json'};
    async function read(){const r=await fetcher(url+'?ref='+encodeURIComponent(settings.branch)+'&t='+Date.now(),{headers,cache:'no-store'});if(!r.ok)throw Error('تعذّر قراءة القائمة من GitHub: '+r.status);const f=await r.json();const content=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));return {sha:f.sha,data:content};}
    const remote=await read();if(!same(remote.data,base))throw Error('القائمة تغيرت على GitHub. احتفظ بمسودتك وحمّل النسخة الأحدث للمقارنة.');
    const next={...data,publishedAt:now()},bytes=new TextEncoder().encode(JSON.stringify(next,null,2)+'\n');
    let binary='';bytes.forEach(b=>binary+=String.fromCharCode(b));
    const result=await fetcher(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Update KING SMART LIST',branch:settings.branch,sha:remote.sha,content:btoa(binary)})});
    if(!result.ok)throw Error(result.status===409?'تعديل متزامن — لم يتم استبداله':result.status===403?'صلاحية الكتابة غير متاحة. يلزم Contents: Read and write على المستودع.':'فشل النشر: '+result.status);
    const verified=await read();if(!same(verified.data,next))throw Error('تم إرسال النشر لكن تعذّر التحقق. احتفظ بالمسودة وراجع GitHub قبل إعادة المحاولة.');
    return next;
  }
  return {FILE,DRAFT_KEY,empty,same,validate,filter,availability,line,groups,text,inquiry,publish};
});
