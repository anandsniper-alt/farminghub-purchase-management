import test from 'node:test';
import assert from 'node:assert/strict';
import {complaintRegisterData,createPlmComplaintRegister} from '../web/plm-complaints.mjs';

const base=(id,code)=>({scope:'LAE_IMPORT',id,code,productName:code+' model'});
const state={
  bases:[base('b1','M1'),base('b2','M2'),base('b3','M2')],
  items:[{scope:'LAE_IMPORT',id:'s1',baseId:'b1',code:'A-M1'},{scope:'LAE_IMPORT',id:'s2',baseId:'b1',code:'B-M1'}],
  complaints:[
    {id:'legacy',baseId:'b1',itemId:'s1',erpItemCode:'A-M1',summary:'First brand issue'},
    {id:'second',baseId:'b1',itemId:'s2',erpItemCode:'B-M1',summary:'Second brand issue'},
    {id:'all',scope:'LAE_IMPORT',targetType:'PRODUCT',baseItemCode:'m1',summary:'Common issue'},
    {id:'forecast',scope:'LAE_IMPORT',targetType:'PRODUCT',baseItemCode:'W9',productName:'Older name',summary:'Forecast model issue'},
    {id:'ambiguous',scope:'LAE_IMPORT',targetType:'PRODUCT',baseItemCode:'M2',summary:'Unassigned supplier'},
    {id:'unrelated',scope:'LAE_DOMESTIC',baseItemCode:'M1',summary:'Other scope'},
  ],
};
const forecast=[{code:'W9',name:'Current name'}];

test('roll-up uses explicit SKU and master links and preserves an ambiguous or retired forecast record',()=>{
  const {projects,rows}=complaintRegisterData(state,forecast);
  const target=id=>rows.find(r=>r.record.id===id);
  assert.equal(rows.length,5);
  assert.equal(target('legacy').project.key,'b:b1');
  assert.equal(target('legacy').productWide,false);
  assert.equal(target('all').project.key,'b:b1');
  assert.equal(target('forecast').project.name,'Current name');
  assert.equal(target('ambiguous').project.key,'f:M2');
  assert.equal(target('ambiguous').project.active,false);
  assert.equal(projects.has('f:M1'),false);
  const retired=complaintRegisterData(state).rows.find(r=>r.record.id==='forecast');
  assert.equal(retired.project.active,false);
  assert.equal(retired.project.name,'Older name');
});

test('product and SKU views show distinct scopes and pass the explicit target to the logging form',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'location');
  const location={hash:'#/plm-complaints?base=b1'};
  Object.defineProperty(globalThis,'location',{value:location,configurable:true});
  t.after(()=>original?Object.defineProperty(globalThis,'location',original):Reflect.deleteProperty(globalThis,'location'));
  let allow=true, search='';
  const view=createPlmComplaintRegister({context:()=>({state,user:{},ui:{search}}),catalog:()=>({items:forecast}),
    esc:value=>String(value??''),head:(_s,_t,_d,action)=>action,
    button:(title,_a,fields)=>title+' '+JSON.stringify(fields),canLog:()=>allow,badge:String,dt:()=>'',caption:()=>''});
  let html=view.page();
  assert.match(html,/3 complaints/);
  assert.match(html,/Common issue/);
  assert.doesNotMatch(html,/Other scope|Unassigned supplier/);
  view.change({dataset:{plmComplaintFilter:'sku'},value:'s1'});
  html=view.page();
  assert.match(html,/1 complaint</);
  assert.match(html,/Log complaint {"base":"b1","item":"s1"}/);
  assert.match(html,/First brand issue/);
  assert.doesNotMatch(html,/Common issue|Second brand issue/);
  view.change({dataset:{plmComplaintFilter:'sku'},value:'@product'});
  assert.match(view.page(),/Common issue/);
  assert.doesNotMatch(view.page(),/First brand issue/);
  location.hash='#/plm-complaints?base=b2&sku=s1';
  assert.match(view.page(),/selection is unavailable/);
  assert.doesNotMatch(view.page(),/Log complaint/);
  location.hash='#/plm-complaints?code=W9';
  assert.match(view.page(),/Log complaint {"code":"W9"}/);
  allow=false;search='no matching row';
  assert.doesNotMatch(view.page(),/Log complaint|Forecast model issue/);
});
