import test from 'node:test';
import assert from 'node:assert/strict';
import {poInteractionRows,filterPoInteractionRows,orderInteractionRoute} from '../web/vms-pages.mjs';

const suppliers=[{id:'v1',name:'Acme',code:'V01',kind:'SUPPLIER'}, {id:'v2',name:'Farm Tools',code:'V02'}, {id:'fx',kind:'LOGISTICS',name:'Freight'}];
const po=(id,vendorId,extra={})=>({id,vendorId,number:'FH-PO-'+id,scope:'LAE_IMPORT',createdAt:'2026-12-04',...extra});
const event=(id,entityId,action,extra={})=>({id,entityId,action,entityType:'order',summary:id,...extra});
test('separates orders for the same supplier and includes only corrections linked to conversations on that order',()=>{
 const orders=[po('44','v1',{pi:{number:'PI-A/01'}}),po('46','v1'),po('50','v2'),po('xx','fx'),po('x1','v1',{deletedAt:'now'}),po('x2','v1',{testData:true}),po('x3','v1',{scope:'DOMESTIC'}),po('x4','private')];
 const events=[event('payment','44','PAYMENT'),event('one','44','INTERACTION'),event('not-a-note','44','CORRECTION',{newValue:{correctsEventId:'payment'}}),
  event('other','46','INTERACTION'),event('wrong-order','46','CORRECTION',{newValue:{correctsEventId:'one'}}),event('fix','44','CORRECTION',{newValue:{correctionOf:'one'}}),
  event('more','44','CORRECTION',{newValue:{correctsEventId:'fix'}}),event('wrong-kind','44','INTERACTION',{entityType:'vendor'}),event('two','44','INTERACTION')];
 const rows=poInteractionRows({orders,events},suppliers);
 assert.deepEqual(rows.map(r=>r.order.id),['46','44','50']);
 const a=rows.find(r=>r.order.id==='44');assert.equal(a.notes,2);assert.equal(a.latest.id,'two');
 assert.deepEqual(a.events.map(e=>e.id),['two','more','fix','one']);assert.deepEqual([...a.corrected],['one']);
 assert.deepEqual(rows[0].events.map(e=>e.id),['other']);assert.equal(rows[2].events.length,0);
 assert.deepEqual(filterPoInteractionRows(rows,{supplier:'v1',q:'pi-a/0'}).map(r=>r.order.id),['44']);
 assert.deepEqual(filterPoInteractionRows(rows,{supplier:'v2',q:'Acme'}),[]);assert.deepEqual(filterPoInteractionRows(rows,{q:'v01'}).map(r=>r.order.id),['46','44']);
});
test('a PO detail route preserves list filters safely, and new orders need no supplier PI',()=>{
 assert.equal(orderInteractionRoute({supplier:'A&B',q:'A/B',page:2,po:'o?#'}),'vms/module/order-interactions?supplier=A%26B&q=A%2FB&page=2&po=o%3F%23');
 const r=poInteractionRows({orders:[po('draft','v2',{number:'',pi:null})],events:[]},suppliers);
 assert.equal(r.length,1);assert.equal(r[0].latest,null);assert.equal(orderInteractionRoute(),'vms/module/order-interactions');
});
test('order search uses the recorded brand item code and keeps the selected supplier scope',()=>{
 const orders=[po('1','v1',{lines:[{code:'GJ-EXAMPLE',erpItemCode:'UNUSED',quantity:4}]}),
  po('2','v2',{lines:[{erpItemCode:'KD-EXAMPLE',quantity:3}]}),po('3','v1',{lines:[{name:'Unmapped model',quantity:1}]})];
 const rows=poInteractionRows({orders,events:[]},suppliers);
 assert.deepEqual(filterPoInteractionRows(rows,{supplier:'v1',q:' gj-exa '}).map(r=>r.order.id),['1']);
 assert.deepEqual(filterPoInteractionRows(rows,{q:'kd-example'}).map(r=>r.order.id),['2']);
 assert.deepEqual(filterPoInteractionRows(rows,{supplier:'v1',q:'kd-example'}),[]);
 assert.deepEqual(filterPoInteractionRows(rows,{q:'UNUSED'}),[]);
});
