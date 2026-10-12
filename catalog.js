/* Shared catalog rules. Legacy products.js remains the published source of truth. */
(function (root) {
  'use strict';
  const text = value => String(value == null ? '' : value);
  const escape = value => text(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function number(value) {
    if (value === null || value === undefined || text(value).trim() === '') return null;
    const normalized = text(value).trim().replace(/[٠-٩]/g, d => d.charCodeAt(0)-1632)
      .replace(/[۰-۹]/g, d => d.charCodeAt(0)-1776).replace(/[٬,\s]/g, '').replace(/٫/g, '.');
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
    const n = Number(normalized);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }
  const format = value => number(value) === null ? 'السعر بالاتصال' : number(value).toLocaleString('en-US', {maximumFractionDigits:2});
  function price(item) {
    const regular = number(item.price), sale = number(item.salePrice);
    const current = sale !== null && regular !== null && sale < regular ? sale : regular;
    const old = sale !== null && regular !== null && sale < regular ? regular : number(item.originalPrice);
    const original = current !== null && old > current ? old : null;
    return {current, original, savings:original === null ? 0 : original-current,
      discount:original === null || !original ? 0 : Math.round((original-current)/original*100)};
  }
  function images(item) {
    return [...new Set((Array.isArray(item.imgs) && item.imgs.length ? item.imgs : [item.img]).filter(Boolean).map(safeImage).filter(Boolean))];
  }
  function safeImage(value) {
    const s = text(value).trim();
    return /^(https?:\/\/|data:image\/(png|jpeg|webp|gif);base64,|(?:\.\/)?images\/|elking-logo\.png)/i.test(s) ? s : '';
  }
  const hex = value => /^#[\da-f]{6}$/i.test(text(value)) ? value : '#dddddd';
  const available = item => item.inStock !== false && (number(item.stock) === null || number(item.stock) > 0);
  const visible = item => !!item && !!text(item.name).trim() && item.status !== 'draft' && item.status !== 'archived' && item.active !== false;
  function resolve(product, variant) {
    if (!variant) return {...product, imgs:images(product)};
    const ownsPrice = number(variant.price) !== null;
    const result = {...product, ...variant, price:ownsPrice ? variant.price : product.price,
      salePrice:ownsPrice ? variant.salePrice : (variant.salePrice ?? product.salePrice),
      originalPrice:ownsPrice ? variant.originalPrice : (variant.originalPrice ?? product.originalPrice),
      storage:variant.storage || product.storage, sku:variant.sku || product.sku || '',
      stock:variant.stock === '' || variant.stock == null ? product.stock : variant.stock,
      inStock:variant.inStock == null ? product.inStock !== false : variant.inStock !== false,
      imgs:images(variant).length ? images(variant) : (variant.useBaseImages === false ? [] : images(product))};
    return result;
  }
  function options(product) {
    // Keep the base color purchasable: older catalogs store it outside variants[].
    const variants = (product.variants || []).map((v,i)=>({v,i})).filter(({v}) => v && v.active !== false && (v.color || v.colorHex || v.storage));
    const base = {key:'base', view:resolve(product)};
    return [base, ...variants.map(({v,i}) => ({key:text(v.id || `variant-${i}`), view:resolve(product,v)}))];
  }
  function summary(product) {
    const all = options(product).map(o=>o.view);
    const priced = all.filter(v=>price(v).current !== null);
    const availablePrices = priced.filter(available);
    const candidates = availablePrices.length ? availablePrices : priced;
    candidates.sort((a,b)=>price(a).current-price(b).current);
    const view = candidates[0] || all[0];
    const values = all.map(v=>price(v).current);
    return {...price(view), view, from:new Set(values).size > 1, inStock:all.some(available)};
  }
  function comparePrice(a,b,direction='low') {
    const x=summary(a).current,y=summary(b).current;
    if(x===null)return y===null?0:1;
    if(y===null)return -1;
    return direction==='high'?y-x:x-y;
  }
  function priceHtml(info) {
    return `<div class="catalog-price">${info.from ? '<span class="price-from">يبدأ من </span>' : ''}${info.original !== null ? `<del>${format(info.original)} ج.م</del>` : ''}<strong>${format(info.current)}${info.current !== null ? ' ج.م' : ''}</strong>${info.savings ? `<small>وفّر ${format(info.savings)} ج.م (${info.discount}٪)</small>` : ''}</div>`;
  }
  const publishedCollections = list => (list || []).filter(c => c && c.active !== false && c.visible !== false && c.status !== 'draft' && c.status !== 'archived');
  function collectionProducts(collection, products) {
    const byId = new Map(products.filter(visible).map(p=>[text(p.id),p]));
    return [...new Set(collection.productIds || [])].map(id=>byId.get(text(id))).filter(Boolean);
  }
  function parseCatalog(source) {
    function read(name, fallback) {
      const match = source.match(new RegExp('window\\.'+name+'\\s*=\\s*([\\s\\S]*?);(?:\\s*(?:window\\.|//|$))'));
      return match ? JSON.parse(match[1]) : fallback;
    }
    const products = read('ELKING_PRODUCTS', null), collections = read('ELKING_COLLECTIONS', []);
    if (!Array.isArray(products) || !Array.isArray(collections)) throw new Error('صيغة الكتالوج غير صحيحة');
    return {products,collections};
  }
  function validate(products, collections) {
    const errors=[], ids=new Set(), slugs=new Set(), collectionIds=new Set();
    for (const p of products) {
      if (p.id == null || ids.has(text(p.id))) errors.push(`كود منتج مكرر أو مفقود: ${p.id}`);
      ids.add(text(p.id));
      if (!text(p.name).trim() && p.status !== 'draft') errors.push(`المنتج ${p.id}: الاسم مطلوب أو احفظ كمسودة`);
      for (const item of [p,...(p.variants || [])]) {
        for (const field of ['price','originalPrice','salePrice','stock']) {
          if (text(item[field]).trim() && number(item[field]) === null) errors.push(`${p.name || p.id}: قيمة ${field} غير صحيحة`);
        }
        if (number(item.stock) !== null && !Number.isInteger(number(item.stock))) errors.push(`${p.name}: المخزون يجب أن يكون عدداً صحيحاً`);
        if (number(item.salePrice) !== null && (number(item.price) === null || number(item.salePrice) >= number(item.price))) errors.push(`${p.name}: سعر العرض يجب أن يكون أقل من السعر الأصلي`);
        if (number(item.originalPrice) !== null && number(item.price) !== null && number(item.originalPrice) <= number(item.price)) errors.push(`${p.name}: السعر قبل الخصم يجب أن يكون أكبر من السعر الحالي`);
      }
      const variants=new Set();
      for (const v of p.variants || []) {
        if (p.status !== 'draft' && !text(v.color).trim() && !text(v.storage).trim()) errors.push(`${p.name}: اسم اللون أو المساحة مطلوب`);
        if (v.id && variants.has(v.id)) errors.push(`${p.name}: كود لون مكرر`);
        variants.add(v.id);
      }
    }
    for (const c of collections || []) {
      if (!c.id || collectionIds.has(c.id)) errors.push('كود مجموعة مكرر أو مفقود');
      collectionIds.add(c.id);
      if (!text(c.title).trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug || '')) errors.push('اسم المجموعة ورابط إنجليزي صالح مطلوبان');
      if (slugs.has(c.slug)) errors.push(`رابط مجموعة مكرر: ${c.slug}`);
      slugs.add(c.slug);
      if ((c.productIds || []).some(id=>!ids.has(text(id)))) errors.push(`${c.title}: تحتوي المجموعة على منتج محذوف`);
    }
    return errors;
  }
  const api={number,format,price,images,safeImage,hex,escape,available,visible,resolve,options,summary,comparePrice,priceHtml,publishedCollections,collectionProducts,parseCatalog,validate};
  root.KingCatalog=api;
  if (typeof module !== 'undefined') module.exports=api;
})(typeof window !== 'undefined' ? window : globalThis);
