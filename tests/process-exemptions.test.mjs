import test from 'node:test';
import assert from 'node:assert/strict';
import {createSeed} from '../shared/seed.mjs';
import {execute,flagsFor,paymentSchedule,major} from '../shared/domain.mjs';
import {processGateAllowed,processGateDone,activeProcessExemptions,pendingProcessExemptions} from '../shared/process-exemptions.mjs';
import {orderProgress} from '../shared/order-progress.mjs';
const now='2026-09-17T12:00:00Z';
function fixture(){let state=createSeed('2026-09-11');const o=state.orders.find(o=>o.pi?.status==='APPROVED'&&o.technicalConfirmation?.revision===o.revision&&paymentSchedule(state,o).some(m=>m.trigger==='PI'));state.payments=state.payments.filter(p=>!p.allocations.some(a=>a.orderId===o.id));o.artwork={current:null,pending:null,history:[],supplierConfirmed:null};o.paymentAuthorizations=[];o.productionWindowStartedAt=null;o.productionStartedAt=null;o.productionCompletedAt=null;o.preproductionSample=null;delete o.processExemptionCutoffAt;o.bulkQc=null;o.shipments=[];o.processExemptions=[];const actor=state.users.find(u=>u.role==='MANAGER'),file=state.files.find(f=>f.orderIds.includes(o.id));return {state,o,actor,file,run(type,p={},who=actor,input=state){return execute(input,{type,payload:{orderId:o.id,...p}},who,{now});},grant(stage='ARTWORK',actions=['PRODUCTION_WINDOW']){return {stage,actions,reason:'Supplier artwork pending; track the production lead-time baseline separately.',ownerId:actor.id,due:'2026-09-18',confirm:true};},payment(){const amount=paymentSchedule(state,o).filter(m=>m.trigger==='PI').reduce((n,m)=>n+m.amount,0);return {date:'2026-09-17',currency:o.currency,amount:major(amount),invoiceRate:'1',inrRate:'90',reference:'EXEMPTION-TEST-PAYMENT',fileIds:[file.id],remarks:'Isolated actual-payment fixture'};}};}
const get=(f,r)=>r.state.orders.find(o=>o.id===f.o.id);
test('the artwork exemption delays only artwork for tracking the production window',()=>{
 const f=fixture(),plain=f.run('COMPLETE_INITIAL_PAYMENT',f.payment());
 assert.equal(get(f,plain).productionWindowStartedAt,null);
 assert.ok(!plain.state.events.some(e=>e.entityId===f.o.id&&e.action==='PROCESS_EXEMPTION_USED'));
 assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant('ARTWORK',['PAYMENT'])),/allowed next/);
 const g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant()),o=get(f,g);
 assert.equal(o.artwork.current,null);
 assert.equal(processGateAllowed(o,'ARTWORK','PAYMENT'),false);
 assert.equal(processGateAllowed(o,'ARTWORK','PRODUCTION'),false);
 assert.equal(processGateAllowed(o,'ARTWORK','PRODUCTION_WINDOW'),true);
 assert.equal(orderProgress(g.state,o,f.actor).action,'initial-payment');
 const paid=f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,g.state),p=get(f,paid);
 assert.ok(p.productionWindowStartedAt);
 assert.equal(p.artwork.current,null);
 assert.equal(activeProcessExemptions(p).length,1);
 assert.ok(paid.state.events.some(e=>e.action==='PROCESS_EXEMPTION_USED'&&e.newValue?.action==='PRODUCTION_WINDOW'));
 assert.throws(()=>f.run('START_PRODUCTION',{date:'2026-09-17',remarks:'Must not proceed'},f.actor,paid.state),/production-specific/);
});

test('an existing artwork-to-payment grant continues to defer artwork for production-window tracking',()=>{
 const f=fixture(),g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant()),o=get(f,g);
 o.processExemptions[0].actions=['PAYMENT'];
 assert.equal(processGateAllowed(o,'ARTWORK','PRODUCTION_WINDOW'),true);
 const paid=f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,g.state),p=get(f,paid);
 assert.ok(p.productionWindowStartedAt);
 assert.deepEqual(p.processExemptions[0].actions,['PAYMENT']);
 assert.ok(paid.state.events.some(e=>e.action==='PROCESS_EXEMPTION_USED'&&e.newValue?.action==='PRODUCTION_WINDOW'));
});

test('an artwork exemption permits only the selected work after the required initial payment',()=>{
 const f=fixture();
 f.o.technicalConfirmation=null;
 f.o.pi.commitmentConfirmed=false;
 delete f.o.productionLeadTimeConfirmation;
 const selected=['TECHNICAL'];
 const g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant('ARTWORK',selected));
 const spec={channel:'EMAIL',fileIds:[f.file.id],remarks:'Supplier confirmed technical specifications.'};
 assert.throws(()=>f.run('CONFIRM_TECHNICAL',spec,f.actor,g.state),/complete the required initial payment/i);
 const paid=f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,g.state);
 assert.equal(orderProgress(paid.state,get(f,paid),f.actor).action,'technical-confirm');
 const recorded=f.run('CONFIRM_TECHNICAL',spec,f.actor,paid.state);
 assert.equal(get(f,recorded).technicalConfirmation.revision,f.o.revision);
 assert.ok(recorded.state.events.some(e=>e.action==='PROCESS_EXEMPTION_USED'&&e.newValue?.action==='TECHNICAL'));
 assert.throws(()=>f.run('CONFIRM_PRODUCTION_LEAD_TIME',{confirmed:true},f.actor,recorded.state),/artwork/i);
 assert.equal(get(f,recorded).productionWindowStartedAt,null);
 assert.equal(get(f,recorded).artwork.supplierConfirmed,null);
});
test('only Manager/Admin may approve or revoke; scope, active profile and confirmation apply',()=>{const f=fixture();for(const role of ['EXECUTIVE','PRODUCT_MANAGER','VIEWER'])assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant(),{...f.actor,role}),e=>e.code==='FORBIDDEN');for(const actor of [{...f.actor,scopes:[]},{...f.actor,active:false}])assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant(),actor));for(const change of [p=>p.confirm=false,p=>p.reason='',p=>p.due='2026-09-01',p=>p.ownerId='missing',p=>p.actions=['DISPATCH','unknown'],p=>p.actions=[],p=>p.actions=['PAYMENT','PAYMENT'],p=>p.stage='PAYMENT',p=>p.stage='PI',p=>p.stage='COSTING',p=>p.stage='__proto__']){const p=f.grant();change(p);assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',p));}});
test('payment proof, exact advance amount, PI approval and duplicate bank references remain required',()=>{const f=fixture(),g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant());for(const change of [p=>p.amount='1',p=>p.fileIds=[],p=>p.reference='']){const p=f.payment();change(p);assert.throws(()=>f.run('COMPLETE_INITIAL_PAYMENT',p,f.actor,g.state));}const missing=structuredClone(g.state);missing.orders.find(o=>o.id===f.o.id).pi.status='VERIFIED';assert.throws(()=>f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,missing),/PI/);const duplicate=structuredClone(g.state);duplicate.payments.push({id:'reserved-payment',reference:f.payment().reference,status:'VOID',allocations:[]});assert.throws(()=>f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,duplicate),/already exists/);});
test('revocation and PO revision changes invalidate future bypass without rewriting payments',()=>{const f=fixture(),g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant()),x=get(f,g).processExemptions[0];assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant(),f.actor,g.state),/already exists/);const revoke=f.run('REVOKE_PROCESS_EXEMPTION',{exemptionId:x.id,reason:'Supplier no longer needs early payment'},f.actor,g.state);assert.equal(processGateAllowed(get(f,revoke),'ARTWORK','PRODUCTION_WINDOW'),false);assert.deepEqual(revoke.state.payments,g.state.payments);const changed=structuredClone(g.state);changed.orders.find(o=>o.id===f.o.id).revision++;assert.equal(processGateAllowed(changed.orders.find(o=>o.id===f.o.id),'ARTWORK','PRODUCTION_WINDOW'),false);const touched=f.run('ADD_NOTE',{remarks:'Revision changed'},f.actor,changed);assert.equal(get(f,touched).processExemptions[0].status,'SUPERSEDED');});
test('actual artwork completion fulfils exemption; a later artwork change cannot reuse it',()=>{const f=fixture(),g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant()),paid=f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,g.state);get(f,paid).artwork.current={id:'actual-artwork'};const r=f.run('CONFIRM_ARTWORK',{fileIds:[f.file.id],remarks:'Actual supplier reply'},f.actor,paid.state);assert.equal(get(f,r).processExemptions[0].status,'FULFILLED');assert.equal(activeProcessExemptions(get(f,r)).length,0);get(f,r).artwork.pending={id:'new-art'};assert.equal(processGateAllowed(get(f,r),'ARTWORK','PRODUCTION_WINDOW'),false);});

test('retired PO acknowledgement exemptions stay in history without granting actions or creating follow-ups',()=>{
 const f=fixture(),pi=structuredClone(f.o.pi);
 f.o.confirmation=null;
 f.o.pi=null;
 const input=f.grant('CONFIRM',['PI_RECORD','TECHNICAL','PAYMENT']);
 const legacy={...input,id:'legacy-confirm-exemption',shipmentId:null,revision:f.o.revision,status:'APPROVED',ownerName:f.actor.name,approvedAt:now,approvedBy:f.actor.name};
 f.o.processExemptions=[legacy];
 assert.equal(processGateDone(f.o,'CONFIRM'),false);
 assert.equal(processGateAllowed(f.o,'CONFIRM','PI_RECORD'),false);
 assert.deepEqual(activeProcessExemptions(f.o),[]);
 assert.deepEqual(pendingProcessExemptions(f.o),[]);
 assert.ok(!flagsFor(f.state,f.o,now.slice(0,10)).some(flag=>flag.id.endsWith(legacy.id)));
 assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',input),/cannot be bypassed/);
 assert.throws(()=>f.run('REVOKE_PROCESS_EXEMPTION',{exemptionId:legacy.id,reason:'Retired workflow stage'}),/active exemption/);
 const recorded=f.run('RECORD_PI',{number:pi.number,date:pi.date,currency:pi.currency,amount:major(pi.amountMinor),quantity:pi.quantity,termsConfirmed:true,fileIds:[f.file.id]});
 const order=get(f,recorded);
 assert.equal(order.pi.status,'RECEIVED');
 assert.equal(order.confirmation,null);
 assert.throws(()=>f.run('APPROVE_PI',{},f.actor,recorded.state),/verification/);
 order.processExemptionCutoffAt=now;
 const updated=f.run('ADD_NOTE',{remarks:'Later update after the sample QC boundary.'},f.actor,recorded.state);
 assert.deepEqual(get(f,updated).processExemptions,[legacy]);
 assert.ok(!updated.state.events.slice(f.state.events.length).some(event=>event.action.startsWith('PROCESS_EXEMPTION_')));
});


test('sample QC and every later exemption stage and action are forbidden',()=>{const f=fixture();for(const stage of ['SAMPLE','BULK_QC','READY','BL','INSURANCE','PRODUCTION','PORT','COSTING'])assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant(stage,['PRODUCTION'])),/cannot be bypassed/);for(const action of ['PRODUCTION','DISPATCH','COMPLETE_PRODUCTION','ARRIVAL'])assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant('ARTWORK',[action])),/allowed next/);});
test('sample QC approval requires real early confirmations; rejection closes the exemption window permanently',()=>{const f=fixture(),g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant()),paid=f.run('COMPLETE_INITIAL_PAYMENT',f.payment(),f.actor,g.state),sample=f.run('RECORD_PREPRODUCTION_SAMPLE',{remarks:'Actual sample ready for inspection'},f.actor,paid.state);assert.equal(orderProgress(sample.state,get(f,sample),f.actor).label,'Open pending processes');assert.throws(()=>f.run('APPROVE_PREPRODUCTION_SAMPLE',{result:'APPROVED',remarks:'Cannot carry artwork deferral past QC'},f.actor,sample.state),/Complete deferred/);const rejected=f.run('APPROVE_PREPRODUCTION_SAMPLE',{result:'REJECTED',remarks:'Record the actual inspection result'},f.actor,sample.state);assert.ok(get(f,rejected).processExemptionCutoffAt);assert.equal(get(f,rejected).processExemptions[0].status,'BOUNDARY_CLOSED');assert.equal(activeProcessExemptions(get(f,rejected)).length,0);assert.equal(pendingProcessExemptions(get(f,rejected)).length,1);const corrected=f.run('RECORD_PREPRODUCTION_SAMPLE',{remarks:'Corrected sample recorded honestly'},f.actor,rejected.state);assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant(),f.actor,corrected.state),/only before/);});
test('legacy approved QC or later actual events close all early bypasses, including stale approved records',()=>{for(const mark of [o=>o.preproductionSample={status:'APPROVED'},o=>o.productionStartedAt='2026-09-17',o=>o.productionCompletedAt='2026-09-17',o=>o.shipments=[{id:'s1',actualDeparture:'2026-09-17',lines:[]}]]){const f=fixture(),g=f.run('APPROVE_PROCESS_EXEMPTION',f.grant());mark(get(f,g));assert.equal(processGateAllowed(get(f,g),'ARTWORK','PRODUCTION_WINDOW'),false);assert.throws(()=>f.run('APPROVE_PROCESS_EXEMPTION',f.grant(),f.actor,g.state),/only before/);}});
