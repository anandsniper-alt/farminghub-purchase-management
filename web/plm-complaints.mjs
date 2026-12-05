const normalized = code => String(code || '').trim().toUpperCase();
const compare = new Intl.Collator(undefined, {numeric:true,sensitivity:'base'}).compare;

export function complaintRegisterData(state, forecast = []) {
  const projects = new Map();
  const bases = state.bases.filter(b => b.scope === 'LAE_IMPORT');
  const byCode = new Map();
  for (const b of bases) {
    const code = normalized(b.code);
    const entry = {key:'b:'+b.id, base:b.id, code:b.code, name:b.productName || b.name, active:b.active!==false};
    projects.set(entry.key, entry);
    byCode.set(code, byCode.has(code) ? null : entry);
  }
  function forecastProject(code, name, active) {
    const canonical = normalized(code);
    if (!canonical) return;
    const key = 'f:'+canonical;
    if (!byCode.has(canonical) && !projects.has(key)) projects.set(key, {key, code, name, active});
  }
  for (const item of forecast) forecastProject(item.code,item.name,true);
  const skus = new Map(state.items.filter(i => projects.has('b:'+i.baseId) && i.scope==='LAE_IMPORT').map(i=>[i.id,i]));
  const rows = [];
  for (const c of state.complaints || []) {
    if (c.scope && c.scope !== 'LAE_IMPORT') continue;
    const code = normalized(c.baseItemCode);
    let project = c.baseId ? projects.get('b:'+c.baseId) : null;
    if (!c.baseId && c.scope === 'LAE_IMPORT' && code) {
      project = byCode.get(code);
      if (!project) {
        const key = 'f:'+code;
        if (!projects.has(key)) projects.set(key,{key,code:c.baseItemCode,name:c.productName,active:!byCode.has(code)&&forecast.some(p=>normalized(p.code)===code)});
        project = projects.get(key);
      }
    }
    if (!project) continue;
    rows.push({record:c, project, sku:skus.get(c.itemId), productWide:c.targetType==='PRODUCT'});
  }
  return {projects, byCode, skus, rows:rows.reverse()};
}

export function createPlmComplaintRegister({context, catalog, esc, head, button, badge, dt, caption, canLog, pageButtons}) {
  function params() {return new URLSearchParams(location.hash.split('?')[1]);}
  function change(el) {
    const kind=el.dataset.plmComplaintFilter;
    if(!kind)return false;
    const q=params(), value=el.value;
    if(kind==='product') {
      q.delete('base');q.delete('code');q.delete('sku');
      if(value)q.set(value.startsWith('b:')?'base':'code',value.slice(2));
    } else if(kind==='sku') {
      if(value)q.set('sku',value);else q.delete('sku');
      const sku=context().state.items.find(item=>item.scope==='LAE_IMPORT'&&item.id===value);
      if(sku){q.delete('code');q.set('base',sku.baseId);}
    } else return false;
    location.hash='#/plm-complaints'+(q.size?'?'+q:'');
    return true;
  }
  function page() {
    const {state,user,ui}=context(), q=params(), search=String(ui.search||'').trim().toLowerCase();
    const currentCatalog=catalog();
    const {projects,byCode,skus,rows}=complaintRegisterData(state,currentCatalog?.items||[]);
    const skuId=q.get('sku')||'', sku=skus.get(skuId);
    const code=normalized(q.get('code')), base=q.get('base');
    const project=base?projects.get('b:'+base):code?(byCode.get(code)||projects.get('f:'+code)):sku?projects.get('b:'+sku.baseId):null;
    const badScope=Boolean((base||code)&&!project || skuId&&skuId!=='@product'&&(!sku||project?.base!==sku.baseId));
    const list=rows.filter(({record:c,project:p,productWide}) => !badScope && (!project||p.key===project.key)
      && (!skuId||(skuId==='@product'?productWide:c.itemId===skuId))
      && (!search||[p.code,p.name,c.erpItemCode,c.summary,c.remarks,c.by,c.severity].some(v=>String(v||'').toLowerCase().includes(search))));
    const option=(value,label,current)=>`<option value="${esc(value)}"${value===current?' selected':''}>${esc(label)}</option>`;
    const projectsSorted=[...projects.values()].sort((a,b)=>compare(a.code,b.code)||compare(a.name||'',b.name||''));
    const skuOptions=[...skus.values()].filter(i=>!project || i.baseId===project.base).sort((a,b)=>compare(a.code,b.code));
    const skuLabel=skuId==='@product'?'Product-wide complaints':'All complaints';
    const fields=project?.base?{base:project.base}:project?{code:project.code}:{};
    if(sku && !badScope)fields.item=sku.id;
    const log=canLog(user)&&!badScope&&project?.active!==false&&sku?.active!==false?button('Log complaint','complaint',fields,'primary','plus'):'';
    const title=head('LAE Division · PLM','Product complaints','Review complaints by product and branded SKU.',log);
    const filters=`<div class="toolbar"><div class="filters"><label>Product <select data-plm-complaint-filter="product">${option('','All products',project?.key||'')}${projectsSorted.map(p=>option(p.key,p.code+' · '+(p.name||p.code),project?.key)).join('')}</select></label>
      <label>SKU <select data-plm-complaint-filter="sku">${option('','All SKUs and product-wide',skuId)}${option('@product','Product-wide only',skuId)}${skuOptions.map(i=>option(i.id,i.code,skuId)).join('')}</select></label>
      <label>Search <input type="search" id="view-search" value="${esc(ui.search||'')}" placeholder="Code, complaint or reporter"></label></div>
      <span role="status">${list.length} ${list.length===1?'complaint':'complaints'}</span></div>`;
    const perPage=30;
    const pageNumber=Math.max(1,Math.min(ui.page||1,Math.ceil(list.length/perPage)));
    const contents=list.slice((pageNumber-1)*perPage,pageNumber*perPage).map(({record:c,project:p,sku:s,productWide})=>`<tr>
      <td><b>${esc(c.baseItemCode||p.code)}</b><div class="sub">${esc(c.productName||p.name||'')}</div></td>
      <td>${productWide?'Product-wide':esc(c.erpItemCode||s?.code||'SKU unavailable')}</td>
      <td>${badge(c.severity,c.severity==='CRITICAL'?'red':c.severity==='MAJOR'?'amber':c.severity==='MODERATE'?'blue':'dark')}</td>
      <td>${esc(c.summary)}${caption(c.id)}<div class="sub">${esc(c.remarks||'')}</div></td>
      <td>${esc(c.by||'')}<div class="sub">${esc(dt(c.at))}</div></td>
      <td>${(c.documents||[]).map(d=>button(d.name,'file',{file:d.fileId},'small ghost','file')).join(' ')||'—'}</td></tr>`).join('');
    const message=badScope?'This product or SKU selection is unavailable.':search||project||skuId?'No complaints match this selection.':'No complaints have been logged.';
    return title+`<section class="panel plm-complaint-register">${filters}<div class="table-wrap" role="region" aria-label="${skuLabel}" tabindex="0"><table><thead><tr><th>Master product</th><th>Scope / SKU</th><th>Severity</th><th>Complaint</th><th>Recorded by</th><th>Evidence</th></tr></thead><tbody>${contents||'<tr><td colspan="6">'+message+'</td></tr>'}</tbody></table></div>${list.length>perPage?pageButtons(list.length,perPage):''}</section>`;
  }
  return {page,change};
}
