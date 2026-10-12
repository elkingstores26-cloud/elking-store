(function () {
  const STORAGE_KEY = 'elking_admin_products_v2';
  const STORAGE_KEY_OLD = 'elking_admin_products_v1';
  const C = KingCatalog;
  const DRAFT_KEY = 'elking_catalog_draft_v3';
  let rows = [], collections = [], baseCatalog = null, draftDirty = false, publishing = false;
  let savedRevision = null, storageReadFailed = false;
  let uploadsPending = 0;
  const collectionDrafts = new Map();
  const clone = value => JSON.parse(JSON.stringify(value));
  const snapshot = () => ({products:rows,collections});
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

  let activeCat = 'all';
  let nextId = 1;
  let activeSort = '';
  let searchQ = '';

  // ===== Helpers =====
  // Common phone colors — name + hex. Click a swatch to fill both fields.
  const COLOR_PRESETS = [
    { name: 'أسود',            hex: '#0A0A0A' },
    { name: 'أبيض',            hex: '#F5F5F5' },
    { name: 'ذهبي',            hex: '#D4AF37' },
    { name: 'فضي',             hex: '#C0C0C0' },
    { name: 'Titanium',         hex: '#8E8E93' },
    { name: 'Sierra Blue',      hex: '#4A6FA5' },
    { name: 'أزرق',            hex: '#1E40AF' },
    { name: 'Iceblue',          hex: '#A0CFEC' },
    { name: 'أخضر',            hex: '#16A34A' },
    { name: 'وردي',            hex: '#F9A8D4' },
    { name: 'Deep Purple',      hex: '#5E548E' },
    { name: 'برتقالي', hex: '#F97316' },
    { name: 'بنفسجي', hex: '#9333EA' },
    { name: 'بني', hex: '#92400E' },
    { name: 'أصفر', hex: '#FACC15' },
    { name: 'أحمر',            hex: '#DC2626' },
  ];

  function normalize(r) {
    if (!Array.isArray(r.imgs)) r.imgs = r.img ? [r.img] : [];
    if (typeof r.description !== 'string') r.description = '';
    if (typeof r.color !== 'string') r.color = '';
    if (typeof r.colorHex !== 'string') r.colorHex = '';
    if (typeof r.featured !== 'boolean') r.featured = false;
    if (typeof r.originalPrice !== 'string') r.originalPrice = r.originalPrice ? String(r.originalPrice) : '';
    if (!Array.isArray(r.variants)) r.variants = [];
    if (r.imgs.length && !r.img) r.img = r.imgs[0];
    return r;
  }

  async function fetchServerCatalog() {
    const response=await fetch('products.js?t='+Date.now(),{cache:'no-store'});
    if(!response.ok) throw new Error('فشل تحميل الكتالوج: '+response.status);
    return C.parseCatalog(await response.text());
  }
  async function loadInitial() {
    let server=null, saved=null, legacy=null;
    try {server=await fetchServerCatalog();} catch(error) {toast(error.message);}
    try {
      saved=JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      savedRevision=saved?.revision || null;
      const old=localStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY_OLD);
      if(old) legacy=JSON.parse(old);
    } catch(error) {storageReadFailed=true;toast('تعذّر قراءة المسودة المحلية — لم يتم حذفها');}
    const fallback={products:clone(window.ELKING_PRODUCTS || []),collections:clone(window.ELKING_COLLECTIONS || [])};
    let chosen=server || fallback;
    if(saved?.dirty && Array.isArray(saved.products) && Array.isArray(saved.collections)) {
      chosen=saved;baseCatalog=saved.base || null;draftDirty=true;
    } else if(!saved && Array.isArray(legacy) && legacy.length && !same(legacy,chosen.products)) {
      // Preserve even a one-product edit or deletion; counts cannot identify unsaved work.
      chosen={products:legacy,collections:chosen.collections};baseCatalog=null;draftDirty=true;
    } else {baseCatalog=clone(chosen);}
    rows=clone(chosen.products).map(normalize);collections=clone(chosen.collections || []);
    nextId=rows.reduce((max,r)=>Math.max(max,Number(r.id)||0),0)+1;
    const banner=document.getElementById('loadStatus');
    if(banner) banner.textContent=draftDirty ? 'مسودة محلية محفوظة. راجع التغييرات قبل النشر.' : (server ? 'تم تحميل الكتالوج المنشور' : 'تعذّر الاتصال — نسخة احتياطية للعرض فقط');
    renderCollections();
  }
  function persist(dirty=true) {
    if(publishing) {toast('انتظر انتهاء النشر');return false;}
    if(storageReadFailed){alert('المسودة القديمة غير قابلة للقراءة. نزّل الكتالوج الحالي ولا تغلق هذا التبويب قبل استعادة المسودة القديمة.');return false;}
    try {
      const disk=JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if(disk?.revision && disk.revision!==savedRevision) throw new Error('المسودة تغيرت في تبويب آخر. نزّل عملك قبل إعادة التحميل.');
      rows.forEach(r=>{r.img=C.images(r)[0] || '';});
      const revision=crypto.randomUUID();
      localStorage.setItem(DRAFT_KEY,JSON.stringify({...snapshot(),base:baseCatalog,dirty,revision}));
      savedRevision=revision;draftDirty=dirty;
      const status=document.getElementById('loadStatus');
      if(status)status.textContent=dirty?'مسودة محلية محفوظة — لم تُنشر بعد':'تم التحقق من الكتالوج المحفوظ';
      return true;
    } catch(error) {
      alert('لم يتم حفظ المسودة: '+error.message+'\nنزّل الكتالوج للاحتفاظ بالتعديلات.');
      return false;
    }
  }

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    const imageStatus=document.getElementById('v4ImageStatus');if(imageStatus)imageStatus.textContent=msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 1800);
  }

  function escHtml(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  // Compresses an image file aggressively so the resulting data URL stays small.
  // Why: products.js with embedded base64 images grows fast — pushing it via the GitHub
  // Contents API gets slow/unreliable past a few MB. We cap at ~700px and 0.72 quality
  // which keeps each image under ~60 KB while still looking sharp on product pages.
  function fileToCompressedDataURL(file) {
    return new Promise((resolve, reject) => {
      if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>20*1024*1024){reject(new Error('اختر JPG / PNG / WebP أصغر من 20MB'));return;}
      const r = new FileReader();
      r.onload = e => {
        const im = new Image();
        im.onload = () => {
          const max = 700;
          const s = Math.min(1, max / Math.max(im.width, im.height));
          const w = Math.round(im.width * s), h = Math.round(im.height * s);
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          // White background so transparent PNGs don't end up dark when re-encoded as JPEG.
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(im, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.72));
        };
        im.onerror = reject;
        im.src = e.target.result;
      };
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  // Rough size of all current images plus what we are about to add — so we can warn the
  // user if a publish is likely to choke. Data URLs are ~33% bigger than the raw bytes.
  function approxImagesPayloadKB() {
    let total = 0;
    rows.forEach(r => {
      (r.imgs || []).forEach(s => { if (typeof s === 'string') total += s.length; });
    });
    return Math.round(total / 1024);
  }

  // ===== Table rendering =====
  function visibleRows() {
    let list = rows;
    if (activeCat !== 'all') list = list.filter(r => r.cat === activeCat);
    if (searchQ) {
      const q = searchQ.toLowerCase();
      list = list.filter(r => ((r.name||'') + ' ' + (r.brand||'') + ' ' + (r.storage||'') + ' ' + (r.description||'')).toLowerCase().includes(q));
    }
    if (activeSort) {
      const priceNum = v => C.number(v) ?? Infinity;
      const cmp = {
        'name-az': (a,b) => (a.name||'').localeCompare(b.name||'','ar'),
        'brand':   (a,b) => (a.brand||'').localeCompare(b.brand||'','ar'),
        'price-low':  (a,b) => (C.summary(a).current ?? Infinity) - (C.summary(b).current ?? Infinity),
        'price-high': (a,b) => (C.summary(b).current ?? -Infinity) - (C.summary(a).current ?? -Infinity),
      }[activeSort];
      list = list.slice().sort(cmp);
    }
    return list;
  }

  function rowEl(r) {
    const tr = document.createElement('tr');
    tr.dataset.productId=String(r.id);
    tr.className = 'border-b border-black/5 hover:bg-cream/40 cursor-pointer';
    tr.draggable = true;
    const img = (r.imgs && r.imgs[0]) || r.img || '';
    const catLabels = { new:'جديد', used:'مستعمل', acc:'إكسسوار' };
    tr.innerHTML = `
      <td class="px-3 py-3 text-center"><span class="row-handle" title="اسحب لتغيير الترتيب"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#grip-vertical"></use></svg></span></td>
      <td class="px-3 py-3">
        <div class="w-12 h-12 rounded-lg bg-cream border border-black/10 overflow-hidden flex items-center justify-center">
          ${img ? `<img src="${escHtml(C.safeImage(img))}" class="w-full h-full object-cover" alt=""/>` : `<svg class="w-5 h-5 text-black/25" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4-4a3 3 0 014.24 0L16 16m-2-2l1.5-1.5a3 3 0 014.24 0L21 14M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>`}
        </div>
      </td>
      <td class="px-3 py-3">
        <span class="cat-pill cat-${r.cat}">${catLabels[r.cat]||'—'}</span>
        ${r.featured ? '<span class="cat-pill bg-yellow-100 text-yellow-700 mt-1 inline-block" title="عروض اليوم"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#star"></use></svg> عرض</span>' : ''}
      </td>
      <td class="px-3 py-3">
        <div class="font-extrabold text-[14px] truncate">${escHtml(r.name)||'<span class="text-black/30 italic">بدون اسم</span>'}</div>
        <div class="text-[12px] text-black/55 truncate flex items-center gap-1.5">
          ${r.colorHex ? `<span class="inline-block w-2.5 h-2.5 rounded-full border border-black/15 shrink-0" style="background:${C.hex(r.colorHex)}"></span>` : ''}
          <span class="truncate">${escHtml([r.storage, r.color].filter(Boolean).join(' · '))}</span>
        </div>
        ${r.description ? `<div class="text-[11.5px] text-black/40 truncate mt-0.5">${escHtml(r.description)}</div>` : ''}
      </td>
      <td class="px-3 py-3 text-[12px] font-bold text-gold-dark uppercase tracking-wider num-en">${escHtml(r.brand)}</td>
      <td class="px-3 py-3 num-en font-extrabold">
        ${C.priceHtml(C.summary(r))}
        ${(r.variants && r.variants.length) ? `<div class="text-[10.5px] mt-0.5 text-gold-dark font-bold">+${r.variants.length} لون</div>` : ''}
      </td>
      <td class="px-3 py-3 used-col text-[12px]">${r.battery ? `<span class="num-en">${escHtml(r.battery)}</span>` : '<span class="text-black/30">—</span>'}</td>
      <td class="px-3 py-3 text-center">
        <button class="edit-btn w-8 h-8 rounded-lg text-gold-dark hover:bg-gold/15 flex items-center justify-center" title="تحرير">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
        </button>
      </td>
    `;
    // Open modal on row click (except handle/edit button still works)
    tr.addEventListener('click', () => openModal(r));

    // Drag-reorder
    tr.addEventListener('dragstart', e => { tr.classList.add('dragging'); e.dataTransfer.setData('text/plain', String(r.id)); });
    tr.addEventListener('dragend', () => tr.classList.remove('dragging'));
    tr.addEventListener('dragover', e => { e.preventDefault(); tr.classList.add('drag-over'); });
    tr.addEventListener('dragleave', () => tr.classList.remove('drag-over'));
    tr.addEventListener('drop', e => {
      e.preventDefault();
      tr.classList.remove('drag-over');
      const fromId = parseInt(e.dataTransfer.getData('text/plain'), 10);
      if (fromId === r.id) return;
      const fromIdx = rows.findIndex(x => x.id === fromId);
      const toIdx = rows.findIndex(x => x.id === r.id);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = rows.splice(fromIdx, 1);
      rows.splice(toIdx, 0, moved);
      persist();
      renderTable();
    });

    return tr;
  }

  function renderTable() {
    window.KingV4?.refresh();
    renderQuickEntry();
    const tbody = document.getElementById('rows');
    tbody.innerHTML = '';
    const list = visibleRows();
    list.forEach(r => tbody.appendChild(rowEl(r)));
    document.getElementById('rowCount').textContent = list.length;
    document.getElementById('empty').classList.toggle('hidden', list.length > 0);
    const showUsed = activeCat === 'all' || activeCat === 'used';
    document.querySelectorAll('.used-col').forEach(el => el.classList.toggle('hidden', !showUsed));
  }

  // ===== Edit Modal (no live re-render — typing is uninterrupted) =====
  let editing = null;          // the row we are editing (live ref into `rows`)
  let draftImgs = [];          // working copy of imgs (saved on click of حفظ)
  let draftVariants = [];      // working copy of color variants (saved on click of حفظ)

  // Render the variants list into the modal. Each entry is its own card with clear labels
  // for color, name, price (optional — falls back to main price), original price (for discount),
  // AND its own image gallery (so each color shows its own images on the product page —
  // matching the Dubai Phone style where clicking a color swaps the gallery).
  function renderVariantList() {
    const box = document.getElementById('m_variants');
    if (!box) return;
    box.innerHTML = draftVariants.map((v, i) => {
      const vImgs = Array.isArray(v.imgs) ? v.imgs : [];
      const imgsHtml = vImgs.map((src, j) => `
        <div class="relative w-16 h-16 rounded-lg border border-black/10 overflow-hidden bg-white shrink-0" data-variant-img-cell="${i}-${j}">
          <img src="${escHtml(C.safeImage(src))}" class="w-full h-full object-cover" alt=""/>
          <button type="button" data-vimg-main="${i}-${j}" class="absolute bottom-0 bg-white text-[9px]">رئيسية</button>
          <button type="button" aria-label="حذف صورة اللون" data-vimg-del="${i}-${j}" class="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-[12px] leading-none font-extrabold flex items-center justify-center hover:bg-red-600"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#x"></use></svg></button>
        </div>
      `).join('');
      return `
      <div class="p-3.5 rounded-2xl border border-black/10 bg-cream/40 space-y-2.5" data-variant-card="${i}">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 text-[12px] font-extrabold text-black/55">
            <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gold/20 text-gold-dark num-en">${i+1}</span>
            <span>اللون رقم ${i+1}</span>
          </div>
          <button type="button" data-vd="${i}" class="text-red-500 hover:bg-red-50 rounded-lg w-8 h-8 flex items-center justify-center font-extrabold text-lg" title="حذف اللون"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#x"></use></svg></button>
        </div>

        <p class="text-xs">${C.number(v.stock)===0?'المخزون صفر: سيظهر هذا اللون غير متوفر حتى تزيد الكمية.':'حدد التوفر والسعر وصور هذا اللون بشكل مستقل.'}</p>
        <!-- Color row -->
        <div class="grid grid-cols-[auto_1fr] gap-2 items-center">
          <label class="text-[11px] font-bold text-black/55"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#palette"></use></svg> اللون</label>
          <div class="flex items-center gap-2">
            <input type="color" data-vk="colorHex" data-vi="${i}" value="${C.hex(v.colorHex)}" class="w-11 h-10 shrink-0 cursor-pointer" style="border:1px solid rgba(0,0,0,0.1);border-radius:8px;background:transparent;padding:2px;"/>
            <input type="text" data-vk="color" data-vi="${i}" value="${(v.color||'').replace(/"/g,'&quot;')}" placeholder="اسم اللون مثلاً: أسود / Natural Titanium" class="flex-1 min-w-0 bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px]"/>
          </div>
        </div>

        <!-- Price row -->
        <div class="grid grid-cols-[auto_1fr] gap-2 items-center">
          <label class="text-[11px] font-bold text-black/55"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#banknote"></use></svg> السعر</label>
          <div class="flex items-center gap-2">
            <input type="text" inputmode="numeric" data-vk="price" data-vi="${i}" value="${String(v.price ?? '').replace(/"/g,'&quot;')}" placeholder="مثلاً: 100,000 (لو فاضي يستخدم سعر المنتج الرئيسي)" class="flex-1 min-w-0 num-en bg-white border-2 border-gold/30 focus:border-gold rounded-lg px-3 py-2 text-[14px] font-bold"/>
            <span class="text-[12px] font-bold text-black/40 shrink-0">ج.م</span>
          </div>
        </div>

        <!-- Original price row (optional) -->
        <div class="grid grid-cols-[auto_1fr] gap-2 items-center">
          <label class="text-[11px] font-bold text-black/55"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#tag"></use></svg> قبل الخصم</label>
          <div class="flex items-center gap-2">
            <input type="text" inputmode="numeric" data-vk="originalPrice" data-vi="${i}" value="${String(v.originalPrice ?? '').replace(/"/g,'&quot;')}" placeholder="اختياري — لإظهار شارة خصم" class="flex-1 min-w-0 num-en bg-white border border-black/10 rounded-lg px-3 py-2 text-[13px]"/>
            <span class="text-[12px] font-bold text-black/40 shrink-0">ج.م</span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <label class="text-xs">SKU<input data-vk="sku" data-vi="${i}" value="${escHtml(v.sku)}" class="w-full border rounded p-2"/></label>
          <label class="text-xs">المساحة<input data-vk="storage" data-vi="${i}" value="${escHtml(v.storage)}" class="w-full border rounded p-2"/></label>
          <label class="text-xs">المخزون<input type="number" min="0" step="1" data-vk="stock" data-vi="${i}" value="${escHtml(v.stock ?? '')}" class="w-full border rounded p-2"/></label>
          <label class="text-xs">التوفر<select data-vk="inStock" data-vi="${i}" class="w-full border rounded p-2"><option value="1" ${v.inStock!==false?'selected':''}>متوفر</option><option value="0" ${v.inStock===false?'selected':''}>غير متوفر</option></select></label>
        </div>
        <label class="block text-xs">عند عدم رفع صور<select data-vk="useBaseImages" data-vi="${i}" class="w-full border rounded p-2"><option value="0" ${v.useBaseImages===false?'selected':''}>عرض «الصور قريباً»</option><option value="1" ${v.useBaseImages!==false?'selected':''}>استخدام صور اللون الأساسي</option></select></label>
        <div>
          <label class="text-[11px] font-bold text-black/55 mb-1.5 block"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#image"></use></svg> صور خاصة باللون ده <span class="text-black/35 font-normal">(السلايدر الخاص بهذا اللون)</span></label>
          <div class="flex items-center gap-2 flex-wrap">
            ${imgsHtml}
            <label class="w-16 h-16 rounded-lg border-2 border-dashed border-black/15 hover:border-gold hover:bg-gold/5 flex flex-col items-center justify-center cursor-pointer text-black/40 text-[10px] font-bold transition shrink-0" title="ضيف صور للون ده">
              <svg class="w-5 h-5 mb-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
              <span>صور</span>
              <input type="file" accept="image/*" multiple class="hidden" data-vimg-add="${i}"/>
            </label>
          </div>
        </div>
      </div>
    `;
    }).join('');

    // Wire up text/color inputs (uncontrolled — we read on save, but also keep draftVariants in sync for re-renders)
    box.querySelectorAll('[data-vk]').forEach(el => {
      el.addEventListener('input', () => {
        const i = parseInt(el.dataset.vi, 10);
        const k = el.dataset.vk;
        if (!draftVariants[i]) return;
        draftVariants[i][k] = ['inStock','useBaseImages'].includes(k) ? el.value !== '0' : el.value;
      });
    });
    // Wire up delete-variant buttons
    box.querySelectorAll('[data-vd]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.dataset.vd, 10);
        if(!confirm('إزالة هذا الاختيار من المسودة؟ معرّفات الخيارات الأخرى لن تتغير.'))return;
        draftVariants.splice(i, 1);
        window.KingV4?.markEditorDirty();
        renderVariantList();
      });
    });
    // Wire up per-variant image add
    box.querySelectorAll('[data-vimg-add]').forEach(input => {
      input.addEventListener('change', async () => {
        const i = parseInt(input.dataset.vimgAdd, 10);
        const files = Array.from(input.files || []);
        if (!files.length) return;
        if (!draftVariants[i]) return;
        const target=draftVariants[i];
        uploadsPending++;
        if (!Array.isArray(target.imgs)) target.imgs=[];
        toast(`جاري ضغط ${files.length} صورة…`);
        const urls = [];
        for (const f of files) {
          try { urls.push(await fileToCompressedDataURL(f));toast(`تجهيز الصور ${urls.length}/${files.length}`); } catch(e) {toast('فشل رفع الصورة: '+f.name);}
        }
        uploadsPending--;
        if(!draftVariants.includes(target)) return;
        target.imgs=target.imgs.concat(urls);window.KingV4?.markEditorDirty();
        toast(urls.length ? `تم رفع ${urls.length} من ${files.length} صورة للون` : 'فشل رفع الصور');
        input.value = '';
        renderVariantList();
      });
    });
    box.querySelectorAll('[data-vimg-main]').forEach(b=>b.onclick=()=>{const [vi,ii]=b.dataset.vimgMain.split('-').map(Number);const imgs=draftVariants[vi].imgs;imgs.unshift(imgs.splice(ii,1)[0]);renderVariantList();});
    // Wire up per-variant image delete
    box.querySelectorAll('[data-vimg-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [vi, ji] = btn.dataset.vimgDel.split('-').map(n => parseInt(n, 10));
        if (!draftVariants[vi] || !Array.isArray(draftVariants[vi].imgs)) return;
        draftVariants[vi].imgs.splice(ji, 1);
        renderVariantList();
      });
    });
  }
  document.getElementById('m_variants').addEventListener('input',()=>window.KingV4?.markEditorDirty());
  document.getElementById('m_addVariant')?.addEventListener('click', () => {
    draftVariants.push({ id: crypto.randomUUID(), color: '', colorHex: '#0A0A0A', price: '', originalPrice: '', imgs: [], inStock:false, useBaseImages:false });
    renderVariantList();
  });

  const colorTray=document.getElementById('m_quickColors');
  colorTray.innerHTML=COLOR_PRESETS.map((p,i)=>`<button type="button" data-add-color="${i}" class="quick-color"><span style="background:${p.hex}"></span>${escHtml(p.name)}</button>`).join('');
  colorTray.onclick=ev=>{
    const b=ev.target.closest('[data-add-color]');if(!b)return;
    const color=COLOR_PRESETS[Number(b.dataset.addColor)];
    if(draftVariants.some(v=>v.color===color.name) || document.getElementById('m_color').value===color.name){toast('اللون موجود بالفعل');return;}
    draftVariants.push({id:crypto.randomUUID(),color:color.name,colorHex:color.hex,price:'',originalPrice:'',imgs:[],inStock:false,useBaseImages:false});
    renderVariantList();toast('أُضيف اللون غير متوفر — حدّد السعر والتوفر وارفع صوره');
  };

  function openModal(r) {
    if(publishing) return;
    if(collectionDrafts.size){toast('احفظ تعديلات المجموعات أولاً');return;}
    editing = r;
    draftImgs = (r.imgs || []).slice();
    document.getElementById('modalTitle').textContent = r.name ? 'تحرير: ' + r.name : 'منتج جديد';
    document.getElementById('m_cat').value = r.cat || 'new';
    document.getElementById('m_name').value = r.name || '';
    document.getElementById('m_sku').value=r.sku || '';
    document.getElementById('m_dealerNote').value=r.dealerNote || '';
    document.getElementById('m_stock').value=r.stock ?? '';
    document.getElementById('m_status').value=r.status || 'published';
    document.getElementById('m_collections').innerHTML='<strong>المجموعات</strong>'+collections.map(c=>`<label class="block text-sm"><input type="checkbox" data-collection-id="${escHtml(c.id)}" ${(c.productIds || []).map(String).includes(String(r.id))?'checked':''}/> ${escHtml(c.title)}</label>`).join('');

    document.getElementById('m_storage').value = r.storage || '';
    document.getElementById('m_color').value = r.color || '';
    document.getElementById('m_colorHex').value = r.colorHex || '#0A0A0A';
    document.getElementById('m_brand').value = r.brand || '';
    document.getElementById('m_price').value = r.price || '';
    document.getElementById('m_originalPrice').value = r.originalPrice || '';
    draftVariants = Array.isArray(r.variants) ? JSON.parse(JSON.stringify(r.variants)).map((v,i)=>({...v,id:v.id||`variant-${i}`})) : [];
    renderVariantList();
    document.getElementById('m_description').value = r.description || '';
    document.getElementById('m_battery').value = r.battery || '';
    document.getElementById('m_condition').value = r.condition || '';
    document.getElementById('m_featured').checked = !!r.featured;
    // inStock defaults to true for legacy products that don't have the field set yet.
    syncStockToggle(r.inStock === false ? '0' : '1');
    renderSwatches();
    syncCatBadge();
    syncUsedFields();
    renderImgGrid();
    window.KingV4?.editorOpened();
    modalReturnFocus=document.activeElement;
    document.getElementById('editModal').classList.add('show');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {if(!document.getElementById('editModal').contains(document.activeElement))document.getElementById('m_name').focus();}, 50);
  }

  function closeModal() {
    if(window.KingV4?.isEditorDirty()&&!confirm('تجاهل التغييرات غير المحفوظة في المحرر؟'))return;
    document.getElementById('editModal').classList.remove('show');
    document.body.style.overflow = '';
    window.KingV4?.editorClosed();
    editing = null;
    draftImgs = [];
    if(modalReturnFocus?.isConnected)modalReturnFocus.focus();
    else document.getElementById('addRow').focus();
  }

  function syncCatBadge() {
    const c = document.getElementById('m_cat').value;
    const badge = document.getElementById('modalCatBadge');
    badge.className = 'cat-pill cat-' + c;
    badge.textContent = ({ new:'جديد', used:'مستعمل', acc:'إكسسوار' })[c];
  }
  function syncUsedFields() {
    const isUsed = document.getElementById('m_cat').value === 'used';
    document.getElementById('m_used_wrap').style.display = isUsed ? '' : 'none';
  }

  function renderImgGrid() {
    const grid = document.getElementById('m_imgs');
    document.getElementById('m_imgCount').textContent = draftImgs.length;
    const addLabel = draftImgs.length === 0
      ? `
      <label class="img-add" title="إضافة صور" style="grid-column: 1 / -1; min-height: 140px; border-style: dashed; border-width: 2.5px;">
        <svg class="w-9 h-9 mb-1" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4-4a3 3 0 014.24 0L16 16m-2-2l1.5-1.5a3 3 0 014.24 0L21 14M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
        <span class="font-extrabold text-[14px]">اضغط هنا لرفع الصور</span>
        <span class="text-[11px] text-black/45 mt-1">JPG / PNG · أكتر من صورة في نفس الوقت</span>
        <input type="file" accept="image/*" multiple class="hidden" id="imgAddInput"/>
      </label>
    `
      : `
      <label class="img-add" title="إضافة صور">
        <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
        <span>أضف صور</span>
        <input type="file" accept="image/*" multiple class="hidden" id="imgAddInput"/>
      </label>
    `;
    grid.innerHTML = draftImgs.map((src, i) => `
      <div class="img-cell" draggable="true" data-i="${i}">
        <img src="${escHtml(C.safeImage(src))}" alt=""/>
        ${i === 0 ? '<span class="first">رئيسية</span>' : `<button type="button" class="first" data-main="${i}">اجعلها الرئيسية</button>`}
        <button type="button" class="x" data-del="${i}" aria-label="حذف الصورة" title="حذف"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#x"></use></svg></button>
      </div>
    `).join('') + addLabel;
    grid.querySelectorAll('[data-main]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();draftImgs.unshift(draftImgs.splice(Number(b.dataset.main),1)[0]);renderImgGrid();});
    grid.querySelectorAll('[data-del]').forEach(el => {
      el.addEventListener('click', e => {
        e.stopPropagation();
        draftImgs.splice(parseInt(el.dataset.del,10), 1);
        renderImgGrid();
      });
    });
    grid.querySelectorAll('.img-cell').forEach(cell => {
      cell.addEventListener('dragstart', e => { cell.classList.add('dragging'); e.dataTransfer.setData('text/plain', cell.dataset.i); });
      cell.addEventListener('dragend', () => cell.classList.remove('dragging'));
      cell.addEventListener('dragover', e => { e.preventDefault(); cell.classList.add('drag-over'); });
      cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
      cell.addEventListener('drop', e => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        const from = parseInt(e.dataTransfer.getData('text/plain'),10);
        const to = parseInt(cell.dataset.i,10);
        if (from === to) return;
        const [m] = draftImgs.splice(from, 1);
        draftImgs.splice(to, 0, m);window.KingV4?.markEditorDirty();
        renderImgGrid();
      });
    });
    const addInput = grid.querySelector('#imgAddInput');
    if (addInput) {
      addInput.addEventListener('change', async () => {
        const files = Array.from(addInput.files || []);
        if (!files.length) return;
        uploadsPending++;
        const imageOwner=editing;
        // Visual feedback while compression runs (large originals take 1-2s on a slow CPU).
        toast(`جاري ضغط ${files.length} صورة…`);
        try {
          const urls = [];
          for (let i = 0; i < files.length; i++) {
            try {
              const u = await fileToCompressedDataURL(files[i]);
              urls.push(u);
            } catch (err) {
              console.error('image compress failed for file', files[i].name, err);
            }
          }
          if (urls.length === 0) {
            toast('فشل قراءة الصور — تأكد إنها JPG أو PNG');
          } else {
            if(editing!==imageOwner) return;
            draftImgs = draftImgs.concat(urls);window.KingV4?.markEditorDirty();
            renderImgGrid();
            const skipped = files.length - urls.length;
            toast(skipped > 0
              ? `${urls.length} صورة (${skipped} فشلت)`
              : `تم رفع ${urls.length} صورة`);
          }
        } catch (e) {
          console.error(e);
          toast('فشل رفع الصور');
        } finally {uploadsPending--;}
        addInput.value = '';
      });
    }
  }

  // ===== Color picker =====
  function renderSwatches() {
    const grid = document.getElementById('m_swatchGrid');
    const currentName = (document.getElementById('m_color').value || '').toLowerCase();
    const currentHex = (document.getElementById('m_colorHex').value || '').toLowerCase();
    grid.innerHTML = COLOR_PRESETS.map(p => {
      const isActive = p.name.toLowerCase() === currentName || p.hex.toLowerCase() === currentHex;
      return `
        <button type="button" aria-pressed="${isActive}" class="swatch ${isActive ? 'active' : ''}" data-name="${p.name}" data-hex="${p.hex}">
          <span class="swatch-dot" style="background:${p.hex}"></span>
          <span class="swatch-name">${p.name}</span>
        </button>
      `;
    }).join('');
    grid.querySelectorAll('.swatch').forEach(el => {
      el.addEventListener('click', () => {
        document.getElementById('m_color').value = el.dataset.name;
        document.getElementById('m_colorHex').value = el.dataset.hex;
        renderSwatches();
      });
    });
  }
  // Re-highlight swatches when user types a name or picks a hex manually
  document.getElementById('m_color').addEventListener('input', renderSwatches);
  document.getElementById('m_colorHex').addEventListener('input', renderSwatches);

  // Stock status toggle — pure visual toggle, real value goes into hidden #m_inStock
  function syncStockToggle(val) {
    const v = (val == null || val === '' || val === 1 || val === '1' || val === true) ? '1' : '0';
    document.getElementById('m_inStock').value = v;
    document.querySelectorAll('#m_stockToggle .stock-opt').forEach(el => {
      el.classList.toggle('active', el.dataset.stock === v);el.setAttribute('aria-pressed',String(el.dataset.stock===v));
    });
  }
  document.querySelectorAll('#m_stockToggle .stock-opt').forEach(el => {
    el.setAttribute('role','button');el.tabIndex=0;el.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();el.click();}});
    el.addEventListener('click', () => syncStockToggle(el.dataset.stock));
  });

  // Modal events
  document.getElementById('m_cat').addEventListener('change', () => { syncCatBadge(); syncUsedFields(); });
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('editModal').addEventListener('click', e => {
    if (e.target.id === 'editModal') closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('editModal').classList.contains('show')) closeModal();
  });

  document.getElementById('modalSave').addEventListener('click', () => {
    if(!editing || publishing) return;
    if(uploadsPending) {toast('انتظر اكتمال رفع الصور');return;}
    const value=id=>document.getElementById('m_'+id).value.trim();
    const candidate={...editing};
    for(const key of ['cat','name','storage','color','colorHex','brand','price','originalPrice','description','battery','condition','sku','stock','status','dealerNote']) candidate[key]=value(key);
    // The established editor uses current price + before-discount price.
    delete candidate.salePrice;
    candidate.variants=draftVariants.map(v=>({...v,id:v.id || crypto.randomUUID(),imgs:(v.imgs || []).slice()}));
    candidate.featured=document.getElementById('m_featured').checked;
    candidate.inStock=document.getElementById('m_inStock').value!=='0';
    candidate.imgs=draftImgs.slice();candidate.img=candidate.imgs[0] || '';
    const errors=C.validate([candidate],[]);
    if(errors.length) {alert(errors.join('\n'));return;}
    const before=clone(snapshot());
    const index=rows.indexOf(editing);if(index<0) rows.unshift(candidate);else rows[index]=candidate;
    const assigned=new Set([...document.querySelectorAll('[data-collection-id]:checked')].map(el=>el.dataset.collectionId));
    collections.forEach(c=>{c.productIds=c.productIds || [];if(!assigned.has(c.id))c.productIds=c.productIds.filter(id=>String(id)!==String(candidate.id));else if(!c.productIds.some(id=>String(id)===String(candidate.id)))c.productIds.push(candidate.id);});
    if(!persist()) {rows=before.products;collections=before.collections;editing=rows.find(p=>String(p.id)===String(candidate.id)) || editing;return;}
    window.KingV4?.editorClosed();
    renderTable();renderCollections();closeModal();toast('تم حفظ المسودة — انشر لتحديث الموقع');
  });

  document.getElementById('modalDelete').addEventListener('click', () => {
    if(!editing || publishing) return;
    if(!confirm('حذف المنتج من المسودة؟')) return;
    const before=clone(snapshot()),id=editing.id;
    rows=rows.filter(p=>p.id!==id);
    collections.forEach(c=>{c.productIds=(c.productIds || []).filter(pid=>String(pid)!==String(id));});
    if(!persist()){rows=before.products;collections=before.collections;editing=rows.find(p=>p.id===id);return;}
    window.KingV4?.editorClosed();renderTable();renderCollections();closeModal();toast('تم الحذف من المسودة');
  });

  // ===== Toolbar / global actions =====
  document.getElementById('addRow').addEventListener('click', () => {
    const cat = activeCat === 'all' ? 'new' : activeCat;
    const r = { id: nextId++, cat, name: '', storage: '', color: '', colorHex: '', brand: '', price: '', originalPrice: '', description: '', img: '', imgs: [], featured: false, variants: [], inStock: false };
    openModal({...r,status:"draft"});
  });

  document.getElementById('catTabs').addEventListener('click', e => {
    const btn = e.target.closest('.cat-tab'); if (!btn) return;
    document.querySelectorAll('.cat-tab').forEach(b => { b.classList.remove('active','bg-ink','text-gold'); b.classList.add('text-black/65'); });
    btn.classList.add('active','bg-ink','text-gold'); btn.classList.remove('text-black/65');
    activeCat = btn.dataset.c;
    renderTable();
  });
  document.querySelector('.cat-tab.active').classList.add('bg-ink','text-gold');

  document.getElementById('sortPick').addEventListener('change', e => { activeSort = e.target.value; renderTable(); });
  document.getElementById('searchBox').addEventListener('input', e => {searchQ=e.target.value.trim().toLowerCase();renderTable();});

  // ===== Build products.js content =====
  function buildProductsJs() {
    return '// El King Store — shared product catalog\nwindow.ELKING_PRODUCTS = '+JSON.stringify(rows,null,2)+';\nwindow.ELKING_COLLECTIONS = '+JSON.stringify(collections,null,2)+';\nwindow.ELKING_BRAND = '+JSON.stringify(window.ELKING_BRAND || {whatsapp:'201017955559',phones:['01017955559']})+';\n';
  }

  document.getElementById('exportBtn').addEventListener('click', () => {
    const out = buildProductsJs();
    const blob = new Blob([out], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'products.js';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    toast('تم التنزيل');
  });

  // ===== Direct publish to GitHub =====
  const SETTINGS_KEY = 'elking_publish_settings';
  function getSettings() {
    try { const saved=JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};return {...saved,token:sessionStorage.getItem(SETTINGS_KEY+'_token') || saved.token || ''}; } catch(e) { return {}; }
  }
  function saveSettings(s) {
    sessionStorage.setItem(SETTINGS_KEY+'_token',s.token);
    localStorage.setItem(SETTINGS_KEY,JSON.stringify({repo:s.repo,branch:s.branch}));
  }

  // UTF-8 safe base64 encode (for Arabic content)
  function utf8ToBase64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  // ----- Image-as-files: keep products.js tiny by uploading images as separate files -----
  // Why: storing base64 images inline in products.js bloats the file (~30 KB per image),
  // making every publish slow and every site visitor download huge JS just to see thumbnails.
  // Strategy: on publish, any image still in `data:image/...` form gets PUT to
  // /images/products/<filename> as its own file, and the row's img URL becomes the path.
  function isDataURL(s) {
    return typeof s === 'string' && s.startsWith('data:image/');
  }

  // Stable filename based on content fingerprint — same image content gives the same filename,
  // so re-publishing without changes is a no-op upload-wise.
  async function imageFilenameFor(dataUrl, productId, slot) {
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(dataUrl));
    const tag=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    const m = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+)/);
    let ext = (m ? m[1] : 'jpg').toLowerCase();
    if (ext === 'jpeg') ext = 'jpg';
    if (ext === 'svg+xml') ext = 'svg';
    if (!/^[a-z0-9]+$/.test(ext)) ext = 'jpg';
    return `p${productId || 0}_${slot}_${tag}.${ext}`;
  }

  // PUT a single image file. Returns the relative path (e.g. "images/products/p215_0_xxx.jpg").
  // Uses GET-then-PUT so we update an existing file gracefully (idempotent re-publishes).
  async function ghUploadImage(s, dataUrl, filename) {
    const path = `images/products/${filename}`;
    const url = `https://api.github.com/repos/${s.repo}/contents/${encodeURI(path)}`;
    const base64Content = dataUrl.split(',')[1] || '';
    if (!base64Content) throw new Error('صورة فاضية: ' + filename);

    let sha=null;
    const check=await fetch(`${url}?ref=${encodeURIComponent(s.branch)}&t=${Date.now()}`,{headers:{Authorization:'Bearer '+s.token,Accept:'application/vnd.github+json'},cache:'no-store'});
    if(check.ok) return path; // Full SHA-256 name identifies identical image content.
    if(check.status!==404) throw new Error('فشل التحقق من الصورة: '+check.status);

    const body = {
      message: `صورة منتج: ${filename}`,
      content: base64Content,
      branch: s.branch,
    };
    if (sha) body.sha = sha;

    const r = await fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': 'Bearer ' + s.token,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`فشل رفع ${filename}: ${r.status}`);
    return path;
  }

  // Walk all rows + variants, count base64 images that need uploading.
  function countInlineImages() {
    let n = 0;
    rows.forEach(r => {
      (r.imgs || []).forEach(s => { if (isDataURL(s)) n++; });
      (r.variants || []).forEach(v => { (v.imgs || []).forEach(s => { if (isDataURL(s)) n++; }); });
    });
    return n;
  }

  // Upload every inline base64 image to GitHub as its own file, replacing the data URL
  // in-place with the new path. `onProgress(done, total)` is called after each upload
  // so the publish button can show "بنرفع 3/12 صورة".
  async function uploadInlineImages(s, onProgress) {
    const total = countInlineImages();
    if (total === 0) return 0;
    let done = 0;
    for (const r of rows) {
      if (Array.isArray(r.imgs)) {
        for (let i = 0; i < r.imgs.length; i++) {
          if (isDataURL(r.imgs[i])) {
            const fname = await imageFilenameFor(r.imgs[i], r.id, i);
            const path = await ghUploadImage(s, r.imgs[i], fname);
            r.imgs[i] = path;
            done++;
            if (onProgress) onProgress(done, total);
          }
        }
        if (r.imgs.length) r.img = r.imgs[0];
      }
      if (Array.isArray(r.variants)) {
        for (let vi = 0; vi < r.variants.length; vi++) {
          const v = r.variants[vi];
          if (!Array.isArray(v.imgs)) continue;
          for (let i = 0; i < v.imgs.length; i++) {
            if (isDataURL(v.imgs[i])) {
              const fname = await imageFilenameFor(v.imgs[i], r.id, `v${vi}_${i}`);
              const path = await ghUploadImage(s, v.imgs[i], fname);
              v.imgs[i] = path;
              done++;
              if (onProgress) onProgress(done, total);
            }
          }
        }
      }
    }
    return total;
  }

  async function remoteCatalog(s) {
    const url=`https://api.github.com/repos/${s.repo}/contents/products.js?ref=${encodeURIComponent(s.branch)}&t=${Date.now()}`;
    const response=await fetch(url,{headers:{Authorization:'Bearer '+s.token,Accept:'application/vnd.github+json'},cache:'no-store'});
    if(!response.ok) throw new Error('فشل قراءة الكتالوج من GitHub: '+response.status);
    const file=await response.json();
    if(!file.content) throw new Error('تعذّر قراءة الكتالوج. نزّل نسخة احتياطية وراجع حجم الملف.');
    const bytes=Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0));
    return {sha:file.sha,catalog:C.parseCatalog(new TextDecoder().decode(bytes))};
  }
  async function publishNow() {
    if(publishing) return;
    if(uploadsPending) {toast('انتظر اكتمال رفع الصور');return;}
    if(editing){toast('احفظ محرر المنتج أو أغلقه قبل النشر');return;}
    if(collectionDrafts.size || quickEdits.size){alert('احفظ تعديلات المجموعات والتعبئة السريعة في المسودة قبل النشر.');return;}
    const s=getSettings();
    if(!s.token || !s.repo) {openSettings();return;}
    const errors=C.validate(rows,collections);
    if(errors.length) {alert('راجع البيانات قبل النشر:\n'+errors.join('\n'));return;}
    if(!baseCatalog) {alert('المسودة القديمة محفوظة. نزّلها أولاً ثم حمّل النسخة المنشورة وأعد تطبيق تعديلاتك لتجنب الكتابة فوق عمل أحدث.');return;}
    if(!persist()) return;
    publishing=true;window.KingV4?.publication('publishing');
    const controls=[...document.querySelectorAll('button,input,select,textarea')].map(el=>[el,el.disabled]);
    controls.forEach(([el])=>el.disabled=true);
    const button=document.getElementById('publishBtn'), old=button.innerHTML;
    const before=clone(snapshot());
    try {
      button.textContent='جاري التحقق…';
      const remote=await remoteCatalog(s);
      if(!same(remote.catalog,baseCatalog)) throw new Error('الكتالوج تغير على GitHub. لم يتم النشر. نزّل مسودتك ثم حمّل النسخة الجديدة وراجع الاختلافات.');
      if(!confirm(`نشر ${rows.length} منتج و${collections.length} مجموعة إلى ${s.repo} / ${s.branch}؟`)) return;
      await uploadInlineImages(s,(done,total)=>{button.textContent=`رفع الصور ${done}/${total}`;});
      for(const c of collections) if(isDataURL(c.image)) c.image=await ghUploadImage(s,c.image,await imageFilenameFor(c.image,c.id,'collection'));
      const content=buildProductsJs();
      const response=await fetch(`https://api.github.com/repos/${s.repo}/contents/products.js`,{method:'PUT',headers:{Authorization:'Bearer '+s.token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({message:'تحديث كتالوج الكينج ستور',content:utf8ToBase64(content),sha:remote.sha,branch:s.branch})});
      if(!response.ok) throw new Error(response.status===409?'حدث تعديل متزامن. لم نكتب فوقه.':'فشل نشر الكتالوج: '+response.status);
      const verified=await remoteCatalog(s);
      if(!same(verified.catalog,snapshot())) throw new Error('أُرسل النشر لكن تعذّر التحقق من محتواه. احتفظ بالمسودة وراجع GitHub.');
      baseCatalog=clone(snapshot());publishing=false;persist(false);window.KingV4?.publication('published');
      renderTable();renderCollections();toast('تم التحقق من الحفظ في GitHub. ظهور التحديث ينتظر اكتمال نشر الموقع.');
    } catch(error) {
      // Keep inline images usable when an upload or the final commit fails.
      rows=before.products;collections=before.collections;
      window.KingV4?.publication('failed',error.message);alert(error.message);
    } finally {
      publishing=false;controls.forEach(([el,disabled])=>el.disabled=disabled);button.innerHTML=old;
    }
  }
  document.getElementById('publishBtn').addEventListener('click',publishNow);

  // ===== Reload from live site =====
  document.getElementById('reloadBtn').addEventListener('click', async () => {
    if (!confirm('تحميل آخر نسخة من الموقع لايف؟ كل التعديلات اللي معملتش "نشر" هتنمسح.')) return;
    const btn = document.getElementById('reloadBtn');
    const orig = btn.innerHTML;
    btn.innerHTML = 'جارٍ التحميل…';
    try {
      const fresh=await fetchServerCatalog();
      baseCatalog=clone(fresh);rows=fresh.products.map(normalize);collections=fresh.collections;
      nextId=rows.reduce((max,r)=>Math.max(max,Number(r.id)||0),0)+1;
      if(!persist(false)) return;collectionDrafts.clear();quickEdits.clear();renderCollections();
      renderTable();
      toast(`اتحمّل ${rows.length} منتج من الموقع`);
    } catch (e) {
      alert('فشل التحميل: ' + e.message);
    } finally {
      btn.innerHTML = orig;
    }
  });

  // Warning if running from file:// (local file) — danger zone
  if (location.protocol === 'file:') {
    setTimeout(() => {
      const w = document.getElementById('saveStatus');
      if (w) w.innerHTML = '<span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span><span class="text-red-700 font-bold">أنت بتفتح الملف من جهازك — يفضّل تستخدم elking-store.com/admin.html عشان البيانات تتحفظ صح</span>';
    }, 100);
  }

  // ===== Settings modal =====
  function openSettings() {
    const s = getSettings();
    document.getElementById('s_repo').value = s.repo || 'elkingstores26-cloud/elking-store';
    document.getElementById('s_branch').value = s.branch || 'main';
    document.getElementById('s_token').value = s.token || '';
    document.getElementById('s_status').classList.add('hidden');
    window.KingV4?.editorOpened();
    modalReturnFocus=document.activeElement;
    document.getElementById('settingsModal').classList.add('show');
    document.getElementById('s_repo').focus();
    document.body.style.overflow = 'hidden';
  }
  function closeSettings() {
    document.getElementById('settingsModal').classList.remove('show');
    modalReturnFocus?.focus();
    document.body.style.overflow = '';
  }
  function showStatus(ok, msg) {
    const el = document.getElementById('s_status');
    el.className = 'text-[13px] font-bold p-3 rounded-xl ' + (ok ? 'bg-wagreen/15 text-[#1a8a4a] border border-wagreen/30' : 'bg-red-50 text-red-700 border border-red-200');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  document.getElementById('settingsClose').addEventListener('click', closeSettings);
  document.getElementById('s_cancel').addEventListener('click', closeSettings);
  document.getElementById('settingsModal').addEventListener('click', e => { if (e.target.id === 'settingsModal') closeSettings(); });

  document.getElementById('s_save').addEventListener('click', () => {
    const s = {
      repo: document.getElementById('s_repo').value.trim(),
      branch: document.getElementById('s_branch').value.trim() || 'main',
      token: document.getElementById('s_token').value.trim(),
    };
    if (!s.repo || !s.token) { showStatus(false, 'املا الـ Repo والـ Token'); return; }
    if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s.repo)){showStatus(false,'اسم المستودع غير صالح');return;}
    try {saveSettings(s);} catch(error){showStatus(false,'تعذّر حفظ الإعدادات: '+error.message);return;}
    showStatus(true, 'تم حفظ الإعدادات. ستُتحقق صلاحية الكتابة عند النشر.');
    setTimeout(closeSettings, 1200);
  });

  document.getElementById('s_test').addEventListener('click', async () => {
    const s = {
      repo: document.getElementById('s_repo').value.trim(),
      branch: document.getElementById('s_branch').value.trim() || 'main',
      token: document.getElementById('s_token').value.trim(),
    };
    if (!s.repo || !s.token) { showStatus(false, 'املا الـ Repo والـ Token الأول'); return; }
    showStatus(true, 'جارٍ التحقق…');
    try {
      const url = `https://api.github.com/repos/${s.repo}`;
      const r = await fetch(url, { headers: { 'Authorization': 'Bearer ' + s.token, 'Accept': 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(r.status + ' ' + r.statusText);
      const j = await r.json();
      if(j.permissions?.push===false)showStatus(false, 'الاتصال يعمل للقراءة فقط. يلزم إذن كتابة على المستودع و Contents: Read and write للنشر.');
      else showStatus(true, `تم التحقق من القراءة — ${j.full_name}. لا يُثبت هذا الاختبار صلاحية النشر.`);
    } catch (e) {
      showStatus(false, 'فشل: ' + e.message);
    }
  });

  const quickEdits=new Map();
  function renderQuickEntry() {
    const host=document.getElementById('quickRows');if(!host)return;
    const category=document.getElementById('quickCategory').value;
    const q=document.getElementById('quickSearch').value.trim().toLowerCase();
    host.innerHTML=rows.filter(p=>(category==='all'||p.cat===category)&&String(p.name+' '+p.id).toLowerCase().includes(q)).flatMap(p=>[p,...(p.variants||[])].map((v,i)=>`<tr data-quick-id="${escHtml(p.id)}" data-quick-index="${i-1}" data-quick-variant="${i?escHtml(v.id||''):''}"><td><button type="button" data-quick-edit>${escHtml(p.name||'بدون اسم')}</button><small>${escHtml(v.color||'الأساسي')} · ${escHtml(v.storage||p.storage||'')} ${p.status==='draft'?'· مسودة':''}</small></td><td><input aria-label="السعر الحالي" data-quick-field="price" inputmode="decimal" value="${escHtml(v.price??'')}" placeholder="${i?'سعر الأساسي':'بالاستعلام'}"/></td><td><input aria-label="قبل الخصم" data-quick-field="originalPrice" inputmode="decimal" value="${escHtml(v.originalPrice??'')}"/></td><td><select aria-label="التوفر" data-quick-field="inStock"><option value="1" ${C.resolve(p,i?v:null).inStock!==false?'selected':''}>متوفر</option><option value="0" ${C.resolve(p,i?v:null).inStock===false?'selected':''}>غير متوفر</option></select><small>${C.available(C.resolve(p,i?v:null))?'ظاهر كمتوفر':'ظاهر غير متوفر (راجع الكمية)'}</small></td><td><input aria-label="المخزون" data-quick-field="stock" inputmode="numeric" value="${escHtml(v.stock??'')}" placeholder="اختياري"/></td><td>${i?'':`<input aria-label="الحالة" data-quick-field="condition" value="${escHtml(p.condition||'')}">`}</td><td>${i?'':`<select aria-label="الظهور" data-quick-field="status">${[['published','جاهز للنشر'],['draft','مسودة'],['archived','مؤرشف']].map(([value,label])=>`<option value="${value}" ${(p.status||'published')===value?'selected':''}>${label}</option>`).join('')}</select>`}</td><td>${i?'':`<select aria-label="إضافة إلى مجموعة" data-quick-field="collection"><option value="">بدون تغيير</option>${collections.map(c=>`<option value="${escHtml(c.id)}">${escHtml(c.title)}</option>`).join('')}</select><small>${collections.filter(c=>(c.productIds||[]).map(String).includes(String(p.id))).map(c=>escHtml(c.title)).join(' · ')}</small>`}</td></tr>`)).join('');
    host.querySelectorAll('[data-quick-field]').forEach(input=>{
      const tr=input.closest('tr'),key=JSON.stringify([tr.dataset.quickId,tr.dataset.quickIndex,input.dataset.quickField,tr.dataset.quickVariant]);
      if(quickEdits.has(key))input.value=quickEdits.get(key);
      input.oninput=()=>{quickEdits.set(key,input.value);document.getElementById('saveStatus').textContent='تغييرات التعبئة غير محفوظة';window.KingV4?.refresh();};
    });
    host.querySelectorAll('[data-quick-edit]').forEach(b=>b.onclick=()=>openModal(rows.find(p=>String(p.id)===b.closest('tr').dataset.quickId)));
  }
  document.getElementById('quickCategory').onchange=renderQuickEntry;
  document.getElementById('quickSearch').oninput=renderQuickEntry;
  document.getElementById('quickSave').onclick=()=>{
    if(publishing)return;
    const next=clone(rows),nextCollections=clone(collections), changed=new Set();
    for(const [key,raw] of quickEdits){
      const [id,index,field,variantId]=JSON.parse(key),p=next.find(p=>String(p.id)===id),i=Number(index);
      const v=p&&(i<0?p:variantId?p.variants?.find(v=>v.id===variantId):p.variants?.[i]);
      if(!v){alert('تم تغيير منتج أثناء التعبئة. راجع المدخلات قبل الحفظ.');return;}
      if(field==='collection'){if(raw){const collection=nextCollections.find(c=>c.id===raw);if(!collection){alert('المجموعة لم تعد موجودة');return;}collection.productIds=collection.productIds||[];if(!collection.productIds.map(String).includes(String(p.id)))collection.productIds.push(p.id);}continue;}
      v[field]=field==='inStock'?raw==='1':raw.trim();changed.add(p);
      if(field==='price'||field==='originalPrice')delete v.salePrice;
    }
    const errors=C.validate([...changed],[]);if(errors.length){alert(errors.join('\n'));return;}
    const previous=rows,previousCollections=collections;rows=next;collections=nextCollections;if(!persist()){rows=previous;collections=previousCollections;return;}
    quickEdits.clear();renderTable();toast('تم حفظ الأسعار والتوفر في المسودة — انشر لتحديث الموقع');
  };

  function renderCollections() {
    const host=document.getElementById('collectionEditors');
    host.innerHTML=collections.map(c=>collectionDrafts.get(c.id) || c).map(c=>`<details ${collectionDrafts.has(c.id)?'open':''} class="collection-editor" data-cid="${escHtml(c.id)}"><summary class="font-bold">${escHtml(c.title)} ${c.active===false?'(غير نشطة)':c.visible===false?'(مخفية)':'(ظاهرة)'} · ${(c.productIds || []).length} منتج</summary>
      <div class="editor-fields grid grid-cols-2 gap-3">
        <label>اسم المجموعة<input data-cfield="title" value="${escHtml(c.title)}"/></label>
        <label>الرابط (حروف إنجليزية)<input data-cfield="slug" dir="ltr" value="${escHtml(c.slug)}"/></label>
      </div>
      <label><input type="checkbox" data-cfield="active" ${c.active!==false?'checked':''}/> نشطة (مطلوب لظهورها في الموقع)</label>
      <label><input type="checkbox" data-cfield="visible" ${c.visible!==false?'checked':''}/> ظاهرة في الموقع</label>
      <label><input type="checkbox" data-cfield="featured" ${c.featured?'checked':''}/> مميزة في الرئيسية</label>
      ${c.image?`<img src="${escHtml(C.safeImage(c.image))}" alt="" width="120"/>`:''}
      <label>صورة المجموعة<input data-cimage type="file" accept="image/png,image/jpeg,image/webp"/></label>
      <button data-remove-image type="button">إزالة الصورة</button>
      <label>بحث المنتجات<input data-csearch type="search" placeholder="اسم المنتج أو كوده"/></label>
      <div class="collection-products">${rows.map(p=>`<label data-product-label="${escHtml((p.name+' '+p.id).toLowerCase())}"><input type="checkbox" data-cproduct="${escHtml(p.id)}" ${(c.productIds || []).map(String).includes(String(p.id))?'checked':''}/> ${escHtml(p.name || 'مسودة بدون اسم')} (${escHtml(p.id)})</label>`).join('')}</div>
      <p class="text-sm mt-3">ترتيب المنتجات المحددة</p><ol class="collection-order">${(c.productIds || []).map(id=>{const p=rows.find(p=>String(p.id)===String(id));return `<li class="my-2">${escHtml(p?.name || id)} <button type="button" data-up="${escHtml(id)}" aria-label="تحريك المنتج لأعلى"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up"></use></svg></button> <button type="button" data-down="${escHtml(id)}" aria-label="تحريك المنتج لأسفل"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-down"></use></svg></button></li>`;}).join('')}</ol>
      <button data-save-collection type="button">حفظ المجموعة${collectionDrafts.has(c.id)?' · تغييرات غير محفوظة':''}</button>
      <a href="collections.html?slug=${encodeURIComponent(c.slug)}" class="text-sm">عرض المنشور <svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-left"></use></svg></a>
    </details>`).join('');
    host.querySelectorAll('[data-cid]').forEach(box=>{
      const original=collections.find(c=>c.id===box.dataset.cid);
      const draft=clone(collectionDrafts.get(original.id) || original);
      const remember=()=>{collectionDrafts.set(draft.id,draft);box.querySelector('[data-save-collection]').textContent='حفظ المجموعة · تغييرات غير محفوظة';};
      const order=box.querySelector('.collection-order');
      function renderOrder(){
        order.innerHTML=(draft.productIds || []).map(id=>`<li class="my-2">${escHtml(rows.find(p=>String(p.id)===String(id))?.name || id)} <button type="button" data-up="${escHtml(id)}" aria-label="تحريك المنتج لأعلى"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-up"></use></svg></button> <button type="button" data-down="${escHtml(id)}" aria-label="تحريك المنتج لأسفل"><svg class="king-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="/icons.svg#arrow-down"></use></svg></button></li>`).join('');
      }
      box.querySelectorAll('[data-cfield]').forEach(input=>input.oninput=()=>{draft[input.dataset.cfield]=input.type==='checkbox'?input.checked:input.value.trim();remember();});
      box.querySelector('[data-csearch]').oninput=ev=>box.querySelectorAll('[data-product-label]').forEach(label=>label.hidden=!label.dataset.productLabel.includes(ev.target.value.toLowerCase()));
      box.querySelectorAll('[data-cproduct]').forEach(input=>input.onchange=()=>{
        const id=rows.find(p=>String(p.id)===input.dataset.cproduct).id;
        draft.productIds=(draft.productIds || []).filter(x=>String(x)!==String(id));
        if(input.checked)draft.productIds.push(id);remember();renderOrder();
      });
      order.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const id=b.dataset.up || b.dataset.down;const from=draft.productIds.findIndex(x=>String(x)===id);const to=from+(b.dataset.up?-1:1);if(to>=0 && to<draft.productIds.length){[draft.productIds[from],draft.productIds[to]]=[draft.productIds[to],draft.productIds[from]];remember();renderOrder();}};
      box.querySelector('[data-cimage]').onchange=async ev=>{
        const file=ev.target.files[0];if(!file)return;uploadsPending++;
        try {draft.image=await fileToCompressedDataURL(file);remember();toast('تم تجهيز صورة المجموعة — احفظ المجموعة');}catch(error){toast('فشل رفع صورة المجموعة');}finally{uploadsPending--;}
      };
      box.querySelector('[data-remove-image]').onclick=()=>{draft.image='';remember();toast('تمت إزالة الصورة من المسودة — احفظ المجموعة');};
      box.querySelector('[data-save-collection]').onclick=()=>{
        if(publishing || uploadsPending){toast('انتظر اكتمال العملية');return;}
        const next=collections.map(c=>c.id===draft.id?draft:c);
        const errors=C.validate([],next.map(c=>({...c,productIds:[]})));
        if(errors.length){alert(errors.join('\n'));return;}
        const previous=collections;collections=next;
        if(!persist()){collections=previous;return;}
        collectionDrafts.delete(draft.id);
        renderCollections();toast('تم حفظ المجموعة — انشر لتحديث الموقع');
      };
    });
  }
  document.getElementById('addCollection').onclick=()=>{
    if(publishing)return;
    const id=crypto.randomUUID();
    collections.push({id,title:'مجموعة جديدة',slug:'collection-'+id.slice(0,8),productIds:[],active:false,visible:true,featured:false,image:''});
    if(!persist()){collections.pop();return;}
    renderCollections();document.querySelector(`[data-cid="${id}"]`).open=true;
  };


  // Keep keyboard navigation inside the visible editor and return to its trigger.
  let modalReturnFocus=null;
  document.querySelectorAll('.field').forEach(field=>{
    const label=field.querySelector(':scope > label'),control=field.querySelector(':scope > input[id],:scope > select[id],:scope > textarea[id]');
    if(label&&control)label.htmlFor=control.id;
  });
  document.addEventListener('keydown',event=>{
    if(document.querySelector('dialog[open]'))return;
    const modal=document.querySelector('.modal-back.show');if(!modal)return;
    if(event.key==='Escape' && modal.id==='settingsModal'){event.preventDefault();closeSettings();return;}
    if(event.key!=='Tab')return;
    const controls=[...modal.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);
    const first=controls[0],last=controls[controls.length-1];
    if(event.shiftKey && (document.activeElement===first || !modal.contains(document.activeElement))){event.preventDefault();last?.focus();}
    else if(!event.shiftKey && (document.activeElement===last || !modal.contains(document.activeElement))){event.preventDefault();first?.focus();}
  });
  window.addEventListener('beforeunload',event=>{
    if(collectionDrafts.size || quickEdits.size){event.preventDefault();event.returnValue='';}
  });

  window.KingAdmin = {
    state:()=>clone({...snapshot(),dirty:draftDirty,publishing,base:baseCatalog}),
    open:id=>openModal(rows.find(p=>String(p.id)===String(id))),
    editing:()=>editing&&clone(editing), variants:()=>clone(draftVariants),
    setVariants:list=>{if(publishing||uploadsPending)throw Error('انتظر اكتمال الصور');draftVariants=clone(list);renderVariantList();window.KingV4?.variantTools();},
    images:()=>draftImgs.slice(),
    setImages:list=>{draftImgs=list.slice();renderImgGrid();window.KingV4?.markEditorDirty();},
    compress:async file=>{uploadsPending++;try{return await fileToCompressedDataURL(file);}finally{uploadsPending--;}},
    patchVariant:(index,key,value)=>{if(draftVariants[index])draftVariants[index][key]=value;},
    transact:fn=>{if(publishing||uploadsPending||quickEdits.size||collectionDrafts.size)throw Error('احفظ التعديلات المفتوحة أولاً');const before=clone(snapshot());const next=fn(clone(snapshot()));rows=next.products;collections=next.collections;if(!persist()){rows=before.products;collections=before.collections;throw Error('لم يتم حفظ المسودة');}renderTable();renderCollections();},
    duplicate:id=>{if(publishing) return;const original=rows.find(p=>String(p.id)===String(id));openModal(KingAdminCore.duplicate(original,nextId++));},
    pending:()=>!!(quickEdits.size||collectionDrafts.size||uploadsPending),
    toast
  };
  loadInitial().then(()=>{
    renderTable();
    document.getElementById('saveStatus').textContent='الحفظ مسودة في هذا المتصفح. النشر على GitHub مطلوب لتحديث الموقع.';
  }).catch(error=>{alert('تعذّر بدء لوحة التحكم: '+error.message);});
})();
