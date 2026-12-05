/** Three complete UI workflows against an isolated native server. No .env/live data. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {ARRIVAL_COST_FIELDS,arrivalCostingStatus} from '../shared/arrival-costing.mjs';
import {Store} from '../server/store.mjs';
import {makeServer} from '../server/index.mjs';
import {createCleanSeed} from '../shared/clean-seed.mjs';
import {execute,managerWorkflowStages,orderStatus,financials,initialPaymentStatus,productionLeadTimeConfirmed,shipmentTotals} from '../shared/domain.mjs';

const managerRelaxed=process.argv.includes('--manager-relaxed');
const managerOnly=managerRelaxed||process.argv.includes('--manager-only');
const throughProduction=process.argv.includes('--through-production');
const secondManager=process.argv.includes('--second-manager'),managerId=secondManager?'u-second-manager':'u-manager';
const out=resolve(process.env.FH_TEST_OUTPUT_ROOT||'test-output',managerRelaxed?'manager-relaxed-workflows':managerOnly?'manager-only-workflows':'three-workflows',new Date().toISOString().replace(/[:.]/g,'-'));mkdirSync(out,{recursive:true});
let seed=createCleanSeed();
if(secondManager){assert.ok(managerRelaxed,'Second account requires configured Manager workflow');seed.users.push({...seed.users.find(u=>u.id==='u-manager'),id:managerId,name:'Second isolated Manager'});}
// Explicit test precondition: Admin has configured Manager approval coverage; workflow accounts remain Manager-only.
if(managerRelaxed){const stages=managerWorkflowStages(seed);seed=execute(seed,{type:'SAVE_APPROVAL_CONTROLS',payload:{stages,remarks:'Isolated configured Manager workflow test',confirm:true}},seed.users.find(u=>u.role==='ADMIN')).state;}
// Test fixture masters only; workflow writes use UI. Manager-only adds an explicit denied API probe.
if(!seed.vendors.some(v=>v.kind==='LOGISTICS'&&v.status==='ACTIVE'))seed.vendors.push({id:'test-forwarder',code:'TEST-LOGISTICS',name:'Isolated Test Forwarder',kind:'LOGISTICS',status:'ACTIVE',scopes:['LAE_IMPORT'],country:'China'});
const store=new Store(join(out,'test.sqlite'),seed),password='Isolated-workflow-test-1234';
for(const u of seed.users.filter(u=>!managerOnly||u.id===managerId))store.addAccount(u.id,u.id+'@example.test',password);
const report={started:new Date().toISOString(),environment:'Isolated local native server; clean seed and synthetic users',workflows:[],errors:[],networkFailures:[],out};
const server=makeServer(store);let browser,context,page,current;
const delegated=false;assert.ok(!process.argv.includes('--delegated'),'Temporary executive delegation was removed; use --executive for manager/product handoffs.');
const executiveOnly=delegated||process.argv.includes('--executive');
assert.ok(!(managerOnly&&executiveOnly),'Select either --manager-only or --executive.');
const scenarios=executiveOnly?[{id:delegated?'WF-DELEGATED':'WF-EXEC',title:delegated?'Purchase Executive completes all operational and approval steps':'Assigned Purchase Executive workflow under current approval policy',currency:'USD',terms:'10-20-70-bl120',quantity:15,unitPrice:100,multiple:true,shipments:[15],operator:'exec'}]:[
 {id:'WF-A',title:'Standard USD purchase, one shipment, advance and BL balance',currency:'USD',priceListCurrency:'CNY',terms:'30-70',quantity:10,unitPrice:100,multiple:false,shipments:[10]},
 {id:'WF-B',title:'CNY purchase, multiple attachments, advance/shipment/BL payments',currency:'CNY',terms:'10-20-70-bl120',quantity:20,unitPrice:100,multiple:true,shipments:[20]},
 {id:'WF-C',title:'USD credit purchase, two partial shipments and separate settlement',currency:'USD',terms:'credit60',quantity:12,unitPrice:100,multiple:true,shipments:[5,7]}
];
function check(label,condition=true){assert.ok(condition,label);current.checks.push(label);console.log('PASS '+current.id+': '+label);}
async function confirmReview(){const dialog=page.getByRole('dialog');await dialog.locator('[name=reviewConfirmed]').check();const decision=dialog.locator('[name=decision]');if(await decision.count())await decision.selectOption('APPROVE');await submit();}
async function action(name){const button=page.getByRole('button',{name,exact:true}).first(),kind=await button.getAttribute('data-action');await button.click();if(['submit-po','approve-po','verify-pi','approve-pi','approve-artwork','authorize-payment'].includes(kind))await confirmReview();}
async function fill(name,value){const input=page.locator('#dialog-form [name="'+name+'"]');await input.evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});await input.fill(String(value));}
async function select(name,value){const input=page.locator('#dialog-form [name="'+name+'"]');await input.evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});await input.selectOption(value);}
async function submit(){await page.locator('#dialog-form button[type=submit]').click();await page.getByRole('dialog').waitFor({state:'hidden',timeout:20000});}
async function files(label){const count=current.multiple?2:1;await page.locator('#dialog-form input[type=file]').setInputFiles(Array.from({length:count},(_,i)=>({name:current.id+'-'+label+'-'+(i+1)+'.txt',mimeType:'text/plain',buffer:Buffer.from('ISOLATED TEST EVIDENCE ONLY: '+current.id+' '+label+' '+(i+1))})));}
async function login(role){if(managerOnly)assert.equal(role,'manager','Manager-only run cannot switch accounts');const signOut=page.getByRole('button',{name:'Sign out',exact:true});if(await signOut.count())await action('Sign out');await page.getByLabel(/^Email/).fill((role==='manager'?managerId:'u-'+role)+'@example.test');await page.getByLabel(/^Password/).fill(password);await action('Sign in');await signOut.waitFor();current.roles.add(role);current.activeRole=role;}
async function screenshot(label){await page.screenshot({path:join(out,current.id+'-'+label+'.png'),fullPage:true});}
async function overview(){
 if(!page.url().endsWith('/order/'+current.orderId))await page.goto(origin+'/#/order/'+current.orderId);
 await page.locator('.tab[data-action=tab][data-value=overview]').click();
}
async function paymentRecord(){
 if(!page.url().endsWith('order='+current.orderId))await page.goto(origin+'/#/payments?order='+current.orderId);
 await page.getByRole('heading',{name:/^Payment record/}).waitFor();
}
async function response(button,label){await action(button);await files(label);await fill('remarks','Isolated test: '+label);await submit();}
function order(){return store.read().orders.find(o=>o.id===current.orderId);}
async function settleOutstanding(){
 await paymentRecord();
 // Select only allocated milestones; settle BL balances after final BL is recorded.
 const {paymentSchedule}=await import('../shared/domain.mjs');
 const payable=(s,o)=>paymentSchedule(s,o).filter(m=>m.reported<m.amount&&(m.trigger==='PI'||m.shipmentId)&&(m.trigger!=='BL'||o.shipments.find(x=>x.id===m.shipmentId)?.blDate));
 const needsAuthorization=payable(store.read(),order()).filter(m=>!m.authorized);
 if(current.operator==='exec'&&needsAuthorization.length&&!false){check('Executive cannot authorize payment milestones',await page.locator('[data-action=authorize-payment]').count()===0);await login('manager');await paymentRecord();}
 for(const m of needsAuthorization){await page.locator('[data-action=authorize-payment][data-term="'+m.index+'"][data-shipment="'+(m.shipmentId||'')+'"]').click();await confirmReview();}
 if(current.operator==='exec'&&current.activeRole!=='exec'){await login('exec');await paymentRecord();}
 for(let safety=0;safety<10;safety++){
  const s=store.read(),o=s.orders.find(o=>o.id===order().id),due=payable(s,o).find(m=>m.authorized);
  if(!due)break;
  await action('Record bank payment');
  await select('currency',current.currency);
  const options=await page.locator('[name="aterm-0"] option').allTextContents();
  const matching=await page.locator('[name="aterm-0"] option').evaluateAll(os=>os.map(o=>({value:o.value,label:o.textContent})));
  const option=matching.find(x=>x.value===due.key);assert.ok(option,'Authorized milestone has a UI option: '+due.key+' / '+options.join(', '));
  await select('aterm-0',option.value);
  const amount=((due.amount-due.reported)/100).toFixed(2);await fill('amount',amount);await fill('aamount-0',amount);await fill('arate-0','1');await fill('inrRate',current.currency==='CNY'?'12':'85');await fill('reference',current.id+'-PAY-'+(++current.paymentSerial));await files('payment-'+current.paymentSerial);await fill('remarks','Isolated test milestone remittance.');await submit();
  check('Bank remittance '+current.paymentSerial+' saved for '+due.name);
 }
 await overview();
}
async function recordManagerBoundary(){
 const before=store.read(),o=order();
 check('Purchase Manager can submit artwork but cannot see Approve artwork',!!o.artwork.pending&&await page.getByRole('button',{name:'Approve artwork',exact:true}).count()===0);
 const denial=await page.evaluate(async orderId=>{const b=await fetch('/api/bootstrap').then(r=>r.json());const r=await fetch('/api/commands',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':b.csrf},body:JSON.stringify({type:'APPROVE_ARTWORK',payload:{orderId},expectedRevision:b.state.revision})});return {status:r.status,body:await r.json(),role:b.user.role};},o.id);
 check('Authenticated MANAGER artwork approval is rejected by server',denial.role==='MANAGER'&&denial.status===403&&/Product Manager/i.test(denial.body.error));
 check('Denied approval leaves the complete workspace unchanged',JSON.stringify(store.read())===JSON.stringify(before));
 check('Bulk production remains blocked without approved artwork',!order().productionStartedAt&&!order().artwork.current);
 const state=store.read(),events=state.events.filter(e=>e.entityId===o.id);
 check('Every order workflow audit event belongs to Purchase Manager',events.length>0&&events.every(e=>e.actorId===managerId));
 check('Only Purchase Manager account used',current.roles.size===1&&current.roles.has('manager'));
 current.blocker={command:'APPROVE_ARTWORK',httpStatus:denial.status,message:denial.body.error,requiredRole:'PRODUCT_MANAGER or ADMIN',unreached:['Supplier artwork acknowledgement','Sample/bulk production/QC','Shipment booking through port arrival','Final financial settlement']};
 current.summary={orderNumber:o.number,status:orderStatus(o),piStatus:o.pi.status,pendingArtwork:!!o.artwork.pending,productionStarted:!!o.productionStartedAt};
 current.status='BLOCKED_BY_ROLE';current.roles=[...current.roles];await screenshot('manager-artwork-blocked');
 console.log('BLOCKED '+current.id+': '+denial.body.error);
 writeFileSync(join(out,'report.json'),JSON.stringify(report,(_,v)=>v instanceof Set?[...v]:v,2));
}
async function workflow(config){
 current={...config,checks:[],roles:new Set(),paymentSerial:0,status:'RUNNING'};report.workflows.push(current);console.log('START '+current.id+' '+current.title);
 await page.goto(origin+'/#/orders');await login(managerOnly?'manager':'exec');
 check('LAE order stages offer Awaiting PI without an acknowledgement filter',await page.locator('#status-filter option[value=AWAITING_PI]').count()===1&&await page.locator('#status-filter option[value=AWAITING_ACK]').count()===0);
 await action('Create purchase order');
 await select('vendorId','vendor-v30');await select('buyerId','u-exec');await select('priceListCurrency',config.priceListCurrency||config.currency);await select('currency',config.currency);if(config.priceListCurrency&&config.priceListCurrency!==config.currency){await fill('priceListFxRate','7.2');await fill('priceListFxDate',new Date().toISOString().slice(0,10));}await select('base-0','base-bs20');await select('brand-0',seed.items.find(i=>i.baseId==='base-bs20'&&i.brandPrefix==='GJ').id);await fill('qty-0',config.quantity);await fill('baseprice-0',config.unitPrice);await select('terms',config.terms);check('Planning TAT is calculated and positive', Number(await page.locator('[name=planningTat]').inputValue())>0);check('PO number is automatic and read-only',await page.locator('[name=poNumberDisplay]').getAttribute('readonly')!==null&&await page.locator('[name=number]').count()===0);
 if(await page.locator('[name=productionOverrideReason]').count())await fill('productionOverrideReason','Isolated test product commitment.');
 await fill('notes','ISOLATED BROWSER TEST. No real purchase or payment.');await submit();current.orderId=page.url().split('/order/')[1];check('PO number matches permanent reference',order().number===store.read().recordReferences.entries[JSON.stringify(['orders','','',current.orderId])].reference);check('Draft created from Base Item and brand quantity',order().lines.length===1);
 await action('Submit for approval');check(managerOnly?'Purchase Manager can approve submitted PO':'Executive PO approval visibility follows the current policy',!!await page.getByRole('button',{name:'Approve & issue',exact:true}).count()===managerOnly);
 if(!delegated)await login('manager');await action('Approve & issue');check('Authorized actor issued immutable PO revision',order().revisions.length===1);check('Missing approved PLM remains an explicit warning',await page.getByText('PLM specification not available',{exact:false}).count()>0);
 if(current.operator==='exec')await login('exec');
 check('Issued PO waits directly for PI',orderStatus(order(),store.read())==='AWAITING_PI'&&await page.locator('.po-cycle-rail [data-stage=PI_RECEIVED][aria-current=step]').count()===1);
 check('Overview has no PO acknowledgement milestone or action',await page.locator('[data-stage=CONFIRM],[data-action=supplier]').count()===0);
 await page.locator('.tab[data-value=processes]').click();
 check('Processes list omits PO acknowledgement and retains PI received',await page.locator('[data-stage=CONFIRM]').count()===0&&await page.getByRole('button',{name:'PI received',exact:true}).count()===1);
 await overview();
 if(config.id==='WF-B'){
  await page.locator('.po-cycle-rail [data-stage=PI_RECEIVED]').click();
  await page.getByRole('dialog').getByRole('button',{name:'Open Import Payments',exact:true}).click();
  await page.getByRole('heading',{name:/^Payment record/}).waitFor();
 }else{
  await page.getByRole('link',{name:'Open Import Payments',exact:true}).click();
  await page.getByRole('heading',{name:/^Payment record/}).waitFor();
 }
 await action('Upload PI');
 await fill('number',current.id+'-PI');await files('pi');await page.locator('[name=termsConfirmed]').check();await submit();
 check('PI retains all uploaded files without PO acknowledgement',!order().confirmation&&order().pi.fileIds.length===(config.multiple?2:1));
 await action('Verify PI');
 if(current.operator==='exec'&&!false){check('Executive verifies PI but cannot give final approval',order().pi.verifiedBy==='Purchase Executive'&&await page.getByRole('button',{name:'Approve PI',exact:true}).count()===0);await login('manager');}
 await action('Approve PI');check('PI received, verified and approved',order().pi.status==='APPROVED');
 if(current.operator==='exec')await login('exec');
 await overview();
 await page.locator('.tab[data-action=tab][data-value=items]').click();
 await response('Submit artwork','artwork');
 if(!managerOnly||managerRelaxed){
  if(current.operator==='exec'&&!false)check('Executive submits artwork but cannot approve it',await page.getByRole('button',{name:'Approve artwork',exact:true}).count()===0);
  if(!delegated&&!managerRelaxed)await login('product');
  await page.locator('.tab[data-action=tab][data-value=items]').click();
  await action('Approve artwork');
  if(!managerRelaxed)await login(current.operator||'manager');
 }
 const advanceStatus=initialPaymentStatus(store.read(),order());
 if(advanceStatus.required)check('Supplier artwork confirmation is unavailable before the initial payment',await page.locator('[data-action=artwork-confirm]').count()===0);
 await overview();
 if(advanceStatus.required){
  await paymentRecord();
  await action('Complete payment');await select('currency',config.currency);const advance=config.terms==='30-70'?0.3:0.1;await fill('amount',(config.quantity*config.unitPrice*advance).toFixed(2));await fill('invoiceRate','1');await fill('inrRate',config.currency==='CNY'?'12':'85');await fill('reference',current.id+'-ADV');await files('advance');await fill('remarks','Isolated test initial remittance.');await submit();
  check('Initial payment is recorded before supplier artwork, specifications and lead time',initialPaymentStatus(store.read(),order()).complete&&!order().artwork.supplierConfirmed&&!order().technicalConfirmation&&!productionLeadTimeConfirmed(order()));
 }else{
  check('Credit terms require no initial bank remittance',!store.read().payments.some(p=>p.allocations.some(a=>a.orderId===order().id)));
 }
 await overview();
 if(managerOnly&&!managerRelaxed){await page.locator('.tab[data-action=tab][data-value=items]').click();await recordManagerBoundary();return;}
 await response('Supplier artwork confirmation','artwork-response');
 check('Supplier artwork acknowledgement is retained before technical confirmation',!!order().artwork.supplierConfirmed&&!order().technicalConfirmation);
 await response('Technical specification confirmation','technical-response');
 check('Technical confirmation is recorded before production lead time',order().technicalConfirmation?.revision===order().revision&&!productionLeadTimeConfirmed(order())&&!order().productionWindowStartedAt);
 await action('Confirm production lead time');await page.locator('[name=confirmed]').check();await submit();
 check('The production window starts after lead-time confirmation',productionLeadTimeConfirmed(order())&&!!order().productionWindowStartedAt);await screenshot('commercial');
 await response('Record sample completion','sample');await action('Approve pre-production sample');await select('result','APPROVED');await fill('remarks','Isolated sample approved.');await submit();
 await action('Start bulk production');await fill('remarks','Isolated bulk production start.');await submit();await response('Record bulk QC','bulk-qc');await action('Complete production');await fill('remarks','Isolated production completed after QC.');await submit();check('Sample approval, bulk QC PASS and production completed',order().bulkQc.result==='PASS'&&!!order().productionCompletedAt);
 if(throughProduction){
  const completed=order();
  await screenshot('production-complete');
  current.summary={orderNumber:completed.number,status:orderStatus(completed,store.read()),piStatus:completed.pi.status,productionCompletedAt:completed.productionCompletedAt};
  current.status='PASS';current.roles=[...current.roles];
  return;
 }
 for(const [index,quantity] of config.shipments.entries()){
  const seq=index+1;await overview();await action('Plan shipment');await fill('number',current.id+'-SHIP-'+seq);await fill('shipqty-0',quantity);await submit();
  // Use shipment cards so the second shipment does not accidentally target the first one.
  await page.locator('[data-action=tab][data-value=shipments]').click();
  let sh=order().shipments.at(-1);const clickShip=async a=>{await page.locator('[data-action="'+a+'"][data-shipment="'+sh.id+'"]').first().click();};
  await clickShip('container-book');await page.locator('[name=forwarderId]').selectOption({index:1});await fill('forwarderRef',current.id+'-REF-'+seq);await fill('freightUsd','3800');await page.locator('[name=rateRouteKey]').selectOption({index:1});await fill('remarks','Isolated container booking.');await submit();
  await clickShip('container-release');await fill('container',current.id.replace('-','')+'C'+seq+'1234567');await fill('remarks','Isolated empty-container release.');await submit();
  await clickShip('tracking-milestone');await select('milestone','INLAND_ORIGIN');await select('status','COMPLETED');await fill('actualDate',new Date().toISOString().slice(0,10));await fill('location','Test inland origin');await fill('remarks','Isolated inland departure.');await submit();
  for(const type of ['COMMERCIAL_INVOICE','PACKING_LIST']){await clickShip('document');await select('type',type);await select('shipmentId',sh.id);if(type==='COMMERCIAL_INVOICE'){await page.locator('[name=invoiceNumber]').fill(current.id+'-CI-'+seq);await page.locator('[name=invoiceDate]').fill('2026-09-11');}await files(type.toLowerCase()+'-'+seq);await submit();}
  // Shipment-triggered obligations must be reported before vessel loading.
  await settleOutstanding();await page.locator('[data-action=tab][data-value=shipments]').click();
  await clickShip('dispatch');await fill('vessel','ISOLATED TEST VESSEL');await fill('voyage',current.id+'-'+seq);await fill('remarks','Isolated vessel loading.');await submit();
  await clickShip('bl');await fill('number',current.id+'-BL-'+seq);await files('final-bl-'+seq);await fill('remarks','Isolated final BL verified.');await submit();
  await clickShip('insurance');await fill('masterPolicy','TEST-MASTER-POLICY');await fill('declarationNumber',current.id+'-INS-'+seq);await fill('insuredValue',quantity*config.unitPrice);await files('insurance-'+seq);await fill('remarks','Isolated shipment insurance record.');await submit();
  await clickShip('arrival');await fill('remarks','Isolated Chennai port arrival.');await submit();
  check('Shipment '+seq+' completed booking → release → tracking → CI/PL → vessel → BL → insurance → arrival',!!order().shipments.find(s=>s.id===sh.id).actualArrival);
  if(index<config.shipments.length-1)check('Partial arrival leaves the order open',orderStatus(order())!=='PORT_ARRIVED');
  await settleOutstanding();
 }
 // Record actual supplier realization separately from reported bank remittances.
 await paymentRecord();
 const payments=store.read().payments.filter(p=>p.allocations.some(a=>a.orderId===order().id));
 for(const p of payments)for(const a of p.allocations){await page.locator('[data-action=receipt][data-payment="'+p.id+'"][data-allocation="'+a.id+'"]').click();await fill('realizedAmount',(a.expectedMinor/100).toFixed(2));await fill('supplierRate','1');await files('realization-'+p.reference);await fill('remarks','Isolated supplier receipt acknowledgement.');await submit();}
 if(managerRelaxed){
  await overview();
  await page.locator('.tab[data-action=tab][data-value=costing]').click();
  for(const [i,sh] of order().shipments.entries()){
   await page.locator('[data-action=arrival-cost-edit][data-shipment="'+sh.id+'"]').click();
   await fill('boeNumber',current.id+'-BOE-'+(i+1));await fill('boeDate',new Date().toISOString().slice(0,10));
   if(config.currency!=='USD'){await fill('currencyPerUsd','7.2');await fill('fxDate','2026-09-11');await fill('fxSource','Synthetic supplier conversion agreement');}
   for(const k of ['bcd','sws','gst'])await fill('boe-'+k,k==='gst'?'500':'100');
   for(const [k] of ARRIVAL_COST_FIELDS)await fill('cost-'+k,k==='supplierPayment'?'10000':'100');
   await fill('gst','500');await fill('allocationNote','Synthetic invoice-specific actual expenses, no repeated shared charges.');
   const proof=label=>({name:label+'.txt',mimeType:'text/plain',buffer:Buffer.from('ISOLATED COST EVIDENCE')});
   await page.locator('[name=boeFiles]').setInputFiles(proof('boe'));await page.locator('[name=supportFiles]').setInputFiles(proof('actual-payment-expenses'));await submit();
   const costing=order().arrivalCostings.at(-1);await page.locator('[data-action=arrival-cost-finalize][data-costing="'+costing.id+'"]').click();await page.locator('[name=confirmActuals]').check();await submit();
   check('Shipment '+(i+1)+' invoice actual cost finalized with retained BOE',order().arrivalCostings.at(-1).status==='FINAL');
  }
  check('Every invoice and shipment quantity has final costing',arrivalCostingStatus(order()).complete);
 }
 const final=order(),state=store.read(),finance=financials(state,final);check('All quantities arrived at India port',orderStatus(final)==='PORT_ARRIVED'&&shipmentTotals(final).arrived===config.quantity);check('Supplier realizations settle original-order balance',finance.balance===0&&finance.pending===0);
 check('Every recorded evidence file has a retained body',final.documents.every(d=>store.fileBytes(d.fileId)?.length>0));if(delegated){check('Only Purchase Executive performed the complete workflow',current.roles.size===1&&current.roles.has('exec'));for(const type of ['APPROVE_ORDER','APPROVE_PI','APPROVE_ARTWORK','AUTHORIZE_PAYMENT'])check('Executive delegation audited for '+type,state.events.some(e=>e.entityId===final.id&&e.actorId==='u-exec'&&e.approvalPolicy?.command===type));}else if(managerRelaxed){check('Only Purchase Manager performed all workflow actions',current.roles.size===1&&current.roles.has('manager'));check('All order audit events identify Purchase Manager',state.events.filter(e=>e.entityId===final.id).every(e=>e.actorId===managerId));}else check('All three operational roles participated',['exec','manager','product'].every(r=>current.roles.has(r)));
 if(current.operator==='exec'){
  const actions=['PI_RECORDED','PI_VERIFIED','TECHNICAL_SPEC_CONFIRMED','ARTWORK_SUBMITTED','ARTWORK_SUPPLIER_CONFIRMED','INITIAL_PAYMENT_COMPLETED','PREPRODUCTION_SAMPLE_COMPLETED','PRODUCTION_STARTED','BULK_QC_RECORDED','PAYMENT_REPORTED','LOADED_ON_VESSEL','BL_RECORDED','SHIPMENT_INSURED','PORT_ARRIVAL','SUPPLIER_RECEIPT'];
  for(const action of actions)check('Audit confirms Executive performed '+action,state.events.some(e=>e.entityId===final.id&&e.action===action&&e.actorId==='u-exec'));
  check('Every uploaded document is attributed to Purchase Executive',final.documents.every(d=>d.uploadedBy==='Purchase Executive'));
 }
 await overview();await screenshot('complete');current.summary={orderNumber:final.number,status:orderStatus(final),quantity:config.quantity,shipments:final.shipments.length,payments:payments.length,documents:final.documents.length,balanceMinor:finance.balance,financialStatus:finance.status};current.status='PASS';current.roles=[...current.roles];
 writeFileSync(join(out,'report.json'),JSON.stringify(report,(_,v)=>v instanceof Set?[...v]:v,2));
}
let origin;
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
 const {chromium}=await import(process.env.FH_PLAYWRIGHT_MODULE||pathToFileURL(resolve('test-output/ui-tools/node_modules/playwright/index.mjs')).href);
 browser=await chromium.launch({headless:process.env.FH_HEADED!=='1',executablePath:process.env.CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 context=await browser.newContext({viewport:{width:1500,height:1100}});await context.tracing.start({screenshots:true,snapshots:true});page=await context.newPage();page.setDefaultTimeout(12000);
 page.on('pageerror',e=>report.errors.push(e.message));page.on('response',r=>{if(r.url().includes('/api/')&&r.status()>=400)report.networkFailures.push({status:r.status(),path:new URL(r.url()).pathname});});
 for(const s of scenarios)await workflow(s);
 assert.deepEqual(report.errors,[]);if(managerOnly&&!managerRelaxed){const denied=report.networkFailures.filter(x=>x.status===403&&x.path==='/api/commands');const loginPrompts=report.networkFailures.filter(x=>x.status===401&&x.path==='/api/bootstrap');assert.equal(denied.length,scenarios.length);assert.equal(loginPrompts.length,1,'Initial unauthenticated bootstrap shows login');assert.equal(report.networkFailures.length,denied.length+loginPrompts.length,'No unexpected API failures');}if(managerRelaxed)assert.ok(report.networkFailures.every(x=>x.status===401&&x.path==='/api/bootstrap'),'No unexpected API failures');report.status=managerOnly&&!managerRelaxed?'BLOCKED_BY_ROLE':'PASS';report.verificationStatus='PASS';console.log(JSON.stringify({status:report.status,workflows:report.workflows.map(w=>w.summary),out},null,2));
}catch(e){report.status='FAIL';report.failure=String(e.stack||e);if(current){current.status='FAIL';current.failure=e.message;}console.error(report.failure);if(page){await page.screenshot({path:join(out,'failure.png'),fullPage:true}).catch(()=>{});writeFileSync(join(out,'failure-page.txt'),await page.locator('body').innerText().catch(()=>''));}process.exitCode=1;
}finally{report.finished=new Date().toISOString();writeFileSync(join(out,'report.json'),JSON.stringify(report,(_,v)=>v instanceof Set?[...v]:v,2));await context?.tracing.stop({path:join(out,'trace.zip')}).catch(()=>{});await browser?.close();await new Promise(r=>server.close(r));store.close();console.log('Evidence: '+out);}
