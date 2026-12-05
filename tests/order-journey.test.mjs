import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeed} from '../shared/seed.mjs';
import {execute,paymentSchedule,initialPaymentStatus,major,formatMoney} from '../shared/domain.mjs';
import {orderProgress,orderJourney} from '../shared/order-progress.mjs';
import {renderOrderJourney} from '../web/order-journey.mjs';
import {createProcessUI,laePoStages,processStageStates} from '../web/process-exemptions.mjs';

const seed=createSeed('2026-10-14');
const fresh=()=>structuredClone(seed);
function prepare(state,number='FH-LAE-I-PO-3'){
 const o=state.orders.find(o=>o.number===number),s=o.shipments[0];
 s.trackingMilestones=[{key:'FACTORY_LOADING',status:'COMPLETED',actualDate:'2026-10-01'},{key:'INLAND_ORIGIN',status:'IN_PROGRESS'}];
 return {o,s,user:state.users.find(u=>u.role==='MANAGER')};
}
function record(state,o,s,user){
 let serial=0;const ctx={now:'2026-10-14T10:00:00Z',id:()=>`journey-test-${++serial}`};
 state=execute(state,{type:'AUTHORIZE_PAYMENT',payload:{orderId:o.id,termIndex:1,shipmentId:s.id}},user,ctx).state;
 const m=paymentSchedule(state,state.orders.find(x=>x.id===o.id)).find(m=>m.index===1&&m.shipmentId===s.id);
 state.files.push({id:'journey-proof',name:'Test bank evidence',scope:o.scope,orderIds:[o.id]});
 return execute(state,{type:'RECORD_PAYMENT',payload:{reference:'JOURNEY-TEST-BANK',date:'2026-10-14',currency:'USD',amount:major(m.amount),inrRate:'85',fileId:'journey-proof',allocations:[{orderId:o.id,termIndex:1,shipmentId:s.id,amount:major(m.amount)}]}},user,ctx).state;
}
test('before-shipment payment clears only its financial blocker; production, loading and documents remain',()=>{
 const state=fresh(),{o,s,user}=prepare(state);o.paymentTerms.steps[1].trigger='SHIPMENT';
 const saved=structuredClone(o);assert.equal(orderProgress(state,o,user).title,'Complete the before-shipment payment');
 const before=orderJourney(state,o);assert.ok(before.shipments[0].blockers.some(b=>b.includes('payment outstanding')));
 const nextState=record(state,o,s,user),after=nextState.orders.find(x=>x.id===o.id);
 assert.deepEqual(after.shipments,saved.shipments);assert.equal(after.productionCompletedAt,saved.productionCompletedAt);assert.deepEqual(after.bulkQc,saved.bulkQc);
 for(const doc of saved.documents)assert.ok(after.documents.some(d=>JSON.stringify(d)===JSON.stringify(doc)));
 assert.equal(orderProgress(nextState,after,user).action,'dispatch');
 assert.ok(!orderJourney(nextState,after).shipments[0].blockers.some(b=>b.includes('payment outstanding')));
 assert.equal(orderJourney(nextState,after).shipments[0].stages.find(s=>s.key==='vessel').status,'Pending');
 assert.deepEqual(state.orders.find(x=>x.id===o.id),saved);
});
test('against-BL balance never blocks vessel departure and late payment never restarts shipping',()=>{
 const before=fresh(),prepared=prepare(before);assert.equal(orderProgress(before,prepared.o,prepared.user).action,'dispatch');
 assert.equal(orderJourney(before,prepared.o).payments[1].stage,'After final BL');
 assert.ok(!orderJourney(before,prepared.o).shipments[0].blockers.some(b=>b.includes('payment outstanding')));
 const state=fresh(),{o,s,user}=prepare(state,'FH-LAE-I-PO-1'),snapshot=structuredClone(s);
 const updated=record(state,o,s,user),after=updated.orders.find(x=>x.id===o.id);
 assert.deepEqual(after.shipments[0],snapshot);assert.equal(orderProgress(updated,after,user).action,'arrival');
 const lane=orderJourney(updated,after);assert.equal(lane.payments[1].status,'Recorded');assert.equal(lane.payments[1].receiptStatus,'Receipt / balance pending');
});

test('pending artwork blocks both dispatch guidance and authoritative vessel confirmation',()=>{
 const state=fresh(),{o,s,user}=prepare(state);o.artwork.pending={id:'future-artwork',label:'Future proposal'};
 const before=structuredClone(state);
 assert.equal(orderJourney(state,o).shipments.find(x=>x.id===s.id).blockers.some(b=>b.includes('artwork')),true);
 assert.equal(orderProgress(state,o,user).title,'Artwork approval is required');
 assert.throws(()=>execute(state,{type:'DISPATCH_SHIPMENT',payload:{orderId:o.id,shipmentId:s.id,date:'2026-10-14',vessel:'Synthetic vessel',voyage:'V1',remarks:'Pending artwork must block loading',reason:'Shipping / forwarder'}},user,{now:'2026-10-14T10:00:00Z',id:()=>crypto.randomUUID()}),/Approved artwork/);
 assert.deepEqual(state,before);
});
test('a recorded departure takes precedence over stale booking status in next-step advice',()=>{
 const state=fresh(),{o,s,user}=prepare(state,'FH-LAE-I-PO-1');s.bookingStatus='BOOKED';delete s.blNumber;delete s.blDate;delete s.insurance;
 assert.equal(orderProgress(state,o,user).action,'bl');assert.equal(orderJourney(state,o).shipments[0].stages.find(x=>x.key==='vessel').status,'Completed');
});
test('each partial shipment keeps its own payment gate, progress and completed dates',()=>{
 const state=fresh(),{o,user}=prepare(state,'FH-LAE-I-PO-7');o.paymentTerms.steps[1].trigger='SHIPMENT';
 for(const s of o.shipments){delete s.actualDeparture;delete s.actualArrival;s.bookingStatus='RELEASED';s.status='PLANNED';}
 const updated=record(state,o,o.shipments[0],user),after=updated.orders.find(x=>x.id===o.id),lane=orderJourney(updated,after);
 assert.ok(!lane.shipments[0].blockers.some(b=>b.includes('payment outstanding')));assert.ok(lane.shipments[1].blockers.some(b=>b.includes('payment outstanding')));
 after.shipments[1].status='CANCELLED';assert.equal(orderJourney(updated,after).shipments.length,1);
});
test('tracking does not replace formal vessel confirmation; exact document blockers remain visible',()=>{
 const state=fresh(),{o,s}=prepare(state);s.trackingMilestones.push({key:'ON_VESSEL',status:'COMPLETED',actualDate:'2026-10-02'});
 o.documents=o.documents.filter(d=>d.type!=='PACKING_LIST');
 const lane=orderJourney(state,o).shipments[0];assert.equal(lane.stages.find(s=>s.key==='vessel').status,'Pending');assert.match(lane.guidance,/reports vessel loading/);assert.ok(lane.blockers.some(b=>b.includes('packing list')));
});
test('read-only journey preserves all source records and escapes user content',()=>{
 const state=fresh(),{o}=prepare(state);o.shipments[0].number='<img onerror=alert(1)>';o.paymentTerms.steps[1].name='<script>alert(1)</script>';
 const original=structuredClone(state),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const html=renderOrderJourney(state,o,{esc,dt:x=>x,formatMoney,badge:v=>'<span>'+esc(v)+'</span>'});
 assert.match(html,/Payment & shipment progress/);assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<script>'));assert.deepEqual(state,original);
});

test('issued LAE Import orders go to PI and omit supplier acknowledgement from active processes',()=>{
 const state=fresh(),{o,user}=prepare(state);
 o.confirmation=null;
 o.pi=null;
 assert.equal(orderProgress(state,o,user).action,'pi');
 const phases=laePoStages.map(([key])=>key);
 assert.deepEqual(phases.slice(phases.indexOf('PO'),phases.indexOf('PI')+1),['PO','PI_RECEIVED','PI']);
 assert.ok(!phases.includes('CONFIRM'));

 const processUI=createProcessUI({context:()=>({state,user}),esc:String,button:(label,action,{stage})=>`<button data-action="${action}" data-stage="${stage}">${label}</button>`,badge:String,ph:String});
 const html=processUI.page(o);
 assert.match(html,/data-stage="PO"[\s\S]*data-stage="PI_RECEIVED"[\s\S]*data-stage="PI"/);
 assert.doesNotMatch(html,/data-stage="CONFIRM"/);
 const otherScope={...o,scope:'LAE_DOMESTIC'};
 assert.equal(orderProgress(state,otherScope,user).action,'supplier');
 assert.match(processUI.page(otherScope),/data-stage="CONFIRM"/);
});

test('the LAE shipment journey has the same readiness with and without legacy acknowledgement',()=>{
 const state=fresh(),{o}=prepare(state);
 const history=structuredClone(o.confirmation);
 assert.ok(history.fileId);
 const before=orderJourney(state,o);
 assert.ok(!before.shipments[0].blockers.includes('Confirm the current PO with the supplier.'));
 assert.deepEqual(o.confirmation,history);
 o.confirmation=null;
 assert.deepEqual(orderJourney(state,o),before);
 const otherScope={...o,scope:'LAE_DOMESTIC'};
 assert.ok(orderJourney(state,otherScope).shipments[0].blockers.includes('Confirm the current PO with the supplier.'));
});

test('LAE purchase guidance proceeds from PI through advance, supplier artwork, specifications and lead time',()=>{
 const state=fresh(),{o,user}=prepare(state);
 const phases=laePoStages.map(([key])=>key);
 assert.deepEqual(phases.slice(phases.indexOf('PI'),phases.indexOf('SAMPLE_DONE')),['PI','PAYMENT','ARTWORK','SPEC_CONFIRM','LEAD_TIME_CONFIRMED','LEAD_TIME']);
 state.payments=state.payments.filter(p=>!p.allocations.some(a=>a.orderId===o.id));
 Object.assign(o,{confirmation:null,productionWindowStartedAt:null,productionStartedAt:null,productionCompletedAt:null,preproductionSample:null,processExemptions:[]});
 o.artwork.supplierConfirmed=null;
 const processUI=createProcessUI({context:()=>({state,user}),esc:String,button:(_label,action,data)=>`<button data-action="${action}"${data?.to?` data-to="${data.to}"`:''}>`,badge:String,note:String,dt:String});
 const dialog=stage=>processUI.modal('process-view',{stage,id:o.id}).body;

 o.pi.commitmentConfirmed=false;
 delete o.productionLeadTimeConfirmation;
 o.technicalConfirmation=null;
 assert.equal(orderProgress(state,o,user).action,'initial-payment');
 for(const stage of ['PI_RECEIVED','PI','PAYMENT']){
   const markup=dialog(stage);
   const target='data-to="payments?order='+encodeURIComponent(o.id)+'"';
   assert.equal(markup.split(target).length,2,stage+' offers one link to Import Payments');
   assert.doesNotMatch(markup,/data-action="(?:pi|verify-pi|approve-pi|initial-payment)"/);
  }
 assert.match(dialog('ARTWORK'),/data-action="artwork"/);
 assert.doesNotMatch(dialog('ARTWORK'),/data-action="artwork-confirm"/);
 assert.doesNotMatch(dialog('SPEC_CONFIRM'),/data-action="technical-confirm"/);
 assert.doesNotMatch(dialog('LEAD_TIME_CONFIRMED'),/data-action="confirm-lead-time"/);
 assert.equal(processStageStates(state,o).LEAD_TIME,false);

 const proof=state.files.find(f=>f.orderIds.includes(o.id));
 const advance=paymentSchedule(state,o).find(m=>m.trigger==='PI');
 const run=(input,type,payload)=>execute(input,{type,payload:{orderId:o.id,...payload}},user,{now:'2026-10-14T10:00:00Z',id:()=>crypto.randomUUID()}).state;
 const paid=run(state,'COMPLETE_INITIAL_PAYMENT',{termIndex:advance.index,date:'2026-10-14',currency:o.currency,amount:major(advance.amount),inrRate:'85',reference:'JOURNEY-ADVANCE-BANK',fileIds:[proof.id]});
 const after=paid.orders.find(x=>x.id===o.id);
 assert.equal(processStageStates(paid,after).PAYMENT,true);
 assert.equal(processStageStates(paid,after).LEAD_TIME,false);
 assert.equal(orderProgress(paid,after,user).action,'artwork-confirm');

 const artwork=run(paid,'CONFIRM_ARTWORK',{remarks:'Supplier accepted artwork.',fileIds:[proof.id]});
 const withArtwork=artwork.orders.find(x=>x.id===o.id);
 assert.equal(orderProgress(artwork,withArtwork,user).action,'technical-confirm');
 assert.equal(processStageStates(artwork,withArtwork).LEAD_TIME_CONFIRMED,false);
 const technical=run(artwork,'CONFIRM_TECHNICAL',{channel:'EMAIL',remarks:'Supplier accepted the specification.',fileIds:[proof.id]});
 const withTechnical=technical.orders.find(x=>x.id===o.id);
 assert.equal(orderProgress(technical,withTechnical,user).action,'confirm-lead-time');
 const lead=run(technical,'CONFIRM_PRODUCTION_LEAD_TIME',{confirmed:true});
 const withLead=lead.orders.find(x=>x.id===o.id);
 assert.equal(processStageStates(lead,withLead).LEAD_TIME_CONFIRMED,true);
 assert.equal(processStageStates(lead,withLead).LEAD_TIME,true);
 assert.equal(orderProgress(lead,withLead,user).action,'preprod-sample');
 const completedSample=run(lead,'RECORD_PREPRODUCTION_SAMPLE',{remarks:'Sample ready for review.',fileIds:[proof.id]});
 assert.equal(orderProgress(completedSample,completedSample.orders.find(x=>x.id===o.id),user).action,'approve-preprod-sample');

 const remaining=o.paymentTerms.steps.at(-1);
 o.paymentTerms.steps=[{...remaining,percent:100}];
 assert.equal(processStageStates(state,o).PAYMENT,true);
 assert.match(dialog('PAYMENT'),/No advance required/);
 assert.equal(orderProgress(state,o,user).action,'artwork-confirm');
 assert.match(dialog('ARTWORK'),/data-action="artwork-confirm"/);
 assert.equal(processStageStates(state,o).LEAD_TIME,false);
});

test('a legacy PO with completed advance, specification and lead time proceeds from pending supplier artwork',()=>{
 const state=fresh(),{o,user}=prepare(state);
 const technical=structuredClone(o.technicalConfirmation);
 Object.assign(o,{productionWindowStartedAt:null,productionStartedAt:null,productionCompletedAt:null,preproductionSample:null,processExemptions:[]});
 o.artwork.supplierConfirmed=null;
 o.pi.commitmentConfirmed=true;
 delete o.productionLeadTimeConfirmation;
 const before=structuredClone(state);
 const stages=processStageStates(state,o);
 assert.equal(stages.PAYMENT,true);
 assert.equal(stages.ARTWORK,false);
 assert.equal(stages.SPEC_CONFIRM,true);
 assert.equal(stages.LEAD_TIME_CONFIRMED,true);
 assert.equal(orderProgress(state,o,user).action,'artwork-confirm');
 assert.deepEqual(state,before);

 const proof=state.files.find(f=>f.orderIds.includes(o.id));
 const updated=execute(state,{type:'CONFIRM_ARTWORK',payload:{orderId:o.id,remarks:'Supplier accepted artwork.',fileIds:[proof.id]}},user,{now:'2026-10-14T10:00:00Z'}).state;
 const after=updated.orders.find(x=>x.id===o.id);
 assert.deepEqual(after.technicalConfirmation,technical);
 assert.deepEqual(after.pi,o.pi);
 assert.equal(processStageStates(updated,after).LEAD_TIME,true);
});

test('commercial-ready legacy orders can record the sample and open the production window from saved payment history',()=>{
 const state=fresh(),{o,user}=prepare(state),now='2026-10-14T10:00:00Z';
 Object.assign(o,{confirmation:null,productionWindowStartedAt:null,productionDue:null,baselineProductionDue:null,productionStartedAt:null,productionCompletedAt:null,preproductionSample:null,bulkQc:null,shipments:[],processExemptions:[]});
 o.pi.commitmentConfirmed=true;
 delete o.productionLeadTimeConfirmation;
 const paidAt=initialPaymentStatus(state,o).completedAt;
 assert.ok(paidAt&&paidAt<now.slice(0,10));
 assert.equal(processStageStates(state,o).LEAD_TIME_CONFIRMED,true);
 assert.equal(processStageStates(state,o).LEAD_TIME,false);
 assert.equal(orderProgress(state,o,user).action,'preprod-sample');
 assert.equal(o.productionWindowStartedAt,null);

 const proof=state.files.find(f=>f.orderIds.includes(o.id));
 const updated=execute(state,{type:'RECORD_PREPRODUCTION_SAMPLE',payload:{orderId:o.id,remarks:'Sample completed and ready for review.',fileIds:[proof.id]}},user,{now,id:()=>crypto.randomUUID()}).state;
 const after=updated.orders.find(x=>x.id===o.id);
 assert.equal(after.productionWindowStartedAt,paidAt);
 assert.equal(after.preproductionSample.status,'COMPLETED');
 assert.deepEqual(updated.payments,state.payments);
 assert.equal(after.confirmation,null);
 assert.equal(orderProgress(updated,after,user).action,'approve-preprod-sample');
});
