import {updatePoAllocation} from './po-form-update.mjs';
import {COST_CENTRES} from '../shared/cost-centres.mjs';

const centreName=id=>COST_CENTRES.find(c=>c.id===id)?.name||id;
const allocationStatus=(quantity,values)=>{
 const numbers=values.map(v=>v===''?0:Number(v));
 if(numbers.some(v=>!Number.isSafeInteger(v)||v<0)||!Number.isSafeInteger(Number(quantity)))return {valid:false,total:null,remaining:null,text:'Enter whole quantities of zero or more'};
 const total=numbers.reduce((sum,v)=>sum+v,0),remaining=Number(quantity)-total;
 if(!Number.isSafeInteger(total))return {valid:false,total:null,remaining:null,text:'Quantity total is too large'};
 return {valid:remaining===0,total,remaining,text:remaining<0?'Overallocated by '+Math.abs(remaining):remaining>0?remaining+' remaining':'Fully allocated'};
};

/** Internal planning only; supplier-facing issued documents keep their approved layout. */
export function renderCostCentreAllocations(order,esc,{title='Cost centre quantity allocation',description='',id=''}={}){
 const ids=order.costCenterIds||[],lines=order.lines||[];
 const legacy=!ids.length;
 const body=legacy?'<div class="panel-body"><p class="cost-centre-legacy"><b>Recorded cost centre:</b> '+esc(order.costCenter||'Not recorded')+'</p><p class="small muted">Legacy order · item quantity splits were not recorded.</p></div>':'<div class="table-wrap cost-centre-scroll" tabindex="0" role="region" aria-label="'+esc(title)+'"><table class="cost-centre-table"><thead><tr><th scope="col">Item / SKU</th><th scope="col" class="right">Ordered</th>'+ids.map(c=>'<th scope="col" class="right">'+esc(centreName(c))+'</th>').join('')+'<th scope="col" class="right">Allocated</th><th scope="col">Remaining</th></tr></thead><tbody>'+lines.map(l=>{const values=ids.map(id=>(l.costCenterAllocations||[]).filter(a=>a.costCenterId===id).reduce((n,a)=>n+Number(a.quantity||0),0)),status=allocationStatus(l.quantity,values);return '<tr><th scope="row"><b>'+esc(l.code||l.itemId)+'</b>'+(l.name?'<div class="sub">'+esc(l.name)+'</div>':'')+'</th><td class="right">'+esc(l.quantity)+'</td>'+values.map(q=>'<td class="right">'+esc(q)+'</td>').join('')+'<td class="right">'+esc(status.total??'Check entries')+'</td><td>'+esc(status.text)+'</td></tr>';}).join('')+'</tbody></table></div>';
 return '<section class="panel cost-centre-read"'+(id?' id="'+esc(id)+'"':'')+'><div class="panel-head"><div><h2>'+esc(title)+'</h2>'+(description?'<p>'+esc(description)+'</p>':'')+'</div></div>'+body+'</section>';
}

export function createCostCentresUI({context,esc,renderModal}){
 const active=()=>['new-order','edit-draft','amendment'].includes(context().ui.modal);
 const draft=()=>context().ui.modal==='amendment'?context().ui.amendmentDraft:context().ui.draft;
 const editLines=p=>p.itemLines||p.lines||[];
 const rows=p=>editLines(p).flatMap((line,index)=>{
  const quantity=Number(line.quantity),values=line.costCenterQuantities||{};
  const hasSavedSplit=p.costCenterIds?.length>1&&Object.values(values).some(q=>Number(q)!==0);
  if(p.itemLines&&(!line.itemId||!(quantity>0||hasSavedSplit)))return [];
  return [{key:'line-'+index,quantity,code:line.code||line.itemId,name:line.name,values,line}];
 });
 const rowValues=(row,ids)=>ids.length===1?{[ids[0]]:row.quantity}:row.values;
 function initialize(p,isNew=false){
  if(isNew)p.costCenterIds=['TN'];
  if(!Array.isArray(p.costCenterIds))delete p.costCenterIds;
  if(!p.itemLines)for(const line of editLines(p))line.costCenterQuantities=Object.fromEntries((line.costCenterAllocations||[]).map(a=>[a.costCenterId,a.quantity]));
  syncSingle(p);
 }
 function syncSingle(p=draft()){
  if(p?.costCenterIds?.length!==1)return;
  for(const line of editLines(p))line.costCenterQuantities={[p.costCenterIds[0]]:Number(line.quantity)};
 }
 function selection(p){const ids=p.costCenterIds||[],legacy=!Array.isArray(p.costCenterIds),label=ids.length?ids.map(centreName).join(', '):'Choose cost centres';return '<div class="field full cost-centre-picker"><label id="cost-centre-picker-label">Cost centres <span class="cost-centre-required">*</span></label><details class="cost-centre-dropdown"'+(context().ui.costCentresOpen?' open':'')+'><summary aria-labelledby="cost-centre-picker-label cost-centre-picker-value"><span id="cost-centre-picker-value">'+esc(label)+'</span></summary><fieldset aria-labelledby="cost-centre-picker-label"><legend class="po-sr-only">Select one or more cost centres</legend>'+COST_CENTRES.map(c=>'<label class="checkbox"><input type="checkbox" name="costCenterIds" value="'+c.id+'" data-cost-centre="'+c.id+'"'+(ids.includes(c.id)?' checked':'')+'>'+esc(c.name)+'</label>').join('')+'</fieldset></details><small id="cost-centre-help">Choose one or more centres. Each item’s allocation must equal its ordered quantity.</small>'+(legacy?'<p class="cost-centre-legacy"><b>Recorded legacy cost centre:</b> '+esc(p.costCenter||'Not recorded')+'. Retained until you explicitly choose centres.</p>':'')+'</div>';}
 function matrix(p){const ids=p.costCenterIds||[],items=rows(p);if(!ids.length)return '<div data-cost-centre-matrix></div>';return '<section class="cost-centre-editor" data-cost-centre-matrix aria-labelledby="cost-centre-allocation-title"><div class="form-section" id="cost-centre-allocation-title">Allocate item quantities</div><p class="small muted">'+(ids.length===1?'Every item is allocated in full to '+esc(centreName(ids[0]))+'.':'Enter each item’s quantity for the selected centres. Existing entries are kept when order quantities change.')+'</p>'+(items.length?'<div class="cost-centre-scroll table-wrap" tabindex="0" role="region" aria-label="Item cost centre quantity allocation"><table class="cost-centre-table"><thead><tr><th scope="col">Item / SKU</th><th scope="col" class="right">Ordered</th>'+ids.map(c=>'<th scope="col">'+esc(centreName(c))+'</th>').join('')+'<th scope="col" class="right">Allocated</th><th scope="col">Remaining</th></tr></thead><tbody>'+items.map(row=>{const values=rowValues(row,ids),status=allocationStatus(row.quantity,ids.map(c=>values[c]??'')),statusId='cost-centre-status-'+row.key;return '<tr data-cost-centre-row="'+row.key+'"><th scope="row"><b>'+esc(row.code)+'</b><div class="sub">'+esc(row.name||'')+'</div></th><td class="right" data-cost-centre-ordered>'+esc(row.quantity)+'</td>'+ids.map(c=>'<td><input type="number" name="allocation-'+row.key+'-'+c+'" data-cost-allocation="'+row.key+'" data-centre="'+c+'" value="'+esc(values[c]??'')+'" min="0" step="1" inputmode="numeric" aria-label="'+esc(centreName(c)+' quantity for '+row.code)+'" aria-describedby="'+statusId+'"'+(ids.length===1?' readonly aria-readonly="true"':'')+'></td>').join('')+'<td class="right" data-cost-centre-total>'+esc(status.total??'Check entries')+'</td><td id="'+statusId+'" data-cost-centre-status class="cost-centre-status '+(status.valid?'complete':'pending')+'">'+esc(status.text)+'</td></tr>';}).join('')+'</tbody></table></div>':'<p class="small muted">Add an item and enter its ordered quantity above to allocate it.</p>')+'</section>';}
 function render(p){syncSingle(p);return selection(p)+matrix(p);}
 function refresh(){if(!active())return;const p=draft();syncSingle(p);const target=document.querySelector('[data-cost-centre-matrix]');if(!target)return;const focused=document.activeElement,selection=focused?.getAttribute('data-cost-allocation');if(selection){updateStatuses();return;}if(['new-order','edit-draft'].includes(context().ui.modal))updatePoAllocation(target,matrix(p));else target.outerHTML=matrix(p);}
 function updateStatuses(){const p=draft(),ids=p.costCenterIds||[];for(const row of rows(p)){const tr=document.querySelector('[data-cost-centre-row="'+row.key+'"]');if(!tr)continue;const status=allocationStatus(row.quantity,ids.map(c=>rowValues(row,ids)[c]??''));tr.querySelector('[data-cost-centre-total]').textContent=status.total??'Check entries';const label=tr.querySelector('[data-cost-centre-status]');label.textContent=status.text;label.className='cost-centre-status '+(status.valid?'complete':'pending');for(const input of tr.querySelectorAll('[data-cost-allocation]'))input.setAttribute('aria-invalid',status.valid?'false':'true');}}
 function change(el){if(!active())return false;const p=draft();if(el.hasAttribute('data-cost-centre')){const old=p.costCenterIds||[],id=el.dataset.costCentre;let next=el.checked?[...old,id]:old.filter(c=>c!==id);next=COST_CENTRES.filter(c=>next.includes(c.id)).map(c=>c.id);const hasQuantities=rows(p).length>0;if(!el.checked&&hasQuantities&&!confirm('Remove '+centreName(id)+' from this order? Its item allocations will be cleared.'+(next.length===1?' The remaining centre will receive every item’s full quantity.':' Reallocate any remaining quantities before saving.'))){el.checked=true;return true;}if(el.checked&&!Array.isArray(p.costCenterIds)&&hasQuantities&&!confirm('Replace the recorded legacy cost centre “'+(p.costCenter||'Not recorded')+'” with the selected cost centres?'+(next.length===1?' Every item will be allocated in full to '+centreName(next[0])+'.':' Enter a complete quantity split for each item.'))){el.checked=false;return true;}p.costCenterIds=next;p.costCenter=next.map(centreName).join(', ');if(!el.checked)for(const line of editLines(p))delete line.costCenterQuantities?.[id];syncSingle(p);context().ui.costCentresOpen=true;renderModal();document.querySelector('[data-cost-centre="'+id+'"]')?.focus({preventScroll:true});return true;}if(el.hasAttribute('data-cost-allocation')){const row=rows(p).find(r=>r.key===el.dataset.costAllocation);if(!row)return true;row.line.costCenterQuantities??={};row.line.costCenterQuantities[el.dataset.centre]=el.value;updateStatuses();return true;}if(context().ui.modal==='amendment'&&el.hasAttribute('data-amendment-quantity')){const line=p.lines[Number(el.dataset.amendmentQuantity)],quantity=Number(el.value);if(line.quantity!==quantity){line.quantity=quantity;refresh();}return true;}return false;}
 function allocations(p,line,quantity=Number(line.quantity)){if(!Array.isArray(p.costCenterIds))return undefined;const values=p.costCenterIds.length===1?{[p.costCenterIds[0]]:quantity}:line.costCenterQuantities||{};return p.costCenterIds.map(costCenterId=>({costCenterId,quantity:Number(values[costCenterId]||0)})).filter(a=>a.quantity!==0);}
 function allocationError(message,focusSelector){const error=new Error(message);error.focusSelector=focusSelector;throw error;}
 function validate(p=draft()){
  if(!Array.isArray(p.costCenterIds))return;
  if(!p.costCenterIds.length){document.querySelector('.cost-centre-dropdown').open=true;allocationError('Select at least one cost centre.','[data-cost-centre]');}
  const invalid=rows(p).find(row=>!allocationStatus(row.quantity,p.costCenterIds.map(c=>rowValues(row,p.costCenterIds)[c]??'')).valid);
  if(invalid){const status=allocationStatus(invalid.quantity,p.costCenterIds.map(c=>rowValues(invalid,p.costCenterIds)[c]??''));allocationError(invalid.code+': '+status.text+'. Allocate exactly '+invalid.quantity+' units across the selected cost centres.','[data-cost-allocation="'+invalid.key+'"]');}
 }
 function amendmentPayload(p=draft()){validate(p);const result={lines:p.lines.map(l=>{const line={...l};if(Array.isArray(p.costCenterIds))line.costCenterAllocations=allocations(p,l);delete line.costCenterQuantities;return line;})};if(Array.isArray(p.costCenterIds)){result.costCenterIds=p.costCenterIds;result.costCenter=p.costCenter;}return result;}
 return {initialize,render,refresh,change,allocations,validate,amendmentPayload};
}
