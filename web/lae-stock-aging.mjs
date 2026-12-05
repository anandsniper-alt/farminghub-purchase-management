import {assertLaeStockAccess} from '../shared/lae-stock-costing.mjs';
import {LAE_AGING_ALLOCATION_QUERY_KEYS,LAE_AGING_DIVISIONS,LAE_AGING_STOCK_GROUPS,queryLaeAgingAllocation} from '../shared/lae-stock-aging-allocation.mjs';

export function createLaeStockAgingUI(host){
 const {context,api,esc,field,button,head,note,render,navigate,showDialog,renderModal=render}=host;
 let cache=null,cacheKey='',loadingKey='',error='',sequence=0,focus='',focusQuery='',detail=null,detailError='',detailLoading=false,detailSequence=0,detailQuery=null,moreFiltersOpen=null,companionOpen=false,companionLinksOpen=false;
 let disclosureOverride;
 const qty=v=>Number(v||0).toLocaleString('en-IN',{maximumFractionDigits:4});
 const money=v=>v==null?'Pending':Number(v).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
 const query=()=>Object.fromEntries([...new URLSearchParams((location.hash||'').split('?')[1]||'')].filter(([k])=>LAE_AGING_ALLOCATION_QUERY_KEYS.includes(k)));
 const qs=q=>{const p=new URLSearchParams();for(const k of LAE_AGING_ALLOCATION_QUERY_KEYS)if(q[k]!=null&&q[k]!=='')p.set(k,q[k]);return p.toString();};
 const key=()=>JSON.stringify([context().user?.id,context().user?.role,context().user?.scopes])+'|'+qs(query());
 function rememberDisclosures(queryString){
  if(typeof document==='undefined')return;
  if(queryString!==undefined&&document.querySelector('#stock-aging-filter')?.dataset?.agingQuery!==queryString)return;
  moreFiltersOpen=document.querySelector('.aging-more-filters')?.open??moreFiltersOpen;
  companionOpen=document.querySelector('.aging-companions')?.open??companionOpen;
  companionLinksOpen=document.querySelector('.aging-companion-links')?.open??companionLinksOpen;
 }
 function go(q,target='',discloseFilters){
  rememberDisclosures();
  disclosureOverride=discloseFilters;
  focus=target;focusQuery=qs(q);detail=null;detailSequence++;
  navigate('stock-aging'+(focusQuery?'?'+focusQuery:''));
 }
 const getReport=q=>context().sandbox?Promise.resolve(globalThis.FH_LAE_AGING_SNAPSHOT?queryLaeAgingAllocation(globalThis.FH_LAE_AGING_SNAPSHOT,q):{snapshot:null,facets:{},summary:[],groups:[]}):api('/lae-stock-aging?'+qs(q));
 const divisions=()=>LAE_AGING_STOCK_GROUPS.map(id=>({id,label:({TNWL:'TNWL',HYD:'Hyderabad / AP',NORTH:'North / Karnal',FH:'Farming Hub',UNALLOTTED:'Unallotted'})[id]||id}));
 const divLabel=id=>divisions().find(d=>d.id===id)?.label||id||'';
 const dateLabel=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T00:00:00Z')):v||'Pending';
 const ageBasisLabel=v=>({SOURCE_IMPORT_AGE:'Recorded import age',UNIQUE_EXACT_BATCH_RECEIPT_PROXY:'Matching batch receipt reference',FTWZ_ASSIGNED_RO_FIRST_RECEIPT_DATE:'FTWZ RO receipt date',SAME_ITEM_QUANTITY_WEIGHTED_AVERAGE_ESTIMATE:'Approved same-item average estimate'})[v]||v;
 const scopeLabel=()=>cache?.filters?.view==='allocated'?((cache.divisions||[]).filter(d=>d.selected).map(d=>divLabel(d.id)).join(' · ')||'No divisions selected'):'Overall stock · '+(['q','productGroup','unit','engine','grade','blades','vendor'].some(k=>cache?.filters?.[k])?'matching forecast items':'all forecast items');
 const valueLabel=c=>c.valueInr!=null?money(c.valueInr):!c.rows?money(0):c.quantityOnlyQty&&!c.pendingQty?'Not valued':'Pending';
 async function load(force=false){
  const expected=key();if(!force&&(cacheKey===expected||loadingKey===expected))return;
  const token=++sequence;loadingKey=expected;error='';
  try{assertLaeStockAccess(context().user);const result=await getReport(query());if(token!==sequence||expected!==key())return;cache=result;cacheKey=expected;}
  catch(e){if(token===sequence&&expected===key()){cache=null;error=e.message;cacheKey=expected;}}
  finally{if(token===sequence){loadingKey='';if(context().user&&context().ui.view==='stock-aging'){render();}}}
 }
 function filters(q){
  const allocated=q.view==='allocated',selected=!allocated?LAE_AGING_STOCK_GROUPS:q.divisions==='none'?[]:q.divisions?q.divisions.split(','):LAE_AGING_DIVISIONS,display=q.display||'both';
  const select=(name,label,options,allLabel)=>field(name,label,q[name]||'','select',{options:[{value:'',label:allLabel},...options.map(value=>({value,label:value}))]});
  const power=/power.*weed|weed/i.test(q.productGroup||''),chaff=/chaff/i.test(q.productGroup||''),brush=/brush.*cutter/i.test(q.productGroup||'');
  const productFilters=(power||brush?select('engine','Engine type',cache?.facets?.engines||[],'All engine types')+select('grade','Grade',cache?.facets?.grades||[],'All grades'):'')+
   (chaff?select('blades','Blade count',cache?.facets?.blades||[],'All blade counts'):'')+select('vendor','Planned vendor',cache?.facets?.vendors||[],'All vendors');
  const advancedCount=['engine','grade','blades','vendor','unit'].filter(k=>q[k]).length+Number(Boolean(q.asOf&&q.asOf!==cache?.snapshot?.stockDate));
  const stocks=divisions().map(d=>'<label><input type="checkbox" name="division" value="'+esc(d.id)+'" '+(selected.includes(d.id)?'checked':'')+'>'+esc(d.id==='UNALLOTTED'?d.label:d.id)+'</label>').join('');
  const displayOptions=[{value:'both',label:'Value + qty'},{value:'quantity',label:'Quantity'},{value:'value',label:'Value'}];
  const valueBases=[{value:'revised',label:'Revised'},{value:'original',label:'Original'}];
  const sortOptions=[{value:'value',label:'Value'},{value:'quantity',label:'Quantity'}];
  const extraFields=productFilters+select('unit','Unit',cache?.facets?.units||[],'All units')+
   field('asOf','Age as of',q.asOf||cache?.snapshot?.stockDate||'','date',{attrs:cache?.snapshot?.stockDate?'min="'+esc(cache.snapshot.stockDate)+'"':''});
  return '<section class="panel aging-controls"><div class="panel-body"><form id="stock-aging-filter" data-aging-query="'+esc(qs(q))+'">'+
   '<fieldset class="aging-divisions" aria-describedby="aging-division-help"><legend>Stock by division · select one or more</legend>'+
   '<div class="aging-division-choices">'+stocks+'</div><div class="aging-division-actions" role="group" aria-label="Stock group selection">'+
   '<button type="button" class="button ghost" data-action="stock-aging-all">Select all</button><button type="button" class="button ghost" data-action="stock-aging-none">Unselect all</button></div>'+
   '<p id="aging-division-help" class="aging-scope-help">These selections filter the existing stock allocation.</p></fieldset>'+
   '<div class="aging-main-filters"><div class="aging-search-field">'+field('q','Search item code or name',q.q||'','search')+
   '<button class="button primary" type="submit">Search</button></div>'+select('productGroup','Product category',cache?.facets?.productGroups||[],'All categories')+
   field('display','Show in table',display,'select',{options:displayOptions})+field('basis','Landed cost basis',q.basis||'revised','select',{options:valueBases})+
   (display==='both'?field('sortMetric','Sort numbers by',q.sortMetric||'value','select',{options:sortOptions}):'')+'</div>'+
   '<div class="aging-filter-tools"><details class="aging-more-filters" '+((moreFiltersOpen??Boolean(advancedCount))?'open':'')+
   '><summary>More filters'+(advancedCount?' · '+advancedCount+' active':'')+'</summary><div class="aging-extra-fields">'+extraFields+'</div>'+
   '<p class="aging-scope-help">The forecast supplies product details and planned vendors. The age date changes the age bands for this closing stock snapshot.</p></details>'+
   '<div class="aging-filter-actions">'+button('Reset','stock-aging-reset',{},'ghost')+
   (selected.includes('UNALLOTTED')?'<button type="button" class="button ghost" data-action="stock-aging-unallotted-items" aria-label="View unallotted items">Unallotted items</button>':'')+
   '</div></div></form></div></section>';
 }
 function measure(c,unit){
  const mode=cache?.filters?.display||'both';
  return mode==='quantity'?'<strong>'+qty(c.quantity)+' '+esc(unit)+'</strong>':mode==='value'?'<strong>'+valueLabel(c)+'</strong>':'<strong>'+valueLabel(c)+'</strong><span class="aging-cell-quantity">'+qty(c.quantity)+' '+esc(unit)+'</span>';
 }
 function sortHeader(id,label,numeric=true,metric=null){
  const q=cache.filters,active=(q.sort||'total')===id,direction=q.direction||'desc',arrow=active?(direction==='asc'?' ↑':' ↓'):'';
  return '<th scope="col"'+(numeric?' class="landing-number"':'')+' aria-sort="'+(active?(direction==='asc'?'ascending':'descending'):'none')+'"><button class="aging-sort-button" data-action="stock-aging-sort" data-sort="'+esc(id)+'" aria-label="'+esc('Sort '+label+(numeric?' by '+(metric||q.sortMetric||'value'):'')+(active&&direction==='desc'?' low to high':' high to low'))+'">'+esc(label)+arrow+'</button></th>';
 }
 const groupAttrs=g=>' data-group-attribute="'+esc(g.groupAttribute||'')+'" data-group-value="'+esc(g.groupValue||'')+'"';
 function groupLabel(g){
  if(g.groupAttribute==='engine')return '<button class="aging-category-button" data-action="stock-aging-engine" data-group="'+esc(g.productGroup)+'" data-unit="'+esc(g.unit)+'" data-division="'+esc(g.division||'')+'"'+groupAttrs(g)+'>'+esc(g.groupValue)+'</button>';
  return g.groupAttribute?'<button class="aging-category-button" data-action="stock-aging-models" data-group="'+esc(g.productGroup)+'" data-unit="'+esc(g.unit)+'" data-division="'+esc(g.division||'')+'" data-bucket=""'+groupAttrs(g)+'>'+esc(g.groupValue)+'</button>':'<button class="aging-category-button" data-action="stock-aging-category" data-group="'+esc(g.productGroup)+'" aria-label="'+esc('Filter '+g.productGroup)+'">'+esc(g.productGroup)+'</button>';
 }
 function cell(c,g,b){
  if(!c?.rows)return '<td class="landing-number"><span class="muted">—</span></td>';
  return '<td class="landing-number"><button class="stock-aging-cell aging-value-cell" data-action="stock-aging-models" data-group="'+esc(g.productGroup||'')+'" data-unit="'+esc(g.unit)+'" data-division="'+esc(g.division||'')+'" data-bucket="'+esc(b.id)+'"'+groupAttrs(g)+' aria-label="'+esc('View item summary: '+divLabel(g.division)+' '+g.productGroup+(g.groupValue?' '+g.groupValue:'')+', '+b.label+', '+qty(c.quantity)+' '+g.unit)+'">'+measure(c,g.unit)+'</button>'+(c.pendingPositiveQty&&cache.filters.display!=='quantity'?'<small class="aging-pending">Cost pending: '+qty(c.pendingPositiveQty)+'</small>':'')+'</td>';
 }
 function page(){
  try{assertLaeStockAccess(context().user);}catch(e){return head('LAE Division','LAE Stock Aging','')+note(esc(e.message),'warn');}
  const q=query(),queryString=qs(q),pending=cacheKey!==key();if(pending&&loadingKey!==key())queueMicrotask(()=>load());
  rememberDisclosures(queryString);
  if(disclosureOverride!==undefined){moreFiltersOpen=disclosureOverride;disclosureOverride=undefined;}
  let html=head('LAE Division','LAE Stock Aging','Forecast items by age, product category and planned division.',button('Refresh','stock-aging-refresh',{},'ghost'))+'<div class="landing-page aging-page">'+filters(q);
  if(pending)return html+'<p role="status">Loading stock aging…</p></div>';
  if(focus&&focusQuery===queryString){
   const target=focus,expected=key();
   requestAnimationFrame(()=>{
    if(expected!==key()||context().ui.view!=='stock-aging'||focus!==target||document.activeElement!==document.body)return;
    document.querySelector(target)?.focus({preventScroll:true});
   });
  }
  if(error)return html+note(esc(error),'warn')+button('Try again','stock-aging-refresh',{},'primary')+'</div>';
  if(!cache?.snapshot)return html+note('No approved forecast and stock snapshot is available. Review mode contains no private stock unless a separate demo snapshot is supplied.')+'</div>';
  const allocated=cache.filters.view==='allocated',engineCategory=/^power\s*weeder$|^brush\s*cutter$/i.test(q.productGroup||''),groupAttribute=engineCategory?(q.engine?'grade':'engine'):cache.groups.find(g=>g.groupAttribute)?.groupAttribute,groupTitle=groupAttribute==='engine'?'Engine type':groupAttribute==='grade'?'Grade':groupAttribute==='blades'?'Blade count':'';
  html+='<div class="aging-report-context"><strong>'+esc(scopeLabel())+'</strong><span>'+esc(cache.filters.basis==='original'?'Original landing cost':'Revised landing cost')+' · INR before GST</span><span>Stock: '+esc(dateLabel(cache.snapshot.stockDate))+' · Age as of: '+esc(dateLabel(cache.filters.asOf))+' · Costs through: '+esc(dateLabel(cache.snapshot.costDate))+'</span>';
  if(cache.snapshot.metadata?.planPeriod)html+='<span class="aging-forecast-period">Forecast: '+esc(cache.snapshot.metadata.planPeriod)+'</span>';
  if(context().sandbox)html+='<span class="aging-demo-label">Demo stock and forecast</span>';
  html+='</div>';
  html+=cache.summary.map(s=>'<section class="aging-summary-grid" aria-label="Stock summary in '+esc(s.unit)+'"><div class="panel aging-metric"><span>Stock in this view</span><strong>'+qty(s.quantity)+' '+esc(s.unit)+'</strong></div><div class="panel aging-metric"><span>Known stock value</span><strong>'+valueLabel(s)+'</strong><small>Excludes missing costs</small></div><div class="panel aging-metric"><span>Cost pending</span><strong>'+qty(s.pendingPositiveQty??s.pendingQty)+' '+esc(s.unit)+'</strong><small>Positive stock needing a cost</small></div><div class="panel aging-metric"><span>Age unknown</span><strong>'+qty(s.buckets.unknown?.quantity||0)+' '+esc(s.unit)+'</strong><small>Shown in its own column</small></div></section>').join('');
  html+='<section class="panel aging-report"><div class="panel-head"><div><h2>'+(groupTitle?esc(q.productGroup)+(groupAttribute==='grade'?' · '+esc(q.engine):'')+' · '+groupTitle.toLowerCase():allocated?'Aging by division and category':'Aging by product category')+'</h2><p>Click an engine to see grades. Click a grade, blade group or age-band amount for items and barcodes.</p>'+(q.productGroup?'<button class="button ghost" data-action="stock-aging-category" data-group="">All product categories</button>':'')+(engineCategory&&q.engine?'<button class="button ghost" data-action="stock-aging-engine" data-group="'+esc(q.productGroup)+'" data-group-value="">All engines</button>':'')+'</div><span class="aging-table-hint">Scroll sideways for all age bands →</span></div><div class="table-wrap aging-table-region" role="region" aria-label="LAE stock aging values" tabindex="0"><table class="stock-aging-table"><thead><tr>'+sortHeader('category',(groupTitle||'Product category')+(allocated?' / division':''),false)+sortHeader('total',cache.filters.display==='quantity'?'Total quantity':cache.filters.display==='value'?'Total known value':'Total value / quantity')+(cache.filters.display==='quantity'?sortHeader('totalValue','Total known value',true,'value'):'')+cache.buckets.map(b=>sortHeader(b.id,b.label)).join('')+'</tr></thead><tbody>'+cache.groups.map(g=>'<tr><th scope="row" class="aging-row-label">'+groupLabel(g)+(allocated?'<span>'+esc(divLabel(g.division))+'</span>':'')+'<small>'+esc(g.unit)+'</small></th><td class="landing-number aging-row-total">'+measure(g,g.unit)+'</td>'+(cache.filters.display==='quantity'?'<td class="landing-number aging-row-value"><strong>'+valueLabel(g)+'</strong></td>':'')+cache.buckets.map(b=>cell(g.buckets[b.id],g,b)).join('')+'</tr>').join('')+(!cache.groups.length?'<tr><td colspan="'+(cache.buckets.length+(cache.filters.display==='quantity'?3:2))+'">No stock matches this selection.</td></tr>':'')+'</tbody><tfoot>'+cache.summary.map(g=>'<tr><th scope="row">Filtered total · '+esc(g.unit)+'</th><td class="landing-number">'+measure(g,g.unit)+'</td>'+(cache.filters.display==='quantity'?'<td class="landing-number aging-row-value"><strong>'+valueLabel(g)+'</strong></td>':'')+cache.buckets.map(b=>'<td class="landing-number">'+measure(g.buckets[b.id],g.unit)+'</td>').join('')+'</tr>').join('')+'</tfoot></table></div></section>';
  html+=allocationSummary()+companionSummary();
  html+='<details class="panel aging-notes"><summary>How to read this report</summary><div class="panel-body"><p>Only items in the forecast are included. Values use physical stock costs; virtual motor additions from the price list are excluded.</p><p>'+(cache.allocation?.allocationPolicy==='brand-first-v1'?'Exact item brand is matched first. A different brand can fill remaining demand through a confirmed equivalence or a user-approved substitution within the same master item. Brand differences approved for planning are highlighted in the item and barcode details; this does not certify identical specifications. Oldest eligible stock is allocated first; shortages are shared proportionally between eligible division requirements.':'Oldest stock is allocated first. Shortages are shared in proportion to each division’s planned quantity.')+' Selecting fewer divisions does not reassign stock.</p><p>Unknown dates remain in their own column. Missing costs are not zero. Signed adjustments are included in Unallotted; they are not assigned to a planned division.</p>'+(cache.snapshot.metadata?.planPeriod?'<p><strong>Forecast period:</strong> '+esc(cache.snapshot.metadata.planPeriod)+'. '+esc(cache.snapshot.metadata.planBasis||'')+'</p>':'')+'</div></details>';
  return html+'</div>';
 }

 function companionSummary(){
  const c=cache?.allocation?.companions;if(!c?.rules?.length)return '';
  const component=x=>!x?'Motor shortfall':esc(x.brandCode)+'<div class="sub">'+esc(x.batch||x.sourceRowId)+' · '+esc(x.warehouse)+'</div><div class="sub">'+esc(dateLabel(x.importDate))+' · '+(x.ageDays==null?'Age unknown':qty(x.ageDays)+' days')+' · '+(x.quantityOnly?'Quantity only':money(x.valueInr))+'</div>';
  const rows=c.rules.flatMap(rule=>LAE_AGING_DIVISIONS.map(division=>({rule,division,...rule.divisions[division]}))).filter(r=>r.motorRequirementQuantity||r.motorAllocatedQuantity);
  return '<details class="panel aging-coverage aging-companions" '+(companionOpen?'open':'')+'><summary>Chaff cutter motors allocated with machines</summary><div class="panel-body"><p>'+esc(c.notice)+'</p><p>The motor requirement follows allocated eligible Dawn Agro machines. It replaces their separate motor forecast; woodchoppers are excluded. Each physical component keeps its own cost and age.</p></div><div class="table-wrap" role="region" aria-label="Motor allocation coverage" tabindex="0"><table><thead><tr><th>Division</th><th>Motor code</th><th class="landing-number">Motors required</th><th class="landing-number">Motors allocated</th><th class="landing-number">Shortfall</th><th class="landing-number">Machine value</th><th class="landing-number">Motor value</th><th class="landing-number">Combined known value</th></tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+esc(divLabel(r.division))+'</th><td>'+esc(r.rule.motorBrand)+'</td><td class="landing-number">'+qty(r.motorRequirementQuantity)+' '+esc(r.rule.unit)+'</td><td class="landing-number">'+qty(r.motorAllocatedQuantity)+'</td><td class="landing-number">'+qty(r.motorShortfallQuantity)+'</td><td class="landing-number">'+money(r.machineKnownValueInr)+'</td><td class="landing-number">'+money(r.motorKnownValueInr)+'</td><td class="landing-number">'+money(r.combinedKnownValueInr)+((r.machinePendingQty||r.motorPendingQty)?'<div class="sub">Some costs pending</div>':'')+((r.machineQuantityOnlyQty||r.motorQuantityOnlyQty)?'<div class="sub">Quantity-only components excluded</div>':'')+'</td></tr>').join('')+'</tbody></table></div><details class="panel-body aging-notes aging-companion-links" '+(companionLinksOpen?'open':'')+'><summary>Machine and motor barcode links</summary><p>Planning links only; these do not record a physical assembly or stock transfer. A linked partner may fall outside the selected product or age filter.</p><div class="table-wrap aging-table-region" role="region" aria-label="Machine and motor barcode links" tabindex="0"><table><thead><tr><th>Division</th><th>Machine / barcode / date / value</th><th>Motor / barcode / date / value</th><th class="landing-number">Linked quantity</th></tr></thead><tbody>'+(c.links?.rows||[]).map(r=>'<tr><td>'+esc(divLabel(r.division))+'</td><td>'+component(r.machine)+'</td><td>'+component(r.motor)+'</td><td class="landing-number">'+qty(r.quantity)+' '+esc(r.machine?.unit||'')+'</td></tr>').join('')+'</tbody></table></div>'+(c.links?.pages>1?'<div class="aging-pagination"><button class="button ghost" data-action="stock-aging-companion-page" data-page="'+(c.links.page-1)+'" '+(c.links.page<=1?'disabled':'')+'>Previous links</button><span>Link page '+c.links.page+' of '+c.links.pages+'</span><button class="button ghost" data-action="stock-aging-companion-page" data-page="'+(c.links.page+1)+'" '+(c.links.page>=c.links.pages?'disabled':'')+'>Next links</button></div>':'')+'</details></details>';
 }

 function allocationTrace(r){
  if(!r.allocationBrand)return '';
  const labels={exact:'Exact brand match',equivalent:'Confirmed brand equivalent',companion:'Companion motor allocation',unallotted:'Unallotted',physical:'Physical stock'};
  const planningSubstitution=r.matchType==='equivalent'&&String(r.equivalenceDecisionId||'').startsWith('USER-GENERAL-BRAND-MAPPING-');
  return (planningSubstitution?'<span class="badge amber" title="'+esc(r.equivalenceDecisionId)+'">Brand differs — mapped for planning</span>':'')+'<div class="sub">'+esc(planningSubstitution?'Stock: '+r.allocationBrand:labels[r.matchType]||'Physical stock')+(r.forecastBrand?' · Plan: '+esc(r.forecastBrand):'')+(r.equivalenceDecisionId&&!planningSubstitution?' · Approval: '+esc(r.equivalenceDecisionId):'')+(r.componentRuleId?' · Motor follows allocated machine':'')+'</div>'+(planningSubstitution?'<div class="sub">Brand or specification may differ.</div><div class="sub">Original barcode cost and age are retained.</div>':'');
 }
 function allocationSummary(){
  const totals=new Map();
  for(const v of cache?.allocation?.divisionControls||[]){totals.set(v.division+'|'+v.unit,{division:v.division,unit:v.unit,planned:v.plannedQuantity,allocated:v.allocatedQuantity,shortfall:v.shortfallQuantity});}
  if(!totals.size)return '';
  return '<details class="panel aging-coverage"><summary>Division plans, shortages and unallocated stock</summary><div class="panel-body"><p>'+esc(cache.allocation?.planScopeNotice||'All four divisions for the matching items. Remaining stock stays unallocated.')+'</p>'+(cache.allocation?.summary||[]).map(s=>'<p><strong>Unallotted stock: '+qty(s.unallocated.quantity)+' '+esc(s.unit)+'</strong> · '+valueLabel(s.unallocated)+' known value · '+qty(s.unallocated.pendingPositiveQty??s.unallocated.pendingQty)+' cost pending</p>').join('')+'</div><div class="table-wrap" role="region" aria-label="Division allocation coverage" tabindex="0"><table><thead><tr><th>Division</th><th>Unit</th><th class="landing-number">Planned</th><th class="landing-number">Allocated</th><th class="landing-number">Shortfall</th></tr></thead><tbody>'+[...totals.values()].map(t=>'<tr><th scope="row">'+esc(divLabel(t.division))+'</th><td>'+esc(t.unit)+'</td><td class="landing-number">'+qty(t.planned)+'</td><td class="landing-number">'+qty(t.allocated)+'</td><td class="landing-number">'+qty(t.shortfall)+'</td></tr>').join('')+'</tbody></table></div></details>';
 }

 async function loadDetail(q){
  const token=++detailSequence,expected=key();detailQuery=q;detail=null;detailError='';detailLoading=true;showDialog('stock-aging-models',{});
  try{assertLaeStockAccess(context().user);const result=await getReport(q);if(token!==detailSequence||expected!==key())return;detail=result;}
  catch(e){if(token===detailSequence)detailError=e.message;}
  finally{if(token===detailSequence&&expected===key()){detailLoading=false;if(context().ui.modal==='stock-aging-models')renderModal();}}
 }
 function itemSummaryHtml(){
  const s=detail.itemSummary;
  if(!s)return '';
  return '<section class="aging-item-summary"><h3>Item summary</h3><p class="sub">All matching barcodes for the selected age band and division, including barcode pages below.</p><div class="table-wrap" role="region" aria-label="Item summary" tabindex="0"><table><thead><tr><th>Division</th><th>Master code</th><th>Item code / name</th><th class="landing-number">Stock</th><th class="landing-number">Known value</th><th class="landing-number">Cost pending</th></tr></thead><tbody>'+s.rows.map(r=>'<tr><td>'+esc(divLabel(r.division)||'Overall')+'</td><td>'+esc(r.masterCode)+'</td><th scope="row">'+esc(r.brandCode||r.masterCode)+'<div class="sub">'+esc(r.itemName)+'</div>'+allocationTrace(r)+'</th><td class="landing-number">'+qty(r.quantity)+' '+esc(r.unit)+'</td><td class="landing-number">'+valueLabel(r)+'</td><td class="landing-number">'+qty(r.pendingPositiveQty)+' '+esc(r.unit)+'</td></tr>').join('')+(!s.rows.length?'<tr><td colspan="6">No matching items.</td></tr>':'')+'</tbody><tfoot>'+s.summary.map(r=>'<tr><th colspan="3" scope="row">All matching items total</th><td class="landing-number">'+qty(r.quantity)+' '+esc(r.unit)+'</td><td class="landing-number">'+valueLabel(r)+'</td><td class="landing-number">'+qty(r.pendingPositiveQty)+' '+esc(r.unit)+'</td></tr>').join('')+'</tfoot></table></div>'+(s.pages>1?'<div class="aging-pagination"><button class="button ghost" data-action="stock-aging-item-page" data-page="'+(s.page-1)+'" '+(s.page<=1?'disabled':'')+'>Previous items</button><span>Item page '+s.page+' of '+s.pages+'</span><button class="button ghost" data-action="stock-aging-item-page" data-page="'+(s.page+1)+'" '+(s.page>=s.pages?'disabled':'')+'>Next items</button></div>':'')+'</section><h3 class="aging-barcode-heading">Barcode list</h3>';
 }
 function modal(type){
  assertLaeStockAccess(context().user);if(type!=='stock-aging-models')return {title:'LAE Stock Aging',body:note('Refresh the aging report.')};
  if(detailLoading)return {title:'Stock details',body:'<p role="status">Loading matching stock…</p>'};
  if(detailError)return {title:'Stock details',body:note(esc(detailError),'warn')+button('Try again','stock-aging-detail-retry',{},'primary')};
  if(!detail||cacheKey!==key())return {title:'Stock details',body:note('Refresh the report to view this selection.')};
  const d=detail.drilldown,rows=d.rows||[],bucket=detail.buckets.find(b=>b.id===detailQuery.bucket);
  return {title:(detailQuery.productGroup||'Stock')+([detailQuery.engine,detailQuery.grade,detailQuery.blades].filter(Boolean).length?' · '+[detailQuery.engine,detailQuery.grade,detailQuery.blades].filter(Boolean).join(' · '):'')+' · '+(bucket?.label||'All ages'),sub:(detail.filters.view==='allocated'?(detail.divisions||[]).filter(d=>d.selected).map(d=>divLabel(d.id)).join(' · ')||'No divisions selected':'Overall stock')+' · '+qty(d.total)+' matching stock records · '+(detail.filters.basis==='original'?'Original':'Revised')+' landing cost · INR before GST.',wide:true,body:itemSummaryHtml()+'<div class="table-wrap" role="region" aria-label="Matching stock batches" tabindex="0"><table><thead><tr><th>Division</th><th>Item code / name</th><th>Barcode / batch</th><th>Warehouse</th><th class="landing-number">Age days</th><th class="landing-number">Stock</th><th class="landing-number">Unit cost</th><th class="landing-number">Value</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(divLabel(r.division)||'Overall')+'</td><th scope="row">'+esc(r.brandCode||r.masterCode)+'<div class="sub">'+esc(r.itemName)+'</div>'+allocationTrace(r)+'</th><td>'+esc(r.batch||r.id)+(r.importDate?'<div class="sub">Date: '+esc(dateLabel(r.importDate))+'</div>':'')+(r.assignedRO?'<div class="sub">Assigned RO: '+esc(r.assignedRO)+'</div>':'')+(r.priceReferenceRO?'<div class="sub">Price reference RO: '+esc(r.priceReferenceRO)+'</div>':'')+(r.ageBasis?'<div class="sub">Age basis: '+esc(ageBasisLabel(r.ageBasis))+'</div>':'')+'</td><td>'+esc(r.warehouse)+'</td><td class="landing-number">'+(r.ageDays==null?'Unknown':qty(r.ageDays))+'</td><td class="landing-number">'+qty(r.quantity)+' '+esc(r.unit)+'</td><td class="landing-number">'+(r.quantityOnly?'Quantity only':money(r.unitCost))+'</td><td class="landing-number">'+(r.quantityOnly?'Not valued':money(r.valueInr))+'</td></tr>').join('')+(!rows.length?'<tr><td colspan="8">No matching stock.</td></tr>':'')+'</tbody></table></div><div class="aging-pagination"><button class="button ghost" data-action="stock-aging-detail-page" data-page="'+(d.page-1)+'" '+(d.page<=1?'disabled':'')+'>Previous barcodes</button><span>Barcode page '+d.page+' of '+d.pages+'</span><button class="button ghost" data-action="stock-aging-detail-page" data-page="'+(d.page+1)+'" '+(d.page>=d.pages?'disabled':'')+'>Next barcodes</button></div>'};
 }
 function values(form){const data=new FormData(form);return Object.fromEntries(['q','productGroup','unit','basis','asOf','engine','grade','blades','vendor','display','sortMetric'].map(k=>[k,String(data.get(k)||'').trim()]));}
 async function formSubmit(e){if(e.target.id!=='stock-aging-filter')return false;go({...query(),...values(e.target)},'#stock-aging-filter [name=q]');return true;}
 async function change(el){if(!el.closest?.('#stock-aging-filter'))return false;
  if(el.name==='division'){const chosen=[...new FormData(el.form).getAll('division')],all=LAE_AGING_STOCK_GROUPS.every(id=>chosen.includes(id));go({...query(),...values(el.form),view:all?'overall':'allocated',divisions:all?'':chosen.join(',')||'none',page:'1',itemPage:'1'},'#stock-aging-filter input[value="'+el.value+'"]');return true;}
  if(el.tagName==='SELECT'||el.name==='asOf'){const next={...query(),...values(el.form),page:'1',itemPage:'1'};if(el.name==='productGroup'){next.engine='';next.grade='';next.blades='';next.vendor='';}if(el.name==='display'&&next.display!=='both')next.sortMetric=next.display;if(el.name==='display'&&next.display!=='quantity'&&next.sort==='totalValue'){next.sort='total';next.sortMetric='value';}go(next,'#stock-aging-filter [name="'+el.name+'"]');return true;}return false;
 }
 async function action(name,data={}){if(!name.startsWith('stock-aging-'))return false;assertLaeStockAccess(context().user);
  if(name==='stock-aging-refresh'){focus='';await load(true);}
  if(name==='stock-aging-reset')go({},'#stock-aging-filter [name=q]',null);
  if(name==='stock-aging-view')go({...query(),view:data.view},'[data-action="stock-aging-view"][data-view="'+data.view+'"]');
  if(name==='stock-aging-companion-page')go({...query(),companionPage:String(data.page)},'.aging-companions>summary');
  if(name==='stock-aging-sort'){const q=query(),same=(q.sort||'total')===data.sort;go({...q,sort:data.sort,direction:same&&(q.direction||'desc')==='desc'?'asc':'desc'},'[data-action="stock-aging-sort"][data-sort="'+data.sort+'"]');}
  if(name==='stock-aging-category')go({...query(),productGroup:data.group||'',engine:'',grade:'',blades:'',vendor:'',page:'1',itemPage:'1'},'#stock-aging-filter [name="productGroup"]');
  if(name==='stock-aging-engine')go({...query(),productGroup:data.group||query().productGroup,engine:data.groupValue||'',grade:'',bucket:'',...(data.unit?{unit:data.unit}:{}),...(data.division?{divisions:data.division}:{}),page:'1',itemPage:'1'},'#stock-aging-filter [name="engine"]',true);
  if(name==='stock-aging-all')go({...query(),view:'overall',divisions:'',page:'1',itemPage:'1'},'[data-action="stock-aging-all"]');
  if(name==='stock-aging-none')go({...query(),view:'allocated',divisions:'none',page:'1',itemPage:'1'},'[data-action="stock-aging-none"]');
  if(name==='stock-aging-unallotted-items'&&cache&&cacheKey===key())await loadDetail({...query(),view:'allocated',divisions:'UNALLOTTED',bucket:'',page:'1',itemPage:'1',pageSize:'50'});
  if(name==='stock-aging-models'&&cache&&cacheKey===key())await loadDetail({...query(),bucket:data.bucket,productGroup:data.group,unit:data.unit,...(['engine','grade','blades'].includes(data.groupAttribute)?{[data.groupAttribute]:data.groupValue}:{}),...(data.division?{divisions:data.division}:{}),page:'1',itemPage:'1',pageSize:'50'});
  if(name==='stock-aging-item-page'&&detailQuery)await loadDetail({...detailQuery,itemPage:String(data.page)});
  if(name==='stock-aging-detail-page'&&detailQuery)await loadDetail({...detailQuery,page:String(data.page)});
  if(name==='stock-aging-detail-retry'&&detailQuery)await loadDetail(detailQuery);
  return true;
 }
 return {page,modal,action,formSubmit,change};
}
