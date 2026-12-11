import test from 'node:test';
import assert from 'node:assert/strict';
import {supplierInteractionWorklist,interactionParams,interactionRoute} from '../web/vms-pages.mjs';

const today='2026-12-11';
const note=(id,date,due='',extras={})=>({id,occurredAt:date,createdAt:date+'T12:00:00Z',nextFollowUpAt:due,type:'CALL',...extras});
const vendor=(id,interactions=[],contacts=[])=>({id,name:'Supplier '+id,code:'REF-'+id,crm:{interactions,contacts}});
test('worklist chooses the oldest open commitment even if there is newer activity, once per supplier',()=>{
 const rows=supplierInteractionWorklist([
  vendor('3',[note('d','2026-12-08','2026-12-12')]),vendor('5'),
  vendor('1',[note('old','2026-12-01','2026-12-02'),note('done','2026-12-09','2026-12-09',{completedAt:today}),note('today','2026-12-07',today),note('new','2026-12-10'),note('void','2026-12-11','2026-12-01',{voidedAt:today})]),
  vendor('2',[note('t','2026-12-04',today)]),vendor('4',[note('log','2026-12-07')])
 ],today);
 assert.deepEqual(rows.map(r=>[r.vendor.id,r.group]),[['1','due'],['2','due'],['3','upcoming'],['4','logged'],['5','untouched']]);
 assert.equal(rows[0].next.interaction.id,'old');assert.equal(rows[0].latest.id,'new');assert.equal(rows[0].count,2);
});
test('a completed follow-up is history, a voided-only supplier has no history; search includes supplier contacts',()=>{
 const vs=[vendor('A',[note('x','2026-12-01','2026-12-02',{completedAt:today})],[{name:'Mei Chen',wechat:'wechat-chen'}]),vendor('B',[note('y',today,today,{voidedAt:today})]),{...vendor('forwarder',[note('f',today,today)]),kind:'LOGISTICS'}];
 assert.deepEqual(supplierInteractionWorklist(vs,today).map(r=>[r.group,r.count]),[['logged',0],['untouched',0]]);
 for(const s of ['  mei CHEN ','WECHAT-chen','Ref-A','supplier a'])assert.deepEqual(supplierInteractionWorklist(vs,today,s).map(r=>r.vendor.id),['A']);
});
test('filtered profile return link keeps search and page without passing arbitrary destinations or malformed pages',()=>{
 const params=interactionParams('filter=due&q=X%2FY%26Co&page=3&to=https://invalid.example/');
 assert.equal(interactionRoute(params),'vms/module/interactions?filter=due&q=X%2FY%26Co&page=3');
 for(const page of ['2a','-2','0','999999999999999999999999'])assert.equal(interactionRoute(interactionParams('filter=unknown&page='+page)),'vms/module/interactions');
});
