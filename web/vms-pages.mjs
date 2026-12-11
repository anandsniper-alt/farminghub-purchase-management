import {vmsConfig,vmsAnalytics,vmsProfileSnapshot,vmsBusinessDay,vmsFollowups,vmsInteractionHistory} from '../shared/vms.mjs';
import {nextPoSupplierFollowUp} from '../shared/domain.mjs';
import {createVmsOutbox} from './vms-outbox.mjs';

const interactionFilters=[['all','All suppliers'],['due','Due now'],['upcoming','Upcoming'],['untouched','No history']];
const interactionPageSize=12;
export function interactionParams(input){
 const p=new URLSearchParams(input);
 const raw=p.get('page')||'',n=Number(raw);
 return {filter:interactionFilters.some(([k])=>k===p.get('filter'))?p.get('filter'):'all',q:(p.get('q')||'').slice(0,120),page:/^[1-9]\d*$/.test(raw)&&Number.isSafeInteger(n)?n:1};
}
function interactionSuffix({filter,q,page}){
 const p=new URLSearchParams();if(filter!=='all')p.set('filter',filter);if(q)p.set('q',q);if(page>1)p.set('page',String(page));return p.toString();
}
export function orderInteractionRoute({supplier='',q='',po='',page=1}={}){
 const p=new URLSearchParams();
 if(supplier)p.set('supplier',supplier);if(q)p.set('q',q);if(page>1)p.set('page',String(page));if(po)p.set('po',po);
 return 'vms/module/order-interactions'+(p.size?'?'+p.toString():'');
}
function poInteractionParams(){
 const p=new URLSearchParams(location.hash.split('?')[1]||'');
 return {q:(p.get('q')||'').slice(0,120),supplier:p.get('supplier')||'',po:p.get('po')||'',page:interactionParams(p).page};
}
export const isPoInteractionOrder=o=>o.scope==='LAE_IMPORT'&&!o.deletedAt&&!o.testData;
export function poInteractionRows(state,visibleVendors){
 const vendors=new Map(visibleVendors.filter(v=>v.kind!=='LOGISTICS').map(v=>[v.id,v]));
 const rows=(state.orders||[]).filter(o=>isPoInteractionOrder(o)&&vendors.has(o.vendorId))
  .map(order=>({order,vendor:vendors.get(order.vendorId),events:[],notes:0,latest:null,corrected:new Set()}));
 const byId=new Map(rows.map(r=>[r.order.id,r])),roots=new Map();
 for(const e of state.events||[]){
  const r=byId.get(e.entityId);if(!r||e.entityType!=='order')continue;
  if(e.action==='INTERACTION'){r.notes++;r.latest=e;roots.set(e.id,{order:r.order.id,root:e.id});}
  else if(e.action==='CORRECTION'){
   const ref=e.newValue?.correctsEventId||e.newValue?.correctionOf||e.correctsEventId,src=roots.get(ref);
   if(!src||src.order!==r.order.id)continue;
   r.corrected.add(src.root);roots.set(e.id,src);
  }else continue;
  r.events.push(e);
 }
 for(const r of rows)r.events.reverse();
 return rows.sort((a,b)=>a.vendor.name.localeCompare(b.vendor.name)||a.vendor.id.localeCompare(b.vendor.id)||
  (b.order.createdAt||'').localeCompare(a.order.createdAt||'')||
  (b.order.number||'').localeCompare(a.order.number||'',undefined,{numeric:true})||a.order.id.localeCompare(b.order.id));
}
export function filterPoInteractionRows(rows,{supplier='',q=''}={}){
 const query=q.trim().toLowerCase();return rows.filter(({vendor,order})=>(!supplier||vendor.id===supplier)&&
  (!query||[order.number,order.pi?.number,vendor.name,vendor.code,...(order.lines||[]).map(l=>l.code||l.erpItemCode)].some(v=>String(v||'').toLowerCase().includes(query))));
}
export function interactionRoute(s){const query=interactionSuffix(s);return 'vms/module/interactions'+(query?'?'+query:'');}
export function supplierInteractionWorklist(vendors,today,search=''){
 const suppliers=vendors.filter(v=>v.kind!=='LOGISTICS');
 const pending=new Map();
 for(const {vendor,interaction,status} of vmsFollowups(suppliers,today)){
  if(status==='Completed')continue;
  if(!pending.has(vendor.id))pending.set(vendor.id,[]);
  pending.get(vendor.id).push({interaction,status});
 }
 const needle=search.trim().toLowerCase(),priority={Overdue:0,Today:1,Upcoming:2};
 return suppliers.map(vendor=>{
  const crm=vendor.crm||{},open=pending.get(vendor.id)||[],next=open[0],latest=vmsInteractionHistory(crm.interactions)[0];
  const contacts=[vendor.contact,vendor.phone,vendor.email,vendor.wechat,...(crm.contacts||[]).flatMap(c=>[c.name,c.phone,c.email,c.wechat])];
  return {vendor,next,latest,count:open.length,group:next?(next.status==='Upcoming'?'upcoming':'due'):latest?'logged':'untouched',
   rank:next?priority[next.status]:latest?3:4,match:!needle||[vendor.name,vendor.code,...contacts].some(x=>String(x||'').toLowerCase().includes(needle))};
 }).filter(r=>r.match).sort((a,b)=>a.rank-b.rank||
  (a.next&&b.next?a.next.interaction.nextFollowUpAt.localeCompare(b.next.interaction.nextFollowUpAt):0)||
  (!a.next&&!b.next&&a.latest&&b.latest?b.latest.occurredAt.localeCompare(a.latest.occurredAt):0)||
  a.vendor.name.localeCompare(b.vendor.name)||a.vendor.id.localeCompare(b.vendor.id));
}

export function createVmsPages(host,utils){
 const {esc,button,field,head,ph,kpi,note,dt,badge}=host,{table,row,link,vendors,opts}=utils;
 const modules=[['dashboard','Dashboard'],['order-interactions','Supplier interactions by PO'],['interactions','Supplier-wide interactions'],['followups','Vendor Follow-up'],['vendors','Vendors'],['analytics','Analytics'],['expos','Expos & Fairs'],['products','Product Lines'],['components','Component Tags'],['risk','Sourcing Risk'],['pending','Pending Sync'],['app','Get the App'],['users','Users & Roles'],['settings','Settings']];
 const outbox=createVmsOutbox(host),ctx=host.context,manager=()=>host.canApprove(ctx().user);
 let catalog='stages';
 const current=()=>ctx().ui.vmsPage||'dashboard';
 function poWorkspace(){
  const s=poInteractionParams(),{state,user}=ctx(),visible=vendors(),rows=poInteractionRows(state,visible);
  const go=changes=>esc('#/'+orderInteractionRoute({...s,...changes}));
  const poLabel=o=>o.number||(o.serialNumber?'Draft · '+o.serialNumber:'Draft PO');
  const piLabel=o=>o.pi?.number||'PI not recorded';
  const log=o=>host.canEdit(user,o)?button('Log PO interaction','note',{id:o.id},'small primary','plus'):'';
  const channel=e=>e.newValue?.method==='Call'?'Phone call':e.newValue?.method||'Note';
  const date=e=>e.at?dt(e.at):'';
  const today=vmsBusinessDay(),lineCode=l=>l.code||l.erpItemCode||'';
  const nextDate=o=>{
   const task=nextPoSupplierFollowUp(o),due=task?.due;
   return `<div class="po-next-followup"><span>Next follow-up</span>${due?`<div><time datetime="${esc(due)}">${esc(dt(due))}</time> ${due<today?badge('Overdue','red'):due===today?badge('Today','amber'):''}</div>`:'<strong>Not scheduled</strong>'}</div>`;
  };
  const orderedItems=o=>{
   const lines=o.lines||[];
   return `<section class="po-ordered-items" aria-label="Ordered items"><h3>Ordered items</h3>${lines.length?`<div class="table-wrap"><table><thead><tr><th>Item code</th><th>Item name</th><th class="right">Quantity</th></tr></thead>
     <tbody>${lines.map(l=>`<tr><td><strong>${esc(lineCode(l)||'Code not recorded')}</strong></td><td>${esc(l.name||'Name not recorded')}</td><td class="right">${esc([l.quantity??'—',l.unit||l.uom].filter(x=>x!==null&&x!==undefined&&x!=='').join(' '))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">No item lines recorded for this order.</p>'}</section>`;
  };
  if(s.po){
   const r=rows.find(x=>x.order.id===s.po&&(!s.supplier||x.vendor.id===s.supplier));
   const back=`<a class="po-contact-back" href="${go({po:''})}">← Back to purchase orders</a>`;
   if(!r)return back+'<div class="panel supplier-no-matches">This purchase order is not available in this view.</div>';
   const {order:o,vendor:v}=r;
   const history=r.events.map(e=>`<li><div class="po-note-meta"><strong>${esc(e.action==='CORRECTION'?'Correction':channel(e))}</strong><span>${esc([date(e),e.actorName].filter(Boolean).join(' · '))}</span></div>
     ${e.newValue?.contact?`<div class="sub">Contact: ${esc(e.newValue.contact)}</div>`:''}<p>${esc(e.summary||'')}</p>
     ${e.newValue?.nextFollowUpAt?`<div class="sub">Follow-up set for ${esc(dt(e.newValue.nextFollowUpAt))}</div>`:''}
     ${e.action==='INTERACTION'&&r.corrected.has(e.id)?'<span class="sub">A correction is recorded above.</span>':''}</li>`).join('');
   return back+`<section class="panel po-contacts"><div class="po-contact-intro"><div><div class="eyebrow">${esc(v.name)}</div><h2>${esc(poLabel(o))}</h2><p>Supplier PI: ${esc(piLabel(o))}</p></div><div class="po-contact-actions">${host.canOpenOrder?.()?`<a href="#/order/${encodeURIComponent(o.id)}">Open purchase order</a>`:''}${log(o)}</div></div>
     <div class="po-detail-next">${nextDate(o)}</div>${orderedItems(o)}
     <div class="po-contact-history"><h3>Conversation history</h3>${history?`<ol>${history}</ol>`:'<p class="sub">No interaction has been recorded for this PO.</p>'}</div></section>`;
  }
  const choices=new Map(rows.map(r=>[r.vendor.id,r.vendor]));
  const selected=visible.find(v=>v.id===s.supplier&&v.kind!=='LOGISTICS');if(selected)choices.set(selected.id,selected);
  const filtered=filterPoInteractionRows(rows,s),page=Math.min(s.page,Math.max(1,Math.ceil(filtered.length/interactionPageSize)));
  const start=(page-1)*interactionPageSize,portion=filtered.slice(start,start+interactionPageSize);
  const supplierChoices=[...choices.values()].sort((a,b)=>a.name.localeCompare(b.name)).map(v=>`<option value="${esc(v.id)}" ${s.supplier===v.id?'selected':''}>${esc(v.name)}</option>`).join('');
  let lastSupplier='';
  const grid=portion.map(({order:o,vendor:v,latest,notes,corrected})=>{
   const codes=[...new Set((o.lines||[]).map(lineCode).filter(Boolean))];
   const group=lastSupplier===v.id?'':`<h3 class="po-contact-group">${esc(v.name)} <small>${esc(v.code||'')}</small></h3>`;lastSupplier=v.id;
   return group+`<article class="po-contact-row"><div><a class="supplier-name" href="${go({po:o.id,page})}">${esc(poLabel(o))}</a><div class="sub">Supplier PI: ${esc(piLabel(o))}</div>${codes.length?`<div class="sub">Items: ${esc(codes.slice(0,3).join(', '))}${codes.length>3?' +'+(codes.length-3):''}</div>`:''}</div>
     <div>${latest?`<div class="po-note-meta"><strong>${esc(channel(latest))}</strong><span>${esc(date(latest))} · ${notes} ${notes===1?'interaction':'interactions'}</span></div><p class="po-note-preview">${esc(latest.summary||'')}</p>${corrected.has(latest.id)?'<span class="sub">See correction in history</span>':''}`:'<span class="sub">No PO interaction yet</span>'}</div>
     ${nextDate(o)}<div class="po-contact-actions"><a href="${go({po:o.id,page})}">View history</a>${log(o)}</div></article>`;
  }).join('');
  return `<section class="panel po-contacts" aria-label="Order-wise supplier interactions"><div class="po-contact-intro"><div><h2>Purchase orders</h2><p>Choose a supplier or find a PO. Each order has its own conversation history.</p></div></div>
    <div class="po-contact-filters"><label class="field"><span>Supplier</span><select id="order-contact-supplier"><option value="">All suppliers with orders</option>${s.supplier&&!selected?'<option selected disabled>Supplier unavailable</option>':''}${supplierChoices}</select></label>
    <label class="field"><span>Find purchase order</span><input type="search" id="vms-search" maxlength="120" placeholder="PO, supplier PI, supplier or item code" value="${esc(s.q)}"></label>
    ${s.supplier||s.q?`<a href="${go({supplier:'',q:'',page:1})}">Clear filters</a>`:''}</div>
    ${grid||'<p class="supplier-no-matches">No purchase orders match these filters.</p>'}
    ${filtered.length?`<div class="supplier-desk-pager"><span>Showing ${start+1}–${start+portion.length} of ${filtered.length} purchase orders</span><div>${page>1?`<a href="${go({page:page-1})}">Previous</a>`:''} ${page*interactionPageSize<filtered.length?`<a href="${go({page:page+1})}">Next</a>`:''}</div></div>`:''}</section>`;
 }
 const interactionState=()=>interactionParams(location.hash.split('?')[1]||'');
 function interactionWorkspace(){
  const s=interactionState(),rows=supplierInteractionWorklist(vendors(),vmsBusinessDay(),s.q),filtered=rows.filter(r=>s.filter==='all'||r.group===s.filter);
  const pages=Math.max(1,Math.ceil(filtered.length/interactionPageSize)),page=Math.min(s.page,pages),start=(page-1)*interactionPageSize;
  const to=(changes)=>esc('#/'+interactionRoute({...s,page,...changes})),user=ctx().user;
  const filters=interactionFilters.map(([k,label])=>`<a href="${to({filter:k,page:1})}" ${s.filter===k?'aria-current="page"':''}>${label} <b>${k==='all'?rows.length:rows.filter(r=>r.group===k).length}</b></a>`).join('');
  const cards=filtered.slice(start,start+interactionPageSize).map(({vendor:v,latest,next,count})=>{
   const returnParams=interactionSuffix({...s,page}),profile=esc('#/vms/'+encodeURIComponent(v.id)+'?from=interactions'+(returnParams?'&'+returnParams:''));
   const person=v.crm?.contacts?.find(c=>c.name)?.name||v.contact||'',i=next?.interaction;
   return `<article class="supplier-desk-row"><div><a class="supplier-name" href="${profile}">${esc(v.name)}</a><div class="sub">${esc([v.code,person].filter(Boolean).join(' · '))}</div></div>
    <div><span class="supplier-cell-label">Last interaction</span>${latest?`<strong>${esc(latest.title||latest.type||'Interaction')}</strong><div class="sub">${esc([latest.type,dt(latest.occurredAt),latest.createdBy].filter(Boolean).join(' · '))}</div>`:'<span class="sub">No interaction recorded</span>'}</div>
    <div><span class="supplier-cell-label">Next follow-up</span>${next?`${badge(next.status,next.status==='Overdue'?'red':next.status==='Today'?'amber':'blue')} <strong>${esc(dt(i.nextFollowUpAt))}</strong><div class="sub">${esc(i.title||i.type)}${count>1?' · '+count+' open':''}</div>`:'<span class="sub">No follow-up scheduled</span>'}</div>
    <div class="supplier-row-actions">${host.canCreate(user)?button('Log interaction','vms-interaction',{vendor:v.id},'small') : ''}${i&&utils.canFollow(v,i)?button('Update follow-up','vms-followup',{vendor:v.id,id:i.id},'small ghost'):''}</div></article>`;
  }).join('');
  return `<section class="panel supplier-desk" aria-label="Supplier interaction worklist"><div class="supplier-desk-intro"><div><h2>Contact worklist</h2><p>See the last conversation and the next follow-up for each supplier.</p></div><label class="field supplier-search"><span>Find supplier</span><input type="search" id="vms-search" value="${esc(s.q)}" maxlength="120" placeholder="Name, code or contact"></label></div>
   <nav class="supplier-desk-filters" aria-label="Filter suppliers">${filters}</nav>
   <div class="supplier-desk-head" aria-hidden="true"><span>Supplier</span><span>Last interaction</span><span>Next follow-up</span><span>Actions</span></div>
   ${cards||`<div class="supplier-no-matches"><strong>${s.filter==='due'&&!s.q?'No suppliers are due for follow-up.':'No suppliers match this view.'}</strong>${s.q||s.filter!=='all'?`<a href="#/vms/module/interactions">Show all suppliers</a>`:''}</div>`}
   ${filtered.length?`<div class="supplier-desk-pager"><span>Showing ${start+1}–${Math.min(start+interactionPageSize,filtered.length)} of ${filtered.length} suppliers</span><div>${page>1?`<a href="${to({page:page-1})}">Previous</a>`:''} ${page<pages?`<a href="${to({page:page+1})}">Next</a>`:''}</div></div>`:''}</section>`;
 }
 function navigation(){return '<nav class="vms-nav" aria-label="Vendor Management modules">'+modules.map(([key,label])=>button(label,'vms-tab',{tab:key},current()===key&&!ctx().ui.orderId?'primary':'ghost')).join('')+'</nav>';}
 function header(){const interactionsLink=['dashboard','vendors','followups'].includes(current())?button('Supplier interactions by PO','vms-tab',{tab:'order-interactions'},'ghost','users'):'';return head('Vendor Management (VMS)',modules.find(([key])=>key===current())?.[1]||'Settings','',interactionsLink+(manager()&&['dashboard','vendors'].includes(current())?button('Add vendor','vendor-edit',{},'primary','plus')+(current()==='vendors'?button('Vendor master / import','nav',{to:'vendors'},'ghost'):''):''))+'<div class="toolbar vms-module-toolbar">'+field('vms-module','VMS module',current(),'select',{options:modules.map(([value,label])=>({value,label})),attrs:'id="vms-module"'})+(!['pending','app','users','order-interactions'].includes(current())?button('Export view','vms-export',{},'small ghost','download'):'')+'</div>';}
 const labels={stages:'Vendor Stages',photoTypes:'Photo Types',classifications:'Product classifications',countries:'Countries',regions:'States / Regions',districts:'Districts / Cities',currencies:'Currency references',groups:'Product groups',products:'Product Lines',components:'Component Tags',expos:'Expos & Fairs'};
 function catalogView(kind,selector=false){const cfg=vmsConfig(ctx().state),rows=cfg[kind]||[];
  const details=t=>kind==='expos'?[t.edition,t.year,t.city,t.country,t.startDate&&dt(t.startDate),t.endDate&&dt(t.endDate)].filter(Boolean).join(' · '):kind==='products'?(cfg.groups.find(g=>g.id===t.groupId)?.name||'Ungrouped'):kind==='stages'?(t.countsInSourcing?'Counts in sourcing':'Outside sourcing pool'):kind==='currencies'?'1 '+(t.code==='CNY'?'RMB':t.code)+' = INR '+t.inrPerUnit+' · '+dt(t.rateDate):['regions','districts'].includes(kind)?cfg[kind==='regions'?'countries':'regions'].find(x=>x.id===t.parentId)?.name||'':t.description||'';
  const linked=t=>vendors().filter(v=>kind==='expos'?v.crm?.expoId===t.id:(v.crm?.[kind]||[]).includes(t.id)).length;
  return '<div class="gap"></div><div class="panel">'+ph(labels[kind]||'Catalogues','',manager()?button('Add '+(kind==='groups'?'group':'entry'),'vms-catalog-edit',{kind},'primary','plus'):'')+(selector?'<div class="toolbar">'+field('vms-catalog','Settings section',kind,'select',{options:Object.entries(labels).map(([value,label])=>({value,label})),attrs:'id="vms-catalog"'})+'</div>':'')+(kind==='currencies'?note('Optional manual reference rates for VMS only. PO/PI pricing uses its own supplier-agreed rate; these references never reprice an order.'):'')+table(['Name','Details','Availability',...(['products','components','expos'].includes(kind)?['Vendors']:[]),''],rows.map(t=>row([esc(t.name),esc(details(t)),badge(t.active===false?'Inactive':'Active'),...(['products','components','expos'].includes(kind)?[button(String(linked(t)),'vms-filter',{kind,id:t.id},'small ghost')]:[]),manager()?button('Edit','vms-catalog-edit',{kind,id:t.id},'small ghost'):''])))+'</div>';
 }
 function analytics(){const cfg=vmsConfig(ctx().state),vs=vendors(),data=vmsAnalytics(vs,cfg),bars=(rows,kind)=>table(['Name','Vendors','Coverage'],rows.map(t=>row([button(esc(t.name),'vms-filter',{kind,id:t.id},'small ghost'),t.count,'<progress aria-label="'+esc(t.name+' vendor coverage')+'" max="'+Math.max(1,vs.length)+'" value="'+t.count+'"></progress>'])));
  return '<div class="kpi-grid">'+kpi('Vendors',vs.length,'Current division','users')+kpi('Product lines',cfg.products.length,'Including inactive linked lines','box')+kpi('Component tags',cfg.components.length,'Supplier coverage','grid')+'</div>'+cfg.groups.map(g=>'<div class="panel">'+ph(esc(g.name))+bars(data.products.filter(t=>t.groupId===g.id),'products')+'</div><div class="gap"></div>').join('')+'<div class="panel">'+ph('Ungrouped product lines')+bars(data.products.filter(t=>!t.groupId),'products')+'</div><div class="gap"></div><div class="grid-two"><div class="panel">'+ph('Vendors per component')+bars(data.components,'components')+'</div><div class="panel">'+ph('Vendors per stage')+bars(data.stages,'stages')+'</div></div><div class="gap"></div><div class="panel">'+ph('Product lines per vendor')+table(['Supplier','Product lines','Components'],data.vendors.map(v=>row([link(v),v.products,v.components])))+'</div>';
 }
 function pending(){return '<div class="panel">'+ph('Pending Sync',navigator.onLine?'Non-conflicting edits sync automatically while you are signed in.':'Offline — queued edits stay on this browser.',button(outbox.isSyncing()?'Syncing…':'Sync now','vms-sync',{},'primary'))+note('Vendor profile edits and text interactions can queue from an open workspace. Attachments, new vendors, purchase approvals and payments require a connection. Keep this browser’s site data until synced.')+table(['Supplier','Change','Saved locally','Status',''],outbox.list().map(x=>row([esc(x.vendorName),x.commandType==='VMS_SAVE_PROFILE'?'Profile edit':'Interaction',dt(x.createdAt),badge(x.status,x.status==='Conflict'?'red':'amber')+'<p class="vms-wrap">'+esc(x.error)+'</p>',button('Review','vms-sync-review',{id:x.id},'small ghost')+button('Discard','vms-sync-discard',{id:x.id},'small ghost')])) )+'</div>';}
 function appView(){return '<div class="panel">'+ph('Get the App')+'<div class="panel-body">'+(outbox.canInstall()?button('Install Farming Hub','vms-install',{},'primary','download'):note('On Chrome or Edge, open the browser menu and choose Install app when available. On iPhone or iPad, use Safari → Share → Add to Home Screen.'))+'<p>Use the same Purchase login. Open VMS before going offline to queue vendor profile edits and text interactions. Reconnect while signed in to sync automatically.</p><p>Offline reload shows a reconnect screen; business records and sign-in sessions are not cached by the app. A native Android APK was not supplied with the recovered VMS source.</p></div></div>';}
 function render(tab){if(tab==='order-interactions'||tab==='interactions'){
  const order=tab==='order-interactions';
  const modes='<nav class="po-contact-modes" aria-label="Interaction scope"><a href="#/vms/module/order-interactions" '+(order?'aria-current="page"':'')+'>By purchase order</a><a href="#/vms/module/interactions" '+(order?'':'aria-current="page"')+'>Supplier-wide</a></nav>';
  return modes+(order?poWorkspace():interactionWorkspace());
 }if(tab==='analytics')return analytics();if(tab==='pending')return pending();if(tab==='app')return appView();if(tab==='users')return host.usersPanel();if(tab==='settings'||tab==='catalog')return host.preferencesPanel()+catalogView(catalog,true);if(['expos','products','components'].includes(tab))return (tab==='products'?catalogView('groups'):'')+catalogView(tab);return null;}
 function catalogFields(d,t,cfg){let body='';if(d.kind==='products')body+=field('groupId','Product group',t.groupId||'','select',{options:opts(cfg.groups,'Ungrouped')})+field('description','Description',t.description||'','textarea');if(['regions','districts'].includes(d.kind))body+=field('parentId',d.kind==='regions'?'Country':'State / region',t.parentId||'','select',{options:opts(cfg[d.kind==='regions'?'countries':'regions']),required:true});if(d.kind==='currencies')body+=field('code','Currency',t.code||'USD','select',{options:[{value:'USD',label:'USD'},{value:'CNY',label:'RMB'},{value:'INR',label:'INR'}]})+field('inrPerUnit','INR per currency unit',t.inrPerUnit||'','number',{required:true,attrs:'min="0.000001" max="1000000" step="0.000001"'})+field('rateDate','Reference rate date',t.rateDate||host.isoDay(),'date',{required:true});return body;}
 function profileFields(c,cfg){return field('classificationId','Product classification',c.classificationId||'','select',{options:opts(cfg.classifications)})+field('countryId','Country catalogue',c.countryId||'','select',{options:opts(cfg.countries),attrs:'data-vms-location="country"'})+field('regionId','Region catalogue',c.regionId||'','select',{options:opts(cfg.regions.filter(x=>x.parentId===c.countryId)),attrs:'data-vms-location="region"'})+field('districtId','District catalogue',c.districtId||'','select',{options:opts(cfg.districts.filter(x=>x.parentId===c.regionId))});}
 function modal(type,d){if(!['vms-sync-review','vms-sync-discard'].includes(type))return null;const item=outbox.list().find(x=>x.id===d.id);if(!item)return {title:'Edit unavailable',body:'Already synced or discarded.',submit:null};const latest=vendors().find(x=>x.id===item.vendorId),current=latest?vmsProfileSnapshot(latest):{};return {title:type==='vms-sync-discard'?'Discard queued edit?':'Review queued edit',body:note(esc(item.vendorName))+(type==='vms-sync-discard'?'<p>This removes only this browser’s unsynced change. Saved server records remain.</p>':table(['Field','Current saved value','Your proposed value'],Object.keys(item.payload).filter(k=>k!=='vendorId'&&(item.commandType!=='VMS_SAVE_PROFILE'||JSON.stringify(item.payload[k])!==JSON.stringify(item.base[k]))).map(k=>row([esc(k),'<pre class="vms-wrap">'+esc(JSON.stringify(current[k]??'',null,2))+'</pre>','<pre class="vms-wrap">'+esc(JSON.stringify(item.payload[k],null,2))+'</pre>'])))),wide:true,submit:type==='vms-sync-discard'?'Discard unsynced edit':item.status==='Conflict'?'Apply my reviewed changes':'Retry sync'};}
 async function submit(type,d){if(type==='vms-sync-discard'){outbox.discard(d.id);}else if(type==='vms-sync-review'){const item=outbox.list().find(x=>x.id===d.id);if(item){const v=vendors().find(v=>v.id===item.vendorId);await outbox.retry(item.id,item.status==='Conflict'&&v?vmsProfileSnapshot(v):null);}}else return false;host.closeModal();host.render();return true;}
 async function action(a,d){if(a==='vms-export'&&current()==='interactions'){
  const s=interactionState(),rows=supplierInteractionWorklist(vendors(),vmsBusinessDay(),s.q).filter(r=>s.filter==='all'||r.group===s.filter);
  host.csv('Supplier-interactions.csv',['Supplier code','Supplier','Latest interaction','Interaction date','Next follow-up','Follow-up status','Open follow-ups'],rows.map(({vendor,latest,next,count})=>[vendor.code,vendor.name,latest?.title||latest?.type||'',latest?.occurredAt||'',next?.interaction.nextFollowUpAt||'',next?.status||'',count]));return true;
 }if(a==='vms-export'&&['analytics','expos','products','components','settings','catalog'].includes(current())){const cfg=vmsConfig(ctx().state),kind=['settings','catalog'].includes(current())?catalog:current();if(kind==='analytics'){const data=vmsAnalytics(vendors(),cfg);host.csv('VMS-analytics.csv',['Type','Name','Vendors'],['products','components','stages'].flatMap(k=>data[k].map(t=>[k,t.name,t.count])));}else{const rows=cfg[kind],keys=[...new Set(rows.flatMap(Object.keys))];host.csv('VMS-'+kind+'.csv',keys,rows.map(t=>keys.map(k=>t[k]??'')));}}else if(a==='vms-sync')await outbox.sync();else if(a==='vms-install')await outbox.install();else if(a==='vms-sync-review'){if(navigator.onLine&&!ctx().sandbox)await host.refresh();host.showDialog(a,d);}else return false;return true;}
 function change(target){if(current()==='order-interactions'&&['vms-search','order-contact-supplier'].includes(target.id)){
  const s=poInteractionParams(),search=target.id==='vms-search',key=search?'q':'supplier',val=search?target.value.slice(0,120):target.value;
  if(s[key]===val)return true;
  const url='#/'+orderInteractionRoute({...s,[key]:val,po:'',page:1});
  if(!search){location.hash=url;return true;}
  const pos=target.selectionStart;history.replaceState(history.state,'',url);host.render();
  const el=document.getElementById('vms-search');el?.focus();if(el&&pos!=null)el.setSelectionRange(pos,pos);return true;
 }if(target.id==='vms-search'&&current()==='interactions'){
  const s=interactionState(),q=target.value.slice(0,120);if(s.q===q)return true;
  const pos=target.selectionStart;history.replaceState(history.state,'','#/'+interactionRoute({...s,q,page:1}));host.render();
  const el=document.getElementById('vms-search');el?.focus();if(el&&pos!=null)el.setSelectionRange(pos,pos);return true;
 }if(target.id==='vms-catalog'){catalog=target.value;host.render();return true;}if(target.dataset.vmsLocation){const form=target.form,cfg=vmsConfig(ctx().state),region=form.elements.regionId,district=form.elements.districtId,fill=(el,rows)=>{el.innerHTML=opts(rows).map(x=>'<option value="'+esc(x.value)+'">'+esc(x.label)+'</option>').join('');};if(target.dataset.vmsLocation==='country')fill(region,cfg.regions.filter(x=>x.parentId===target.value));fill(district,cfg.districts.filter(x=>x.parentId===region.value));return true;}return false;}
 return {render,navigation,header,catalogFields,profileFields,modal,submit,action,change,outbox};
}
