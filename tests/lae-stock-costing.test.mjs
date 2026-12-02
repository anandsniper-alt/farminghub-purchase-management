import test from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {randomUUID} from 'node:crypto';
import {validateLaeStockSnapshot,queryLaeStock,assertLaeStockAccess} from '../shared/lae-stock-costing.mjs';import {LaeStockStore} from '../server/lae-stock-store.mjs';import {Store} from '../server/store.mjs';import {emptyState,makeServer} from '../server/index.mjs';
import {createLaeStockCostingUI} from '../web/lae-stock-costing.mjs';
const row=(id,quantity=10,base=100,revised=120,more={})=>({id,sourceSheet:'Synthetic',sourceRow:Number(id.replace(/\D/g,''))||1,batch:'B-'+id,masterCode:'CC1',brandCode:'GJ-CC1',itemName:'Synthetic machine',productGroup:'CUTTERS',brand:'Gaja',warehouse:'SASTHA',unit:'pcs',assignedRo:'1232',originalRo:'',priceRo:'1232',invoice:'SYN-1',quantity,usdUnit:1,originalInrUnit:base,revisedInrUnit:revised,interestInrUnit:revised===null?null:revised-base-5,rentInrUnit:5,dutyInrUnit:0,quantityOnly:false,usdApplicable:true,freeApproved:false,rentExcluded:false,...more});
const dataset=rows=>({schemaVersion:1,version:'synthetic-v1',stockDate:'2026-09-30',costDate:'2026-10-01',source:{filename:'synthetic.xlsx',sha256:'a'.repeat(64),dataSha256:'b'.repeat(64)},basis:'Synthetic closed-stock reference',controls:{rows:rows.length,net:rows.reduce((s,r)=>s+r.quantity,0),positive:rows.reduce((s,r)=>s+Math.max(0,r.quantity),0),negative:rows.reduce((s,r)=>s+Math.min(0,r.quantity),0)},rows});
const ready=rows=>validateLaeStockSnapshot(dataset(rows));const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('stock snapshot preserves invoice batches, negative adjustments, source identity and separate motor reference',()=>{
 const input=dataset([row('1',5,100,120,{batch:'CI/2026/001',motorOriginalInrUnit:60,saleSetOriginalInrUnit:160}),row('2',-2),row('3',0)]),before=structuredClone(input),saved=validateLaeStockSnapshot(input);
 assert.deepEqual(input,before);assert.equal(saved.rows[0].batch,'CI/2026/001');const result=queryLaeStock(saved.rows);assert.equal(result.summary.netQuantity,3);assert.equal(result.summary.positiveQuantity,5);assert.equal(result.summary.originalValue,500);assert.equal(result.summary.originalAverage,100);assert.equal(result.rows.length,3);
 assert.throws(()=>validateLaeStockSnapshot({...input,controls:{...input.controls,net:10}}),/control mismatch/);assert.throws(()=>ready([row('1'),row('1')]),/Unique/);assert.throws(()=>ready([row('1',2,100,130,{interestInrUnit:10})]),/reconcile/);
});
test('averages use current positive quantity and paired values, never average exchange rates or missing prices',()=>{
 const data=ready([row('1',10,100,120,{usdUnit:1}),row('2',30,200,240,{usdUnit:2}),row('3',20,50,null,{usdUnit:null,usdApplicable:false}),row('4',8,null,null),row('5',4,0,0,{interestInrUnit:0,rentInrUnit:0,quantityOnly:true})]);
 const result=queryLaeStock(data.rows,{pageSize:1}),s=result.summary;assert.equal(result.rows.length,1);assert.equal(s.netQuantity,72);near(s.originalAverage,8000/60);assert.equal(s.revisedAverage,210);assert.equal(s.originalPendingQuantity,8);assert.equal(s.revisedPendingQuantity,28);assert.equal(s.quantityOnlyQuantity,4);near(s.averageUsd,70/40);assert.equal(s.originalRate,100);assert.equal(s.revisedRate,120);near(s.changePercent,20);assert.equal(s.comparisonQuantity,40);
});
const signedFixture=()=>({
 ...dataset([
  row('1',10,100,130,{interestInrUnit:10,dutyInrUnit:5,estimateAdjustmentInrUnit:10,costBasis:'Synthetic estimate basis'}),
  row('2',5,200,230,{usdUnit:2,interestInrUnit:20,dutyInrUnit:5}),
  row('3',-2,500,530,{usdUnit:4,interestInrUnit:25,dutyInrUnit:5,estimateAdjustmentInrUnit:-5,warehouse:'SOUTH'}),
  row('4',4,null,null,{usdUnit:3}),
  row('5',6,80,100,{usdUnit:0}),
  row('6',3,50,null,{usdUnit:null,usdApplicable:false}),
  row('7',-1,null,null,{usdUnit:null}),
  row('8',2,null,null,{quantityOnly:true,usdUnit:null,baseStatus:'Motor included in machine package',recordedValue:100}),
  row('9',1,null,null,{quantityOnly:true,usdUnit:null,baseStatus:'Quantity-only component'}),
  row('10',1,75,null,{unit:'nos',usdUnit:null,usdApplicable:false})
 ]),
 valueBasis:'signed'
});
test('signed closing values and pending quantities preserve independent prices, comparable averages and estimate breakup',()=>{
 const input=signedFixture(),saved=validateLaeStockSnapshot(input);
 const result=queryLaeStock(saved.rows,{pageSize:1,unit:'pcs'},saved),s=result.summary;
 assert.equal(result.rows.length,1);
 assert.equal(s.netQuantity,28);
 assert.equal(s.originalPricedQuantity,24);
 assert.equal(s.revisedPricedQuantity,21);
 assert.equal(s.originalCoveredValue,1630);
 assert.equal(s.revisedCoveredValue,1990);
 near(s.originalAverage,2630/24);
 near(s.revisedAverage,3050/21);
 assert.equal(s.usdPricedQuantity,25);
 near(s.averageUsd,32/25);
 assert.equal(s.originalRate,100);
 assert.equal(s.revisedRate,122.5);
 assert.equal(s.originalPendingQuantity,4);
 assert.equal(s.revisedPendingQuantity,7);
 assert.equal(s.originalPendingNetQuantity,3);
 assert.equal(s.revisedPendingNetQuantity,6);
 assert.equal(s.quantityOnlyQuantity,3);
 assert.equal(s.breakup.quantity,21);
 near(s.breakup.estimateAdjustmentAverage,100/21);
 const {originalAverage,interestAverage,rentAverage,dutyAverage,estimateAdjustmentAverage,revisedAverage}=s.breakup;
 near(originalAverage+interestAverage+rentAverage+dutyAverage+estimateAdjustmentAverage,revisedAverage);
 const signed=queryLaeStock(saved.rows,{},saved,{exportAll:true});
 assert.equal(signed.summary.mixedUnits,true);
 assert.equal(signed.summary.netQuantity,undefined);
 assert.equal(signed.summary.originalCoveredValue,1705);
 assert.equal(signed.summary.revisedCoveredValue,1990);
 assert.equal(signed.rows.find(r=>r.id==='3').originalExtendedValue,-1000);
 assert.equal(signed.rows.find(r=>r.id==='3').revisedExtendedValue,-1060);
 assert.equal(signed.rows.find(r=>r.id==='5').originalRate,null);
 assert.equal(signed.rows.find(r=>r.id==='8').status,'Motor included in machine package');
 assert.equal(signed.rows.find(r=>r.id==='8').originalExtendedValue,null);
 assert.equal(signed.rows.find(r=>r.id==='9').status,'Quantity-only component');
 const pending=queryLaeStock(saved.rows,{sourceId:'7',view:'items'},saved);
 assert.equal(pending.rows[0].revisedValue,null);
 assert.equal(pending.summary.revisedPendingNetQuantity,-1);
 assert.equal(queryLaeStock(saved.rows,{warehouse:'SOUTH'},saved).summary.revisedAverage,null);
 assert.equal(queryLaeStock(saved.rows,{warehouse:'SOUTH'},saved).summary.revisedCoveredValue,-1060);
 assert.equal(queryLaeStock(saved.rows,{q:'unmatched'},saved).summary.revisedCoveredValue,null);
 assert.equal(queryLaeStock(saved.rows,{view:'items',unit:'pcs'},saved).rows[0].revisedValue,1990);
 assert.throws(()=>validateLaeStockSnapshot({...input,valueBasis:'unknown'}),/value basis/);
 assert.throws(()=>validateLaeStockSnapshot({...input,rows:[{...input.rows[0],estimateAdjustmentInrUnit:9},...input.rows.slice(1)]}),/reconcile/);
 const legacy=ready([row('1',4),row('2',-1),row('3',3,null,null,{usdUnit:3})]);
 assert.equal(Object.hasOwn(legacy,'valueBasis'),false);
 assert.equal(Object.hasOwn(legacy.rows[0],'estimateAdjustmentInrUnit'),false);
 const historic=queryLaeStock(legacy.rows,{},legacy);
 assert.equal(historic.summary.originalValue,400);
 assert.equal(historic.summary.averageUsd,1);
 assert.equal(Object.hasOwn(historic.rows[0],'originalExtendedValue'),false);
});
test('signed dashboard renders covered values, evidence, estimate adjustment and excluded motor status',async()=>{
 const stock=validateLaeStockSnapshot(signedFixture());
 const oldLocation=globalThis.location;
 const ui=createLaeStockCostingUI({
  context:()=>({user:{id:'synthetic',role:'ADMIN'},ui:{view:'current-stock-costing'}}),
  api:async path=>queryLaeStock(stock.rows,Object.fromEntries(new URLSearchParams(path.split('?')[1])),stock),
  esc:value=>String(value??''),field:()=>'',button:()=>'',head:()=>'',note:()=>'',render:()=>{}
 });
 const html=async hash=>{
  globalThis.location={hash};
  ui.page();
  await new Promise(setImmediate);
  return ui.page();
 };
 try{
  const overview=await html('#/current-stock-costing');
  assert.match(overview,/Covered landed closing value ₹ 1,705\.00/);
  assert.match(overview,/Covered revised closing value<\/span><strong>₹ 1,990\.00/);
  assert.match(overview,/6 pcs cost pending \(net\)/);
  const items=await html('#/current-stock-costing?productGroup=CUTTERS&view=items');
  assert.match(items,/Covered landed closing value<\/button>/);
  assert.match(items,/₹ 1,630\.00/);
  const detail=await html('#/current-stock-costing?itemCode=GJ-CC1&unit=pcs');
  assert.match(detail,/Estimate-basis adjustment INR/);
  assert.match(detail,/Synthetic estimate basis/);
  assert.match(detail,/Motor included in machine package/);
  assert.match(detail,/3 landed pending · 6 revised pending \(net\)/);
 }finally{
  if(oldLocation===undefined)delete globalThis.location;
  else globalThis.location=oldLocation;
 }
});
test('model and warehouse filters share totals with exports and keep product group/unit identities separate',()=>{
 const data=ready([row('1',10),row('2',2,100,120,{unit:'sets'}),row('3',5,100,120,{productGroup:'MOTORS',warehouse:'HYD'}),row('4',3,100,120,{masterCode:'CC2',brandCode:'KD-CC2'})]);
 const mixed=queryLaeStock(data.rows,{view:'models'});assert.equal(mixed.rows.length,4);assert.equal(mixed.summary.mixedUnits,true);assert.equal(mixed.summary.originalAverage,undefined);
 const selected=queryLaeStock(data.rows,{masterCode:'CC1',productGroup:'CUTTERS',unit:'pcs',warehouse:'SASTHA'});assert.equal(selected.summary.netQuantity,10);assert.equal(selected.coverage.selectedSourceRows,1);assert.equal(selected.warehouses.length,1);
 const all=queryLaeStock(data.rows,{pageSize:1,page:3},{},{exportAll:true});assert.equal(all.rows.length,4);assert.equal(all.pagination.total,4);assert.throws(()=>queryLaeStock(data.rows,{sort:'bad'}),/Invalid stock sort/);
});
test('approved rent exclusion remains distinct and source scope cannot be fabricated',()=>{
 const r=row('1',1,100,110,{rentInrUnit:0,interestInrUnit:10,rentExcluded:true});const d=ready([r]);assert.equal(queryLaeStock(d.rows).summary.rentExcludedQuantity,1);assert.match(queryLaeStock(d.rows).rows[0].status,/rent excluded/);
 assert.throws(()=>ready([{...r,rentInrUnit:5,revisedInrUnit:115}]),/excluded rent/);assert.throws(()=>ready([{...r,sourceRow:0}]),/Unique/);assert.throws(()=>assertLaeStockAccess({role:'VENDOR',scopes:[]}),/required/);assert.throws(()=>assertLaeStockAccess({role:'BUYER',scopes:['LAE_IMPORT']},true),/administrator/);
});
test('import batches count distinct assigned ROs across all selected positive stock and preserve pending ownership',()=>{
 const data=ready([row('1',10),row('2',20,100,120,{warehouse:'HYD'}),row('3',4,100,120,{unit:'nos'}),row('4',5,100,120,{assignedRo:'1232-A'}),row('5',8,100,120,{assignedRo:'1232; 1232-A',priceRo:'5555'}),row('6',7,100,120,{assignedRo:'',originalRo:'7777',priceRo:'6666'}),row('7',-2,100,120,{assignedRo:'9999'}),row('8',0,100,120,{assignedRo:'8888'})]);
 const before=structuredClone(data),report=queryLaeStock(data.rows,{view:'models',pageSize:1}),s=report.summary;
 assert.equal(s.importBatchCount,2);assert.deepEqual(s.importRos,['1232','1232-A']);assert.equal(s.roPendingQuantity,15);assert.equal(s.roPendingRows,2);
 assert.equal(s.byUnit.find(x=>x.unit==='pcs').importBatchCount,2);assert.equal(s.byUnit.find(x=>x.unit==='nos').importBatchCount,1);assert.equal(report.importBatches.find(x=>x.ro==='1232'&&x.unit==='pcs').netQuantity,30);
 assert.equal(report.importBatches.some(x=>x.ro==='9999'||x.ro==='8888'),false);assert.equal(report.importBatches.find(x=>!x.ro).netQuantity,15);
 const batches=queryLaeStock(data.rows,{},null,{exportAll:true});assert.equal(batches.rows.find(x=>x.id==='5').purchaseRo,'');assert.equal(batches.rows.find(x=>x.id==='6').purchaseRo,'');assert.equal(batches.rows.find(x=>x.id==='4').purchaseRo,'1232-A');
 assert.equal(queryLaeStock(data.rows,{warehouse:'HYD'}).summary.importBatchCount,1);assert.equal(queryLaeStock(data.rows,{ro:'6666'}).summary.importBatchCount,0);
 assert.equal(queryLaeStock(data.rows,{q:'no match'}).summary.importBatchCount,0);assert.deepEqual(data,before);
});
test('stock import is atomic, idempotent, revision-guarded, immutable and does not change purchase workspace',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lae-stock-test-')),state=emptyState(),store=new Store(join(dir,'synthetic.sqlite'),state),module=new LaeStockStore(store);try{
  const before=store.read(),payload={snapshot:dataset([row('1'),row('2')]),expectedRevision:0,reason:'Synthetic import'},key=randomUUID();const first=module.import('admin',payload,key);assert.equal(first.rows,2);assert.deepEqual(module.import('admin',payload,key),first);assert.equal(module.read('admin').snapshot.revision,1);assert.deepEqual(store.read(),before);
  assert.throws(()=>module.import('admin',payload,randomUUID()),/changed/);assert.throws(()=>store.db.exec('DELETE FROM lae_stock_rows'),/immutable/);
  const invalid={...payload,expectedRevision:1,snapshot:dataset([row('1'),row('1')])};assert.throws(()=>module.import('admin',invalid,randomUUID()),/Unique/);assert.equal(module.read('admin').coverage.sourceRows,2);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
test('protected API enforces scoped reads, administrator import, CSRF and full filtered exports',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'lae-stock-api-')),state=emptyState();state.users.push({id:'reader',name:'Reader',role:'VIEWER',scopes:['LAE_IMPORT']},{id:'other',name:'Other',role:'VIEWER',scopes:['LAE_DOMESTIC']});const store=new Store(join(dir,'synthetic.sqlite'),state),server=makeServer(store,{log:()=>{}});for(const id of ['admin','reader','other'])store.addAccount(id,id+'@example.test','Synthetic-only-password');await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 try{const login=async id=>{const r=await fetch(base+'/api/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({email:id+'@example.test',password:'Synthetic-only-password'})}),cookie=r.headers.get('set-cookie').split(';')[0],b=await(await fetch(base+'/api/bootstrap',{headers:{Cookie:cookie}})).json();return {Origin:base,Cookie:cookie,'X-CSRF-Token':b.csrf,'Content-Type':'application/json','Idempotency-Key':randomUUID()};};const admin=await login('admin'),reader=await login('reader'),other=await login('other');
  assert.equal((await fetch(base+'/api/lae-stock-costing')).status,401);assert.equal((await fetch(base+'/api/lae-stock-costing',{headers:other})).status,403);
  const payload=JSON.stringify({snapshot:dataset([row('1'),row('2',20)]),expectedRevision:0,reason:'Synthetic test'});assert.equal((await fetch(base+'/api/lae-stock-costing/import',{method:'POST',headers:reader,body:payload})).status,403);assert.equal((await fetch(base+'/api/lae-stock-costing/import',{method:'POST',headers:{...admin,'X-CSRF-Token':'invalid'},body:payload})).status,403);assert.equal((await fetch(base+'/api/lae-stock-costing/import',{method:'POST',headers:admin,body:payload})).status,200);
  assert.equal((await fetch(base+'/api/lae-stock-aging')).status,401);assert.equal((await fetch(base+'/api/lae-stock-aging',{headers:other})).status,403);const aging=await(await fetch(base+'/api/lae-stock-aging',{headers:reader})).json();assert.equal(aging.snapshot,null);assert.deepEqual(aging.summary,[]);assert.equal((await fetch(base+'/api/lae-stock-aging?basis=invalid',{headers:reader})).status,400);
  const r=await fetch(base+'/api/lae-stock-costing?pageSize=1',{headers:reader}),result=await r.json();assert.equal(r.status,200);assert.equal(result.rows.length,1);assert.equal(result.summary.netQuantity,30);assert.match(r.headers.get('cache-control'),/no-store/);
  for(const view of ['categories','items']){const dashboard=await fetch(base+'/api/lae-stock-costing?view='+view,{headers:reader}),data=await dashboard.json();assert.equal(dashboard.status,200);assert.equal(data.summary.netQuantity,30);assert.equal(data.rows.length,1);assert.equal(data.rows[0].netQuantity,30);assert.equal((await fetch(base+'/api/lae-stock-costing?view='+view,{headers:other})).status,403);}
  for(const view of ['batches','categories','items'])for(const ext of ['xlsx','pdf']){assert.equal((await fetch(base+'/api/lae-stock-costing/export.'+ext,{headers:other})).status,403);const download=await fetch(base+'/api/lae-stock-costing/export.'+ext+'?pageSize=1&view='+view,{headers:reader});assert.equal(download.status,200);assert.equal(Buffer.from(await download.arrayBuffer()).subarray(0,ext==='xlsx'?2:5).toString(),ext==='xlsx'?'PK':'%PDF-');}
  const closingPayload={snapshot:signedFixture(),expectedRevision:1,reason:'Synthetic signed closing test'};
  const imported=await fetch(base+'/api/lae-stock-costing/import',{method:'POST',headers:{...admin,'Idempotency-Key':randomUUID()},body:JSON.stringify(closingPayload)});
  assert.equal(imported.status,200);
  const closing=await(await fetch(base+'/api/lae-stock-costing?view=items',{headers:reader})).json();
  assert.equal(closing.snapshot.valueBasis,'signed');
  assert.equal(closing.summary.originalCoveredValue,1705);
  assert.equal(closing.summary.revisedCoveredValue,1990);
  for(const view of ['batches','items'])for(const ext of ['xlsx','pdf']){
   const download=await fetch(base+'/api/lae-stock-costing/export.'+ext+'?pageSize=1&view='+view,{headers:reader});
   assert.equal(download.status,200);
   assert.equal(Buffer.from(await download.arrayBuffer()).subarray(0,ext==='xlsx'?2:5).toString(),ext==='xlsx'?'PK':'%PDF-');
  }
 }finally{await new Promise(resolve=>server.close(resolve));store.close();rmSync(dir,{recursive:true,force:true});}
});
