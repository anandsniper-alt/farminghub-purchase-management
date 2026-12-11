import test from 'node:test';
import assert from 'node:assert/strict';
import {execute,nextPoSupplierFollowUp} from '../shared/domain.mjs';
import {createSeed} from '../shared/seed.mjs';
import {taskState} from '../shared/task-reporting.mjs';

function fixture(tasks=[]){
 let state=createSeed('2026-09-11'),sequence=0;
 const order=state.orders.find(o=>o.scope==='LAE_IMPORT'&&!o.testData&&!o.deletedAt);
 const orderId=order.id,manager=state.users.find(u=>u.role==='MANAGER');
 order.tasks=tasks.map(t=>({title:'Supplier follow-up',ownerId:order.buyerId,createdAt:'2026-12-08T09:00:00Z',completedAt:null,recurring:true,...t}));
 const run=(type,payload={},actor=manager,now='2026-12-10T18:30:00Z')=>{
  state=execute(state,{type,payload:{orderId,...payload}},actor,{now,id:()=>`follow-up-test-${++sequence}`}).state;
  return state.events.findLast(e=>e.entityId===orderId&&['INTERACTION','CORRECTION'].includes(e.action));
 };
 return {get state(){return state;},get order(){return state.orders.find(o=>o.id===orderId);},run,
  note:payload=>run('ADD_NOTE',{contact:'Synthetic buyer contact',method:'WeChat',remarks:'Received supplier reply.',...payload})};
}

test('dated PO interactions create one auditable task and update its link without rewriting earlier notes',()=>{
 const f=fixture([{id:'manual',due:'2026-12-11',recurring:false},{id:'booking',due:'2026-12-11',bookingShipmentId:'shipment'}]);
 const originals=structuredClone(f.order.tasks),vendors=structuredClone(f.state.vendors);
 const otherOrders=f.state.orders.filter(o=>o.id!==f.order.id).map(o=>[o.id,structuredClone(o.tasks)]);
 const first=f.note({nextFollowUpAt:'2026-12-11'}),task=structuredClone(nextPoSupplierFollowUp(f.order));
 assert.equal(first.newValue.nextFollowUpAt,'2026-12-11');
 assert.equal(first.newValue.followUpTaskId,task.id);
 assert.equal(task.supplierConversationEventId,first.id);
 assert.equal(task.ownerId,f.order.buyerId);
 assert.equal(task.recurring,false);
 assert.equal(taskState(task,'2026-12-11'),'TODAY');
 assert.equal(f.state.events.at(-1).action,'TASK_CREATED');
 assert.deepEqual(f.state.events.at(-1).newValue,task);

 const second=f.note({nextFollowUpAt:'2026-12-15'}),updated=structuredClone(nextPoSupplierFollowUp(f.order));
 assert.equal(updated.id,task.id);
 assert.equal(updated.due,'2026-12-15');
 assert.equal(updated.supplierConversationEventId,second.id);
 assert.equal(second.newValue.followUpTaskId,task.id);
 assert.equal(f.state.events.at(-1).action,'TASK_UPDATED');
 assert.deepEqual(f.state.events.at(-1).oldValue,task);
 assert.deepEqual(f.state.events.at(-1).newValue,updated);
 assert.deepEqual(f.state.events.find(e=>e.id===first.id),first);

 assert.equal(f.note({nextFollowUpAt:''}).newValue.nextFollowUpAt,undefined);
 const correction=f.note({correctsEventId:second.id});
 assert.equal(correction.action,'CORRECTION');
 assert.equal(correction.newValue.correctionOf,second.id);
 assert.deepEqual(f.order.tasks,[...originals,updated]);
 assert.deepEqual(f.state.orders.filter(o=>o.id!==f.order.id).map(o=>[o.id,o.tasks]),otherOrders);
 assert.deepEqual(f.state.vendors,vendors);
});

test('dated notes adopt the earliest existing recurring supplier reminder and preserve normal recurrence',()=>{
 const f=fixture([{id:'later',due:'2026-12-20'},{id:'b-tie',due:'2026-12-12'},
  {id:'a-tie',due:'2026-12-12'},{id:'manual',due:'2026-12-10',recurring:false},
  {id:'closed',due:'2026-12-09',completedAt:'2026-12-10T08:00:00Z'}]);
 assert.equal(nextPoSupplierFollowUp(f.order)?.id,'a-tie');
 assert.equal(f.note({nextFollowUpAt:'2026-12-14'}).newValue.followUpTaskId,'a-tie');
 assert.equal(f.order.tasks.length,5);
 const adopted=nextPoSupplierFollowUp(f.order);
 assert.equal(adopted.id,'a-tie');
 assert.equal(adopted.title,'Supplier follow-up');
 assert.equal(adopted.recurring,true);
 assert.equal(adopted.ownerId,f.order.buyerId);
 assert.equal(f.note({nextFollowUpAt:'2026-12-13'}).newValue.followUpTaskId,'a-tie');

 f.run('COMPLETE_FOLLOWUP',{taskId:'a-tie',contact:'Synthetic buyer contact',method:'WeChat',
  outcome:'Status received',remarks:'Supplier confirmed the date.',nextDue:'2026-12-17'},undefined,'2026-12-13T06:00:00Z');
 const closed=structuredClone(f.order.tasks.find(t=>t.id==='a-tie'));
 assert.equal(closed.completedAt,'2026-12-13T06:00:00Z');
 assert.ok(f.order.tasks.some(t=>t.recurring&&!t.completedAt&&t.due==='2026-12-17'));
 assert.equal(f.note({nextFollowUpAt:'2026-12-16'}).newValue.followUpTaskId,'b-tie');
 assert.deepEqual(f.order.tasks.find(t=>t.id==='a-tie'),closed);
});

test('completed conversation-only tasks stay closed and a new dated note creates its own task',()=>{
 const f=fixture(),first=f.note({nextFollowUpAt:'2026-12-11'});
 f.run('COMPLETE_FOLLOWUP',{taskId:first.newValue.followUpTaskId,contact:'Synthetic buyer contact',method:'WeChat',
  outcome:'Completed',remarks:'Supplier confirmed action.'},undefined,'2026-12-11T08:00:00Z');
 const completed=structuredClone(f.order.tasks[0]);
 assert.equal(nextPoSupplierFollowUp(f.order),undefined);
 f.note({});
 assert.deepEqual(f.order.tasks,[completed]);
 const next=f.note({nextFollowUpAt:'2026-12-13'});
 assert.notEqual(next.newValue.followUpTaskId,first.newValue.followUpTaskId);
 assert.deepEqual(f.order.tasks[0],completed);
 assert.equal(nextPoSupplierFollowUp(f.order).id,next.newValue.followUpTaskId);
});

test('date validation uses India midnight and rejects edits attached to corrections atomically',()=>{
 const f=fixture(),first=f.note({nextFollowUpAt:'2026-12-11'});
 const before=structuredClone(f.state);
 assert.throws(()=>f.note({nextFollowUpAt:'2026-12-10'}),/today or later in India/);
 assert.throws(()=>f.note({nextFollowUpAt:'2027-02-29'}),/valid YYYY-MM-DD/);
 assert.throws(()=>f.note({nextFollowUpAt:'2026-12-12T00:00:00Z'}),/valid YYYY-MM-DD/);
 assert.throws(()=>f.note({nextFollowUpAt:true}),/valid YYYY-MM-DD/);
 assert.throws(()=>f.note({correctsEventId:first.id,nextFollowUpAt:'2026-12-12'}),/Use a new supplier interaction/);
 const viewer=f.state.users.find(u=>u.role==='VIEWER');
 assert.throws(()=>f.run('ADD_NOTE',{remarks:'Unprivileged attempt',nextFollowUpAt:'2026-12-12'},viewer),/only the assigned|outside your assigned division/i);
 assert.deepEqual(f.state,before);
});
