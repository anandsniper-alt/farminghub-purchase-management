import {applyScmCommand,recordScmTrackingReport,sharedScmOrders} from './scm.mjs';
import {CI_COMMANDS,applyCiPayment,ciEnabled,ciSchedule,requireCiPayment,ciInvoices,ciDispatchReadiness,ciLegacyBalance} from './ci-payments.mjs';
import {CostCenterError,normalizeCostCenterAllocationInput,costCenterReadiness,hasCostCenterAllocations,costCenterSummary} from './cost-centres.mjs';
import {applyDomesticOrderCommand} from './domestic-orders.mjs';
import {applyDomesticCommand} from './domestic.mjs';
import {applyProcessExemption,processGateAllowed,processGateDone,processGateExemption,pendingProcessExemptions,refreshProcessExemptions} from './process-exemptions.mjs';
import {applyArrivalCosting} from './arrival-costing.mjs';
import {ensureRecordReferences,linkExternalReference,referenceRecords,normalizedDocumentReference,softwareReference} from './references.mjs';
import {applyVmsCommand,syncVmsPrimaryContact} from './vms.mjs';
import {templateForCategory,specDescriptionFromValues,brandDeltaSummary} from './plm.mjs';
import {TRACKING_MILESTONES,previewTrackingImport,previewRateImport,rateVariance,shippingDocReadiness} from './shipping.mjs';
import {PAYMENT_PLANNER_COMMANDS,applyPaymentPlannerCommand} from './payment-planner.mjs';
import {taskDay} from './task-reporting.mjs';
/** Shared transaction rules — local LAE Import alpha.
 * Server calls the same commands as the portable review build. Each command returns
 * a new state; rejected commands do not partially update an order. Monetary amounts
 * are stored as integer minor units. Issued snapshots and prior events are immutable.
 */
export const APP_VERSION='0.6.1-alpha.16';
export const SCHEMA_VERSION=7;
export const MAX_UPLOAD_BYTES=50*1024*1024;
export const UPLOAD_EXTENSIONS=['pdf','png','jpg','jpeg','webp','txt','docx','xlsx','csv','eml'];
export const personalPreferences=user=>({showPageGuides:user?.preferences?.showPageGuides===true});
export const USER_ROLES=['ADMIN','MANAGER','EXECUTIVE','PRODUCT_MANAGER','VIEWER','BOM_REVIEWER','PRODUCTION_OPERATOR','PLAN_OPERATOR'];
export const SCOPES=['LAE_IMPORT','LAE_DOMESTIC','UTILITY_DOMESTIC','IMPLEMENTS_DOMESTIC','BOM_MANAGEMENT','PRODUCTION_MANAGEMENT','IMPLEMENTS_PLANNING'];
export const SCOPE_LABELS={LAE_IMPORT:'LAE · Import',LAE_DOMESTIC:'LAE · Domestic',UTILITY_DOMESTIC:'Utility · Domestic',IMPLEMENTS_DOMESTIC:'Implements · Domestic',BOM_MANAGEMENT:'Production · BOM & Syntax (no costs)',PRODUCTION_MANAGEMENT:'Production · Stock & serials (no costs)',IMPLEMENTS_PLANNING:'Implements · Monthly plan entry (no costs)'};
export const REASONS=['Supplier production','Supplier documentation','Internal purchase','Artwork confirmation','Specification confirmation','Payment processing','Shipping / forwarder','Customs / clearance','Late sales requirement','Other'];
export const TERMS=[
 {
  "id": "30-70",
  "name": "30% Advance - 70% Against Telex BL",
  "steps": [
   {
    "name": "Advance",
    "percent": 30,
    "trigger": "PI",
    "days": 0
   },
   {
    "name": "Against Telex BL",
    "percent": 70,
    "trigger": "BL",
    "days": 0
   }
  ],
  "sourceText": "30% Advance - 70% AGAINST TELEX BL"
 },
 {
  "id": "30-70-bl60",
  "name": "30% Advance - 70% Before 60 Days From Loading BL",
  "steps": [
   {
    "name": "Advance",
    "percent": 30,
    "trigger": "PI",
    "days": 0
   },
   {
    "name": "Before 60 days from loading BL",
    "percent": 70,
    "trigger": "BL",
    "days": 60
   }
  ],
  "sourceText": "30% ADVANCE AND 70% BEFORE 60 DAYS FROM LOADING BL"
 },
 {
  "id": "30-70-bl120",
  "name": "30% Advance - 70% Before 120 Days From Loading BL",
  "steps": [
   {
    "name": "Advance",
    "percent": 30,
    "trigger": "PI",
    "days": 0
   },
   {
    "name": "Before 120 days from loading BL",
    "percent": 70,
    "trigger": "BL",
    "days": 120
   }
  ],
  "sourceText": "30% ADVANCE AND 70% BEFORE 120 DAYS FROM LOADING BL"
 },
 {
  "id": "10-20-70-bl120",
  "name": "10% Advance For Order Confirmation, 20% Before Shipment, 70% Before 120 Days From Loading BL",
  "steps": [
   {
    "name": "Order confirmation advance",
    "percent": 10,
    "trigger": "PI",
    "days": 0
   },
   {
    "name": "Before shipment",
    "percent": 20,
    "trigger": "SHIPMENT",
    "days": 0
   },
   {
    "name": "Before 120 days from loading BL",
    "percent": 70,
    "trigger": "BL",
    "days": 120
   }
  ],
  "sourceText": "10% ADVANCE FOR ORDER CONFIRMATION, 20% BEFORE SHIPMENT, 70% BEFORE 120 DAYS FROM LOADING BL"
 },
 {
  "id": "20-80-bl120",
  "name": "20% Advance - 80% Before 120 Days From Loading BL",
  "steps": [
   {
    "name": "Advance",
    "percent": 20,
    "trigger": "PI",
    "days": 0
   },
   {
    "name": "Before 120 days from loading BL",
    "percent": 80,
    "trigger": "BL",
    "days": 120
   }
  ],
  "sourceText": "20% ADVANCE - 80% BEFORE 120 DAYS FROM LOADING BL"
 },
 {
  "id": "20-80",
  "name": "20% Advance - 80% Against Telex BL",
  "steps": [
   {
    "name": "Advance",
    "percent": 20,
    "trigger": "PI",
    "days": 0
   },
   {
    "name": "Against Telex BL",
    "percent": 80,
    "trigger": "BL",
    "days": 0
   }
  ],
  "sourceText": "20% Advance - 80% AGAINST TELEX BL"
 },
 {
  "id": "credit60",
  "name": "100% Before 60 Days From Loading BL",
  "steps": [
   {
    "name": "Before 60 days from loading BL",
    "percent": 100,
    "trigger": "BL",
    "days": 60
   }
  ],
  "sourceText": "100% BEFORE 60 DAYS FROM LOADING BL"
 }
];
export const PAYMENT_METHODS=[
 {
  "id": "TT",
  "name": "TT / Telegraphic Transfer",
  "description": "Default bank transfer method for imported supplier payments."
 },
 {
  "id": "LC",
  "name": "Letter of Credit (LC)",
  "description": "Use only when explicitly agreed for a PO."
 },
 {
  "id": "DP",
  "name": "DP / Documents Against Payment",
  "description": "Document-linked payment method, not currently defaulted from supplier master."
 },
 {
  "id": "DA",
  "name": "DA / Documents Against Acceptance",
  "description": "Credit acceptance method for future use."
 },
 {
  "id": "OA",
  "name": "Open Account",
  "description": "Credit/open-account terms for future use."
 },
 {
  "id": "OTHER",
  "name": "Other / Custom",
  "description": "Manual method when supplier agreement is outside the master list."
 }
];
export const PORTS=[
 {
  "id": "port-chongqing",
  "name": "CHONGQING",
  "displayName": "Chongqing",
  "country": "China",
  "type": "EXPORT",
  "source": "Supplier Master Update workbook"
 },
 {
  "id": "port-ningbo",
  "name": "NINGBO",
  "displayName": "Ningbo",
  "country": "China",
  "type": "EXPORT",
  "source": "Supplier Master Update workbook"
 },
 {
  "id": "port-shenzhen",
  "name": "SHENZHEN",
  "displayName": "Shenzhen",
  "country": "China",
  "type": "EXPORT",
  "source": "Supplier Master Update workbook"
 },
 {
  "id": "port-chennai",
  "name": "CHENNAI",
  "displayName": "Chennai",
  "country": "India",
  "type": "DESTINATION",
  "source": "Default India destination for LAE import review"
 }
];
export const STAGES=[['PO_CREATED','PO created'],['PO_SUBMITTED','Submitted for approval'],['PO','PO approved & issued'],['CONFIRM','Supplier PO acknowledgement'],['PI_RECEIVED','PI received'],['PI','PI approved'],['SPEC_CONFIRM','Technical specification confirmation'],['ARTWORK','Artwork confirmation'],['PAYMENT','Payment complete'],['LEAD_TIME','Production lead time'],['SAMPLE_DONE','Pre-production sample completed'],['SAMPLE','Pre-production sample approved'],['PRODUCTION','Bulk production start'],['BULK_QC','Bulk production QC'],['READY','Production completion'],['BOOKING','Container booking'],['RELEASE','Container release'],['INLAND','China inland tracking'],['DOCS','Shipping docs (CI + PL)'],['VESSEL','Loaded on vessel'],['BL','Final BL / verification'],['INSURANCE','Insurance completed'],['TRANSIT','In transit'],['PORT','India port arrival'],['COSTING','Final arrival costing']];
export const COST_TYPES=['Freight','Insurance','Bank charges','Forwarder charges','Port charges','Customs-related charges','Inland logistics','Other'];
export const CURRENCIES=['USD','CNY','INR'];
export class RuleError extends Error{constructor(message,code='VALIDATION'){super(message);this.code=code;}}
export function ensure(condition,message,code){if(!condition)throw new RuleError(message,code);}
export const text=v=>String(v??'').trim();
export const key=v=>text(v).toUpperCase().replace(/\s+/g,' ');
export const clone=v=>structuredClone(v);
// Stable display serials are independent of supplier-facing PO numbers and revisions.
export function ensureOrderSerials(state){
 const used=new Set();let next=Number.isSafeInteger(state.nextOrderSerial)&&state.nextOrderSerial>0?state.nextOrderSerial:1,changed=false;
 for(const o of state.orders){if(o.serialNumber==null)continue;ensure(Number.isSafeInteger(o.serialNumber)&&o.serialNumber>0&&!used.has(o.serialNumber),'Order serials must be unique positive integers.');used.add(o.serialNumber);next=Math.max(next,o.serialNumber+1);}
 const missing=state.orders.map((o,index)=>({o,index})).filter(({o})=>o.serialNumber==null).sort((a,b)=>String(a.o.createdAt||'').localeCompare(String(b.o.createdAt||''))||a.index-b.index);
 for(const {o} of missing){ensure(Number.isSafeInteger(next)&&next<Number.MAX_SAFE_INTEGER,'Order serial limit reached.');o.serialNumber=next++;changed=true;}
 if(state.nextOrderSerial!==next){state.nextOrderSerial=next;changed=true;}return changed;
}
export const isoDay=(v=new Date())=>new Date(v).toISOString().slice(0,10);
export function dateValid(v){return /^\d{4}-\d{2}-\d{2}$/.test(text(v))&&!isNaN(Date.parse(v))&&isoDay(v)===v;}
export function dateRequired(v,label='Date'){ensure(dateValid(v),label+' must be a valid YYYY-MM-DD date.');return v;}
export function addDays(v,n){dateRequired(v.slice(0,10));const d=new Date(v.slice(0,10)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000);
export function integer(v,label,min=1,max=10000000){const n=Number(v);ensure(Number.isSafeInteger(n)&&n>=min&&n<=max,`${label} must be a whole number from ${min} to ${max}.`);return n;}
export function toMinor(v){const s=text(v);ensure(/^\d+(\.\d{1,2})?$/.test(s),'Amount must be non-negative, with at most two decimals.');const[a,b='']=s.split('.');const n=Number(BigInt(a)*100n+BigInt(b.padEnd(2,'0')));ensure(Number.isSafeInteger(n)&&n<=1e12,'Amount exceeds the supported limit.');return n;}
export function toRate(v){const s=text(v);ensure(/^\d+(\.\d{1,6})?$/.test(s),'Exchange rate must have at most six decimals.');const[a,b='']=s.split('.');const n=Number(BigInt(a)*1000000n+BigInt(b.padEnd(6,'0')));ensure(n>0&&Number.isSafeInteger(n),'Exchange rate must be positive.');return n;}
export function convertMinor(amount,rate){const n=Number((BigInt(amount)*BigInt(rate)+500000n)/1000000n);ensure(Number.isSafeInteger(n),'Converted amount is too large.');return n;}
export const major=n=>(Number(n||0)/100).toFixed(2);
export const formatMoney=(n,c='USD')=>new Intl.NumberFormat('en-IN',{style:'currency',currency:c,maximumFractionDigits:2}).format(Number(n||0)/100);
export const orderTotal=o=>o.lines.reduce((n,l)=>n+l.quantity*l.unitPriceMinor,0);
export function scopeAllowed(u,scope){return !!u&&u.active!==false&&(u.role==='ADMIN'||(u.role!=='BOM_REVIEWER'||scope==='BOM_MANAGEMENT')&&(u.role!=='PRODUCTION_OPERATOR'||['BOM_MANAGEMENT','PRODUCTION_MANAGEMENT'].includes(scope))&&(u.role!=='PLAN_OPERATOR'||scope==='IMPLEMENTS_PLANNING')&&u.scopes?.includes(scope));}
export const canApprove=(u,scope='LAE_IMPORT')=>scopeAllowed(u,scope)&&['ADMIN','MANAGER'].includes(u.role);
export const canCreate=(u,scope='LAE_IMPORT')=>scopeAllowed(u,scope)&&['ADMIN','MANAGER','EXECUTIVE'].includes(u.role);
export const canProductApprove=u=>scopeAllowed(u,'LAE_IMPORT')&&['ADMIN','PRODUCT_MANAGER'].includes(u.role);
export const canRecordComplaint=(u,scope='LAE_IMPORT')=>scopeAllowed(u,scope)&&(canCreate(u)||(scope==='LAE_IMPORT'&&canProductApprove(u)));
// Approval actions have explicit roles; management/edit capabilities remain separate.
export const APPROVAL_ROLES=Object.freeze({FINALIZE_ARRIVAL_COSTING:'MANAGER',REOPEN_ARRIVAL_COSTING:'MANAGER',RETURN_ORDER:'MANAGER',APPROVE_ORDER:'MANAGER',APPROVE_AMENDMENT:'MANAGER',APPROVE_PI:'MANAGER',AUTHORIZE_PAYMENT:'MANAGER',VOID_PAYMENT:'MANAGER',APPROVE_ARTWORK:'PRODUCT_MANAGER',APPROVE_SPEC:'PRODUCT_MANAGER',REJECT_SPEC:'PRODUCT_MANAGER',APPROVE_BRAND_DELTA:'PRODUCT_MANAGER',APPROVE_BRAND_ARTWORK:'PRODUCT_MANAGER'});
export const APPROVAL_ASSIGNABLE_ROLES=Object.freeze(['MANAGER','PRODUCT_MANAGER','EXECUTIVE']);
export const APPROVAL_STAGES=Object.freeze([
 ['APPROVE_ORDER','Purchase','PO approval and issue'],['RETURN_ORDER','Purchase','Return PO for correction'],['APPROVE_AMENDMENT','Purchase','PO amendment approval'],['APPROVE_PI','Purchase','Supplier PI approval'],
 ['FINALIZE_ARRIVAL_COSTING','Arrival costing','Finalize actual invoice costs'],['REOPEN_ARRIVAL_COSTING','Arrival costing','Reopen final costing for correction'],
 ['AUTHORIZE_PAYMENT','Payments','Payment milestone authorization'],['VOID_PAYMENT','Payments','Void payment record (correction only)'],
 ['APPROVE_ARTWORK','Artwork','Order artwork approval'],['APPROVE_SPEC','Product Lifecycle','Technical specification approval'],['REJECT_SPEC','Product Lifecycle','Technical specification rejection'],['APPROVE_BRAND_DELTA','Product Lifecycle','Brand-specific change approval'],['APPROVE_BRAND_ARTWORK','Product Lifecycle','Brand artwork approval'],
 ['APPROVE_PREPRODUCTION_SAMPLE','Production','Pre-production sample approval / rejection'],['COMPLETE_INITIAL_PAYMENT','Payments','Initial payment completion and automatic authorization']
].map(([command,group,label])=>Object.freeze({command,group,label,roles:Object.freeze(APPROVAL_ROLES[command]?[APPROVAL_ROLES[command]]:['MANAGER','EXECUTIVE']),assignedExecutiveOnly:['APPROVE_PREPRODUCTION_SAMPLE','COMPLETE_INITIAL_PAYMENT'].includes(command)})));
export function approvalRoles(state,command){const stage=APPROVAL_STAGES.find(s=>s.command===command);if(!stage)return [];const custom=state?.approvalControls?.stages;const roles=custom&&Object.hasOwn(custom,command)?custom[command]:stage.roles;return Array.isArray(roles)?roles.filter(r=>APPROVAL_ASSIGNABLE_ROLES.includes(r)):[];}
// An explicit Admin-saved preset, not a runtime override of later policy edits.
export function managerWorkflowStages(state){return Object.fromEntries(APPROVAL_STAGES.map(s=>[s.command,APPROVAL_ASSIGNABLE_ROLES.filter(r=>r==='MANAGER'||approvalRoles(state,s.command).includes(r))]));}
export function canPerformApproval(u,command,scope='LAE_IMPORT',now=null,state=null,o=null){
 const stage=APPROVAL_STAGES.find(s=>s.command===command);
 if(!stage||!u||u.active===false||!scopeAllowed(u,scope)||scope!=='LAE_IMPORT'||o?.deletedAt||o?.testData)return false;
 if(u.role==='ADMIN')return true;
 if(!approvalRoles(state,command).includes(u.role))return false;
 return !stage.assignedExecutiveOnly||u.role!=='EXECUTIVE'||!!o&&o.buyerId===u.id;
}
// Deleted business orders retain their accounting treatment. Only an explicit,
// audited test-data classification excludes an order from business aggregates.
export const isBusinessOrder=o=>!o.testData;
export const canEdit=(u,o)=>!o.deletedAt&&isBusinessOrder(o)&&(canApprove(u,o.scope)||(scopeAllowed(u,o.scope)&&u.role==='EXECUTIVE'&&o.buyerId===u.id));
export const approvedSpec=(state,baseId,specId)=>state.bases.find(b=>b.id===baseId)?.specifications.find(s=>s.id===specId&&s.status==='APPROVED');
export const latestApprovedSpec=(state,baseId)=>state.bases.find(b=>b.id===baseId)?.specifications.filter(s=>s.status==='APPROVED').sort((a,b)=>String(a.approvedAt||a.at).localeCompare(String(b.approvedAt||b.at))).at(-1)||null;
export const pendingSpec=(state,baseId)=>state.bases.find(b=>b.id===baseId)?.specifications.filter(s=>s.status==='PENDING').sort((a,b)=>String(a.at).localeCompare(String(b.at))).at(-1)||null;
export const missingApprovedPlmLines=(state,o)=>(o?.lines||[]).filter(l=>{const b=state.bases.find(b=>b.id===l.baseId);return !b?.specifications?.some(s=>s.status==='APPROVED');});
export const approvedBrandArtwork=i=>i?.artworkRevisions?.filter(a=>a.status==='APPROVED').sort((a,b)=>String(a.approvedAt||a.at).localeCompare(String(b.approvedAt||b.at))).at(-1)||null;
export const eligibleItems=(state,vendorId)=>state.items.filter(i=>i.active!==false&&i.scope==='LAE_IMPORT'&&i.brand&&state.bases.find(b=>b.id===i.baseId)?.vendorId===vendorId);
export function productionReferenceDaysForOrderInput(state,p){const v=state.vendors.find(v=>v.id===p.vendorId);const lineRefs=(p.lines||[]).map(l=>state.items.find(i=>i.id===l.itemId)?.productionDays).filter(n=>Number.isFinite(Number(n))&&Number(n)>0).map(Number);return lineRefs.length?Math.max(...lineRefs):Number(v?.productionDays||30);}
export function currentApprovedPrice(state,vendorId,itemOrBaseId,currency,on=isoDay()){const c=key(currency);const item=state.items.find(i=>i.id===itemOrBaseId);const baseId=item?.baseId||itemOrBaseId;const valid=p=>p.vendorId===vendorId&&key(p.currency)===c&&p.status==='APPROVED'&&(!p.effectiveDate||p.effectiveDate<=on),latest=a=>a.sort((x,y)=>(String(x.effectiveDate||'')+'|'+String(x.at||'')).localeCompare(String(y.effectiveDate||'')+'|'+String(y.at||''))).at(-1)||null;if(item){const exact=(state.priceLists||[]).filter(p=>valid(p)&&p.itemId===item.id);if(exact.length)return latest(exact);}const base=(state.priceLists||[]).filter(p=>valid(p)&&p.baseId===baseId);if(base.length)return latest(base);const legacy=(state.priceLists||[]).filter(p=>valid(p)&&p.itemId&&state.items.find(i=>i.id===p.itemId)?.baseId===baseId);return latest(legacy);}
export function matchVendorCode(v,code){const c=key(code);return !!v&&(key(v.code)===c||key(v.fullReference)===c||key(v.fixedSupplierCode)===c||key(v.vendorSerial)===c||key((v.vendorSerial||'')+'-'+(v.fixedSupplierCode||''))===c);}
export function findVendorByAnyCode(state,code){const c=key(code);return state.vendors.find(v=>matchVendorCode(v,c));}
export function priceListQuote(from,to){return from!==to&&[from,to].every(c=>['USD','CNY'].includes(c))?'USD_CNY':'DIRECT';}
export function priceListConversion(from,to,rate,date,quote=priceListQuote(from,to)){
 if(from===to)return null;
 ensure(CURRENCIES.includes(from)&&CURRENCIES.includes(to),'Invalid conversion currencies.');
 ensure(dateValid(date),'Enter a valid price-list exchange rate date.');
 ensure(quote==='DIRECT'||quote==='USD_CNY'&&priceListQuote(from,to)==='USD_CNY','Invalid exchange rate direction.');
 return {from,to,rate:toRate(rate),date,quote};
}
export function priceListInvoiceMinor(entry,order){
 if(entry.currency===order.currency)return entry.unitPriceMinor;
 const fx=order.priceConversion;
 if(!fx||fx.from!==entry.currency||fx.to!==order.currency||!dateValid(fx.date)||!Number.isSafeInteger(fx.rate)||fx.rate<=0)return null;
 if(fx.quote==='USD_CNY'){
  if(priceListQuote(fx.from,fx.to)!=='USD_CNY')return null;
  if(entry.currency==='CNY'){const numerator=BigInt(entry.unitPriceMinor)*1000000n,denominator=BigInt(fx.rate),amount=Number((2n*numerator+denominator)/(2n*denominator));ensure(Number.isSafeInteger(amount),'Converted amount is too large.');return amount;}
 }else if(fx.quote&&fx.quote!=='DIRECT')return null;
 return convertMinor(entry.unitPriceMinor,fx.rate);
}
function dPriceConversion(p,o){const old=o.priceConversion;return priceListConversion(o.priceListCurrency||o.currency,o.currency,p.priceListFxRate===undefined?old?.rate/1e6:p.priceListFxRate,p.priceListFxDate===undefined?old?.date:p.priceListFxDate,p.priceListFxQuote??old?.quote??(old?'DIRECT':priceListQuote(o.priceListCurrency||o.currency,o.currency)));}
export function priceVarianceForLine(state,o,l,on=isoDay()){const p=currentApprovedPrice(state,o.vendorId,l.baseId||l.itemId,o.priceListCurrency||o.currency,on);if(!p)return null;const currentMinor=priceListInvoiceMinor(p,o);return {entry:p,currentMinor,orderMinor:l.unitPriceMinor,differenceMinor:currentMinor===null?null:l.unitPriceMinor-currentMinor,override:currentMinor!==null&&l.unitPriceMinor!==currentMinor,conversionMissing:currentMinor===null};}
export function shipmentTotals(o){const ss=o.shipments.filter(s=>s.status!=='CANCELLED');const sum=a=>a.reduce((n,s)=>n+s.lines.reduce((x,l)=>x+l.quantity,0),0);return {required:o.lines.reduce((n,l)=>n+l.quantity,0),allocated:sum(ss),departed:sum(ss.filter(s=>s.actualDeparture)),arrived:sum(ss.filter(s=>s.actualArrival))};}
export function productionLeadTimeConfirmed(o){
 if(!['VERIFIED','APPROVED'].includes(o.pi?.status)||o.pi.revision!==o.revision||!Number.isSafeInteger(o.productionDays)||o.productionDays<=0)return false;
 const confirmation=o.productionLeadTimeConfirmation;
 return o.pi.commitmentConfirmed===true||!!confirmation&&confirmation.revision===o.revision&&confirmation.piId===o.pi.id&&confirmation.days===o.productionDays;
}
export function initialPaymentGateBlockers(o,gate=processGateAllowed){
 const blockers=[];
 if(o.pi?.status!=='APPROVED')blockers.push('Approve the PI before payment.');
 else if(o.scope==='LAE_IMPORT'&&o.pi.revision!==o.revision)blockers.push('Approve a matching PI for the current PO revision before payment.');
 if(o.scope!=='LAE_IMPORT'){
  if(!gate(o,'CONFIRM','PAYMENT'))blockers.push('Supplier PO acknowledgement is required before payment.');
  if(!gate(o,'SPEC_CONFIRM','PAYMENT'))blockers.push('Supplier technical specification confirmation is required before payment.');
  if(!gate(o,'ARTWORK','PAYMENT'))blockers.push('Approved artwork and supplier artwork confirmation are required before payment.');
 }
 return blockers;
}
function initialPaymentMilestones(state,o){return paymentSchedule(state,o).filter(m=>m.trigger==='PI'&&(o.scope!=='LAE_IMPORT'||m.amount>0));}
function reportedAdvanceCompletionDate(milestones,allocations){
 const outstanding=new Map(milestones.map(m=>[m.index,m.amount]));
 const dated=allocations.filter(a=>dateValid(a.payment.date)).sort((a,b)=>a.payment.date.localeCompare(b.payment.date));
 for(const a of dated){
  const unpaid=outstanding.get(a.termIndex);
  if(unpaid===undefined)continue;
  if(a.expectedMinor>=unpaid)outstanding.delete(a.termIndex);
  else outstanding.set(a.termIndex,unpaid-a.expectedMinor);
  if(!outstanding.size)return a.payment.date;
 }
 return dated.at(-1)?.payment.date||null;
}
export function initialPaymentStatus(state,o){
 const milestones=initialPaymentMilestones(state,o);
 if(!milestones.length)return {required:false,complete:!initialPaymentGateBlockers(o).length,completedAt:o.productionWindowStartedAt||null,milestones};
 if(!milestones.every(m=>m.reported>=m.amount))return {required:true,complete:false,completedAt:null,milestones};
 const relevant=allocationsFor(state,o.id).filter(a=>milestones.some(m=>m.index===a.termIndex));
 const completedAt=o.scope==='LAE_IMPORT'?reportedAdvanceCompletionDate(milestones,relevant):relevant.map(a=>a.payment.date).filter(Boolean).sort().at(-1)||null;
 return {required:true,complete:true,completedAt,milestones};
}
export function supplierArtworkPaymentPending(state,o){
 if(o.scope!=='LAE_IMPORT')return false;
 const payment=initialPaymentStatus(state,o);
 return payment.required&&!payment.complete;
}
export function technicalConfirmationGateBlockers(state,o,gate=processGateAllowed){
 if(o.pi?.status!=='APPROVED'||o.scope==='LAE_IMPORT'&&o.pi.revision!==o.revision)return ['Approve the supplier PI first.'];
 if(o.scope!=='LAE_IMPORT'&&!gate(o,'CONFIRM','TECHNICAL'))return ['Record supplier acknowledgement of the current PO first.'];
 if(o.scope==='LAE_IMPORT'){
  if(supplierArtworkPaymentPending(state,o))return ['Complete the required initial payment before confirming technical specifications.'];
  if(!gate(o,'ARTWORK','TECHNICAL'))return ['Record supplier artwork confirmation before confirming technical specifications.'];
 }
 return [];
}
export function productionLeadTimeGateBlockers(state,o,gate=processGateAllowed){
 const blockers=initialPaymentGateBlockers(o,gate);
 if(blockers.length)return blockers;
 if(supplierArtworkPaymentPending(state,o))return ['Complete the required initial payment before recording the production lead time.'];
 if(!gate(o,'ARTWORK','PRODUCTION_WINDOW'))return ['Record supplier artwork confirmation before recording the production lead time.'];
 if(!gate(o,'SPEC_CONFIRM','PRODUCTION_WINDOW'))return ['Confirm the technical specifications before recording the production lead time.'];
 if(!Number.isSafeInteger(o.productionDays)||o.productionDays<=0)return ['Record a positive whole number of production lead-time days on the PO.'];
 return [];
}
export function productionWindowMayStart(state,o){
 return o.scope==='LAE_IMPORT'&&o.revisions.length>0&&!['DRAFT','PENDING_APPROVAL'].includes(o.status)&&
  !o.deletedAt&&!o.manualClosed&&!o.amendment&&!o.productionWindowStartedAt&&!o.productionStartedAt&&!o.productionCompletedAt&&
  productionLeadTimeConfirmed(o)&&!productionLeadTimeGateBlockers(state,o).length;
}
export function orderStatus(o,state=null){
 if(o.manualClosed)return 'SHORT_CLOSED';
 if(['DRAFT','PENDING_APPROVAL'].includes(o.status))return o.status;
 const t=shipmentTotals(o);
 if(t.arrived>=t.required&&t.required)return 'PORT_ARRIVED';
 if(t.arrived)return 'PARTIAL_ARRIVAL';
 if(t.departed)return 'IN_TRANSIT';
 if(o.productionCompletedAt)return 'READY_TO_SHIP';
 if(o.productionStartedAt)return 'IN_PRODUCTION';
 if(o.preproductionSample?.status==='APPROVED')return 'READY_FOR_PRODUCTION';
 if(o.productionWindowStartedAt)return 'PRODUCTION_LEAD_TIME';
 if(o.scope!=='LAE_IMPORT'&&!processGateDone(o,'CONFIRM'))return 'AWAITING_ACK';
 if(!o.pi)return 'AWAITING_PI';
 if(o.pi.status!=='APPROVED')return 'PI_REVIEW';
 if(o.scope==='LAE_IMPORT'){
  if(state&&supplierArtworkPaymentPending(state,o))return 'AWAITING_PAYMENT';
  if(!processGateDone(o,'ARTWORK'))return 'AWAITING_ARTWORK_CONFIRM';
  if(!processGateDone(o,'SPEC_CONFIRM'))return 'AWAITING_SPEC_CONFIRM';
  if(!productionLeadTimeConfirmed(o))return 'AWAITING_LEAD_TIME_CONFIRM';
  if(state&&productionWindowMayStart(state,o))return 'SAMPLE_REQUIRED';
 }else{
  if(!processGateDone(o,'SPEC_CONFIRM'))return 'AWAITING_SPEC_CONFIRM';
  if(!processGateDone(o,'ARTWORK'))return 'AWAITING_ARTWORK_CONFIRM';
 }
 return 'AWAITING_PAYMENT';
}
export const STATUS_LABELS={DRAFT:'Draft',PENDING_APPROVAL:'Awaiting PO approval',AWAITING_ACK:'Supplier PO acknowledgement',AWAITING_PI:'Awaiting PI',PI_REVIEW:'PI verification / approval',AWAITING_SPEC_CONFIRM:'Technical confirmation',AWAITING_LEAD_TIME_CONFIRM:'Production lead time confirmation',AWAITING_ARTWORK_CONFIRM:'Artwork confirmation',AWAITING_PAYMENT:'Payment',PRODUCTION_LEAD_TIME:'Production lead time',SAMPLE_REQUIRED:'Pre-production sample required',READY_FOR_PRODUCTION:'Ready for bulk production',IN_PRODUCTION:'In production',READY_TO_SHIP:'Ready to ship',IN_TRANSIT:'In transit',PARTIAL_ARRIVAL:'Partially arrived',PORT_ARRIVED:'Port arrived',SHORT_CLOSED:'Short-closed'};
export const allocationsFor=(state,orderId)=>state.payments.filter(p=>p.status!=='VOID').flatMap(p=>p.allocations.filter(a=>a.orderId===orderId).map(a=>({...a,payment:p})));
export function financials(state,o){const a=allocationsFor(state,o.id);const realized=a.reduce((n,x)=>n+(x.realizedMinor??0),0),reported=a.reduce((n,x)=>n+x.expectedMinor,0),balance=orderTotal(o)-realized,pending=a.filter(x=>x.realizedMinor===null).length;return {total:orderTotal(o),reported,realized,balance,pending,status:balance===0&&!pending?'SETTLED':balance<0?'EXCESS TO SETTLE':reported?'PARTIALLY PAID':'UNPAID'};}
/** Largest-remainder-free cumulative allocation: all slices sum exactly to total. */
export function proportionalSlices(total,weights){const all=weights.reduce((n,w)=>n+w,0);if(!all)return weights.map(()=>0);let cumulative=0,allocated=0;return weights.map(w=>{cumulative+=w;const target=Number((BigInt(total)*BigInt(cumulative)+BigInt(Math.floor(all/2)))/BigInt(all));const slice=target-allocated;allocated=target;return slice;});}
export function paymentSchedule(state,o){const amounts=paymentTermAmounts(o.paymentTerms,orderTotal(o),o.currency);const active=o.shipments.filter(s=>s.status!=='CANCELLED');const values=active.map(s=>s.lines.reduce((n,l)=>n+l.quantity*o.lines.find(x=>x.id===l.lineId).unitPriceMinor,0));const remaining=orderTotal(o)-values.reduce((n,x)=>n+x,0);const allocations=allocationsFor(state,o.id);const out=[];o.paymentTerms.steps.forEach((step,index)=>{if(ciEnabled(o)&&step.trigger!=='PI')return;if(hasValueTerms(o.paymentTerms)&&amounts[index]===0)return;const emit=(amount,shipmentId,due,awaiting)=>{const all=allocations.filter(a=>a.termIndex===index&&(step.trigger==='PI'||a.shipmentId===shipmentId));out.push({...step,index,key:index+':'+(shipmentId||''),amount,shipmentId,shipmentLabel:active.find(s=>s.id===shipmentId)?.number||null,due,awaiting,paid:all.reduce((n,a)=>n+(a.realizedMinor??0),0),reported:all.reduce((n,a)=>n+a.expectedMinor,0),authorized:o.paymentAuthorizations.some(a=>!a.revokedAt&&a.revision===o.revision&&a.termIndex===index&&a.shipmentId===shipmentId)});};if(step.trigger==='PI')emit(amounts[index],null,o.pi?.approvedAt?addDays(o.pi.approvedAt,step.days):null,'PI approval');else{const slices=proportionalSlices(amounts[index],[...values,remaining]);active.forEach((s,j)=>emit(slices[j],s.id,step.trigger==='BL'?(s.blDate?addDays(s.blDate,step.days):null):s.etd,step.trigger==='BL'?'BL date':'ETD'));if(remaining>0)emit(slices.at(-1),null,null,'Shipment allocation');}});return out.concat(ciSchedule(state,o));}
export function hasDoc(o,type,shipmentId=null){return o.documents.some(d=>d.type===type&&d.status==='FINAL'&&(!shipmentId||d.shipmentId===shipmentId));}
export function planningEstimate(state,p){
 const route=state.routes.find(r=>r.id===p.routeId),production=Number(p.productionDays),transit=route?.transitDays,buffer=Number(p.planningBufferDays||0);
 if(!Number.isSafeInteger(production)||production<1||transit===null||transit===undefined||!Number.isSafeInteger(Number(transit))||Number(transit)<0||!Number.isSafeInteger(buffer)||buffer<0)return null;
 return {productionDays:production,transitDays:Number(transit),bufferDays:buffer,totalDays:production+Number(transit)+buffer};
}
function dPlanning(state,p,current=null){
 if(p.planningMode===undefined){
  if(current?.planningMode&&current.planningMode!=='LEGACY'){
   ensure(p.planningTat===undefined||Number(p.planningTat)===Number(current.planningTat),'Choose a planning basis and provide a reason to override the total.');
   p={...current,...p,planningMode:current.planningMode};
  }else return {planningTat:p.planningTat===undefined?current?.planningTat??null:p.planningTat?integer(p.planningTat,'Total planning days'):null};
 }
 ensure(['STANDARD','MANUAL','LEGACY'].includes(p.planningMode),'Choose a planning basis.');
 if(p.planningMode==='LEGACY'){ensure(current&&(!current.planningMode||current.planningMode==='LEGACY')&&Number(p.planningTat)===Number(current.planningTat),'Use a reasoned manual override to change the recorded total.');return {planningMode:'LEGACY',planningTat:current.planningTat};}
 const buffer=integer(p.planningBufferDays||0,'Additional planning buffer',0,3650),estimate=planningEstimate(state,{...p,planningBufferDays:buffer});
 if(p.planningMode==='MANUAL')ensure(text(p.planningOverrideReason),'Explain the manual total planning override.');
 return {planningMode:p.planningMode,planningBufferDays:buffer,planningStandardDays:estimate?.totalDays??null,planningBasis:estimate,planningTat:p.planningMode==='MANUAL'?integer(p.planningTat,'Total planning days'):estimate?.totalDays??null,planningOverrideReason:p.planningMode==='MANUAL'?text(p.planningOverrideReason):''};
}
export function issueReadiness(state,o){const gaps=[...costCenterReadiness(o)];try{paymentTermAmounts(o.paymentTerms,orderTotal(o),o.currency);}catch(e){gaps.push(e.message);}if(referenceConflict(state,{kind:'PO',number:o.number,orderId:o.id}))gaps.push('PO number conflicts with a retained order. Ask Admin to review the historical numbering before proceeding.');if(text(o.number).length>120)gaps.push('PO number must contain at most 120 characters.');if((o.priceListCurrency||o.currency)!==o.currency&&priceListInvoiceMinor({currency:o.priceListCurrency,unitPriceMinor:0},o)===null)gaps.push('Price-list exchange rate and date');const v=state.vendors.find(v=>v.id===o.vendorId);if(v?.status!=='ACTIVE')gaps.push('Linked VMS vendor must be ACTIVE');if(!documentReferenceKey(o.number))gaps.push('PO number');if(!dateValid(o.requestedPortDate))gaps.push('Required destination-port date');if(!o.planningTat)gaps.push('Total planned days to India port: select a route with transit days or enter a reasoned manual override');if(!state.routes.some(r=>r.id===o.routeId))gaps.push('Valid route');for(const l of o.lines){const b=state.bases.find(b=>b.id===l.baseId),i=state.items.find(i=>i.id===l.itemId),approved=b?.specifications?.filter(s=>s.status==='APPROVED')||[];if(!i?.active)gaps.push(l.code+': inactive item');if(b?.vendorId!==o.vendorId)gaps.push(l.code+': supplier mismatch');if(!l.brand)gaps.push(l.code+': brand mapping');if(i?.brandDeltaStatus==='PENDING')gaps.push(l.code+': a submitted brand-specific PLM change is awaiting Product Manager approval');if(approved.length&&!approvedSpec(state,l.baseId,l.specId))gaps.push(l.code+': select an approved technical package');if(approved.length&&b?.specifications.some(s=>s.status==='PENDING')&&!state.settings.allowPreviousApprovedSpec)gaps.push(l.code+': newer version pending approval');if(l.unitPriceMinor<=0)gaps.push(l.code+': positive unit price');}return gaps;}
export function flagsFor(state,o,today=isoDay()){const list=[];const push=(id,level,label,detail,owner='Purchase')=>list.push({id:o.id+'-'+id,orderId:o.id,level,label,detail,owner});for(const x of pendingProcessExemptions(o))push('exemption-'+x.id,x.due<today?'critical':'warning','Deferred process pending'+(x.due<today?' — overdue':''),x.stage+': '+x.reason+' · due '+x.due,x.ownerName);const closed=['PORT_ARRIVED','SHORT_CLOSED'].includes(orderStatus(o));if(!closed&&o.planningTat&&o.planningTat<o.productionDays)push('tat-production','warning','Total planning time is shorter than production','Review total planned days to India port and the supplier production commitment.','Purchase');if(o.legacyGaps.length)push('legacy','warning','Legacy record gaps',o.legacyGaps.join('; '));const missingPlm=missingApprovedPlmLines(state,o);if(missingPlm.length)push('plm-missing','warning','PLM specification not available',`${[...new Set(missingPlm.map(l=>l.baseItemCode||l.baseCode||l.code))].join(', ')}: no approved PLM revision exists. PO workflow may proceed with this warning; PLM is not marked approved.`,'PLM / Purchase');if(!closed&&o.requestedPortDate&&o.planningTat&&daysBetween(o.createdAt.slice(0,10),o.requestedPortDate)<o.planningTat)push('planning','warning','Insufficient planning buffer','Requested lead time was shorter than the recorded planning TAT.','Sales planning');if(['DRAFT','PENDING_APPROVAL'].includes(o.status))for(const l of o.lines){const pv=priceVarianceForLine(state,o,l,today);if(pv?.conversionMissing)push('fx-'+l.id,'warning','Price-list exchange rate required',l.code+': enter the current exchange rate and date before proceeding.','Purchase');if(pv?.override)push('price-'+l.id,'warning','PO price differs from supplier price list',`${l.code}: ${formatMoney(l.unitPriceMinor,o.currency)} vs current ${formatMoney(pv.currentMinor,o.currency)}. Review before issue.`,'Purchase');}if(!closed&&o.revisions.length){if(!o.pi)push('pi','warning','Supplier PI pending','Record the supplier proforma invoice.');if(o.scope!=='LAE_IMPORT'&&o.confirmation?.revision!==o.revision)push('confirm','warning','Supplier acknowledgement pending','Current PO revision requires confirmation evidence.');if(!o.artwork.current)push('artwork','warning','Artwork approval pending','Product Manager sign-off and supplier artwork confirmation are needed.');}
 if(o.productionStartedAt&&!o.productionCompletedAt){const due=o.productionDue;const d=daysBetween(today,due);if(d<0)push('prod','critical','Production overdue',`${-d} days past current commitment.`,'Supplier');else if(d<=state.settings.warningDays)push('prod','warning','Production due soon',`${d} days to completion commitment.`,'Supplier');if(o.productionDue>o.baselineProductionDue)push('shift','warning','Production commitment moved',`+${daysBetween(o.baselineProductionDue,o.productionDue)} days against original commitment.`,'Supplier');}
 if(!closed)for(const t of o.tasks.filter(t=>!t.completedAt)){const d=daysBetween(today,t.due);if(d<0)push(t.id,'critical','Follow-up overdue',`${t.title}: ${-d} days overdue.`);else if(d<=state.settings.warningDays)push(t.id,'warning','Follow-up due soon',`${t.title}: ${d} days remaining.`);}
 for(const s of o.shipments.filter(s=>s.status!=='CANCELLED')){if(!s.actualDeparture&&s.etd<today)push(s.id+'etd','critical','Shipment departure overdue',s.number+': no actual departure recorded.','Logistics');if(!s.actualArrival&&s.eta<today)push(s.id+'eta','critical','Port ETA overdue',s.number+': no actual arrival recorded.','Logistics');else if(!s.actualArrival&&s.eta>s.baselineEta)push(s.id+'eta-shift','warning','ETA revised later',s.number+': '+daysBetween(s.baselineEta,s.eta)+' days beyond baseline.','Logistics');if(s.actualDeparture&&!s.blNumber)push(s.id+'bl','warning','Final BL pending',s.number+': final BL / verification is required after vessel loading.','Logistics');if(s.blNumber&&!s.insurance?.insuredAt)push(s.id+'insurance','warning','Shipment insurance pending',s.number+': insure the shipment under the company master policy after final BL verification.','Logistics');}
 if(o.scope!=='LAE_IMPORT'&&o.pi?.status==='APPROVED'&&o.confirmation?.revision!==o.revision)push('po-ack','warning','Supplier PO acknowledgement pending','Upload the supplier acknowledgement for the current PO revision.','Purchase');if(o.pi?.status==='APPROVED'&&o.technicalConfirmation?.revision!==o.revision)push('tech-confirm','warning','Technical specification confirmation pending',o.scope==='LAE_IMPORT'?'Attach the supplier confirmation of the current technical package after supplier artwork confirmation.':'Supplier email / WeChat confirmation of the current technical package is required before payment.','Purchase');if(o.scope==='LAE_IMPORT'&&o.pi?.status==='APPROVED'&&!productionLeadTimeConfirmed(o))push('lead-time-confirm','warning','Supplier production lead time pending','Confirm the agreed production lead time after the supplier confirms the artwork and technical specifications.','Purchase');if(o.pi?.status==='APPROVED'&&!processGateDone(o,'ARTWORK'))push('art-confirm','warning','Artwork confirmation pending',o.scope==='LAE_IMPORT'?(supplierArtworkPaymentPending(state,o)?'Prepare and approve artwork internally. Record supplier artwork confirmation after the required initial payment.':'Complete artwork approval and record the supplier artwork acknowledgement.'):'Complete artwork approval and supplier artwork acknowledgement before payment.','Purchase');if(!initialPaymentGateBlockers(o).length&&!initialPaymentStatus(state,o).complete)push('initial-payment','warning','Payment pending','Complete the initial / advance payment with SWIFT evidence before the production lead-time clock starts.','Purchase');if(o.productionWindowStartedAt&&!o.preproductionSample)push('sample-complete','warning','Pre-production sample completion pending','Production lead time is active; record the completed sample before approval and bulk production.','Purchase');else if(o.productionWindowStartedAt&&o.preproductionSample?.status!=='APPROVED')push('sample-approve','warning',o.preproductionSample?.status==='REJECTED'?'Pre-production sample rejected':'Pre-production sample approval pending',o.preproductionSample?.status==='REJECTED'?'Record a corrected sample, then approve it before bulk production.':'Purchase Executive / Manager approval is required before bulk production.','Purchase');
 if(o.productionStartedAt&&!o.productionCompletedAt&&o.bulkQc?.result!=='PASS')push('bulk-qc','warning','Bulk production QC pending','Production completion is blocked until bulk QC is confirmed PASS.','Purchase');
 for(const s of o.shipments.filter(s=>s.status!=='CANCELLED')){const rv=rateVariance(state,s);if(s.bookingStatus==='BOOKED'&&!s.scmInvoiceId&&!s.forwarderRef)push(s.id+'ref','warning','Forwarder Ref pending',s.number+': weekly tracking cannot auto-match until the forwarding-agent Ref is recorded.','Logistics');if(rv?.flag)push(s.id+'freight','warning','Freight above current weekly rate',s.number+': booked USD '+rv.booked.toFixed(0)+' vs latest USD '+rv.market.toFixed(0)+' (+'+rv.difference.toFixed(0)+'). Consider cancellation / rebooking if feasible.','Logistics');if(!s.actualDeparture&&s.bookingStatus==='RELEASED'&&(!s.scmInvoiceId||s.scmRoId)){const miss=shippingDocReadiness(o,s);if(miss.length)push(s.id+'docs','warning','Pre-vessel documents pending',s.number+': '+miss.join(', ').replaceAll('_',' ')+' before loaded-on-vessel confirmation.','Logistics');}}
 for(const m of paymentSchedule(state,o))if(m.due&&m.due<today&&m.paid<m.amount)push('pay'+m.key,'critical','Payment milestone overdue',m.name+' due '+m.due,'Payment follow-up');const f=financials(state,o);if(f.pending)push('receipt','warning','Supplier realization pending',f.pending+' remittance allocation(s) need supplier acknowledgement.','Accounts follow-up');if(f.balance<0)push('excess','warning','Excess on original order',formatMoney(-f.balance,o.currency)+' remains to be settled on this order.','Accounts follow-up');if(state.vendors.find(v=>v.id===o.vendorId)?.status!=='ACTIVE'&&!closed)push('vendor','warning','Vendor no longer ACTIVE','Existing order stays open; new orders are blocked.','VMS');return list;}
function dBocReference(p,currency){if(!text(p.bocUsdRmbRate))return null;ensure(currency==='USD','USD to RMB (BOC) is only available for USD remittances.');return toRate(p.bocUsdRmbRate);}
function dFindOrder(state,id,u,edit=false){const o=state.orders.find(o=>o.id===id);ensure(o,'Order not found.','NOT_FOUND');ensure(scopeAllowed(u,o.scope),'This order is outside your assigned division.','FORBIDDEN');ensure(!o.deletedAt,'This PO is deleted. An administrator must restore it before changes.');ensure(isBusinessOrder(o),'This PO is retained as test data and is read-only.');if(edit)ensure(canEdit(u,o),'Only the assigned Purchase Executive or Purchase Manager may update this order.','FORBIDDEN');return o;}
export function paymentTermsFor(state,kind='SUPPLIER',includeInactive=false){
 const saved=state.paymentTermTemplates||[],ids=new Set(saved.map(t=>t.id));
 return [...TERMS.filter(t=>!ids.has(t.id)).map(t=>({...t,kind:'SUPPLIER',active:true,revision:0})),...saved].filter(t=>t.kind===kind&&(includeInactive||t.active!==false));
}
export const milestoneType=step=>step.type||'PERCENT';
export const hasValueTerms=terms=>terms?.steps?.some(s=>milestoneType(s)!=='PERCENT');
export function paymentStepLabel(s){return milestoneType(s)==='BALANCE'?'Remaining balance':milestoneType(s)==='FIXED'?formatMoney(toMinor(s.amount),s.currency):s.percent+'%';}
export function paymentTermsSummary(terms){return terms.steps.map(s=>paymentStepLabel(s)+' '+s.name+(hasValueTerms(terms)?' ('+({PI:'Order confirmation / PI approval',SHIPMENT:'Before loading',BL:'Against telex / BL date'})[s.trigger]+(Number(s.days)?' + '+s.days+' days':'')+')':'')).join(' · ');}
function dTerms(terms){
 ensure(terms?.steps?.length>0&&terms.steps.length<10,'Payment terms need one to nine milestones.');
 let percent=0,balance=0,fixed=0;
 for(const [i,s] of terms.steps.entries()){
  ensure(text(s.name)&&text(s.name).length<=120,'Payment milestone name is required (maximum 120 characters).');
  const type=milestoneType(s);ensure(['PERCENT','FIXED','BALANCE'].includes(type),'Choose Percentage, Fixed amount or Remaining balance.');
  if(type==='PERCENT')percent+=integer(s.percent,'Milestone percentage',1,100);
  if(type==='FIXED'){ensure(toMinor(s.amount)>0,'Fixed advance must be greater than zero.');ensure(CURRENCIES.includes(s.currency),'Select a currency for the fixed amount.');fixed++;}
  if(type==='BALANCE'){balance++;ensure(i===terms.steps.length-1,'Remaining balance must be the final milestone.');ensure(s.trigger!=='PI','Remaining balance must be due at shipment or against telex / BL.');}
  ensure(['PI','SHIPMENT','BL'].includes(s.trigger),'Unsupported payment trigger.');
  integer(s.days??0,'Credit days',0,365);
 }
 ensure(balance<=1,'Use only one remaining-balance milestone.');
 if(fixed||balance){ensure(balance===1,'Fixed / mixed terms need one final Remaining balance milestone.');ensure(percent<=100&&(!fixed||percent<100),'Advance percentages leave no room for fixed amounts.');
  ensure(new Set(terms.steps.filter(s=>milestoneType(s)==='FIXED').map(s=>s.currency)).size<=1,'Fixed amounts must use the same currency.');
 }else ensure(percent===100,'Payment percentages must total 100%.');
}
export function paymentTermAmounts(terms,totalMinor,currency){
 dTerms(terms);ensure(Number.isSafeInteger(totalMinor)&&totalMinor>=0,'Invalid order total.');
 if(!hasValueTerms(terms))return proportionalSlices(totalMinor,terms.steps.map(s=>s.percent));
 let used=0;
 const amounts=terms.steps.map(s=>{const type=milestoneType(s);if(type==='BALANCE')return 0;
  if(type==='FIXED')ensure(s.currency===currency,'Fixed payment currency must match the PO currency. Choose matching terms; no automatic conversion.');
  const amount=type==='FIXED'?toMinor(s.amount):Number((BigInt(totalMinor)*BigInt(s.percent)+50n)/100n);used+=amount;return amount;});
 ensure(used<=totalMinor,'Advance amounts exceed the order value. Reduce the advances or select different terms.');
 amounts[terms.steps.findIndex(s=>milestoneType(s)==='BALANCE')]=totalMinor-used;return amounts;
}
// An approved advance variance changes this order's schedule, never the supplier master.
export function advanceChangePreview(state,o,termIndex,paymentMinor){
 const index=Number(termIndex),steps=o.paymentTerms.steps,last=steps.length-1;
 ensure(Number.isInteger(index)&&index>=0&&index<last&&steps[index].trigger==='PI','Select an initial advance before the final balance.');
 ensure(steps[last].trigger!=='PI','The final payment is saved as a PI advance. Review this order’s payment stages before changing the advance.');
 ensure(Number.isSafeInteger(paymentMinor)&&paymentMinor>0,'Enter a positive payment equivalent in the PO currency.');
 const before=paymentTermAmounts(o.paymentTerms,orderTotal(o),o.currency),row=paymentSchedule(state,o).find(m=>m.index===index);
 ensure(row&&row.reported<row.amount,'This advance is already complete.');
 const after=[...before];after[index]=row.reported+paymentMinor;after[last]-=after[index]-before[index];
 ensure(after[last]>=0,'The changed advance would exceed the order value after retaining intermediate payments.');
 const terms={...clone(o.paymentTerms),steps:steps.map((s,i)=>i===last?{name:s.name,type:'BALANCE',trigger:s.trigger,days:s.days}:({name:s.name,type:'FIXED',amount:major(after[i]),currency:o.currency,trigger:s.trigger,days:s.days}))};
 paymentTermAmounts(terms,orderTotal(o),o.currency);
 dValidatePaymentTermsChange(state,o,terms);
 return {terms,before,after,index,finalIndex:last,previousOutstanding:row.amount-row.reported,paymentMinor};
}
function dValidatePaymentTermsChange(state,o,terms,lines=o.lines){
 paymentTermAmounts(terms,orderTotal({lines}),o.currency);
 // Preserve the identity of every allocation, including void history.
 for(const p of state.payments)for(const a of p.allocations.filter(a=>a.orderId===o.id)){
  const before=o.paymentTerms.steps[a.termIndex],after=terms.steps[a.termIndex];
  ensure(after&&after.name===before?.name&&after.trigger===before?.trigger,'A recorded payment milestone cannot be removed, renamed or moved to another stage.');
 }
 const projected=paymentSchedule(state,{...o,lines,paymentTerms:terms});
 for(const old of paymentSchedule(state,o)){
  const next=projected.find(m=>m.key===old.key);
  ensure(Math.max(old.reported,old.paid)<=(next?.amount||0),'The revised milestone would be less than an already recorded or realized payment. Reconcile that payment first.');
 }
}
function dAcceptPaymentTermsChange(state,o,terms,p,ctx,log,source){
 ensure(!ciEnabled(o),'CI settlement is enabled. Review the CI policy and invoice adjustment instead of changing legacy payment terms.');
 ensure(['ADMIN','MANAGER'].includes(ctx.user.role),'Purchase Manager or Admin approval is required for payment-term changes.','FORBIDDEN');
 ensure(o.pi?.status==='APPROVED'&&!o.manualClosed&&!o.amendment,'An open order with an approved PI and no pending PO revision is required.');
 ensure(p.confirmChange===true,'Confirm the revised payment amounts and stages.');
 ensure(text(p.changeReason),'Enter a reason for the payment-term change.');
 dValidatePaymentTermsChange(state,o,terms);
 const before=clone(o.paymentTerms),change={id:ctx.id(),at:ctx.now,actorId:ctx.user.id,actorName:ctx.user.name,actorRole:ctx.user.role,status:'ACCEPTED',source,reason:text(p.changeReason),before,after:clone(terms),beforeAmounts:paymentTermAmounts(before,orderTotal(o),o.currency),afterAmounts:paymentTermAmounts(terms,orderTotal(o),o.currency),currency:o.currency,orderRevision:o.revision};
 o.paymentTerms=clone(terms);(o.paymentTermsChanges??=[]).push(change);
 for(const a of o.paymentAuthorizations)if(!a.revokedAt){a.revokedAt=ctx.now;a.revokedBy=ctx.user.name;a.revokedById=ctx.user.id;a.revocationReason='Payment terms changed: '+change.reason;}
 log(o,'ORDER_PAYMENT_TERMS_CHANGED','Purchase Manager / Admin accepted revised payment terms: '+change.reason,before,change);
 return change;
}
function dRequireValueAdvance(state,o){if(hasValueTerms(o.paymentTerms))ensure(o.pi?.status==='APPROVED'&&initialPaymentStatus(state,o).complete,'Complete the current initial advance before continuing production or shipment.');}
function dTermsRevision(state,o,lines,terms){
 paymentTermAmounts(terms,orderTotal({lines}),o.currency);
 const agreementChanged=JSON.stringify(terms)!==JSON.stringify(o.paymentTerms)||orderTotal({lines})!==orderTotal(o);
 if(agreementChanged){
  ensure(!ciEnabled(o),'CI settlement is enabled. Retain the PI advance terms; review CI amounts and the CI release rule separately.');
  if(hasValueTerms(terms)||hasValueTerms(o.paymentTerms))ensure(!allocationsFor(state,o.id).length,'Recorded payments exist. Reconcile or void them through the controlled correction flow before changing the payment terms or order value.');
 }
 // Equal PO totals can still redistribute obligations between shipments when
 // individual line values change. Compare each current shipment milestone.
 const previous=paymentSchedule(state,o),projected=paymentSchedule(state,{...o,lines,paymentTerms:terms});
 if(agreementChanged||previous.length!==projected.length||previous.some(m=>projected.find(x=>x.key===m.key)?.amount!==m.amount))dValidatePaymentTermsChange(state,o,terms,lines);
}
// The same current-state checks run at proposal and approval: a pending proposal
// must never authorize quantities or obligations which changed while it waited.
export function amendmentReadiness(state,o,a=o.amendment){
 if(!a)return ['No amendment is pending.'];
 const gaps=[...costCenterReadiness(a,hasCostCenterAllocations(o))];
 if(o.shipments.some(s=>s.actualDeparture)&&JSON.stringify(a.costCenterIds)!==JSON.stringify(o.costCenterIds))gaps.push('Do not change cost-centre selection after departure; retain the issued destination planning.');
 if(o.manualClosed||orderStatus(o)==='PORT_ARRIVED')gaps.push('Do not change fulfilled orders; use a documented correction/claim.');
 if(a.lines.length!==o.lines.length||!a.lines.every(l=>o.lines.some(x=>x.id===l.id&&x.itemId===l.itemId)))gaps.push('This alpha supports changing existing line quantities, prices and versions only.');
 for(const l of a.lines){
  const allocated=o.shipments.filter(s=>s.status!=='CANCELLED').flatMap(s=>s.lines).filter(x=>x.lineId===l.id).reduce((n,x)=>n+x.quantity,0);
  if(l.quantity<allocated)gaps.push(`${l.code}: quantity cannot be below shipment allocations (${allocated} reserved; ${l.quantity} proposed). Revise the proposal or cancel the unshipped allocation first.`);
  if(o.shipments.some(s=>s.actualDeparture&&s.lines.some(x=>x.lineId===l.id))&&JSON.stringify(l)!==JSON.stringify(o.lines.find(x=>x.id===l.id)))gaps.push(`${l.code}: a departed line cannot be changed; use a separate residual order.`);
 }
 if(o.shipments.some(s=>s.actualDeparture)&&JSON.stringify(a.paymentTerms)!==JSON.stringify(o.paymentTerms))gaps.push('Do not change payment terms after departure.');
 // Validate allocation structure before projecting financial schedules.
 if(!gaps.length)try{dTermsRevision(state,o,a.lines,a.paymentTerms);}catch(e){if(!(e instanceof RuleError))throw e;gaps.push(e.message);}
 return gaps;
}

function dCurrentPiMatches(o){return o.pi?.status==='APPROVED'&&o.pi.revision===o.revision&&o.pi.currency===o.currency&&o.pi.amountMinor===orderTotal(o)&&o.pi.quantity===o.lines.reduce((n,l)=>n+l.quantity,0)&&o.pi.termsConfirmed&&(o.scope==='LAE_IMPORT'||o.pi.commitmentConfirmed);}

function dRequireBlPayment(o,m,date=null){
 if(m?.trigger!=='BL')return;
 const s=o.shipments.find(s=>s.id===m.shipmentId&&s.status!=='CANCELLED');
 ensure(text(s?.blNumber)&&dateValid(s?.blDate),'Record the final BL for this shipment before authorizing or recording its against-BL payment.');
 if(date)ensure(date>=s.blDate,'Against-BL payment date cannot be before the final BL date.');
}

// A residual remittance settles acknowledged short realization only. All values
// stay in invoice-currency minor units; an unacknowledged top-up reserves its cap
// by making the next settlement ineligible until supplier receipt is recorded.
export function residualSettlementStatus(state,o){
 const f=financials(state,o),schedule=paymentSchedule(state,o);
 let reason='';
 if(ciEnabled(o))reason='CI balances are settled per invoice; reconcile supplier receipt differences separately.';
 else if(o.deletedAt||!isBusinessOrder(o)||!o.revisions.length)reason='An issued, active business order is required.';
 else if(!dCurrentPiMatches(o))reason='Approve a matching PI for the current PO revision first.';
 else if(o.amendment)reason='Resolve the pending PO revision before settling the shortfall.';
 else if(schedule.some(m=>m.reported<m.amount))reason='Record all original payment obligations before settling a supplier shortfall.';
 else if(f.pending)reason='Record supplier realization for every pending payment before another settlement.';
 else if(f.balance<=0)reason='There is no remaining supplier shortfall on this order.';
 const availableMinor=reason?0:f.balance;
 const milestones=schedule.filter(m=>(m.trigger==='PI'||m.shipmentId)&&m.paid<m.amount).map(m=>({index:m.index,shipmentId:m.shipmentId,key:m.key,name:m.name,availableMinor:Math.max(0,Math.min(availableMinor,m.amount-m.paid)),authorized:m.authorized}));
 if(!reason&&!milestones.some(m=>m.availableMinor>0))reason='No payment milestone has a remaining supplier shortfall.';
 return {eligible:!reason,availableMinor:reason?0:availableMinor,reportedMinor:f.reported,realizedMinor:f.realized,pending:f.pending,reason,milestones};
}

function dResidualSettlement(state,o,m,expected,p,ctx,reservedByOrder){
 ensure(canPerformApproval(ctx.user,'AUTHORIZE_PAYMENT',o.scope,ctx.now,state,o),'Payment authorization access is required for an additional supplier settlement.','FORBIDDEN');
 const status=residualSettlementStatus(state,o);ensure(status.eligible,status.reason);
 const cap=status.milestones.find(x=>x.key===m.key),reserved=reservedByOrder.get(o.id)||0;
 ensure(expected>0&&expected<=(cap?.availableMinor||0)&&expected<=status.availableMinor-reserved,'Additional settlement exceeds the acknowledged supplier shortfall.');
 reservedByOrder.set(o.id,reserved+expected);
 return {reason:text(p.settlementReason),authorizedAt:ctx.now,authorizedBy:ctx.user.name,authorizedById:ctx.user.id,orderShortfallMinor:status.availableMinor,milestoneShortfallMinor:cap.availableMinor};
}

export const documentReferenceKey=normalizedDocumentReference;
export function referenceConflict(state,{kind,number,orderId=null,vendorId=null,shipmentId=null}){
 const normalized=documentReferenceKey(number);
 if(!normalized)return false;
 const registered=kind==='INVOICE'?(state.scm?.invoices||[]).filter(i=>i.vendorId===vendorId&&documentReferenceKey(i.number)===normalized):[];
 const matching=registered.find(i=>!i.cancelledAt);
 const sameInvoiceMember=(oid,sid)=>matching?.members.some(m=>m.orderId===oid&&m.shipmentId===sid);
 if(registered.length&&!sameInvoiceMember(orderId,shipmentId))return true;
 const archivedMember=(oid,sid)=>registered.some(i=>i.cancelledAt&&i.members.some(m=>m.orderId===oid&&m.shipmentId===sid));
 return state.orders.some(o=>{
  if(kind==='PO')return o.id!==orderId&&[o.number,...(o.numberHistory||[]),...(o.revisions||[]).map(r=>r.snapshot?.number)].some(n=>documentReferenceKey(n)===normalized);
  if(o.vendorId!==vendorId)return false;
  if(kind==='PI')return o.id!==orderId&&[o.pi,...(o.piHistory||[])].some(pi=>pi&&documentReferenceKey(pi.number)===normalized);
  return (o.documents||[]).some(d=>d.type==='COMMERCIAL_INVOICE'&&(o.id!==orderId||(d.shipmentId||null)!==(shipmentId||null))&&!sameInvoiceMember(o.id,d.shipmentId)&&!archivedMember(o.id,d.shipmentId)&&documentReferenceKey(d.invoiceNumber)===normalized);
 });
}
function dUniqueReference(state,options){ensure(documentReferenceKey(options.number)&&text(options.number).length<=120,'Reference must contain 1–120 visible characters.');ensure(!referenceConflict(state,options),options.kind+' number is already reserved by another '+(options.kind==='PO'?'order.':'record for this supplier.'));}
function dLines(state,input,vendorId,ctx,currency,invoiceCurrency=currency,priceConversion=null){ensure(input?.length>0&&input.length<=100,'Add 1–100 order lines.');const seen=new Set(),lineIds=new Set();const lines=input.map(l=>{const i=state.items.find(i=>i.id===l.itemId),b=state.bases.find(b=>b.id===i?.baseId);ensure(i&&i.active&&b,'Select an active item with an explicit base product.');ensure(b.vendorId===vendorId,'All items must belong to the order’s linked supplier.');ensure(!seen.has(i.id),'A brand SKU can appear only once per PO.');seen.add(i.id);const quantity=integer(l.quantity,'Quantity'),unitPriceMinor=l.unitPriceMinor===undefined?toMinor(l.unitPrice):integer(l.unitPriceMinor,'Unit price',0,1e12);const pl=currentApprovedPrice(state,vendorId,b.id,currency,ctx.now.slice(0,10));const converted=pl?priceListInvoiceMinor(pl,{currency:invoiceCurrency,priceConversion}):null;ensure(!pl||converted!==null,'Enter the price-list exchange rate and date.');const lineId=l.id??ctx.id();ensure(typeof lineId==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(lineId),'Line ID must be a valid identifier.');ensure(!lineIds.has(lineId),'Order line IDs must be unique.');lineIds.add(lineId);return {id:lineId,itemId:i.id,code:i.code,erpItemCode:i.code,name:i.name,brand:i.brand,brandPrefix:i.brandPrefix||'',baseId:b.id,baseCode:b.code,baseItemCode:b.code,category:i.category,quantity,...(Object.hasOwn(l,'costCenterAllocations')?{costCenterAllocations:clone(l.costCenterAllocations)}:{}),unitPriceMinor,specId:l.specId||null,artworkNotes:text(l.artworkNotes??i.artworkNotes),priceListSnapshot:pl?{entryId:pl.id,currency:pl.currency,unitPriceMinor:pl.unitPriceMinor,effectiveDate:pl.effectiveDate,revision:pl.revision||1,baseItemCode:b.code,...(priceConversion?{invoiceCurrency,invoiceUnitPriceMinor:converted,conversion:clone(priceConversion)}:{})}:null,priceOverride:!!pl&&unitPriceMinor!==converted};});ensure(Number.isSafeInteger(orderTotal({lines}))&&orderTotal({lines})<=1e12,'PO amount exceeds the supported limit.');return lines;}
function dCostCenters(input,lines,previous=null){try{return normalizeCostCenterAllocationInput(input,lines,previous,{autoAssignSingle:true});}catch(error){if(!(error instanceof CostCenterError))throw error;throw new RuleError(error.message);}}
function dCostCenterFields(value){return Object.hasOwn(value,'costCenterIds')?{costCenterIds:clone(value.costCenterIds),costCenter:costCenterSummary(value.costCenterIds)}:Object.hasOwn(value,'costCenter')?{costCenter:value.costCenter}:{};}
function dEvidence(state,ids,orderId,scope='LAE_IMPORT'){const fileIds=[...new Set(Array.isArray(ids)?ids:[ids])];ensure(fileIds.length,'Upload the supporting evidence file first.');const attachments=fileIds.map(id=>{const f=state.files.find(f=>f.id===id);ensure(f&&f.scope===scope,'Upload the supporting evidence file first.');if(orderId)ensure(f.orderIds.includes(orderId),'Evidence must belong to this order.');return f;});return {...attachments[0],fileIds,attachments};}
function dAttach(o,f,type,ctx,shipmentId=null){const documents=(f.attachments||[f]).map(file=>({id:ctx.id(),fileId:file.id,name:file.name,mime:file.mime,size:file.size,type,shipmentId,status:'FINAL',revision:o.revision,uploadedAt:ctx.now,uploadedBy:ctx.user.name}));o.documents.push(...documents);return documents.length===1?documents[0]:{fileIds:documents.map(d=>d.fileId),documents};}
function dEvent(state,ctx,entityType,entityId,action,summary,previous=null,updated=null){const approvalCommand=ctx.command==='RETURN_PI'?'APPROVE_PI':ctx.command==='RETURN_AMENDMENT'?'APPROVE_AMENDMENT':action==='RESIDUAL_PAYMENT_REPORTED'||['CONFIGURE_CI_PAYMENTS','APPROVE_COMMERCIAL_INVOICE','CANCEL_COMMERCIAL_INVOICE'].includes(ctx.command)?'AUTHORIZE_PAYMENT':ctx.command;const event={id:ctx.id(),at:ctx.now,actorId:ctx.user.id,actorName:ctx.user.name,entityType,entityId,action,summary,oldValue:clone(previous),newValue:clone(updated),source:'User action',...(APPROVAL_STAGES.some(s=>s.command===approvalCommand)?{approvalControl:{command:ctx.command,revision:state.approvalControls?.revision||0,roles:['ADMIN',...approvalRoles(state,approvalCommand)]}}:{})};state.events.push(event);return event;}
function dSnapshot(state,o,ctx){const missingPlm=missingApprovedPlmLines(state,o).map(l=>({lineId:l.id,erpItemCode:l.code,baseItemCode:l.baseItemCode||l.baseCode||null,status:'PLM_SPECIFICATION_NOT_AVAILABLE'}));return {number:o.number,currency:o.currency,vendor:clone(state.vendors.find(v=>v.id===o.vendorId)),scope:o.scope,requestedPortDate:o.requestedPortDate,paymentMethod:o.paymentMethod,priceListCurrency:o.priceListCurrency,priceConversion:clone(o.priceConversion||null),paymentTerms:clone(o.paymentTerms),incoterm:o.incoterm,route:clone(state.routes.find(r=>r.id===o.routeId)),productionDays:o.productionDays,planningTat:o.planningTat,planningMode:o.planningMode||'LEGACY',planningBasis:clone(o.planningBasis||null),planningOverrideReason:o.planningOverrideReason||'',warehouse:o.warehouse,...dCostCenterFields(o),channel:o.channel,notes:o.notes,lines:o.lines.map(l=>({...clone(l),specification:clone(approvedSpec(state,l.baseId,l.specId))})),plmWarnings:missingPlm,artwork:clone(o.artwork.current),artworkHistory:clone(o.artwork.history),attachments:o.documents.filter(d=>['ARTWORK','SPECIFICATION'].includes(d.type)).map(clone),totalMinor:orderTotal(o),at:ctx.now,by:ctx.user.name};}
function dActual(date,label,ctx,min){dateRequired(date,label);ensure(date<=ctx.now.slice(0,10),label+' cannot be in the future.');if(min)ensure(date>=min,label+' cannot precede '+min+'.');}
function dLate(baseline,actual,reason,remarks){ensure(text(remarks),'Remarks are mandatory.');const delay=Math.max(0,daysBetween(baseline,actual));if(delay)ensure(REASONS.includes(reason),'Select a standard reason for the delay.');return {delayDays:delay,reason:delay?reason:null,remarks:text(remarks)};}
const supplierFollowUpTitle='Supplier follow-up';
function dTask(o,ctx,due,title=supplierFollowUpTitle,recurring=true){return {id:ctx.id(),title,due:due||addDays(ctx.now,o.followupFrequency===2?3:7),ownerId:o.buyerId,recurring,completedAt:null,createdAt:ctx.now};}
export function nextPoSupplierFollowUp(order){
 const due=t=>dateValid(t.due)?t.due:'9999-12-31';
 return (order.tasks||[]).filter(t=>!t.completedAt&&!t.systemClosed&&!t.bookingShipmentId&&
  (t.supplierConversationEventId||t.recurring===true&&t.title===supplierFollowUpTitle))
  .sort((a,b)=>Number(Boolean(b.supplierConversationEventId))-Number(Boolean(a.supplierConversationEventId))||
   due(a).localeCompare(due(b))||a.id.localeCompare(b.id))[0];
}
const bookingTaskTitle=s=>'Container booking · '+s.number;
const bookingCancelledOutcome='Not applicable after shipment cancellation';
const manuallyCreatedTask=e=>e.entityType==='order'&&e.action==='TASK_CREATED';
function closeBookingTask(o,s,at,by,outcome,isManual){
 if(!s.id)return false;
 const tasks=o.tasks||[];
 const linked=tasks.find(t=>t.bookingShipmentId===s.id);
 // Older generated reminders used the exact shipment title and creation timestamp.
 const candidates=linked?[linked]:tasks.filter(t=>!t.bookingShipmentId&&t.recurring===false&&s.at&&t.createdAt===s.at&&t.title===bookingTaskTitle(s)&&!isManual(t.id));
 if(candidates.length!==1||candidates[0].completedAt)return false;
 Object.assign(candidates[0],{bookingShipmentId:s.id,completedAt:at,completedBy:by,outcome,systemClosed:true});
 return true;
}
export function ensureBookingTasks(state){
 const manualIds=new Set((state.events||[]).filter(manuallyCreatedTask).map(e=>e.newValue?.id));
 const invoices=new Map((state.scm?.invoices||[]).map(inv=>[inv.id,inv]));
 let changed=false;
 for(const o of state.orders||[])for(const s of o.shipments||[]){
  if(dateValid(s.bookingDate)){
   const inv=invoices.get(s.scmInvoiceId);
   const milestone=(s.trackingMilestones||[]).find(m=>m.key==='BOOKING'&&m.status==='COMPLETED'&&m.actualDate===s.bookingDate);
   const at=inv?.at||milestone?.at||s.bookingDate;
   if(closeBookingTask(o,s,at,inv?.by||milestone?.by||'System',inv?'Container booked against invoice '+inv.number:'Container booked',id=>manualIds.has(id)))changed=true;
  }else if(s.status==='CANCELLED'&&s.cancelledAt){
   if(closeBookingTask(o,s,s.cancelledAt,'System',bookingCancelledOutcome,id=>manualIds.has(id)))changed=true;
  }
 }
 return changed;
}
function dShipping(state,o,p){const s=o.shipments.find(s=>s.id===p.shipmentId);ensure(s&&s.status!=='CANCELLED','Select an active shipment.');return s;}
function dRefreshProductionWindow(state,o,ctx,log,gate){
 if(o.productionWindowStartedAt)return;
 const lae=o.scope==='LAE_IMPORT';
 if(lae){
  if(!productionLeadTimeConfirmed(o)||productionLeadTimeGateBlockers(state,o).length)return;
  // Record each exemption use only when all prerequisites allow the production window to start.
  productionLeadTimeGateBlockers(state,o,gate);
 }else if(initialPaymentGateBlockers(o).length||!gate(o,'ARTWORK','PAYMENT'))return;
 const pay=initialPaymentStatus(state,o);
 if(!pay.complete)return;
 const start=pay.completedAt||ctx.now.slice(0,10);
 o.productionWindowStartedAt=start;o.productionDue=addDays(start,o.productionDays);o.baselineProductionDue=o.productionDue;
 log(o,'PRODUCTION_LEAD_TIME_STARTED',pay.required?'Production lead-time baseline uses the date the initial payment was completed.':'No advance is required; production lead time uses the date all prerequisites became ready.',null,{date:start,due:o.productionDue,productionDays:o.productionDays});
}
function dPlanShipment(state,o,p,ctx,log,{awaitingBooking=true}={}){ensure(o.revisions.length&&!o.manualClosed,'An issued open order is required.');ensure(o.productionStartedAt,'Bulk production must have started before shipment planning.');ensure(text(p.number)&&!o.shipments.some(s=>key(s.number)===key(p.number)),'Shipment reference is missing or already used.');dateRequired(p.etd,'ETD');dateRequired(p.eta,'ETA');ensure(p.eta>=p.etd,'ETA cannot precede ETD.');const seen=new Set(),lines=(p.lines||[]).filter(l=>Number(l.quantity)>0).map(l=>{const ol=o.lines.find(x=>x.id===l.lineId);ensure(ol&&!seen.has(ol.id),'Duplicate/invalid PO line.');seen.add(ol.id);const used=o.shipments.filter(s=>s.status!=='CANCELLED').flatMap(s=>s.lines).filter(x=>x.lineId===ol.id).reduce((n,x)=>n+x.quantity,0);const qty=integer(l.quantity,'Shipment quantity');ensure(qty<=ol.quantity-used,ol.code+': quantity exceeds unallocated balance.');return {lineId:ol.id,quantity:qty};});ensure(lines.length,'Allocate at least one unit.');const s={id:ctx.id(),number:text(p.number),lines,forwarderId:null,forwarderRef:'',container:text(p.container),containerType:text(p.containerType||'40HC'),seal:text(p.seal),vessel:'',voyage:'',origin:text(p.origin),via:text(p.via),destination:text(p.destination),etd:p.etd,eta:p.eta,baselineEtd:p.etd,baselineEta:p.eta,status:'PLANNED',bookingStatus:'PLANNED',at:ctx.now,by:ctx.user.name,alterations:clone(o.alterations),qcHistory:[],trackingMilestones:[],trackingEvents:[],bookedFreightUsdMinor:null,rateRouteKey:text(p.rateRouteKey),lastForwarderStatus:''};if(p.scmPlan===true)s.scmPlan=true;o.shipments.push(s);if(awaitingBooking)o.tasks.push({...dTask(o,ctx,addDays(s.etd,-state.settings.bookingLeadDays),bookingTaskTitle(s),false),bookingShipmentId:s.id});log(o,'SHIPMENT_PLANNED','Shipment allocation planned; container booking may proceed before production completion.',null,s);return s;}
function dPaymentReplacement(state,p,user,now){
 const old=p.replacesPaymentId?state.payments.find(x=>x.id===p.replacesPaymentId):null;
 if(p.replacesPaymentId){ensure(old?.status==='VOID','Select a voided payment to replace.');ensure(canPerformApproval(user,'VOID_PAYMENT','LAE_IMPORT',now,state),'Purchase Manager approval is required for replacement.','FORBIDDEN');ensure(text(p.replacementReason),'A replacement reason is required.');ensure(!state.payments.some(x=>x.replacesPaymentId===old.id&&x.status!=='VOID'),'This voided payment already has an active replacement.');for(const a of old.allocations)dFindOrder(state,a.orderId,user,true);}
 const lineage=new Set();for(let node=old;node&&!lineage.has(node.id);node=state.payments.find(x=>x.id===node.replacesPaymentId))lineage.add(node.id);
 const same=state.payments.filter(x=>documentReferenceKey(x.reference)===documentReferenceKey(p.reference));
 ensure(!same.some(x=>x.status!=='VOID'),'Bank reference already exists on an active payment.');
 ensure(!same.length||old&&same.every(x=>lineage.has(x.id)),'Bank reference already exists. Use Replace voided payment with a reason.');return old;
}
function resolveComplaintTarget(state, payload, user, readComplaintForecast) {
 const {itemId, baseId, productCode} = payload;
 for (const value of [itemId, baseId, productCode]) ensure(value == null || typeof value === 'string', 'Select a valid product or branded SKU.');
 const code = text(productCode).toUpperCase();
 const item = itemId ? state.items.find(row => row.id === itemId) : null;
 ensure(!itemId || item?.baseId, 'Select a branded SKU linked to a master product.');
 if (item) {
  ensure(item.scope && canRecordComplaint(user, item.scope), 'This item is outside your assigned division.', 'FORBIDDEN');
  ensure(item.active !== false && text(item.brand) && text(item.code), 'Select an active ERP SKU with a recorded brand.');
  ensure(!baseId || item.baseId === baseId, 'The branded SKU does not belong to the selected master product.');
 }
 const selectedBaseId = item?.baseId || baseId;
 let base;
 if (selectedBaseId) {
  base = state.bases.find(row => row.id === selectedBaseId);
  ensure(base, 'Select a valid master product.');
 } else {
  ensure(code, 'Select a master product.');
  const bases = state.bases.filter(row => row.scope === 'LAE_IMPORT' && text(row.code).toUpperCase() === code);
  ensure(bases.length < 2, 'Multiple master products share this code. Select the master product explicitly.');
  base = bases[0];
 }
 if (base) {
  ensure(base.scope && canRecordComplaint(user, base.scope) && (!item || item.scope === base.scope), 'The product or branded SKU is outside your assigned division.', 'FORBIDDEN');
  ensure(base.code && (!code || text(base.code).toUpperCase() === code), 'The product code does not match the selected master product.');
  return {scope:base.scope, baseId:base.id, baseItemCode:base.code, productName:base.productName ?? null,
   itemId:item?.id ?? null, erpItemCode:item?.code ?? null, targetType:item ? 'SKU' : 'PRODUCT',
   ...(item ? {brand:item.brand, brandPrefix:item.brandPrefix ?? null} : {})};
 }
 const forecast = readComplaintForecast?.();
 const matches = forecast?.items?.filter(row => text(row.code).toUpperCase() === code) ?? [];
 ensure(matches.length === 1, 'Select a model with a unique product code in the current LAE forecast.');
 const model = matches[0];
 return {scope:'LAE_IMPORT', baseId:null, baseItemCode:model.code, productName:model.name ?? null,
  itemId:null, erpItemCode:null, targetType:'PRODUCT', forecastRevision:forecast.revision};
}

/** Atomic domain command. Permission checks are not delegated to the browser UI. */
export function execute(input,command,user,{now=new Date().toISOString(),id=()=>crypto.randomUUID(),readComplaintForecast}={}){
 return dExecute(clone(input),command,user,{now,id,readComplaintForecast});
}
function dExecute(state,command,user,{now,id,readComplaintForecast},projection=false){
 ensure(user?.id&&user.active!==false,'An active login is required.','FORBIDDEN');if(!projection)ensureOrderSerials(state);const ctx={now,id,user,command:command.type},p=command.payload||{};let result={};const type=command.type;
 if(!projection){try{ensureRecordReferences(state);}catch(e){throw new RuleError(e.message);}}
 const touched=new Set(),usedExemptions=new Map();const order=(edit=true)=>{const o=dFindOrder(state,p.orderId,user,edit);touched.add(o.id);return o;};const log=(o,action,summary,old=null,updated=null)=>{touched.add(o.id);return dEvent(state,ctx,'order',o.id,action,summary,old,updated);};
 const gate=(o,stage,action,sid=null)=>{
  if(processGateDone(o,stage,sid))return true;
  const exemption=processGateExemption(o,stage,action,sid);
  if(!exemption)return false;
  usedExemptions.set(exemption.id,{orderId:o.id,exemptionId:exemption.id,stage,action,shipmentId:sid});
  return true;
 };
 const finishBookingTask=(o,s,outcome)=>closeBookingTask(o,s,now,user.name,outcome,taskId=>state.events.some(e=>manuallyCreatedTask(e)&&e.entityId===o.id&&e.newValue?.id===taskId));
 const managed=p.shipmentId && state.scm?.invoices.find(i=>i.members.some(m=>m.orderId===p.orderId&&m.shipmentId===p.shipmentId));
 if(managed&&!projection){
  ensure(!['BOOK_CONTAINER','RELEASE_CONTAINER','UPDATE_SHIPMENT','UPDATE_TRACKING_MILESTONE','RECORD_BL_DRAFT','DISPATCH_SHIPMENT','RECORD_BL','ARRIVE_SHIPMENT','RECORD_INSURANCE','CANCEL_SHIPMENT'].includes(type),'Update this invoice or RO in the SCM module.');
  if(type==='ATTACH_DOCUMENT'&&p.type==='COMMERCIAL_INVOICE'){
   ensure(documentReferenceKey(p.invoiceNumber)===documentReferenceKey(managed.number),'Use the booked commercial invoice number.');
   dActual(p.invoiceDate,'Invoice date',ctx);
   ensure(p.invoiceDate<=managed.bookedAt,'Invoice date cannot follow booking.');
  }
 }
 if(type.startsWith('SCM_')){
  ensure(canCreate(user),'SCM editing access required.','FORBIDDEN');
  result=applyScmCommand(state,type,p,ctx,{
   check:ensure,checkDate:dateRequired,canEdit,find:oid=>dFindOrder(state,oid,user,true),
   plan:(o,data)=>dPlanShipment(state,o,data,ctx,log,{awaitingBooking:false}),finishBookingTask,actual:(date,label,min)=>dActual(date,label,ctx,min),
   run:(nested,payload)=>dExecute(state,{type:nested,payload},user,{now,id},true).result,
   evidence:(file,oid)=>dEvidence(state,file,oid),attach:(o,f,k,sid)=>dAttach(o,f,k,ctx,sid),log
  });
 }else if(PAYMENT_PLANNER_COMMANDS.includes(type)){result=applyPaymentPlannerCommand(state,type,p,ctx,{event:(...args)=>dEvent(state,ctx,...args),findOrder:oid=>dFindOrder(state,oid,user,true)});
 }else if(CI_COMMANDS.includes(type)){const o=order(false);result=applyCiPayment(state,o,type,p,ctx,{log:(...args)=>log(o,...args)});
 }else if(['APPROVE_PROCESS_EXEMPTION','REVOKE_PROCESS_EXEMPTION'].includes(type)){const o=order(false);result=applyProcessExemption(state,o,type,p,ctx,(...args)=>log(o,...args));if(type==='APPROVE_PROCESS_EXEMPTION')dRefreshProductionWindow(state,o,ctx,log,gate);
 }else if(type==='SAVE_PERSONAL_PREFERENCES'){
  ensure(p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===1&&typeof p.showPageGuides==='boolean','Supply only a boolean page-guide preference.');const profile=state.users.find(u=>u.id===user.id);ensure(profile&&profile.active!==false,'Your active user profile is required.','FORBIDDEN');const previous=personalPreferences(profile);profile.preferences={...(profile.preferences||{}),showPageGuides:p.showPageGuides};dEvent(state,ctx,'user',profile.id,'PERSONAL_PREFERENCES_UPDATED','Personal page-guide preference saved for this login.',previous,personalPreferences(profile));result={preferences:personalPreferences(profile)};
 }else if(type.startsWith('DOMESTIC_PO_')){result=applyDomesticOrderCommand(state,type,p,ctx,{ensure,toMinor,event:(...args)=>dEvent(state,ctx,...args)});
 }else if(type.startsWith('DOMESTIC_')){result=applyDomesticCommand(state,type,p,ctx,{ensure,toMinor,event:(...args)=>dEvent(state,ctx,...args)});
 }else if(type.startsWith('VMS_')){result=applyVmsCommand(state,type,p,ctx,{ensure,scopeAllowed,canApprove,canCreate,toMinor,event:(...args)=>dEvent(state,ctx,...args)});
 }else if(['SAVE_ARRIVAL_COSTING','FINALIZE_ARRIVAL_COSTING','REOPEN_ARRIVAL_COSTING'].includes(type)){const o=order(type==='SAVE_ARRIVAL_COSTING');
  let costingInput=p;
  if(type==='SAVE_ARRIVAL_COSTING'){
   const sid=o.arrivalCostings?.find(c=>c.id===p.costingId)?.shipmentId||p.shipmentId;
   const ro=state.scm?.ros.find(r=>r.id===o.shipments.find(s=>s.id===sid)?.scmRoId);
   if(ro){
    ensure(!p.roReference||documentReferenceKey(p.roReference)===documentReferenceKey(ro.number),'Use the RO mapped at loading for this invoice.');
    costingInput={...p,roReference:ro.number};
   }
  }
  result=applyArrivalCosting(state,type,costingInput,ctx,o,{event:(...args)=>log(o,...args),attach:(fid,kind,sid)=>dAttach(o,dEvidence(state,fid,o.id),kind,ctx,sid)});
  if(type==='REOPEN_ARRIVAL_COSTING'){
   const costing=o.arrivalCostings.find(c=>c.id===p.costingId);
   const ro=state.scm?.ros.find(r=>r.id===o.shipments.find(s=>s.id===costing?.shipmentId)?.scmRoId);
   if(ro?.stages.at(-1)?.stage==='COST_CAPTURE'){
    const previous=ro.stages.pop();
    (ro.costingHistory||=[]).push({...previous,reopenedAt:now,reopenedBy:user.name,reason:p.reason});
    log(o,'SCM_COST_REOPENED','RO cost capture reopened with invoice costing.',previous,{roId:ro.id,costingId:p.costingId});
   }
  }
 }else if(type==='LINK_EXTERNAL_REFERENCE'){ensure(user.role==='ADMIN','Administrator access required to link ERP records.','FORBIDDEN');const linkedRow=referenceRecords(state).find(r=>r.key===p.recordKey);ensure(linkedRow,'Record not found.');const linkedParent=linkedRow.parentType?state[linkedRow.parentType]?.find(r=>r.id===linkedRow.parentId):null;ensure(linkedRow.type==='vendors'?linkedRow.record.scopes.some(s=>scopeAllowed(user,s)):scopeAllowed(user,linkedRow.record.scope||linkedParent?.scope||'LAE_IMPORT'),'Record is outside your assigned division.','FORBIDDEN');let added;try{added=linkExternalReference(state,p);}catch(e){throw new RuleError(e.message);}if(added)dEvent(state,ctx,'settings','erp-links','EXTERNAL_REFERENCE_LINKED','External record identity linked; no data synchronization or accounting posting performed.',null,{reference:state.recordReferences.entries[p.recordKey].reference,system:p.system,companyKey:p.companyKey,externalId:p.externalId});result={linked:true,alreadyLinked:!added};
 }else if(type==='MARK_ORDER_TEST_DATA'){
  ensure(user.role==='ADMIN','Administrator access is required to classify test data.','FORBIDDEN');const o=state.orders.find(o=>o.id===p.orderId);ensure(o,'Order not found.','NOT_FOUND');ensure(isBusinessOrder(o),'This order is already classified as test data.');const linked=sharedScmOrders(state,[o.id]);ensure(!linked.length,'This active SCM invoice or RO is shared with '+linked.join(', ')+'. Complete it before classifying one member as test data.');ensure(text(p.reason)&&text(p.reason).length<=2000,'Enter a reason for the test-data classification (maximum 2000 characters).');o.testData={at:now,by:user.name,byId:user.id,reason:text(p.reason)};log(o,'ORDER_MARKED_TEST_DATA','Order classified as test data and excluded from business aggregates; all financial, shipment, number and audit history retained.',null,o.testData);result={id:o.id,testData:clone(o.testData)};
 }else if(type==='DELETE_ORDERS'||type==='RESTORE_ORDERS'){
  ensure(user.role==='ADMIN','Administrator access required.','FORBIDDEN');ensure(Array.isArray(p.orderIds)&&p.orderIds.length>0&&p.orderIds.length<=200,'Select 1 to 200 purchase orders.');const ids=[...new Set(p.orderIds)];ensure(ids.length===p.orderIds.length,'Duplicate order selection.');ensure(text(p.remarks),'A reason is required.');const deleting=type==='DELETE_ORDERS';if(deleting){const linked=sharedScmOrders(state,ids);ensure(!linked.length,'This active SCM invoice or RO is shared. Include the linked POs ('+linked.join(', ')+') or finish the RO first.');}const orders=ids.map(oid=>{const o=state.orders.find(o=>o.id===oid);ensure(o,'Selected order not found.','NOT_FOUND');ensure(isBusinessOrder(o),'This PO is retained as test data and is read-only.');ensure(deleting?!o.deletedAt:!!o.deletedAt,deleting?'A selected PO is already deleted.':'A selected PO is not deleted.');return o;});for(const o of orders){const old={deletedAt:o.deletedAt||null,deletedBy:o.deletedBy||null,deletionReason:o.deletionReason||null};if(deleting){o.deletedAt=now;o.deletedBy=user.name;o.deletedById=user.id;o.deletionReason=text(p.remarks);}else{delete o.deletedAt;delete o.deletedBy;delete o.deletedById;delete o.deletionReason;}log(o,deleting?'ORDER_DELETED':'ORDER_RESTORED',deleting?'PO removed from active operations; all linked records and original numbers retained.':'PO restored with its original serial, number and workflow state.',old,{serialNumber:o.serialNumber,number:o.number,deletedAt:o.deletedAt||null,remarks:text(p.remarks)});}result={count:orders.length};
 }else if(type==='CREATE_ORDER'){
  ensure(canCreate(user),'Purchase creation access is required.','FORBIDDEN');ensure((p.scope||'LAE_IMPORT')==='LAE_IMPORT','Only LAE Import is implemented.');const v=state.vendors.find(v=>v.id===p.vendorId);ensure(v&&v.status==='ACTIVE'&&v.kind==='SUPPLIER'&&v.scopes.includes('LAE_IMPORT'),'Select an ACTIVE LAE Import product supplier.');const buyer=state.users.find(u=>u.id===(p.buyerId||user.id));ensure(buyer&&canCreate(buyer),'Select an eligible Purchase owner.');const defaultTerms=paymentTermsFor(state,'SUPPLIER',true).find(t=>t.id===(v.defaultTerms||TERMS[0].id));const terms=clone(p.paymentTerms||defaultTerms);ensure(terms&&terms.steps?.length,'Select active payment terms for this new purchase order.');const selectedTemplate=paymentTermsFor(state,'SUPPLIER',true).find(t=>t.id===terms.id);ensure(selectedTemplate?.active!==false,'These payment terms are inactive. Select active payment terms for this new purchase order.');dTerms(terms);const referenceDays=productionReferenceDaysForOrderInput(state,p);const days=integer(p.productionDays||referenceDays,'Production days');ensure(days===referenceDays||text(p.productionOverrideReason),'Describe the supplier-agreed production-time override.');const billingCurrency=p.currency||v.defaultBillingCurrency||v.currency;const priceListCurrency=p.priceListCurrency||v.defaultPriceListCurrency||billingCurrency;ensure(CURRENCIES.includes(billingCurrency)&&CURRENCIES.includes(priceListCurrency),'Invalid invoice or price-list currency.');ensure((state.paymentMethods||PAYMENT_METHODS).some(m=>m.id===(p.paymentMethod||v.defaultPaymentMethod||'TT')),'Invalid payment method.');ensure(Number.isSafeInteger(state.nextOrderSerial)&&state.nextOrderSerial<Number.MAX_SAFE_INTEGER,'Order serial limit reached.');const priceConversion=dPriceConversion(p,{currency:billingCurrency,priceListCurrency});const o={id:id(),serialNumber:state.nextOrderSerial++,number:'',numberSource:'SOFTWARE_REFERENCE',scope:'LAE_IMPORT',status:'DRAFT',revision:0,vendorId:v.id,buyerId:buyer.id,currency:billingCurrency,priceListCurrency,priceConversion,paymentMethod:p.paymentMethod||v.defaultPaymentMethod||'TT',createdAt:now,createdBy:user.name,requestedPortDate:p.requestedPortDate||null,productionDays:days,standardProductionDays:referenceDays,productionReferenceSource:(p.lines||[]).some(l=>state.items.find(i=>i.id===l.itemId)?.productionDays)?'ITEM_MASTER':'SUPPLIER_MASTER',productionOverrideReason:text(p.productionOverrideReason),...dPlanning(state,{...p,productionDays:days}),routeId:p.routeId||null,incoterm:text(p.incoterm||'FOB'),costCenter:text(p.costCenter),channel:text(p.channel),warehouse:text(p.warehouse),notes:text(p.notes),demandReference:text(p.demandReference),paymentTerms:terms,followupFrequency:Number(p.followupFrequency)===2?2:1,lines:dLines(state,p.lines,v.id,ctx,priceListCurrency,billingCurrency,priceConversion),revisions:[],documents:[],shipments:[],tasks:[],legacyGaps:[],piHistory:[],paymentAuthorizations:[],artwork:{current:null,pending:null,history:[]},alterations:[],technicalConfirmation:null,productionWindowStartedAt:null,preproductionSample:null,bulkQc:null};Object.assign(o,dCostCenters(p,o.lines));paymentTermAmounts(o.paymentTerms,orderTotal(o),o.currency);state.orders.push(o);ensureRecordReferences(state);log(o,'ORDER_CREATED','PO draft created with automatic PO number.',null,{number:o.number,lines:o.lines,terms,...dCostCenterFields(o)});result={id:o.id};
 }else if(type==='EDIT_DRAFT'){
  const o=order();ensure(o.status==='DRAFT','Issued/submitted orders require controlled revisions.');const old=clone(o);ensure(p.number===undefined||p.number===o.number,'PO number is assigned automatically and cannot be changed.');if(!text(o.number)&&!o.revisions.length){const reference=softwareReference(state,'orders',o.id);dUniqueReference(state,{kind:'PO',number:reference,orderId:o.id});o.number=reference;o.numberSource='SOFTWARE_REFERENCE';}o.priceConversion=dPriceConversion(p,o);if(p.lines||p.priceListFxRate!==undefined||p.priceListFxDate!==undefined||p.priceListFxQuote!==undefined)o.lines=dLines(state,p.lines||o.lines,o.vendorId,ctx,o.priceListCurrency||o.currency,o.currency,o.priceConversion);Object.assign(o,dCostCenters(p,o.lines,old));for(const k of ['requestedPortDate','routeId','notes','channel','warehouse','demandReference'])if(p[k]!==undefined)o[k]=text(p[k]);if(p.costCenter!==undefined&&!hasCostCenterAllocations(o))o.costCenter=text(p.costCenter);if(p.productionDays!==undefined){const reference=productionReferenceDaysForOrderInput(state,{vendorId:o.vendorId,lines:o.lines}),days=integer(p.productionDays,'Production days');ensure(days===reference||text(p.productionOverrideReason),'Describe the supplier-agreed production-time override.');o.productionDays=days;o.standardProductionDays=reference;o.productionOverrideReason=text(p.productionOverrideReason);}Object.assign(o,dPlanning(state,{...p,productionDays:o.productionDays,routeId:o.routeId},o));if(p.paymentTerms){dTerms(p.paymentTerms);o.paymentTerms=clone(p.paymentTerms);}paymentTermAmounts(o.paymentTerms,orderTotal(o),o.currency);log(o,'DRAFT_UPDATED','Draft updated; previous values retained.',old,o);
 }else if(type==='SUBMIT_ORDER'){
  const o=order();ensure(o.status==='DRAFT','Only a draft can be submitted.');const gaps=issueReadiness(state,o);ensure(!gaps.length,'Complete before submission: '+gaps.join('; '));const missingPlm=missingApprovedPlmLines(state,o);o.status='PENDING_APPROVAL';log(o,'PO_SUBMITTED','PO submitted for approval.');if(missingPlm.length)log(o,'PO_PROCEEDED_WITHOUT_PLM','PLM specification not available. PO submitted with warning; no approved PLM revision was implied or created.',null,{baseItemCodes:[...new Set(missingPlm.map(l=>l.baseItemCode||l.baseCode||l.code))],warning:'PLM specification not available'});
 }else if(type==='RETURN_ORDER'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Purchase Manager access required.','FORBIDDEN');ensure(o.status==='PENDING_APPROVAL'&&text(p.remarks),'Return requires a pending PO and remarks.');o.status='DRAFT';log(o,'PO_RETURNED','Approver returned draft: '+p.remarks);
 }else if(type==='APPROVE_ORDER'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Purchase Manager approval is required.','FORBIDDEN');ensure(o.status==='PENDING_APPROVAL','PO is not awaiting approval.');const gaps=issueReadiness(state,o);ensure(!gaps.length,'Cannot issue: '+gaps.join('; '));o.status='ISSUED';o.revisions.push({revision:0,at:now,actor:user.name,reason:'Initial issue',snapshot:dSnapshot(state,o,ctx)});o.tasks.push(dTask(o,ctx));log(o,'PO_APPROVED','PO Rev 0 approved and issued with an immutable specification snapshot.',null,o.revisions[0]);
 }else if(type==='PROPOSE_AMENDMENT'){
  const o=order();ensure(o.revisions.length&&!o.amendment,'An issued PO without a pending amendment is required.');ensure(!o.manualClosed&&orderStatus(o)!=='PORT_ARRIVED','Do not change fulfilled orders; use a documented correction/claim.');ensure(text(p.reason),'An amendment reason is required.');const priceConversion=dPriceConversion(p,o),allocation=dCostCenters(p,dLines(state,p.lines||o.lines,o.vendorId,ctx,o.priceListCurrency||o.currency,o.currency,priceConversion),o);const terms=clone(p.paymentTerms||o.paymentTerms),proposal={...allocation,...(!Object.hasOwn(allocation,'costCenterIds')&&p.costCenter!==undefined?{costCenter:text(p.costCenter)}:{}),priceConversion,paymentTerms:terms,reason:text(p.reason),by:user.name,at:now},gaps=amendmentReadiness(state,o,proposal);ensure(!gaps.length,gaps.join('; '));o.amendment=proposal;log(o,'AMENDMENT_PROPOSED','PO revision submitted: '+p.reason,{lines:o.lines,terms:o.paymentTerms,...dCostCenterFields(o)},o.amendment);
 }else if(type==='APPROVE_AMENDMENT'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Purchase Manager approval is required.','FORBIDDEN');ensure(o.amendment,'No amendment is pending.');const a=o.amendment;const gaps=[...amendmentReadiness(state,o,a),...issueReadiness(state,{...o,...dCostCenterFields(a),lines:a.lines,priceConversion:a.priceConversion??o.priceConversion,paymentTerms:a.paymentTerms})];ensure(!gaps.length,gaps.join('; '));const changes=[];for(const l of a.lines){const old=o.lines.find(x=>x.id===l.id);if(old.specId!==l.specId||old.artworkNotes!==l.artworkNotes)changes.push({id:id(),code:l.code,description:`Verify ${l.code}: specification / brand requirement changed at PO Rev ${o.revision+1}.`});}const prev=o.revision;Object.assign(o,dCostCenterFields(a));o.lines=a.lines;o.priceConversion=a.priceConversion??o.priceConversion??null;o.paymentTerms=a.paymentTerms;o.revision++;o.alterations.push(...changes);for(const s of o.shipments.filter(s=>!s.actualDeparture&&s.status!=='CANCELLED')){s.alterations.push(...clone(changes));if(s.qc)s.qcHistory.push(clone(s.qc));s.qc=null;}if(o.scope!=='LAE_IMPORT')o.confirmation=null;o.technicalConfirmation=null;if(o.pi)o.pi.status='REVERIFY';o.revisions.push({revision:o.revision,at:now,actor:user.name,reason:a.reason,snapshot:dSnapshot(state,o,ctx)});o.amendment=null;const missingPlm=missingApprovedPlmLines(state,o);if(missingPlm.length)log(o,'PO_PROCEEDED_WITHOUT_PLM','PLM specification not available. Revised PO issued with warning; no approved PLM revision was implied or created.',null,{revision:o.revision,baseItemCodes:[...new Set(missingPlm.map(l=>l.baseItemCode||l.baseCode||l.code))],warning:'PLM specification not available'});log(o,'AMENDMENT_APPROVED',o.scope==='LAE_IMPORT'?'New PO revision issued; PI re-verification is required.':'New PO revision issued; supplier acknowledgement and PI re-verification are required.',{revision:prev},{revision:o.revision,reason:a.reason,alterations:changes});
 }else if(type==='RETURN_AMENDMENT'){
  const o=order(false);ensure(canPerformApproval(user,'APPROVE_AMENDMENT',o.scope,now,state,o),'PO amendment approval access is required.','FORBIDDEN');ensure(o.amendment,'No amendment is pending.');ensure(text(p.remarks),'Enter a reason for returning the amendment.');const proposal=clone(o.amendment);o.amendment=null;log(o,'AMENDMENT_RETURNED','Proposed revision returned for correction: '+text(p.remarks),proposal,{reason:text(p.remarks),revision:o.revision});
 }else if(type==='CONFIRM_SUPPLIER'){
  const o=order();ensure(o.revisions.length,'Issue the PO first.');ensure(['EMAIL','WECHAT','OTHER'].includes(p.channel),'Choose a supplier confirmation channel.');ensure(text(p.remarks),'Supplier confirmation remarks are required.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);const old=o.confirmation||null;o.confirmation={revision:o.revision,channel:p.channel,fileId:f.id,fileIds:f.fileIds,at:now,by:user.name,remarks:text(p.remarks)};dAttach(o,f,'SUPPLIER_CONFIRMATION',ctx);log(o,'SUPPLIER_CONFIRMED','Supplier acknowledged the current PO revision.',old,o.confirmation);
 }else if(type==='RECORD_PI'){
  const o=order();ensure(o.revisions.length,'Issue the PO first.');if(o.scope!=='LAE_IMPORT')ensure(gate(o,'CONFIRM','PI_RECORD'),'Record supplier acknowledgement of the current PO before the PI.');ensure(text(p.number),'PI number is required.');dUniqueReference(state,{kind:'PI',number:p.number,vendorId:o.vendorId,orderId:o.id});dateRequired(p.date,'PI date');const f=dEvidence(state,p.fileIds??p.fileId,o.id);if(o.pi)o.piHistory.push(clone(o.pi));for(const a of o.paymentAuthorizations)if(!a.revokedAt)Object.assign(a,{revokedAt:now,revokedBy:user.name,revokedById:user.id,revocationReason:'Supplier PI replaced; review and authorize the current PI.'});o.pi={id:id(),number:text(p.number),date:p.date,currency:p.currency,amountMinor:toMinor(p.amount),quantity:integer(p.quantity,'PI quantity'),termsConfirmed:!!p.termsConfirmed,commitmentConfirmed:o.scope!=='LAE_IMPORT'&&!!p.commitmentConfirmed,fileId:f.id,fileIds:f.fileIds,status:'RECEIVED',at:now,by:user.name,revision:o.revision};ensure(CURRENCIES.includes(o.pi.currency)&&o.pi.amountMinor>0,'PI currency/value is invalid.');dAttach(o,f,'PI',ctx);log(o,'PI_RECORDED','Supplier proforma invoice uploaded.',o.piHistory.at(-1)||null,o.pi);
 }else if(type==='VERIFY_PI'){
  const o=order(),lae=o.scope==='LAE_IMPORT';
  ensure(o.pi&&['RECEIVED','REVERIFY'].includes(o.pi.status),'PI must be received or marked for re-verification.');
  dUniqueReference(state,{kind:'PI',number:o.pi.number,vendorId:o.vendorId,orderId:o.id});
  ensure(o.pi.currency===o.currency&&o.pi.amountMinor===orderTotal(o),'PI currency/value differs from the PO. Correct the PI or revise the PO.');
  ensure(o.pi.quantity===shipmentTotals(o).required,'PI quantity differs from the PO.');
  ensure(o.pi.termsConfirmed&&(lae||o.pi.commitmentConfirmed),lae?'Verify the payment terms.':'Verify the payment terms and supplier production lead time.');
  if(lae&&o.pi.revision!==o.revision)o.pi.commitmentConfirmed=false;
  o.pi.status='VERIFIED';o.pi.revision=o.revision;o.pi.verifiedAt=now;o.pi.verifiedBy=user.name;
  log(o,'PI_VERIFIED',lae?'PI quantities, value, currency and payment terms verified.':'PI quantities, value, currency, payment terms and supplier production lead time verified.',null,lae?{piId:o.pi.id,revision:o.revision}:null);
 }else if(type==='RETURN_PI'){
  const o=order(false);ensure(canPerformApproval(user,'APPROVE_PI',o.scope,now,state,o),'PI approval access is required.','FORBIDDEN');ensure(o.pi?.status==='VERIFIED','Only a verified PI awaiting approval can be returned.');ensure(text(p.remarks),'A reason for returning the PI is required.');const old=clone(o.pi);o.pi.status='REVERIFY';o.pi.returnReason=text(p.remarks);o.pi.returnedAt=now;o.pi.returnedBy=user.name;log(o,'PI_RETURNED','PI returned for correction: '+text(p.remarks),old,o.pi);
 }else if(type==='APPROVE_PI'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Purchase Manager approval is required.','FORBIDDEN');ensure(o.pi?.status==='VERIFIED','Purchase verification is required.');dUniqueReference(state,{kind:'PI',number:o.pi.number,vendorId:o.vendorId,orderId:o.id});o.pi.status='APPROVED';o.pi.approvedAt=now;o.pi.approvedBy=user.name;log(o,'PI_APPROVED',o.scope==='LAE_IMPORT'?'Supplier PI approved. Record any required initial payment.':'Supplier PI approved; technical specification and artwork confirmation are now required before payment.');if(o.scope==='LAE_IMPORT')dRefreshProductionWindow(state,o,ctx,log,gate);
 }else if(type==='CONFIRM_TECHNICAL'){
  const o=order(),blockers=technicalConfirmationGateBlockers(state,o,gate);ensure(!blockers.length,blockers[0]);ensure(['EMAIL','WECHAT','OTHER'].includes(p.channel),'Choose a supplier confirmation channel.');ensure(text(p.remarks),'Technical confirmation remarks are required.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);const old=o.technicalConfirmation||null;o.technicalConfirmation={revision:o.revision,specIds:o.lines.map(l=>l.specId),channel:p.channel,fileId:f.id,fileIds:f.fileIds,at:now,by:user.name,remarks:text(p.remarks)};dAttach(o,f,'SPECIFICATION_CONFIRMATION',ctx);log(o,'TECHNICAL_SPEC_CONFIRMED','Supplier confirmed the technical specification package for the current PO revision.',old,o.technicalConfirmation);dRefreshProductionWindow(state,o,ctx,log,gate);
 }else if(type==='CONFIRM_PRODUCTION_LEAD_TIME'){
  const o=order();
  ensure(o.scope==='LAE_IMPORT'&&o.status==='ISSUED'&&o.revisions.length,'Issue the LAE Import PO before confirming the production lead time.');
  ensure(!o.manualClosed,'This PO is closed.');
  const blockers=productionLeadTimeGateBlockers(state,o,gate);ensure(!blockers.length,blockers[0]);
  ensure(!productionLeadTimeConfirmed(o),'The supplier production lead time is already confirmed for the current PI.');
  ensure(p.confirmed===true,'Confirm the agreed supplier production lead time.');
  const remarks=text(p.remarks);
  ensure(remarks.length<=2000,'Use 2,000 characters or fewer for the confirmation remarks.');
  const previous=o.productionLeadTimeConfirmation||null;
  const confirmation={piId:o.pi.id,revision:o.revision,days:o.productionDays,at:now,by:user.name,remarks};
  if(p.fileId||p.fileIds?.length){
   const f=dEvidence(state,p.fileIds??p.fileId,o.id);
   Object.assign(confirmation,{fileId:f.id,fileIds:f.fileIds});
   dAttach(o,f,'PRODUCTION_LEAD_TIME_CONFIRMATION',ctx);
  }
  o.productionLeadTimeConfirmation=confirmation;
  log(o,'PRODUCTION_LEAD_TIME_CONFIRMED','Supplier production lead time confirmed for the current PI and PO revision.',previous,confirmation);
  dRefreshProductionWindow(state,o,ctx,log,gate);
 }else if(type==='REVISE_ORDER_PAYMENT_TERMS'){
  const o=order(false);dAcceptPaymentTermsChange(state,o,p.paymentTerms,p,ctx,log,'Order terms review');if(o.scope==='LAE_IMPORT')dRefreshProductionWindow(state,o,ctx,log,gate);result={id:o.id};
 }else if(type==='COMPLETE_INITIAL_PAYMENT'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Your role is not allowed for this approval stage.','FORBIDDEN');const blockers=initialPaymentGateBlockers(o,gate);ensure(!blockers.length,blockers[0]);let initial=initialPaymentMilestones(state,o);ensure(initial.length,'This PO has no advance / PI-triggered payment milestone.');ensure(documentReferenceKey(p.reference)&&text(p.reference).length<=120&&!/[\x00-\x1f\x7f]/.test(text(p.reference)),'Bank transaction reference must contain 1-120 visible characters.');const replaced=dPaymentReplacement(state,p,user,now);dActual(p.date,'Payment date',ctx);ensure(CURRENCIES.includes(p.currency),'Invalid remittance currency.');const amountMinor=toMinor(p.amount),rate=toRate(p.inrRate);ensure(amountMinor>0,'Payment must be positive.');ensure(p.currency!=='INR'||rate===1e6,'INR-to-INR rate must be 1.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);const selected=p.termIndex===undefined?null:integer(p.termIndex,'Advance milestone',0,o.paymentTerms.steps.length-1);let outstanding=initial.filter(m=>m.reported<m.amount&&(selected===null||m.index===selected));ensure(outstanding.length,selected===null?'Initial payment is already complete.':'Select an unpaid initial advance.');let invoiceOutstanding=outstanding.reduce((n,m)=>n+(m.amount-m.reported),0);const invoiceRate=o.currency===p.currency?1e6:toRate(p.invoiceRate);const expectedMinor=convertMinor(amountMinor,invoiceRate);if(expectedMinor!==invoiceOutstanding){ensure(selected!==null,'Select one advance to approve a different payment amount.');const change=advanceChangePreview(state,o,selected,expectedMinor);dAcceptPaymentTermsChange(state,o,change.terms,p,ctx,log,'Advance remittance variance');initial=initialPaymentMilestones(state,o);outstanding=initial.filter(m=>m.index===selected);invoiceOutstanding=expectedMinor;}for(const m of outstanding)if(!m.authorized)o.paymentAuthorizations.push({termIndex:m.index,shipmentId:null,revision:o.revision,amountMinor:m.amount,at:now,by:user.name,source:'Initial payment window'});const slices=proportionalSlices(amountMinor,outstanding.map(m=>m.amount-m.reported));const invoiceSlices=proportionalSlices(invoiceOutstanding,outstanding.map(m=>m.amount-m.reported));const allocations=outstanding.map((m,i)=>({id:id(),orderId:o.id,piId:o.pi.id,termIndex:m.index,shipmentId:null,remitMinor:slices[i],invoiceCurrency:o.currency,invoiceRate,expectedMinor:invoiceSlices[i],realizedMinor:null}));const payment={id:id(),reference:text(p.reference),date:p.date,currency:p.currency,amountMinor,inrRate:rate,bocUsdRmbRate:dBocReference(p,p.currency),inrMinor:convertMinor(amountMinor,rate),bankChargesMinor:toMinor(p.bankCharges||'0'),vendorId:o.vendorId,fileId:f.id,fileIds:f.fileIds,allocations,status:'REPORTED',at:now,by:user.name,remarks:text(p.remarks),source:'Initial payment stage'};if(replaced){ensure(replaced.allocations.every(a=>a.orderId===o.id),'Use bank payment allocation for a multi-order replacement.');payment.replacesPaymentId=replaced.id;payment.replacementReason=text(p.replacementReason);}state.payments.push(payment);dAttach(o,f,'PAYMENT_PROOF',ctx);log(o,'INITIAL_PAYMENT_COMPLETED','Initial / advance payment recorded with SWIFT evidence; supplier realization may be followed separately.',null,{reference:payment.reference,paymentId:payment.id,amountMinor,currency:p.currency,invoiceEquivalentMinor:invoiceOutstanding,bocUsdRmbRate:payment.bocUsdRmbRate,replacesPaymentId:payment.replacesPaymentId||null,replacementReason:payment.replacementReason||null});dRefreshProductionWindow(state,o,ctx,log,gate);result={id:payment.id};
 }else if(type==='AUTHORIZE_PAYMENT'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Purchase Manager authorization is required.','FORBIDDEN');ensure(o.pi?.status==='APPROVED','Approve the PI first.');const m=paymentSchedule(state,o).find(m=>m.index===Number(p.termIndex)&&m.shipmentId===(p.shipmentId||null));if(m?.trigger==='PI'){const blockers=initialPaymentGateBlockers(o,gate);ensure(!blockers.length,blockers[0]);}ensure(m&&!(m.trigger!=='PI'&&!m.shipmentId),'Allocate a shipment for this payment milestone.');requireCiPayment(state,o,m);dRequireBlPayment(o,m);ensure(m.amount>m.reported,'This milestone has no unpaid amount.');ensure(!m.authorized,'Milestone is already authorized.');o.paymentAuthorizations.push({termIndex:m.index,shipmentId:m.shipmentId,revision:o.revision,amountMinor:m.amount,at:now,by:user.name,...(m.ciId?{ciId:m.ciId,ciFingerprint:m.ciFingerprint}:{})});log(o,'PAYMENT_AUTHORIZED',m.name+' authorized.',null,o.paymentAuthorizations.at(-1));
 }else if(type==='REVOKE_PAYMENT_AUTHORIZATION'){
  const o=order(false);ensure(canPerformApproval(user,'AUTHORIZE_PAYMENT',o.scope,now,state,o),'Payment milestone authorization access is required.','FORBIDDEN');ensure(text(p.remarks),'A reason for revoking authorization is required.');
  const m=paymentSchedule(state,o).find(m=>m.index===Number(p.termIndex)&&m.shipmentId===(p.shipmentId||null));ensure(m?.authorized,'Select a currently authorized payment milestone.');
  ensure(!allocationsFor(state,o.id).some(a=>a.termIndex===m.index&&(m.trigger==='PI'||a.shipmentId===m.shipmentId)),'A payment is already recorded against this milestone. Reconcile it through the payment correction workflow before revoking authorization.');
  const approvals=o.paymentAuthorizations.filter(a=>!a.revokedAt&&a.revision===o.revision&&a.termIndex===m.index&&a.shipmentId===m.shipmentId),previous=clone(approvals);
  for(const a of approvals)Object.assign(a,{revokedAt:now,revokedBy:user.name,revokedById:user.id,revocationReason:text(p.remarks)});
  log(o,'PAYMENT_AUTHORIZATION_REVOKED',m.name+' authorization revoked: '+text(p.remarks),previous,approvals);
 }else if(type==='RECORD_PAYMENT'){

  ensure(canCreate(user),'Payment-entry access is required.','FORBIDDEN');ensure(documentReferenceKey(p.reference)&&text(p.reference).length<=120&&!/[\x00-\x1f\x7f]/.test(text(p.reference)),'Bank transaction reference must contain 1-120 visible characters.');const replaced=dPaymentReplacement(state,p,user,now);dActual(p.date,'Payment date',ctx);ensure(CURRENCIES.includes(p.currency),'Invalid remittance currency.');const amountMinor=toMinor(p.amount),rate=toRate(p.inrRate);ensure(amountMinor>0,'Payment must be positive.');ensure(p.currency!=='INR'||rate===1e6,'INR-to-INR rate must be 1.');const f=dEvidence(state,p.fileIds??p.fileId);dBocReference(p,p.currency);ensure(p.allocations?.length>0&&p.allocations.length<=100,'Provide at least one allocation.');let vendorId=null;const seen=new Set(),settlementReserved=new Map();if(p.residualSettlement){ensure(p.residualSettlement===true,'Invalid residual settlement selection.');ensure(text(p.settlementReason)&&text(p.settlementReason).length<=2000,'Enter a reason for the additional supplier settlement (maximum 2000 characters).');ensure(!replaced,'Record a residual settlement separately from a payment replacement.');}const allocations=p.allocations.map(a=>{const o=dFindOrder(state,a.orderId,user,true);ensure(o.pi?.status==='APPROVED','Every allocation needs a currently approved PI.');vendorId=vendorId||o.vendorId;ensure(o.vendorId===vendorId,'One remittance cannot combine different suppliers.');ensure(f.attachments.every(file=>file.orderIds.includes(o.id)),'Payment evidence must link to every allocated order.');const m=paymentSchedule(state,o).find(m=>m.index===Number(a.termIndex)&&m.shipmentId===(a.shipmentId||null));ensure(m&&m.authorized,'Selected order / shipment milestone is not authorized.');requireCiPayment(state,o,m,p.date);dRequireBlPayment(o,m,p.date);if(m.ciId)ensure(!p.residualSettlement,'CI overpayments are not permitted. Reconcile receipt differences separately.');if(m.trigger==='PI'){const blockers=initialPaymentGateBlockers(o,gate);ensure(!blockers.length,blockers[0]);}const ak=o.id+':'+m.key;ensure(!seen.has(ak),'Duplicate order/milestone/shipment allocation.');seen.add(ak);const remit=toMinor(a.amount);ensure(remit>0,'Allocation must be positive.');const invoiceRate=o.currency===p.currency?1e6:toRate(a.invoiceRate);const expected=convertMinor(remit,invoiceRate);if(replaced)ensure(replaced.allocations.some(x=>x.orderId===o.id),'A replacement must stay on the original orders.');const settlement=p.residualSettlement?dResidualSettlement(state,o,m,expected,p,ctx,settlementReserved):null;if(!p.residualSettlement&&(m.ciId||replaced||hasValueTerms(o.paymentTerms)||m.trigger==='PI'))ensure(expected>0&&expected<=m.amount-m.reported,'Allocation exceeds this payment milestone outstanding amount.');return {id:id(),orderId:o.id,piId:o.pi.id,termIndex:m.index,shipmentId:m.shipmentId,...(m.ciId?{ciId:m.ciId}:{}),remitMinor:remit,invoiceCurrency:o.currency,invoiceRate,expectedMinor:expected,realizedMinor:null,...(settlement?{residualSettlement:settlement}:{})};});ensure(allocations.reduce((n,a)=>n+a.remitMinor,0)===amountMinor,'Allocate the full remittance exactly; the allocations must equal the bank amount.');const payment={id:id(),reference:text(p.reference),date:p.date,currency:p.currency,amountMinor,inrRate:rate,bocUsdRmbRate:dBocReference(p,p.currency),inrMinor:convertMinor(amountMinor,rate),bankChargesMinor:toMinor(p.bankCharges||'0'),vendorId,fileId:f.id,fileIds:f.fileIds,allocations,status:'REPORTED',at:now,by:user.name,remarks:text(p.remarks),...(p.residualSettlement?{source:'Supplier shortfall settlement',settlementReason:text(p.settlementReason)}:{})};if(replaced){ensure(replaced.vendorId===vendorId,'Replacement supplier must remain unchanged.');payment.replacesPaymentId=replaced.id;payment.replacementReason=text(p.replacementReason);}state.payments.push(payment);for(const a of allocations){const o=state.orders.find(o=>o.id===a.orderId);dAttach(o,f,'PAYMENT_PROOF',ctx,a.shipmentId);log(o,p.residualSettlement?'RESIDUAL_PAYMENT_REPORTED':'PAYMENT_REPORTED',p.residualSettlement?'Additional supplier settlement reported with current authorization; supplier realization remains pending.':'Bank payment reported; supplier realization remains pending.',null,{reference:payment.reference,paymentId:payment.id,bocUsdRmbRate:payment.bocUsdRmbRate,replacesPaymentId:payment.replacesPaymentId||null,replacementReason:payment.replacementReason||null,allocation:a});dRefreshProductionWindow(state,o,ctx,log,gate);}result={id:payment.id};
 }else if(type==='ACKNOWLEDGE_PAYMENT'){
  const payment=state.payments.find(x=>x.id===p.paymentId);ensure(payment&&payment.status!=='VOID','Payment not found.');const a=payment.allocations.find(a=>a.id===p.allocationId);ensure(a,'Allocation not found.');const o=dFindOrder(state,a.orderId,user,true),f=dEvidence(state,p.fileIds??p.fileId,o.id);const old=clone(a);if(a.realizedMinor!==null)ensure(text(p.remarks),'A correction reason is required.');a.realizedMinor=toMinor(p.realizedAmount);a.supplierRate=toRate(p.supplierRate||String(a.invoiceRate/1e6));if(Object.hasOwn(p,'bocUsdRmbRate'))a.bocUsdRmbRate=dBocReference(p,payment.currency);a.ackFileId=f.id;a.ackFileIds=f.fileIds;a.ackAt=now;a.ackBy=user.name;a.remarks=text(p.remarks);dAttach(o,f,'SUPPLIER_RECEIPT',ctx,a.shipmentId);payment.status=payment.allocations.every(a=>a.realizedMinor!==null)?'ACKNOWLEDGED':'REPORTED';log(o,'SUPPLIER_RECEIPT','Actual supplier realization recorded; difference stays on this order.',old,a);
 }else if(type==='VOID_PAYMENT'){
  ensure(canPerformApproval(user,type,'LAE_IMPORT',now,state),'Purchase Manager approval is required.','FORBIDDEN');const pay=state.payments.find(x=>x.id===p.paymentId);ensure(pay&&pay.status!=='VOID','Payment not found or already voided.');ensure(text(p.remarks),'Explain why the payment record is invalid.');for(const a of pay.allocations){const po=dFindOrder(state,a.orderId,user);ensure(!ciInvoices(po).some(c=>c.advanceApplications.some(x=>x.allocationId===a.id)),'This advance is reserved for a CI. Cancel / correct the CI settlement before voiding its advance.');}const old=pay.status;pay.status='VOID';pay.voidReason=text(p.remarks);pay.voidedAt=now;pay.voidedBy=user.name;for(const a of pay.allocations)log(state.orders.find(o=>o.id===a.orderId),'PAYMENT_VOIDED','Payment record voided by correction; history retained. No bank transaction was reversed.',{status:old},{reference:pay.reference,reason:p.remarks});
 }else if(type==='RECORD_PREPRODUCTION_SAMPLE'){
  const o=order();
  dRequireValueAdvance(state,o);
  if(productionWindowMayStart(state,o))dRefreshProductionWindow(state,o,ctx,log,gate);
  ensure(o.productionWindowStartedAt&&!o.productionStartedAt,'Complete the initial payment / production lead-time start before recording the pre-production sample.');
  if(o.scope==='LAE_IMPORT')ensure(productionLeadTimeConfirmed(o),'Confirm the current supplier production lead time before recording the pre-production sample.');
  ensure(text(p.remarks),'Pre-production sample completion remarks are required.');
  const old=clone(o.preproductionSample);
  const sample={status:'COMPLETED',remarks:text(p.remarks),completedAt:now,completedBy:user.name,at:now,by:user.name,approvedAt:null,approvedBy:null,rejectedAt:null,rejectedBy:null,approvalRemarks:null,fileId:null};
  if(p.fileId||p.fileIds?.length){
   const f=dEvidence(state,p.fileIds??p.fileId,o.id);
   dAttach(o,f,'PREPRODUCTION_SAMPLE',ctx);sample.fileId=f.id;sample.fileIds=f.fileIds;
  }
  o.preproductionSample=sample;log(o,'PREPRODUCTION_SAMPLE_COMPLETED','Mandatory pre-production sample completed and submitted for Purchase approval.',old,sample);
 }else if(type==='APPROVE_PREPRODUCTION_SAMPLE'){
  const o=order(false);dRequireValueAdvance(state,o);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Your role is not allowed for this approval stage.','FORBIDDEN');ensure(o.productionWindowStartedAt&&!o.productionStartedAt,'Production lead time must be active and bulk production must not have started.');ensure(o.preproductionSample&&['COMPLETED','REJECTED'].includes(o.preproductionSample.status),'Record the completed pre-production sample first.');ensure(['APPROVED','REJECTED'].includes(p.result),'Choose APPROVED or REJECTED.');ensure(text(p.remarks),'Sample approval / rejection remarks are required.');if(p.result==='APPROVED'){if(o.scope!=='LAE_IMPORT')ensure(processGateDone(o,'CONFIRM'),'Complete supplier PO acknowledgement before approving pre-production sample QC.');ensure(['SPEC_CONFIRM','ARTWORK'].every(stage=>processGateDone(o,stage)),'Complete deferred technical specifications and artwork before approving pre-production sample QC.');if(o.scope==='LAE_IMPORT')ensure(productionLeadTimeConfirmed(o),'Confirm the current supplier production lead time before approving pre-production sample QC.');}o.processExemptionCutoffAt=o.processExemptionCutoffAt||now;const old=clone(o.preproductionSample);o.preproductionSample={...o.preproductionSample,status:p.result,approvalRemarks:text(p.remarks),approvedAt:p.result==='APPROVED'?now:null,approvedBy:p.result==='APPROVED'?user.name:null,rejectedAt:p.result==='REJECTED'?now:null,rejectedBy:p.result==='REJECTED'?user.name:null};log(o,p.result==='APPROVED'?'PREPRODUCTION_SAMPLE_APPROVED':'PREPRODUCTION_SAMPLE_REJECTED',p.result==='APPROVED'?'Pre-production sample approved; bulk production may start.':'Pre-production sample rejected; corrected sample completion is required before bulk production.',old,o.preproductionSample);
 }else if(type==='START_PRODUCTION'){
  const o=order();dRequireValueAdvance(state,o);ensure(o.productionWindowStartedAt&&!o.productionStartedAt,'Production lead time must have started after the required payment / confirmations.');ensure((o.scope==='LAE_IMPORT'||gate(o,'CONFIRM','PRODUCTION'))&&gate(o,'SPEC_CONFIRM','PRODUCTION')&&gate(o,'ARTWORK','PRODUCTION'),'Complete commercial confirmations or approve a production-specific exemption.');ensure(gate(o,'SAMPLE','PRODUCTION'),'Approve the mandatory pre-production sample before bulk production.');if(o.scope==='LAE_IMPORT')ensure(productionLeadTimeConfirmed(o),'Confirm the current supplier production lead time before bulk production.');dActual(p.date,'Bulk production start',ctx,o.productionWindowStartedAt);ensure(text(p.remarks),'Production remarks are required.');o.productionStartedAt=p.date;o.productionDue=o.productionDue||addDays(o.productionWindowStartedAt,o.productionDays);o.baselineProductionDue=o.baselineProductionDue||o.productionDue;o.bulkQc=null;log(o,'PRODUCTION_STARTED','Bulk production started after pre-production sample approval; the production lead-time baseline remains tied to the payment / production-window start.',null,{date:p.date,due:o.productionDue,remarks:p.remarks,sampleApprovedAt:o.preproductionSample?.approvedAt||null,leadTimeStartedAt:o.productionWindowStartedAt});
 }else if(type==='UPDATE_COMMITMENT'){
  const o=order();ensure(o.productionStartedAt&&!o.productionCompletedAt,'Production must be active.');dateRequired(p.date,'New commitment');ensure(p.date>=o.productionStartedAt&&text(p.remarks),'New commitment must follow production start and include remarks.');const reason=text(p.reason)||null;ensure(!reason||REASONS.includes(reason),'Select a valid commitment change reason.');const old=o.productionDue;o.productionDue=p.date;log(o,'COMMITMENT_UPDATED','Current commitment changed; original baseline remains.',{date:old,baseline:o.baselineProductionDue},{date:p.date,reason,remarks:p.remarks});
 }else if(type==='RECORD_BULK_QC'){
  const o=order();ensure(o.productionStartedAt&&!o.productionCompletedAt,'Bulk production must be active and not completed.');ensure(['PASS','ISSUES','RECHECK'].includes(p.result),'Choose a bulk QC outcome.');ensure(text(p.remarks),'Bulk production QC remarks are mandatory.');const old=clone(o.bulkQc);const qc={result:p.result,remarks:text(p.remarks),at:now,by:user.name,fileId:null};if(p.fileId||p.fileIds?.length){const f=dEvidence(state,p.fileIds??p.fileId,o.id);dAttach(o,f,'BULK_QC_REPORT',ctx);qc.fileId=f.id;qc.fileIds=f.fileIds;}o.bulkQc=qc;log(o,'BULK_QC_RECORDED','Bulk-production QC recorded before production completion.',old,qc);
 }else if(type==='COMPLETE_PRODUCTION'){
  const o=order();dRequireValueAdvance(state,o);ensure(o.productionStartedAt&&!o.productionCompletedAt,'Production must be active.');ensure(o.bulkQc?.result==='PASS','Bulk production QC must be confirmed PASS before production completion.');dActual(p.date,'Production completion',ctx,o.productionStartedAt);const late=dLate(o.baselineProductionDue,p.date,p.reason,p.remarks);o.productionCompletedAt=p.date;o.productionOutcome=late;log(o,'PRODUCTION_COMPLETED','Bulk production complete after QC confirmation; original-baseline delay is retained.',null,{date:p.date,...late,bulkQcAt:o.bulkQc.at});
 }else if(type==='SUBMIT_ARTWORK'){
  const o=order();ensure(o.revisions.length&&!o.artwork.pending,'Issue the PO and finish any pending artwork approval first.');ensure(o.pi?.status==='APPROVED'&&(o.scope!=='LAE_IMPORT'||o.pi.revision===o.revision),'Approve the supplier PI before artwork confirmation.');if(o.scope!=='LAE_IMPORT')ensure(gate(o,'SPEC_CONFIRM','ARTWORK'),'Confirm the supplier technical specification package before artwork confirmation.');ensure(text(p.remarks),'Artwork change remarks are required.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);o.artwork.pending={id:id(),label:'A'+(o.artwork.history.length+1),fileId:f.id,fileIds:f.fileIds,remarks:text(p.remarks),at:now,by:user.name};dAttach(o,f,'ARTWORK',ctx);log(o,'ARTWORK_SUBMITTED','Artwork annexure submitted to Product Manager; technical version unchanged.',null,o.artwork.pending);
 }else if(type==='APPROVE_ARTWORK'){
  const o=order(false);ensure(canPerformApproval(user,type,o.scope,now,state,o),'Product Manager final approval is required.','FORBIDDEN');ensure(o.artwork.pending,'No artwork is awaiting approval.');const old=o.artwork.current;o.artwork.current={...o.artwork.pending,approvedAt:now,approvedBy:user.name};o.artwork.history.push(clone(o.artwork.current));o.artwork.pending=null;o.artwork.supplierConfirmed=null;const alt={id:id(),code:'ARTWORK',description:'Verify artwork annexure '+o.artwork.current.label+' against supplier production.'};o.alterations.push(alt);for(const s of o.shipments.filter(s=>!s.actualDeparture&&s.status!=='CANCELLED')){s.alterations.push(clone(alt));if(s.qc)s.qcHistory.push(clone(s.qc));s.qc=null;}log(o,'ARTWORK_APPROVED','Approved artwork issued as a separately identified annexure; prior PO snapshots and technical versions remain unchanged.',old,o.artwork.current);
 }else if(type==='CONFIRM_ARTWORK'){
  const o=order();ensure(o.pi?.status==='APPROVED'&&(o.scope!=='LAE_IMPORT'||o.pi.revision===o.revision),'Approve the supplier PI first.');if(o.scope!=='LAE_IMPORT')ensure(gate(o,'SPEC_CONFIRM','ARTWORK'),'Confirm the technical specification package before artwork confirmation.');ensure(o.artwork.current&&!o.artwork.pending,'Approve the artwork first.');ensure(!supplierArtworkPaymentPending(state,o),'Complete the required initial payment before recording supplier artwork confirmation.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);ensure(text(p.remarks),'Supplier artwork confirmation remarks are required.');o.artwork.supplierConfirmed={artworkId:o.artwork.current.id,revision:o.revision,fileId:f.id,fileIds:f.fileIds,at:now,by:user.name,remarks:text(p.remarks)};dAttach(o,f,'ARTWORK_CONFIRMATION',ctx);log(o,'ARTWORK_SUPPLIER_CONFIRMED','Supplier acknowledged current artwork annexure.',null,o.artwork.supplierConfirmed);dRefreshProductionWindow(state,o,ctx,log,gate);
 }else if(type==='ADD_FOLLOWUP'){
  const o=order();ensure(text(p.title),'Task title is required.');dateRequired(p.due,'Due date');const t=dTask(o,ctx,p.due,text(p.title),false);o.tasks.push(t);log(o,'TASK_CREATED','Additional follow-up added.',null,t);
 }else if(type==='COMPLETE_FOLLOWUP'){
  const o=order(),t=o.tasks.find(t=>t.id===p.taskId);ensure(t&&!t.completedAt,'Task is not open.');ensure(text(p.contact)&&text(p.method)&&text(p.outcome),'Record contact person, communication method and outcome.');const late=dLate(t.due,isoDay(now),p.reason||p.delayReason,p.remarks);const old=clone(t);Object.assign(t,{completedAt:now,completedBy:user.name,contact:text(p.contact),method:text(p.method),outcome:text(p.outcome),...late});if(t.recurring&&!['PORT_ARRIVED','SHORT_CLOSED'].includes(orderStatus(o))){const next=p.nextDue||addDays(now,o.followupFrequency===2?3:7);dateRequired(next,'Next follow-up');ensure(next>=isoDay(now)&&next<=addDays(now,7),'Next recurring follow-up must be within seven days.');o.tasks.push(dTask(o,ctx,next));}log(o,'FOLLOWUP_COMPLETED','Follow-up closed with supplier feedback.',old,t);
 }else if(type==='ADD_NOTE'){
  const o=order(),remarks=text(p.remarks),correctionOf=p.correctsEventId||p.corrects||null,nextFollowUpAt=p.nextFollowUpAt??'';
  ensure(remarks,'Interaction/correction remarks are required.');
  if(correctionOf)ensure(state.events.some(e=>e.id===correctionOf&&e.entityType==='order'&&e.entityId===o.id),'Correction must reference an event on this order.');
  let task,previousTask;
  if(nextFollowUpAt!==''){
   ensure(!correctionOf,'Use a new supplier interaction to schedule a follow-up.');
   dateRequired(nextFollowUpAt,'Next follow-up date');
   ensure(nextFollowUpAt>=taskDay(now),'Next follow-up date must be today or later in India.');
   task=nextPoSupplierFollowUp(o);
   if(task)previousTask=clone(task);
   else task=dTask(o,ctx,nextFollowUpAt,'Supplier conversation follow-up',false);
  }
  const interaction=log(o,correctionOf?'CORRECTION':'INTERACTION',remarks,null,{
   contact:text(p.contact),method:text(p.method),correctionOf,correctsEventId:correctionOf,
   ...(task?{nextFollowUpAt,followUpTaskId:task.id}:{})
  });
  if(task){
   Object.assign(task,{due:nextFollowUpAt,supplierConversationEventId:interaction.id});
   if(!previousTask)(o.tasks??=[]).push(task);
   const summary=!previousTask?'Supplier conversation follow-up scheduled.':previousTask.due===task.due?'Supplier conversation linked to the open follow-up.':'Supplier conversation follow-up rescheduled.';
   log(o,previousTask?'TASK_UPDATED':'TASK_CREATED',summary,previousTask||null,task);
  }
 }else if(type==='PLAN_LOADING'){
  ensure(canCreate(user),'Shipping access is required.','FORBIDDEN');ensure(['SINGLE_ORDER','MULTIPLE_ORDERS','MULTIPLE_SUPPLIERS'].includes(p.loadingMode),'Select a loading type.');ensure(text(p.remarks),'Loading instructions / reason are required.');ensure(text(p.origin)&&text(p.destination),'Origin and destination are required.');ensure(Array.isArray(p.orders)&&p.orders.length>0&&p.orders.length<=100,'Select items from 1-100 orders.');
  const seen=new Set(),selected=p.orders.map(entry=>{ensure(!seen.has(entry.orderId),'An order may appear only once in this plan.');seen.add(entry.orderId);const o=dFindOrder(state,entry.orderId,user,true);ensure(o.pi?.status==='APPROVED','Every loading order requires an approved PI.');ensure(Array.isArray(entry.lines)&&entry.lines.length>0&&entry.lines.length<=1000,'Select 1-1,000 items per order.');ensure(entry.lines.every(l=>Number.isSafeInteger(Number(l.quantity))&&Number(l.quantity)>0),'Selected items require positive whole loading quantities.');return {entry,o};});
  const suppliers=new Set(selected.map(x=>x.o.vendorId));if(p.loadingMode==='SINGLE_ORDER')ensure(selected.length===1&&selected[0].o.id===p.orderId&&selected[0].o.vendorId===p.vendorId,'Single-order loading must contain only the selected supplier and purchase order. Untick other selected items.');
  if(p.loadingMode==='MULTIPLE_ORDERS')ensure(selected.length>=2&&suppliers.size===1&&selected.every(x=>x.o.vendorId===p.vendorId),'Select at least two purchase orders from the selected supplier. Untick items from other suppliers.');
  if(p.loadingMode==='MULTIPLE_SUPPLIERS')ensure(suppliers.size>=2,'Select items from at least two suppliers, or choose single supplier loading.');
  const planId=id(),members=[];for(const {entry,o} of selected){let serial=o.shipments.length+1,number;do{number='LP / '+o.number+' / '+serial++;}while(o.shipments.some(s=>key(s.number)===key(number)));const shipment=dPlanShipment(state,o,{...p,number,lines:entry.lines},ctx,log);shipment.loadingPlanId=planId;shipment.loadingMode=p.loadingMode;shipment.loadingInstructions=text(p.remarks);members.push({orderId:o.id,shipmentId:shipment.id});log(o,'LOADING_PLAN_CREATED','Selected items reserved for loading; RO assignment is a later step.',null,{loadingPlanId:planId,loadingMode:p.loadingMode,shipmentId:shipment.id,lines:clone(shipment.lines),reason:text(p.remarks)});}result={id:planId,members};
 }else if(type==='PLAN_RO_LOADING'){
  ensure(canCreate(user),'Shipping access is required.','FORBIDDEN');const ref=text(p.roNumber);ensure(!state.scm?.ros.some(r=>documentReferenceKey(r.number)===documentReferenceKey(ref)),'This RO already exists in SCM.');ensure(ref&&ref.length<=120&&!/[\x00-\x1f\x7f]/.test(ref),'RO number must contain 1-120 visible characters.');ensure(text(p.remarks),'Explain the RO assignment.');
  const all=state.orders.flatMap(o=>o.shipments.map(s=>({o,s})));ensure(!all.some(({s})=>key(s.roNumber||s.forwarderRef)===key(ref)),'RO number is already recorded. Use a new RO reference.');
  ensure(Array.isArray(p.orders)&&p.orders.length&&p.orders.length<=100,'Select 1-100 orders.');const seen=new Set(),newOrders=new Set(),existingOrders=new Set(),groupId=id(),members=[];
  for(const entry of p.orders){const memberKey=entry.orderId+'|'+(entry.shipmentId||'NEW');ensure(!seen.has(memberKey),'Duplicate order or shipment in this loading.');seen.add(memberKey);if(entry.shipmentId){ensure(!newOrders.has(entry.orderId),'Use saved plans or new quantities, not both for one order.');existingOrders.add(entry.orderId);}else{ensure(!existingOrders.has(entry.orderId),'Use saved plans or new quantities, not both for one order.');newOrders.add(entry.orderId);}const o=dFindOrder(state,entry.orderId,user,true);ensure(o.pi?.status==='APPROVED','Every loading order requires an approved PI.');let s;
   if(entry.shipmentId){s=dShipping(state,o,entry);ensure(!s.scmPlan,'Book this loading plan against its commercial invoice in SCM.');ensure(!s.scmInvoiceId&&!s.actualDeparture&&!s.roGroupId,'Only ungrouped, undeparted shipments can be combined.');ensure(!s.forwarderRef||key(s.forwarderRef)===key(ref),'An existing forwarder reference cannot be overwritten.');}
   else{ensure(text(p.origin)&&text(p.destination),'Origin and destination are required for new loading allocations.');ensure(Array.isArray(entry.lines)&&entry.lines.length<=1000,'Select up to 1,000 lines per order.');ensure((entry.lines||[]).every(l=>Number.isSafeInteger(Number(l.quantity))&&Number(l.quantity)>=0),'Loading quantities must be non-negative whole numbers.');s=dPlanShipment(state,o,{...p,number:ref+' / '+o.number,lines:entry.lines},ctx,log);}
   s.roGroupId=groupId;s.roNumber=ref;s.forwarderRef=ref;members.push({orderId:o.id,shipmentId:s.id});log(o,'RO_LOADING_LINKED','Items linked to combined RO; original order and PI settlement retained.',null,{roGroupId:groupId,roNumber:ref,shipmentId:s.id,lines:clone(s.lines),reason:text(p.remarks)});
  }
  const linked=members.map(m=>state.orders.find(o=>o.id===m.orderId).shipments.find(s=>s.id===m.shipmentId));ensure(new Set(linked.map(s=>key(s.destination))).size===1,'Combined RO shipments must have the same destination.');ensure(new Set(linked.map(s=>s.forwarderId).filter(Boolean)).size<=1,'Combined RO cannot mix forwarding agents.');result={id:groupId,roNumber:ref,members};
 }else if(type==='ADD_SHIPMENT'){

  const o=order(),s=dPlanShipment(state,o,p,ctx,log);result={id:s.id};
 }else if(type==='BOOK_CONTAINER'){
  const o=order(),s=dShipping(state,o,p);ensure(!s.scmPlan,'Book this loading plan against its commercial invoice in SCM.');ensure(!s.actualDeparture&&o.productionStartedAt,'Bulk production must be active and shipment not departed.');const fwd=state.vendors.find(v=>v.id===p.forwarderId&&v.status==='ACTIVE'&&v.kind==='LOGISTICS');ensure(fwd,'Select an ACTIVE VMS forwarding agent.');const ref=text(p.forwarderRef);ensure(!state.scm?.ros.some(r=>documentReferenceKey(r.number)===documentReferenceKey(ref)),'This forwarding-agent RO already exists in SCM.');ensure(ref,'Forwarding-agent Ref is required once the container is booked.');ensure(!state.orders.some(x=>x.shipments.some(y=>y.id!==s.id&&y.status!=='CANCELLED'&&key(y.forwarderRef)===key(ref)&&!(s.roGroupId&&y.roGroupId===s.roGroupId))),'Forwarding-agent Ref is already linked to another active shipment.');if(s.roGroupId){ensure(key(ref)===key(s.roNumber),'Keep the combined RO reference.');ensure(!state.orders.some(x=>x.shipments.some(y=>y.roGroupId===s.roGroupId&&y.status!=='CANCELLED'&&y.forwarderId&&y.forwarderId!==fwd.id)),'Use the same forwarding agent for this RO.');}dActual(p.date,'Container booking date',ctx);const old=clone(s);s.forwarderId=fwd.id;s.forwarderRef=ref;s.bookingDate=p.date;s.bookingStatus='BOOKED';s.status='BOOKED';s.bookedFreightUsdMinor=toMinor(p.freightUsd);s.rateRouteKey=text(p.rateRouteKey)||s.rateRouteKey;s.trackingMilestones=(s.trackingMilestones||[]).filter(m=>m.key!=='BOOKING');s.trackingMilestones.push({key:'BOOKING',status:'COMPLETED',actualDate:p.date,location:text(p.location||s.origin),remarks:text(p.remarks),source:'Manual',at:now,by:user.name});finishBookingTask(o,s,'Container booked');log(o,'CONTAINER_BOOKED','Container booking confirmed with the forwarding agent; weekly Ref matching is now enabled.',old,{shipmentId:s.id,forwarderId:s.forwarderId,forwarderRef:s.forwarderRef,bookingDate:s.bookingDate,bookedFreightUsdMinor:s.bookedFreightUsdMinor,rateRouteKey:s.rateRouteKey});
 }else if(type==='RELEASE_CONTAINER'){
  const o=order(),s=dShipping(state,o,p);ensure(o.productionCompletedAt,'Complete bulk production and QC before container release.');ensure(s.bookingStatus==='BOOKED'&&!s.actualDeparture,'Booked unshipped container required.');dActual(p.date,'Container release date',ctx,s.bookingDate);ensure(text(p.container),'Container number is required at release.');ensure(text(p.remarks),'Container release remarks are required.');s.container=text(p.container);s.seal=text(p.seal);s.releaseDate=p.date;s.bookingStatus='RELEASED';s.status='RELEASED';s.trackingMilestones=(s.trackingMilestones||[]).filter(m=>m.key!=='RELEASED');s.trackingMilestones.push({key:'RELEASED',status:'COMPLETED',actualDate:p.date,location:text(p.location||'Factory loading'),remarks:text(p.remarks),source:'Manual',at:now,by:user.name});log(o,'CONTAINER_RELEASED','Empty container released for factory loading.',null,{shipmentId:s.id,container:s.container,date:p.date,remarks:p.remarks});
 }else if(type==='UPDATE_SHIPMENT'){
  const o=order(),s=dShipping(state,o,p);ensure(!s.actualArrival,'Shipment already arrived.');ensure(text(p.remarks),'Explain the logistics update.');const old=clone(s);if(p.etd)dateRequired(p.etd,'ETD');if(p.eta)dateRequired(p.eta,'ETA');ensure((p.eta||s.eta)>=(p.etd||s.etd),'ETA cannot precede ETD.');for(const k of ['etd','eta','container','containerType','seal','vessel','voyage','origin','via','destination'])if(p[k]!==undefined)s[k]=text(p[k]);log(o,'SHIPMENT_UPDATED','Shipping update; earliest planned ETD/ETA remain immutable and revised dates are retained separately.',old,{...s,remarks:p.remarks});
 }else if(type==='UPDATE_TRACKING_MILESTONE'){
  const o=order(),s=dShipping(state,o,p);const def=TRACKING_MILESTONES.find(x=>x.key===p.milestone);ensure(def,'Choose a structured shipping milestone.');ensure(text(p.remarks),'Tracking remarks are required.');const old=(s.trackingMilestones||[]).find(x=>x.key===p.milestone)||null;const m={key:def.key,status:p.status||'IN_PROGRESS',plannedDate:p.plannedDate||old?.plannedDate||null,estimatedDate:p.estimatedDate||old?.estimatedDate||null,actualDate:p.actualDate||old?.actualDate||null,location:text(p.location||old?.location),mode:text(p.mode||def.mode),remarks:text(p.remarks),source:'Manual',at:now,by:user.name};for(const d of ['plannedDate','estimatedDate','actualDate'])if(m[d])dateRequired(m[d],def.label+' '+d);s.trackingMilestones=(s.trackingMilestones||[]).filter(x=>x.key!==def.key);s.trackingMilestones.push(m);s.trackingEvents=(s.trackingEvents||[]).concat([{id:id(),milestone:def.key,label:def.label,status:m.status,date:m.actualDate||m.estimatedDate||m.plannedDate,location:m.location,remarks:m.remarks,source:'Manual',at:now,by:user.name}]);log(o,'TRACKING_MILESTONE_UPDATED',def.label+' tracking milestone updated.',old,m);
 }else if(type==='RECORD_BL_DRAFT'){
  const o=order(),s=dShipping(state,o,p);ensure(!s.actualDeparture,'BL draft verification belongs before loaded-on-vessel confirmation.');ensure(text(p.number)&&text(p.remarks),'BL draft number and verification remarks are required.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);const old={number:s.blDraftNumber||null,verifiedAt:s.blDraftVerifiedAt||null};s.blDraftNumber=text(p.number);s.blDraftVerifiedAt=now;s.blDraftVerifiedBy=user.name;s.blDraftRemarks=text(p.remarks);dAttach(o,f,'BL_DRAFT',ctx,s.id);log(o,'BL_DRAFT_VERIFIED','BL draft / shipping particulars verified before vessel loading.',old,{number:s.blDraftNumber,verifiedAt:s.blDraftVerifiedAt,remarks:s.blDraftRemarks});
 }else if(type==='RECORD_INSURANCE'){
  const o=order(),s=dShipping(state,o,p);ensure(s.actualDeparture,'Loaded-on-vessel confirmation is required before shipment insurance in the current workflow.');ensure(s.blNumber&&s.blDate,'Record and verify the final BL before shipment insurance.');ensure(text(p.masterPolicy)&&text(p.declarationNumber),'Master policy and shipment insurance declaration/reference are required.');dActual(p.date,'Insurance date',ctx,s.blDate);ensure(CURRENCIES.includes(p.currency),'Invalid insurance currency.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);const insurance={masterPolicy:text(p.masterPolicy),declarationNumber:text(p.declarationNumber),insuredValueMinor:toMinor(p.insuredValue),currency:p.currency,insuredAt:p.date,remarks:text(p.remarks),fileId:f.id,fileIds:f.fileIds,at:now,by:user.name};const old=clone(s.insurance);s.insurance=insurance;dAttach(o,f,'INSURANCE',ctx,s.id);log(o,'SHIPMENT_INSURED','Shipment insured separately under the company master policy.',old,insurance);
 }else if(type==='RECORD_QC'){
  const o=order(),s=dShipping(state,o,p);ensure(!s.actualDeparture,'Pre-dispatch QC cannot be entered after departure.');ensure(['PASS','ISSUES','RECHECK'].includes(p.result),'Choose a QC outcome.');ensure(text(p.remarks),'Pre-dispatch QC remarks are mandatory.');if(p.result==='PASS')ensure(s.alterations.every(a=>(p.checkedAlterations||[]).includes(a.id)),'Verify every flagged alteration before passing QC.');if(s.qc)s.qcHistory.push(clone(s.qc));s.qc={result:p.result,remarks:text(p.remarks),at:now,by:user.name,poRevision:o.revision,artworkId:o.artwork.current?.id||null,checkedAlterations:clone(p.checkedAlterations||[])};if(p.fileId||p.fileIds?.length){const f=dEvidence(state,p.fileIds??p.fileId,o.id);dAttach(o,f,'QC_REPORT',ctx,s.id);s.qc.fileId=f.id;s.qc.fileIds=f.fileIds;}log(o,'QC_RECORDED','Pre-dispatch QC recorded by Purchase.',s.qcHistory.at(-1)||null,s.qc);
 }else if(type==='DISPATCH_SHIPMENT'){
  const o=order(),s=dShipping(state,o,p);ensure(dCurrentPiMatches(o),'Approve a matching PI for the current PO revision before dispatch.');if(o.scope==='LAE_IMPORT')ensure(productionLeadTimeConfirmed(o),'Confirm the current supplier production lead time before dispatch.');dRequireValueAdvance(state,o);ensure(!s.actualDeparture&&o.productionCompletedAt,'Complete production before loaded-on-vessel confirmation.');ensure(o.bulkQc?.result==='PASS','Bulk-production QC must be PASS.');ensure(s.bookingStatus==='RELEASED','Container must be booked and released before vessel loading.');if(o.scope!=='LAE_IMPORT')ensure(o.confirmation?.revision===o.revision,'Supplier confirmation of current PO revision is required.');ensure(o.technicalConfirmation?.revision===o.revision,'Supplier technical specification confirmation is required.');ensure(o.artwork.current&&!o.artwork.pending&&o.artwork.supplierConfirmed?.artworkId===o.artwork.current.id,'Approved artwork and supplier artwork acknowledgement are required.');for(const doc of o.documents.filter(d=>d.type==='COMMERCIAL_INVOICE'&&d.shipmentId===s.id&&d.status==='FINAL'&&documentReferenceKey(d.invoiceNumber)))dUniqueReference(state,{kind:'INVOICE',number:doc.invoiceNumber,vendorId:o.vendorId,orderId:o.id,shipmentId:s.id});const missing=shippingDocReadiness(o,s);ensure(!missing.length,'Complete shipping documents / verification first: '+missing.join(', ').replaceAll('_',' '));const ciDispatchReason=ciDispatchReadiness(state,o,s);ensure(!ciDispatchReason,ciDispatchReason);ensure(paymentSchedule(state,o).filter(m=>m.trigger==='SHIPMENT'&&m.shipmentId===s.id).every(m=>m.reported>=m.amount),'Record the before-shipment payment obligation for this shipment.');ensure(text(s.container),'Container number is required.');ensure(text(p.vessel||s.vessel)&&text(p.voyage||s.voyage),'Vessel name and voyage number are required.');s.vessel=text(p.vessel||s.vessel);s.voyage=text(p.voyage||s.voyage);dActual(p.date,'Loaded-on-vessel / ocean departure date',ctx,o.productionCompletedAt);const late=dLate(s.baselineEtd,p.date,p.reason,p.remarks);s.actualDeparture=p.date;s.status='IN_TRANSIT';s.bookingStatus='ON_VESSEL';s.departureOutcome=late;s.trackingMilestones=(s.trackingMilestones||[]).filter(m=>!['ON_VESSEL','OCEAN_TRANSIT'].includes(m.key));s.trackingMilestones.push({key:'ON_VESSEL',status:'COMPLETED',actualDate:p.date,location:text(p.location||s.origin),mode:'Ocean',remarks:text(p.remarks),source:'Manual',at:now,by:user.name},{key:'OCEAN_TRANSIT',status:'IN_PROGRESS',estimatedDate:s.eta,location:text(s.destination),mode:'Ocean',remarks:'Ocean transit after loaded-on-vessel confirmation.',source:'System',at:now,by:user.name});log(o,'LOADED_ON_VESSEL','Container loaded on vessel / ocean departure confirmed; remaining PO quantity stays open.',null,{shipmentId:s.id,date:p.date,vessel:s.vessel,voyage:s.voyage,...late});
 }else if(type==='RECORD_BL'){
  const o=order(),s=dShipping(state,o,p);ensure(s.actualDeparture,'Loaded-on-vessel confirmation is required before final BL.');ensure(!state.scm?.ros.some(r=>r.id!==s.scmRoId&&r.blNumber&&documentReferenceKey(r.blNumber)===documentReferenceKey(p.number)),'This BL already belongs to an SCM RO.');ensure(text(p.number),'BL number is required.');dActual(p.date,'Final BL date',ctx);const f=dEvidence(state,p.fileIds??p.fileId,o.id);if(s.blNumber)ensure(text(p.remarks),'Explain the BL correction.');const old={number:s.blNumber||null,date:s.blDate||null};s.blNumber=text(p.number);s.blDate=p.date;s.telexStatus=text(p.telexStatus||'PENDING');dAttach(o,f,'BL',ctx,s.id);log(o,'BL_RECORDED','Final BL recorded and linked to the shipment; credit dates derive from this date.',old,{number:s.blNumber,date:s.blDate,remarks:text(p.remarks)});
 }else if(type==='ARRIVE_SHIPMENT'){
  const o=order(),s=dShipping(state,o,p);ensure(s.actualDeparture&&!s.actualArrival,'An unarrived departed shipment is required.');ensure(s.blNumber&&s.insurance?.insuredAt,'Final BL verification and shipment insurance must be complete before India-port arrival closure.');dActual(p.date,'Actual India port arrival',ctx,s.actualDeparture);const late=dLate(s.baselineEta,p.date,p.reason,p.remarks);s.actualArrival=p.date;s.status='ARRIVED';s.bookingStatus='ARRIVED';s.arrivalOutcome=late;s.trackingMilestones=(s.trackingMilestones||[]).filter(m=>m.key!=='INDIA_PORT');s.trackingMilestones.push({key:'INDIA_PORT',status:'COMPLETED',actualDate:p.date,location:text(p.location||s.destination),mode:'Port',remarks:text(p.remarks),source:'Manual',at:now,by:user.name});if(orderStatus(o)==='PORT_ARRIVED'){o.operationalClosedAt=now;for(const t of o.tasks.filter(t=>!t.completedAt)){t.completedAt=now;t.completedBy=user.name;t.outcome='Not applicable after full port arrival';t.systemClosed=true;}}log(o,'PORT_ARRIVAL','India destination-port arrival recorded. This is not a warehouse receipt or financial settlement.',null,{shipmentId:s.id,date:p.date,...late});
 }else if(type==='COMMIT_TRACKING_IMPORT'){
  ensure(canCreate(user),'No shipping-import access.','FORBIDDEN');ensure(p.rows?.length>0&&p.rows.length<=1000,'Import 1–1,000 tracking rows.');const check=previewTrackingImport(state,p.rows);ensure(check.length>0,'The file contains no usable tracking rows.');ensure(!check.some(r=>r.result==='REJECTED'),'Resolve rejected forwarder tracking rows before committing.');for(const row of check)for(const m of row.matches||[row.match].filter(Boolean))dFindOrder(state,m.orderId,user,true);dEvidence(state,p.sourceFileId);const batch={id:id(),kind:'TRACKING',sourceFileId:p.sourceFileId,filename:text(p.filename),statusDate:p.statusDate||isoDay(now),at:now,by:user.name,count:check.length,matched:0,unmatched:0,rows:[]};for(const row of check){const n=row.normalized;if(!row.match){batch.unmatched++;batch.rows.push({row:n.sourceRow,ref:n.forwarderRef,result:'UNMATCHED',raw:row.raw,warnings:row.warnings});continue;}if(recordScmTrackingReport(state,row,batch,ctx,log))continue;for(const match of row.matches||[row.match]){const o=state.orders.find(o=>o.id===match.orderId),s=o.shipments.find(s=>s.id===match.shipmentId),old=clone(s);if(n.etd)s.etd=n.etd;if(n.eta)s.eta=n.eta;if(n.blNo)s.reportedBlNumber=n.blNo;if(n.telexStatus)s.reportedTelexStatus=n.telexStatus;s.lastForwarderStatus=n.statusText;s.lastForwarderUpdateAt=now;s.trackingEvents=(s.trackingEvents||[]).concat([{id:id(),milestone:n.status.milestone,label:n.status.label,status:n.status.completed?'COMPLETED':'REPORTED',date:n.status.completed?(n.etd||n.eta||n.arrivalMonthDate):null,location:n.status.milestone==='INLAND_ORIGIN'?'Chongqing':n.etdPort||n.etaPort||'',remarks:n.statusText,source:'Weekly forwarder Excel · '+text(p.filename),at:now,by:user.name,raw:clone(row.raw)}]);if(n.status.milestone){const prior=(s.trackingMilestones||[]).find(m=>m.key===n.status.milestone);const m={key:n.status.milestone,status:n.status.completed?'COMPLETED':prior?.status||'IN_PROGRESS',plannedDate:prior?.plannedDate||null,estimatedDate:n.status.completed?prior?.estimatedDate||null:(n.etd||n.eta||prior?.estimatedDate||null),actualDate:n.status.completed?(n.etd||n.eta||n.arrivalMonthDate||prior?.actualDate||null):prior?.actualDate||null,location:prior?.location||n.etdPort||n.etaPort||'',mode:prior?.mode||TRACKING_MILESTONES.find(x=>x.key===n.status.milestone)?.mode||'',remarks:n.statusText,source:'Weekly forwarder Excel',at:now,by:user.name};s.trackingMilestones=(s.trackingMilestones||[]).filter(x=>x.key!==m.key);s.trackingMilestones.push(m);}if(match===(row.matches||[row.match])[0])batch.matched++;batch.affectedShipments=(batch.affectedShipments||0)+1;batch.rows.push({orderId:o.id,shipmentId:s.id,row:n.sourceRow,ref:n.forwarderRef,result:'MATCHED',change:row.change,raw:row.raw,warnings:row.warnings});log(o,'FORWARDER_TRACKING_IMPORTED','Weekly forwarder Excel matched by Ref '+n.forwarderRef+'; baselines retained.',old,{shipmentId:s.id,etd:s.etd,eta:s.eta,status:s.lastForwarderStatus,ref:n.forwarderRef});}}state.shippingImports=(state.shippingImports||[]).concat([batch]);result={id:batch.id,matched:batch.matched,unmatched:batch.unmatched};
 }else if(type==='COMMIT_FREIGHT_RATE_IMPORT'){
  ensure(canCreate(user),'No freight-rate import access.','FORBIDDEN');ensure(p.rows?.length>0&&p.rows.length<=500,'Import 1–500 freight rows.');ensure(text(p.weekCode),'Rate week is required.');const check=previewRateImport(state,p.rows,text(p.weekCode));ensure(check.length>0,'The file contains no usable freight rows.');ensure(!check.some(r=>r.result==='REJECTED'),'Resolve rejected freight-rate rows before committing.');dEvidence(state,p.sourceFileId);const batchId=id();for(const row of check){const n=row.normalized;state.freightRates=(state.freightRates||[]).concat([{id:id(),batchId,weekCode:text(p.weekCode),sequence:Math.max(0,...(state.freightRates||[]).map(r=>Number(r.sequence||0)))+1,routeKey:n.routeKey,origin:n.origin,via:n.via,destination:n.destination,containerType:n.containerType,rateUsd:n.rateUsd,agentChargeUsd:n.agentChargeUsd,benchmarkUsd:n.benchmarkUsd,schedule:n.schedule,sourceFileId:p.sourceFileId,sourceRow:n.sourceRow,importedAt:now,importedBy:user.name}]);}state.freightImports=(state.freightImports||[]).concat([{id:batchId,weekCode:text(p.weekCode),sourceFileId:p.sourceFileId,filename:text(p.filename),at:now,by:user.name,count:check.length}]);dEvent(state,ctx,'freight-rate',batchId,'FREIGHT_RATES_IMPORTED','Weekly forwarding-agent buy-rate sheet imported; prior weeks remain unchanged.',null,{weekCode:p.weekCode,count:check.length});result={id:batchId,count:check.length};
 }else if(type==='CANCEL_SHIPMENT'){
  const o=order(false);ensure(canApprove(user,o.scope),'Purchase Manager access required.','FORBIDDEN');const s=dShipping(state,o,p);ensure(!s.actualDeparture,'A departed shipment cannot be cancelled.');ensure(!ciInvoices(o).some(c=>c.shipmentId===s.id),'Cancel the CI settlement before cancelling its shipment.');ensure(!allocationsFor(state,o.id).some(a=>a.shipmentId===s.id),'Resolve shipment-specific payment allocations before cancellation.');ensure(text(p.remarks),'Cancellation reason is required.');s.status='CANCELLED';s.cancelledAt=now;s.reason=text(p.remarks);finishBookingTask(o,s,bookingCancelledOutcome);log(o,'SHIPMENT_CANCELLED','Unshipped allocation cancelled; quantities released.',null,{shipmentId:s.id,reason:p.remarks});
 }else if(type==='SHORT_CLOSE_ORDER'){
  const o=order(false);ensure(canApprove(user,o.scope),'Purchase Manager access required.','FORBIDDEN');ensure(o.revisions.length&&!o.manualClosed,'An issued order is required.');ensure(!o.shipments.some(s=>s.status!=='CANCELLED'&&!s.actualArrival),'Resolve unshipped allocations and in-transit shipments first.');ensure(REASONS.includes(p.reason)&&text(p.remarks),'Short closure requires a reason and remarks.');o.manualClosed={at:now,by:user.name,reason:p.reason,remarks:text(p.remarks),unfulfilled:shipmentTotals(o).required-shipmentTotals(o).arrived};for(const t of o.tasks.filter(t=>!t.completedAt)){t.completedAt=now;t.outcome='Not applicable after manual short closure';t.completedBy=user.name;t.systemClosed=true;}log(o,'ORDER_SHORT_CLOSED','Operational short closure recorded; financial obligation is not written off.',null,o.manualClosed);
 }else if(type==='ATTACH_DOCUMENT'){
  const o=order();ensure(['SPECIFICATION','COMMERCIAL_INVOICE','PACKING_LIST','CERTIFICATE','OTHER'].includes(p.type),'Use the dedicated PI, artwork, insurance, BL-draft, payment or final-BL action.');if(p.shipmentId)ensure(o.shipments.some(s=>s.id===p.shipmentId),'Shipment does not belong to this PO.');const f=dEvidence(state,p.fileIds??p.fileId,o.id);if(p.type==='COMMERCIAL_INVOICE'){ensure(text(p.invoiceNumber),'Commercial invoice number is required.');dateRequired(p.invoiceDate,'Commercial invoice date');dUniqueReference(state,{kind:'INVOICE',number:p.invoiceNumber,vendorId:o.vendorId,orderId:o.id,shipmentId:p.shipmentId||null});}const doc=dAttach(o,f,p.type,ctx,p.shipmentId||null);if(p.type==='COMMERCIAL_INVOICE')for(const d of doc.documents||[doc]){d.invoiceNumber=text(p.invoiceNumber);d.invoiceDate=p.invoiceDate;}log(o,'DOCUMENT_ADDED','Evidence added: '+f.name,null,doc);
  const existingCi=p.type==='COMMERCIAL_INVOICE'?ciInvoices(o).find(c=>c.shipmentId===p.shipmentId&&documentReferenceKey(c.number)===documentReferenceKey(p.invoiceNumber)):null;
  if(existingCi){
   ensure(p.invoiceDate===existingCi.date,'Additional CI evidence must retain the recorded invoice date. Review the settlement separately for invoice corrections.');
   ensure(!p.ciSettlement,'This CI already has a settlement. Attach additional evidence without changing its value or advance adjustment.');
   result={id:existingCi.id,supplementalEvidence:true};
  }else if(p.type==='COMMERCIAL_INVOICE'&&(p.ciSettlement||(ciEnabled(o)&&!projection))){
   if(p.ciSettlement&&!ciEnabled(o))ensure(!ciLegacyBalance(state,o),'Reconcile existing legacy balance payments before recording CI settlement.');
   ensure(p.ciSettlement&&typeof p.ciSettlement==='object','Enter the Commercial Invoice total and balance payment terms.');
   const primary=doc.documents?.[0]||doc;
   result=applyCiPayment(state,o,'SAVE_COMMERCIAL_INVOICE',{...p.ciSettlement,documentId:primary.id,advanceMode:'AUTO'},ctx,{log:(...args)=>log(o,...args)});
  }
 }else if(type==='ADD_COST'){
  const o=order();ensure(COST_TYPES.includes(p.category)&&['ESTIMATED','ACTUAL'].includes(p.kind),'Select cost category and type.');ensure(CURRENCIES.includes(p.currency)&&text(p.remarks),'Currency and remarks are required.');dateRequired(p.date,'Cost date');const c={id:id(),orderId:o.id,category:p.category,kind:p.kind,currency:p.currency,amountMinor:toMinor(p.amount),date:p.date,remarks:text(p.remarks),at:now,by:user.name};state.costs.push(c);log(o,'COST_RECORDED','Procurement cost recorded; no ERP posting made.',null,c);
 }else if(type==='CREATE_BASE'){
  ensure(canCreate(user),'Purchase / product master-edit access required.','FORBIDDEN');const code=key(p.code);ensure(code&&!state.bases.some(b=>key(b.code)===code),'Base code is missing or already used.');const vendor=state.vendors.find(v=>v.id===p.vendorId&&v.kind==='SUPPLIER'&&v.status==='ACTIVE');ensure(vendor,'Select an ACTIVE VMS supplier.');const category=key(p.category||'');ensure(state.categories.some(c=>c.active&&key(c.name)===category),'Select an active LAE product category.');const template=state.plmTemplates?.find(t=>t.id===p.templateId)||templateForCategory(state,category);ensure(template,'Select a PLM template.');const b={id:id(),code,productName:text(p.productName||code),category,family:text(p.family||category),vendorId:vendor.id,scope:'LAE_IMPORT',templateId:template.id,previousBaseId:p.previousBaseId||null,creationReason:text(p.creationReason||'Initial product creation'),lifecycleStatus:'DRAFT',specifications:[],at:now};if(b.previousBaseId)ensure(state.bases.some(x=>x.id===b.previousBaseId),'Previous model does not exist.');state.bases.push(b);dEvent(state,ctx,'base',b.id,'PLM_PRODUCT_CREATED','PLM base product created and linked to one supplier.',null,b);result={id:b.id};
 }else if(type==='SAVE_BASE_META'){
  ensure(canCreate(user)||canProductApprove(user),'No PLM product-edit access.','FORBIDDEN');
  const b=state.bases.find(b=>b.id===p.baseId);
  ensure(b&&scopeAllowed(user,b.scope),'PLM product not found.');
  const old=clone(b);
  let grade,variants=[];
  if(p.grade!==undefined){
   ensure(b.scope==='LAE_IMPORT','Grade updates are available for LAE Import products only.');
   ensure(typeof p.grade==='string'&&text(p.grade),'Enter a grade.');
   ensure(typeof p.expectedGrade==='string','Supply the previous grade, or an empty string for a blank grade.');
   const prior=key(b.grade);
   ensure(prior===key(p.expectedGrade),'The base grade changed. Review its current grade before saving.','CONFLICT');
   grade=key(p.grade);
   variants=state.items.filter(i=>i.baseId===b.id&&i.scope==='LAE_IMPORT');
   const divergent=variants.filter(i=>key(i.grade)&&key(i.grade)!==prior&&key(i.grade)!==grade);
   ensure(!divergent.length,'Resolve different grades on linked ERP items before saving: '+divergent.map(i=>i.code).join(', ')+'.','CONFLICT');
   if(prior!==grade)b.grade=grade;
  }
  if(p.productName!==undefined)b.productName=text(p.productName);
  if(p.family!==undefined)b.family=text(p.family);
  if(p.lifecycleStatus!==undefined){ensure(['DRAFT','ACTIVE','INACTIVE'].includes(p.lifecycleStatus),'Invalid lifecycle status.');b.lifecycleStatus=p.lifecycleStatus;}
  if(grade===undefined||old.grade!==b.grade||old.productName!==b.productName||old.family!==b.family||old.lifecycleStatus!==b.lifecycleStatus)
   dEvent(state,ctx,'base',b.id,'PLM_PRODUCT_UPDATED','PLM product metadata updated.',old,b);
  for(const item of variants){
   if(key(item.grade)===grade)continue;
   const before=clone(item);
   item.grade=grade;
   dEvent(state,ctx,'item',item.id,'ITEM_GRADE_UPDATED','ERP item grade updated to match its linked base.',before,item);
  }
 }else if(type==='CREATE_SUCCESSOR'){
  ensure(canCreate(user),'Purchase / product master-edit access required.','FORBIDDEN');const prev=state.bases.find(b=>b.id===p.previousBaseId);ensure(prev&&scopeAllowed(user,prev.scope),'Previous model not found.');const code=key(p.code);ensure(code&&!state.bases.some(b=>key(b.code)===code),'New product code is missing or already used.');const vendor=state.vendors.find(v=>v.id===(p.vendorId||prev.vendorId)&&v.kind==='SUPPLIER'&&v.status==='ACTIVE');ensure(vendor,'Select an ACTIVE supplier for the successor.');ensure(text(p.reason),'Significant-change reason is required.');const latest=latestApprovedSpec(state,prev.id);const template=state.plmTemplates.find(t=>t.id===prev.templateId)||templateForCategory(state,prev.category);const b={id:id(),code,productName:text(p.productName||prev.productName),category:prev.category,family:text(p.family||prev.family),vendorId:vendor.id,scope:prev.scope,templateId:template?.id||prev.templateId,previousBaseId:prev.id,creationReason:text(p.reason),lifecycleStatus:'DRAFT',specifications:[],at:now};if(latest){const version=text(p.version||'1.0');b.specifications.push({id:id(),version,fieldValues:clone(latest.fieldValues||{}),description:latest.description,changeSummary:'Initial specification copied from '+prev.code+' for successor review.',reason:text(p.reason),documents:[],status:'PENDING',at:now,by:user.name,sourceSpecId:latest.id});}state.bases.push(b);dEvent(state,ctx,'base',b.id,'SUCCESSOR_CREATED',prev.code+' → '+b.code+' created for significant product change.',{previousBaseId:prev.id},{code:b.code,reason:b.creationReason,vendorId:b.vendorId});result={id:b.id};
 }else if(type==='SAVE_SPEC'){
  ensure(canCreate(user)||canProductApprove(user),'No specification-edit access.','FORBIDDEN');const b=state.bases.find(b=>b.id===p.baseId);ensure(b&&scopeAllowed(user,b.scope),'Base product not found.');ensure(text(p.version)&&text(p.reason),'Version and change reason are required.');ensure(!b.specifications.some(s=>key(s.version)===key(p.version)),'Version code is already used.');const template=state.plmTemplates?.find(t=>t.id===b.templateId)||templateForCategory(state,b.category);const values=clone(p.fieldValues||{});const structured=Object.values(values).some(v=>text(v));if(template&&structured){for(const f of template.fields.filter(f=>f.active!==false&&f.required))ensure(text(values[f.key]),f.label+' is required for this product revision.');}const description=text(p.description)||specDescriptionFromValues(template,values);ensure(description,'Complete specification is required.');const files=(p.fileIds||[]).map(fid=>{const f=dEvidence(state,fid,null,b.scope);return {fileId:f.id,name:f.name};});const spec={id:id(),version:text(p.version),fieldValues:values,description,changeSummary:text(p.changeSummary||p.reason),reason:text(p.reason),documents:files,status:'PENDING',at:now,by:user.name,requestedBy:user.name,requestDate:now};b.specifications.push(spec);dEvent(state,ctx,'base',b.id,'SPEC_PROPOSED','Technical revision submitted for approval.',null,spec);
 }else if(type==='APPROVE_SPEC'){
  ensure(canPerformApproval(user,type,'LAE_IMPORT',now,state),'Product Manager approval is required.','FORBIDDEN');const b=state.bases.find(b=>b.id===p.baseId),sp=b?.specifications.find(s=>s.id===p.specId);ensure(b&&scopeAllowed(user,b.scope),'This product is outside your assigned division.','FORBIDDEN');ensure(sp?.status==='PENDING','Select a pending specification.');sp.status='APPROVED';sp.approvedAt=now;sp.approvedBy=user.name;b.lifecycleStatus='ACTIVE';dEvent(state,ctx,'base',b.id,'SPEC_APPROVED','Technical product revision released for procurement.',null,sp);
 }else if(type==='REJECT_SPEC'){
  ensure(canPerformApproval(user,type,'LAE_IMPORT',now,state),'Product Manager approval is required.','FORBIDDEN');const b=state.bases.find(b=>b.id===p.baseId),sp=b?.specifications.find(s=>s.id===p.specId);ensure(b&&scopeAllowed(user,b.scope),'This product is outside your assigned division.','FORBIDDEN');ensure(sp?.status==='PENDING','Select a pending specification.');ensure(text(p.remarks),'Rejection remarks are required.');sp.status='REJECTED';sp.rejectedAt=now;sp.rejectedBy=user.name;sp.rejectionRemarks=text(p.remarks);dEvent(state,ctx,'base',b.id,'SPEC_REJECTED','Technical revision returned / rejected with remarks.',null,{specId:sp.id,version:sp.version,remarks:sp.rejectionRemarks});
 }else if(type==='SAVE_TEMPLATE_FIELD'){
  ensure(canProductApprove(user),'Product Manager access is required to change PLM templates.','FORBIDDEN');const t=state.plmTemplates?.find(t=>t.id===p.templateId);ensure(t,'PLM template not found.');const old=clone(t);const k=text(p.key).replace(/[^A-Za-z0-9_]/g,'');ensure(k&&text(p.label)&&text(p.group),'Field key, label and group are required.');ensure(!t.fields.some(f=>f.key===k&&f.key!==p.originalKey),'Field key already exists in this template.');let f=t.fields.find(f=>f.key===p.originalKey||f.key===k);const next={key:k,label:text(p.label),type:['text','textarea','select'].includes(p.fieldType)?p.fieldType:'text',group:text(p.group),required:!!p.required,options:Array.isArray(p.options)?p.options.map(text).filter(Boolean):text(p.options).split('|').map(text).filter(Boolean),qcPreproduction:!!p.qcPreproduction,qcBulk:!!p.qcBulk,poPrint:!!p.poPrint,supplierConfirm:!!p.supplierConfirm,active:p.active!==false};if(f)Object.assign(f,next);else t.fields.push(next);dEvent(state,ctx,'template',t.id,'PLM_TEMPLATE_FIELD_SAVED','PLM specification template field saved.',old,t);
 }else if(type==='SAVE_BRAND_DELTA'){
  ensure(canCreate(user)||canProductApprove(user),'No brand-variant edit access.','FORBIDDEN');const i=state.items.find(i=>i.id===p.itemId&&i.baseId);ensure(i&&scopeAllowed(user,i.scope),'Brand variant not found.');const old=clone(i.brandDelta||{});i.brandDelta={branding:text(p.branding||i.brand),decals:text(p.decals),stickerApplication:text(p.stickerApplication),embossing:text(p.embossing),packaging:text(p.packaging),labels:text(p.labels),primaryColourName:text(p.primaryColourName),primaryColourCode:text(p.primaryColourCode),primaryColourComponents:text(p.primaryColourComponents),secondaryColourName:text(p.secondaryColourName),secondaryColourCode:text(p.secondaryColourCode),secondaryColourComponents:text(p.secondaryColourComponents),colourNotes:text(p.colourNotes),remarks:text(p.remarks)};i.artworkNotes=brandDeltaSummary(i.brandDelta);i.brandDeltaStatus='PENDING';i.brandDeltaRequestedAt=now;i.brandDeltaRequestedBy=user.name;delete i.brandDeltaApprovedAt;delete i.brandDeltaApprovedBy;dEvent(state,ctx,'item',i.id,'BRAND_DELTA_PROPOSED','Brand-specific delta updated; technical base specification unchanged.',old,i.brandDelta);
 }else if(type==='APPROVE_BRAND_DELTA'){
  ensure(canPerformApproval(user,type,'LAE_IMPORT',now,state),'Product Manager approval is required.','FORBIDDEN');const i=state.items.find(i=>i.id===p.itemId&&i.baseId);ensure(i&&scopeAllowed(user,i.scope),'This item is outside your assigned division.','FORBIDDEN');ensure(i?.brandDeltaStatus==='PENDING','Select a pending brand-specific change.');i.brandDeltaStatus='APPROVED';i.brandDeltaApprovedAt=now;i.brandDeltaApprovedBy=user.name;dEvent(state,ctx,'item',i.id,'BRAND_DELTA_APPROVED','Brand-specific PLM differences approved.',null,{brandDelta:i.brandDelta,approvedAt:now});
 }else if(type==='SUBMIT_BRAND_ARTWORK'){
  ensure(canCreate(user)||canProductApprove(user),'No brand artwork edit access.','FORBIDDEN');const i=state.items.find(i=>i.id===p.itemId&&i.baseId);ensure(i&&scopeAllowed(user,i.scope),'Brand variant not found.');ensure(text(p.remarks),'Artwork / packaging change reason is required.');const f=dEvidence(state,p.fileIds??p.fileId,null,i.scope);i.artworkRevisions=i.artworkRevisions||[];ensure(!i.artworkRevisions.some(a=>a.status==='PENDING'),'Finish the existing pending artwork revision first.');const art={id:id(),revision:'A'+(i.artworkRevisions.length+1),status:'PENDING',remarks:text(p.remarks),fileId:f.id,fileIds:f.fileIds,fileName:f.name,at:now,by:user.name};i.artworkRevisions.push(art);dEvent(state,ctx,'item',i.id,'BRAND_ARTWORK_SUBMITTED','Brand artwork / packaging revision submitted; technical version unchanged.',null,art);result={id:art.id};
 }else if(type==='APPROVE_BRAND_ARTWORK'){
  ensure(canPerformApproval(user,type,'LAE_IMPORT',now,state),'Product Manager approval is required.','FORBIDDEN');const i=state.items.find(i=>i.id===p.itemId&&i.baseId),art=i?.artworkRevisions?.find(a=>a.id===p.artworkId);ensure(i&&scopeAllowed(user,i.scope),'This item is outside your assigned division.','FORBIDDEN');ensure(art?.status==='PENDING','Select a pending brand artwork revision.');art.status='APPROVED';art.approvedAt=now;art.approvedBy=user.name;dEvent(state,ctx,'item',i.id,'BRAND_ARTWORK_APPROVED','Brand artwork / packaging revision approved.',null,art);
 }else if(type==='SAVE_PRICE_LIST'){
  ensure(canCreate(user),'Purchase access is required to maintain supplier prices.','FORBIDDEN');const v=state.vendors.find(v=>v.id===p.vendorId);ensure(v&&v.kind==='SUPPLIER'&&v.status==='ACTIVE','Select an ACTIVE product supplier.');const b=state.bases.find(b=>b.id===(p.baseId||state.items.find(i=>i.id===p.itemId)?.baseId));ensure(b&&b.vendorId===v.id,'Select a Base Item Code supplied by this vendor.');ensure(scopeAllowed(user,b.scope)&&v.scopes.some(s=>scopeAllowed(user,s)),'This supplier price is outside your assigned division.','FORBIDDEN');if(p.itemId)ensure(state.items.some(i=>i.id===p.itemId&&i.baseId===b.id&&scopeAllowed(user,i.scope)),'Select an item in the chosen base product and division.','FORBIDDEN');const currency=key(p.currency);ensure(['CNY','USD'].includes(currency),'Price-list currency must be RMB/CNY or USD.');const effectiveDate=dateRequired(p.effectiveDate,'Effective date');const unitPriceMinor=toMinor(p.unitPrice);state.priceLists=state.priceLists||[];const previous=state.priceLists.filter(x=>x.vendorId===v.id&&(x.baseId===b.id||(x.itemId&&state.items.find(i=>i.id===x.itemId)?.baseId===b.id))&&x.currency===currency&&x.status==='APPROVED');for(const x of previous){x.status='SUPERSEDED';x.supersededAt=now;x.supersededBy=user.name;}const entry={id:id(),vendorId:v.id,baseId:b.id,baseItemCode:b.code,itemId:p.itemId||null,currency,unitPriceMinor,effectiveDate,remarks:text(p.remarks),reference:text(p.reference),status:'APPROVED',revision:(previous.reduce((m,x)=>Math.max(m,Number(x.revision||1)),0)+1),at:now,by:user.name,source:'Supplier base-product price list'};state.priceLists.push(entry);dEvent(state,ctx,'price-list',entry.id,'PRICE_LIST_SAVED',`Current supplier price set for Base Item ${b.code}.`,previous.at(-1)||null,entry);result={id:entry.id};
 }else if(type==='SAVE_ITEM'){
  ensure(canCreate(user),'No item-edit access.','FORBIDDEN');const b=state.bases.find(b=>b.id===p.baseId);ensure(b,'Select an explicit base product.');ensure(scopeAllowed(user,b.scope),'This base product is outside your assigned division.','FORBIDDEN');if(p.id)ensure(state.items.some(i=>i.id===p.id&&scopeAllowed(user,i.scope)),'This item is outside your assigned division.','FORBIDDEN');const brand=state.brands.find(x=>x.name===p.brand&&x.active);ensure(brand,'Select an active brand.');ensure(state.categories.some(c=>key(c.name)===key(p.category)&&c.active),'Select an active LAE category.');ensure(key(p.code)&&text(p.name),'Item code and name are required.');ensure(!state.items.some(x=>key(x.code)===key(p.code)&&x.id!==p.id),'Item code already exists.');ensure(!state.items.some(x=>x.id!==p.id&&x.baseId===b.id&&x.brandPrefix===brand.prefix),'This Base Item Code already has an ERP item for the selected brand.');let i=state.items.find(x=>x.id===p.id);const old=i?clone(i):null,identityChanged=!!i&&(key(i.code)!==key(p.code)||i.baseId!==b.id||i.brand!==brand.name||i.brandPrefix!==brand.prefix),used=!!i&&state.orders.some(o=>o.lines.some(l=>l.itemId===i.id));if(identityChanged){ensure(canApprove(user,b.scope),'Purchase Manager or Admin access is required to correct an item or brand code.','FORBIDDEN');ensure(text(p.identityReason),'Explain why the Item Master identity is being corrected.');if(used)ensure(i.baseId===b.id,'A used item cannot move to another Base Item Code or supplier; create a new ERP item.');}const delta=p.brandDelta||{...(i?.brandDelta?clone(i.brandDelta):{decals:'',packaging:'',labels:'',colourNotes:'',remarks:''}),branding:brand.name,packaging:text(p.artworkNotes)||text(i?.brandDelta?.packaging)};const f={code:key(p.code),erpItemCode:key(p.code),name:text(p.name),description:text(p.description),category:key(p.category),baseId:b.id,baseItemCode:b.code,brandPrefix:brand.prefix,vendorCode:state.vendors.find(v=>v.id===b.vendorId).code,brand:brand.name,brandDelta:clone(delta),brandDeltaStatus:'PENDING',artworkNotes:brandDeltaSummary(delta)||text(p.artworkNotes),artworkRevisions:i?.artworkRevisions||[],active:p.active!==false,status:'MAPPED',scope:'LAE_IMPORT',updatedAt:now};if(i)Object.assign(i,f);else{ i={id:id(),...f};state.items.push(i);}if(identityChanged)dEvent(state,ctx,'item',i.id,'ITEM_IDENTITY_CORRECTED','ERP item / brand code corrected; issued PO snapshots remain unchanged.',old,{...clone(i),identityReason:text(p.identityReason)});else dEvent(state,ctx,'item',i.id,'ITEM_SAVED','Operational brand SKU saved.',old,i);result={id:i.id};
 }else if(type==='ADD_COMPLAINT'){
  ensure(canRecordComplaint(user),'Purchase / PLM access is required to record complaints.','FORBIDDEN');
  const target=resolveComplaintTarget(state,p,user,readComplaintForecast);
  const severity=key(p.severity),summary=text(p.summary),remarks=text(p.remarks);
  ensure(summary,'Complaint summary is required.');
  ensure(['MINOR','MODERATE','MAJOR','CRITICAL'].includes(severity),'Select complaint severity.');
  ensure(p.fileIds==null||Array.isArray(p.fileIds),'Select valid complaint evidence files.');
  const documents=(p.fileIds??[]).map(fileId=>{
   ensure(typeof fileId==='string'&&fileId,'Select a valid complaint evidence file.');
   const file=dEvidence(state,fileId,null,target.scope);
   ensure((file.orderIds||[]).every(orderId=>state.orders.some(order=>order.id===orderId&&order.scope===target.scope)),
    'Complaint evidence must belong to the same division.','FORBIDDEN');
   return {fileId:file.id,name:file.name};
  });
  const complaint={id:id(),...target,severity,summary,remarks,documents,status:'OPEN',at:now,by:user.name};
  state.complaints=state.complaints||[];
  state.complaints.push(complaint);
  if(complaint.itemId){
   dEvent(state,ctx,'item',complaint.itemId,'COMPLAINT_RECORDED','After-sales complaint recorded against ERP Item Code and rolled up to Base Item Code.',null,complaint);
  }else{
   dEvent(state,ctx,complaint.baseId?'base':'complaint',complaint.baseId??complaint.id,'COMPLAINT_RECORDED',
    complaint.baseId?'After-sales complaint recorded against the master product.':'After-sales complaint recorded against the forecast model.',null,complaint);
  }
  result={id:complaint.id};
 }else if(type==='SAVE_PAYMENT_TERMS'){
  ensure(canApprove(user),'Purchase Manager or Admin access is required.','FORBIDDEN');
  ensure(['SUPPLIER','LOGISTICS'].includes(p.kind),'Choose the payment terms vendor type.');
  ensure(text(p.name)&&text(p.name).length<=120,'Terms name must contain 1-120 characters.');
  ensure(text(p.reason)&&text(p.reason).length<=2000,'Enter a reason of at most 2000 characters.');
  const old=p.id?paymentTermsFor(state,p.kind,true).find(t=>t.id===p.id):null;
  ensure(!p.id||old,'Payment terms were not found for this vendor type.');
  ensure(!paymentTermsFor(state,p.kind,true).some(t=>key(t.name)===key(p.name)&&t.id!==p.id),'Payment terms name already exists for this vendor type.');
  const row={id:old?.id||id(),kind:p.kind,name:text(p.name),active:p.active!==false,revision:(old?.revision||0)+1,updatedAt:now,updatedBy:user.name};
  if(p.kind==='SUPPLIER'){dTerms(p);row.steps=p.steps.map(x=>({name:text(x.name),...(milestoneType(x)==='PERCENT'?{percent:Number(x.percent)}:milestoneType(x)==='FIXED'?{type:'FIXED',amount:major(toMinor(x.amount)),currency:x.currency}:{type:'BALANCE'}),trigger:x.trigger,days:Number(x.days||0)}));}
  else {ensure(text(p.description)&&text(p.description).length<=2000,'Enter logistics payment terms of at most 2000 characters.');row.description=text(p.description);}
  state.paymentTermTemplates=state.paymentTermTemplates||[];const at=state.paymentTermTemplates.findIndex(t=>t.id===row.id);if(at<0)state.paymentTermTemplates.push(row);else state.paymentTermTemplates[at]=row;
  dEvent(state,ctx,'paymentTerms',row.id,'PAYMENT_TERMS_SAVED',text(p.reason),old,row);result={id:row.id};
 }else if(type==='SAVE_VENDOR'){
  ensure(canApprove(user),'Only the Purchase Manager can edit vendor master data.','FORBIDDEN');ensure(text(p.code)&&text(p.name),'Vendor code and display/company name are required.');ensure(['ACTIVE','INACTIVE','ARCHIVED','BLACKLISTED'].includes(p.status),'Select a valid record status.');ensure(!state.vendors.some(v=>key(v.code)===key(p.code)&&v.id!==p.id),'Vendor code already exists.');let v=state.vendors.find(v=>v.id===p.id);const old=v?clone(v):null;ensure(['SUPPLIER','LOGISTICS'].includes(p.kind),'Select a valid vendor type.');if(v&&v.kind!==p.kind)ensure(!state.orders.some(o=>o.vendorId===v.id||o.shipments.some(s=>s.forwarderId===v.id))&&!state.priceLists.some(x=>x.vendorId===v.id)&&!state.bases.some(x=>x.vendorId===v.id),'Vendor type cannot change while linked to products, price lists or orders. Create a separate vendor for the other role.');if(v)ensure(key(v.code)===key(p.code),'Persistent vendor code cannot be changed.');const vendorSerial=key(p.vendorSerial||'').replace(/[^A-Z0-9]/g,'');const fixedSupplierCode=key(p.fixedSupplierCode||p.code||'').replace(/[^A-Z0-9&]/g,'');const fullReference=vendorSerial&&fixedSupplierCode?`${vendorSerial}-${fixedSupplierCode}`:key(p.code);ensure(!state.vendors.some(x=>key(x.code)===fullReference&&x.id!==p.id),'Vendor code already exists.');if(v){ensure(v.scopes.some(s=>scopeAllowed(user,s)),'This vendor is outside your assigned division.','FORBIDDEN');ensure(key(v.code)===fullReference,'Persistent vendor code cannot be changed.');}const f={code:fullReference||key(p.code),vendorSerial,fixedSupplierCode,fullReference:fullReference||key(p.code),codeLocked:!!(vendorSerial&&fixedSupplierCode),name:text(p.name),contact:text(p.contact),email:text(p.email),phone:text(p.phone),country:text(p.country)||'China',status:p.status,stage:text(p.stage),kind:p.kind==='LOGISTICS'?'LOGISTICS':'SUPPLIER',scopes:v?[...v.scopes]:['LAE_IMPORT'],currency:p.defaultBillingCurrency||p.currency||'USD',defaultBillingCurrency:p.defaultBillingCurrency||p.currency||'USD',defaultPriceListCurrency:p.defaultPriceListCurrency||p.currency||'CNY',defaultPaymentMethod:p.defaultPaymentMethod||'TT',defaultExportPort:text(p.defaultExportPort),city:text(p.city),wechat:text(p.wechat),remarks:text(p.remarks),productionDays:integer(p.productionDays||30,'Supplier production reference days'),productionDaysIsReference:true,defaultTerms:p.kind==='LOGISTICS'?(v?.defaultTerms??null):(p.defaultTerms??v?.defaultTerms??'30-70'),paymentTermsText:p.kind==='LOGISTICS'?(v?.paymentTermsText||''):text(p.paymentTermsText),logisticsPaymentTerms:p.kind==='LOGISTICS'?text(p.logisticsPaymentTerms??v?.logisticsPaymentTerms):text(v?.logisticsPaymentTerms),updatedAt:now};if(p.kind==='LOGISTICS'){f.logisticsTermsId=text(p.logisticsTermsId??v?.logisticsTermsId);if(f.logisticsTermsId)ensure(paymentTermsFor(state,'LOGISTICS',true).some(t=>t.id===f.logisticsTermsId),'Select logistics terms, not supplier terms.');}if(p.kind==='LOGISTICS'&&v){for(const name of ['defaultPriceListCurrency','productionDays','productionDaysIsReference'])if(name in v)f[name]=v[name];}ensure(f.logisticsPaymentTerms.length<=2000,'Logistics payment terms must be at most 2000 characters.');ensure(CURRENCIES.includes(f.defaultBillingCurrency)&&CURRENCIES.includes(f.defaultPriceListCurrency)&&(f.kind==='LOGISTICS'||paymentTermsFor(state,'SUPPLIER',true).some(t=>t.id===f.defaultTerms&&(t.active!==false||(v?.kind==='SUPPLIER'&&v.defaultTerms===t.id))))&&(state.paymentMethods||PAYMENT_METHODS).some(m=>m.id===f.defaultPaymentMethod),'Currency / payment method / default terms are invalid.');if(v)Object.assign(v,f);else{v={id:id(),...f,source:'Local pilot VMS record',evaluation:{}};state.vendors.push(v);}syncVmsPrimaryContact(v);dEvent(state,ctx,'vendor',v.id,'VENDOR_SAVED','Local VMS record updated by Purchase Manager.',old,v);result={id:v.id};
 }else if(type==='REQUEST_VENDOR_UPDATE'){
  ensure(canCreate(user),'No vendor-update request access.','FORBIDDEN');ensure(state.vendors.some(v=>v.id===p.vendorId)&&text(p.remarks),'Select a vendor and state the requested correction.');const request={id:id(),vendorId:p.vendorId,remarks:text(p.remarks),at:now,by:user.name,status:'OPEN'};state.vendorRequests.push(request);dEvent(state,ctx,'vendor',p.vendorId,'UPDATE_REQUESTED','Vendor correction requested.',null,request);
 }else if(type==='SAVE_APPROVAL_CONTROLS'){
  ensure(user.role==='ADMIN','Administrator access required.','FORBIDDEN');ensure(text(p.remarks)&&text(p.remarks).length<=2000,'A reason of 1 to 2000 characters is required.');ensure(p.confirm===true,'Confirm the approval access changes.');
  ensure(p.stages&&typeof p.stages==='object'&&!Array.isArray(p.stages),'Supply every approval stage.');const keys=Object.keys(p.stages);ensure(keys.length===APPROVAL_STAGES.length&&keys.every(k=>APPROVAL_STAGES.some(s=>s.command===k)),'Supply exactly the supported approval stages.');
  const stages={};for(const stage of APPROVAL_STAGES){const roles=p.stages[stage.command];ensure(Array.isArray(roles)&&roles.length<=APPROVAL_ASSIGNABLE_ROLES.length&&new Set(roles).size===roles.length&&roles.every(r=>APPROVAL_ASSIGNABLE_ROLES.includes(r)),'Invalid or duplicate approval role.');stages[stage.command]=APPROVAL_ASSIGNABLE_ROLES.filter(r=>roles.includes(r));}
  const old=clone(state.approvalControls||{revision:0,stages:Object.fromEntries(APPROVAL_STAGES.map(s=>[s.command,[...s.roles]]))});state.approvalControls={revision:(old.revision||0)+1,stages,changedAt:now,changedBy:user.name,changedById:user.id,remarks:text(p.remarks)};dEvent(state,ctx,'settings','approval-controls','APPROVAL_CONTROLS_UPDATED','Approval roles updated; existing approvals and all readiness checks retained.',old,state.approvalControls);
 }else if(type==='CHANGE_USER_ROLE'){
  ensure(user.role==='ADMIN','Administrator access required.','FORBIDDEN');const target=state.users.find(u=>u.id===p.userId);ensure(target,'User not found.','NOT_FOUND');ensure(target.id!==user.id,'You cannot change your own administrator role.');ensure(USER_ROLES.includes(p.role),'Select a supported role.');ensure(target.role!==p.role,'Select a different role.');ensure(p.role==='ADMIN'||target.scopes?.length,'Assign at least one division before changing this user to a non-admin role.');ensure(text(p.remarks),'Explain the role change.');const old={role:target.role};target.role=p.role;dEvent(state,ctx,'user',target.id,'USER_ROLE_CHANGED','User role changed: '+old.role+' to '+target.role+'.',old,{role:target.role,remarks:text(p.remarks)});
 }else if(type==='SAVE_SCOPES'){
  ensure(user.role==='ADMIN','Administrator access required.','FORBIDDEN');const u=state.users.find(u=>u.id===p.userId);ensure(u&&u.role!=='ADMIN','Select a non-admin user.');ensure(Array.isArray(p.scopes)&&p.scopes.every(s=>SCOPES.includes(s)),'Invalid division / purchase type.');u.scopes=[...new Set(p.scopes)]; // User explicitly excluded assignment-change business logs.
 }else if(type==='SAVE_SETTINGS'){
  ensure(user.role==='ADMIN','Administrator access required.','FORBIDDEN');const old=clone(state.settings);if(p.warningDays!==undefined)state.settings.warningDays=integer(p.warningDays,'Warning days',1,14);if(p.bookingLeadDays!==undefined)state.settings.bookingLeadDays=integer(p.bookingLeadDays,'Booking lead',0,30);if(p.allowPreviousApprovedSpec!==undefined)state.settings.allowPreviousApprovedSpec=!!p.allowPreviousApprovedSpec;if(p.freightWarningUsd!==undefined)state.settings.freightWarningUsd=integer(p.freightWarningUsd,'Freight warning threshold',1,1000);if(p.insuranceMasterPolicy!==undefined)state.settings.insuranceMasterPolicy=text(p.insuranceMasterPolicy);dEvent(state,ctx,'settings','settings','POLICY_UPDATED','Local pilot policy settings changed.',old,state.settings);
 }else if(type==='ADD_CATEGORY'){
  ensure(canApprove(user),'Purchase Manager access required.','FORBIDDEN');const name=key(p.name);ensure(name&&!state.categories.some(c=>key(c.name)===name),'Category is missing or already exists.');state.categories.push({id:id(),name,active:true});dEvent(state,ctx,'category',name,'CATEGORY_ADDED','LAE category added.',null,{name});
 }else if(type==='SAVE_ROUTE'){
  ensure(canApprove(user),'Purchase Manager access required.','FORBIDDEN');ensure(text(p.name)&&text(p.origin)&&text(p.destination),'Route name, origin and destination are required.');const old=state.routes.find(r=>r.id===p.id);const r={id:old?.id||id(),name:text(p.name),origin:text(p.origin),via:text(p.via),destination:text(p.destination),transitDays:integer(p.transitDays,'Route transit days'),rateRouteKey:text(p.rateRouteKey),source:'Manually entered planning route'};if(old)state.routes[state.routes.indexOf(old)]=r;else state.routes.push(r);dEvent(state,ctx,'route',r.id,'ROUTE_SAVED','Route planning master updated.',old||null,r);
 }else if(type==='COMMIT_MASTER_IMPORT'){
  ensure(['vendor','price'].includes(p.kind),'Select vendor or price import.');ensure(p.kind==='vendor'?canApprove(user):canCreate(user),'No master-import access.','FORBIDDEN');
  ensure(Array.isArray(p.rows)&&p.rows.length>0&&p.rows.length<=500,'Import 1–500 master rows.');
  ensure(p.rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r)),'Each master row must be an object.');const check=previewMasterImport(state,p.rows,p.kind,user);ensure(check.length>0&&!check.some(r=>r.errors.length),'Resolve every rejected master row before committing.');dEvidence(state,p.sourceFileId,null,'LAE_IMPORT');
  const revision=state.revision;let working=state;for(const row of check)working=execute(working,{type:p.kind==='vendor'?'SAVE_VENDOR':'SAVE_PRICE_LIST',payload:row.payload},user,{now,id}).state;
  Object.assign(state,working);state.revision=revision;
  const batch={id:id(),kind:p.kind,sourceFileId:p.sourceFileId,filename:text(p.filename),mappingVersion:'master-1',at:now,by:user.name,count:check.length,rows:check.map(r=>({row:r.row,key:r.key,result:r.result,raw:r.raw})),notes:'Explicit preview and commit; existing master validation applies.'};
  const collection=p.kind==='vendor'?'vendorImports':'priceImports';state[collection]=(state[collection]||[]).concat(batch);dEvent(state,ctx,'master-import',batch.id,'MASTER_IMPORTED','Validated '+p.kind+' master batch saved; earlier records retained.',null,batch);result={id:batch.id,count:check.length};
 }else if(type==='COMMIT_IMPORT'){
  ensure(canCreate(user),'No item-import access.','FORBIDDEN');ensure(p.rows?.length>0&&p.rows.length<=2000,'Import 1–2,000 rows.');const check=previewImport(state,p.rows);ensure(!check.some(r=>r.result==='REJECTED'),'Resolve every rejected row before committing this batch.');dEvidence(state,p.sourceFileId);const batchId=id();for(const row of check){const n=row.normalized;let item=state.items.find(i=>key(i.code)===n.code);const before=item?clone(item):null;const fields={...n,scope:'LAE_IMPORT',rawColumns:clone(row.raw),sourceBatchId:batchId,updatedAt:now};if(item)Object.assign(item,fields);else{item={id:id(),...fields,baseId:null,brand:null,active:true,status:'NEEDS_MAPPING'};state.items.push(item);}dEvent(state,ctx,'item',item.id,'ITEM_IMPORTED','Item upload '+row.result.toLowerCase()+'; before/after retained.',before,item);}state.imports.push({id:batchId,sourceFileId:p.sourceFileId,filename:text(p.filename),templateVersion:'0.1',mappingVersion:'1.0.0',at:now,by:user.name,count:check.length,rows:check.map(r=>({row:r.row,result:r.result,warnings:r.warnings,raw:r.raw}))});result={id:batchId,count:check.length};
 }else throw new RuleError('Unsupported command: '+type);
 if(!projection){try{ensureRecordReferences(state);}catch(e){throw new RuleError(e.message);}}
 if(!projection)state.revision++;
 for(const x of usedExemptions.values()){
  const summary=x.action==='PRODUCTION_WINDOW'?'Artwork exemption used to start production lead-time tracking.':'Pending process bypass used for '+type+'.';
  dEvent(state,ctx,'order',x.orderId,'PROCESS_EXEMPTION_USED',summary,null,{...x,command:type});
 }
 for(const oid of touched){const o=state.orders.find(o=>o.id===oid);if(o&&isBusinessOrder(o))refreshProcessExemptions(o,ctx,(...args)=>dEvent(state,ctx,'order',o.id,...args));}return {state,result};
}
export function previewImport(state,rows){const norm=v=>key(v).replace(/[^A-Z0-9]/g,'');const aliases={VENDORCODE:'vendorCode',PRODUCTIONDAYS:'productionDays',ETADATE:'sourceEta',EARLIESTMONTH:'earliestMonth',ENGINE:'engine',FHCLASSIFICATION:'classification',ITEMCODE:'code',GRADE:'grade',PRODUCTCATEGORY:'category',PRODUCTCATAGORY:'category',ITEMNAME:'name',ITEMNAME1:'name',DESCRIPTION:'description'};const cats=new Map(state.categories.filter(c=>c.active).map(c=>[norm(c.name),c.name]));const count={};for(const r of rows){const h=Object.keys(r).find(h=>aliases[norm(h)]==='code'),c=key(r[h]);if(c)count[c]=(count[c]||0)+1;}return rows.map((raw,i)=>{const n={},errors=[],warnings=[];for(const[h,v]of Object.entries(raw)){const k=aliases[norm(h)];if(k)n[k]=text(v);}n.code=key(n.code);n.vendorCode=key(n.vendorCode);if(!n.code)errors.push('ITEM CODE is required');if(count[n.code]>1)errors.push('Duplicate ITEM CODE in this file');const matches=state.vendors.filter(v=>matchVendorCode(v,n.vendorCode)),exact=matches.find(v=>key(v.code)===n.vendorCode||key(v.fullReference)===n.vendorCode),vendor=exact||(matches.length===1?matches[0]:null);if(!exact&&matches.length>1)errors.push('Vendor code is ambiguous; use the full vendor reference');if(vendor&&(vendor.kind!=='SUPPLIER'||!vendor.scopes?.includes('LAE_IMPORT')))errors.push('Select an LAE Import product supplier');if(!vendor)errors.push('Vendor code is not mapped in VMS');else if(vendor.status!=='ACTIVE')errors.push('Vendor is not ACTIVE');if(!cats.has(norm(n.category)))errors.push('Unknown LAE product category');else n.category=cats.get(norm(n.category));if(!n.name)errors.push('ITEM NAME is required');if(n.productionDays&&(!/^\d+(\.0+)?$/.test(n.productionDays)||Number(n.productionDays)<=0))errors.push('Production days must be a positive whole number');n.productionDays=n.productionDays?Number(n.productionDays):null;if(n.earliestMonth&&!['January','February','March','April','May','June','July','August','September','October','November','December'].some(m=>key(m)===key(n.earliestMonth)))errors.push('Invalid earliest month');if(n.sourceEta){if(/^\d+(\.\d+)?$/.test(n.sourceEta)){const num=Number(n.sourceEta);if(num>=1&&num<100000)n.sourceEta=isoDay(new Date(Date.UTC(1899,11,30)+num*86400000));else errors.push('ETA serial date is outside supported range');}else if(!dateValid(n.sourceEta))errors.push('ETA must be YYYY-MM-DD or an Excel date');}const old=state.items.find(x=>key(x.code)===n.code);if(old&&old.scope!=='LAE_IMPORT')errors.push('Item belongs to another division');if(old?.baseId&&state.bases.find(b=>b.id===old.baseId)?.vendorId!==vendor?.id)errors.push('Supplier of an operational base cannot be changed by upload');if(!old?.baseId)warnings.push('Map base / brand and approve the specification before PO use');return {row:i+2,raw,normalized:n,result:errors.length?'REJECTED':old?'UPDATE':'CREATE',errors,warnings,before:old?clone(old):null};});}

export function previewMasterImport(state,rows,kind,user){
 const normalizedHeader=h=>key(h).replace(/[^A-Z0-9]/g,'');
 const fields=kind==='vendor'?['code','vendorSerial','fixedSupplierCode','name','kind','status','country','city','contact','email','phone','wechat','defaultExportPort','defaultPaymentMethod','defaultTerms','defaultPriceListCurrency','defaultBillingCurrency','productionDays','remarks']:['vendorCode','baseItemCode','currency','unitPrice','effectiveDate','reference','remarks'];
 const aliases=new Map(fields.map(f=>[normalizedHeader(f),f]));
 const parsed=rows.map((raw,index)=>{const values={},errors=[];for(const [h,v] of Object.entries(raw)){const f=aliases.get(normalizedHeader(h));if(f){if(Object.hasOwn(values,f))errors.push('Repeated heading: '+f);values[f]=text(v);}}
  if(!Object.values(raw).some(v=>text(v)))return null;
  const vendor=state.vendors.find(v=>key(v.code)===key(kind==='vendor'?values.code:values.vendorCode));
  const base=kind==='price'?state.bases.find(b=>key(b.code)===key(values.baseItemCode)):null;
  let payload,recordKey;
  if(kind==='vendor'){
   payload={...vendor,...values,id:vendor?.id||null};recordKey=key(values.code);
   for(const f of ['code','name','kind','status','defaultTerms','defaultPriceListCurrency','defaultBillingCurrency','defaultPaymentMethod','productionDays'])if(!text(payload[f]))errors.push(f+' is required');
   if(!['SUPPLIER','LOGISTICS'].includes(payload.kind))errors.push('kind must be SUPPLIER or LOGISTICS');
   if(payload.vendorSerial&&payload.fixedSupplierCode&&key(payload.code)!==key(payload.vendorSerial)+'-'+key(payload.fixedSupplierCode))errors.push('code must match vendorSerial-fixedSupplierCode');
  }else{
   payload={...values,vendorId:vendor?.id,baseId:base?.id};recordKey=[key(values.vendorCode),key(values.baseItemCode),key(values.currency)].join('|');
   if(!vendor)errors.push('Use the full vendor code from Vendor master');if(!base)errors.push('Base Item Code does not exist');
   for(const f of ['currency','unitPrice','effectiveDate'])if(!text(values[f]))errors.push(f+' is required');
  }
  if(!errors.length)try{let n=0;execute(state,{type:kind==='vendor'?'SAVE_VENDOR':'SAVE_PRICE_LIST',payload},user,{id:()=>`preview-${index}-${++n}`});}catch(e){errors.push(e.message);}
  return {row:index+2,raw,key:recordKey,payload,errors,result:errors.length?'REJECTED':kind==='vendor'?(vendor?'UPDATE':'CREATE'):'APPEND'};
 }).filter(Boolean);
 const counts=new Map();for(const r of parsed)counts.set(r.key,(counts.get(r.key)||0)+1);for(const r of parsed)if(counts.get(r.key)>1){r.errors.push('Repeated master key in this file; keep one row per key');r.result='REJECTED';}return parsed;
}

export {TRACKING_MILESTONES,previewTrackingImport,previewRateImport,rateVariance,shippingDocReadiness};
