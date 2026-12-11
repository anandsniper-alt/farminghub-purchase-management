import {scopeAllowed} from '../shared/domain.mjs';
import {domesticIsAssembly} from '../shared/domestic.mjs';
let purchaseDrawerInstalled=false;
/** One DOM-only drawer controller for every shell; never rerender an editable page. */
function installPurchaseDrawer(){
 if(purchaseDrawerInstalled||typeof document==='undefined'||typeof window==='undefined'||typeof MutationObserver==='undefined'||!document.querySelector('#app'))return;
 purchaseDrawerInstalled=true;
 let side=null,toggle=null,pinned=false,opened=false,hovering=false,closeTimer=null;
 const finePointer=()=>window.matchMedia('(hover: hover) and (pointer: fine)').matches;
 const clearClose=()=>{if(closeTimer!==null){clearTimeout(closeTimer);closeTimer=null;}};
 const inDrawer=target=>target instanceof Element&&(side?.contains(target)||toggle?.contains(target));
 const modalOpen=()=>Boolean(document.querySelector('dialog[open],#modal-root .modal'));
 function sync(){
  if(!side||!toggle)return;
  const bottom=toggle.closest('.topbar')?.getBoundingClientRect().bottom||76;
  document.body.style.setProperty('--fh-drawer-top',Math.max(0,Math.ceil(bottom))+'px');
  side.classList.toggle('open',opened);side.inert=!opened;side.setAttribute('aria-hidden',String(!opened));
  toggle.setAttribute('aria-expanded',String(opened));toggle.setAttribute('aria-controls',side.id);toggle.setAttribute('aria-label',pinned?'Close navigation':'Open navigation');
  let scrim=document.querySelector('[data-purchase-drawer-scrim]');
  if(opened&&!scrim){scrim=document.createElement('button');scrim.type='button';scrim.className='nav-scrim purchase-drawer-scrim';scrim.dataset.purchaseDrawerScrim='';scrim.setAttribute('aria-label','Close navigation');scrim.tabIndex=-1;side.after(scrim);}
  if(!opened)scrim?.remove();
 }
 function close(restore=false){clearClose();const hadFocus=side?.contains(document.activeElement);pinned=false;opened=false;hovering=false;sync();if(restore||hadFocus)toggle?.focus({preventScroll:true});}
 function show(pin=false,keyboard=false){if(!side||modalOpen())return;clearClose();pinned=pin||pinned;opened=true;sync();if(keyboard)(side.querySelector('.nav-link:not(:disabled),a[href],button:not(:disabled)'))?.focus({preventScroll:true});}
 function scheduleClose(){clearClose();closeTimer=setTimeout(()=>{closeTimer=null;if(!pinned&&!hovering&&!side?.contains(document.activeElement))close();},220);}
 function attach(){
  const next=document.querySelector('.module-sidebar'),button=document.querySelector('.topbar .mobile-toggle');
  document.body.classList.toggle('fh-drawer-shell',Boolean(next&&button));
  if(next!==side||button!==toggle){clearClose();side=next;toggle=button;pinned=false;opened=false;hovering=false;document.querySelectorAll('[data-purchase-drawer-scrim]').forEach(el=>el.remove());if(side&&!side.id)side.id='purchase-navigation';sync();}
 }
 document.addEventListener('pointerover',event=>{if(event.pointerType!=='mouse'||!finePointer()||!inDrawer(event.target))return;hovering=true;clearClose();if(toggle?.contains(event.target))show();},true);
 document.addEventListener('pointerout',event=>{if(event.pointerType!=='mouse'||!inDrawer(event.target))return;if(inDrawer(event.relatedTarget))return;hovering=false;scheduleClose();},true);
 document.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target:null;if(!target)return;
  if(toggle?.contains(target)){event.preventDefault();event.stopImmediatePropagation();if(pinned)close(true);else show(true,event.detail===0);return;}
  if(target.closest('[data-purchase-drawer-scrim],.drawer-close')){event.preventDefault();event.stopImmediatePropagation();close(true);return;}
  if(!opened)return;
  if(!side?.contains(target)){close(false);return;}
  if(target.closest('[data-action="nav"],a[href]'))close(false);
 },true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&opened&&!modalOpen()){event.preventDefault();event.stopImmediatePropagation();close(true);}},true);
 document.addEventListener('focusin',event=>{if(opened&&!inDrawer(event.target))close(false);},true);
 document.addEventListener('focusout',event=>{if(inDrawer(event.target)&&!inDrawer(event.relatedTarget)&&!pinned)scheduleClose();},true);
 document.addEventListener('change',event=>{if(event.target?.id==='module-select')close(false);},true);
 window.addEventListener('hashchange',()=>close(false));window.addEventListener('resize',()=>{sync();requestAnimationFrame(sync);});
 new MutationObserver(attach).observe(document.querySelector('#app'),{childList:true,subtree:true});attach();
}
/** Presentation hierarchy only. Existing routes and server scopes stay authoritative. */
export function moduleDestination(to){const path=to==='lae-sales-analytics'?'/lae-analytics/':to==='price-workings'?'/price-workings/':to==='bom-management'?'/bom/':to==='production-stock'?'/production/':to==='monthly-planning'?'/planning/':to==='implements-purchase'?'/implements/#/models':'/#/'+to;return typeof location!=='undefined'&&location.protocol==='file:'?'https://purchase.dvjassociates.com'+path:path;}
const localHash=value=>typeof value==='string'&&/^#\/[a-z][a-z0-9-]*(?:[/?][^\u0000-\u001f]*)?$/.test(value);
function backScreen(hash){
 const [path,query]=hash.split('?');
 if(path==='#/vms/module/order-interactions')return path+'|'+(new URLSearchParams(query).get('po')||'');
 return ['#/orders','#/tasks','#/vms/module/interactions'].includes(path)?path:hash;
}
// Keep only routes visited in this signed-in tab. A direct link uses the page's parent.
export function createPurchaseBackTrail(){
 let actor,current,parents=[],pending;
 const visited=new Map(),limit=40;
 function reset(){actor=current=pending=null;parents=[];visited.clear();}
 function observe(user,hash,label,key){
  if(actor!==user){reset();actor=user;}
  if(!localHash(hash))hash='#/home';
  const screen=backScreen(hash),saved=key&&visited.get(key);
  if(pending?.hash===hash)parents=pending.parents;
  else if(saved?.screen===screen)parents=saved.parents;
  else if(current&&current.screen!==screen){
   parents=parents.at(-1)?.hash===hash?parents.slice(0,-1):[...parents,current].slice(-limit);
  }
  pending=null;
  current={hash,label,screen,key};
  if(key){visited.set(key,{screen,parents});if(visited.size>limit*2)visited.delete(visited.keys().next().value);}
 }
 function target(fallback){const to=parents.at(-1)||fallback;return to&&localHash(to.hash)&&to.hash!==current?.hash?to:null;}
 function back(browser,hash){
  if(!localHash(hash))return;
  const previous=parents.at(-1),matched=previous?.hash===hash;
  pending={hash,parents:matched?parents.slice(0,-1):[]};
  const nav=browser.navigation,entry=matched&&previous.key&&nav?.entries().find(e=>e.key===previous.key);
  if(entry?.sameDocument&&entry.index<nav.currentEntry.index&&new URL(entry.url).hash===hash){
   browser.history.go(entry.index-nav.currentEntry.index);
  }else browser.location.replace(hash);
 }
 return {observe,target,back,reset};
}
export function createNavigation(host){
 installPurchaseDrawer();
 const backTrail=createPurchaseBackTrail();
 const {icon,esc,head,button}=host,ctx=host.context;
 const divisions=[['lae-import','LAE Import Order Management','overview','LAE_IMPORT'],['lae-domestic','LAE Domestic','domestic/models','LAE_DOMESTIC']];
 const laeModules=[
  ['orders','LAE Purchase Order Module','orders','Purchase orders, production, QC and the order timeline.','LAE_IMPORT','operations'],
  ['payments','Import Payments','money','Verify PIs, record payments and reconcile bank references.','LAE_IMPORT','operations'],
  ['tasks','Order Follow-up','clock','Track supplier follow-ups, owners and due dates.','LAE_IMPORT','operations'],
  ['scm','SCM','ship','Commercial invoices, loading, RO tracking and arrival costing.','LAE_IMPORT','operations'],
  ['lae-plm','PLM','box','Forecast models, specifications, tasks and product complaints.','LAE_IMPORT','products'],
  ['domestic/models','Domestic','box','Milking machine BOMs, suppliers, price lists and purchase orders.','LAE_DOMESTIC','products'],
  ['purchase-analytics','Purchase Analytics','money','Stock aging, current stock costs, landing prices and RO costings.','LAE_IMPORT','analytics'],
  ['lae-sales-analytics','Sales Analytics','grid','Sales performance, stock coverage and purchase requirements.',null,'analytics'],
 ];
 const work=[['overview','Overview','grid'],['orders','Order pipeline','orders'],['flow-map','Purchase flow map','grid'],['documents','QC & documents','file']];
 const paymentPages=[['payments','Payment reconciliation','money'],['payment-planner','Payment planner','calendar']];
 const scmPages=[['scm','Invoices & RO tracking','ship'],['loading','Loading plans','box'],['shipments','Earlier shipments & freight rates','ship']];
 const domesticPages=[['models','Model BOMs','box'],['sets','Assembly BOMs','box'],['items','Item Master','orders'],['vendors','Supplier master','users'],['prices','Price lists','money'],['orders','Purchase orders','orders']];
 const purchaseReports=[['stock-aging','Stock Aging','clock','Age buckets, stock values and division allocations.'],['current-stock-costing','Current stock costing','money','Closing stock by item, barcode and warehouse.'],['landing-prices','Landing prices','money','Purchase prices and landed cost comparisons.'],['ro-costings','RO costings','money','RO-wise landed costs and supporting workings.']];
 const masters=[['vendors','Vendor master','users'],['items','Item master','orders'],['prices','Supplier price lists','money'],['plm','Product Lifecycle (PLM)','box']];
 const activeView=()=>ctx().ui.view==='payment-planner'?'payments':ctx().ui.view==='order'?'orders':ctx().ui.view==='product'?'plm':ctx().ui.view;
 function area(){
  const {view}=ctx().ui;
  if(!canAccessView(view))return 'home';
  if(['lae-plm','plm','product','plm-improvements','plm-complaints'].includes(view))return 'plm';
  if(scmPages.some(([id])=>id===view))return 'scm';
  if(['payments','payment-planner'].includes(view))return 'import-payments';
  if(view==='tasks')return 'order-follow-up';
  if(view==='lae-sales-analytics')return 'analytics';
  if(view==='purchase-analytics'||purchaseReports.some(([id])=>id===view))return 'purchase-analytics';
  if(['bom-management','production-stock'].includes(view))return 'production';
  if(['vms','domestic'].includes(view))return view;
  if(['implements','order-management'].includes(view)||[...work,...masters].some(([id])=>id===activeView()))return 'orders';
  return 'home';
 }
 const allowedScope=scope=>(globalThis.window?.FH_APP_MODE!=='implements'||['IMPLEMENTS_DOMESTIC','BOM_MANAGEMENT','PRODUCTION_MANAGEMENT','IMPLEMENTS_PLANNING'].includes(scope))&&scopeAllowed(ctx().user,scope);
 const laeImportAllowed=()=>allowedScope('LAE_IMPORT');
 const laeDomesticAllowed=()=>allowedScope('LAE_DOMESTIC');
 const laeAllowed=()=>laeImportAllowed()||laeDomesticAllowed();
 const visibleDivisions=()=>divisions.filter(([, , ,scope])=>allowedScope(scope));
 const visibleLaeModules=()=>laeModules.filter(([,,,,scope])=>scope?allowedScope(scope):laeAllowed());
 function domesticLocation(){
  const {ui,state}=ctx(),id=ui.orderId||'models';
  if(domesticPages.some(([to])=>to===id))return {section:id};
  if(id.startsWith('po-')){
   const order=state?.domesticOrders?.find(o=>o.id===id.slice(3));
   return {section:'orders',detail:order?.number||'Purchase order'};
  }
  const model=state?.domesticModels?.find(m=>m.id===id),bom=state?.domesticBoms?.find(b=>b.id===id);
  return {section:domesticIsAssembly(bom)?'sets':'models',detail:model?.code||bom?.code};
 }
 const utilityAllowed=()=>['ADMIN','MANAGER','EXECUTIVE','PRODUCT_MANAGER','VIEWER'].includes(ctx().user?.role)&&allowedScope('UTILITY_DOMESTIC');
 const bomAllowed=()=>allowedScope('BOM_MANAGEMENT');
 const productionAllowed=()=>allowedScope('PRODUCTION_MANAGEMENT');
 const purchaseAllowed=()=>allowedScope('IMPLEMENTS_DOMESTIC');
 const planningAllowed=()=>allowedScope('IMPLEMENTS_PLANNING')||['ADMIN','MANAGER'].includes(ctx().user?.role)&&purchaseAllowed();
 const implementsAllowed=()=>purchaseAllowed()||bomAllowed()||productionAllowed()||planningAllowed();
 const showImplementsDivision=()=>globalThis.window?.FH_APP_MODE!=='purchase'&&implementsAllowed();
 const nav=(to,label,ic,active=false)=>'<button type="button" class="nav-link '+(active?'active':'')+'" data-action="nav" data-to="'+to+'"'+(active?' aria-current="page"':'')+'>'+icon(ic,16)+'<span>'+esc(label)+'</span></button>';
 const divisionLinks=()=>'<div class="nav-label">Divisions</div>'+(laeAllowed()?nav('division/lae','LAE Division','box',ctx().ui.view==='division'&&ctx().ui.orderId==='lae'):'')+(showImplementsDivision()?nav('division/implements','Implements Division','box',ctx().ui.view==='division'&&ctx().ui.orderId==='implements'):'');
 function sidebar(){const {ui}=ctx(),section=area();let inside=divisionLinks();
  const laeBack=nav('division/lae','LAE Division','arrow');
  if(laeAllowed()&&(ui.view==='division'&&ui.orderId==='lae'||ui.view==='order-management'&&ui.orderId!=='implements'))inside='<div class="nav-section-title">LAE Division</div>'+visibleLaeModules().map(([to,label,ic])=>nav(to,label,ic)).join('');
  if(section==='orders'&&laeImportAllowed()&&!['order-management','implements'].includes(ui.view))inside=laeBack+'<div class="nav-section-title">LAE Import Orders</div>'+work.map(([to,label,ic])=>nav(to,label,ic,activeView()===to)).join('')+nav('vms','Vendor Management System','users')+'<details class="nav-catalogues" '+(masters.some(([id])=>id===activeView())?'open':'')+'><summary>Master data & products</summary>'+masters.map(([to,label,ic])=>nav(to,label,ic,activeView()===to)).join('')+'</details>';
  if(section==='scm')inside=laeBack+'<div class="nav-section-title">SCM</div>'+scmPages.map(([to,label,ic])=>nav(to,label,ic,ui.view===to)).join('');
  if(section==='import-payments')inside=laeBack+'<div class="nav-section-title">Import Payments</div>'+paymentPages.map(([to,label,ic])=>nav(to,label,ic,ui.view===to)).join('');
  if(section==='order-follow-up')inside=laeBack+'<div class="nav-section-title">Order Follow-up</div>'+nav('tasks','Follow-up worklist','clock',ui.view==='tasks');
  if(section==='plm')inside=laeBack+'<div class="nav-section-title">PLM</div>'+(ctx().plmImprovementsDemo?nav('plm-improvements','Task Manager','clock',ui.view==='plm-improvements'):'')+nav('lae-plm','Forecast models','grid',ui.view==='lae-plm')+nav('plm','Technical products','box',activeView()==='plm')+nav('plm-complaints','Product complaints','alert',ui.view==='plm-complaints');
  if(section==='purchase-analytics')inside=laeBack+nav('purchase-analytics','Purchase Analytics','grid',ui.view==='purchase-analytics')+purchaseReports.map(([to,label,ic])=>nav(to,label,ic,ui.view===to)).join('');
  if(ui.view==='implements')inside=nav('division/implements','Implements Division','arrow')+'<div class="nav-section-title">Implements purchase</div>'+(host.implementsSections||[]).map(([to,label,ic])=>nav('implements/'+to,label,ic,ui.orderId===to)).join('');
  if(section==='domestic'){
   const current=domesticLocation().section;
   inside=laeBack+'<div class="nav-section-title">LAE Domestic</div>'+domesticPages.map(([to,label,ic])=>nav('domestic/'+to,label,ic,current===to)).join('');
  }
  if(ui.view==='bom-management')inside=nav('division/implements','Implements Division','arrow')+'<div class="nav-section-title">BOM & Syntax</div>'+(host.bomSections||[]).map(([to,label,ic])=>nav('bom-management/'+to,label,ic,ui.orderId===to)).join('');
  if(ui.view==='production-stock')inside=nav('division/implements','Implements Division','arrow')+'<div class="nav-section-title">Production & Stock</div>'+(host.productionSections||[]).map(([to,label,ic])=>nav('production-stock/'+to,label,ic,ui.orderId===to)).join('');
  if(ui.view==='monthly-planning')inside=nav('division/implements','Implements Division','arrow')+'<div class="nav-section-title">Monthly plans</div>'+(host.planningSections||[]).map(([to,label,ic])=>nav('monthly-planning/'+to,label,ic,ui.orderId===to)).join('');
  if(section==='analytics')inside=laeBack+'<div class="nav-section-title">Sales Analytics</div>'+(host.analyticsSections||[]).map(([to,label,ic])=>nav('lae-sales-analytics/'+to,label,ic,(ui.orderId||'overview')===to)).join('');
  if(ui.view==='price-workings')inside='<div class="nav-section-title">Price list workings</div>'+nav('price-workings','Utility price','money',true);
  if(section==='vms')inside=nav('orders','Orders','arrow')+'<div class="nav-section-title">Vendor workspace</div>'+host.vmsNavigation();
  const options=(utilityAllowed()?'<optgroup label="Price list workings"><option value="price-workings">Utility price</option></optgroup>':'')+(laeAllowed()?'<optgroup label="LAE Division"><option value="division/lae">All LAE modules</option>'+visibleLaeModules().map(([to,label])=>'<option value="'+to+'">'+esc(label)+'</option>').join('')+'</optgroup>':'')+(showImplementsDivision()?'<optgroup label="Implements Division"><option value="division/implements">All Implements modules</option>'+(purchaseAllowed()?'<option value="implements-purchase">Rotavator purchasing</option>':'')+(bomAllowed()?'<option value="bom-management">BOM &amp; Syntax</option>':'')+(productionAllowed()?'<option value="production-stock">Production &amp; Stock</option>':'')+(planningAllowed()?'<option value="monthly-planning">Monthly plan entry</option>':'')+'</optgroup>':'');
  const sectionLabel={vms:'VMS sections',scm:'SCM sections',plm:'PLM sections',orders:'Orders sections','import-payments':'Import Payments sections','order-follow-up':'Order Follow-up sections',domestic:'Domestic sections','purchase-analytics':'Purchase Analytics sections',analytics:'Sales Analytics sections'};
  return '<aside id="purchase-navigation" class="sidebar module-sidebar" inert aria-hidden="true"><button type="button" class="brand brand-logo-block brand-home" data-action="nav" data-to="home" aria-label="Farming Hub home"><div class="brand-logo-shell"><img class="brand-logo" src="'+host.logo+'" alt="Farming Hub"></div></button><nav class="module-navigation" aria-label="'+(ui.view==='implements'?'Implements sections':sectionLabel[section]||'Workspace')+'">'+inside+'</nav><div class="sidebar-bottom">'+nav('settings','Users & settings','settings',ui.view==='settings')+nav('versions','Version & edit log','history',ui.view==='versions')+'<div class="module-switcher"><label for="module-select">Modules</label><select id="module-select"><option value="" selected disabled>Select module...</option>'+options+'</select></div></div></aside>';
 }
 function card(title,description,to,ic,{pending=false,hub=false}={}){
  const external=['lae-sales-analytics','price-workings','bom-management','production-stock','monthly-planning','implements-purchase'].includes(to);
  const href=external&&!(to==='lae-sales-analytics'&&ctx().sandbox)?moduleDestination(to):'#/'+to;
  const state=hub?'':'<span class="module-card-state">'+(pending?'Pending development':'Open '+(to.startsWith('division/')?'division':'module')+' '+icon('arrow',14))+'</span>';
  const id='hub-module-'+to.replaceAll('/','-');
  const label=hub?' aria-label="'+esc(title)+'" aria-describedby="'+id+'-description"':'';
  return '<a class="module-card '+(pending?'pending':'')+'" href="'+href+'"'+label+'><span class="module-card-icon">'+icon(ic,24)+'</span>'+
   '<div class="module-card-copy"><h2>'+esc(title)+'</h2>'+
   '<p'+(hub?' id="'+id+'-description"':'')+'>'+esc(description)+'</p>'+state+'</div>'+
   (hub?'<span class="hub-card-arrow" aria-hidden="true">'+icon('arrow',18)+'</span>':'')+'</a>';
 }
 const hubCard=([to,title,ic,description])=>card(title,description,to,ic,{hub:true});
 function hubGroup(id,label,entries){
  if(entries.length===0)return '';
  return '<section class="hub-section" aria-labelledby="hub-'+id+'"><p id="hub-'+id+'" class="hub-section-title">'+esc(label)+'</p>'+
   '<div class="module-cards">'+entries.map(hubCard).join('')+'</div></section>';
 }
 function home(){
  const entries=[];
  if(laeAllowed())entries.push(['division/lae','LAE Division','orders',laeImportAllowed()?'Purchase orders, shipments, products and reporting.':'Domestic purchasing and sales analytics.']);
  if(showImplementsDivision()){
   const destinations=[
    [purchaseAllowed(),'Rotavator purchasing'],[bomAllowed(),'BOM & Syntax'],
    [productionAllowed(),'Production & Stock'],[planningAllowed(),'Monthly plan entry'],
   ];
   entries.push(['division/implements','Implements Division','box',destinations.filter(([allowed])=>allowed).map(([,label])=>label).join(' · ')]);
  }
  if(utilityAllowed())entries.push(['price-workings','Price list workings','money','Review Utility costs by supplier, item, batch or barcode.']);
  const workspaces=entries.length?'<div class="module-cards">'+entries.map(hubCard).join('')+'</div>':'<p>Your account has no workspaces assigned.</p>';
  return '<div class="purchase-hub purchase-hub-home"><div class="hub-heading">'+head('Farming Hub','Your workspace','')+'</div>'+workspaces+'</div>';
 }
 function divisionHub(id=ctx().ui.orderId){
  if(id==='implements'&&globalThis.window?.FH_APP_MODE==='purchase'&&implementsAllowed())return head('Farming Hub','Implements has moved','Use the separate Implements site for purchasing, BOMs, production and planning.')+'<a class="button primary" href="https://implements.dvjassociates.com/">Open Implements site</a>';
  const lae=id==='lae',allowed=lae?laeAllowed():id==='implements'&&implementsAllowed();
  if(!allowed)return head('Farming Hub','Division unavailable','Your account does not have access to this division.',button('Home','nav',{to:'home'},'ghost','arrow'));
  if(lae){
   const modules=visibleLaeModules();
   const groups=[['operations','Purchase operations'],['products','Products'],['analytics','Analytics']];
   return '<div class="purchase-hub"><div class="hub-heading">'+head('Farming Hub','LAE Division','')+'</div>'+
    groups.map(([id,label])=>hubGroup(id,label,modules.filter(entry=>entry[5]===id))).join('')+'</div>';
  }
  return head('Farming Hub','Implements Division','Choose a module.')+'<div class="module-cards">'+(purchaseAllowed()?card('Rotavator purchasing','Purchase prices, monthly MRP, costing and supplier purchase orders.','implements-purchase','money'):'')+(bomAllowed()?card('BOM & Syntax','Model definitions, component quantities and fabrication checks.','bom-management','box'):'')+(productionAllowed()?card('Production & Stock','Material issue, finished machines and serial tracking.','production-stock','box'):'')+(planningAllowed()?card('Monthly plan entry','Submit monthly machine plans and track purchase approval. No costs.','monthly-planning','clock'):'')+'</div>';
 }
 function purchaseAnalyticsHub(){
  if(!laeImportAllowed())return head('LAE Division','Module unavailable','Your account does not have access to this module.',button('LAE Division','nav',{to:'division/lae'},'ghost','arrow'));
  return '<div class="purchase-hub"><div class="hub-heading">'+head('LAE Division','Purchase Analytics','')+'</div>'+
   hubGroup('stock','Stock',purchaseReports.slice(0,2))+hubGroup('landed-cost','Landed cost',purchaseReports.slice(2))+'</div>';
 }
 function orderHub(){if(ctx().ui.orderId==='implements')return divisionHub('implements');if(!laeAllowed())return divisionHub('lae');const division=divisions.find(([id])=>id===ctx().ui.orderId);if(division&&!allowedScope(division[3]))return head('Order Management','Module unavailable','Your account does not have access to this module.',button('Home','nav',{to:'home'},'ghost','arrow'));if(division&&division[0]==='lae-domestic')return head('Order Management','LAE Domestic','')+card('Milking machines','Model BOMs and component Item Master.','domestic/models','box');if(division&&division[0]!=='lae-import')return head('Order Management',division[1],'',button('All categories','nav',{to:'order-management'},'ghost','arrow'))+'<div class="division-pending panel"><span class="module-card-icon">'+icon('clock',24)+'</span><h2>Pending development</h2><p>This division is not available yet.</p>'+button('Open LAE Import','nav',{to:'overview'},'primary','arrow')+'</div>';return head('LAE Division','LAE Purchase Order Module','Orders and supply-chain coordination.')+'<div class="module-cards division-cards">'+visibleDivisions().map(([id,label,to])=>card(label,id==='lae-domestic'?'Milking machines - items & BOMs':to?'Masters, supplier sourcing, purchase orders, production and QC.':'',to||'order-management/'+id,to?'box':'clock',{pending:!to})+(id==='lae-import'?card('LAE Import SCM','Commercial invoices, loading plans, RO tracking, India arrival and cost capture.','scm','ship'):'')).join('')+'</div>';}
 function breadcrumbParts(last){if(!canAccessView())return [['home','Farming Hub'],[null,'Module unavailable']];const {ui}=ctx(),section=area(),parts=[['home','Farming Hub']],implementsView=['implements','bom-management','production-stock','monthly-planning'].includes(ui.view)||ui.view==='order-management'&&ui.orderId==='implements';
  if(ui.view==='division')last=ui.orderId==='lae'?'LAE Division':'Implements Division';
  else if(implementsView){parts.push(['division/implements','Implements Division']);if(ui.view==='implements')parts.push(['implements-purchase','Rotavator purchasing']);else if(ui.view==='bom-management')parts.push(['bom-management','BOM & Syntax']);else if(ui.view==='production-stock')parts.push(['production-stock','Production & Stock']);else if(ui.view==='monthly-planning')parts.push(['monthly-planning','Monthly plan entry']);else last='Implements Division';}
  else if(section==='analytics'){parts.push(['division/lae','LAE Division']);last='Sales Analytics';}
  else if(section==='scm'){parts.push(['division/lae','LAE Division'],['scm','SCM']);if(ui.view==='scm')last='SCM';}
  else if(section==='import-payments'){parts.push(['division/lae','LAE Division'],['payments','Import Payments']);if(ui.view==='payment-planner')last='Payment planner';else if(ctx().ui.paymentOrderId)last='Order payment details';}
  else if(section==='order-follow-up'){parts.push(['division/lae','LAE Division'],['tasks','Order Follow-up']);last='Order Follow-up';}
  else if(section==='plm'){parts.push(['division/lae','LAE Division'],['lae-plm','PLM']);if(ui.view==='lae-plm')last='PLM';if(ui.view==='product')parts.push(['plm','Technical products']);}
  else if(section==='purchase-analytics'){parts.push(['division/lae','LAE Division'],['purchase-analytics','Purchase Analytics']);if(ui.view==='purchase-analytics')last='Purchase Analytics';}
  else if(section==='domestic'){
   const {section:page,detail}=domesticLocation();
   const [,label]=domesticPages.find(([to])=>to===page);
   parts.push(['division/lae','LAE Division'],['domestic/models','Domestic']);
   if(page!=='models')parts.push(['domestic/'+page,label]);
   last=detail||label;
  }
  else if(ui.view==='price-workings')parts.push(['price-workings','Price list workings']);
  else if(section==='orders'){
   parts.push(['division/lae','LAE Division']);
   if(ui.view==='order-management')last=divisions.find(([id])=>id===ui.orderId)?.[1]||'LAE Purchase Order Module';
   else{parts.push(['orders','Orders']);if(ui.view==='orders')last='Orders';}
  }
  else if(section==='vms'&&ui.vmsPage==='order-interactions'){
   parts.push(['division/lae','LAE Division'],['tasks','Order Follow-up']);last='Supplier interactions by PO';
   const query=new URLSearchParams(globalThis.location?.hash.split('?')[1]);
   if(query.get('po')){query.delete('po');parts.push(['vms/module/order-interactions'+(query.size?'?'+query:''),last]);last='PO conversation';}
  }else if(section==='vms'){parts.push(['division/lae','LAE Division'],['orders','Orders'],['vms','Vendor Management System']);if(ui.vmsPage==='interactions')last='Supplier-wide interactions';else if(ui.orderId&&last==='Vendor Management System')last='Supplier profile';}
  if(ui.view!=='home'&&last!==parts.at(-1)[1])parts.push([null,last]);return parts;
 }
 function breadcrumb(last,parts=breadcrumbParts(last)){
  const external=['price-workings','implements','bom-management','production-stock','monthly-planning'].includes(ctx().ui.view);
  return '<div class="breadcrumb">'+parts.map(([to,title],i)=>(i?icon('chevron',11):'')+(to&&i<parts.length-1?'<a href="'+esc(['price-workings','implements-purchase','bom-management','production-stock'].includes(to)?moduleDestination(to):(external?'/#/':'#/')+to)+'">'+esc(title)+'</a>':'<b>'+esc(title)+'</b>')).join('')+'</div>';
 }
 function headerNavigation(last){
  const {user,ui}=ctx(),parts=breadcrumbParts(last),parent=parts.at(-2),hash=location.hash||'#/home';
  backTrail.observe(user.id,hash,parts.at(-1)[1],window.navigation?.currentEntry?.key);
  let fallback=parent&&{hash:'#/'+parent[0],label:parent[1]};
  if(ui.view==='order'&&fallback?.hash==='#/orders'){
   const from=new URLSearchParams(new URLSearchParams(hash.split('?')[1]).get('from')||'');
   if(from.size)fallback={...fallback,hash:'#/orders?'+from};
  }
  const to=backTrail.target(fallback),label=to?esc('Back to '+to.label):'';
  return (to?'<a class="button purchase-header-back" href="'+esc(to.hash)+'" data-action="purchase-header-back" aria-label="'+label+'" title="'+label+'"><span aria-hidden="true">←</span> Back</a>':'')+breadcrumb(last,parts);
 }
 function canAccessView(view=ctx().ui.view){
  if(view==='division')return ctx().ui.orderId==='lae'?laeAllowed():ctx().ui.orderId==='implements'&&implementsAllowed();
  if(view==='order-management')return ctx().ui.orderId==='implements'?implementsAllowed():ctx().ui.orderId==='lae-import'?laeImportAllowed():ctx().ui.orderId==='lae-domestic'?laeDomesticAllowed():laeAllowed();
  if(view==='lae-sales-analytics')return laeAllowed();
  if(view==='domestic')return laeDomesticAllowed();
  if(view==='lae-plm'||view==='plm-complaints')return laeImportAllowed();
  if(view==='plm-improvements')return Boolean(ctx().plmImprovementsDemo&&laeImportAllowed());
  if(view==='price-workings')return utilityAllowed();
  if(scmPages.some(([id])=>id===view))return laeImportAllowed();
  if(view==='purchase-analytics'||purchaseReports.some(([id])=>id===view))return laeImportAllowed();
  if(view==='vms'||['order','product','payment-planner','payments','tasks',...work.map(([id])=>id),...masters.map(([id])=>id)].includes(view))return laeImportAllowed();
  return true;
 }
 function plmParentLink(){
  if(area()!=='plm')return '';
  const {view}=ctx().ui;
  let parent='lae-plm',label='PLM';
  if(view==='lae-plm'){parent='division/lae';label='LAE Division';}
  if(view==='product'){parent='plm';label='Technical products';}
  return '<nav aria-label="PLM navigation"><a class="button small ghost" href="#/'+parent+'"><span aria-hidden="true">←</span> Back to '+label+'</a></nav>';
 }
 function paymentSections(){
  if(!['payments','payment-planner'].includes(ctx().ui.view)||!laeImportAllowed())return '';
  return '<nav class="tabs" aria-label="Import Payments sections">'+[['payments','Payment reconciliation'],['payment-planner','Payment planner']].map(([to,label])=>'<button type="button" class="tab '+(ctx().ui.view===to?'active':'')+'" data-action="nav" data-to="'+to+'"'+(ctx().ui.view===to?' aria-current="page"':'')+'>'+label+'</button>').join('')+'</nav>';
 }
 const showImportTools=()=>area()==='orders'&&!['order-management','implements'].includes(ctx().ui.view);
 return {sidebar,home,divisionHub,orderHub,purchaseAnalyticsHub,breadcrumb,headerNavigation,goBack:hash=>backTrail.back(window,hash),resetBack:backTrail.reset,area,canAccessView,paymentSections,plmParentLink,showImportTools};
}
