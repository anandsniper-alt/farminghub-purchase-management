import test from 'node:test';
import assert from 'node:assert/strict';
import {createVmsModule} from '../web/vms.mjs';
import {createTasksUI} from '../web/tasks.mjs';

const htmlEntities = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => htmlEntities[char]);

function renderProfile(contact, useCrm = true, orders = []) {
 const browserGlobals = {
  localStorage:{length:0},
  window:{addEventListener(){}},
  setInterval:()=>0,
 };
 const original = Object.fromEntries(Object.keys(browserGlobals).map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]));
 for (const [name,value] of Object.entries(browserGlobals)) {
  Object.defineProperty(globalThis,name,{value,configurable:true});
 }
 try {
  const vendor = {
   id:'supplier-ui',
   name:'Synthetic supplier',
   code:'UI-1',
   scopes:['LAE_IMPORT'],
   status:'ACTIVE',
   ...(useCrm ? {crm:{contacts:[contact]}} : {
    contact:contact.name, phone:contact.phone, email:contact.email, wechat:contact.wechat,
   }),
  };
  const context = {sandbox:true,state:{vendors:[vendor],users:[],orders,events:[]},ui:{orderId:vendor.id}};
  const noop = ()=>'';
  const module = createVmsModule({
   context:()=>context, scopeAllowed:()=>true, canApprove:()=>false, canCreate:()=>false,
   esc, button:noop, badge:noop, field:noop, head:noop, ph:(title,sub,action)=>title+(action||''), kpi:noop, empty:noop,
   note:noop, dt:noop, formatMoney:noop,
  });
  return module.render();
 } finally {
  for (const [name,descriptor] of Object.entries(original)) {
   if (descriptor) Object.defineProperty(globalThis,name,descriptor);
   else delete globalThis[name];
  }
 }
}

function profileSummary(contact, useCrm) {
 return renderProfile(contact,useCrm).match(/<dt>Primary contact<\/dt><dd>([\s\S]*?)<\/dd>/)[1].trim();
}

test('supplier profile links one saved phone and email and preserves WeChat as text',()=>{
 const summary = profileSummary({name:'Chen & Co',designation:'Sales',phone:'+91 (80) 5550-1234',
  email:"o'brien+parts@example.test",wechat:'<wechat>'});
 assert.match(summary,/Chen &amp; Co · Sales/);
 assert.ok(summary.includes('<a href="tel:+918055501234">+91 (80) 5550-1234</a>'));
 assert.ok(summary.includes('<a href="mailto:o&#39;brien%2Bparts@example.test">o&#39;brien+parts@example.test</a>'));
 assert.ok(summary.includes('WeChat &lt;wechat&gt;'));
});

test('supplier profile renders missing and mixed contact fields without empty or unsafe links',()=>{
 assert.equal(profileSummary({},false),'Not set');
 assert.equal(profileSummary({phone:'080 5550 1234'},false),'<a href="tel:08055501234">080 5550 1234</a>');
 assert.equal(profileSummary({email:'sales@example.test',phone:'desk <call>'},false),
  'desk &lt;call&gt; · <a href="mailto:sales@example.test">sales@example.test</a>');
 assert.equal(profileSummary({phone:'+44 20 7123 4567',email:'one@example.test, two@example.test'},false),
  '<a href="tel:+442071234567">+44 20 7123 4567</a> · one@example.test, two@example.test');
});

test('supplier profile leaves ambiguous dial strings, email lists and URI parameters as plain text',()=>{
 const contactPairs = [
  {phone:'080 5550 1234 / 080 5550 1235',email:'sales@example.test?subject=samples'},
  {phone:'+44 (0)20 7123 4567',email:'one@example.test; two@example.test'},
  {phone:'(080 5550 1234',email:'name <name@example.test>'},
 ];
 for (const {phone,email} of contactPairs) assert.equal(profileSummary({phone,email}),esc(phone+' · '+email));
});

const baseOrder = {vendorId:'supplier-ui',createdAt:'2026-12-11T12:00:00Z',status:'DRAFT',scope:'LAE_IMPORT'};
const expectedRoute = '#/vms/module/order-interactions';

test('supplier purchase history keeps PO detail links and opens supplier-wide and PO-specific interaction views',()=>{
 const profile = renderProfile({},true,[
  {...baseOrder,id:'po/&1'},
  {...baseOrder,id:'legacy-domestic',scope:'LAE_DOMESTIC',number:'DOMESTIC-1'},
  {...baseOrder,id:'deleted',deletedAt:'2026-12-11'},
 ]);
 assert.ok(profile.includes('href="'+expectedRoute+'?supplier=supplier-ui">Supplier interactions by PO</a>'));
 assert.ok(profile.includes('href="'+expectedRoute+'?po=po%2F%261" aria-label="PO interactions for Draft"'));
 assert.ok(profile.includes('href="#/order/po%2F%261">Draft</a>'));
 assert.ok(profile.includes('href="#/order/legacy-domestic">DOMESTIC-1</a>'));
 assert.doesNotMatch(profile,/\?po=legacy-domestic|\bdeleted\b/);
});

test('Order Follow-up opens PO interactions scoped to an eligible selected order or supplier',()=>{
 const vendorIds = ['supplier-ui','other'];
 const vendors = vendorIds.map(id=>({id,name:id,scopes:['LAE_IMPORT']}));
 const orders = [
  {...baseOrder,id:'eligible-po'},
  {...baseOrder,id:'domestic-po',vendorId:'other',scope:'LAE_DOMESTIC'},
 ];
 const state = {vendors,orders,users:[],events:[]};
 const orderFollowUpLink = (filters={})=>{
  const taskFilters = {day:'2026-12-11',supplier:'',order:'',sort:'due',status:'OPEN',...filters};
  const module = createTasksUI({
   context:()=>({state,ui:{taskFilters}}), visibleOrders:()=>orders, allFlags:()=>[], flagList:()=>'',
   esc, head:(area,title,sub,action)=>action, ph:()=>'', canEdit:()=>false,
  });
  return module.page().match(/href="([^"]+)">Supplier interactions by PO<\/a>/)[1];
 };
 assert.equal(orderFollowUpLink(),expectedRoute);
 assert.equal(orderFollowUpLink({supplier:'supplier-ui'}),expectedRoute+'?supplier=supplier-ui');
 assert.equal(orderFollowUpLink({supplier:'supplier-ui',order:'eligible-po'}),expectedRoute+'?po=eligible-po');
 assert.equal(orderFollowUpLink({order:'eligible-po'}),expectedRoute+'?po=eligible-po');
 assert.equal(orderFollowUpLink({supplier:'other',order:'domestic-po'}),expectedRoute);
});
