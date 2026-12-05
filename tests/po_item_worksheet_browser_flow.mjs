/** One branded order line per row. Run against isolated SQLite and the clean review build. */
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Store} from '../server/store.mjs';
import {makeServer} from '../server/index.mjs';
import {createCleanSeed} from '../shared/clean-seed.mjs';
import {execute, orderTotal} from '../shared/domain.mjs';

const output = resolve('test-output');
mkdirSync(output, {recursive:true});
const dir = mkdtempSync(join(output, 'po-brand-lines-'));
const seed = createCleanSeed();
const example = seed.bases.find(base => base.id === 'base-bs20');
const otherBase = seed.bases.find(base => base.id === 'base-bs21');
const missingTitan = seed.items.find(item=>item.baseId===otherBase.id && item.brandPrefix==='TT');
const specifications = [
 {id:'qa-wc5-spec-0',status:'APPROVED',version:'1.0',description:'Original woodchipper specification'},
 {id:'qa-wc5-spec-1',status:'APPROVED',version:'1.1',description:'Updated woodchipper specification'}
];
const model = { ...example, id:'qa-base-wc5', code:'WC5', productName:'Sample WC5 woodchipper', category:'WOODCHIPPER', specifications };
seed.bases.push(model);
const items = Object.fromEntries(seed.items.filter(item => item.baseId === example.id).map(item => {
 const prefix = item.brandPrefix;
 return [prefix, {
  ...item, id:'qa-wc5-'+prefix.toLowerCase(), code:prefix+'-WC5', baseId:model.id,
  baseCode:model.code, baseItemCode:model.code, name:model.productName, category:model.category
 }];
}));
seed.items.push(...Object.values(items));
seed.items = seed.items.filter(item => item.id!==missingTitan.id);
seed.priceLists.push({id:'qa-wc5-price',vendorId:model.vendorId,baseId:model.id,currency:'USD',unitPriceMinor:10000,effectiveDate:'2026-01-01',status:'APPROVED',revision:1});
const manager = seed.users.find(user => user.id === 'u-manager');
const baseLine = (prefix, quantity, unitPrice, costCenterAllocations, specId) => ({
 id:'legacy-wc5-'+prefix.toLowerCase(), itemId:items[prefix].id, quantity, unitPrice, costCenterAllocations,
 specId, artworkNotes:'Custom '+prefix+' carton artwork'
});
const split = (tn, ap) => [{costCenterId:'TN',quantity:tn},{costCenterId:'AP',quantity:ap}];
const existing = execute(seed, {type:'CREATE_ORDER', payload:{
 vendorId:model.vendorId, currency:'USD', priceListCurrency:'USD', buyerId:manager.id,
 productionDays:30, productionOverrideReason:'Legacy supplier commitment',
 planningMode:'MANUAL', planningTat:90, planningOverrideReason:'Legacy supplier plan',
 notes:'Existing multi-brand draft', costCenterIds:['TN','AP'],
 lines:[baseLine('KD',18,'91.75',split(10,8),specifications[0].id),baseLine('GJ',12,'92.50',split(4,8),specifications[1].id)]
}}, manager);
const legacyId = existing.result.id;
const store = new Store(':memory:', existing.state), app = makeServer(store, {log:()=>{}});
const password = 'Synthetic-one-brand-order-2026';
store.addAccount(manager.id, 'worksheet@example.test', password);
const key = 'fh-po-brand-lines-qa';
const html = readFileSync(process.env.FH_REVIEW_HTML||'Farming_Hub_Purchase_Management_Clean_Review.html','utf8')
 .replace("window.FH_MODE='clean';", "window.FH_MODE='clean';window.FH_REVIEW_STORE="+JSON.stringify(key)+';window.FH_INITIAL_STATE='+JSON.stringify(existing.state).replaceAll('</script','<\\/script')+';');
const review = createServer((req,res) => {
 res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
 res.end(html);
});
const report = {checks:[],errors:[]};
let browser, page;
const check = (name,ok) => {assert.ok(ok,name);report.checks.push(name);console.log('PASS '+name);};
const envModule = process.env.FH_PLAYWRIGHT_MODULE;
const executablePath = process.env.FH_BROWSER_PATH;
const {chromium} = await import(envModule?pathToFileURL(resolve(envModule)).href:'playwright');
try {
 await new Promise(r=>app.listen(0,'127.0.0.1',r));
 await new Promise(r=>review.listen(0,'127.0.0.1',r));
 browser = await chromium.launch({headless:true,executablePath});
 const urls = {server:'http://127.0.0.1:'+app.address().port,review:'http://127.0.0.1:'+review.address().port};
 for (const mode of ['server','review']) {
  const context = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',error=>report.errors.push(mode+': '+error.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.goto(urls[mode]+'/#/orders');
  if (mode==='server') {
   await page.getByLabel(/^Email/).fill('worksheet@example.test');
   await page.getByLabel(/^Password/).fill(password);
   await page.getByRole('button',{name:'Sign in',exact:true}).click();
  }
  const input = name => page.locator('#dialog-form [name="'+name+'"]');
  const total = () => page.locator('[data-po-total]').innerText();
  const read = async () => mode==='server'?store.read():await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const openDraft = async id => {
   await page.goto(urls[mode]+'/#/order/'+id);
   await page.locator('[data-action=edit-draft]').first().click();
  };
  const saveDraft = async () => {
   await page.locator('#dialog-form [type=submit]').click();
   await page.locator('#dialog-form').waitFor({state:'hidden'});
  };
  const centres = async () => {
   if (!await page.locator('.cost-centre-dropdown').evaluate(e=>e.open)) {
    await page.locator('.cost-centre-dropdown summary').click();
   }
  };
  const allocate = (lineKey,centre) => page.locator('[data-cost-allocation="'+lineKey+'"][data-centre="'+centre+'"]');
  const create = page.locator('[data-action=new-order]').first();
  await create.click();
  await input('vendorId').selectOption(model.vendorId);
  await input('priceListCurrency').selectOption('USD');
  await input('currency').selectOption('USD');
  const item = page.locator('[data-action=pick-po-item][data-base="'+model.id+'"]');
  await page.locator('#po-item-search').fill('WC5');
  await item.click();
  check(mode+': WC5 row contains one quantity and one brand selector',
   await input('base-0').inputValue()===model.id && await input('qty-0').count()===1 && await input('brand-0').count()===1 && await input('qty-0-GJ').count()===0);
  check(mode+': brand is a manual selection and catalogue price appears',
   await input('brand-0').inputValue()==='' && await input('baseprice-0').inputValue()==='100.00');
  await input('brand-0').selectOption(items.GJ.id);
  await input('qty-0').fill('50');
  await input('baseprice-0').fill('100.25');
  check(mode+': first brand amount calculates as quantity × price', (await total()).includes('5,012.50'));
  check(mode+': WC5 remains available while other brands are unused', await item.isEnabled());
  await page.locator('[data-action=add-base-plan]').click();
  await input('base-1').selectOption(model.id);
  check(mode+': the second line excludes the Gaja SKU used on line 1',
   !await input('brand-1').locator('option[value="'+items.GJ.id+'"]:enabled').count());
  await input('brand-1').selectOption(items.KD.id);
  await input('qty-1').fill('50');
  await input('baseprice-1').fill('102.75');
  check(mode+': separate Gaja and Kisan lines total 100 units and USD 10,150.00',
   await input('qty-0').inputValue()==='50' && await input('qty-1').inputValue()==='50' &&
   (await page.locator('[data-po-quantity]').innerText())==='100 units' && (await total()).includes('10,150.00'));
  await input('qty-0').press('ArrowDown');
  check(mode+': keyboard moves down the quantity column to the next brand line',
   await input('qty-1').evaluate(el=>el===document.activeElement));
  await input('qty-1').press('Enter');
  check(mode+': Enter moves to the line price without submitting',
   await input('baseprice-1').evaluate(el=>el===document.activeElement) && await page.locator('#dialog-form').isVisible());
  check(mode+': Gaja and Kisan route to distinct ERP allocation rows',
   await page.locator('[data-cost-centre-row] th').allTextContents().then(rows=>rows.length===2 && rows[0].includes('GJ-WC5') && rows[1].includes('KD-WC5')));
  const keys = await page.locator('[data-cost-centre-row]').evaluateAll(rows=>rows.map(row=>row.dataset.costCentreRow));
  await centres();
  await page.locator('[data-cost-centre=AP]').check();
  await allocate(keys[0],'TN').fill('35');
  await allocate(keys[0],'AP').fill('15');
  await allocate(keys[1],'TN').fill('10');
  await allocate(keys[1],'AP').fill('40');
  check(mode+': each order line has an independent cost-centre split',
   await page.locator('[data-cost-centre-status]').allTextContents().then(rows=>rows.length===2 && rows.every(row=>row.includes('Fully allocated'))));
  await page.locator('.po-terms > summary').click();
  await input('planningMode').selectOption('MANUAL');
  await input('planningTat').fill('90');
  await input('planningOverrideReason').fill('Synthetic supplier planning commitment');
  await input('requestedPortDate').fill('2027-06-01');
  await input('routeId').selectOption({index:1});
  if (await input('productionOverrideReason').count()) await input('productionOverrideReason').fill('Synthetic supplier production commitment');
  const note='WC5 brand-line acceptance '+mode;
  await input('notes').fill(note);
  await page.setViewportSize({width:390,height:844});
  await input('brand-1').scrollIntoViewIfNeeded();
  check(mode+': mobile order dialog fits the viewport and the brand is reachable',
   await input('brand-1').evaluate(el=>el.getBoundingClientRect().left>=0 && el.getBoundingClientRect().right<=innerWidth+1) &&
   await page.locator('.modal').evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
  await page.setViewportSize({width:1440,height:1000});
  await saveDraft();
  let order = (await read()).orders.find(row=>row.notes===note);
  assert.ok(order,'The PO was saved with a permanent reference');
  const expected = [
   ['GJ-WC5',50,10025,split(35,15)], ['KD-WC5',50,10275,split(10,40)]
  ];
  const commercialLines = order => order.lines.map(line=>[line.code,line.quantity,line.unitPriceMinor,line.costCenterAllocations]);
  assert.deepEqual(commercialLines(order),expected);
  check(mode+': saved draft keeps both brand lines, independent prices and allocations',orderTotal(order)===1015000);
  const savedIds=order.lines.map(line=>line.id);
  await openDraft(order.id);
  check(mode+': reopening preserves both brands and prices in the original order',
   await input('brand-0').inputValue()===items.GJ.id && await input('brand-1').inputValue()===items.KD.id && await input('baseprice-0').inputValue()==='100.25' && await input('baseprice-1').inputValue()==='102.75');
  await input('qty-1').fill('51');
  check(mode+': changing Kisan quantity leaves Gaja unchanged and flags the Kisan split',
   await input('qty-0').inputValue()==='50' && (await total()).includes('10,252.75') && (await page.locator('[data-cost-centre-status]').nth(1).innerText()).includes('1 remaining'));
  await allocate(keys[1],'AP').fill('41');
  await saveDraft();
  order=(await read()).orders.find(row=>row.id===order.id);
  assert.deepEqual(commercialLines(order),[expected[0],['KD-WC5',51,10275,split(10,41)]]);
  assert.deepEqual(order.lines.map(line=>line.id),savedIds);
  check(mode+': saving an edit retains line IDs and both exact allocations',orderTotal(order)===1025275);
  for (const [action, status] of [['submit-po','PENDING_APPROVAL'],['approve-po','ISSUED']]) {
   await page.locator('[data-action='+action+']').first().click();
   const approvals = page.getByRole('region',{name:'Order items for review'});
   assert.ok((await approvals.innerText()).includes('GJ-WC5') && (await approvals.innerText()).includes('KD-WC5'));
   if (action==='approve-po') await input('decision').selectOption('APPROVE');
   await input('reviewConfirmed').check();
   await saveDraft();
   order=(await read()).orders.find(row=>row.id===order.id);
   assert.equal(order.status,status);
  }
  assert.deepEqual(commercialLines(order.revisions[0].snapshot),[expected[0],['KD-WC5',51,10275,split(10,41)]]);
  check(mode+': both brand lines carry through approval into the issued snapshot',order.revisions[0].snapshot.totalMinor===1025275);
  await openDraft(legacyId);
  check(mode+': existing draft restores SKU order, distinct prices and splits',
   await input('brand-0').inputValue()===items.KD.id && await input('brand-1').inputValue()===items.GJ.id &&
   await input('qty-0').inputValue()==='18' && await input('qty-1').inputValue()==='12' &&
   await input('baseprice-0').inputValue()==='91.75' && await input('baseprice-1').inputValue()==='92.50' &&
   await input('spec-0').inputValue()===specifications[0].id && await input('spec-1').inputValue()===specifications[1].id &&
   await allocate(keys[0],'TN').inputValue()==='10' && await allocate(keys[1],'AP').inputValue()==='8');
  const prior=(await read()).orders.find(row=>row.id===legacyId);
  await saveDraft();
  const updated=(await read()).orders.find(row=>row.id===legacyId);
  assert.deepEqual(updated.lines,prior.lines);
  check(mode+': saving a draft made with the prior editor preserves every saved line',true);
  await page.goto(urls[mode]+'/#/orders');
  await create.click();
  await input('vendorId').selectOption(otherBase.vendorId);
  await input('base-0').selectOption(otherBase.id);
  const choices=await input('brand-0').locator('option:enabled').allTextContents();
  check(mode+': missing supplier brand is unavailable in the order selector',
   choices.some(label=>label.includes('Gaja')) && choices.some(label=>label.includes('Kisan')) &&
   !choices.some(label=>label.includes('Titan')) && !await input('brand-0').locator('option[value="'+missingTitan.id+'"]:enabled').count());
  await context.close();
 }
 check('No browser runtime errors',report.errors.length===0);
} catch (error) {
 report.failure=error.message;
 await page?.screenshot({path:join(dir,'failure.png')}).catch(()=>{});
 throw error;
} finally {
 writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2));
 await browser?.close();
 await new Promise(r=>app.close(r));
 await new Promise(r=>review.close(r));
 store.close();
 console.log('Report '+dir);
}
