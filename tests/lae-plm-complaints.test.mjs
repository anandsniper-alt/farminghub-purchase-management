import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execute} from '../shared/domain.mjs';
import {softwareReference} from '../shared/references.mjs';
import {emptyState, makeServer, scopedState} from '../server/index.mjs';
import {importPlmForecast} from '../server/lae-plm-forecast.mjs';
import {Store} from '../server/store.mjs';

const summary = 'Housing cracked in use';
const command = (target = {}) => ({type:'ADD_COMPLAINT',payload:{severity:'MAJOR',summary,...target}});

function fixture() {
 const state = emptyState();
 const manager = {id:'product-manager',name:'Product Manager',role:'PRODUCT_MANAGER',scopes:['LAE_IMPORT'],active:true};
 const reader = {id:'reader',name:'LAE reader',role:'VIEWER',scopes:['LAE_IMPORT'],active:true};
 const other = {id:'other',name:'Other division',role:'EXECUTIVE',scopes:['LAE_DOMESTIC'],active:true};
 state.users.push(manager,reader,other);
 state.bases = [
  {id:'base-a',code:'A-001',productName:'Native pump',scope:'LAE_IMPORT'},
  {id:'base-b',code:'B-002',productName:'Native tool',scope:'LAE_IMPORT'},
  {id:'base-domestic',code:'D-001',productName:'Domestic master',scope:'LAE_DOMESTIC'},
 ];
 state.items = [
  {id:'sku-a',baseId:'base-a',code:'GJ-A-001',brand:'Gaja',brandPrefix:'GJ',scope:'LAE_IMPORT'},
  {id:'sku-b',baseId:'base-b',code:'GJ-B-002',brand:'Gaja',brandPrefix:'GJ',scope:'LAE_IMPORT'},
  {id:'sku-cross',baseId:'base-domestic',code:'GJ-D-001',brand:'Gaja',brandPrefix:'GJ',scope:'LAE_IMPORT'},
 ];
 state.files = [
  {id:'import-file',name:'pump-photo.jpg',scope:'LAE_IMPORT',orderIds:[]},
  {id:'domestic-file',name:'domestic-photo.jpg',scope:'LAE_DOMESTIC',orderIds:[]},
 ];
 state.complaints = [{id:'legacy-complaint',baseId:'base-a',itemId:'sku-a',erpItemCode:'OLD-A-001',baseItemCode:'A-001'}];
 return {state,manager,reader,other};
}

test('native complaint defaults to the master and preserves explicit and historical SKU attribution', () => {
 const {state,manager,reader,other} = fixture();
 const recorded = execute(state,command({baseId:'base-a',productCode:' a-001 ',fileIds:['import-file']}),manager);
 const master = recorded.state.complaints.at(-1);
 assert.deepEqual(master, {id:recorded.result.id,scope:'LAE_IMPORT',baseId:'base-a',baseItemCode:'A-001',productName:'Native pump',
  itemId:null,erpItemCode:null,targetType:'PRODUCT',severity:'MAJOR',summary,remarks:'',
  documents:[{fileId:'import-file',name:'pump-photo.jpg'}],status:'OPEN',at:master.at,by:manager.name});
 const skuResult = execute(recorded.state,command({itemId:'sku-a'}),manager);
 const sku = skuResult.state.complaints.at(-1);
 assert.equal(sku.targetType,'SKU');
 assert.equal(sku.erpItemCode,'GJ-A-001');
 assert.equal(sku.baseId,master.baseId);
 assert.deepEqual([sku.brand,sku.brandPrefix],['Gaja','GJ']);
 assert.deepEqual(skuResult.state.complaints[0],state.complaints[0]);
 assert.deepEqual(skuResult.state.events.slice(-2).map(event=>[event.entityType,event.entityId,event.action,event.newValue.id]),[
  ['base','base-a','COMPLAINT_RECORDED',master.id],['item','sku-a','COMPLAINT_RECORDED',sku.id],
 ]);
 assert.equal(softwareReference(skuResult.state,'complaints',master.id),'FH-CMP-2');
 assert.deepEqual(scopedState(skuResult.state,reader).complaints,[state.complaints[0],master,sku]);
 assert.deepEqual(scopedState(skuResult.state,other).complaints,[]);
});

test('invalid master, SKU, forecast and evidence selections leave the complaint log and audit untouched', () => {
 const {state,manager,reader} = fixture();
 const duplicate = {...state.bases[0],id:'ambiguous-base',code:'a-001 '};
 state.bases.push(duplicate);
 state.items.push({...state.items[0],id:'sku-inactive',active:false},{...state.items[0],id:'sku-unbranded',brand:null});
 state.orders.push({id:'order-domestic',scope:'LAE_DOMESTIC'});
 state.files.push({...state.files[0],id:'cross-division-file',orderIds:['order-domestic']});
 const before = structuredClone(state);
 const checks = [
  [{baseId:'base-a',itemId:'sku-b'},/does not belong/],
  [{baseId:'base-b',productCode:'A-001'},/does not match/],
  [{productCode:'A-001'},/Multiple master products/],
  [{productCode:'A-001-copy',productName:'Forged product'},/current LAE forecast/],
  [{baseId:'base-domestic'},/outside your assigned division/],
  [{itemId:'sku-cross'},/outside your assigned division/],
  [{itemId:'sku-inactive'},/active ERP SKU/],
  [{itemId:'sku-unbranded'},/recorded brand/],
  [{baseId:'base-a',fileIds:['import-file','domestic-file']},/supporting evidence/],
  [{baseId:'base-a',fileIds:['cross-division-file']},/same division/],
  [{baseId:'base-a',fileIds:'import-file'},/valid complaint evidence/],
 ];
 for(const [payload,error] of checks) assert.throws(()=>execute(state,command(payload),manager),error);
 assert.throws(()=>execute(state,command({baseId:'base-a'}),reader),error=>error.code==='FORBIDDEN');
 assert.deepEqual(state,before);
});

test('authenticated forecast complaint uses the private catalog and saves a durable audit snapshot exactly once', async t => {
 const {state,manager,reader,other} = fixture();
 const dir = mkdtempSync(join(tmpdir(),'fh-complaint-'));
 const store = new Store(join(dir,'workspace.sqlite'),state);
 const sessions = new Map();
 for(const actor of [manager,reader,other]){
  const email=actor.id+'@example.invalid',password=randomUUID();
  store.addAccount(actor.id,email,password);
  sessions.set(actor.id,store.login(email,password));
 }
 const server = makeServer(store,{log:()=>{}});
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(async()=>{
  await new Promise(resolve=>server.close(resolve));
  store.close();
  rmSync(dir,{recursive:true,force:true});
 });
 const origin='http://127.0.0.1:'+server.address().port;
 function request(path,actor,payload,key=randomUUID()) {
  const session=sessions.get(actor.id);
  return fetch(origin+path,{method:payload?'POST':'GET',headers:{origin,cookie:'fh_session='+session.token,
   'x-csrf-token':session.csrf,'content-type':'application/json','idempotency-key':key},body:payload&&JSON.stringify(payload)});
 }
 function importForecast(expectedRevision,code,name){
  return importPlmForecast(store,'admin',{expectedRevision,source:{fileName:'Private.xlsx',sheet:'Forecast',sha256:'0'.repeat(64)},
   items:[{code,name,category:'Pumps',engine:null,grade:null,skuStatus:'',sourceRow:2}]},randomUUID());
 }
 const revision=store.revision(), key=randomUUID();
 const payload={...command({productCode:' f-901 ',productName:'Untrusted name',forecastRevision:99,
  catalog:{items:[{code:'F-901',name:'Untrusted catalog'}]}}),expectedRevision:revision};
 const send=(actor,body=payload,requestKey=key)=>request('/api/commands',actor,body,requestKey);
 const baseline=store.read();
 assert.equal((await send(manager)).status,400);
 assert.equal((await send(reader)).status,403);
 assert.equal((await send(other)).status,403);
 assert.deepEqual(store.read(),baseline);
 assert.equal(store.requestReceipt(manager.id,key),undefined);
 assert.equal(importForecast(0,'F-901','Private forecast model').revision,1);
 assert.equal((await send(manager,{...payload,payload:{...payload.payload,itemId:'sku-a'}})).status,400);
 assert.deepEqual(store.read(),baseline);
 store.db.exec(`CREATE TEMP TRIGGER fail_complaint BEFORE INSERT ON audit_events
  WHEN json_extract(NEW.payload,'$.action')='COMPLAINT_RECORDED' BEGIN SELECT RAISE(ABORT,'Test rollback'); END;`);
 assert.equal((await send(manager)).status,500);
 assert.deepEqual(store.read(),baseline);
 assert.equal(store.requestReceipt(manager.id,key),undefined);
 store.db.exec('DROP TRIGGER fail_complaint');
 const response=await send(manager);
 assert.equal(response.status,200);
 const saved=await response.json(), complaint=saved.state.complaints.at(-1);
 assert.deepEqual(complaint,{id:saved.result.id,scope:'LAE_IMPORT',baseId:null,baseItemCode:'F-901',productName:'Private forecast model',
  itemId:null,erpItemCode:null,targetType:'PRODUCT',forecastRevision:1,severity:'MAJOR',summary,remarks:'',documents:[],status:'OPEN',at:complaint.at,by:manager.name});
 const persistedAudit=store.db.prepare("SELECT payload FROM audit_events WHERE entity_type='complaint' AND entity_id=?").all(complaint.id);
 assert.equal(persistedAudit.length,1);
 assert.deepEqual(JSON.parse(persistedAudit[0].payload).newValue,complaint);
 assert.equal(importForecast(1,'F-902','Replacement forecast listing').revision,2);
 assert.equal((await send(manager,payload,randomUUID())).status,409);
 assert.equal((await send(manager,{...payload,expectedRevision:store.revision()},randomUUID())).status,400);
 const retry=await (await send(manager)).json();
 assert.deepEqual(retry.result,saved.result);
 assert.deepEqual(retry.state.complaints,baseline.complaints.concat(complaint));
 assert.equal(store.revision(),revision+1);
 const allowed=await (await request('/api/bootstrap',reader)).json();
 assert.deepEqual(allowed.state.complaints,retry.state.complaints);
 assert.equal(allowed.state.events.some(event=>event.entityId===complaint.id),true);
 const outside=await (await request('/api/bootstrap',other)).json();
 assert.deepEqual(outside.state.complaints,[]);
 assert.equal(outside.state.events.some(event=>event.entityId===complaint.id),false);
});
