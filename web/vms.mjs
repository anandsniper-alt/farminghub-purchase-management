import {createVmsPages,interactionParams,interactionRoute,isPoInteractionOrder,orderInteractionRoute} from './vms-pages.mjs';
import {VMS_CRITERIA,VMS_SAMPLE_STATUSES,VMS_INTERACTION_TYPES,vmsConfig,vmsEvaluation,vmsFollowups,vmsConcentration,vmsProfileSnapshot,vmsBusinessDay,vmsInteractionDates,vmsInteractionHistory} from '../shared/vms.mjs';

/** Reuses Purchase rendering, authentication, transaction and evidence services. */
export function createVmsModule(host){
 const {esc,button,badge,field,head,ph,kpi,empty,note,dt,formatMoney}=host;
 let tab='dashboard',query='',stage='',followStatus='',sort='name',page=1,catalog='expos',tagId='',tagKind='',profileBase=null;
 const ctx=()=>host.context(),vendors=()=>ctx().state.vendors.filter(v=>v.scopes.includes('LAE_IMPORT')&&v.scopes.some(s=>host.scopeAllowed(ctx().user,s))),manager=()=>host.canApprove(ctx().user),writer=()=>host.canCreate(ctx().user);
 const names=(ids,rows)=>(ids||[]).map(id=>rows.find(t=>t.id===id)?.name||id).join(', ');
 const opts=(rows,blank='Not set')=>[{value:'',label:blank},...rows.map(t=>({value:t.id,label:t.name+(t.active===false?' (inactive)':'')}))];
 const link=v=>`<a href="#/vms/${encodeURIComponent(v.id)}">${esc(v.name)}</a><div class="sub mono">${esc(v.code)}</div>`;
 const table=(headers,rows,regionLabel)=>`<div class="table-wrap vms-table"${regionLabel?` role="region" tabindex="0" aria-label="${esc(regionLabel)}"`:''}><table><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${headers.length}">${empty('No records yet')}</td></tr>`}</tbody></table></div>`;
 const row=cells=>'<tr>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
 const pages=createVmsPages(host,{table,row,link,vendors,opts,canFollow:(v,i)=>canFollow(v,i)});
 const fileLinks=ids=>(ids||[]).map(id=>button(esc(ctx().state.files.find(f=>f.id===id)?.name||'Document'),'file',{file:id},'small ghost','file')).join(' ');
 const controls=()=>`<div class="toolbar"><div class="filters"><input id="vms-search" aria-label="Search VMS" placeholder="Search supplier, contact or city" value="${esc(query)}">${field('vms-stage','Sourcing stage',stage,'select',{options:opts(vmsConfig(ctx().state).stages,'All stages'),attrs:'id="vms-stage"'})}${field('vms-sort','Sort',sort,'select',{options:[{value:'name',label:'Supplier A to Z'},{value:'code',label:'Vendor reference'},{value:'rating',label:'Highest rating'}],attrs:'id="vms-sort"'})}</div></div>`;
 const filtered=()=>vendors().filter(v=>(!tagId||(tagKind==='stages'?v.crm?.stageId===tagId:tagKind==='expos'?v.crm?.expoId===tagId:(v.crm?.[tagKind]||[]).includes(tagId)))&&(!stage||v.crm?.stageId===stage)&&(!query||[v.name,v.code,v.contact,v.city,v.crm?.city,...(v.crm?.contacts||[]).flatMap(c=>[c.name,c.phone,c.email])].join(' ').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>sort==='rating'?(vmsEvaluation(b.crm?.scores).score||0)-(vmsEvaluation(a.crm?.scores).score||0)||a.code.localeCompare(b.code):String(a[sort]||'').localeCompare(String(b[sort]||''),undefined,{numeric:true,sensitivity:'base'}));
 const paged=rows=>{page=Math.max(1,Math.min(page,Math.ceil(rows.length/12)||1));return rows.slice((page-1)*12,page*12);};
 const pager=n=>`<div class="toolbar"><span>${n} records · Page ${page} of ${Math.max(1,Math.ceil(n/12))}</span><div>${page>1?button('Previous','vms-page',{delta:-1},'small ghost'):''}${page*12<n?button('Next','vms-page',{delta:1},'small ghost'):''}</div></div>`;
 function render(){const {state,user,ui}=ctx();if(!host.scopeAllowed(user,'LAE_IMPORT'))return empty('VMS access is outside your assigned division');tab=ui.vmsPage||'dashboard';const cfg=vmsConfig(state),vs=vendors(),selected=vs.find(v=>v.id===ui.orderId);if(ui.orderId)return selected?profile(selected,cfg):empty('Vendor unavailable');
  let body='';
  if(tab==='dashboard'){const due=vmsFollowups(vs,vmsBusinessDay()),rated=vs.map(v=>vmsEvaluation(v.crm?.scores)).filter(x=>x.score!==null);body=`<div class="kpi-grid">${kpi('Vendors',vs.length,'Shared with Purchase','users')}${kpi('Follow-ups due',due.filter(x=>['Overdue','Today'].includes(x.status)).length,'All open actions','clock')}${kpi('Evaluated vendors',rated.length,`${rated.filter(x=>x.grade==='A+').length} preferred suppliers`,'check')}${kpi('Expos',cfg.expos.length,'Sourcing events','grid')}</div><div class="panel">${ph('Next follow-ups','',button('View all','vms-tab',{tab:'followups'},'small ghost'))}${table(['Supplier','Due','Status','Owner'],due.filter(x=>x.status!=='Completed').slice(0,8).map(x=>row([link(x.vendor),dt(x.interaction.nextFollowUpAt),badge(x.status,x.status==='Overdue'?'red':'amber'),esc(state.users.find(u=>u.id===x.vendor.crm?.assignedToId)?.name||'Unassigned')])) )}</div><div class="gap"></div><div class="panel">${ph('Sourcing pipeline')}${table(['Stage','Vendors'],cfg.stages.map(s=>row([esc(s.name),String(vs.filter(v=>v.crm?.stageId===s.id).length)])))}</div>`;
  }else if(tab==='vendors'){const rows=filtered();body=`<div class="panel">${controls()}${table(['Supplier','Contact / city','Sourcing stage','Purchase status','Evaluation','Products'],paged(rows).map(v=>{const e=vmsEvaluation(v.crm?.scores);return row([link(v),esc(v.crm?.contacts?.[0]?.name||v.contact||'—')+'<div class="sub">'+esc(v.crm?.city||v.city||'')+'</div>',esc(cfg.stages.find(s=>s.id===v.crm?.stageId)?.name||'Not set'),badge(v.status,v.status==='ACTIVE'?'green':'red'),e.score===null?'Not evaluated':`${badge(e.grade)} ${e.score}/5 <div class="sub">${e.count}/11 rated</div>`,esc(names(v.crm?.products,cfg.products))]);}))}${pager(rows.length)}</div>`;
  }else if(tab==='followups'){const rows=vmsFollowups(filtered(),vmsBusinessDay()).filter(x=>!followStatus||x.status===followStatus);body=`<div class="panel">${controls()}<div class="toolbar">${field('vms-follow-status','Follow-up status',followStatus,'select',{options:['','Overdue','Today','Upcoming','Completed'],attrs:'id="vms-follow-status"'})}</div>${table(['Supplier','Interaction','Due','Status','Owner',''],paged(rows).map(x=>row([link(x.vendor),esc(x.interaction.title||x.interaction.type),dt(x.interaction.nextFollowUpAt),badge(x.status,x.status==='Overdue'?'red':'green'),esc(state.users.find(u=>u.id===x.vendor.crm?.assignedToId)?.name||'Unassigned'),canFollow(x.vendor,x.interaction)?button('Update','vms-followup',{vendor:x.vendor.id,id:x.interaction.id},'small'):'' ])))}${pager(rows.length)}</div>`;
  }else if(tab==='risk'){body=note('Product coverage: 0–1 suppliers or none active = Critical; 2 = High; 3 = Medium; 4+ = Low. Component coverage counts sourcing-pool stages (or no stage): 0–1 = High; 2 = Medium; 3+ = Low. Equal-share estimates are not actual spend. Ratings do not approve purchases.')+['products','components'].map(kind=>`<div class="gap"></div><div class="panel">${ph(kind==='products'?'Product-line coverage':'Component coverage')}${table(['Name','Suppliers','Active','Preferred','Coverage risk','Equal-share estimate'],vmsConcentration(vs,cfg,kind).map(r=>row([esc(r.name),r.total,r.active,r.preferred,badge(r.risk,['CRITICAL','HIGH'].includes(r.risk)?'red':'green'),r.total?r.equalShare+'%':'No suppliers'])))}</div>`).join('');
  }else body=pages.render(tab)||empty('Module unavailable');
  return pages.header()+body;
 }
 const canFollow=(v,i)=>writer()&&(manager()||i.createdById===ctx().user.id||v.crm?.assignedToId===ctx().user.id);
 const interactionTypes = {NOTE:'Note', CALL:'Call', MEETING:'Meeting', VISIT:'Visit', ONLINE:'Online conversation', DOCUMENT:'Document'};
 const interactionType = type => interactionTypes[type] || type;
 const interactionTitle = i => esc(i.title || interactionType(i.type));
 const interactionByline = i => `<div class="sub supplier-history-meta">${esc(interactionType(i.type))}${i.createdBy ? ' · Logged by '+esc(i.createdBy) : ''}</div>`;
 const followupStatus = status => badge(status, {Overdue:'red', Today:'amber', Upcoming:'blue', Completed:'green'}[status]);
 const previewNotes = (notes,limit) => {
  const text = (notes || '').trim();
  return esc(text.length > limit ? text.slice(0,limit).trimEnd()+'…' : text);
 };

 function supplierPhoneLink(phone) {
  const tel = phone.replace(/[ ().\u00a0\u202f-]/g,'');
  const hasOptionalTrunkPrefix = phone.startsWith('+') && phone.includes('(0)');
  if (hasOptionalTrunkPrefix || !/^(?:\+[1-9]\d{6,14}|\d{7,15})$/.test(tel) ||
   !/^\+?(?:\d|\(\d+\))(?:[ .\u00a0\u202f-]*(?:\d|\(\d+\)))*$/.test(phone)) return esc(phone);
  return `<a href="tel:${tel}">${esc(phone)}</a>`;
 }

 function supplierEmailLink(email) {
  const [mailbox,domain,extra] = email.split('@');
  const atom = /^[a-z0-9!$&'*+/=^_\x60{|}~-]+$/i;
  const domainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  const labels = (domain || '').split('.');
  if (extra !== undefined || email.length > 254 || mailbox.length > 64 ||
   !mailbox.split('.').every(part=>atom.test(part)) || labels.length < 2 ||
   !labels.every(label=>domainLabel.test(label))) return esc(email);
  return `<a href="mailto:${esc(encodeURIComponent(mailbox))}@${esc(domain)}">${esc(email)}</a>`;
 }

 function supplierConversation(v, contact, owner) {
  const history = vmsInteractionHistory(v.crm?.interactions);
  const latest = history[0];
  const followups = vmsFollowups([v],vmsBusinessDay());
  const statuses = new Map(followups.map(({interaction,status})=>[interaction.id,status]));
  const open = followups.filter(({status})=>status!=='Completed');
  const action = (interaction, label) => canFollow(v,interaction)
   ? button(label,'vms-followup',{vendor:v.id,id:interaction.id},'small ghost')
   : '';
  const followupList = items => `<ul class="supplier-open-list">${items.map(({interaction,status})=>{
   const notes = previewNotes(interaction.completionRemarks || interaction.notes,150);
   return `<li class="supplier-open-item">
    <div>
     <div class="supplier-followup-state">${followupStatus(status)} <span>Due ${dt(interaction.nextFollowUpAt)}</span></div>
     <strong>${interactionTitle(interaction)}</strong>
     ${notes ? `<p class="supplier-followup-notes">${notes}</p>` : ''}
    </div>
    ${action(interaction,'Update follow-up')}
   </li>`;
  }).join('')}</ul>`;
  const contactName = [contact.name,contact.designation].filter(Boolean).join(' · ');
  const phone = String(contact.phone ?? '').trim();
  const email = String(contact.email ?? '').trim();
  const contactDetails = [
   phone && supplierPhoneLink(phone), email && supplierEmailLink(email), contact.wechat && 'WeChat '+esc(contact.wechat)
  ].filter(Boolean).join(' · ');
  return `<div id="supplier-conversation" class="supplier-overview grid-two" tabindex="-1">
   <section class="panel supplier-latest">
    ${ph('Latest conversation')}
    <div class="panel-body">
     ${latest ? `<p>${dt(latest.occurredAt)}</p>${interactionByline(latest)}
      <h3>${interactionTitle(latest)}</h3>${latest.notes ? `<p class="supplier-latest-notes vms-wrap">${previewNotes(latest.notes,300)}</p>` : ''}`
      : '<p>No interactions recorded.</p>'}
    </div>
   </section>
   <section class="panel supplier-followups">
    ${ph('Open follow-ups')}
    <div class="panel-body">
     ${open.length ? followupList(open.slice(0,3)) : '<p>No open follow-ups.</p>'}
     ${open.length > 3 ? `<details><summary>Show ${open.length-3} more open follow-ups</summary>${followupList(open.slice(3))}</details>` : ''}
    </div>
   </section>
  </div>
  <dl class="supplier-contact-summary">
   <div><dt>Primary contact</dt><dd>${esc(contactName) || contactDetails || 'Not set'}
    ${contactName && contactDetails ? `<span>${contactDetails}</span>` : ''}
   </dd></div>
   <div><dt>Purchase owner</dt><dd>${esc(owner)}</dd></div>
  </dl>
  <section class="panel supplier-history" aria-label="General supplier conversations and follow-ups">
   ${ph('Interactions & follow-ups','Newest first')}
   ${table(['When / type','Supplier conversation','Follow-up'],history.map(i=>{
    const status = statuses.get(i.id);
    return row([
     dt(i.occurredAt)+interactionByline(i),
     `<strong>${interactionTitle(i)}</strong>
      ${i.notes ? `<p class="supplier-history-notes vms-wrap">${esc(i.notes)}</p>` : ''}
      ${i.fileIds?.length ? `<div class="supplier-history-evidence">${fileLinks(i.fileIds)}</div>` : ''}`,
     `<div class="supplier-followup-state">${status ? followupStatus(status)+' <span>'+dt(i.nextFollowUpAt)+'</span>' : 'No follow-up'}</div>
      ${i.completionRemarks ? `<p class="supplier-history-notes vms-wrap">${esc(i.completionRemarks)}</p>` : ''}
      ${i.completedAt || i.updatedBy ? `<div class="sub supplier-history-meta">${[i.completedAt && dt(i.completedAt),i.updatedBy && 'Updated by '+esc(i.updatedBy)].filter(Boolean).join(' · ')}</div>` : ''}
      ${action(i,status?'Update follow-up':'Add follow-up')}`
    ]);
   }),'Interaction history')}
  </section><div class="gap"></div>`;
 }

 function supplierProfileBackAction() {
  const [route,queryString] = (globalThis.location?.hash || '').split('?');
  const source = new URLSearchParams(queryString);
  if (!route.startsWith('#/vms/') || source.get('from') !== 'interactions') {
   return button('All vendors','vms-tab',{tab:'vendors'},'ghost');
  }
  const url = '#/' + interactionRoute(interactionParams(source));
  return `<a class="button ghost" href="${esc(url)}">Back to supplier-wide interactions</a>`;
 }

 function profile(v,cfg) {
  const c = v.crm || {};
  const e = vmsEvaluation(c.scores);
  const {state} = ctx();
  const orders = state.orders.filter(o=>o.vendorId===v.id&&!o.deletedAt);
  const hasPoInteractions = v.kind!=='LOGISTICS' && orders.some(isPoInteractionOrder);
  const owner = state.users.find(u=>u.id===c.assignedToId)?.name || 'Unassigned';
  const contacts = c.contacts?.length ? c.contacts : [{name:v.contact, phone:v.phone, email:v.email, wechat:v.wechat}];
  const writeActions = writer() ? button('Log interaction','vms-interaction',{vendor:v.id},'primary','plus')+
   button('Record visit','vms-interaction',{vendor:v.id,visit:'true'},'','plus') : '';
  const manageActions = manager() ? button('Edit profile','vms-profile',{vendor:v.id},'','edit')+
   button('Purchase defaults','vendor-edit',{vendor:v.id},'ghost') : '';
  return head('Vendor management',esc(v.name),esc(v.code),supplierProfileBackAction()+writeActions+manageActions)+
   supplierConversation(v,contacts[0],owner)+`
   <div class="kpi-grid">
    ${kpi('Purchase eligibility',esc(v.status),'Unchanged by CRM rating','check')}
    ${kpi('Sourcing stage',esc(cfg.stages.find(s=>s.id===c.stageId)?.name||'Not set'),'CRM classification','users')}
    ${kpi('Evaluation',e.score===null?'—':e.score+'/5',e.status+' · '+e.count+'/11 rated','check')}
    ${kpi('Purchase orders',orders.length,'Linked to this supplier','orders')}
   </div>
   <div class="panel">
    ${ph('Profile','',manager()?button('Evaluate vendor','vms-evaluation',{vendor:v.id},'small'):'')}
    <div class="panel-body vms-profile-facts">
     <div class="form-grid">
      <div><b>Location</b><p>${esc([c.city||v.city,c.region,c.country||v.country].filter(Boolean).join(', ')||'Not set')}</p>
       <b>Expo / source</b><p>${esc(cfg.expos.find(x=>x.id===c.expoId)?.name||'Not set')}</p>
      </div>
      <div><b>Products</b><p>${esc(names(c.products,cfg.products)||'Not set')}</p>
       <b>Components</b><p>${esc(names(c.components,cfg.components)||'Not set')}</p>
       <b>Product classification</b><p>${esc(cfg.classifications.find(x=>x.id===c.classificationId)?.name||'Not set')}</p>
       <b>Annual production volume</b><p>${esc(c.annualVolume||'Not set')}</p><p>${esc(c.website||'')}</p>
      </div>
     </div>
     <p>${esc(c.remarks||'')}</p>
     ${e.score!==null?note(`${esc(e.status)} is an evaluation recommendation; it does not change purchase eligibility. ${e.count<11?'Partial evaluation: weights are normalized over rated criteria.':''}`):''}
    </div>
    <details class="vms-evaluation-details"><summary>Evaluation breakdown (${e.count}/11 rated)</summary>
     ${table(['Criterion','Weight','Rating'],VMS_CRITERIA.map(([key,label,weight])=>row([esc(label),weight+'%',c.scores?.[key]??'Not rated'])))}
     <p>${esc(c.evaluationRemarks||'')}</p>
    </details>
    ${table(['Contact','Designation','Phone / WeChat','Email'],contacts.filter(x=>x.name).map(x=>row([
     esc(x.name),esc(x.designation||''),esc([x.phone,x.wechat].filter(Boolean).join(' / ')),esc(x.email||'')
    ])))}
   </div>
   <div class="gap"></div>
   <div class="panel">
    ${ph('Samples','',manager()?button('Add sample','vms-sample',{vendor:v.id},'small','plus'):'')}
    ${table(['Sample / component','Status','Price','Notes',''],(c.samples||[]).map(s=>row([
     esc(s.name),badge(s.status),s.priceMinor==null?'Not set':formatMoney(s.priceMinor,s.currency),
     esc([s.priceRemarks,s.qualityRemarks].filter(Boolean).join(' / ')),manager()?button('Edit','vms-sample',{vendor:v.id,id:s.id},'small ghost'):''
    ])))}
   </div>
   <div class="gap"></div>
   <div class="panel">
    ${ph('Photos & documents','',writer()?button('Add files','vms-document',{vendor:v.id},'small','upload'):'')}
    ${table(['Type','Caption','Files','Added by'],(c.documents||[]).map(d=>row([
     esc(cfg.photoTypes.find(t=>t.id===d.typeId)?.name||'Document'),esc(d.caption),fileLinks(d.fileIds),esc(d.by)+' · '+dt(d.at)
    ])))}
   </div>
   <div class="gap"></div>
   <div class="panel">
    ${ph('Purchase history','',hasPoInteractions
     ? `<a class="button small ghost" href="#/${esc(orderInteractionRoute({supplier:v.id}))}">Supplier interactions by PO</a>`
     : '')}
    ${table(['PO','Status','Created',...(hasPoInteractions?['Interactions']:[])],orders.map(o=>{
     const number = esc(o.number || 'Draft');
     const interactionLink = hasPoInteractions && isPoInteractionOrder(o)
      ? `<a class="button small ghost" href="#/${esc(orderInteractionRoute({po:o.id}))}" aria-label="PO interactions for ${number}">PO interactions</a>`
      : '';
     return row([
      `<a href="#/order/${encodeURIComponent(o.id)}">${number}</a>`,esc(o.status),dt(o.createdAt),
      ...(hasPoInteractions?[interactionLink]:[])
     ]);
    }))}
   </div>
   <div class="gap"></div>
   <details class="panel"><summary>Vendor change history</summary>
    ${table(['When','User','Change'],state.events.filter(x=>x.entityType==='vendor'&&x.entityId===v.id).slice().reverse().map(x=>row([dt(x.at),esc(x.actorName),esc(x.summary)])))}
   </details>`;
 }
 const checks=(kind,selected,cfg)=>`<fieldset><legend>${kind==='products'?'Product lines':'Component tags'}</legend>${cfg[kind].length?cfg[kind].map(t=>`<label class="vms-check"><input type="checkbox" name="${kind}" value="${esc(t.id)}" ${(selected||[]).includes(t.id)?'checked':''}> ${esc(t.name)}${t.active===false?' (inactive)':''}</label>`).join(''):'Add entries in VMS → Catalogues.'}</fieldset>`;
 const contactRow=(c={})=>`<div class="vms-contact form-grid">${field('contactName','Contact name',c.name||'')}${field('contactDesignation','Designation',c.designation||'')}${field('contactPhone','Phone',c.phone||'')}${field('contactEmail','Email',c.email||'','email')}${field('contactWechat','WeChat',c.wechat||'')}<small>Clear all fields to remove this contact.</small></div>`;
 const uploadField=()=>field('vmsFiles','Attachments (optional)','','file',{attrs:'multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.xlsx,.csv,.eml"',hint:'Up to 20 files, 50 MB per file. Photos and documents use protected Purchase storage.',full:true});
 function modal(type,d){const extra=pages.modal(type,d);if(extra)return extra;const {state}=ctx(),cfg=vmsConfig(state),v=vendors().find(v=>v.id===d.vendor),c=v?.crm||{};let title='',body='';if(type==='vms-profile'){profileBase=vmsProfileSnapshot(v);title='Vendor CRM profile';body=note('Company name, vendor code and commercial defaults stay in the shared Vendor master.')+`<div class="form-grid">${field('stageId','Sourcing stage',c.stageId||'','select',{options:opts(cfg.stages)})}${field('assignedToId','Purchase owner',c.assignedToId||'','select',{options:opts(state.users.filter(u=>u.active!==false&&['ADMIN','MANAGER','EXECUTIVE'].includes(u.role)&&host.scopeAllowed(u,'LAE_IMPORT')))})}${field('expoId','Expo / source',c.expoId||'','select',{options:opts(cfg.expos.map(e=>({...e,name:[e.name,e.edition,e.year].filter(Boolean).join(' ')})))})}${pages.profileFields(c,cfg)}${field('website','Website',c.website||'','url')}${field('city','City / district',c.city??v.city??'')}${field('region','State / region',c.region||'')}${field('country','Country',c.country??v.country??'')}${field('annualVolume','Annual production volume (units)',c.annualVolume||'','number',{attrs:'min="0" step="1"'})}${checks('products',c.products,cfg)}${checks('components',c.components,cfg)}${field('remarks','Remarks',c.remarks||'','textarea',{full:true})}</div><h3>Contacts</h3><div id="vms-contacts">${(c.contacts?.length?c.contacts:[{name:v.contact||'',phone:v.phone||'',email:v.email||'',wechat:v.wechat||''}]).map(contactRow).join('')}</div>${button('Add contact','vms-add-contact',{},'small ghost','plus')}`;
  }else if(type==='vms-evaluation'){title='Vendor evaluation';body=note('Rate available criteria from 1 to 5. Blank criteria are excluded; partial scores normalize the remaining weights. Purchase status is unchanged.')+`<div class="form-grid">${VMS_CRITERIA.map(([k,l,w])=>field(k,l+' ('+w+'%)',c.scores?.[k]??'','select',{options:['',1,2,3,4,5]})).join('')}${field('remarks','Evaluation notes',c.evaluationRemarks||'','textarea',{full:true})}</div>`;
  }else if(type==='vms-interaction'){
   title=d.visit==='true'?'Record visit':'Log interaction';
   body=`<div class="form-grid supplier-interaction-form">
    ${field('type','Interaction type',d.visit==='true'?'VISIT':'CALL','select',{options:VMS_INTERACTION_TYPES.map(value=>({value,label:interactionType(value)}))})}
    ${field('occurredAt','Interaction date',vmsBusinessDay(),'date',{required:true})}
    ${field('title','Title','','text',{full:true,attrs:'placeholder="e.g. Sample delivery confirmed"'})}
    ${field('notes','Notes','','textarea',{full:true,attrs:'rows="4" aria-describedby="supplier-notes-help"'})}
    <p id="supplier-notes-help" class="sub field full supplier-form-help">Include who you spoke with, what was agreed and who will act. Add notes or an attachment.</p>
    ${field('nextFollowUpAt','Next follow-up (optional)','','date',{full:true})}
    ${uploadField()}
   </div>`;
  }else if(type==='vms-followup'){const i=c.interactions?.find(i=>i.id===d.id);if(!i)return {title:'Interaction unavailable',body:'',submit:null};title='Update follow-up';body=field('nextFollowUpAt','Next follow-up',i.nextFollowUpAt,'date',{required:true})+field('completed','Status',i.completedAt?'true':'false','select',{options:[{value:'false',label:'Open'},{value:'true',label:'Completed'}]})+field('remarks','Update / completion notes','','textarea',{required:true});
  }else if(type==='vms-sample'){const s=c.samples?.find(s=>s.id===d.id)||{};title=d.id?'Edit sample':'Add sample';body=`<div class="form-grid">${field('name','Sample / component',s.name||'','text',{required:true})}${field('status','Sample status',s.status||'REQUESTED','select',{options:VMS_SAMPLE_STATUSES})}${field('price','Sample price',s.priceMinor==null?'':String(s.priceMinor/100),'number',{attrs:'min="0" step="0.01"'})}${field('currency','Currency',s.currency||'USD','select',{options:[{value:'USD',label:'USD'},{value:'CNY',label:'RMB (CNY)'},{value:'INR',label:'INR'}]})}${field('priceRemarks','Price notes',s.priceRemarks||'','textarea')}${field('qualityRemarks','Quality notes',s.qualityRemarks||'','textarea')}</div>`;
  }else if(type==='vms-document'){title='Add vendor photos / documents';body=field('typeId','Type','','select',{options:opts(cfg.photoTypes)})+field('caption','Caption')+uploadField();
  }else if(type==='vms-catalog-edit'){const t=cfg[d.kind]?.find(x=>x.id===d.id)||{};title=d.id?'Edit catalogue entry':'Add catalogue entry';body=field('name','Name',t.name||'','text',{required:true})+field('active','Availability',t.active===false?'false':'true','select',{options:[{value:'true',label:'Active'},{value:'false',label:'Inactive — keep existing links'}]});body+=pages.catalogFields(d,t,cfg);if(d.kind==='stages')body+=field('countsInSourcing','Sourcing pool',t.countsInSourcing?'true':'false','select',{options:[{value:'true',label:'Counts in sourcing'},{value:'false',label:'Outside sourcing pool'}]});if(d.kind==='expos')body+=`<div class="form-grid">${field('edition','Edition',t.edition||'')}${field('year','Year',t.year||'','number',{attrs:'min="1900" max="9999"'})}${field('city','City',t.city||'')}${field('country','Country',t.country||'')}${field('startDate','Start date',t.startDate||'','date')}${field('endDate','End date',t.endDate||'','date')}${field('notes','Notes',t.notes||'','textarea',{full:true})}</div>`;
  }return {title,body,sub:v?`${v.name} · ${v.code}`:'VMS catalogue',wide:true,submit:'Save'};
 }
 async function submit(type,d,form){if(await pages.submit(type,d))return;const data=new FormData(form),p=Object.fromEntries(data);p.vendorId=d.vendor;
  let commandType;
  if(type==='vms-profile'){commandType='VMS_SAVE_PROFILE';p.contacts=[...form.querySelectorAll('.vms-contact')].map(r=>({name:r.querySelector('[name=contactName]').value,designation:r.querySelector('[name=contactDesignation]').value,phone:r.querySelector('[name=contactPhone]').value,email:r.querySelector('[name=contactEmail]').value,wechat:r.querySelector('[name=contactWechat]').value})).filter(c=>Object.values(c).some(x=>x.trim()));p.products=data.getAll('products');p.components=data.getAll('components');}
  else if(type==='vms-evaluation'){commandType='VMS_SAVE_EVALUATION';p.scores=Object.fromEntries(VMS_CRITERIA.map(([k])=>[k,data.get(k)]));}
  else if(type==='vms-interaction'||type==='vms-document'){commandType=type==='vms-interaction'?'VMS_ADD_INTERACTION':'VMS_ADD_DOCUMENT';const files=[...form.querySelector('[name=vmsFiles]').files];if(files.length>20)throw new Error('Select at most 20 attachments.');if(type==='vms-document'&&!files.length)throw new Error('Choose at least one file.');if(type==='vms-interaction'&&!p.notes.trim()&&!files.length)throw new Error('Enter notes or attach evidence.');if(type==='vms-interaction')vmsInteractionDates(p);p.fileIds=await host.uploadMany(files);delete p.vmsFiles;}
  else if(type==='vms-followup'){commandType='VMS_UPDATE_FOLLOWUP';p.interactionId=d.id;p.completed=p.completed==='true';}
  else if(type==='vms-sample'){commandType='VMS_SAVE_SAMPLE';p.id=d.id;}
  else if(type==='vms-catalog-edit'){commandType='VMS_SAVE_CATALOG';p.id=d.id;p.kind=d.kind;p.active=p.active==='true';p.countsInSourcing=p.countsInSourcing==='true';}

  if(!ctx().sandbox&&(commandType==='VMS_SAVE_PROFILE'||commandType==='VMS_ADD_INTERACTION'&&!p.fileIds.length)){
   if(commandType==='VMS_SAVE_PROFILE'){for(const k of Object.keys(p))if(k!=='vendorId'&&!Object.hasOwn(profileBase,k))delete p[k];}
   const queued=await pages.outbox.enqueue(commandType,p,commandType==='VMS_SAVE_PROFILE'?profileBase:null,vendors().find(v=>v.id===p.vendorId)?.name||'Vendor');host.closeModal();host.render();host.toast(queued?'Saved on this browser. Check Pending Sync for progress.':'Saved and synced.');return;
  }
  return host.command(commandType,p);
 }
 async function action(a,d){if(await pages.action(a,d))return;if(a==='vms-tab'){tab=d.tab;query='';stage='';followStatus='';tagId='';tagKind='';page=1;host.navigate('vms/module/'+tab);}else if(a==='vms-filter'){tagKind=d.kind;tagId=d.id;query='';stage='';page=1;host.navigate('vms/module/vendors');}else if(a==='vms-page'){page+=Number(d.delta);host.render();}else if(a==='vms-add-contact'){const container=document.querySelector('#vms-contacts');if(container.children.length>=20)throw new Error('Use at most 20 contacts.');container.insertAdjacentHTML('beforeend',contactRow());container.lastElementChild.querySelector('input').focus();}else if(a==='vms-export'){const cfg=vmsConfig(ctx().state);if(tab==='followups')host.csv('VMS-followups.csv',['Vendor reference','Supplier','Due date','Status','Interaction'],vmsFollowups(filtered(),vmsBusinessDay()).filter(x=>!followStatus||x.status===followStatus).map(x=>[x.vendor.code,x.vendor.name,x.interaction.nextFollowUpAt,x.status,x.interaction.title||x.interaction.type]));else if(tab==='risk')host.csv('VMS-sourcing-risk.csv',['Type','Name','Suppliers','Active','Risk','Equal-share estimate (%)'],['products','components'].flatMap(kind=>vmsConcentration(vendors(),cfg,kind).map(r=>[kind,r.name,r.total,r.active,r.risk,r.total?r.equalShare:''])));else host.csv('VMS-vendors.csv',['Vendor reference','Supplier company','Primary contact','City','Country','Purchase status','Sourcing stage','Evaluation score','Grade','Rated criteria'],filtered().map(v=>{const e=vmsEvaluation(v.crm?.scores);return [v.code,v.name,v.crm?.contacts?.[0]?.name||v.contact,v.crm?.city||v.city,v.crm?.country||v.country,v.status,cfg.stages.find(x=>x.id===v.crm?.stageId)?.name,e.score,e.grade,e.count];}));}else host.showDialog(a,d);}
 function change(target){if(pages.change(target))return true;const id=target.id;if(id==='vms-module'){action('vms-tab',{tab:target.value});return true;}if(id==='vms-search')query=target.value;else if(id==='vms-stage')stage=target.value;else if(id==='vms-sort')sort=target.value;else if(id==='vms-follow-status')followStatus=target.value;else if(id==='vms-catalog')catalog=target.value;else return false;page=1;const pos=target.selectionStart;host.render();const next=document.getElementById(id);next?.focus();if(id==='vms-search'&&pos!=null)next.setSelectionRange(pos,pos);return true;}
 return {render,modal,submit,action,change,navigation:pages.navigation,start:()=>pages.outbox.sync()};
}
